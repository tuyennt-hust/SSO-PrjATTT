# Bối cảnh và phạm vi dự án

**HUST SSO Lab** là hệ thống thực nghiệm thuộc bài tập lớn môn Nhập môn An toàn thông tin tại HUST. Tên tiếng Anh là **Single Sign-On Research & Security Demonstration System**. Thời hạn tối đa là 10 ngày kể từ ngày khởi động dự án được người dùng chọn.

Đây là bài tập nhóm ba thành viên. **TV1 — Tuyền** phụ trách hạ tầng định danh, bảo mật phía IdP và tích hợp. **TV2 — Phúc** phụ trách ba ứng dụng và bảo mật phía BFF. **TV3 — Thành** phụ trách Visualizer, kiểm thử và thực nghiệm. Phân công nhóm trong Nhiệm vụ 01B áp dụng cho công việc kỹ thuật. [Phân công chi tiết](docs/TEAM_ASSIGNMENT.md) · [Quyền sở hữu](docs/FILE_OWNERSHIP.md).

## Mục tiêu nghiên cứu

- Giải thích vai trò của OpenID Connect và OAuth 2.0 trong xác thực tập trung. Chứng minh một lần xác thực tại IdP có thể phục vụ ba RP khác nhau, mỗi RP vận hành phiên riêng.
- Kiểm chứng các lớp bảo vệ quanh code flow, token, cookie, CSRF, RBAC, TOTP và logout. Đo và giải thích hành vi khi phiên, token hoặc IdP thay đổi trạng thái.
- So sánh baseline xác thực độc lập với SSO về số lần nhập mật khẩu, thời gian xác thực và thời gian truy cập. Trình bày kết quả có thể truy vết đến lần chạy.

## Sản phẩm

| Thành phần | Phạm vi |
| --- | --- |
| Keycloak | Danh tính, xác thực, TOTP, vai trò, session SSO, token, logout và sự kiện xác thực. PostgreSQL lưu trạng thái bền của IdP. |
| Student Portal | Hồ sơ sinh viên, điểm, thời khóa biểu và thông tin tài khoản giả lập. |
| E-Learning | Môn học, tài liệu, bài tập và khu vực giảng viên giả lập. |
| Digital Library | Danh sách sách, tìm kiếm và tài nguyên theo quyền giả lập. |
| SSO Visualizer | Kiến trúc, code flow, phiên tại ba RP, trạng thái SSO quan sát được, metadata/hạn/kết quả xác minh token và sự kiện đã lọc. |
| Kiểm thử và thực nghiệm | STRIDE, DFD, test chức năng và bảo mật, baseline, phương pháp đo, bảng kết quả, biểu đồ và minh chứng thật. |

Stack gồm Java Spring Boot, Spring Security, React, Keycloak, PostgreSQL, Docker Compose, Postman, Git/GitHub và Mermaid. BFF giữ token server-side. JWT được dùng cho các token phù hợp theo vai trò và định dạng của Keycloak. [Bộ phiên bản đề xuất](docs/TECH_STACK.md).

## Ghi nhận công cụ và trách nhiệm

Trong quá trình thực hiện, ChatGPT Project ATTT hỗ trợ nghiên cứu, rà soát thiết kế, quản lý tiến độ và chuẩn bị nội dung học thuật. Codex hỗ trợ triển khai kỹ thuật, kiểm thử và ghi nhật ký. Nhóm chịu trách nhiệm kiểm chứng kết quả, quyết định phạm vi và bảo vệ thông tin nhạy cảm. Xem [phân công](docs/TEAM_ASSIGNMENT.md), [nhật ký](docs/TASK_LOG.md) và [quy trình Git](docs/GIT_WORKFLOW.md).

## Giả định và giới hạn

- Lab chạy trên máy người dùng, phục vụ dữ liệu, người dùng và xác thực giả lập. Không có tích hợp HUST, dữ liệu sinh viên thật hoặc dịch vụ công cộng.
- Kiến trúc demo ưu tiên một instance per BFF, một realm và TLS cục bộ. Mô hình phiên mất khi BFF khởi động lại là giới hạn được ghi nhận.
- Chức năng nghiệp vụ ưu tiên dữ liệu mẫu nhỏ và đủ để quan sát RBAC. Chiều sâu nghiên cứu nằm ở xác thực, phân quyền, quản lý phiên và bằng chứng.
- Các giá trị RBAC, TTL và thiết kế baseline ban đầu là đề xuất cần kiểm chứng khi thực hiện.

## Bàn giao

Ngày 8 hoàn thành sản phẩm v1.0 với Compose, ba ứng dụng, IdP và Visualizer, hồ sơ test và số liệu. Ngày 9 hoàn thiện báo cáo, slide và video. Ngày 10 kiểm tra từ trạng thái sạch, rà soát dữ liệu nhạy cảm, đóng gói hướng dẫn và toàn bộ minh chứng đã lọc. [Tiêu chí nghiệm thu](docs/DEFINITION_OF_DONE.md).
