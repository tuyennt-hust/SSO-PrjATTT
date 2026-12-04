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

## URI dự kiến đăng ký với Keycloak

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

Mọi thay đổi hợp đồng cần được bên cung cấp và bên sử dụng thống nhất trước. Cập nhật tài liệu và ca kiểm chứng cùng thay đổi, ghi thứ tự PR nếu có phụ thuộc. Mẫu mock của TV3 phải có nhãn rõ và chỉ dùng để phát triển/kiểm tra giao diện. [Phân công](TEAM_ASSIGNMENT.md) · [Quy trình Git](GIT_WORKFLOW.md)
