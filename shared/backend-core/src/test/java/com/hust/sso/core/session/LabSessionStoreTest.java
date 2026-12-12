package com.hust.sso.core.session;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.hust.sso.core.config.LabBffProperties;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class LabSessionStoreTest {

  @Test
  void enforcesIdleAndAbsoluteExpiryAndSupportsBackChannelInvalidation() {
    LabBffProperties props = new LabBffProperties();
    props.setIdleTimeout(Duration.ofMinutes(10));
    props.setMaxLifetime(Duration.ofMinutes(30));

    LabSessionStore store = new LabSessionStore(props);
    Instant t0 = Instant.parse("2026-12-12T01:00:00Z");

    store.save(
        new LabSessionRecord(
            "sess-1",
            "student-portal",
            "lab-student",
            "Student Fixture",
            List.of("STUDENT"),
            t0,
            t0,
            t0.plus(Duration.ofMinutes(30)),
            "https://idp.hust-sso.test/realms/hust-sso-lab",
            "student-portal",
            "sid-abc",
            "ID Token",
            t0.plus(Duration.ofMinutes(3)),
            t0));

    // peekValid does not extend idle
    assertTrue(store.peekValid("sess-1", t0.plus(Duration.ofMinutes(9))).isPresent());
    assertTrue(store.peekValid("sess-1", t0.plus(Duration.ofMinutes(11))).isEmpty());

    // touchBusinessActivity extends idle within absolute lifetime
    store.save(
        new LabSessionRecord(
            "sess-2",
            "student-portal",
            "lab-student",
            "Student Fixture",
            List.of("STUDENT"),
            t0,
            t0,
            t0.plus(Duration.ofMinutes(30)),
            "https://idp.hust-sso.test/realms/hust-sso-lab",
            "student-portal",
            "sid-xyz",
            "ID Token",
            t0.plus(Duration.ofMinutes(3)),
            t0));

    assertTrue(store.touchBusinessActivity("sess-2", t0.plus(Duration.ofMinutes(8))).isPresent());
    assertTrue(store.peekValid("sess-2", t0.plus(Duration.ofMinutes(15))).isPresent());
    assertTrue(store.peekValid("sess-2", t0.plus(Duration.ofMinutes(31))).isEmpty());

    // Back-channel invalidation by (issuer, clientId, sid)
    store.save(
        new LabSessionRecord(
            "sess-3",
            "student-portal",
            "lab-student",
            "Student Fixture",
            List.of("STUDENT"),
            t0,
            t0,
            t0.plus(Duration.ofMinutes(30)),
            "https://idp.hust-sso.test/realms/hust-sso-lab",
            "student-portal",
            "sid-slo",
            "ID Token",
            t0.plus(Duration.ofMinutes(3)),
            t0));

    assertEquals(
        1,
        store.invalidateByOidcSid(
            "https://idp.hust-sso.test/realms/hust-sso-lab", "student-portal", "sid-slo"));
    assertTrue(store.peekValid("sess-3", t0.plusSeconds(10)).isEmpty());

    // JTI replay protection
    assertTrue(store.markLogoutJtiIfNew("jti-1", t0.plusSeconds(120), t0));
    assertFalse(store.markLogoutJtiIfNew("jti-1", t0.plusSeconds(120), t0.plusSeconds(10)));
  }
}
