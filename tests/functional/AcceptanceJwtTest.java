package com.hust.sso.core.security;

import com.hust.sso.core.config.LabBffProperties;
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.*;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.boot.ssl.SslBundles;
import org.springframework.security.oauth2.jwt.*;
import static org.junit.jupiter.api.Assertions.*;

class AcceptanceJwtTest {
    private static final String CLIENT = "digital-library";
    private static final String ISSUER = "https://issuer.invalid";

    private String fixture(RSAKey key, String audience, long seconds) throws Exception {
        Instant now = Instant.now();
        var claims = new JWTClaimsSet.Builder().issuer(ISSUER).subject("fixture")
            .audience(audience).claim("azp", CLIENT).issueTime(Date.from(now.minusSeconds(900)))
            .expirationTime(Date.from(now.plusSeconds(seconds))).build();
        var jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("test").build(), claims);
        jwt.sign(new RSASSASigner(key));
        return jwt.serialize();
    }

    @Test
    void verifiesAccessTokenBeforeAcceptingLibraryBinding() throws Exception {
        var trusted = new RSAKeyGenerator(2048).keyID("test").generate();
        var other = new RSAKeyGenerator(2048).keyID("test").generate();
        byte[] body = new JWKSet(trusted.toPublicJWK()).toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/keys", exchange -> {
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            try (var out = exchange.getResponseBody()) { out.write(body); }
        });
        server.start();
        try {
            var props = new LabBffProperties();
            props.setIssuerUri(ISSUER);
            props.setSslBundleName("");
            props.setJwkSetUri("http://127.0.0.1:" + server.getAddress().getPort() + "/keys");
            var decoder = new LabSecurityConfiguration().labAccessTokenDecoder(props,
                new DefaultListableBeanFactory().getBeanProvider(SslBundles.class));
            var control = decoder.decode(fixture(trusted, CLIENT, 300));
            assertTrue(LabSecurityConfiguration.matchesAccessTokenBinding(control, "fixture", CLIENT));
            var bad = fixture(other, CLIENT, 300);
            var signature = assertThrows(BadJwtException.class, () -> decoder.decode(bad));
            assertTrue(signature.getMessage().toLowerCase(java.util.Locale.ROOT).contains("invalid signature"));
            var stale = fixture(trusted, CLIENT, -600);
            var expiry = assertThrows(JwtValidationException.class, () -> decoder.decode(stale));
            assertTrue(expiry.getErrors().stream().anyMatch(e -> e.getDescription().contains("expired")));
            var foreign = decoder.decode(fixture(trusted, "other", 300));
            assertFalse(LabSecurityConfiguration.matchesAccessTokenBinding(foreign, "fixture", CLIENT));
        } finally {
            server.stop(0);
        }
    }
}
