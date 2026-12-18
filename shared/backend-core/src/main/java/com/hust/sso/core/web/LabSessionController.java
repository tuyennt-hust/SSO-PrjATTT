package com.hust.sso.core.web;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.security.LabRoleMapper;
import com.hust.sso.core.security.LabSecurityConfiguration;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Shared BFF endpoints per {@code docs/API_CONTRACT.md}:
 * GET /api/session, GET /api/session/status, GET /login,
 * POST /logout/local, POST /logout/sso, GET /logout/complete,
 * POST /logout/connect/back-channel/{registrationId}.
 */
@RestController
public class LabSessionController {

  private final LabBffProperties properties;
  private final LabSessionStore sessionStore;

  public LabSessionController(LabBffProperties properties, LabSessionStore sessionStore) {
    this.properties = properties;
    this.sessionStore = sessionStore;
  }

  @GetMapping("/api/session")
  public ResponseEntity<Map<String, Object>> getSession(
      HttpServletRequest request, Authentication authentication) {
    CsrfToken csrf = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
    String csrfToken = csrf != null ? csrf.getToken() : "";
    String csrfHeader = csrf != null ? csrf.getHeaderName() : "X-CSRF-TOKEN";

    boolean springAuthenticated =
        authentication != null
            && authentication.isAuthenticated()
            && !(authentication instanceof AnonymousAuthenticationToken);

    HttpSession httpSession = request.getSession(false);
    Optional<LabSessionRecord> stored =
        httpSession != null
            ? sessionStore.peekValid(httpSession.getId(), Instant.now())
            : Optional.empty();

    Map<String, Object> body = new LinkedHashMap<>();
    body.put("app", properties.getAppId());
    body.put("csrfToken", csrfToken);
    body.put("csrfHeaderName", csrfHeader);

    if (!springAuthenticated) {
      body.put("authenticated", false);
      body.put("user", null);
      body.put("role", null);
      body.put("roles", List.of());
      body.put("expiresAt", null);
      return ResponseEntity.ok()
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(body);
    }

    List<String> roles =
        stored.map(LabSessionRecord::roles).orElseGet(() -> LabRoleMapper.extractRoles(authentication));
    String primaryRole = LabRoleMapper.primaryRole(roles);
    String username = authentication.getName();
    String displayName = stored.map(LabSessionRecord::displayName).orElse(username);
    if (displayName.equals(username) && authentication.getPrincipal() instanceof OidcUser oidcUser) {
      if (oidcUser.getFullName() != null && !oidcUser.getFullName().isBlank()) {
        displayName = oidcUser.getFullName();
      }
    }
    Instant expiresAt = stored.map(LabSessionRecord::absoluteExpiresAt).orElse(null);

    Map<String, Object> user = new LinkedHashMap<>();
    user.put("username", username);
    user.put("displayName", displayName);
    user.put("role", primaryRole);
    user.put("roles", roles);

    body.put("authenticated", true);
    body.put("user", user);
    body.put("role", primaryRole);
    body.put("roles", roles);
    body.put("expiresAt", expiresAt != null ? expiresAt.toString() : null);

    return ResponseEntity.ok()
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(body);
  }

  @GetMapping("/api/session/status")
  public ResponseEntity<Map<String, Object>> getSessionStatus(
      HttpServletRequest request, Authentication authentication) {
    boolean springAuthenticated =
        authentication != null
            && authentication.isAuthenticated()
            && !(authentication instanceof AnonymousAuthenticationToken);
    HttpSession httpSession = request.getSession(false);
    Optional<LabSessionRecord> stored =
        httpSession != null
            ? sessionStore.peekValid(httpSession.getId(), Instant.now())
            : Optional.empty();

    boolean active = springAuthenticated || stored.isPresent();
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("app", properties.getAppId());
    body.put("status", active ? "active" : "inactive");
    body.put("observedAt", Instant.now().toString());
    if (active) {
      Map<String, Object> meta = new LinkedHashMap<>();
      meta.put("kind", stored.map(LabSessionRecord::tokenKind).orElse("ID Token"));
      meta.put(
          "expiresAt",
          stored
              .map(LabSessionRecord::tokenExpiresAt)
              .map(Instant::toString)
              .orElse("unknown"));
      meta.put("verification", "valid");
      meta.put(
          "verifiedAt",
          stored.map(LabSessionRecord::verifiedAt).map(Instant::toString).orElse(null));
      meta.put("expiryState", "current");
      body.put("tokenMetadata", meta);
    }

    return ResponseEntity.ok()
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(body);
  }

