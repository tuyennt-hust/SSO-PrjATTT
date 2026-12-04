# Phân công kỹ thuật HUST SSO Lab

Nhóm có ba thành viên. Bảng này phân công lập trình, cấu hình, tích hợp và kiểm thử. Các mốc báo cáo học thuật, slide, video và thuyết trình thuộc kế hoạch chung của dự án.

| Thành viên | Phụ trách | Đầu ra kỹ thuật |
| --- | --- | --- |
| **TV1 — Tuyền** | Identity Infrastructure & Security | Docker Compose, Keycloak, PostgreSQL, Nginx HTTPS Gateway, TLS/hostname, realm, ba OIDC client, tài khoản giả lập, MFA/RBAC và chính sách phiên/token phía IdP, SLO phía IdP, nhật ký xác thực, tích hợp vào `main` và đóng gói toàn hệ thống. |
| **TV2 — Phúc** | Application Development | Spring Boot, Spring Security, React, `shared` backend/frontend, BFF và giao diện Student Portal, E-Learning, Digital Library. Authorization Code + PKCE, token server-side, phiên/cookie riêng, RBAC phía ứng dụng, Local Logout và SLO phía RP. API trạng thái phiên, metadata đã lọc, probe và API đọc audit theo thiết kế BFF. |
| **TV3 — Thành** | SSO Visualizer, Testing & Experiments | Visualizer cho kiến trúc, luồng xác thực, phiên, metadata token và audit được cấp quyền. Baseline, test chức năng và bảo mật cục bộ, Postman Collection, công cụ đo, CSV và biểu đồ, tổng hợp lần chạy và minh chứng đã lọc. |

## Bàn giao giữa thành viên

| Bên giao → nhận | Nội dung | Mốc dự kiến |
| --- | --- | --- |
| TV1 → TV2 | Issuer, Discovery/JWKS, trust CA, client/registration ID, callback login/logout, audience và ánh xạ role, fixture giả lập, cách nạp bí mật cục bộ. Thông tin bàn giao chỉ chứa endpoint, biến cấu hình và dữ liệu mẫu được phép. | Ngày 1 chốt thông số, ngày 2 kiểm chứng kết nối đầu tiên. |
| TV2 → TV1 | Tên service, cổng/health và cấu hình runtime BFF để nối gateway/Compose. Đối chiếu callback thực tế với đăng ký Keycloak. | Ngày 2–4. |
| TV2 → TV3 | Hợp đồng status/metadata của từng RP, probe, audit, mẫu response đã lọc và trạng thái lỗi. | Chốt mẫu ngày 1–2, tích hợp API thực ngày 5. |
| TV1 + TV2 → TV3 | TV1 cấu hình và kích hoạt nguồn audit/quyền đọc tối thiểu. TV2 cung cấp endpoint Student BFF có phân quyền và lọc. TV3 xác minh và hiển thị theo quyền. | Chốt giao diện trước khi phụ thuộc, kiểm chứng ngày 5–6. |
| TV3 → TV1 + TV2 | Ca kiểm thử, lỗi có thể tái lập, dữ liệu CSV và biểu đồ đã lọc. Người sở hữu thành phần sửa lỗi, TV3 kiểm tra lại và TV1 tích hợp. | Từ ngày 2, chạy chính ngày 6–8. |

TV3 có thể dùng mock trong lúc chờ API. Mock phải có nhãn rõ trên giao diện và trong fixture, tách khỏi chế độ quan sát thật và khỏi CSV, biểu đồ hoặc hồ sơ kết quả thực nghiệm. Nếu API thực chưa phản hồi, trạng thái quan sát là `unknown` theo hợp đồng.

## Quyết định cần thống nhất trước khi viết code

- **TV1 và TV2** đối chiếu issuer, hostname/cổng/TLS, tên biến, health và startup, client IDs và các URI chính xác. Chốt audience/role, fixture MFA, TTL, refresh rotation và cấu hình back-channel theo các ADR hiện hành.
- **TV1, TV2 và TV3** chốt trường audit được phép, quyền service account và `ADMIN`, nguồn/thời điểm sự kiện và cách xử lý lỗi. **TV2 và TV3** chốt schema trạng thái/probe, quy ước `unknown`, CORS và phạm vi fixture mock.
- **TV3, với TV1 và TV2** chốt profile Baseline, fixture, mốc đo, schema CSV, lịch dùng lab và điều kiện reset/dừng dịch vụ. Giữ điều kiện so sánh được và tách lượt đo khỏi dữ liệu mô phỏng.
- **Cả nhóm** thống nhất thời điểm bật Git/remote, người review theo khu vực và quy trình nhập các PR phụ thuộc trước khi bắt đầu tích hợp.

[Quyền sở hữu](FILE_OWNERSHIP.md) · [Kế hoạch 10 ngày](../PROJECT_PLAN.md) · [Hợp đồng API](API_CONTRACT.md)
