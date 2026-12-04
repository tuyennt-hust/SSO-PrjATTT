# Nguồn tham khảo

Nguồn kỹ thuật chính thức đối chiếu ngày **02/12/2026**. Nội dung học thuật và trích dẫn theo định dạng báo cáo sẽ được bổ sung bởi ChatGPT Project ATTT.

## Đặc tả

- Đăng nhập, `prompt=none`, xác minh ID Token và refresh. [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html).
- Discovery metadata, issuer và JWKS. [OpenID Connect Discovery 1.0](https://openid.net/specs/openid-connect-discovery-1_0.html).
- PKCE và thực hành an toàn OAuth 2.0. [RFC 7636](https://www.rfc-editor.org/rfc/rfc7636) · [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700).
- Đăng xuất khởi tạo tại RP và logout token. [RP-Initiated Logout](https://openid.net/specs/openid-connect-rpinitiated-1_0.html) · [Back-Channel Logout](https://openid.net/specs/openid-connect-backchannel-1_0.html).
- Claim thời gian của JWT, TOTP và namespace `.test`. [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519) · [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) · [RFC 2606](https://www.rfc-editor.org/rfc/rfc2606).
- Quy tắc CORS với credentials. [WHATWG Fetch](https://fetch.spec.whatwg.org/#http-cors-protocol).

## Triển khai và kiểm chứng

- Keycloak realms, client, audience, OTP, back-channel logout, roles và user events. [Server Administration Guide 26.8.2](https://www.keycloak.org/docs/26.8.2/server_admin/) · [Admin REST API](https://www.keycloak.org/docs-api/latest/rest-api/).
- Keycloak canonical origin và gateway. [Hostname v2](https://www.keycloak.org/server/hostname) · [Reverse proxy](https://www.keycloak.org/server/reverseproxy).
- Spring Security Servlet, PKCE cho client registration và endpoint logout. [Authorization Grant Support 7.1](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/client/authorization-grants.html) · [OIDC Logout 7.1](https://docs.spring.io/spring-security/reference/7.1/servlet/oauth2/login/logout.html).
- Phân giải service name/alias và phân đoạn mạng. [Docker Compose Networking](https://docs.docker.com/compose/how-tos/networking/).
- DFD, trust boundary và STRIDE. [OWASP Threat Modeling Process](https://community.owasp.org/Threat_Modeling_Process).
- Cú pháp sơ đồ dùng trong tài liệu. [Mermaid Flowchart](https://mermaid.js.org/syntax/flowchart.html) · [Mermaid Sequence Diagram](https://mermaid.js.org/syntax/sequenceDiagram.html).
- Nguồn công bố bản phát hành và tương thích của từng thành phần. [Bộ công nghệ và phiên bản](TECH_STACK.md).
