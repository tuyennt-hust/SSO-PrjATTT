# Kiến trúc tổng thể

**Trạng thái:** Đề xuất Phase 0. BFF giữ token và phiên phía server. Browser dùng cookie phiên của ứng dụng theo từng hostname. Keycloak giữ phiên IdP riêng.

## System Context Diagram

```mermaid
flowchart LR
    Users[Người dùng giả lập] -->|Truy cập qua browser| Lab[HUST SSO Lab]
    Admin[Quản trị viên lab] -->|Quản trị IdP cục bộ| Lab
    Researcher[Người thực hiện nghiên cứu] -->|Quan sát demo và thu bằng chứng đã lọc| Lab
    Device[Ứng dụng TOTP trên thiết bị lab] -.->|Người dùng đọc OTP| Users
```

Hệ thống sử dụng một realm lab, ba ứng dụng nghiệp vụ và Visualizer. TOTP do Keycloak xử lý. Dữ liệu nghiệp vụ là fixture trong các BFF.

## Container Diagram

```mermaid
flowchart TB
    subgraph TB1[TB1 · Trình duyệt và thiết bị người dùng]
        Browser[Browser với ba React SPA và Visualizer]
    end
    subgraph Edge[Mạng edge]
        Proxy[Nginx định tuyến theo hostname]
        Vis[React Visualizer tĩnh]
        subgraph Apps[TB2 · Ba Spring Boot BFF và kho phiên độc lập]
            SP[Student Portal BFF + React bundle]
            EL[E-Learning BFF + React bundle]
            DL[Digital Library BFF + React bundle]
        end
    end
    subgraph Identity[TB3 · Mạng identity-gateway nội bộ]
        KC[Keycloak]
    end
    subgraph Storage[TB4 · Mạng identity-data nội bộ]
        PG[(PostgreSQL)]
    end
    Browser <-->|HTTPS từ năm origin| Proxy
    Proxy --> Vis
    Proxy <-->|RP HTTPS và audit từ Student| SP
    Proxy <-->|RP HTTPS| EL
    Proxy <-->|RP HTTPS| DL
    Proxy <-->|OIDC, audit và Back-Channel Logout| KC
    KC -->|JDBC nội bộ| PG
```

Nginx tham gia cả `edge` và `identity-gateway`. Keycloak tham gia `identity-gateway` và `identity-data`. Discovery, JWKS, token endpoint và Back-Channel Logout đi qua Nginx bằng hostname HTTPS chuẩn. Browser gửi thông tin xác thực tới origin Keycloak. BFF phục vụ React bundle và API cùng origin.

## Component Diagram của một RP

```mermaid
flowchart LR
    UI[React của RP] -->|Cookie phiên và CSRF header khi cần| Web[Controller HTTP]
    Web --> Security[Spring Security và OIDC client]
    Security --> Session[(Phiên và token server-side riêng RP)]
    Security --> Claims[Xác minh token và ánh xạ quyền]
    Claims --> Resource[API nghiệp vụ và fixtures]
    KC[Keycloak] <-->|Token, JWKS và OIDC logout| Security
    KC -->|Logout Token| BC[Back-Channel Logout handler]
    BC -->|Tra issuer, client và sid| Session
    Security --> Telemetry[Chiếu metadata và log đã lọc]
    Session --> Telemetry
    Telemetry --> Status[Endpoint GET trạng thái]
    Viz[React Visualizer] -->|GET có credentials và CORS giới hạn| Status
```

`shared/backend-core` dự kiến gom chính sách OAuth/OIDC, filter và ánh xạ dữ liệu. `shared/frontend-components` dành cho UI và hiển thị trạng thái. Mỗi RP nạp cấu hình, token store, cookie và registry của riêng mình. Student BFF đảm nhiệm thêm probe và audit theo quyền của lab.

## Quy hoạch origin và phiên

| Thành phần | Origin HTTPS | Client ID và registration ID ứng dụng | Cookie phiên ứng dụng | Cổng nội bộ |
| --- | --- | --- | --- | --- |
| Student Portal | `https://student.hust-sso.test` | `student-portal` | `__Host-hust-student` | `student-bff:8080` |
| E-Learning | `https://elearning.hust-sso.test` | `elearning` | `__Host-hust-elearning` | `elearning-bff:8080` |
| Digital Library | `https://library.hust-sso.test` | `digital-library` | `__Host-hust-library` | `library-bff:8080` |
| Visualizer | `https://visualizer.hust-sso.test` | Giao diện React tĩnh | Dùng request đến từng RP theo origin | `gateway:443` |
| Keycloak | `https://idp.hust-sso.test` | Realm `hust-sso-lab` | Cookie của Keycloak tại host IdP | `keycloak:8080` |
| PostgreSQL | Mạng dữ liệu nội bộ | — | — | `postgres:5432` |

