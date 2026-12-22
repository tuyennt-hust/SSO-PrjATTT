# Hợp đồng API dự kiến

**Trạng thái:** Bản nháp Phase 0. Tên endpoint giúp đồng bộ sơ đồ và test. Chi tiết DTO, lỗi, phân trang và collection Postman sẽ được chốt ở phase triển khai.

| Method và route mỗi RP | Điều kiện | Kết quả dự kiến |
| --- | --- | --- |
| `GET /login` | Điều hướng top-level | Bắt đầu OIDC và redirect IdP. Return path tùy chọn phải thuộc allowlist nội bộ. |
| `GET /login/oauth2/code/{registrationId}` | URI khớp tuyệt đối theo origin và registration ID của RP và `state` hợp lệ | Đổi code server-side và chuyển đến route sạch sau xác minh. |
| `GET /api/session` | Same-origin, phiên hợp lệ | Trạng thái và role của người dùng, CSRF proof theo phiên cho UI. 401 khi thiếu phiên. |
| `POST /logout/local` | Phiên, exact Origin và CSRF proof | 303 tới trang công khai, xóa phiên cục bộ. |
| `POST /logout/sso` | Phiên, exact Origin và CSRF proof | Hủy phiên RP, tạo giao dịch logout, 303 tới `end_session_endpoint`. |
| `GET /logout/complete` | Allowlist post-logout và state giao dịch | Trang kết quả từ dữ liệu đã biết, 400 khi state không hợp lệ. |
| `POST /logout/connect/back-channel/{registrationId}` | Keycloak server-to-server, `logout_token` theo OIDC | 200 khi hợp lệ và hoàn thành xóa hoặc đã hết phiên trước đó. Trả 400 khi token sai theo đặc tả. |
| `GET /api/session/status` | Same-origin hoặc CORS credentials cho `https://visualizer.hust-sso.test` | 200 với `active` hoặc `inactive` theo phiên RP, metadata chỉ khi có phiên. Visualizer tự gán `unknown` khi lỗi. |

| Phạm vi | Route dự kiến | Quyền tối thiểu |
| --- | --- | --- |
| Student | `GET /api/profile`, `/api/grades`, `/api/schedule`, `/api/account` | `STUDENT` với fixture của mình cho ba route đầu. Mọi role hợp lệ có thể đọc thông tin tài khoản của mình. |
| E-Learning | `GET /api/courses`, `/api/materials`, `/api/assignments` và `/api/teacher` | Ba role cho API đọc cơ bản, `TEACHER` hoặc `ADMIN` cho `/api/teacher`. |
| Library | `GET /api/books?q=…`, `/api/resources/{resourceId}` | Ba role cho danh mục, backend xét cấp tài nguyên cụ thể. |
| Student / Visualizer | `GET /visualizer/probe/start` và `GET /visualizer/probe/callback` | Điều hướng popup có giao dịch riêng. Callback nằm trong allowlist chính xác trên Student client và trả kết quả schema giới hạn qua `postMessage`. |
| Student / Visualizer | `GET /api/visualizer/events` | Phiên Student và `ADMIN`. Đọc qua same-origin hoặc CORS đúng Visualizer. |

## URI đăng ký với Keycloak

Với mỗi dòng, ghép nguyên văn origin và từng path để tạo URI tuyệt đối. Student đăng ký thêm đúng `https://student.hust-sso.test/visualizer/probe/callback`. Mọi URI dùng HTTPS và dùng cổng chuẩn trong thiết kế hiện tại.

| Client | Origin | Login callback | Post-logout | Back-channel |
| --- | --- | --- | --- | --- |
| `student-portal` | `https://student.hust-sso.test` | `/login/oauth2/code/student-portal` | `/logout/complete` | `/logout/connect/back-channel/student-portal` |
| `elearning` | `https://elearning.hust-sso.test` | `/login/oauth2/code/elearning` | `/logout/complete` | `/logout/connect/back-channel/elearning` |
| `digital-library` | `https://library.hust-sso.test` | `/login/oauth2/code/digital-library` | `/logout/complete` | `/logout/connect/back-channel/digital-library` |

