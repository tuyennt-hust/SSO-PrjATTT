package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.proc.DefaultJOSEObjectTypeVerifier;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.http.HttpClient;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Supplier;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.ssl.SslBundle;
import org.springframework.boot.ssl.SslBundles;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.http.converter.FormHttpMessageConverter;
import org.springframework.security.oauth2.client.http.OAuth2ErrorResponseErrorHandler;
import org.springframework.security.oauth2.core.http.converter.OAuth2AccessTokenResponseHttpMessageConverter;
import org.springframework.security.oauth2.client.oidc.authentication.OidcIdTokenDecoderFactory;
import org.springframework.security.oauth2.client.oidc.authentication.OidcIdTokenValidator;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.JwtDecoderFactory;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.web.HttpSessionOAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.endpoint.OAuth2AccessTokenResponseClient;
import org.springframework.security.oauth2.client.endpoint.OAuth2AuthorizationCodeGrantRequest;
import org.springframework.security.oauth2.client.endpoint.RestClientAuthorizationCodeTokenResponseClient;
import org.springframework.security.oauth2.client.endpoint.RestClientRefreshTokenTokenResponseClient;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestOperations;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Shared Spring Security 7 BFF configuration:
 * - Permits static SPA assets, GET /api/session, GET /api/session/status, and OIDC callback routes
 * - Returns JSON 401/403 on protected /api/** endpoints instead of HTML redirects
 * - Enforces CSRF on POST /logout/local and POST /logout/sso while exempting Back-Channel Logout
 * - Applies optional Spring Boot SSL bundle or JVM PKCS12 truststore to token, userinfo, and JWKS clients
 */
@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties(LabBffProperties.class)
@EnableScheduling
public class LabSecurityConfiguration {

  public static final String RETURN_TO_SESSION_ATTR = "LAB_RETURN_TO";

  @Bean
  public OAuth2AuthorizedClientRepository labAuthorizedClients() {
    return new HttpSessionOAuth2AuthorizedClientRepository();
  }

