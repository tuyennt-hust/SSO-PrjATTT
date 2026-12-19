package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import java.time.Instant;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class LabAuthEvents {
  public enum Type { LOGIN, LOGIN_ERROR, LOCAL_LOGOUT, SLO, SLO_ERROR, BACK_CHANNEL_LOGOUT, BACK_CHANNEL_LOGOUT_ERROR }
  private static final Logger LOG = LoggerFactory.getLogger(LabAuthEvents.class);
  private static final Set<String> APPS = Set.of("student-portal", "elearning", "digital-library");

  private LabAuthEvents() {}

  public static void record(LabBffProperties properties, Type event) {
    if (APPS.contains(properties.getAppId())) {
      LOG.info("source=bff eventType={} app={} occurredAt={} outcome={}",
          event, properties.getAppId(), Instant.now(),
          event.name().endsWith("_ERROR") ? "failure" : "success");
    }
  }
}
