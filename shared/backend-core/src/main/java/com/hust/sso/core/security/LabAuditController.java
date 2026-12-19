package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.ssl.SslBundles;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@ConditionalOnProperty(name = "lab.bff.registration-id", havingValue = "student-portal")
final class LabAuditController {
  static final int LIMIT = 30;
  private static final String AUDIT_CLIENT = "lab-audit-reader";
  private static final String EVENTS =
      "https://idp.hust-sso.test:9443/admin/realms/hust-sso-lab/events";
  private static final Set<String> EVENTS_ALLOWED = Set.of("LOGIN", "LOGIN_ERROR", "LOGOUT", "LOGOUT_ERROR");
  private static final Set<String> APPS = Set.of("student-portal", "elearning", "digital-library");
  private final RestClient source;
  private final String tokenEndpoint;
  private final String secret;

  record Event(String source, String eventType, String app, Instant occurredAt, String outcome) {}

  LabAuditController(LabBffProperties properties, ObjectProvider<SslBundles> bundles,
      @Value("${LAB_AUDIT_READER_SECRET:}") String secret) {
    source = RestClient.builder()
        .requestFactory(LabSecurityConfiguration.idpRequestFactory(properties, bundles)).build();
    tokenEndpoint = properties.getIssuerUri() + "/protocol/openid-connect/token";
    this.secret = secret;
  }

  @GetMapping("/api/visualizer/events")
  ResponseEntity<Map<String, Object>> events() {
    if (secret.isBlank()) return unavailable();
    try {
      var form = new LinkedMultiValueMap<String, String>();
      form.add("grant_type", "client_credentials");
      var token = source.post().uri(tokenEndpoint).headers(headers -> headers.setBasicAuth(AUDIT_CLIENT, secret))
          .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve()
          .body(new ParameterizedTypeReference<Map<String, Object>>() {});
      if (token == null || !(token.get("access_token") instanceof String access) || access.isBlank()) {
        return unavailable();
      }
      var query = UriComponentsBuilder.fromUriString(EVENTS).queryParam("max", LIMIT)
          .queryParam("direction", "desc").queryParam("type", EVENTS_ALLOWED).build().toUri();
      var input = source.get().uri(query)
          .headers(headers -> headers.setBearerAuth(access)).retrieve()
          .body(new ParameterizedTypeReference<List<Map<String, Object>>>() {});
      if (input == null) return unavailable();
      return ResponseEntity.ok().cacheControl(CacheControl.noStore())
          .body(Map.of("status", "available", "events", filter(input)));
    } catch (RestClientException failure) {
      return unavailable();
    }
  }

  private static ResponseEntity<Map<String, Object>> unavailable() {
    return ResponseEntity.status(503).cacheControl(CacheControl.noStore())
        .body(Map.of("status", "unavailable", "events", List.of()));
  }

  static List<Event> filter(List<Map<String, Object>> input) {
    return input.stream().limit(LIMIT).filter(event -> event != null
        && event.get("type") instanceof String type && EVENTS_ALLOWED.contains(type)
        && event.get("time") instanceof Number time && time.longValue() > 0)
        .map(event -> {
          String type = (String) event.get("type");
          String app = event.get("clientId") instanceof String name && APPS.contains(name) ? name : null;
          return new Event("keycloak", type, app,
              Instant.ofEpochMilli(((Number) event.get("time")).longValue()),
              type.endsWith("_ERROR") ? "failure" : "success");
        }).toList();
  }
}