Issuer dự kiến là `https://idp.hust-sso.test/realms/hust-sso-lab`. Trên host, năm tên `.test` trỏ loopback. Trên mạng Compose `edge`, năm DNS alias trỏ gateway. Chứng thư lab có SAN cho năm tên. Browser và các runtime thực hiện kết nối HTTPS phải tin CA lab. Đề xuất gateway publish `127.0.0.1:443` và đặt các cổng HTTP trên mạng Compose. Nếu 443 bận, thay cổng công khai đồng bộ ở mọi URL, allowlist, issuer, origin và route nội bộ gateway trước khi test.

Các hostname nằm cùng site, khác origin. Cookie mỗi RP dùng tiền tố `__Host-`, `Path=/`, `Secure`, `HttpOnly`, `SameSite=Lax` và bỏ `Domain`. `sid` của IdP chỉ dùng server-side để liên hệ phiên đã xác thực với local session ID của RP. Khóa tương quan chứa issuer, client và `sid`. Mỗi BFF phục vụ một instance và lưu phiên trong bộ nhớ. [Luồng và chính sách thời hạn](AUTHENTICATION_FLOW.md).

## Visualizer và nguồn quan sát

| Khu vực | Nguồn / Cách đọc |
| --- | --- |
| Kiến trúc, code flow và ví dụ | Sơ đồ tĩnh hoặc thao tác trình diễn mang nhãn `Mô phỏng`. |
| Ba phiên ứng dụng, token và hạn | Browser gọi trực tiếp `GET /api/session/status` của từng RP kèm cookie host tương ứng. CORS chỉ cho origin Visualizer, cho phép credentials và dùng `Vary: Origin`. Endpoint không đổi trạng thái, không refresh token, không gia hạn thời gian idle nghiệp vụ, không cache. Khi lỗi mạng hoặc CORS, hiển thị `unknown`. |
| Phiên SSO | Nút kiểm tra mở popup top-level đến Student BFF, chạy `prompt=none` với giao dịch PKCE riêng và callback chính xác. Kết quả là `reusable` khi đổi code và xác minh thành công, `login_required` khi IdP yêu cầu login, hoặc `unknown` cho lỗi khác. Hiển thị thời điểm kiểm tra và đây là kết quả thử tái sử dụng SSO dưới chính sách client hiện tại. |
| Sự kiện đăng nhập, đăng xuất | Browser đọc `GET /api/visualizer/events` của Student BFF với phiên Student có `ADMIN`. Student BFF dùng service account có quyền `view-events` và đọc user events qua allowlist trên gateway `:9443`, sau đó lọc metadata ngay tại server. Khi mất quyền, Visualizer xóa sự kiện. Lịch sử quan sát trong tab ghi chuyển đổi trạng thái với nguồn RP, kể cả sau logout. |

Probe dùng cookie giao dịch riêng, `state`, `nonce` và PKCE, gỡ dữ liệu sau khi hoàn thành và không tạo phiên đăng nhập Student. Popup trả enum và thời điểm qua `postMessage` tới đúng origin. Visualizer kiểm tra `event.origin`, `event.source`, mã tương quan một lần và lược đồ. Probe thành công có thể gắn client vào phiên IdP hoặc cập nhật thời gian sử dụng phía IdP, nên chỉ chạy theo yêu cầu và loại khỏi phiên đo thực nghiệm. Chính sách COOP và việc browser cho mở popup cần được kiểm chứng. Token, `sid`, `sub`, cookie ID, URL callback đầy đủ, bí mật và claims tùy ý không xuất ra. [Hợp đồng telemetry](API_CONTRACT.md).

## Compose và ranh giới tin cậy

- `edge`: gateway và ba BFF. Gateway kiểm tra host, chuẩn hóa forwarded headers và định tuyến OIDC/RP.
- `identity-gateway`: mạng nội bộ (`internal: true`) chỉ nối `gateway` với `keycloak`. RP trên `edge` dùng gateway cho OIDC (`:443`) và audit (`:9443`). Keycloak gửi Back-Channel Logout đến alias RP của gateway trên `identity-gateway`.
- `identity-data`: mạng nội bộ của Keycloak và PostgreSQL. Dữ liệu realm/audit dùng named volume. BFF không kết nối PostgreSQL.
- TB1 là browser và thiết bị, TB2 là ba miền ứng dụng độc lập, TB3 là Keycloak, TB4 là database. TB5 là đường xuất nhật ký/minh chứng qua allowlist và kiểm tra thủ công trước khi bàn giao. [DFD và STRIDE](THREAT_MODEL.md).
- Một gateway, một IdP và một instance mỗi RP là giả định cho demo. Cần xác minh Windows loopback/DNS, truststore Java, tên cookie tùy chỉnh của handler SLO, quyền audit và hành vi khi callback thất bại. [Các câu hỏi mở](ARCHITECTURE_DECISIONS.md#vấn-đề-còn-mở).
