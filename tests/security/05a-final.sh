#!/bin/sh
# Offline Maven container with read-only mounts as documented in 05A-FINAL.
set -eu
cd "$(mktemp -d)"
# Only splice the two complete backend-core dependencies at this checkpoint.
sed -n '26,37p' /student/pom.xml | awk '
  /<dependency>/ { opened++; inside=1 }
  /<artifactId>backend-core<\/artifactId>/ && inside { core++ }
  /<\/dependency>/ { if (core != opened) exit 1; closed++; inside=0 }
  END { if (opened!=2 || closed!=2 || core!=2 || inside) exit 1 }
' || { echo 'Unexpected Student POM structure' >&2; exit 1; }
cp -r /student/src .
sed '26,37d' /student/pom.xml > pom.xml
cp -r /src/src/main/java/* src/main/java/
cp -r /src/src/test/java/* src/test/java/
student=src/test/java/com/hust/sso/student/StudentPortalSecurityTests.java
tail -n 1 "$student" | tr -d '\r' | grep -qx '}' || {
  echo 'Unexpected Student test class ending' >&2
  exit 1
}
sed -i '$d' "$student"
cat >> "$student" <<'JAVA'
  @Test
  void rejectedCallbackLeavesNoBusinessSession() throws Exception {
    var browser = new MockHttpSession();
    mockMvc.perform(get("/oauth2/authorization/student-portal").session(browser))
        .andExpect(status().is3xxRedirection())
        .andExpect(header().string("Location", org.hamcrest.Matchers.containsString("code_challenge_method=S256")));
    mockMvc.perform(get("/login/oauth2/code/student-portal").session(browser)
        .param("state", "unbound-fixture").param("code", "synthetic"))
        .andExpect(status().is3xxRedirection())
        .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl("/login?error"));
    org.junit.jupiter.api.Assertions.assertTrue(sessionStore.peekValid(browser.getId(), java.time.Instant.now()).isEmpty());
    mockMvc.perform(get("/api/profile").session(browser)).andExpect(status().isUnauthorized());
  }
}
JAVA
mvn -B -o -Dmaven.repo.local=/cache '-Dtest=StudentPortalSecurityTests#rejectedCallbackLeavesNoBusinessSession' test > log 2>&1 || {
  grep -E '^\[ERROR\] /tmp|Tests run:|^java.lang.AssertionError: Status' log | head -6
  exit 1
}
grep 'Tests run:' log
