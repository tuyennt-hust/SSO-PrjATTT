package com.hust.sso.core.security;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2LoginAuthenticationToken;
import org.springframework.security.oauth2.client.oidc.authentication.OidcAuthorizationCodeAuthenticationProvider;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.core.endpoint.*;
import org.springframework.security.oauth2.jwt.Jwt;
import static org.junit.jupiter.api.Assertions.*;

class CallbackAcceptanceTest {
  @Test
  void nonceAndProviderErrorStopBeforeUserLoading() {
    String redirect = "https://rp.invalid/callback";
    var registration = ClientRegistration.withRegistrationId("fixture").clientId("rp")
        .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
        .redirectUri(redirect).authorizationUri("https://idp.invalid/auth")
        .tokenUri("https://idp.invalid/token").scope("openid").build();
    var loads = new AtomicInteger();
    var exchanges = new AtomicInteger();
    var provider = new OidcAuthorizationCodeAuthenticationProvider(grant -> {
      exchanges.incrementAndGet();
      var request = grant.getAuthorizationExchange().getAuthorizationRequest();
      // Model only the token endpoint error contract, never call a live IdP.
      if ("refused".equals(request.getAttribute("code_verifier"))) {
        throw new OAuth2AuthorizationException(new OAuth2Error("invalid_grant"));
      }
      return OAuth2AccessTokenResponse.withToken("fixture")
          .tokenType(OAuth2AccessToken.TokenType.BEARER).expiresIn(60)
          .additionalParameters(Map.of("id_token", "fixture")).build();
    }, request -> {
      loads.incrementAndGet();
      throw new AssertionError("Unexpected user lookup");
    });
    provider.setJwtDecoderFactory(client -> value -> Jwt.withTokenValue("fixture")
        .header("alg", "RS256").subject("fixture").claim("nonce", "unrelated")
        .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60)).build());
    for (String verdict : java.util.List.of("invalid_nonce", "invalid_grant")) {
      var request = OAuth2AuthorizationRequest.authorizationCode()
          .authorizationUri("https://idp.invalid/auth").clientId("rp")
          .redirectUri(redirect).state("fixture").scope("openid")
          .attributes(a -> {
            a.put("nonce", "expected");
            a.put("code_verifier", verdict.equals("invalid_grant") ? "refused" : "fixture");
          }).build();
      var response = OAuth2AuthorizationResponse.success("fixture").state("fixture")
          .redirectUri(redirect).build();
      var login = new OAuth2LoginAuthenticationToken(registration,
          new OAuth2AuthorizationExchange(request, response));
      var error = assertThrows(OAuth2AuthenticationException.class, () -> provider.authenticate(login));
      assertEquals(verdict, error.getError().getErrorCode());
      assertFalse(login.isAuthenticated());
      assertNull(SecurityContextHolder.getContext().getAuthentication());
    }
    assertEquals(2, exchanges.get());
    assertEquals(0, loads.get());
  }
}
