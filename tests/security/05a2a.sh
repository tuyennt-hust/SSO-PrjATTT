#!/bin/sh
# Run only in a disposable, offline container with the documented read-only mounts.
set -eu
cd "$(mktemp -d)"
grep -q 'backend-core' /student/pom.xml
cp -r /student/src .
sed '26,37d' /student/pom.xml > pom.xml
cp -r /src/src/main/java/* src/main/java/
cp -r /src/src/test/java/* src/test/java/

core=src/test/java/com/hust/sso/core/security
cp /tests/functional/AcceptanceJwtTest.java "$core/"
student=src/test/java/com/hust/sso/student/StudentPortalSecurityTests.java
sed -i '$d' "$student"
cat >> "$student" <<'JAVA'
  @Test
  void sameSessionLogout() throws Exception {
    var session = new MockHttpSession();
    var id = session.getId();
    mockMvc.perform(post("/logout/local").header("Origin", properties.getOrigin())
        .with(fixture.authenticated(session, "fixture", "STUDENT", "fixture-only")))
        .andExpect(status().isForbidden());
    mockMvc.perform(get("/api/session").session(session)).andExpect(status().isOk());
    mockMvc.perform(post("/logout/local").session(session).with(csrf())
        .header("Origin", "https://other.invalid")).andExpect(status().isForbidden());
    mockMvc.perform(get("/api/session").session(session)).andExpect(status().isOk());
    mockMvc.perform(post("/logout/local").session(session).with(csrf())
        .header("Origin", properties.getOrigin())).andExpect(status().is3xxRedirection());
    org.junit.jupiter.api.Assertions.assertTrue(sessionStore.peekValid(id, java.time.Instant.now()).isEmpty());
  }
}
JAVA
logout="$core/BackChannelLogoutValidatorTest.java"
sed -i '$d' "$logout"
cat >> "$logout" <<'JAVA'
  @Test
  void scopedLogout() throws Exception {
    var p = createProps();
    var store = new LabSessionStore(p);
    var service = createService(p, store);
    var now = Instant.now();
    var rp = p.getRegistrationId();
    var event = LabBackChannelLogoutService.BACKCHANNEL_EVENT_URI;
    assertTrue(store.save(login(p, "live", now), now));
    assertTrue(store.save(new LabSessionRecord("second", rp, "fixture", "Fixture",
        List.of("STUDENT"), now, now, now.plusSeconds(600), p.getIssuerUri(), rp,
        "other", "ID Token", now.plusSeconds(180), now), now));
    for (String error : List.of("aud", "event", "missing")) {
      var invalid = signToken(primaryKeys, "logout+jwt", p.getIssuerUri(),
          error.equals("aud") ? "different" : rp, "live", error,
          error.equals("missing") ? null : Map.of(error.equals("event") ? "other" : event, Map.of()), null);
      assertThrows(InvalidLogoutTokenException.class, () -> service.processLogoutToken(rp, invalid));
      assertTrue(store.peekValid("local-fixture", Instant.now()).isPresent());
      assertTrue(store.peekValid("second", Instant.now()).isPresent());
    }
    for (var scope : List.of("issuer", "client")) {
      assertTrue(store.save(new LabSessionRecord(scope, rp, "fixture", "Fixture",
          List.of("STUDENT"), now, now, now.plusSeconds(600),
          scope.equals("issuer") ? "https://other.invalid" : p.getIssuerUri(),
          scope.equals("client") ? "different" : rp, "live", "ID Token", now.plusSeconds(180), now), now));
    }
    var valid = signToken(primaryKeys, "logout+jwt", p.getIssuerUri(), rp, "live",
        "control", Map.of(event, Map.of()), null);
    assertEquals(1, service.processLogoutToken(rp, valid));
    assertTrue(store.peekValid("local-fixture", Instant.now()).isEmpty());
    assertThrows(InvalidLogoutTokenException.class, () -> service.processLogoutToken(rp, valid));
    assertTrue(store.peekValid("second", Instant.now()).isPresent());
    assertTrue(store.peekValid("issuer", Instant.now()).isPresent());
    assertTrue(store.peekValid("client", Instant.now()).isPresent());
  }
}
JAVA
life="$core/LabEffectiveSessionLifecycleTest.java"
# In the concurrent positive control, verify each publication and final pair.
sed -i '/void overlappingRequestsUseTheVerifiedRolesAfterOneRefresh/,/^  }/ {
  s/withToken("synthetic-new")/withToken("synthetic-new").refreshToken("rotated")/
  /client.set(call.getArgument(0));/i\      OAuth2AuthorizedClient next = call.getArgument(0); assertPair(next);
  /verify(refresh).getTokenResponse(any());/a\    assertPair(client.get());
}' "$life"
sed -i '$d' "$life"
cat >> "$life" <<'JAVA'
  private static void assertPair(OAuth2AuthorizedClient value) {
    assertTrue("synthetic-new".equals(value.getAccessToken().getTokenValue()));
    assertTrue("rotated".equals(value.getRefreshToken().getTokenValue()));
  }
  @org.junit.jupiter.params.ParameterizedTest
  @org.junit.jupiter.params.provider.ValueSource(booleans = {true, false})
  void refusedRefresh(boolean refused) throws Exception {
    setSession(now.minusSeconds(10), now.plusSeconds(600));
    sessions.attach(browser);
    var id = browser.getId();
    var registration = ClientRegistration.withRegistrationId(RP).clientId(RP)
        .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
        .redirectUri("https://fixture.invalid/callback")
        .authorizationUri(ISSUER + "/auth").tokenUri(ISSUER + "/token").build();
    var expired = new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "old",
        now.minusSeconds(180), now.minusSeconds(1));
    when(clients.loadAuthorizedClient(eq(RP), any(), any())).thenReturn(
        new OAuth2AuthorizedClient(registration, SUBJECT, expired,
            new OAuth2RefreshToken("fixture", now.minusSeconds(180))));
    if (refused) {
      when(refresh.getTokenResponse(any())).thenThrow(new org.springframework.security.oauth2.core.OAuth2AuthorizationException(
          new org.springframework.security.oauth2.core.OAuth2Error("invalid_grant")));
    } else {
      when(refresh.getTokenResponse(any())).thenReturn(OAuth2AccessTokenResponse.withToken("changed")
          .tokenType(OAuth2AccessToken.TokenType.BEARER).expiresIn(180).build());
      when(access.decode("changed")).thenReturn(Jwt.withTokenValue("changed")
          .header("alg", "RS256").subject("different").audience(List.of(RP)).claim("azp", RP)
          .expiresAt(now.plusSeconds(180)).build());
    }
    assertEquals(401, businessStatus());
    verify(refresh).getTokenResponse(any());
    verify(clients, never()).saveAuthorizedClient(any(), any(), any(), any());
    assertTrue(sessions.peekValid(id, now).isEmpty());
  }
}
JAVA
mvn -B -o -Dmaven.repo.local=/cache '-Dtest=StudentPortalSecurityTests#sameSessionLogout,BackChannelLogoutValidatorTest#scopedLogout,LabEffectiveSessionLifecycleTest,AcceptanceJwtTest' test > log 2>&1 || {
  grep -E 'Tests run:|^\[ERROR\] (com.hust|/tmp)' log | cut -c1-155 | head -12
  exit 1
}
grep 'Tests run:' log