## Dữ liệu quan sát cho phép

- Session status gồm `app`, `status`, `observedAt` (UTC) và metadata token gồm `kind`, `expiresAt` hoặc `unknown`, kết quả xác minh lúc nhận (`valid` hoặc `unknown`), mốc xác minh `verifiedAt` nếu có và trạng thái hạn hiện tại `current`/`expired`/`unknown`. Việc xác minh thất bại làm login/refresh thất bại, chỉ mã lỗi đã lọc được ghi ở nguồn log phù hợp.
- Probe chỉ trả kết quả `reusable`, `login_required` hoặc `unknown`, thời điểm và mã tương quan một lần. Các kết quả về trạng thái phiên RP và IdP có ý nghĩa riêng.
- Audit chỉ chứa `source`, `eventType`, `app` nếu thuộc allowlist, `occurredAt` và `outcome` dạng enum. Giới hạn số sự kiện gần đây và loại đăng nhập/đăng xuất. Mặc định bỏ raw payload, người dùng, địa chỉ IP, `sub`, `sid`, cookie, token và URI callback.

Các response động chứa trạng thái, audit và lỗi auth dùng no-store. API nghiệp vụ trả 401 nếu thiếu phiên, 403 nếu thiếu quyền và 503 khi cần IdP đang không khả dụng. UI điều hướng login chủ động. Error body dự kiến có mã hữu hạn dành cho UI, sau này bổ sung bảng mã và test contract. [Kiến trúc](ARCHITECTURE.md) · [Luồng xác thực](AUTHENTICATION_FLOW.md).

## Chủ trì và bên sử dụng hợp đồng

| Giao diện | Bên cung cấp và bên sử dụng |
| --- | --- |
| IdP ↔ ba RP | TV1 bàn giao issuer/Discovery/JWKS, client, trust CA, quyền/cấu hình, xác nhận URI và Back-Channel Logout. TV2 cấu hình RP và đối chiếu callback thực tế với TV1. |
| Status, probe và metadata | TV2 cung cấp endpoint và mẫu response đã lọc. TV3 triển khai Visualizer và ca đối chiếu theo hợp đồng, gồm lỗi và `unknown`. |
| Audit | TV1 cấu hình nguồn sự kiện và quyền kỹ thuật chỉ đọc. TV2 triển khai API lọc ở Student BFF và kiểm quyền `ADMIN`. TV3 xác minh và hiển thị theo quyền. Ba thành viên thống nhất giao diện bàn giao audit. |

## Bàn giao hạ tầng TV1 ở 02B

Issuer, Discovery và JWKS đã xác minh qua HTTPS cục bộ. Các trường được kiểm tra của realm, ba client và fixture khớp runtime Keycloak. OIDC qua RP, thực thi MFA, refresh, callback SLO và endpoint dành cho Visualizer sẽ được kiểm chứng khi tích hợp.

