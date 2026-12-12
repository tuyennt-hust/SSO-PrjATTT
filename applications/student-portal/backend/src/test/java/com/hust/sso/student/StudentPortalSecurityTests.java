package com.hust.sso.student;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
class StudentPortalSecurityTests {

  @Autowired private WebApplicationContext context;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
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
        .andExpect(status().isOk())
        .andExpect(header().string("Cache-Control", containsString("no-store")))
        .andExpect(jsonPath("$.authenticated").value(false))
        .andExpect(jsonPath("$.app").value("student-portal"))
        .andExpect(jsonPath("$.csrfHeaderName").value("X-CSRF-TOKEN"))
        .andExpect(jsonPath("$.csrfToken").isNotEmpty());

    mockMvc
        .perform(get("/api/session").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.authenticated").value(true))
        .andExpect(jsonPath("$.role").value("STUDENT"))
        .andExpect(jsonPath("$.user.username").value("lab-student"));

    // Missing CSRF token -> 403
    mockMvc
        .perform(post("/logout/local").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(post("/logout/sso").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isForbidden());

    // Valid CSRF token -> 200
    mockMvc
        .perform(post("/logout/local").with(user("lab-student").roles("STUDENT")).with(csrf()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("logged_out"));

    mockMvc
        .perform(post("/logout/sso").with(user("lab-student").roles("STUDENT")).with(csrf()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("slo_redirect_required"))
        .andExpect(
            jsonPath("$.redirectUrl")
                .value(containsString("https://idp.hust-sso.test/realms/hust-sso-lab/protocol/openid-connect/logout")));
  }

  @Test
  void enforcesAuthenticationAndRbacOnStudentEndpoints() throws Exception {
    // Unauthenticated /api/** returns JSON 401
    mockMvc
        .perform(get("/api/grades"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("unauthorized"));

    // STUDENT can access /api/grades and /api/account, but not /api/visualizer/events
    mockMvc
        .perform(get("/api/grades").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].code").value("IT4015"));

    mockMvc
        .perform(get("/api/visualizer/events").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isForbidden());

    // TEACHER can access /api/account, gets 403 on student-only /api/grades
    mockMvc
        .perform(get("/api/account").with(user("lab-teacher").roles("TEACHER")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.role").value("TEACHER"));

    mockMvc
        .perform(get("/api/grades").with(user("lab-teacher").roles("TEACHER")))
        .andExpect(status().isForbidden());

    // ADMIN can access /api/visualizer/events
    mockMvc
        .perform(get("/api/visualizer/events").with(user("lab-app-admin").roles("ADMIN")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.source").value("student-portal"));
  }
}
