package com.hust.sso.core.web;

import com.hust.sso.core.security.LabRoleMapper;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import java.nio.file.*;
import java.io.IOException;
import java.util.Properties;

public final class AcademicIdentity {
  private AcademicIdentity() {}
  private static final Properties LOCAL = load();

  private static Properties load() {
    var props = new Properties();
    var path = Path.of("/run/academic/identity.properties");
    if (Files.exists(path)) {
      try (var reader = Files.newBufferedReader(path)) {
        props.load(reader);
      } catch (IOException | IllegalArgumentException | SecurityException ex) {
        System.getLogger(AcademicIdentity.class.getName()).log(System.Logger.Level.WARNING,
            "Local profile unavailable. Using synthetic defaults.");
        return new Properties();
      }
    }
    return props;
  }
  static boolean matches(Authentication auth, Properties profile) {
    if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof OidcUser user)
        || !"STUDENT".equals(LabRoleMapper.primaryRole(LabRoleMapper.extractRoles(auth)))) {
      return false;
    }
    String subject = profile.getProperty("subject", "");
    String issuer = profile.getProperty("issuer", "");
    return !subject.isBlank() && !issuer.isBlank()
        && subject.equals(user.getSubject()) && issuer.equals(user.getClaimAsString("iss"));
  }

  public static String name(Authentication authentication, String role) {
    if (role == null) return "Thành viên";
    return switch (role) {
      case "TEACHER" -> "Trần Minh Quang";
      case "ADMIN" -> "Lê Hoàng Nam";
      default -> "Thành viên";
      case "STUDENT" -> student(authentication, "name", "Nguyễn Minh Anh");
    };
  }
  public static String student(Authentication authentication, String key, String fallback) {
    return matches(authentication, LOCAL) ? LOCAL.getProperty(key, fallback) : fallback;
  }
}