  @Bean
  public JwtDecoderFactory<ClientRegistration> idTokenDecoderFactory(
      LabBffProperties properties, ObjectProvider<SslBundles> bundles) {
    var decoders = new java.util.concurrent.ConcurrentHashMap<String, JwtDecoder>();
    return registration -> decoders.computeIfAbsent(registration.getRegistrationId(), id -> {
      NimbusJwtDecoder decoder = NimbusJwtDecoder
          .withJwkSetUri(registration.getProviderDetails().getJwkSetUri())
          .restOperations(buildIdpRestTemplate(properties, bundles)).build();
      decoder.setClaimSetConverter(OidcIdTokenDecoderFactory.createDefaultClaimTypeConverter());
      decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
          new OidcIdTokenValidator(registration), new JwtIssuerValidator(properties.getIssuerUri())));
      return decoder;
    });
  }

  @Bean
  public JwtDecoder labAccessTokenDecoder(
      LabBffProperties properties, ObjectProvider<SslBundles> bundles) {
    var decoder = NimbusJwtDecoder.withJwkSetUri(properties.getJwkSetUri())
        .restOperations(buildIdpRestTemplate(properties, bundles)).build();
    decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(properties.getIssuerUri()));
    return decoder;
  }

  @Bean
  public HttpSessionCsrfTokenRepository labCsrfTokenRepository() {
    HttpSessionCsrfTokenRepository repo = new HttpSessionCsrfTokenRepository();
    repo.setHeaderName("X-CSRF-TOKEN");
    return repo;
  }

  @Bean
  @ConditionalOnMissingBean(name = "logoutTokenJwtDecoder")
  public JwtDecoder logoutTokenJwtDecoder(
      LabBffProperties properties, ObjectProvider<SslBundles> sslBundlesProvider) {
    RestOperations restOperations = buildIdpRestTemplate(properties, sslBundlesProvider);
    NimbusJwtDecoder decoder =
        NimbusJwtDecoder.withJwkSetUri(properties.getJwkSetUri())
            .restOperations(restOperations)
            .jwtProcessorCustomizer(
                processor ->
                    processor.setJWSTypeVerifier(
                        new DefaultJOSEObjectTypeVerifier<>(
                            new JOSEObjectType("logout+jwt"), JOSEObjectType.JWT, null)))
            .build();
    decoder.setJwtValidator(new JwtTimestampValidator(LabBackChannelLogoutService.CLOCK_SKEW));
    return decoder;
  }

  @Bean
  @org.springframework.core.annotation.Order(1)
  @org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(
      name = "lab.bff.registration-id", havingValue = "student-portal")
  public SecurityFilterChain labProbeFilterChain(HttpSecurity http) throws Exception {
    return http.securityMatcher("/visualizer/probe/**")
        .securityContext(context -> context.disable())
        .requestCache(cache -> cache.disable())
        .sessionManagement(session -> session.sessionCreationPolicy(
            org.springframework.security.config.http.SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.GET, "/visualizer/probe/start", "/visualizer/probe/callback")
            .permitAll().anyRequest().denyAll())
        .build();
  }

  @Bean
  public SecurityFilterChain labSecurityFilterChain(
      HttpSecurity http,
      LabBffProperties properties,
      LabSessionStore sessionStore,
      HttpSessionCsrfTokenRepository csrfTokenRepository,
      ObjectProvider<ClientRegistrationRepository> clientRegistrations,
      OAuth2AuthorizedClientRepository authorizedClients,
      @Qualifier("labAccessTokenDecoder") JwtDecoder accessDecoder,
      JwtDecoderFactory<ClientRegistration> idTokens,
      OAuth2UserService<OidcUserRequest, OidcUser> oidcUsers,
      ObjectProvider<SslBundles> sslBundlesProvider)
      throws Exception {

    var statusRead = PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.GET, "/api/session/status");
    var auditRead = PathPatternRequestMatcher.withDefaults().matcher("/api/visualizer/events");
    CsrfTokenRequestAttributeHandler csrfHandler = new CsrfTokenRequestAttributeHandler() {
      @Override
      public void handle(HttpServletRequest request, HttpServletResponse response,
          Supplier<CsrfToken> deferredToken) {
        // Publishing an eager CSRF token here would create or change the observed servlet session.
        if (!statusRead.matches(request) && !auditRead.matches(request)) {
          super.handle(request, response, deferredToken);
        }
      }
    };
    csrfHandler.setCsrfRequestAttributeName(null);

    var refresh = new RestClientRefreshTokenTokenResponseClient();
    refresh.setRestClient(buildIdpRestClient(properties, sslBundlesProvider));
    var effectiveSessionFilter = new LabEffectiveSessionFilter(
        properties, sessionStore, authorizedClients, refresh, accessDecoder, idTokens);

    http
        .addFilterBefore(effectiveSessionFilter, AuthorizationFilter.class)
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
                    .authenticated()
                    .requestMatchers("/api/visualizer/events").hasRole("ADMIN")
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
                                    .ReferrerPolicyHeaderWriter.ReferrerPolicy.SAME_ORIGIN))
                    .contentTypeOptions(org.springframework.security.config.Customizer.withDefaults()));

    ClientRegistrationRepository repo = clientRegistrations.getIfAvailable();
    if (repo != null) {
      DefaultOAuth2AuthorizationRequestResolver pkceResolver =
          new DefaultOAuth2AuthorizationRequestResolver(
              repo, OAuth2AuthorizationRequestRedirectFilter.DEFAULT_AUTHORIZATION_REQUEST_BASE_URI);
      pkceResolver.setAuthorizationRequestCustomizer(OAuth2AuthorizationRequestCustomizers.withPkce());

      RestClient idpRestClient = buildIdpRestClient(properties, sslBundlesProvider);
      OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest> tokenResponseClient =
          buildTokenResponseClient(idpRestClient);
      var loginFailure =
          new org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler("/login?error");

      http.oauth2Login(
          oauth ->
              oauth
                  .loginPage("/login")
                  .authorizedClientRepository(authorizedClients)
                  .authorizationEndpoint(authz -> authz.authorizationRequestResolver(pkceResolver)
                      .authorizationRequestRepository(new LabAuthorizationRequests(Clock.systemUTC())))
                  .tokenEndpoint(token -> token.accessTokenResponseClient(tokenResponseClient))
                  .userInfoEndpoint(
                      userInfo -> userInfo.oidcUserService(oidcUsers))
                  .successHandler(labOidcSuccessHandler(properties, sessionStore))
                  .failureHandler((request, response, failure) -> {
                    LabAuthEvents.record(properties, LabAuthEvents.Type.LOGIN_ERROR);
                    loginFailure.onAuthenticationFailure(request, response, failure);
                  }));
    }

    return http.build();
  }

  @Bean
  public OAuth2UserService<OidcUserRequest, OidcUser> labOidcUserService(
      LabBffProperties properties, ObjectProvider<SslBundles> sslBundlesProvider,
      @Qualifier("labAccessTokenDecoder") JwtDecoder accessTokens) {
    DefaultOAuth2UserService oauth2Delegate = new DefaultOAuth2UserService();
    RestTemplate userInfo = new RestTemplate(idpRequestFactory(properties, sslBundlesProvider));
    userInfo.setErrorHandler(new OAuth2ErrorResponseErrorHandler());
    oauth2Delegate.setRestOperations(userInfo);
    OidcUserService delegate = new OidcUserService();
    delegate.setOauth2UserService(oauth2Delegate);
    return userRequest -> {
      OidcUser oidcUser = delegate.loadUser(userRequest);
      Set<String> mapped = new LinkedHashSet<>();
      try {
        var accessToken = accessTokens.decode(userRequest.getAccessToken().getTokenValue());
        if (!matchesAccessToken(accessToken, oidcUser.getSubject(), properties.getRegistrationId())) {
          throw new OAuth2AuthenticationException("invalid_token");
        }
        LabRoleMapper.collectFromClaimMap(accessToken.getClaims(), mapped);
      } catch (JwtException ex) {
        throw new OAuth2AuthenticationException("invalid_token");
      }

      Set<GrantedAuthority> authorities = new LinkedHashSet<>(oidcUser.getAuthorities());
      for (String role : mapped) {
        authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
      }
      return new DefaultOidcUser(authorities, oidcUser.getIdToken(), oidcUser.getUserInfo());
    };
  }

  static OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest>
      buildTokenResponseClient(RestClient restClient) {
    RestClientAuthorizationCodeTokenResponseClient client =
        new RestClientAuthorizationCodeTokenResponseClient();
    client.setRestClient(restClient);
    return client;
  }

  static RestClient buildIdpRestClient(
      LabBffProperties properties, ObjectProvider<SslBundles> sslBundlesProvider) {
    return buildTokenTransport(RestClient.builder()
        .requestFactory(idpRequestFactory(properties, sslBundlesProvider)));
  }

  static RestClient buildTokenTransport(RestClient.Builder builder) {
    return builder
        .messageConverters(converters -> {
          converters.clear();
          converters.add(new FormHttpMessageConverter());
          converters.add(new OAuth2AccessTokenResponseHttpMessageConverter());
        })
        .defaultStatusHandler(new OAuth2ErrorResponseErrorHandler())
        .build();
  }

  private static RestOperations buildIdpRestTemplate(
      LabBffProperties properties, ObjectProvider<SslBundles> sslBundlesProvider) {
    return new RestTemplate(idpRequestFactory(properties, sslBundlesProvider));
  }

  static JdkClientHttpRequestFactory idpRequestFactory(
      LabBffProperties properties, ObjectProvider<SslBundles> sslBundlesProvider) {
    SslBundle bundle = resolveSslBundle(properties, sslBundlesProvider);
    HttpClient.Builder client = HttpClient.newBuilder().connectTimeout(java.time.Duration.ofSeconds(5));
    if (bundle != null) {
      client.sslContext(bundle.createSslContext());
    }
    JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(client.build());
    factory.setReadTimeout(java.time.Duration.ofSeconds(5));
    return factory;
  }

  private static SslBundle resolveSslBundle(
      LabBffProperties properties, ObjectProvider<SslBundles> sslBundlesProvider) {
    String bundleName = properties.getSslBundleName();
    SslBundles bundles = sslBundlesProvider.getIfAvailable();
    if (bundleName == null || bundleName.isBlank() || bundles == null) {
      return null;
    }
    return bundles.getBundle(bundleName);
  }

  private AuthenticationSuccessHandler labOidcSuccessHandler(
      LabBffProperties properties, LabSessionStore sessionStore) {
    return (HttpServletRequest request, HttpServletResponse response, Authentication authentication) -> {
      HttpSession httpSession = request.getSession(false);
      String returnTo = "/";
      if (httpSession != null) {
        Object attr = httpSession.getAttribute(RETURN_TO_SESSION_ATTR);
        if (attr instanceof String path
            && allowedReturnPath(path)) {
          returnTo = path;
        }
        httpSession.removeAttribute(RETURN_TO_SESSION_ATTR);
      }

      HttpSession activeSession = request.getSession(true);
      List<String> roles = LabRoleMapper.extractRoles(authentication);
      String username = authentication.getName();
      String displayName = username;
      String sid = null;
      Instant tokenExpiresAt = null;
      Instant tokenIssuedAt = null;
      if (authentication.getPrincipal() instanceof OidcUser oidcUser) {
        if (oidcUser.getFullName() != null && !oidcUser.getFullName().isBlank()) {
          displayName = oidcUser.getFullName();
        }
        sid = oidcUser.getClaimAsString("sid");
        tokenExpiresAt = oidcUser.getIdToken().getExpiresAt();
        tokenIssuedAt = oidcUser.getIdToken().getIssuedAt();
      }

      boolean registered;
      synchronized (sessionStore) {
        Instant now = Instant.now();
        registered = LabAuthorizationRequests.callbackIsCurrent(request, now)
            && tokenExpiresAt != null && now.isBefore(tokenExpiresAt)
            && (!properties.isBackchannelRequireSid() || (sid != null && !sid.isBlank()))
            && sessionStore.save(new LabSessionRecord(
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
              now), tokenIssuedAt);
        if (registered) {
          try {
            sessionStore.attach(activeSession);
          } catch (IllegalStateException sessionEnded) {
            registered = false;
          }
        }
      }
      if (!registered) {
        SecurityContextHolder.clearContext();
        try {
          activeSession.invalidate();
        } catch (IllegalStateException alreadyInvalidated) {
          // There is no servlet session left to invalidate.
        }
        response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
        return;
      }
      LabAuthEvents.record(properties, LabAuthEvents.Type.LOGIN);
      response.sendRedirect(returnTo);
    };
  }

  static boolean matchesAccessToken(org.springframework.security.oauth2.jwt.Jwt token,
      String subject, String clientId) {
    return matchesAccessTokenBinding(token, subject, clientId)
        && token.getExpiresAt() != null && Instant.now().isBefore(token.getExpiresAt());
  }

  static boolean matchesAccessTokenBinding(org.springframework.security.oauth2.jwt.Jwt token,
      String subject, String clientId) {
    return subject.equals(token.getSubject()) && token.getAudience() != null
        && token.getAudience().contains(clientId) && clientId.equals(token.getClaimAsString("azp"));
  }

  public static boolean allowedReturnPath(String path) {
    return path != null && Set.of("/", "/index.html", "/grades", "/profile", "/schedule",
        "/account", "/courses", "/materials", "/assignments", "/teacher", "/catalog").contains(path);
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
    if ("student-portal".equals(properties.getRegistrationId())) {
      source.registerCorsConfiguration("/api/visualizer/events", statusConfig);
    }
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