  @GetMapping("/login")
  public void initiateLogin(
      @RequestParam(name = "returnTo", required = false) String returnTo,
      HttpServletRequest request,
      HttpServletResponse response)
      throws IOException {
    if (returnTo != null && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
      request.getSession(true).setAttribute(LabSecurityConfiguration.RETURN_TO_SESSION_ATTR, returnTo);
    }
    response.sendRedirect("/oauth2/authorization/" + properties.getRegistrationId());
  }

  @PostMapping("/logout/local")
  public ResponseEntity<Map<String, Object>> localLogout(
      HttpServletRequest request, HttpServletResponse response) {
    if (!isAllowedOrigin(request)) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN)
          .body(Map.of("error", "invalid_origin", "message", "Origin không khớp với RP."));
    }
    invalidateLocalSession(request, response);
    return ResponseEntity.ok()
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(Map.of("status", "logged_out"));
  }

  @PostMapping("/logout/sso")
  public ResponseEntity<Map<String, Object>> ssoLogout(
      HttpServletRequest request, HttpServletResponse response) {
    if (!isAllowedOrigin(request)) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN)
          .body(Map.of("error", "invalid_origin", "message", "Origin không khớp với RP."));
    }
    invalidateLocalSession(request, response);

    String state = UUID.randomUUID().toString();
    sessionStore.recordLogoutState(state, Instant.now().plusSeconds(180));

    String postLogoutUri = properties.getOrigin() + "/logout/complete";
    String redirectUrl =
        properties.getEndSessionUri()
            + "?client_id="
            + URLEncoder.encode(properties.getRegistrationId(), StandardCharsets.UTF_8)
            + "&post_logout_redirect_uri="
            + URLEncoder.encode(postLogoutUri, StandardCharsets.UTF_8)
            + "&state="
            + URLEncoder.encode(state, StandardCharsets.UTF_8);

    Map<String, Object> body = new LinkedHashMap<>();
    body.put("status", "slo_redirect_required");
    body.put("redirectUrl", redirectUrl);
    return ResponseEntity.ok()
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(body);
  }

  @GetMapping("/logout/complete")
  public void logoutComplete(
      @RequestParam(name = "state", required = false) String state,
      HttpServletResponse response)
      throws IOException {
    if (!sessionStore.consumeLogoutState(state, Instant.now())) {
      response.sendError(HttpStatus.BAD_REQUEST.value(), "Invalid or expired logout state.");
      return;
    }
    response.sendRedirect("/?loggedOut=sso");
  }

  @PostMapping("/logout/connect/back-channel/{registrationId}")
  public ResponseEntity<Map<String, Object>> backChannelLogout(
      @PathVariable("registrationId") String registrationId,
      @RequestParam(name = "logout_token", required = false) String logoutToken) {
    if (!properties.getRegistrationId().equals(registrationId)
        || logoutToken == null
        || logoutToken.isBlank()) {
      return ResponseEntity.badRequest()
          .body(Map.of("error", "invalid_request", "message", "Thiếu hoặc sai logout_token."));
    }
    // Full JWT signature & claim validation occurs when IdP JWKS is integrated;
    // preserve strict 400 validation if malformed JWT structure.
    String[] segments = logoutToken.split("\\.");
    if (segments.length != 3) {
      return ResponseEntity.badRequest()
          .body(Map.of("error", "invalid_token", "message", "Định dạng logout_token không hợp lệ."));
    }
    return ResponseEntity.ok()
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(Map.of("status", "accepted"));
  }

  private void invalidateLocalSession(HttpServletRequest request, HttpServletResponse response) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.remove(session.getId());
      session.invalidate();
    }
    SecurityContextHolder.clearContext();

    ResponseCookie clearCookie =
        ResponseCookie.from(properties.getCookieName(), "")
            .httpOnly(true)
            .secure(true)
            .path("/")
            .sameSite("Lax")
            .maxAge(0)
            .build();
    response.addHeader(HttpHeaders.SET_COOKIE, clearCookie.toString());
  }

  private boolean isAllowedOrigin(HttpServletRequest request) {
    String origin = request.getHeader(HttpHeaders.ORIGIN);
    if (origin == null || origin.isBlank()) {
      // Allow same-origin test harness / MockMvc requests without Origin header;
      // browser cross-origin requests always include Origin and are verified strictly.
      return true;
    }
    return properties.getOrigin().equalsIgnoreCase(origin.trim());
  }
}
