# Quyết định kiến trúc (ADR)

ADR-001 đến ADR-011 ghi thiết kế Phase 0. Trạng thái `Đề xuất` áp dụng cho phương án kỹ thuật cụ thể đến khi kiểm chứng tại lab. ADR-012 đã được phê duyệt cho 04B. Các công nghệ và yêu cầu trong đề bài là ràng buộc dự án.

| ADR | Vấn đề và quyết định | Lý do và hệ quả | Kiểm chứng |
| --- | --- | --- | --- |
| ADR-001 | Dùng Keycloak với một realm lab và PostgreSQL | Dùng chung nguồn danh tính, OTP, phiên và sự kiện. Chốt cấu hình hostname, database và version image. | TC01, TC11, TC27, TC28 |
| ADR-002 | Dùng OIDC Authorization Code + PKCE `S256` qua confidential client | OIDC xác định lớp danh tính, OAuth 2.0 cung cấp code flow. PKCE, `state` và `nonce` kiểm tra các thuộc tính khác nhau của giao dịch. | TC01, TC10, TC18, TC25 |
| ADR-003 | Dùng Spring Boot BFF phục vụ React cùng origin | Token và bí mật ở backend. Cookie phiên yêu cầu CSRF, kiểm soát cache và secure headers. | TC17, TC19, TC24 |
| ADR-004 | Tách Student, E-Learning, Library thành ba OIDC client và ba deployment | Chứng minh IdP cung cấp SSO qua các RP độc lập. Chi phí là ba cấu hình URI, cookie và vòng đời riêng. | TC02, TC03, TC15, TC19 |
| ADR-005 | Dùng lại module backend-core và frontend-components | Giữ policy và UI nhất quán, cấu hình riêng tại từng entry point. State runtime chỉ tồn tại ở RP sở hữu. | TC19, TC27 |
| ADR-006 | Chỉ dùng dữ liệu và tài khoản giả lập | Đáp ứng giới hạn học thuật và tái tạo dữ liệu, cần fixture đủ cho cả ba vai trò. | TC22, TC27 |
| ADR-007 | Kho phiên trong bộ nhớ mỗi BFF, định thời độc lập, rotation ID và refresh serialized | Đủ cho một instance mỗi ứng dụng. Khởi động lại BFF làm mất phiên cục bộ. Xóa token và tương quan OIDC cùng vòng đời phiên. | TC16, TC19, TC20, TC25 |
| ADR-008 | RP-Initiated Logout dùng `client_id` và `state`, Back-Channel Logout yêu cầu `sid` | Hủy SSO tại IdP và truyền invalidation tới các RP. Ghi nhận trạng thái per RP và xem lỗi callback là propagation failure. Theo dõi riêng hạn Access Token offline. | TC12, TC21, TC26 |
| ADR-009 | Visualizer chỉ đọc dữ liệu theo allowlist, đo phiên SSO bằng probe chủ động | CORS giới hạn tới origin Visualizer, admin gate cho audit, lọc ngay ở server, phân biệt nguồn trực tiếp và mô phỏng. Probe có thể ảnh hưởng IdP idle, cần lưu thời điểm đo và loại khỏi thực nghiệm. | TC23, TC24, TC28 |
| ADR-010 | Gateway HTTPS loopback, các hostname `.test` và alias Compose | Cùng issuer giữa host và container, cookie host-only, không publish database. Dùng CA riêng cho lab và bộ chứng thư do người dùng quản lý. | TC10, TC19, TC27 |
| ADR-011 | Baseline chạy độc lập, cùng fixture, UI và giao thức đo | Phân biệt chênh lệch tương tác do SSO với ảnh hưởng môi trường và độ trễ từ triển khai cụ thể. | TC29 |
| ADR-012 | Cô lập Keycloak sang mạng nội bộ `identity-gateway` cùng `gateway` thay vì đặt chung `edge` với các RP (04B-FIX) | Keycloak 26.8.2 không tách quyền `realm-management:view-events` khỏi `admin-events` và `events/config` (FGAP v2 không hỗ trợ tài nguyên Events). Việc tách `keycloak` khỏi `edge` buộc mọi kết nối tới IdP (OIDC `:443`, Back-Channel Logout và Audit `:9443`) phải đi qua `gateway`, biến allowlist `GET /admin/realms/hust-sso-lab/events` tại Nginx `:9443` thành rào chắn bắt buộc ở tầng mạng. Rủi ro dư còn lại: nếu `gateway` hoặc chính `keycloak` bị xâm nhập trực tiếp vẫn có thể gọi `admin-events` với token `lab-audit-reader`. | Runtime reader matrix, 04B-FIX |

Các quyết định về module, origin, proxy và probe bổ sung chi tiết triển khai trong cây thư mục được yêu cầu. `.gitkeep` rỗng giúp bảo toàn các thư mục chưa có nội dung khi đưa vào Git.

## Vấn đề còn mở

| ID | Cần xác minh hoặc chốt | Mốc / Người phụ trách |
| --- | --- | --- |
| O-01 | Cổng loopback, DNS `.test`, nơi cấp CA và truststore browser/Java, phương án truy cập admin cục bộ. | Ngày 1–2, TV1 với TV2 xác minh khi có nhiệm vụ môi trường. |
| O-02 | Kiểm tra `state` và post-logout redirect với `client_id` cùng các claim `exp`, `jti`, `sid` thực tế. Kiểm tra thêm tên cookie tùy chỉnh trong Spring handler, thời gian callback và cách Keycloak báo lỗi. Khi mặc định framework thiếu kiểm tra bắt buộc, bổ sung validator tương ứng trong phase triển khai. | Ngày 2–4, TV1 và TV2 triển khai, TV3 kiểm chứng. |
| O-03 | Chốt ma trận quyền, đối tượng buộc TOTP và cách ánh xạ roles/audience. Đề xuất `TEACHER` và `ADMIN` có MFA, dùng fixture `STUDENT` cho so sánh password-only. | Ngày 2–4, người dùng và ChatGPT Project ATTT rà soát, TV1 và TV2 chốt cấu hình kỹ thuật, TV3 kiểm chứng. |
| O-04 | Xác minh `prompt=none`, quyền mở popup/COOP, state/nonce và client session side effect. Xác minh `view-events` tối thiểu cho service account, nguồn thời gian, event nào nhà phát hành cung cấp và audit UI khi mất phiên. | Ngày 5, TV1 phụ trách IdP/audit, TV2 phụ trách BFF và TV3 phụ trách Visualizer/kiểm chứng. |
| O-05 | Chốt số lượt đo, thứ tự xen kẽ, định nghĩa mốc và sơ đồ báo cáo. | Trước Ngày 7, người dùng và ChatGPT Project ATTT rà soát, TV3 điều phối phép đo với TV1 và TV2. |
| O-06 | Chốt TTL, leeway, refresh rotation và quy định retry qua smoke test, gồm hành vi mất kết nối sau khi IdP đã xoay Refresh Token. | Ngày 4, TV1 và TV2 chốt cấu hình, TV3 kiểm chứng. |
| O-07 | Chốt ngày bắt đầu, định dạng bàn giao, tiêu chí video/slide và thời điểm dùng GitHub. | Người dùng và ChatGPT Project ATTT. |
