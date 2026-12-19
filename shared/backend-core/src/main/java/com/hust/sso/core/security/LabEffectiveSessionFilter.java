package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.jwt.JwtDecoderFactory;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.endpoint.OAuth2RefreshTokenGrantRequest;
import org.springframework.security.oauth2.client.endpoint.RestClientRefreshTokenTokenResponseClient;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.OAuth2AuthorizationException;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.HttpServerErrorException;

final class LabEffectiveSessionFilter extends OncePerRequestFilter {
  private final HttpSessionSecurityContextRepository contexts =
      new HttpSessionSecurityContextRepository();
  private final LabBffProperties properties;
  private final LabSessionStore sessions;
  private final OAuth2AuthorizedClientRepository clients;
  private final RestClientRefreshTokenTokenResponseClient refresh;
  private final JwtDecoder accessTokenDecoder;
  private final JwtDecoderFactory<ClientRegistration> idTokens;

  LabEffectiveSessionFilter(
      LabBffProperties properties, LabSessionStore sessions,
      OAuth2AuthorizedClientRepository clients, RestClientRefreshTokenTokenResponseClient refresh,
      JwtDecoder accessTokenDecoder, JwtDecoderFactory<ClientRegistration> idTokens) {
    this.properties = properties;
    this.sessions = sessions;
    this.clients = clients;
    this.refresh = refresh;
    this.accessTokenDecoder = accessTokenDecoder;
    this.idTokens = idTokens;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    String path = request.getServletPath();
    if (path.isEmpty()) {
      path = request.getRequestURI().substring(request.getContextPath().length());
    }
    return !(path.startsWith("/api/") || path.equals("/logout/local") || path.equals("/logout/sso"));
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws IOException, ServletException {
    String path = request.getRequestURI().substring(request.getContextPath().length());
    boolean observation = path.equals("/api/session") || path.equals("/api/session/status");
    boolean auditRead = path.equals("/api/visualizer/events");
    response.setHeader("Cache-Control", "no-store");
    HttpSession session = request.getSession(false);
    var authentication = SecurityContextHolder.getContext().getAuthentication();
    if (session == null || authentication == null
        || !(authentication.getPrincipal() instanceof OidcUser user)) {
      denyOrObserve(request, response, chain, observation);
      return;
    }
    String id = session.getId();
    if (sessions.peekValid(id, Instant.now()).isEmpty()) {
      if (!observation && !auditRead) {
        sessions.remove(id);
      }
      denyOrObserve(request, response, chain, observation);
      return;
    }
    if (observation || path.startsWith("/logout/")) {
      chain.doFilter(request, response);
      return;
    }

    boolean valid = false;
    try {
      synchronized (session) {
        if (sessions.peekValid(id, Instant.now()).isPresent()) {
          OAuth2AuthorizedClient client =
              clients.loadAuthorizedClient(properties.getRegistrationId(), authentication, request);
          if (client != null) {
            var expiry = client.getAccessToken().getExpiresAt();
            boolean refreshDue = expiry == null || !Instant.now().isBefore(expiry);
            Jwt token = refreshDue ? null : accessTokenDecoder.decode(client.getAccessToken().getTokenValue());
            if (token != null) {
              if (!LabSecurityConfiguration.matchesAccessTokenBinding(token, user.getSubject(),
                  properties.getRegistrationId()) || token.getExpiresAt() == null) {
                throw new JwtException("Invalid access token binding or expiration.");
              }
              refreshDue = !Instant.now().isBefore(token.getExpiresAt());
            }
            if (!refreshDue || (!auditRead && client.getRefreshToken() != null)) {
              var saved = contexts.loadDeferredContext(request).get().getAuthentication();
              OidcUser currentUser = saved != null && saved.getPrincipal() instanceof OidcUser current
                  && user.getSubject().equals(current.getSubject()) ? current : user;
              OidcIdToken idToken = currentUser.getIdToken();
              boolean idTokenUpdated = false;
              if (refreshDue) {
                var result = refresh.getTokenResponse(new OAuth2RefreshTokenGrantRequest(
                    client.getClientRegistration(), client.getAccessToken(), client.getRefreshToken()));
                Object value = result.getAdditionalParameters().get("id_token");
                if (value != null) {
                  if (!(value instanceof String rawIdToken)) {
                    throw new JwtException("Invalid refreshed ID Token.");
                  }
                  Jwt verified = idTokens.createDecoder(client.getClientRegistration()).decode(rawIdToken);
                  if (!user.getSubject().equals(verified.getSubject())) {
                    throw new JwtException("Unexpected refreshed ID Token subject.");
                  }
                  idToken = new OidcIdToken(rawIdToken, verified.getIssuedAt(), verified.getExpiresAt(),
                      verified.getClaims());
                  idTokenUpdated = true;
                }
                var nextRefresh = result.getRefreshToken();
                client = new OAuth2AuthorizedClient(client.getClientRegistration(),
                    client.getPrincipalName(), result.getAccessToken(),
                    nextRefresh == null ? client.getRefreshToken() : nextRefresh);
                token = accessTokenDecoder.decode(client.getAccessToken().getTokenValue());
              }
              synchronized (sessions) {
                if (LabSecurityConfiguration.matchesAccessToken(token, user.getSubject(),
                    properties.getRegistrationId())) {
                  // Admission snapshots verified roles while invalidation and refresh commits are excluded.
                  // Requests admitted here proceed independently of a subsequent logout.
                  var admitted = auditRead ? sessions.peekValid(id, Instant.now())
                      : sessions.touchBusinessActivity(id, Instant.now());
                  if (admitted.isPresent()) {
                    var roles = new LinkedHashSet<String>();
                    LabRoleMapper.collectFromClaimMap(token.getClaims(), roles);
                    var authorities = roles.stream()
                        .map(role -> new SimpleGrantedAuthority("ROLE_" + role)).toList();
                    var principal = new DefaultOidcUser(authorities, idToken, currentUser.getUserInfo());
                    var updated = new OAuth2AuthenticationToken(principal, authorities,
                        properties.getRegistrationId());
                    var context = SecurityContextHolder.createEmptyContext();
                    context.setAuthentication(updated);
                    if (refreshDue) {
                      clients.saveAuthorizedClient(client, updated, request, response);
                      contexts.saveContext(context, request, response);
                      sessions.updateTokenObservation(id, List.copyOf(roles), idTokenUpdated
                          ? idToken.getExpiresAt() : null, idTokenUpdated ? Instant.now() : null);
                    }
                    SecurityContextHolder.setContext(context);
                    valid = true;
                  }
                }
              }
            }
          }
        }
      }
    } catch (OAuth2AuthorizationException ex) {
      if ("server_error".equals(ex.getError().getErrorCode())
          || "temporarily_unavailable".equals(ex.getError().getErrorCode())
          || ex.getCause() instanceof ResourceAccessException
          || ex.getCause() instanceof HttpServerErrorException) {
        reject(response, 503, "idp_unavailable");
        return;
      }
    } catch (JwtException ex) {
      for (Throwable cause = ex.getCause(); cause != null; cause = cause.getCause()) {
        if (cause instanceof ResourceAccessException || cause instanceof HttpServerErrorException) {
          reject(response, 503, "idp_unavailable");
          return;
        }
      }
    } catch (IllegalStateException ex) {
      if (sessions.peekValid(id, Instant.now()).isPresent()) {
        throw ex;
      }
    }
    if (!valid) {
      if (!auditRead) sessions.remove(id);
      denyOrObserve(request, response, chain, false);
      return;
    }
    chain.doFilter(request, response);
  }

  private static void denyOrObserve(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain, boolean observation)
      throws IOException, ServletException {
    SecurityContextHolder.clearContext();
    if (observation) {
      chain.doFilter(request, response);
    } else {
      reject(response, 401, "unauthorized");
    }
  }

  private static void reject(HttpServletResponse response, int status, String code) throws IOException {
    response.setStatus(status);
    response.setContentType("application/json");
    response.getWriter().write("{\"code\":\"" + code + "\"}");
  }
}
