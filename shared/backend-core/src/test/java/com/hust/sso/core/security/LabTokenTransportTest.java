package com.hust.sso.core.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withBadRequest;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.core.OAuth2AuthorizationException;
import org.springframework.security.oauth2.core.endpoint.OAuth2AccessTokenResponse;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class LabTokenTransportTest {
  private static final String TOKEN_ENDPOINT = "https://issuer.example.test/token";

  @Test
  void decodesOAuthResponsesAndPreservesProviderErrorCodes() {
    var builder = RestClient.builder();
    var mock = MockRestServiceServer.bindTo(builder).build();
    var client = LabSecurityConfiguration.buildTokenTransport(builder);
    mock.expect(requestTo(TOKEN_ENDPOINT))
        .andRespond(withSuccess(
            "{\"access_token\":\"synthetic\",\"token_type\":\"Bearer\",\"expires_in\":180}",
            MediaType.APPLICATION_JSON));
    mock.expect(requestTo(TOKEN_ENDPOINT))
        .andRespond(withBadRequest().contentType(MediaType.APPLICATION_JSON)
            .body("{\"error\":\"invalid_grant\"}"));

    var tokens = client.post().uri(TOKEN_ENDPOINT).retrieve().body(OAuth2AccessTokenResponse.class);
    assertEquals("synthetic", tokens.getAccessToken().getTokenValue());
    var failure = assertThrows(OAuth2AuthorizationException.class,
        () -> client.post().uri(TOKEN_ENDPOINT).retrieve().body(OAuth2AccessTokenResponse.class));
    assertEquals("invalid_grant", failure.getError().getErrorCode());
    mock.verify();
  }
}