| Thông số | Giá trị hoặc trạng thái |
| --- | --- |
| Issuer | `https://idp.hust-sso.test/realms/hust-sso-lab` |
| Discovery | `https://idp.hust-sso.test/realms/hust-sso-lab/.well-known/openid-configuration` |
| Endpoint IdP | Ghép issuer với `/protocol/openid-connect/auth`, `/protocol/openid-connect/token`, `/protocol/openid-connect/certs` (JWKS) và `/protocol/openid-connect/logout`. Dùng Discovery làm nguồn metadata. |
| Client và redirect | Ba confidential client trong bảng URI trên dùng client ID làm `registrationId`. Standard flow bật với PKCE `S256`. Implicit flow, password grant và service account của ba RP tắt. `webOrigins` để rỗng. CORS của Visualizer do RP quản lý. Audience mapper thêm client ID vào Access Token tương ứng, cần kiểm lại claim khi tích hợp. |
| Logout | RP gửi `client_id`, `state` và URI `/logout/complete` đã đăng ký tới `end_session_endpoint`. Keycloak gọi URI Back-Channel của RP với cấu hình yêu cầu `sid`. Kiểm state, `logout_token` và hủy phiên khi tích hợp BFF. |
| Định danh | `lab-student` → `STUDENT`, `lab-teacher` → `TEACHER`, `lab-app-admin` → `ADMIN`. Teacher và Admin có required action `CONFIGURE_TOTP`. Tài khoản bootstrap quản trị realm riêng. |
| TTL phía IdP | Access Token 180 giây, authorization code 120 giây, SSO idle/max 900/2700 giây, bật xoay Refresh Token với max reuse 0. |
| TTL phía RP | Thiết kế Phase 0 dùng idle 10 phút, tối đa 30 phút và giao dịch OIDC ngắn hạn. TV2 quản lý session và cookie độc lập theo client. |
| Cấu hình TV2 | Đặt issuer ở provider của Spring Security. Dùng `LAB_STUDENT_CLIENT_SECRET`, `LAB_ELEARNING_CLIENT_SECRET` hoặc `LAB_LIBRARY_CLIENT_SECRET` từ vùng bí mật cục bộ cho đúng RP. Đường tích hợp callback hiện tại dùng BFF trong Docker, trên mạng `edge`, với CA lab trong truststore của BFF. [Truststore và smoke Java](DEPLOYMENT.md#https-và-truststore-java) |
| Cấu hình vận hành TV1 | `.env.example` ghi tên biến DB, bootstrap, fixture, client và mạng. `LAB_EDGE_SUBNET` và `LAB_GATEWAY_IP` mô tả mạng `edge`. TV3 quan sát qua browser và API đã lọc bằng phiên phù hợp. |
| Visualizer | TV3 có thể quan sát Discovery, JWKS công khai và tình trạng HTTPS. `GET /api/session/status` ở từng RP và probe/audit tại Student BFF là hợp đồng chờ triển khai. Gắn nhãn mock, dùng `unknown` khi quan sát thật thất bại và ghi thực nghiệm từ lượt chạy thật. |
| Audit | Listener HTTPS nội bộ của gateway dành cho Student BFF đã xác minh ở mức route và trả 401 khi thiếu xác thực. Service account audit chỉ đọc và kiểm quyền `ADMIN` của API lọc chờ mốc tích hợp. Dữ liệu hiển thị theo allowlist ở trên. |

Mọi thay đổi hợp đồng cần được bên cung cấp và bên sử dụng thống nhất trước. Cập nhật tài liệu và ca kiểm chứng cùng thay đổi, ghi thứ tự PR nếu có phụ thuộc. Mẫu mock của TV3 phải có nhãn rõ và chỉ dùng để phát triển/kiểm tra giao diện. [Phân công](TEAM_ASSIGNMENT.md) · [Quy trình Git](GIT_WORKFLOW.md)

### Kết nối BFF với gateway

Triển khai BFF từ checkout tích hợp. Nếu tách worktree, đặt LAB_CA_CERT_PATH tới chứng chỉ CA công khai của gateway. Khi chạy tích hợp trên cùng máy lab, nối container BFF vào mạng `hust-sso-lab_edge` của Compose TV1 và lắng nghe cổng 8080 trong container. Giữ các origin HTTPS và các path callback login, post-logout và back-channel trong bảng URI đã đăng ký.

| Origin | Upstream nội bộ của gateway |
| --- | --- |
| `https://student.hust-sso.test` | `student-bff:8080` |
| `https://elearning.hust-sso.test` | `elearning-bff:8080` |
| `https://library.hust-sso.test` | `library-bff:8080` |

Windows hosts giải quyết phân giải tên từ host tới gateway. Callback sau đó do gateway chuyển đến alias Docker trong bảng. Để dùng BFF chạy trực tiếp trên Windows cho luồng end-to-end, cần thiết kế riêng tuyến từ gateway đến tiến trình trên host. [Triển khai cục bộ](DEPLOYMENT.md)
