package com.hust.sso.library;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.security.LabSessionFixture;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import com.hust.sso.core.session.LabSessionStore;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class DigitalLibrarySecurityTests {

  @Autowired private WebApplicationContext context;
  @Autowired private LabSessionStore sessionStore;

  @Autowired private LabBffProperties properties;
  @Autowired private ClientRegistrationRepository registrations;
  @Autowired private OAuth2AuthorizedClientRepository authorizedClients;
  @MockitoBean(name = "labAccessTokenDecoder") private JwtDecoder accessTokens;
  private LabSessionFixture fixture;
  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    fixture = new LabSessionFixture(properties, sessionStore, registrations, authorizedClients, accessTokens);
    mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
  }

  @Test
  void servesStaticBundleAndSpaFallbackAndEnforcesCsrf() throws Exception {
    mockMvc
        .perform(get("/index.html"))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", containsString("text/html")));

    mockMvc
        .perform(get("/catalog"))
        .andExpect(status().isOk())
        .andExpect(forwardedUrl("/index.html"));

    mockMvc
        .perform(get("/api/session"))
        .andExpect(status().isUnauthorized())
        .andExpect(header().string("Cache-Control", containsString("no-store")));

    mockMvc
        .perform(post("/logout/local").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(post("/logout/sso").with(fixture.authenticated("lab-student", "STUDENT")))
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
  void enforcesCatalogSearchAndTieredResourceRbac() throws Exception {
    mockMvc.perform(get("/api/books")).andExpect(status().isUnauthorized());

    mockMvc
        .perform(get("/api/books?q=IT4015").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].courseCode").value("IT4015"));

    // PUBLIC_CATALOG allowed for STUDENT
    mockMvc
        .perform(get("/api/resources/bk-stallings-sec").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accessTier").value("PUBLIC_CATALOG"));

    // TEACHING_RESOURCE denied for STUDENT, allowed for TEACHER
    mockMvc
        .perform(get("/api/resources/bk-richer-oauth").with(fixture.authenticated("lab-student", "STUDENT")))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.requiredRole").value("TEACHER hoặc ADMIN"));

    mockMvc
        .perform(get("/api/resources/bk-richer-oauth").with(fixture.authenticated("lab-teacher", "TEACHER")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accessTier").value("TEACHING_RESOURCE"));

    // RESTRICTED_LAB denied for TEACHER, allowed for ADMIN
    mockMvc
        .perform(get("/api/resources/bk-nist-800-63").with(fixture.authenticated("lab-teacher", "TEACHER")))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.requiredRole").value("ADMIN"));

    mockMvc
        .perform(get("/api/resources/bk-nist-800-63").with(fixture.authenticated("lab-app-admin", "ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.accessTier").value("RESTRICTED_LAB"));
  }
}
