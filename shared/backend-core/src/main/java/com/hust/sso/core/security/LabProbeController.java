package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.ssl.SslBundles;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.oauth2.client.endpoint.OAuth2AuthorizationCodeGrantRequest;
import org.springframework.security.oauth2.client.endpoint.OAuth2AccessTokenResponseClient;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.OAuth2AuthorizationException;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationExchange;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationResponse;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtDecoderFactory;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.WebUtils;

import static com.hust.sso.core.config.LabBffProperties.LOGIN_TRANSACTION_TTL;
import static java.nio.charset.StandardCharsets.US_ASCII;

@RestController
@ConditionalOnProperty(name = "lab.bff.registration-id", havingValue = "student-portal")
final class LabProbeController {
  private static final String PATH = "/visualizer/probe";
  private static final String COOKIE_PREFIX = "__Host-hust-probe-";
  private static final String VISUALIZER = "https://visualizer.hust-sso.test";
  private final LabProbeTransactions transactions = new LabProbeTransactions();
  private final ClientRegistration client;
  private final String callback;
  private final OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest> tokens;
  private final JwtDecoderFactory<ClientRegistration> idTokens;
  private final JwtDecoder accessTokens;

  LabProbeController(LabBffProperties properties, ClientRegistrationRepository registrations,
      ObjectProvider<SslBundles> bundles, JwtDecoderFactory<ClientRegistration> idTokens,
      @Qualifier("labAccessTokenDecoder") JwtDecoder accessTokens) {
    client = registrations.findByRegistrationId("student-portal");
    callback = properties.getOrigin() + PATH + "/callback";
    tokens = LabSecurityConfiguration.buildTokenResponseClient(
        LabSecurityConfiguration.buildIdpRestClient(properties, bundles));
    this.idTokens = idTokens;
    this.accessTokens = accessTokens;
  }

  @GetMapping(PATH + "/start")
  ResponseEntity<String> start(@RequestParam(defaultValue = "") String correlation) {
    if (!correlation.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")) {
      return headers(400).body("Invalid probe request.");
    }
    return transactions.start(correlation, Instant.now()).map(entry -> headers(303)
        .header(HttpHeaders.LOCATION, authorization(entry).getAuthorizationRequestUri())
        .header(HttpHeaders.SET_COOKIE, cookie(entry.state(), entry.binding(), LOGIN_TRANSACTION_TTL.toSeconds()))
        .body("")).orElseGet(() -> headers(503).body("Probe unavailable."));
  }

  @GetMapping(PATH + "/callback")
  ResponseEntity<String> callback(@RequestParam Map<String, String> params, HttpServletRequest request) {
    String state = params.get("state");
    if (state == null || !state.matches("[A-Za-z0-9_-]{43}") || request.getParameterValues("state").length != 1) {
      return headers(400).body("Invalid or expired probe.");
    }
    var browserBinding = WebUtils.getCookie(request, COOKIE_PREFIX + state);
    var transaction = transactions.consume(state, browserBinding == null ? null : browserBinding.getValue(), Instant.now());
    if (transaction.isEmpty()) return headers(400).body("Invalid or expired probe.");
    var entry = transaction.get();
    String result = "unknown";
    if (params.containsKey("error")) {
      if (!params.containsKey("code") && "login_required".equals(params.get("error"))) {
        result = "login_required";
      }
    } else if (params.containsKey("code") && !params.get("code").isBlank()) {
      result = exchange(entry, params.get("code"));
    }
    String cspNonce = LabProbeTransactions.randomValue();
    String html = """
        <!doctype html><html lang="vi"><meta charset="utf-8"><title>Kiểm tra SSO</title>
        <p>Đã hoàn tất lượt kiểm tra SSO. Có thể đóng cửa sổ này.</p>
        <script nonce="%s">
        history.replaceState(null, '', '/visualizer/probe/callback');
        window.opener?.postMessage({type:'hust-sso-probe',result:'%s',observedAt:'%s',correlation:'%s'},'%s');
        window.close();
        </script></html>
        """.formatted(cspNonce, result, Instant.now(), entry.correlation(), VISUALIZER);
    return headers(200).contentType(MediaType.TEXT_HTML)
        .header(HttpHeaders.SET_COOKIE, cookie(state, "", 0))
        .header("Content-Security-Policy", "default-src 'none'; script-src 'nonce-" + cspNonce
            + "'; frame-ancestors 'none'; base-uri 'none'")
        .body(html);
  }

  private OAuth2AuthorizationRequest authorization(LabProbeTransactions.Transaction entry) {
    return OAuth2AuthorizationRequest.authorizationCode()
        .authorizationUri(client.getProviderDetails().getAuthorizationUri()).clientId(client.getClientId())
        .redirectUri(callback).state(entry.state()).scope("openid")
        .attributes(attributes -> attributes.put("code_verifier", entry.verifier()))
        .additionalParameters(Map.of("prompt", "none", "nonce", entry.nonce(),
            "code_challenge_method", "S256", "code_challenge", challenge(entry.verifier())))
        .build();
  }

  private String exchange(LabProbeTransactions.Transaction entry, String code) {
    try {
      var reply = OAuth2AuthorizationResponse.success(code).state(entry.state()).redirectUri(callback).build();
      var tokensReturned = tokens.getTokenResponse(new OAuth2AuthorizationCodeGrantRequest(client,
          new OAuth2AuthorizationExchange(authorization(entry), reply)));
      if (!(tokensReturned.getAdditionalParameters().get("id_token") instanceof String rawIdToken)) {
        return "unknown";
      }
      var idToken = idTokens.createDecoder(client).decode(rawIdToken);
      if (idToken.getSubject() == null || !entry.nonce().equals(idToken.getClaimAsString("nonce"))) {
        return "unknown";
      }
      var access = accessTokens.decode(tokensReturned.getAccessToken().getTokenValue());
      return LabSecurityConfiguration.matchesAccessToken(access, idToken.getSubject(), client.getClientId())
          ? "reusable" : "unknown";
    } catch (OAuth2AuthorizationException | JwtException | RestClientException failure) {
      return "unknown";
    }
  }

  private static String challenge(String verifier) {
    try {
      return Base64.getUrlEncoder().withoutPadding()
          .encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(US_ASCII)));
    } catch (NoSuchAlgorithmException impossible) {
      throw new IllegalStateException(impossible);
    }
  }

  private static String cookie(String state, String value, long ttl) {
    return ResponseCookie.from(COOKIE_PREFIX + state, value).path("/").secure(true).httpOnly(true)
        .sameSite("Lax").maxAge(ttl).build().toString();
  }

  private static ResponseEntity.BodyBuilder headers(int status) {
    return ResponseEntity.status(status).cacheControl(CacheControl.noStore())
        .header("Referrer-Policy", "no-referrer").header("X-Content-Type-Options", "nosniff")
        .header("X-Frame-Options", "DENY");
  }
}
