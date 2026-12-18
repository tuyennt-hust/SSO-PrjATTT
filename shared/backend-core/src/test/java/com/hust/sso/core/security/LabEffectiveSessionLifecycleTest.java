package com.hust.sso.core.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.endpoint.RestClientRefreshTokenTokenResponseClient;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.OAuth2RefreshToken;
import org.springframework.security.oauth2.core.endpoint.OAuth2AccessTokenResponse;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

class LabEffectiveSessionLifecycleTest {
  private static final String RP = "student-portal";
  private static final String SUBJECT = "fixture-subject";
  private static final String ISSUER = "https://issuer.example.test";
  private final LabBffProperties properties = new LabBffProperties();
  private final LabSessionStore sessions = new LabSessionStore(properties);
  private final OAuth2AuthorizedClientRepository clients = mock(OAuth2AuthorizedClientRepository.class);
  private final RestClientRefreshTokenTokenResponseClient refresh =
      mock(RestClientRefreshTokenTokenResponseClient.class);
  private final JwtDecoder access = mock(JwtDecoder.class);
  private final MockHttpSession browser = new MockHttpSession() {
    @Override
    public Accessor getAccessor() {
      return action -> action.accept(this);
    }
  };
  private final Instant now = Instant.now();
  private final LabEffectiveSessionFilter filter =
      new LabEffectiveSessionFilter(properties, sessions, clients, refresh, access, ignored -> access);

  @BeforeEach
  void authenticateFixture() {
    properties.setRegistrationId(RP);
    properties.setIssuerUri(ISSUER);
    var principal = new DefaultOidcUser(List.of(), OidcIdToken.withTokenValue("synthetic-id")
        .subject(SUBJECT).issuedAt(now.minusSeconds(100)).expiresAt(now.plusSeconds(100)).build());
    SecurityContextHolder.getContext().setAuthentication(new OAuth2AuthenticationToken(
        principal, List.of(), RP));
  }

  @AfterEach
  void clearAuthentication() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void deniesIdleExpiredSessionBeforeRefresh() throws Exception {
    setSession(now.minusSeconds(601), now.plusSeconds(600));
    assertEquals(401, businessStatus());
    verifyNoInteractions(clients, refresh, access);
  }

  @Test
  void deniesAbsoluteExpiredSessionBeforeRefresh() throws Exception {
    setSession(now.minusSeconds(1), now.minusSeconds(1));
    assertEquals(401, businessStatus());
    verifyNoInteractions(clients, refresh, access);
  }

  @Test
  void deniesMissingEffectiveSession() throws Exception {
    assertEquals(401, businessStatus());
    verifyNoInteractions(clients, refresh, access);
  }

  @ParameterizedTest
  @CsvSource({"false, false", "true, false", "false, true"})
  void overlappingRequestsUseTheVerifiedRolesAfterOneRefresh(boolean retainTeacher,
      boolean signedExpiryComesFirst) throws Exception {
    setSession(now.minusSeconds(10), now.plusSeconds(600));
    var registration = ClientRegistration.withRegistrationId(RP).clientId(RP)
        .clientSecret("fixture-only").authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
        .redirectUri("https://student.example.test/callback")
        .authorizationUri(ISSUER + "/auth").tokenUri(ISSUER + "/token").build();
    var expired = new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "synthetic-expired",
        now.minusSeconds(180), now.plusSeconds(signedExpiryComesFirst ? 120 : -1));
    if (signedExpiryComesFirst) {
      when(access.decode("synthetic-expired")).thenReturn(Jwt.withTokenValue("synthetic-expired")
          .header("alg", "RS256").subject(SUBJECT).audience(List.of(RP)).claim("azp", RP)
          .expiresAt(now.minusSeconds(1)).build());
    }
    var client = new AtomicReference<>(new OAuth2AuthorizedClient(registration, SUBJECT, expired,
        new OAuth2RefreshToken("synthetic-refresh", now.minusSeconds(180))));
    when(clients.loadAuthorizedClient(eq(RP), any(), any())).thenAnswer(call -> client.get());
    org.mockito.Mockito.doAnswer(call -> {
      client.set(call.getArgument(0));
      return null;
    }).when(clients).saveAuthorizedClient(any(), any(), any(), any());

    var enteredRefresh = new CountDownLatch(1);
    var secondReady = new CountDownLatch(1);
    when(refresh.getTokenResponse(any())).thenAnswer(call -> {
      enteredRefresh.countDown();
      assertTrue(secondReady.await(5, TimeUnit.SECONDS));
      return OAuth2AccessTokenResponse.withToken("synthetic-new")
          .tokenType(OAuth2AccessToken.TokenType.BEARER).expiresIn(180).build();
    });
    var roles = retainTeacher ? List.of("STUDENT", "TEACHER") : List.of("STUDENT");
    when(access.decode("synthetic-new")).thenReturn(Jwt.withTokenValue("synthetic-new")
        .header("alg", "RS256").subject(SUBJECT).audience(List.of(RP)).claim("azp", RP)
        .claim("realm_access", java.util.Map.of("roles", roles)).expiresAt(now.plusSeconds(180)).build());

