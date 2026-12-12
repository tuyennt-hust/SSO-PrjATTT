package com.hust.sso.core.session;

import java.time.Instant;
import java.util.List;

/**
 * Server-side session metadata tracked per RP without exposing raw tokens or OIDC SIDs to clients.
 */
public record LabSessionRecord(
    String localSessionId,
    String appId,
    String username,
    String displayName,
    List<String> roles,
    Instant createdAt,
    Instant lastBusinessActivityAt,
    Instant absoluteExpiresAt,
    String issuer,
    String clientId,
    String oidcSid,
    String tokenKind,
    Instant tokenExpiresAt,
    Instant verifiedAt) {

  public LabSessionRecord withBusinessActivity(Instant now) {
    return new LabSessionRecord(
        localSessionId,
        appId,
        username,
        displayName,
        roles,
        createdAt,
        now,
        absoluteExpiresAt,
        issuer,
        clientId,
        oidcSid,
        tokenKind,
        tokenExpiresAt,
        verifiedAt);
  }
}
