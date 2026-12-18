package com.hust.sso.core.security;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

public record LabSessionFixture(
    LabBffProperties properties,
    LabSessionStore sessions,
    ClientRegistrationRepository registrations,
    OAuth2AuthorizedClientRepository clients,
    JwtDecoder decoder) {

  public RequestPostProcessor authenticated(String username, String role) {
    return authenticated(new MockHttpSession(), username, role, "sid-" + username);
  }

  public RequestPostProcessor authenticated(
      MockHttpSession session, String username, String role, String sid) {
    Instant now = Instant.now();
    var authority = new SimpleGrantedAuthority("ROLE_" + role);
    var idToken = OidcIdToken.withTokenValue("fixture-id-token")
        .subject(username).claim("preferred_username", username)
        .issuedAt(now).expiresAt(now.plusSeconds(180)).build();
    var user = new DefaultOidcUser(List.of(authority), idToken);
    var principal = new OAuth2AuthenticationToken(user, List.of(authority), properties.getRegistrationId());
    String accessValue = "fixture-access-" + UUID.randomUUID();
    var token = new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, accessValue,
        now, now.plusSeconds(180));
    when(decoder.decode(accessValue)).thenReturn(Jwt.withTokenValue(accessValue).header("alg", "RS256")
        .subject(username).audience(List.of(properties.getRegistrationId()))
        .claim("azp", properties.getRegistrationId()).claim("roles", List.of(role))
        .issuedAt(now).expiresAt(now.plusSeconds(180)).build());
    var client = new OAuth2AuthorizedClient(
        registrations.findByRegistrationId(properties.getRegistrationId()), username, token);
    sessions.save(new LabSessionRecord(session.getId(), properties.getAppId(), username,
        username, List.of(role), now, now, now.plusSeconds(1800), properties.getIssuerUri(),
        properties.getRegistrationId(), sid, "ID Token", now.plusSeconds(180), now), now);

    return request -> {
      request.setSession(session);
      clients.saveAuthorizedClient(client, principal, request, new MockHttpServletResponse());
      return authentication(principal).postProcessRequest(request);
    };
  }
}
