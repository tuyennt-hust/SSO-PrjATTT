package com.hust.sso.core.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;

class LabAuthorizationRequestsTest {
  private static final Instant START = Instant.parse("2026-12-18T00:00:00Z");
  private final MockHttpSession browser = new MockHttpSession();
  private final MockHttpServletResponse response = new MockHttpServletResponse();

  @Test
  void currentRequestPreservesOAuthAttributesAndIsConsumedOnce() {
    saveTransaction();
    var repository = at(119);
    var callback = callback(browser, "fixture-state");
    var authorization = repository.removeAuthorizationRequest(callback, response);
    assertEquals("fixture-state", authorization.getState());
    assertEquals("fixture-nonce", authorization.getAttribute("nonce"));
    assertEquals("fixture-verifier", authorization.getAttribute("code_verifier"));
    assertTrue(LabAuthorizationRequests.callbackIsCurrent(callback, START.plusSeconds(119)));
    assertFalse(LabAuthorizationRequests.callbackIsCurrent(callback, START.plusSeconds(120)));
    assertNull(repository.removeAuthorizationRequest(callback(browser, "fixture-state"), response));
  }

  @Test
  void expiresAtExactlyTwoMinutes() {
    saveTransaction();
    var callback = callback(browser, "fixture-state");
    assertNull(at(120).loadAuthorizationRequest(callback));
    assertNull(at(120).removeAuthorizationRequest(callback, response));
    assertFalse(LabAuthorizationRequests.callbackIsCurrent(callback, START.plusSeconds(120)));
  }

  @Test
  void missingOrMismatchedTransactionDoesNotConsumeTheBrowserRequest() {
    saveTransaction();
    var repository = at(10);
    assertNull(repository.removeAuthorizationRequest(callback(new MockHttpSession(), "fixture-state"), response));
    assertNull(repository.removeAuthorizationRequest(callback(browser, "wrong-state"), response));
    assertEquals("fixture-state", repository.removeAuthorizationRequest(
        callback(browser, "fixture-state"), response).getState());
  }

  private void saveTransaction() {
    var authorization = OAuth2AuthorizationRequest.authorizationCode()
        .authorizationUri("https://issuer.example.test/authorize").clientId("fixture-rp")
        .state("fixture-state").attributes(attributes -> {
          attributes.put("nonce", "fixture-nonce");
          attributes.put("code_verifier", "fixture-verifier");
        }).build();
    at(0).saveAuthorizationRequest(authorization, callback(browser, null), response);
  }

  private static LabAuthorizationRequests at(long elapsedSeconds) {
    return new LabAuthorizationRequests(Clock.fixed(START.plusSeconds(elapsedSeconds), ZoneOffset.UTC));
  }

  private static MockHttpServletRequest callback(MockHttpSession session, String state) {
    var request = new MockHttpServletRequest();
    request.setSession(session);
    if (state != null) {
      request.setParameter("state", state);
    }
    return request;
  }
}
