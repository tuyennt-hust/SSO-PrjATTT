package com.hust.sso.elearning;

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
class ElearningSecurityTests {

  @Autowired private WebApplicationContext context;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
  }

  @Test
  void servesStaticBundleAndSpaFallbackAndEnforcesCsrf() throws Exception {
    mockMvc
        .perform(get("/index.html"))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", containsString("text/html")));

    mockMvc
        .perform(get("/courses"))
        .andExpect(status().isOk())
        .andExpect(forwardedUrl("/index.html"));

    mockMvc
        .perform(get("/api/session"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.app").value("elearning"))
        .andExpect(jsonPath("$.authenticated").value(false))
        .andExpect(jsonPath("$.csrfToken").isNotEmpty());

    mockMvc
        .perform(post("/logout/local").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(post("/logout/sso").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(post("/logout/local").with(user("lab-student").roles("STUDENT")).with(csrf()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("logged_out"));

    mockMvc
        .perform(post("/logout/sso").with(user("lab-student").roles("STUDENT")).with(csrf()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("slo_redirect_required"));
  }

  @Test
  void enforcesRbacOnTeacherEndpoint() throws Exception {
    mockMvc.perform(get("/api/courses")).andExpect(status().isUnauthorized());

    mockMvc
        .perform(get("/api/courses").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].code").value("IT4015"));

    mockMvc
        .perform(get("/api/teacher").with(user("lab-student").roles("STUDENT")))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(get("/api/teacher").with(user("lab-teacher").roles("TEACHER")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.managedCourses").value(4));
  }
}
