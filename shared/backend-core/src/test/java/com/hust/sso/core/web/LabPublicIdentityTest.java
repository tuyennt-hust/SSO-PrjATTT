package com.hust.sso.core.web;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;

class LabPublicIdentityTest {
  @Test
  void showsPublicProfileClaimsWithoutExposingOidcSubject() {
    var builder = OidcIdToken.withTokenValue("synthetic").subject("internal-fixture-sub")
        .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(180));
    var noProfile = new OAuth2AuthenticationToken(
        new DefaultOidcUser(List.of(), builder.build()), List.of(), "student-portal");
    assertEquals("Tài khoản lab", LabPublicIdentity.username(noProfile));
    assertEquals("Tài khoản lab", LabPublicIdentity.displayName(noProfile));

    var profile = new OAuth2AuthenticationToken(new DefaultOidcUser(List.of(),
        builder.claim("preferred_username", "lab-student").claim("name", "Student Fixture").build()),
        List.of(), "student-portal");
    assertEquals("lab-student", LabPublicIdentity.username(profile));
    assertEquals("Student Fixture", LabPublicIdentity.displayName(profile));
    assertEquals("internal-fixture-sub", profile.getName());
  }
}
