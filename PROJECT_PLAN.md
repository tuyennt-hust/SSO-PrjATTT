# Kế hoạch thực hiện trong 10 ngày

Ngày 1 tính từ mốc người dùng chọn. Phase 0 là phần thiết kế của Ngày 1. Công việc môi trường và mọi giai đoạn triển khai nằm trong các nhiệm vụ sau.

| Ngày | TV1 — Tuyền | TV2 — Phúc | TV3 — Thành | Mốc chung |
| --- | --- | --- | --- | --- |
| 1 | Rà soát Phase 0 và ADR. Khi được giao triển khai, kiểm Docker/WSL, port, DNS, CA, image. | Rà soát BFF, yêu cầu và thông số IdP/RP. | Đối chiếu DFD, kế hoạch test và hợp đồng telemetry, chuẩn bị thiết kế mock. | Chốt giao diện giữa ba luồng, kiểm khả năng thiết lập HTTPS. |
| 2 | Dựng gateway, Keycloak, PostgreSQL, realm và client Student, bàn giao cấu hình kết nối. | Tạo module dùng chung và luồng code + PKCE đầu tiên tại Student. | Phát triển Visualizer với mock có nhãn, chuẩn bị ca đăng nhập và Postman. | Student đăng nhập, xác minh token server-side, có dấu vết đã lọc. |
| 3 | Hoàn thiện ba client, redirect, role/audience và fixture. | Hoàn thiện BFF/UI, cookie riêng và dữ liệu giả lập cho ba RP. | Chuẩn bị baseline và kiểm chứng SSO/cô lập phiên. | SSO qua cả ba RP, mỗi RP tạo phiên riêng. |
| 4 | Cấu hình MFA, RBAC, TTL/rotation và SLO tại IdP. | Hoàn thiện RBAC, refresh, local logout, SLO phía RP và API telemetry. | Kiểm MFA, phân quyền, logout, expiry và IdP outage sau tích hợp. | Kiểm cookie registry, callback từng RP, timeout và refresh. |
| 5 | Bật audit và quyền đọc tối thiểu, xác minh origin qua gateway. | Bàn giao status, metadata, probe và audit đã lọc theo hợp đồng. | Tích hợp Visualizer với API thực và kiểm nhãn nguồn, `unknown`, popup, CORS và quyền audit. | Quan sát được cả ba phiên, kết quả probe và audit. |
| 6 | Rà soát IdP, gateway, TLS và DFD thực tế. | Rà soát BFF và khắc phục lỗi thuộc RP. | Chạy nhóm kiểm thử bảo mật cục bộ, cập nhật STRIDE với TV1/TV2. | Ghi minh chứng, rủi ro tồn dư và ca cần kiểm lại. |
| 7 | Cố định môi trường và điều phối lượt outage/reset. | Cố định bản build RP và hỗ trợ điểm đo, sửa lỗi được giao. | Chạy chức năng, baseline/SSO, lượt logout/outage. Xuất CSV và biểu đồ. | Có hồ sơ lỗi, lần kiểm lại, dữ liệu đã lọc và median/IQR nếu đủ mẫu. |
| 8 | Tích hợp `main`, chốt Compose và đóng gói kỹ thuật v1.0. | Chốt build và hướng dẫn ba RP. | Chạy hồi quy và hoàn thiện hồ sơ kiểm thử. | Build sạch. Mỗi tiêu chí kỹ thuật có minh chứng hoặc blocker. |
| 9 | Đối chiếu cấu hình và lọc minh chứng hạ tầng. | Xác minh luồng kỹ thuật có thể tái hiện và hỗ trợ đối chiếu minh chứng RP. | Đối chiếu CSV, biểu đồ với lần chạy và rà soát thông tin nhạy cảm. | Mốc dự án hoàn thiện báo cáo, slide và video. |
| 10 | Kiểm từ môi trường sạch, tích hợp bản sửa và đóng gói cuối. | Kiểm khởi động/luồng RP và sửa lỗi cần thiết. | Chạy lại các ca chốt, bàn giao kết quả đã lọc. | Checklist, bundle v1.0, hướng dẫn và minh chứng. |

Đường găng đi qua DNS/TLS và IdP, sau đó là đăng nhập cả ba RP và SLO, rồi mới đến Visualizer và thực nghiệm. Xác minh tích hợp khó ngay khi mỗi phần có thể chạy. Khi chậm tiến độ, ưu tiên giao diện nghiệp vụ tối giản và fixture nhỏ để giữ các tiêu chí an toàn thông tin.

TV3 làm mock, baseline và thiết kế test song song trong lúc TV1 và TV2 chuẩn bị hệ thống. Tích hợp qua PR nhỏ tại các mốc có thể kiểm chứng. Nhóm phối hợp trước khi reset lab, dừng dịch vụ hoặc đổi TTL/fixture trong thời gian đo. Các cột TV1–TV3 chỉ phân công kỹ thuật. [Bàn giao giữa thành viên](docs/TEAM_ASSIGNMENT.md).
