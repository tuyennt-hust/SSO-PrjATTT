#!/bin/sh
# Offline container only. Fail closed if the baseline POM or test layout changes.
set -eu
cd "$(mktemp -d)"
test "$(sed -n '26,37p' /student/pom.xml | grep -c '<artifactId>backend-core</artifactId>')" = 2
cp -r /student/src .
sed '26,37d' /student/pom.xml > pom.xml
cp -r /src/src/main/java/* src/main/java/
cp -r /src/src/test/java/* src/test/java/
student=src/test/java/com/hust/sso/student/StudentPortalSecurityTests.java
sed -i '$d' "$student"
cat >> "$student" <<'JAVA'
  @Test
  void statusPollingAcrossIdle() throws Exception {
    var browser = new MockHttpSession();
    String allowed = "https://visualizer.hust-sso.test";
    String path = "/api/session/status";
    mockMvc.perform(get("/api/session").with(
        fixture.authenticated(browser, "fixture", "STUDENT", "fixture-sid")))
        .andExpect(status().isOk());
    mockMvc.perform(get(path).session(browser).header("Origin", "https://other.invalid"))
        .andExpect(status().isForbidden())
        .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    var now = Instant.now();
    var last = now.minus(properties.getIdleTimeout()).plusSeconds(3);
    var deadline = last.plus(properties.getIdleTimeout());
    var record = new com.hust.sso.core.session.LabSessionRecord(browser.getId(),
        properties.getAppId(), "fixture", "Fixture", java.util.List.of("STUDENT"),
        last.minusSeconds(1), last, now.plusSeconds(600), properties.getIssuerUri(),
        properties.getRegistrationId(), "fixture-sid", "Access Token", now.minusSeconds(1), last);
    org.junit.jupiter.api.Assertions.assertTrue(sessionStore.save(record, last));
    org.mockito.Mockito.clearInvocations(accessTokens);
    for (int i = 0; i < 3; i++) {
      mockMvc.perform(get(path).session(browser).header("Origin", allowed))
          .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
          .andExpect(header().string("Access-Control-Allow-Origin", allowed))
          .andExpect(jsonPath("$.status").value("active"))
          .andExpect(jsonPath("$.tokenMetadata.expiryState").value("expired"))
          .andExpect(jsonPath("$.*", org.hamcrest.Matchers.hasSize(4)))
          .andExpect(jsonPath("$.tokenMetadata.*", org.hamcrest.Matchers.hasSize(5)));
      assertEquals(record, sessionStore.peekValid(browser.getId(), Instant.now()).orElseThrow());
      Thread.sleep(400);
    }
    Thread.sleep(Math.max(0L, java.time.Duration.between(Instant.now(), deadline).toMillis()+150));
    mockMvc.perform(get(path).session(browser).header("Origin", allowed))
        .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("inactive"))
        .andExpect(jsonPath("$.tokenMetadata").doesNotExist());
    org.mockito.Mockito.verifyNoInteractions(accessTokens);
  }
}
JAVA
life=src/test/java/com/hust/sso/core/security/LabEffectiveSessionLifecycleTest.java
sed -i '$d' "$life"
cat >> "$life" <<'JAVA'
  @Test
  void observationSkipsRefresh() throws Exception {
    setSession(now.minusSeconds(10), now.plusSeconds(600));
    var registration = ClientRegistration.withRegistrationId(RP).clientId(RP)
        .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
        .redirectUri("https://fixture.invalid/callback")
        .authorizationUri(ISSUER + "/auth").tokenUri(ISSUER + "/token").build();
    var expired = new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER,
        "fixture", now.minusSeconds(180), now.minusSeconds(1));
    var eligible = new OAuth2AuthorizedClient(registration, SUBJECT, expired,
        new OAuth2RefreshToken("fixture", now.minusSeconds(180)));
    org.mockito.Mockito.doReturn(eligible).when(clients).loadAuthorizedClient(eq(RP), any(), any());
    var request = new MockHttpServletRequest("GET", "/api/session/status");
    request.setSession(browser);
    var chain = new MockFilterChain();
    filter.doFilter(request, new MockHttpServletResponse(), chain);
    assertEquals(request, chain.getRequest());
    verifyNoInteractions(clients, refresh, access);
  }
}
JAVA
cp /tests/security/CallbackAcceptanceTest.java src/test/java/com/hust/sso/core/security/
mvn -B -o -Dmaven.repo.local=/cache '-Dtest=StudentPortalSecurityTests#statusPollingAcrossIdle,LabEffectiveSessionLifecycleTest#observationSkipsRefresh,CallbackAcceptanceTest' test > log 2>&1 || {
  grep -E 'Tests run:|^\[ERROR\] (com.hust|/tmp)|AssertionError: Status' log | cut -c1-140 | head -8
  exit 1
}
grep 'Tests run:' log
