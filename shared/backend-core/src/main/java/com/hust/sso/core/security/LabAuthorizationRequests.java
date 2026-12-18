package com.hust.sso.core.security;

import static com.hust.sso.core.config.LabBffProperties.LOGIN_TRANSACTION_TTL;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Clock;
import java.time.Instant;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.client.web.HttpSessionOAuth2AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.web.util.WebUtils;

final class LabAuthorizationRequests implements AuthorizationRequestRepository<OAuth2AuthorizationRequest> {
  private static final String DEADLINE = LabAuthorizationRequests.class.getName() + ".deadline";

  private final HttpSessionOAuth2AuthorizationRequestRepository delegate =
      new HttpSessionOAuth2AuthorizationRequestRepository();
  private final Clock clock;

  LabAuthorizationRequests(Clock clock) {
    this.clock = clock;
  }

  @Override
  public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
    var saved = delegate.loadAuthorizationRequest(request);
    return isCurrent(saved) ? saved : null;
  }

  @Override
  public void saveAuthorizationRequest(OAuth2AuthorizationRequest authorization,
      HttpServletRequest request, HttpServletResponse response) {
    var session = request.getSession(authorization != null);
    if (session == null) {
      return;
    }
    synchronized (WebUtils.getSessionMutex(session)) {
      var saved = authorization == null ? null : OAuth2AuthorizationRequest.from(authorization)
          .attributes(attributes -> attributes.put(DEADLINE, clock.instant().plus(LOGIN_TRANSACTION_TTL)))
          .build();
      delegate.saveAuthorizationRequest(saved, request, response);
    }
  }

  @Override
  public OAuth2AuthorizationRequest removeAuthorizationRequest(HttpServletRequest request,
      HttpServletResponse response) {
    var session = request.getSession(false);
    if (session == null) {
      return null;
    }
    synchronized (WebUtils.getSessionMutex(session)) {
      var saved = delegate.removeAuthorizationRequest(request, response);
      if (!isCurrent(saved)) {
        return null;
      }
      request.setAttribute(DEADLINE, saved.getAttribute(DEADLINE));
      return saved;
    }
  }

  static boolean callbackIsCurrent(HttpServletRequest request, Instant now) {
    return request.getAttribute(DEADLINE) instanceof Instant expiry && now.isBefore(expiry);
  }

  private boolean isCurrent(OAuth2AuthorizationRequest saved) {
    return saved != null && saved.getAttributes().get(DEADLINE) instanceof Instant expiry
        && clock.instant().isBefore(expiry);
  }
}
