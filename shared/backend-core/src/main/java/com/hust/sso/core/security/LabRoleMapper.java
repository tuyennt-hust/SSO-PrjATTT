package com.hust.sso.core.security;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/**
 * Extracts allowlisted lab roles ({@code STUDENT}, {@code TEACHER}, {@code ADMIN}) from
 * Spring Security authorities and verified OIDC claims.
 */
public final class LabRoleMapper {

  private static final Set<String> ALLOWED_ROLES = Set.of("STUDENT", "TEACHER", "ADMIN");

  private LabRoleMapper() {}

  public static List<String> extractRoles(Authentication authentication) {
    if (authentication == null || !authentication.isAuthenticated()) {
      return List.of();
    }
    Set<String> resolved = new LinkedHashSet<>();

    for (GrantedAuthority authority : authentication.getAuthorities()) {
      String raw = authority.getAuthority();
      if (raw != null && raw.startsWith("ROLE_")) {
        String candidate = raw.substring("ROLE_".length());
        if (ALLOWED_ROLES.contains(candidate)) {
          resolved.add(candidate);
        }
      } else if (raw != null && ALLOWED_ROLES.contains(raw)) {
        resolved.add(raw);
      }
    }

    if (authentication.getPrincipal() instanceof OidcUser oidcUser) {
      collectFromClaimMap(oidcUser.getClaims(), resolved);
    }

    return new ArrayList<>(resolved);
  }

  @SuppressWarnings("unchecked")
  public static void collectFromClaimMap(Map<String, Object> claims, Set<String> target) {
    if (claims == null) {
      return;
    }
    Object realmAccess = claims.get("realm_access");
    if (realmAccess instanceof Map<?, ?> map) {
      Object rolesObj = map.get("roles");
      if (rolesObj instanceof Collection<?> col) {
        addAllowed(col, target);
      }
    }
    Object directRoles = claims.get("roles");
    if (directRoles instanceof Collection<?> col) {
      addAllowed(col, target);
    }
  }

  private static void addAllowed(Collection<?> rawRoles, Set<String> target) {
    for (Object entry : rawRoles) {
      if (entry instanceof String str && ALLOWED_ROLES.contains(str)) {
        target.add(str);
      }
    }
  }

  public static String primaryRole(List<String> roles) {
    if (roles == null || roles.isEmpty()) {
      return "STUDENT";
    }
    if (roles.contains("ADMIN")) {
      return "ADMIN";
    }
    if (roles.contains("TEACHER")) {
      return "TEACHER";
    }
    return roles.get(0);
  }
}
