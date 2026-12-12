package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Shared Spring Security 7 BFF configuration:
 * - Permits static SPA assets, GET /api/session, GET /api/session/status, and OIDC callback routes
 * - Returns JSON 401/403 on protected /api/** endpoints instead of HTML redirects
 * - Enforces CSRF on POST /logout/local and POST /logout/sso while exempting Back-Channel Logout
 */
@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties(LabBffProperties.class)
public class LabSecurityConfiguration {

  public static final String RETURN_TO_SESSION_ATTR = "LAB_RETURN_TO";

  @Bean
  public HttpSessionCsrfTokenRepository labCsrfTokenRepository() {
    HttpSessionCsrfTokenRepository repo = new HttpSessionCsrfTokenRepository();
    repo.setHeaderName("X-CSRF-TOKEN");
    return repo;
  }

  @Bean
  public SecurityFilterChain labSecurityFilterChain(
      HttpSecurity http,
      LabBffProperties properties,
      LabSessionStore sessionStore,
      HttpSessionCsrfTokenRepository csrfTokenRepository,
      ObjectProvider<ClientRegistrationRepository> clientRegistrations)
      throws Exception {

    CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler();
    csrfHandler.setCsrfRequestAttributeName(null);

    http
        .cors(cors -> cors.configurationSource(labCorsConfigurationSource(properties)))
        .csrf(
            csrf ->
                csrf.csrfTokenRepository(csrfTokenRepository)
                    .csrfTokenRequestHandler(csrfHandler)
                    .ignoringRequestMatchers("/logout/connect/back-channel/**"))
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(
                        HttpMethod.GET,
                        "/",
                        "/index.html",
                        "/assets/**",
                        "/favicon.ico",
                        "/api/session",
                        "/api/session/status",
                        "/login",
                        "/login/oauth2/code/**",
                        "/oauth2/authorization/**",
                        "/logout/complete",
                        "/actuator/health",
                        "/error")
                    .permitAll()
                    .requestMatchers(HttpMethod.POST, "/logout/connect/back-channel/**")
                    .permitAll()
                    .requestMatchers(HttpMethod.POST, "/logout/local", "/logout/sso")
                    .permitAll()
                    .requestMatchers("/api/**")
                    .authenticated()
                    .anyRequest()
                    .permitAll())
        .exceptionHandling(
            ex ->
                ex.authenticationEntryPoint(
                        (request, response, authException) ->
                            writeJsonError(
                                response,
                                HttpStatus.UNAUTHORIZED,
                                "unauthorized",
                                "Phiên làm việc chưa xác thực hoặc đã hết hạn."))
                    .accessDeniedHandler(
                        (request, response, accessDeniedException) -> {
                          String message =
                              accessDeniedException != null
                                      && accessDeniedException.getMessage() != null
                                  ? accessDeniedException.getMessage()
                                  : "Không đủ quyền truy cập tài nguyên này.";
                          writeJsonError(
                              response, HttpStatus.FORBIDDEN, "forbidden", message);
                        }))
        .headers(
            headers ->
                headers
                    .referrerPolicy(
                        ref ->
                            ref.policy(
                                org.springframework.security.web.header.writers
                                    .ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                    .contentTypeOptions(org.springframework.security.config.Customizer.withDefaults()));

    ClientRegistrationRepository repo = clientRegistrations.getIfAvailable();
    if (repo != null) {
      DefaultOAuth2AuthorizationRequestResolver pkceResolver =
          new DefaultOAuth2AuthorizationRequestResolver(
              repo, OAuth2AuthorizationRequestRedirectFilter.DEFAULT_AUTHORIZATION_REQUEST_BASE_URI);
      pkceResolver.setAuthorizationRequestCustomizer(OAuth2AuthorizationRequestCustomizers.withPkce());

      http.oauth2Login(
          oauth ->
              oauth
                  .loginPage("/login")
                  .authorizationEndpoint(authz -> authz.authorizationRequestResolver(pkceResolver))
                  .userInfoEndpoint(userInfo -> userInfo.oidcUserService(labOidcUserService()))
                  .successHandler(labOidcSuccessHandler(properties, sessionStore)));
    }

    return http.build();
  }

  @Bean
  public OAuth2UserService<OidcUserRequest, OidcUser> labOidcUserService() {
    OidcUserService delegate = new OidcUserService();
    return userRequest -> {
      OidcUser oidcUser = delegate.loadUser(userRequest);
      Set<String> mapped = new LinkedHashSet<>();
      LabRoleMapper.collectFromClaimMap(oidcUser.getClaims(), mapped);
      Set<GrantedAuthority> authorities = new LinkedHashSet<>(oidcUser.getAuthorities());
      for (String role : mapped) {
        authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
      }
      return new DefaultOidcUser(authorities, oidcUser.getIdToken(), oidcUser.getUserInfo());
    };
  }

  private AuthenticationSuccessHandler labOidcSuccessHandler(
      LabBffProperties properties, LabSessionStore sessionStore) {
    return (HttpServletRequest request, HttpServletResponse response, Authentication authentication) -> {
      HttpSession httpSession = request.getSession(false);
      String returnTo = "/";
      if (httpSession != null) {
        Object attr = httpSession.getAttribute(RETURN_TO_SESSION_ATTR);
        if (attr instanceof String path
            && path.startsWith("/")
            && !path.startsWith("//")) {
          returnTo = path;
        }
        httpSession.removeAttribute(RETURN_TO_SESSION_ATTR);
      }

      HttpSession activeSession = request.getSession(true);
      Instant now = Instant.now();
      List<String> roles = LabRoleMapper.extractRoles(authentication);
      String username = authentication.getName();
      String displayName = username;
      String sid = null;
      Instant tokenExpiresAt = null;
      if (authentication.getPrincipal() instanceof OidcUser oidcUser) {
        if (oidcUser.getFullName() != null && !oidcUser.getFullName().isBlank()) {
          displayName = oidcUser.getFullName();
        }
        sid = oidcUser.getClaimAsString("sid");
        tokenExpiresAt = oidcUser.getIdToken().getExpiresAt();
      }

      sessionStore.save(
          new LabSessionRecord(
              activeSession.getId(),
              properties.getAppId(),
              username,
              displayName,
              roles,
              now,
              now,
              now.plus(properties.getMaxLifetime()),
              properties.getIssuerUri(),
              properties.getRegistrationId(),
              sid,
              "ID Token",
              tokenExpiresAt,
              now));

      response.sendRedirect(returnTo);
    };
  }

  @Bean
  public CorsConfigurationSource labCorsConfigurationSource(LabBffProperties properties) {
    CorsConfiguration statusConfig = new CorsConfiguration();
    statusConfig.setAllowedOrigins(List.of(properties.getVisualizerOrigin()));
    statusConfig.setAllowedMethods(List.of("GET", "OPTIONS"));
    statusConfig.setAllowedHeaders(List.of("Accept", "Content-Type"));
    statusConfig.setAllowCredentials(true);

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/session/status", statusConfig);
    return source;
  }

  private static void writeJsonError(
      HttpServletResponse response, HttpStatus status, String code, String message)
      throws IOException {
    if (response.isCommitted()) {
      return;
    }
    response.setStatus(status.value());
    response.setHeader("Cache-Control", "no-store");
    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
    response.setCharacterEncoding("UTF-8");
    String safeMessage = message.replace("\"", "'");
    response
        .getWriter()
        .write(
            "{\"error\":\""
                + code
                + "\",\"code\":\""
                + code
                + "\",\"message\":\""
                + safeMessage
                + "\"}");
  }
}
