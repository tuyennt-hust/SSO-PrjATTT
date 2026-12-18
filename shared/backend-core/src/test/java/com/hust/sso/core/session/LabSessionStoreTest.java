package com.hust.sso.core.session;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.hust.sso.core.config.LabBffProperties;
import jakarta.servlet.http.HttpSessionBindingEvent;
import jakarta.servlet.http.HttpSessionBindingListener;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Configuration;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.config.ScheduledTask;
import org.springframework.scheduling.config.ScheduledTaskHolder;
import org.springframework.test.util.ReflectionTestUtils;

class LabSessionStoreTest {
  private static final Instant START = Instant.parse("2026-12-12T01:00:00Z");
  private static final String ISSUER = "https://issuer.example.test";
  private static final String CLIENT = "student-portal";

  @Test
  void failedListenerAttachmentRollsBackTheRecordAndSidIndex() {
    var store = new LabSessionStore(new LabBffProperties());
    var session = new MockHttpSession();
    String id = session.getId();
    store.save(record(id, "fixture-sid", START, START, START.plusSeconds(1800)), START);
    session.invalidate();

    assertThrows(IllegalStateException.class, () -> store.attach(session));
    assertTrue(store.peekValid(id, START).isEmpty());
    assertSidIndexEmpty(store);
    assertEquals(0, store.invalidateByOidcSid(ISSUER, CLIENT, "fixture-sid", START));
  }

  @Test
  void attachmentMustConfirmTheListenerWasBoundEvenWhenTheServletReturnsNormally() {
    var store = new LabSessionStore(new LabBffProperties());
    var session = new MockHttpSession() {
      @Override
      public void setAttribute(String name, Object value) {
        ((HttpSessionBindingListener) value).valueUnbound(new HttpSessionBindingEvent(this, name));
      }
    };
    String id = session.getId();
    store.save(record(id, "not-bound-sid", START, START, START.plusSeconds(1800)), START);

    assertThrows(IllegalStateException.class, () -> store.attach(session));
    assertSidIndexEmpty(store);
    assertTrue(store.peekValid(id, START).isEmpty());
  }

  @Test
  void scheduledCleanupRunsWithoutRequestsAndIsCancelledOnContextClose() throws Exception {
    var store = new LabSessionStore(new LabBffProperties());
    var invalidated = new CountDownLatch(1);
    var expired = new MockHttpSession() {
      @Override
      public Accessor getAccessor() {
        return action -> action.accept(this);
      }

      @Override
      public void invalidate() {
        super.invalidate();
        invalidated.countDown();
      }
    };
    String id = expired.getId();
    store.save(record(id, "expired-sid", Instant.EPOCH, Instant.EPOCH, Instant.EPOCH.plusSeconds(1800)),
        Instant.EPOCH);
    store.attach(expired);
    var ended = new MockHttpSession();
    Instant activeUntil = Instant.parse("2099-01-01T00:00:00Z");
    store.save(record(ended.getId(), "ended-sid", START, activeUntil, Instant.MAX), START);
    store.attach(ended);
    ended.invalidate();
    ScheduledTask scheduled;
    try (var context = new AnnotationConfigApplicationContext()) {
      context.register(SchedulingTestConfiguration.class);
      context.registerBean(LabSessionStore.class, () -> store);
      context.refresh();
      var tasks = context.getBean(ScheduledTaskHolder.class).getScheduledTasks();
      assertEquals(1, tasks.size());
      scheduled = tasks.iterator().next();
      assertTrue(invalidated.await(5, TimeUnit.SECONDS));
      synchronized (store) {
        assertSidIndexEmpty(store);
      }
      assertEquals(0, store.invalidateByOidcSid(ISSUER, CLIENT, "expired-sid", START));
    }
    assertNull(scheduled.nextExecution());
  }

