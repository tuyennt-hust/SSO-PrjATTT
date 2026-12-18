package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.session.LabSessionStore;
import java.time.Instant;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;

/**
 * Validates OIDC Back-Channel Logout 1.0 {@code logout_token} JWTs against Keycloak JWKS
 * and terminates matching RP sessions in {@link LabSessionStore}.
 */
@Service
public class LabBackChannelLogoutService {

  public static final String BACKCHANNEL_EVENT_URI =
      "http://schemas.openid.net/event/backchannel-logout";
  static final Duration CLOCK_SKEW = Duration.ofSeconds(30);
  private static final Duration MAX_TOKEN_AGE = Duration.ofMinutes(5);
  private static final String LOGOUT_JWT_TYP = "logout+jwt";

  private final LabBffProperties properties;
  private final LabSessionStore sessionStore;
  private final JwtDecoder logoutTokenJwtDecoder;

  public LabBackChannelLogoutService(
      LabBffProperties properties,
      LabSessionStore sessionStore,
      @Qualifier("logoutTokenJwtDecoder") JwtDecoder logoutTokenJwtDecoder) {
    this.properties = properties;
    this.sessionStore = sessionStore;
    this.logoutTokenJwtDecoder = logoutTokenJwtDecoder;
  }

  /**
   * Verifies signature, header {@code typ}, issuer, audience, {@code events}, absence of
   * {@code nonce}, {@code jti} replay protection, and {@code sid}/{@code sub} presence,
   * then invalidates matching local RP sessions.
   *
   * @return number of invalidated local sessions (may be 0 when already logged out / expired)
   * @throws InvalidLogoutTokenException if the logout token fails any security check
   */
  public int processLogoutToken(String registrationId, String rawLogoutToken) {
    if (!properties.getRegistrationId().equals(registrationId)) {
      throw new InvalidLogoutTokenException("invalid_request", "Sai client registrationId.");
    }
    if (rawLogoutToken == null || rawLogoutToken.isBlank()) {
      throw new InvalidLogoutTokenException("invalid_request", "Thiếu logout_token.");
    }

    Jwt jwt;
    try {
      jwt = logoutTokenJwtDecoder.decode(rawLogoutToken);
    } catch (JwtException ex) {
      throw new InvalidLogoutTokenException(
          "invalid_token", "Logout token validation failed.",
          ex);
    }

    validateHeaderType(jwt);
    validateIssuerAndAudience(jwt);
    validateNoNonce(jwt);
    validateEventsClaim(jwt);

    String jti = jwt.getId();
    if (jti == null || jti.isBlank()) {
      throw new InvalidLogoutTokenException("invalid_token", "logout_token thiếu claim jti.");
    }

    String sid = jwt.getClaimAsString("sid");
    String sub = jwt.getClaimAsString("sub");
    if (properties.isBackchannelRequireSid() && (sid == null || sid.isBlank())) {
      throw new InvalidLogoutTokenException("invalid_token", "logout_token thiếu claim sid bắt buộc.");
    }
    if ((sid == null || sid.isBlank()) && (sub == null || sub.isBlank())) {
      throw new InvalidLogoutTokenException("invalid_token", "logout_token thiếu cả sid và sub.");
    }

    synchronized (sessionStore) {
      // The cleanup task can retire the replay marker while a logout waits for this lock.
      Instant now = Instant.now();
      validateTime(jwt, now);
      Instant jtiExpiry = jwt.getExpiresAt().plus(CLOCK_SKEW);
      if (sessionStore.hasConsumedLogoutJti(jti, now)) {
        throw new InvalidLogoutTokenException("invalid_token", "Logout token already used.");
      }
      int invalidated = sid != null && !sid.isBlank()
          ? sessionStore.invalidateByOidcSid(properties.getIssuerUri(), properties.getRegistrationId(), sid, now)
          : sessionStore.invalidateBySubject(properties.getIssuerUri(), properties.getRegistrationId(), sub, now);
      sessionStore.markLogoutJtiIfNew(jti, jtiExpiry, now);
      return invalidated;
    }
  }

  private void validateHeaderType(Jwt jwt) {
    Object typObj = jwt.getHeaders().get("typ");
    if (typObj != null) {
      String typ = String.valueOf(typObj).trim();
      if (!LOGOUT_JWT_TYP.equalsIgnoreCase(typ)) {
        throw new InvalidLogoutTokenException(
            "invalid_token", "Header typ không hợp lệ cho logout_token.");
      }
    }
  }

  private void validateIssuerAndAudience(Jwt jwt) {
    String issuer = jwt.getIssuer() != null ? jwt.getIssuer().toString() : null;
    if (!properties.getIssuerUri().equals(issuer)) {
      throw new InvalidLogoutTokenException("invalid_token", "Issuer của logout_token không khớp.");
    }
    List<String> audience = jwt.getAudience();
    if (audience == null || !audience.contains(properties.getRegistrationId())) {
      throw new InvalidLogoutTokenException("invalid_token", "Audience của logout_token không khớp RP.");
    }
  }

  private void validateNoNonce(Jwt jwt) {
    if (jwt.getClaims().containsKey("nonce")) {
      throw new InvalidLogoutTokenException(
          "invalid_token", "logout_token không được phép chứa claim nonce.");
    }
  }

  private void validateTime(Jwt jwt, Instant now) {
    Instant issuedAt = jwt.getIssuedAt();
    Instant expiry = jwt.getExpiresAt();
    if (issuedAt == null || expiry == null
        || issuedAt.isAfter(now.plus(CLOCK_SKEW))
        || issuedAt.isBefore(now.minus(MAX_TOKEN_AGE).minus(CLOCK_SKEW))
        || !expiry.isAfter(issuedAt) || expiry.isAfter(issuedAt.plus(MAX_TOKEN_AGE))
        || expiry.plus(CLOCK_SKEW).isBefore(now)) {
      throw new InvalidLogoutTokenException("invalid_token", "Invalid logout token time window.");
    }
  }

  private void validateEventsClaim(Jwt jwt) {
    Map<String, Object> events = jwt.getClaimAsMap("events");
    if (events == null || !events.containsKey(BACKCHANNEL_EVENT_URI)) {
      throw new InvalidLogoutTokenException(
          "invalid_token", "logout_token thiếu sự kiện backchannel-logout.");
    }
    Object eventMember = events.get(BACKCHANNEL_EVENT_URI);
    if (!(eventMember instanceof Map<?, ?>)) {
      throw new InvalidLogoutTokenException(
          "invalid_token", "Giá trị sự kiện backchannel-logout phải là JSON object.");
    }
  }

  public static class InvalidLogoutTokenException extends RuntimeException {
    private final String errorCode;

    public InvalidLogoutTokenException(String errorCode, String message) {
      super(message);
      this.errorCode = errorCode;
    }

    public InvalidLogoutTokenException(String errorCode, String message, Throwable cause) {
      super(message, cause);
      this.errorCode = errorCode;
    }

    public String getErrorCode() {
      return errorCode;
    }
  }
}
