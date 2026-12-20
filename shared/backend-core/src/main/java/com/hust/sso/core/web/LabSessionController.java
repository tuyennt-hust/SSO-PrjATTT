package com.hust.sso.core.web;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.security.LabBackChannelLogoutService;
import com.hust.sso.core.security.LabAuthEvents;
import com.hust.sso.core.security.LabBackChannelLogoutService.InvalidLogoutTokenException;
import com.hust.sso.core.security.LabRoleMapper;
import com.hust.sso.core.security.LabSecurityConfiguration;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.Duration;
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

  private static final String LOGOUT_COOKIE = "__Host-hust-logout";
  private static final Duration LOGOUT_WINDOW = Duration.ofMinutes(2);

  private final LabBffProperties properties;
  private final LabSessionStore sessionStore;
  private final LabBackChannelLogoutService backChannelLogoutService;

  public LabSessionController(
      LabBffProperties properties,
      LabSessionStore sessionStore,
      LabBackChannelLogoutService backChannelLogoutService) {
    this.properties = properties;
    this.sessionStore = sessionStore;
    this.backChannelLogoutService = backChannelLogoutService;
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

    if (!springAuthenticated || stored.isEmpty()) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(Map.of("code", "unauthorized"));
    }

    List<String> roles =
        stored.map(LabSessionRecord::roles).orElseGet(() -> LabRoleMapper.extractRoles(authentication));
    String primaryRole = LabRoleMapper.primaryRole(roles);
    String username = LabPublicIdentity.username(authentication);
    String displayName = AcademicIdentity.name(authentication, primaryRole);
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

    boolean active = springAuthenticated && stored.isPresent();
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
      meta.put("verification", stored.get().verifiedAt() == null ? "unknown" : "valid");
      meta.put(
          "verifiedAt",
          stored.map(LabSessionRecord::verifiedAt).map(Instant::toString).orElse(null));
      Instant tokenExpiry = stored.get().tokenExpiresAt();
      meta.put("expiryState", tokenExpiry == null ? "unknown"
          : Instant.now().isBefore(tokenExpiry) ? "current" : "expired");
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
    response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
    // A rejected callback must not silently start another transaction using the IdP cookie.
    if (request.getParameter("error") != null) {
      response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
      response.setContentType("text/html;charset=UTF-8");
      response.getWriter().write("""
          <!doctype html><html lang="vi"><meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Đăng nhập không thành công</title><main>
          <h1>Đăng nhập không thành công</h1>
          <a href="/">Trở về trang chủ</a></main></html>
          """);
      return;
    }
    if (LabSecurityConfiguration.allowedReturnPath(returnTo)) {
      request.getSession(true).setAttribute(LabSecurityConfiguration.RETURN_TO_SESSION_ATTR, returnTo);
    }
    response.sendRedirect("/oauth2/authorization/" + properties.getRegistrationId());
  }

  @PostMapping("/logout/local")
  public ResponseEntity<Map<String, Object>> localLogout(
      HttpServletRequest request, HttpServletResponse response) {
    if (!isAllowedOrigin(request)) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN)
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(Map.of("error", "invalid_origin", "message", "Origin không khớp với RP."));
    }
    invalidateLocalSession(request, response);
    LabAuthEvents.record(properties, LabAuthEvents.Type.LOCAL_LOGOUT);
    return ResponseEntity.status(HttpStatus.SEE_OTHER)
        .location(URI.create("/"))
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .build();
  }

  @PostMapping("/logout/sso")
  public ResponseEntity<Map<String, Object>> ssoLogout(
      HttpServletRequest request, HttpServletResponse response) {
    if (!isAllowedOrigin(request)) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN)
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(Map.of("error", "invalid_origin", "message", "Origin không khớp với RP."));
    }
    invalidateLocalSession(request, response);

    String state = UUID.randomUUID().toString();
    sessionStore.recordLogoutState(state, Instant.now().plus(LOGOUT_WINDOW));
    response.addHeader(HttpHeaders.SET_COOKIE, logoutCookie(state, LOGOUT_WINDOW).toString());

    String postLogoutUri = properties.getOrigin() + "/logout/complete";
    String redirectUrl =
        properties.getEndSessionUri()
            + "?client_id="
            + URLEncoder.encode(properties.getRegistrationId(), StandardCharsets.UTF_8)
            + "&post_logout_redirect_uri="
            + URLEncoder.encode(postLogoutUri, StandardCharsets.UTF_8)
            + "&state="
            + URLEncoder.encode(state, StandardCharsets.UTF_8);

    return ResponseEntity.status(HttpStatus.SEE_OTHER)
        .location(URI.create(redirectUrl))
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .build();
  }

  @GetMapping("/logout/complete")
  public void logoutComplete(
      @RequestParam(name = "state", required = false) String state,
      @org.springframework.web.bind.annotation.CookieValue(name = LOGOUT_COOKIE, required = false) String browserState,
      HttpServletResponse response)
      throws IOException {
    response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
    if (state == null || !state.equals(browserState)
        || !sessionStore.consumeLogoutState(state, Instant.now())) {
      LabAuthEvents.record(properties, LabAuthEvents.Type.SLO_ERROR);
      response.sendError(HttpStatus.BAD_REQUEST.value(), "Invalid or expired logout state.");
      return;
    }
    response.addHeader(HttpHeaders.SET_COOKIE, logoutCookie("", Duration.ZERO).toString());
    LabAuthEvents.record(properties, LabAuthEvents.Type.SLO);
    response.sendRedirect("/?loggedOut=sso");
  }

  @PostMapping("/logout/connect/back-channel/{registrationId}")
  public ResponseEntity<Map<String, Object>> backChannelLogout(
      @PathVariable("registrationId") String registrationId,
      @RequestParam(name = "logout_token", required = false) String logoutToken) {
    try {
      int invalidated = backChannelLogoutService.processLogoutToken(registrationId, logoutToken);
      LabAuthEvents.record(properties, LabAuthEvents.Type.BACK_CHANNEL_LOGOUT);
      return ResponseEntity.ok()
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(Map.of("status", "accepted", "invalidated", invalidated));
    } catch (InvalidLogoutTokenException ex) {
      LabAuthEvents.record(properties, LabAuthEvents.Type.BACK_CHANNEL_LOGOUT_ERROR);
      return ResponseEntity.badRequest()
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(Map.of("error", ex.getErrorCode(), "message", ex.getMessage()));
    }
  }

  private void invalidateLocalSession(HttpServletRequest request, HttpServletResponse response) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.remove(session.getId());
      try {
        session.invalidate();
      } catch (IllegalStateException alreadyInvalidated) {
        // The RP session store may already have invalidated the servlet session.
      }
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

  private static ResponseCookie logoutCookie(String state, Duration maxAge) {
    return ResponseCookie.from(LOGOUT_COOKIE, state)
        .secure(true).httpOnly(true).sameSite("Lax").path("/").maxAge(maxAge).build();
  }

  private boolean isAllowedOrigin(HttpServletRequest request) {
    return properties.getOrigin().equals(request.getHeader(HttpHeaders.ORIGIN));
  }
}
