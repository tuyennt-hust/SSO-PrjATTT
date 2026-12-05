import java.io.Console;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.time.Duration;
import java.util.Arrays;
import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;

class CheckJavaHttps {
    private static final URI DISCOVERY = URI.create(
            "https://idp.hust-sso.test/realms/hust-sso-lab/.well-known/openid-configuration");

    public static void main(String[] args) throws Exception {
        if (args.length != 1) {
            throw new IllegalArgumentException("Usage: java infrastructure/CheckJavaHttps.java <lab-truststore.p12>");
        }

        String configuredPassword = System.getenv("LAB_TRUSTSTORE_PASSWORD");
        Console console = System.console();
        char[] password = configuredPassword != null ? configuredPassword.toCharArray()
                : console == null ? null : console.readPassword("Lab truststore password: ");
        if (password == null || password.length == 0) {
            throw new IllegalArgumentException("Supply the password through the prompt or LAB_TRUSTSTORE_PASSWORD");
        }

        KeyStore truststore = KeyStore.getInstance("PKCS12");
        try (InputStream input = Files.newInputStream(Path.of(args[0]))) {
            truststore.load(input, password);
        } finally {
            Arrays.fill(password, '\0');
        }
        if (truststore.size() != 1 || !truststore.isCertificateEntry("hust-sso-lab")) {
            throw new IllegalArgumentException("Expected only the public lab CA under alias hust-sso-lab");
        }

        TrustManagerFactory trust = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        trust.init(truststore);
        SSLContext tls = SSLContext.getInstance("TLS");
        tls.init(null, trust.getTrustManagers(), null);

        HttpClient client = HttpClient.newBuilder()
                .sslContext(tls)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        HttpRequest request = HttpRequest.newBuilder(DISCOVERY).timeout(Duration.ofSeconds(5)).build();
        HttpResponse<Void> response = client.send(request, HttpResponse.BodyHandlers.discarding());
        if (response.statusCode() != 200) {
            throw new IllegalStateException("Discovery returned HTTP " + response.statusCode());
        }
        System.out.printf("Keycloak Discovery HTTP %d via %s%n",
                response.statusCode(), response.sslSession().orElseThrow().getProtocol());
    }
}
