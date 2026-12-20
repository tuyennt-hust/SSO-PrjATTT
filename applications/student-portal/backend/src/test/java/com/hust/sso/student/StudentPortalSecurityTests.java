package com.hust.sso.student;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.hust.sso.core.security.LabBackChannelLogoutService;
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
import java.util.Collections;
import java.util.Date;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeAll;
import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.security.LabSessionFixture;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.mock.web.MockHttpSession;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = "spring.main.allow-bean-definition-overriding=true")
class StudentPortalSecurityTests {

  private static KeyPair ephemeralKeys;

  @Autowired private WebApplicationContext context;
  @Autowired private LabSessionStore sessionStore;

  @Autowired private LabBffProperties properties;
  @Autowired private ClientRegistrationRepository registrations;
  @Autowired private OAuth2AuthorizedClientRepository authorizedClients;
  @MockitoBean(name = "labAccessTokenDecoder") private JwtDecoder accessTokens;
  private LabSessionFixture fixture;
  private MockMvc mockMvc;

  @BeforeAll
  static void initKeys() throws Exception {
    KeyPairGenerator gen = KeyPairGenerator.getInstance("RSA");
    gen.initialize(2048);
    ephemeralKeys = gen.generateKeyPair();
  }

  @TestConfiguration
  static class TestJwtDecoderConfig {
    @Bean(name = "logoutTokenJwtDecoder")
    @Primary
    JwtDecoder testLogoutTokenJwtDecoder() {
      NimbusJwtDecoder decoder =
          NimbusJwtDecoder.withPublicKey((RSAPublicKey) ephemeralKeys.getPublic())
              .jwtProcessorCustomizer(
                  processor ->
                      processor.setJWSTypeVerifier(
                          new DefaultJOSEObjectTypeVerifier<>(
                              new JOSEObjectType("logout+jwt"), JOSEObjectType.JWT, null)))
              .build();
      decoder.setJwtValidator(new JwtTimestampValidator());
      return decoder;
    }
  }

  @BeforeEach
  void setUp() {
    fixture = new LabSessionFixture(properties, sessionStore, registrations, authorizedClients, accessTokens);
    mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
  }

  @Test
  void servesStaticIndexAndClientFallbackRoutesWithoutAuthentication() throws Exception {
    mockMvc
        .perform(get("/index.html"))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", containsString("text/html")));

    mockMvc
        .perform(get("/grades"))
        .andExpect(status().isOk())
        .andExpect(forwardedUrl("/index.html"));
  }

