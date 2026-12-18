package com.hust.sso.core.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.security.LabBackChannelLogoutService.InvalidLogoutTokenException;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.proc.DefaultJOSEObjectTypeVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

class BackChannelLogoutValidatorTest {

  private static KeyPair primaryKeys;
  private static KeyPair rogueKeys;

  @BeforeAll
  static void generateKeys() throws Exception {
    KeyPairGenerator gen = KeyPairGenerator.getInstance("RSA");
    gen.initialize(2048);
    primaryKeys = gen.generateKeyPair();
    rogueKeys = gen.generateKeyPair();
  }

  private LabBffProperties createProps() {
    LabBffProperties props = new LabBffProperties();
    props.setAppId("student-portal");
    props.setRegistrationId("student-portal");
    props.setIssuerUri("https://idp.hust-sso.test/realms/hust-sso-lab");
    return props;
  }

  private LabBackChannelLogoutService createService(
      LabBffProperties props, LabSessionStore store) {
    NimbusJwtDecoder decoder =
        NimbusJwtDecoder.withPublicKey((RSAPublicKey) primaryKeys.getPublic())
            .jwtProcessorCustomizer(
                processor ->
                    processor.setJWSTypeVerifier(
                        new DefaultJOSEObjectTypeVerifier<>(
                            new JOSEObjectType("logout+jwt"), JOSEObjectType.JWT, null)))
            .build();
    decoder.setJwtValidator(new JwtTimestampValidator());
    return new LabBackChannelLogoutService(props, store, decoder);
  }

  private static String signToken(
      KeyPair keys,
      String typ,
      String iss,
      String aud,
      String sid,
      String jti,
      Map<String, Object> events,
      String nonce)
      throws Exception {
    JWSHeader.Builder header = new JWSHeader.Builder(JWSAlgorithm.RS256);
    if (typ != null) {
      header.type(new JOSEObjectType(typ));
    }

    Instant now = Instant.now();
    JWTClaimsSet.Builder claims =
        new JWTClaimsSet.Builder()
            .issuer(iss)
            .audience(aud)
            .subject("user-sub-1")
            .issueTime(Date.from(now))
            .expirationTime(Date.from(now.plusSeconds(120)))
            .jwtID(jti);

    if (sid != null) {
      claims.claim("sid", sid);
    }
    if (events != null) {
      claims.claim("events", events);
    }
    if (nonce != null) {
      claims.claim("nonce", nonce);
    }

    SignedJWT jwt = new SignedJWT(header.build(), claims.build());
    jwt.sign(new RSASSASigner(keys.getPrivate()));
    return jwt.serialize();
  }

  @Test
  void invalidatesSessionOnValidLogoutTokenAndRejectsReplay() throws Exception {
    LabBffProperties props = createProps();
    LabSessionStore store = new LabSessionStore(props);
    LabBackChannelLogoutService service = createService(props, store);

    Instant now = Instant.now();
    store.save(
        new LabSessionRecord(
            "local-1",
            "student-portal",
            "lab-student",
            "Student Fixture",
            List.of("STUDENT"),
            now,
            now,
            now.plusSeconds(1800),
            props.getIssuerUri(),
            props.getRegistrationId(),
            "sid-live-1",
            "ID Token",
            now.plusSeconds(180),
            now), now);

    String jti = "jti-" + UUID.randomUUID();
    String token =
        signToken(
            primaryKeys,
            "logout+jwt",
            props.getIssuerUri(),
            "student-portal",
            "sid-live-1",
            jti,
            Map.of(LabBackChannelLogoutService.BACKCHANNEL_EVENT_URI, Map.of()),
            null);

    int invalidated = service.processLogoutToken("student-portal", token);
    assertEquals(1, invalidated);
    assertTrue(store.peekValid("local-1", Instant.now()).isEmpty());

    // Replay with identical jti must be rejected
    assertThrows(
        InvalidLogoutTokenException.class,
        () -> service.processLogoutToken("student-portal", token));
  }

