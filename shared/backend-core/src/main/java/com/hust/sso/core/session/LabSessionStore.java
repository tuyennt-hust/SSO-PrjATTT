package com.hust.sso.core.session;

import com.hust.sso.core.config.LabBffProperties;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * In-memory per-RP session store supporting independent idle/absolute timeouts and
 * idempotent Back-Channel Logout correlation by (issuer, clientId, sid).
 */
@Component
public class LabSessionStore {

  private final LabBffProperties properties;
  private final Map<String, LabSessionRecord> sessions = new ConcurrentHashMap<>();
  private final Map<String, Set<String>> sidIndex = new ConcurrentHashMap<>();
  private final Map<String, Instant> consumedLogoutJtis = new ConcurrentHashMap<>();
  private final Map<String, Instant> pendingLogoutStates = new ConcurrentHashMap<>();

  public LabSessionStore(LabBffProperties properties) {
    this.properties = properties;
  }

  public void save(LabSessionRecord record) {
    sessions.put(record.localSessionId(), record);
    if (record.oidcSid() != null && !record.oidcSid().isBlank()) {
      String key = correlationKey(record.issuer(), record.clientId(), record.oidcSid());
      sidIndex
          .computeIfAbsent(key, ignored -> ConcurrentHashMap.newKeySet())
          .add(record.localSessionId());
    }
  }

  public Optional<LabSessionRecord> peekValid(String localSessionId, Instant now) {
    if (localSessionId == null || localSessionId.isBlank()) {
      return Optional.empty();
    }
    LabSessionRecord record = sessions.get(localSessionId);
    if (record == null) {
      return Optional.empty();
    }
    if (isExpired(record, now)) {
      remove(localSessionId);
      return Optional.empty();
    }
    return Optional.of(record);
  }

  public Optional<LabSessionRecord> touchBusinessActivity(String localSessionId, Instant now) {
    Optional<LabSessionRecord> existing = peekValid(localSessionId, now);
    if (existing.isEmpty()) {
      return Optional.empty();
    }
    LabSessionRecord updated = existing.get().withBusinessActivity(now);
    sessions.put(localSessionId, updated);
    return Optional.of(updated);
  }

  public void remove(String localSessionId) {
    if (localSessionId == null) {
      return;
    }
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
  }

  public int invalidateByOidcSid(String issuer, String clientId, String sid) {
    if (sid == null || sid.isBlank()) {
      return 0;
    }
    String key = correlationKey(issuer, clientId, sid);
    Set<String> sessionIds = sidIndex.remove(key);
    if (sessionIds == null || sessionIds.isEmpty()) {
      return 0;
    }
    int count = 0;
    for (String sessionId : sessionIds) {
      if (sessions.remove(sessionId) != null) {
        count++;
      }
    }
    return count;
  }

  public boolean markLogoutJtiIfNew(String jti, Instant expiresAt, Instant now) {
    if (jti == null || jti.isBlank()) {
      return false;
    }
    consumedLogoutJtis.entrySet().removeIf(entry -> entry.getValue().isBefore(now));
    return consumedLogoutJtis.putIfAbsent(jti, expiresAt) == null;
  }

  public void recordLogoutState(String state, Instant expiresAt) {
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
    if (now.isAfter(record.absoluteExpiresAt())) {
      return true;
    }
    Instant idleDeadline = record.lastBusinessActivityAt().plus(properties.getIdleTimeout());
    return now.isAfter(idleDeadline);
  }

  private static String correlationKey(String issuer, String clientId, String sid) {
    return (issuer == null ? "" : issuer)
        + "|"
        + (clientId == null ? "" : clientId)
        + "|"
        + sid;
  }
}