  @Test
  void repeatedCleanupRemovesIdleAndAbsoluteExpiryAndRetainsValidSessionsAndLogoutMarkers() {
    var store = new LabSessionStore(new LabBffProperties());
    Instant now = START.plusSeconds(600);
    store.save(record("idle", "idle-sid", START, START, START.plusSeconds(1800)), START);
    store.save(record("absolute", "absolute-sid", START, now.minusSeconds(1), now), START);
    store.save(record("active", "active-sid", START, START.plusSeconds(1), START.plusSeconds(1800)), START);
    store.invalidateByOidcSid(ISSUER, CLIENT, "revoked-sid", now.minusSeconds(1));
    assertTrue(store.markLogoutJtiIfNew("fixture-event", now, now.minusSeconds(1)));
    store.recordLogoutState("fixture-logout-state", now.minusSeconds(1));

    store.cleanUp(now);
    store.cleanUp(now);

    assertTrue(store.peekValid("idle", START).isEmpty());
    assertTrue(store.peekValid("absolute", START).isEmpty());
    assertEquals(0, store.invalidateByOidcSid(ISSUER, CLIENT, "idle-sid", now));
    assertEquals(0, store.invalidateByOidcSid(ISSUER, CLIENT, "absolute-sid", now));
    assertTrue(store.peekValid("active", now).isPresent());
    assertFalse(store.save(record("revoked", "revoked-sid", now, now, now.plusSeconds(1800)), now));
    assertTrue(store.hasConsumedLogoutJti("fixture-event", now));
    assertStoreMapEmpty(store, "pendingLogoutStates");
    store.cleanUp(now.plusSeconds(1800));
    assertStoreMapEmpty(store, "consumedLogoutJtis");
    assertStoreMapEmpty(store, "revokedLogins");
  }

  @Test
  void expiryCannotBeUndoneByLogoutOrReturningRefreshWhileServletInvalidationIsInProgress()
      throws Exception {
    var store = new LabSessionStore(new LabBffProperties());
    var invalidationStarted = new CountDownLatch(1);
    var finishInvalidation = new CountDownLatch(1);
    var session = new MockHttpSession() {
      @Override
      public Accessor getAccessor() {
        return action -> {
          invalidationStarted.countDown();
          try {
            assertTrue(finishInvalidation.await(5, TimeUnit.SECONDS));
          } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AssertionError(ex);
          }
          action.accept(this);
        };
      }
    };
    String id = session.getId();
    Instant now = START.plusSeconds(600);
    store.save(record(id, "overlap-sid", START, START, START.plusSeconds(1800)), START);
    store.attach(session);

    var cleanup = CompletableFuture.runAsync(() -> store.cleanUp(now));
    try {
      assertTrue(invalidationStarted.await(5, TimeUnit.SECONDS));
      var logoutAndRefresh = CompletableFuture.runAsync(() -> {
        assertEquals(0, store.invalidateByOidcSid(ISSUER, CLIENT, "overlap-sid", now));
        assertTrue(store.touchBusinessActivity(id, now).isEmpty());
        store.updateTokenObservation(id, List.of("STUDENT"), now.plusSeconds(180), now);
        assertTrue(store.peekValid(id, now).isEmpty());
      });
      logoutAndRefresh.get(5, TimeUnit.SECONDS);
    } finally {
      finishInvalidation.countDown();
    }
    cleanup.get(5, TimeUnit.SECONDS);
    store.cleanUp(now);
    assertTrue(session.isInvalid());
    assertTrue(store.peekValid(id, now).isEmpty());
  }

  @Configuration(proxyBeanMethods = false)
  @EnableScheduling
  static class SchedulingTestConfiguration {}

  private static void assertSidIndexEmpty(LabSessionStore store) {
    assertStoreMapEmpty(store, "sidIndex");
  }

  private static void assertStoreMapEmpty(LabSessionStore store, String field) {
    assertTrue(((Map<?, ?>) ReflectionTestUtils.getField(store, field)).isEmpty());
  }

  private static LabSessionRecord record(String id, String sid, Instant createdAt,
      Instant lastActivity, Instant expiresAt) {
    return new LabSessionRecord(id, CLIENT, "fixture-user", "Fixture", List.of("STUDENT"),
        createdAt, lastActivity, expiresAt, ISSUER, CLIENT, sid, "ID Token",
        createdAt.plusSeconds(180), createdAt);
  }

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
            t0), t0);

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
            t0), t0);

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
            t0), t0);

    assertEquals(
        1,
        store.invalidateByOidcSid(
            "https://idp.hust-sso.test/realms/hust-sso-lab", "student-portal", "sid-slo", t0));
    assertTrue(store.peekValid("sess-3", t0.plusSeconds(10)).isEmpty());

    // JTI replay protection
    assertTrue(store.markLogoutJtiIfNew("jti-1", t0.plusSeconds(120), t0));
    assertFalse(store.markLogoutJtiIfNew("jti-1", t0.plusSeconds(120), t0.plusSeconds(10)));
  }
}