  @Test
  void returnsSessionContractAndEnforcesCsrfOnLocalAndSsoLogout() throws Exception {
    mockMvc
        .perform(get("/api/session"))
        .andExpect(status().isUnauthorized())
        .andExpect(header().string("Cache-Control", containsString("no-store")));

    mockMvc
        .perform(get("/api/session").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.authenticated").value(true))
        .andExpect(jsonPath("$.role").value("STUDENT"))
        .andExpect(jsonPath("$.user.username").value("lab-student"));

    // Missing CSRF token -> 403
    mockMvc
        .perform(post("/logout/local").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(post("/logout/sso").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isForbidden());

    // Valid Origin and CSRF token -> 303
    mockMvc
        .perform(post("/logout/local").with(fixture.authenticated("lab-student", "STUDENT"))
            .with(csrf()))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(post("/logout/local").header("Origin", properties.getOrigin())
            .with(fixture.authenticated("lab-student", "STUDENT")).with(csrf()))
        .andExpect(status().isSeeOther())
        .andExpect(header().string("Location", "/"));

    mockMvc
        .perform(post("/logout/sso").header("Origin", properties.getOrigin())
            .with(fixture.authenticated("lab-student", "STUDENT")).with(csrf()))
        .andExpect(status().isSeeOther())
        .andExpect(header().string("Location", containsString("/protocol/openid-connect/logout")));
  }

  @Test
  void enforcesAuthenticationAndRbacOnStudentEndpoints() throws Exception {
    mockMvc
        .perform(get("/api/grades"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("unauthorized"));

    mockMvc
        .perform(get("/api/grades").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].code").value("IT4015"));

    mockMvc
        .perform(get("/api/visualizer/events").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isForbidden());
    mockMvc.perform(head("/api/visualizer/events").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isForbidden())
        .andExpect(header().string("Cache-Control", "no-store"));

    mockMvc
        .perform(get("/api/account").with(fixture.authenticated("lab-teacher", "TEACHER")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.role").value("TEACHER"));

    mockMvc
        .perform(get("/api/grades").with(fixture.authenticated("lab-teacher", "TEACHER")))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(get("/api/visualizer/events").header("Origin", "https://visualizer.hust-sso.test")
            .with(fixture.authenticated("lab-app-admin", "ADMIN")))
        .andExpect(status().isServiceUnavailable())
        .andExpect(header().string("Access-Control-Allow-Origin", "https://visualizer.hust-sso.test"))
        .andExpect(header().string("Cache-Control", "no-store"))
        .andExpect(jsonPath("$.status").value("unavailable"));
    mockMvc.perform(get("/api/visualizer/events").header("Origin", "https://foreign.hust-sso.test")
            .with(fixture.authenticated("lab-app-admin", "ADMIN")))
        .andExpect(status().isForbidden())
        .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    mockMvc.perform(get("/api/visualizer/events")).andExpect(status().isUnauthorized());
  }

  @Test
  void probeDoesNotCreateBusinessSessionAndFailsClosedOnUnboundCallback() throws Exception {
    mockMvc.perform(get("/visualizer/probe/start")
            .param("correlation", "00000000-0000-4000-8000-000000000000"))
        .andExpect(status().isSeeOther())
        .andExpect(header().string("Location", containsString("prompt=none")))
        .andExpect(result -> assertNull(result.getRequest().getSession(false)));
    mockMvc.perform(get("/visualizer/probe/callback").param("state", "unbound"))
        .andExpect(status().isBadRequest())
        .andExpect(result -> assertNull(result.getRequest().getSession(false)));
  }

  @Test
  void parallelProbeStartsHaveIndependentBrowserBindings() throws Exception {
    var first = mockMvc.perform(get("/visualizer/probe/start")
            .param("correlation", "00000000-0000-4000-8000-000000000001"))
        .andExpect(status().isSeeOther()).andReturn().getResponse();
    var second = mockMvc.perform(get("/visualizer/probe/start")
            .param("correlation", "00000000-0000-4000-8000-000000000002"))
        .andExpect(status().isSeeOther()).andReturn().getResponse();
    for (var response : java.util.List.of(second, first)) {
      var cookie = java.net.HttpCookie.parse(response.getHeader("Set-Cookie")).getFirst();
      String state = org.springframework.web.util.UriComponentsBuilder.fromUriString(response.getHeader("Location"))
          .build().getQueryParams().getFirst("state");
      var binding = new jakarta.servlet.http.Cookie(cookie.getName(), cookie.getValue());
      mockMvc.perform(get("/visualizer/probe/callback").param("state", state)
              .param("error", "login_required").cookie(binding))
          .andExpect(status().isOk())
          .andExpect(header().string("Set-Cookie", containsString(cookie.getName() + "=;")))
          .andExpect(result -> assertNull(result.getRequest().getSession(false)));
      mockMvc.perform(get("/visualizer/probe/callback").param("state", state).cookie(binding))
          .andExpect(status().isBadRequest());
    }
  }

  @Test
  void visualizerStatusDoesNotCreateOrMutateServletSessions() throws Exception {
    String visualizer = "https://visualizer.hust-sso.test";
    mockMvc.perform(get("/api/session/status").header("Origin", visualizer))
        .andExpect(status().isOk())
        .andExpect(header().string("Access-Control-Allow-Origin", visualizer))
        .andExpect(header().string("Access-Control-Allow-Credentials", "true"))
        .andExpect(header().string("Cache-Control", "no-store"))
        .andExpect(jsonPath("$.status").value("inactive"))
        .andExpect(result -> assertNull(result.getRequest().getSession(false)));

    var browser = new MockHttpSession();
    var loggedIn = fixture.authenticated(browser, "lab-student", "STUDENT", "sid-observation");
    var before = sessionStore.peekValid(browser.getId(), Instant.now()).orElseThrow();
    mockMvc.perform(get("/api/session/status").header("Origin", visualizer).with(request -> {
      var authenticated = loggedIn.postProcessRequest(request);
      var attributeNames = Collections.list(browser.getAttributeNames());
      request.setAttribute("fixture.attributeNames", attributeNames);
      return authenticated;
    })).andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("active"))
        .andExpect(result -> assertEquals(result.getRequest().getAttribute("fixture.attributeNames"),
            Collections.list(browser.getAttributeNames())));
    assertEquals(before, sessionStore.peekValid(browser.getId(), Instant.now()).orElseThrow());
  }

  @Test
  void processesValidBackChannelLogoutWithoutCsrfAndRejectsInvalidOrReplayedTokens()
      throws Exception {
    var browser = new MockHttpSession();
    var loggedIn = fixture.authenticated(browser, "lab-student", "STUDENT", "sid-mvc-1");
    mockMvc.perform(get("/api/grades").with(loggedIn)).andExpect(status().isOk());

    String validToken =
        signLogoutJwt(
            "https://idp.hust-sso.test/realms/hust-sso-lab",
            "student-portal",
            "sid-mvc-1",
            UUID.randomUUID().toString(),
            Map.of(LabBackChannelLogoutService.BACKCHANNEL_EVENT_URI, Map.of()),
            null);

    // Server-to-server callback is exempt from CSRF and terminates the matching session
    mockMvc
        .perform(post("/logout/connect/back-channel/student-portal").param("logout_token", validToken))
        .andExpect(status().isOk())
        .andExpect(header().string("Cache-Control", containsString("no-store")))
        .andExpect(jsonPath("$.status").value("accepted"))
        .andExpect(jsonPath("$.invalidated").value(1));

    assertTrue(sessionStore.peekValid(browser.getId(), Instant.now()).isEmpty());
    mockMvc.perform(get("/api/grades").session(browser)).andExpect(status().isUnauthorized());
    mockMvc.perform(get("/api/session/status").session(browser))
        .andExpect(jsonPath("$.status").value("inactive"));

    // Replay of identical jti -> 400 Bad Request
    mockMvc
        .perform(post("/logout/connect/back-channel/student-portal").param("logout_token", validToken))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.error").value("invalid_token"));

    // Token with nonce -> 400 Bad Request
    String nonceToken =
        signLogoutJwt(
            "https://idp.hust-sso.test/realms/hust-sso-lab",
            "student-portal",
            "sid-mvc-1",
            UUID.randomUUID().toString(),
            Map.of(LabBackChannelLogoutService.BACKCHANNEL_EVENT_URI, Map.of()),
            "forbidden-nonce");
    mockMvc
        .perform(post("/logout/connect/back-channel/student-portal").param("logout_token", nonceToken))
        .andExpect(status().isBadRequest());
  }

  private static String signLogoutJwt(
      String iss,
      String aud,
      String sid,
      String jti,
      Map<String, Object> events,
      String nonce)
      throws Exception {
    JWSHeader header =
        new JWSHeader.Builder(JWSAlgorithm.RS256).type(new JOSEObjectType("logout+jwt")).build();
    Instant now = Instant.now();
    JWTClaimsSet.Builder claims =
        new JWTClaimsSet.Builder()
            .issuer(iss)
            .audience(aud)
            .subject("user-sub-1")
            .issueTime(Date.from(now))
            .expirationTime(Date.from(now.plusSeconds(120)))
            .jwtID(jti)
            .claim("sid", sid)
            .claim("events", events);
    if (nonce != null) {
      claims.claim("nonce", nonce);
    }
    SignedJWT jwt = new SignedJWT(header, claims.build());
    jwt.sign(new RSASSASigner(ephemeralKeys.getPrivate()));
    return jwt.serialize();
  }
  @Test
  void rejectedLoginDoesNotStartAnotherAuthorization() throws Exception {
    mockMvc.perform(get("/login").param("error", ""))
        .andExpect(status().isUnauthorized())
        .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
            .doesNotExist("Location"));
    mockMvc.perform(get("/login"))
        .andExpect(status().is3xxRedirection());
  }
}
