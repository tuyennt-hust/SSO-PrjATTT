package com.hust.sso.core.web;

import java.util.Properties;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AcademicIdentityTest {
  @Test void bindsOnlyVerifiedStudentInConfiguredRealm() {
    var local = new Properties();
    var user = mock(OidcUser.class);
    when(user.getPreferredUsername()).thenReturn("lab-student");
    when(user.getSubject()).thenReturn("fixture-a");
    when(user.getClaimAsString("iss")).thenReturn("https://issuer.example");
    var auth = new TestingAuthenticationToken(user, null, "ROLE_STUDENT");
    assertFalse(AcademicIdentity.matches(auth, local));
    local.setProperty("issuer", "https://issuer.example");
    local.setProperty("subject", "fixture-a");
    assertTrue(AcademicIdentity.matches(auth, local));
    assertFalse(AcademicIdentity.matches(new TestingAuthenticationToken(user, null, "ROLE_TEACHER"), local));
    when(user.getSubject()).thenReturn("fixture-b");
    assertFalse(AcademicIdentity.matches(auth, local));
    when(user.getSubject()).thenReturn("fixture-a");
    when(user.getClaimAsString("iss")).thenReturn("https://other.example");
    assertFalse(AcademicIdentity.matches(auth, local));
    when(user.getClaimAsString("iss")).thenReturn("https://issuer.example");
    auth.setAuthenticated(false);
    assertFalse(AcademicIdentity.matches(auth, local));
  }
}
