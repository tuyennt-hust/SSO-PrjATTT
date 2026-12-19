package com.hust.sso.core.security;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class LabProbeAuditTest {
  @Test
  void probeIsBoundToOneBrowserAndConsumedOnceBeforeDeadline() {
    var store = new LabProbeTransactions();
    Instant t = Instant.EPOCH;
    var pending = store.start("fixture", t).orElseThrow();
    assertTrue(store.consume(pending.state(), "other", t).isEmpty());
    assertEquals(pending, store.consume(pending.state(), pending.binding(), t.plusSeconds(119)).orElseThrow());
    assertTrue(store.consume(pending.state(), pending.binding(), t.plusSeconds(119)).isEmpty());
    var expired = store.start("fixture", t).orElseThrow();
    assertTrue(store.consume(expired.state(), expired.binding(), t.plusSeconds(120)).isEmpty());
  }

  @Test
  void auditOnlyProjectsApprovedFieldsAndLimitsTheSourceWindow() {
    var event = Map.<String, Object>of("type", "LOGIN", "time", 1000L, "clientId", "student-portal",
        "userId", "test-user", "ipAddress", "192.0.2.1", "details", Map.of("arbitrary", "ignored"));
    var events = LabAuditController.filter(Collections.nCopies(40, event));
    assertEquals(30, events.size());
    assertEquals(new LabAuditController.Event("keycloak", "LOGIN", "student-portal",
        Instant.ofEpochSecond(1), "success"), events.getFirst());
    assertTrue(LabAuditController.filter(List.of(Map.of("type", "CLIENT_LOGIN", "time", 1000L))).isEmpty());
  }
}
