package com.hust.sso.core.session;

import static com.hust.sso.core.config.LabBffProperties.LOGIN_TRANSACTION_TTL;

import com.hust.sso.core.config.LabBffProperties;
import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.HttpSessionBindingEvent;
import jakarta.servlet.http.HttpSessionBindingListener;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.TimeUnit;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * In-memory per-RP session store supporting independent idle/absolute timeouts and
 * idempotent Back-Channel Logout correlation by (issuer, clientId, sid) or subject fallback.
 */
@Component
public class LabSessionStore {

  private final LabBffProperties properties;
  private final Map<String, HttpSession.Accessor> servletSessions = new ConcurrentHashMap<>();
  private final ConcurrentLinkedQueue<String> endedServletSessions = new ConcurrentLinkedQueue<>();
  private final Map<String, LabSessionRecord> sessions = new ConcurrentHashMap<>();
  private final Map<String, Set<String>> sidIndex = new ConcurrentHashMap<>();
  private final Map<LogoutIdentity, Instant> revokedLogins = new HashMap<>();
  private final Map<String, Instant> consumedLogoutJtis = new ConcurrentHashMap<>();
  private final Map<String, Instant> pendingLogoutStates = new ConcurrentHashMap<>();

  public LabSessionStore(LabBffProperties properties) {
    this.properties = properties;
  }

  public synchronized void attach(HttpSession session) {
    String id = session.getId();
    forgetEndedServletSessions();
    if (sessions.containsKey(id)) {
      boolean attached = false;
      try {
        var accessor = session.getAccessor();
        var listener = new HttpSessionBindingListener() {
          @Override
          public void valueUnbound(HttpSessionBindingEvent event) {
            // The container may hold its session lock during this callback.
            endedServletSessions.add(id);
          }
        };
        String bindingKey = LabSessionStore.class.getName();
        session.setAttribute(bindingKey, listener);
        if (session.getAttribute(bindingKey) != listener) {
          throw new IllegalStateException("Servlet session did not retain the binding listener");
        }
        if (accessor != null) {
          servletSessions.put(id, accessor);
        }
        attached = true;
      } finally {
        if (!attached) {
          forget(id);
        }
      }
    } else {
      session.invalidate();
      throw new IllegalStateException("No effective session to attach");
    }
  }

  public synchronized boolean save(LabSessionRecord record, Instant tokenIssuedAt) {
    forgetEndedServletSessions();
    Instant now = record.createdAt();
    expireRevocations(now);
    var sid = new LogoutIdentity(record.issuer(), record.clientId(), record.oidcSid(), true);
    var subject = new LogoutIdentity(record.issuer(), record.clientId(), record.username(), false);
    Instant subjectLogout = revokedLogins.get(subject);
    if (revokedLogins.containsKey(sid)
        || (subjectLogout != null && (tokenIssuedAt == null || !tokenIssuedAt.isAfter(subjectLogout)))) {
      return false;
    }
    sessions.put(record.localSessionId(), record);
    if (record.oidcSid() != null && !record.oidcSid().isBlank()) {
      String key = correlationKey(record.issuer(), record.clientId(), record.oidcSid());
      sidIndex
          .computeIfAbsent(key, ignored -> ConcurrentHashMap.newKeySet())
          .add(record.localSessionId());
    }
    return true;
  }

  public synchronized Optional<LabSessionRecord> peekValid(String localSessionId, Instant now) {
    forgetEndedServletSessions();
    if (localSessionId == null || localSessionId.isBlank()) {
      return Optional.empty();
    }
    LabSessionRecord record = sessions.get(localSessionId);
    if (record == null) {
      return Optional.empty();
    }
    if (isExpired(record, now)) {
      return Optional.empty();
    }
    return Optional.of(record);
  }

  public synchronized Optional<LabSessionRecord> touchBusinessActivity(String localSessionId, Instant now) {
    if (localSessionId == null) {
      return Optional.empty();
    }
    Optional<LabSessionRecord> current = peekValid(localSessionId, now);
    if (current.isEmpty()) {
      return current;
    }
    LabSessionRecord updated = current.get().withBusinessActivity(now);
    sessions.put(localSessionId, updated);
    return Optional.of(updated);
  }

  public synchronized void updateTokenObservation(String id, List<String> roles,
      Instant tokenExpiry, Instant verifiedAt) {
    sessions.computeIfPresent(id, (key, record) -> record.withTokenObservation(roles, tokenExpiry, verifiedAt));
  }

  public synchronized void remove(String localSessionId) {
    if (localSessionId != null) {
      invalidateServletSession(forget(localSessionId));
    }
  }

  @Scheduled(fixedDelay = 30, timeUnit = TimeUnit.SECONDS)
  void cleanUp() {
    cleanUp(Instant.now());
  }

  void cleanUp(Instant now) {
    List<HttpSession.Accessor> expiredSessions = new ArrayList<>();
    synchronized (this) {
      forgetEndedServletSessions();
      var expiredIds = sessions.values().stream().filter(record -> isExpired(record, now))
          .map(LabSessionRecord::localSessionId).toList();
      for (String id : expiredIds) {
        expiredSessions.add(forget(id));
      }
      expireRevocations(now);
      consumedLogoutJtis.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
      pendingLogoutStates.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    }
    // Effective sessions are already gone before the scheduler touches the container.
    expiredSessions.forEach(LabSessionStore::invalidateServletSession);
  }

