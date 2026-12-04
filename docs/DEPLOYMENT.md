# Thiết kế triển khai cục bộ

**Trạng thái:** Khung Phase 0. Tệp cấu hình, lệnh dùng thực tế, health check và kết quả khởi động được bổ sung sau khi nhiệm vụ triển khai được giao. [Các origin, cổng và mạng](ARCHITECTURE.md#quy-hoạch-origin-và-phiên).

## Dịch vụ và cấu hình cần xây dựng

| Service | Vai trò | Phụ thuộc và dữ liệu |
| --- | --- | --- |
| `gateway` | TLS loopback, định tuyến theo hostname, phục vụ Visualizer | CA/cert host, React bundle của Visualizer và cấu hình proxy. Xác minh DNS alias xử lý cả host và mạng Compose. |
| `keycloak` | Realm, SSO, clients, TOTP, audit | Khởi động sau khi PostgreSQL sẵn sàng. Chốt hostname, trusted proxy, health và quyền truy cập admin. |
| `postgres` | Database dành cho Keycloak | Người dùng DB dành riêng, named volume, mạng `identity-data`. |
| `student-bff`, `elearning-bff`, `library-bff` | Mỗi service phục vụ bundle React và API cùng origin | Cấu hình issuer, client/secret, cookie, audience và truststore riêng phù hợp. Startup discovery cần endpoint Keycloak sẵn sàng qua gateway. |

Gateway cần định tuyến IdP trước khi các RP thực hiện discovery. Dự kiến dùng điều phối health và cơ chế phân giải upstream khi request đến để tránh vòng bootstrap do gateway chờ các RP còn đang chờ IdP. Thử cả khởi động sạch và restart từng service ở phase sau.

## Checklist cho phase tiếp theo

1. Kiểm tra Docker Desktop, kiến trúc máy, cổng loopback và DNS `.test`. Xác nhận CA lab/truststore và tách private key khỏi repo.
2. Soạn `docker-compose.yml`, realm export đã lọc và `.env.example` chỉ chứa tên biến và giá trị placeholder. Ghi rõ nơi đặt mỗi secret, cách bootstrap tài khoản quản trị và quy trình phục hồi. Chốt vị trí tệp theo cấu trúc dự án.
3. Đăng ký ba confidential client. Đặt URI callback và post-logout chính xác, PKCE S256, mapper roles/audience và Back-Channel Logout theo từng origin. Dùng service account audit riêng, không có luồng đăng nhập browser.
4. Thêm hướng dẫn vận hành, health, restart, giữ dữ liệu và quy trình reset volume có xác nhận. Kiểm tra đường quản trị lab giới hạn và Admin REST đúng mạng/phương thức.
5. Kiểm chứng `TC27`, ghi version/digest, lỗi tương thích và cách khởi động từ máy sạch. [Công nghệ](TECH_STACK.md) · [Kế hoạch test](TEST_PLAN.md).
