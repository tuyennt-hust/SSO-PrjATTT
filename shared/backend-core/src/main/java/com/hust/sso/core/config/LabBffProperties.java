package com.hust.sso.core.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Per-RP BFF configuration properties bound under {@code lab.bff}.
 */
@ConfigurationProperties(prefix = "lab.bff")
public class LabBffProperties {
  public static final Duration LOGIN_TRANSACTION_TTL = Duration.ofMinutes(2);

  private String appId = "student-portal";
  private String registrationId = "student-portal";
  private String origin = "https://student.hust-sso.test";
  private String cookieName = "__Host-hust-student";
  private String visualizerOrigin = "https://visualizer.hust-sso.test";
  private String issuerUri = "https://idp.hust-sso.test/realms/hust-sso-lab";
  private String jwkSetUri =
      "https://idp.hust-sso.test/realms/hust-sso-lab/protocol/openid-connect/certs";
  private String endSessionUri =
      "https://idp.hust-sso.test/realms/hust-sso-lab/protocol/openid-connect/logout";
  private String sslBundleName = "";
  private boolean backchannelRequireSid = true;
  private Duration idleTimeout = Duration.ofMinutes(10);
  private Duration maxLifetime = Duration.ofMinutes(30);

  public String getAppId() {
    return appId;
  }

  public void setAppId(String appId) {
    this.appId = appId;
  }

  public String getRegistrationId() {
    return registrationId;
  }

  public void setRegistrationId(String registrationId) {
    this.registrationId = registrationId;
  }

  public String getOrigin() {
    return origin;
  }

  public void setOrigin(String origin) {
    this.origin = origin;
  }

  public String getCookieName() {
    return cookieName;
  }

  public void setCookieName(String cookieName) {
    this.cookieName = cookieName;
  }

  public String getVisualizerOrigin() {
    return visualizerOrigin;
  }

  public void setVisualizerOrigin(String visualizerOrigin) {
    this.visualizerOrigin = visualizerOrigin;
  }

  public String getIssuerUri() {
    return issuerUri;
  }

  public void setIssuerUri(String issuerUri) {
    this.issuerUri = issuerUri;
  }

  public String getJwkSetUri() {
    return jwkSetUri;
  }

  public void setJwkSetUri(String jwkSetUri) {
    this.jwkSetUri = jwkSetUri;
  }

  public String getEndSessionUri() {
    return endSessionUri;
  }

  public void setEndSessionUri(String endSessionUri) {
    this.endSessionUri = endSessionUri;
  }

  public String getSslBundleName() {
    return sslBundleName;
  }

  public void setSslBundleName(String sslBundleName) {
    this.sslBundleName = sslBundleName;
  }

  public boolean isBackchannelRequireSid() {
    return backchannelRequireSid;
  }

  public void setBackchannelRequireSid(boolean backchannelRequireSid) {
    this.backchannelRequireSid = backchannelRequireSid;
  }

  public Duration getIdleTimeout() {
    return idleTimeout;
  }

  public void setIdleTimeout(Duration idleTimeout) {
    this.idleTimeout = idleTimeout;
  }

  public Duration getMaxLifetime() {
    return maxLifetime;
  }

  public void setMaxLifetime(Duration maxLifetime) {
    this.maxLifetime = maxLifetime;
  }
}