  private static void invalidateServletSession(HttpSession.Accessor accessor) {
    if (accessor != null) {
      try {
        accessor.access(HttpSession::invalidate);
      } catch (IllegalStateException alreadyInvalidated) {
        // The servlet container may have expired this session independently.
      }
    }
  }

  private synchronized HttpSession.Accessor forget(String localSessionId) {
    var accessor = servletSessions.remove(localSessionId);
    LabSessionRecord removed = sessions.remove(localSessionId);
    if (removed != null && removed.oidcSid() != null) {
      String key = correlationKey(removed.issuer(), removed.clientId(), removed.oidcSid());
      Set<String> ids = sidIndex.get(key);
      if (ids != null) {
        ids.remove(localSessionId);
        if (ids.isEmpty()) {
          sidIndex.remove(key);
        }
      }
    }
    return accessor;
  }

  public synchronized int invalidateByOidcSid(String issuer, String clientId, String sid, Instant now) {
    forgetEndedServletSessions();
    if (sid == null || sid.isBlank()) {
      return 0;
    }
    rememberRevocation(new LogoutIdentity(issuer, clientId, sid, true), now);
    String key = correlationKey(issuer, clientId, sid);
    Set<String> sessionIds = sidIndex.remove(key);
    if (sessionIds == null || sessionIds.isEmpty()) {
      return 0;
    }
    int count = 0;
    for (String sessionId : sessionIds) {
      if (sessions.containsKey(sessionId)) {
        remove(sessionId);
        count++;
      }
    }
    return count;
  }

  public synchronized int invalidateBySubject(String issuer, String clientId, String subject, Instant now) {
    forgetEndedServletSessions();
    if (subject == null || subject.isBlank()) {
      return 0;
    }
    rememberRevocation(new LogoutIdentity(issuer, clientId, subject, false), now);
    List<String> matchingIds = new ArrayList<>();
    for (Map.Entry<String, LabSessionRecord> entry : sessions.entrySet()) {
      LabSessionRecord rec = entry.getValue();
      if (equalsNullable(issuer, rec.issuer())
          && equalsNullable(clientId, rec.clientId())
          && subject.equals(rec.username())) {
        matchingIds.add(entry.getKey());
      }
    }
    int count = 0;
    for (String id : matchingIds) {
      if (sessions.containsKey(id)) {
        remove(id);
        count++;
      }
    }
    return count;
  }

  private void rememberRevocation(LogoutIdentity identity, Instant now) {
    expireRevocations(now);
    revokedLogins.merge(identity, now, (first, second) -> first.isAfter(second) ? first : second);
  }

  private void expireRevocations(Instant now) {
    var lifetime = properties.getMaxLifetime();
    var retention = lifetime.compareTo(LOGIN_TRANSACTION_TTL) < 0 ? LOGIN_TRANSACTION_TTL : lifetime;
    revokedLogins.values().removeIf(at -> !now.isBefore(at.plus(retention)));
  }

  private void forgetEndedServletSessions() {
    String id;
    while ((id = endedServletSessions.poll()) != null) {
      forget(id);
    }
  }

  private record LogoutIdentity(String issuer, String clientId, String value, boolean sessionId) {}

  public boolean hasConsumedLogoutJti(String jti, Instant now) {
    Instant expiry = consumedLogoutJtis.get(jti);
    return expiry != null && !expiry.isBefore(now);
  }

  public boolean markLogoutJtiIfNew(String jti, Instant expiresAt, Instant now) {
    if (jti == null || jti.isBlank()) {
      return false;
    }
    consumedLogoutJtis.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    return consumedLogoutJtis.putIfAbsent(jti, expiresAt) == null;
  }

  public void recordLogoutState(String state, Instant expiresAt) {
    pendingLogoutStates.entrySet().removeIf(entry -> entry.getValue().isBefore(Instant.now()));
    pendingLogoutStates.put(state, expiresAt);
  }

  public boolean consumeLogoutState(String state, Instant now) {
    if (state == null || state.isBlank()) {
      return false;
    }
    pendingLogoutStates.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    Instant expires = pendingLogoutStates.remove(state);
    return expires != null && !expires.isBefore(now);
  }

  private boolean isExpired(LabSessionRecord record, Instant now) {
    if (!now.isBefore(record.absoluteExpiresAt())) {
      return true;
    }
    Instant idleDeadline = record.lastBusinessActivityAt().plus(properties.getIdleTimeout());
    return !now.isBefore(idleDeadline);
  }

  private static boolean equalsNullable(String a, String b) {
    return (a == null && b == null) || (a != null && a.equals(b));
  }

  private static String correlationKey(String issuer, String clientId, String sid) {
    return (issuer == null ? "" : issuer)
        + "|"
        + (clientId == null ? "" : clientId)
        + "|"
        + sid;
  }
}