  @Test
  void logoutKeepsTheOldIdentityClosedAndAllowsANewSession() throws Exception {
    var props = createProps();
    var store = new LabSessionStore(props);
    var service = createService(props, store);
    var issuedAt = Instant.now();
    String token = signToken(primaryKeys, "logout+jwt", props.getIssuerUri(),
        props.getRegistrationId(), "former-id", "synthetic-logout",
        Map.of(LabBackChannelLogoutService.BACKCHANNEL_EVENT_URI, Map.of()), null);

    assertEquals(0, service.processLogoutToken(props.getRegistrationId(), token));
    Instant completedAt = Instant.now();
    assertFalse(store.save(login(props, "former-id", completedAt), issuedAt));
    assertTrue(store.peekValid("local-fixture", completedAt).isEmpty());
    assertTrue(store.save(login(props, "new-id", completedAt), completedAt));
    assertThrows(InvalidLogoutTokenException.class,
        () -> service.processLogoutToken(props.getRegistrationId(), token));
    assertTrue(store.peekValid("local-fixture", completedAt).isPresent());
  }

  private static LabSessionRecord login(LabBffProperties props, String sid, Instant completedAt) {
    return new LabSessionRecord("local-fixture", props.getAppId(), "fixture-user", "Fixture",
        List.of("STUDENT"), completedAt, completedAt, completedAt.plusSeconds(1800),
        props.getIssuerUri(), props.getRegistrationId(), sid, "ID Token",
        completedAt.plusSeconds(180), completedAt);
  }

  @Test
  void rejectsInvalidClaimsTypNonceAndUntrustedSignature() throws Exception {
    LabBffProperties props = createProps();
    LabSessionStore store = new LabSessionStore(props);
    LabBackChannelLogoutService service = createService(props, store);

    Map<String, Object> validEvents =
        Map.of(LabBackChannelLogoutService.BACKCHANNEL_EVENT_URI, Map.of());

    // Wrong audience
    String wrongAud =
        signToken(
            primaryKeys,
            "logout+jwt",
            props.getIssuerUri(),
            "elearning",
            "sid-1",
            UUID.randomUUID().toString(),
            validEvents,
            null);
    assertThrows(
        InvalidLogoutTokenException.class,
        () -> service.processLogoutToken("student-portal", wrongAud));

    // Missing events claim
    String missingEvents =
        signToken(
            primaryKeys,
            "logout+jwt",
            props.getIssuerUri(),
            "student-portal",
            "sid-1",
            UUID.randomUUID().toString(),
            null,
            null);
    assertThrows(
        InvalidLogoutTokenException.class,
        () -> service.processLogoutToken("student-portal", missingEvents));

    // Contains forbidden nonce claim
    String withNonce =
        signToken(
            primaryKeys,
            "logout+jwt",
            props.getIssuerUri(),
            "student-portal",
            "sid-1",
            UUID.randomUUID().toString(),
            validEvents,
            "nonce-123");
    assertThrows(
        InvalidLogoutTokenException.class,
        () -> service.processLogoutToken("student-portal", withNonce));

    // Wrong typ header
    String wrongTyp =
        signToken(
            primaryKeys,
            "JWT",
            props.getIssuerUri(),
            "student-portal",
            "sid-1",
            UUID.randomUUID().toString(),
            validEvents,
            null);
    assertThrows(
        InvalidLogoutTokenException.class,
        () -> service.processLogoutToken("student-portal", wrongTyp));

    // Untrusted RSA signature
    String rogueSig =
        signToken(
            rogueKeys,
            "logout+jwt",
            props.getIssuerUri(),
            "student-portal",
            "sid-1",
            UUID.randomUUID().toString(),
            validEvents,
            null);
    assertThrows(
        InvalidLogoutTokenException.class,
        () -> service.processLogoutToken("student-portal", rogueSig));
  }
}
