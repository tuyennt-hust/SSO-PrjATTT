package com.hust.sso.core.web;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

public final class LabPublicIdentity {
  private static final String ACCOUNT_LABEL = "Tài khoản lab";

  private LabPublicIdentity() {}

  public static String username(Authentication authentication) {
    if (authentication != null && authentication.getPrincipal() instanceof OidcUser user) {
      String preferred = user.getPreferredUsername();
      if (preferred != null && !preferred.isBlank()) {
        return preferred;
      }
    }
    return ACCOUNT_LABEL;
  }

  public static String displayName(Authentication authentication) {
    if (authentication != null && authentication.getPrincipal() instanceof OidcUser user) {
      String fullName = user.getFullName();
      if (fullName != null && !fullName.isBlank()) {
        return fullName;
      }
    }
    return username(authentication);
  }
}