    var oldPrincipal = (DefaultOidcUser) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    var previous = new OAuth2AuthenticationToken(oldPrincipal,
        List.of(new SimpleGrantedAuthority("ROLE_STUDENT"), new SimpleGrantedAuthority("ROLE_TEACHER")), RP);
    var first = CompletableFuture.supplyAsync(() -> admittedRoles(previous, null));
    assertTrue(enteredRefresh.await(5, TimeUnit.SECONDS));
    var second = CompletableFuture.supplyAsync(() -> admittedRoles(previous, secondReady));
    var expected = roles.stream().map(role -> "ROLE_" + role).toList();
    assertEquals(expected, first.get(5, TimeUnit.SECONDS));
    assertEquals(expected, second.get(5, TimeUnit.SECONDS));
    verify(refresh).getTokenResponse(any());
  }

  private List<String> admittedRoles(OAuth2AuthenticationToken authentication, CountDownLatch ready) {
    SecurityContextHolder.getContext().setAuthentication(authentication);
    try {
      var request = new MockHttpServletRequest("GET", "/api/grades");
      request.setSession(browser);
      var authorities = new AtomicReference<List<String>>();
      if (ready != null) {
        ready.countDown();
      }
      filter.doFilter(request, new MockHttpServletResponse(), (ignoredRequest, ignoredResponse) ->
          authorities.set(SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
              .map(GrantedAuthority::getAuthority).toList()));
      return authorities.get();
    } catch (java.io.IOException | jakarta.servlet.ServletException failure) {
      throw new AssertionError(failure);
    } finally {
      SecurityContextHolder.clearContext();
    }
  }

  @Test
  void servletExpiryDoesNotWaitForTheStoreMonitor() throws Exception {
    setSession(now.minusSeconds(10), now.plusSeconds(600));
    sessions.attach(browser);
    String id = browser.getId();
    synchronized (sessions) {
      CompletableFuture.runAsync(browser::invalidate).get(5, TimeUnit.SECONDS);
    }
    assertTrue(sessions.peekValid(id, now).isEmpty());
  }

  @Test
  void lateRefreshCannotRestoreSessionAfterBackChannelInvalidation() throws Exception {
    setSession(now.minusSeconds(10), now.plusSeconds(600));
    sessions.attach(browser);
    var registration = ClientRegistration.withRegistrationId(RP).clientId(RP)
        .clientSecret("fixture-only").authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
        .redirectUri("https://student.example.test/callback")
        .authorizationUri(ISSUER + "/auth").tokenUri(ISSUER + "/token").build();
    var expired = new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "synthetic-expired",
        now.minusSeconds(180), now.minusSeconds(1));
    when(clients.loadAuthorizedClient(eq(RP), any(), any())).thenReturn(
        new OAuth2AuthorizedClient(registration, SUBJECT, expired,
            new OAuth2RefreshToken("synthetic-refresh", now.minusSeconds(180))));
    when(refresh.getTokenResponse(any())).thenAnswer(call -> {
      var invalidated = CompletableFuture.supplyAsync(
          () -> sessions.invalidateByOidcSid(ISSUER, RP, "fixture-sid", now));
      assertEquals(1, invalidated.get(5, TimeUnit.SECONDS));
      return OAuth2AccessTokenResponse.withToken("synthetic-new")
          .tokenType(OAuth2AccessToken.TokenType.BEARER).expiresIn(180).build();
    });
    when(access.decode("synthetic-new")).thenReturn(Jwt.withTokenValue("synthetic-new")
        .header("alg", "RS256").subject(SUBJECT).audience(List.of(RP)).claim("azp", RP)
        .expiresAt(now.plusSeconds(180)).build());

    assertEquals(401, businessStatus());
    verify(refresh).getTokenResponse(any());
    verify(clients, never()).saveAuthorizedClient(any(), any(), any(), any());
    assertTrue(browser.isInvalid());
  }

  private void setSession(Instant lastActivity, Instant absoluteExpiry) {
    sessions.save(new LabSessionRecord(browser.getId(), RP, SUBJECT, "Fixture", List.of("STUDENT"),
        now.minusSeconds(1000), lastActivity, absoluteExpiry, ISSUER, RP, "fixture-sid",
        "ID Token", now.plusSeconds(100), now.minusSeconds(100)), now.minusSeconds(100));
  }

  private int businessStatus() throws Exception {
    var request = new MockHttpServletRequest("GET", "/api/grades");
    request.setSession(browser);
    var response = new MockHttpServletResponse();
    var chain = new MockFilterChain();
    filter.doFilter(request, response, chain);
    assertNull(chain.getRequest());
    return response.getStatus();
  }
}
