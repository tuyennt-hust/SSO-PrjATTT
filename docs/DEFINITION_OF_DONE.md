# Tiêu chí nghiệm thu

## Phase 0

| ID | Tiêu chí | Bằng chứng tài liệu |
| --- | --- | --- |
| P0-01 | Kiểm tra workspace, tạo cây dự án và giữ các tệp đã có | Cây thư mục thực tế và [nhật ký](../TASK_LOG.md) |
| P0-02 | Có bối cảnh, yêu cầu đánh số và toàn bộ tài liệu Markdown yêu cầu | [Bối cảnh](../PROJECT_CONTEXT.md) · [Yêu cầu](REQUIREMENTS.md) · [Mục lục](../README.md) |
| P0-03 | Có context/container/component, DFD và đủ sáu luồng Mermaid | [Kiến trúc](ARCHITECTURE.md) · [Luồng](AUTHENTICATION_FLOW.md) · [DFD](THREAT_MODEL.md) |
| P0-04 | Nêu bộ phiên bản, nguồn chính thức và phần cần xác minh | [Stack](TECH_STACK.md) · [Nguồn](REFERENCES.md) |
| P0-05 | Có kế hoạch 10 ngày, quy tắc AI, các ADR và vấn đề mở | [Kế hoạch](../PROJECT_PLAN.md) · [Ghi nhận công cụ và trách nhiệm](../PROJECT_CONTEXT.md#ghi-nhận-công-cụ-và-trách-nhiệm) · [ADR](ARCHITECTURE_DECISIONS.md) |
| P0-06 | Có STRIDE, test plan ≥14 ca truy vết ID, test chưa chạy và phương pháp đo | [Threat Model](THREAT_MODEL.md) · [Test Plan](TEST_PLAN.md) · [Kết quả](TEST_RESULTS.md) |
| P0-07 | Có tiêu chí nghiệm thu v1.0 và khung API, triển khai, phân tích, demo | Tài liệu này · [API](API_CONTRACT.md) · [Triển khai](DEPLOYMENT.md) · [Phân tích](SECURITY_ANALYSIS.md) · [Demo](DEMO_SCRIPT.md) |
| P0-08 | Bàn giao cấu trúc, tài liệu và placeholder theo Phase 0, cập nhật nhật ký và báo cáo | [Nhật ký](../TASK_LOG.md) và báo cáo bàn giao Phase 0 |

## Sản phẩm và hồ sơ v1.0

Các tiêu chí dưới đây sẽ được đánh giá khi có hệ thống chạy và minh chứng thực tế.

| ID | Hạng mục | Điều kiện đạt và minh chứng |
| --- | --- | --- |
| DOD-01 | Student Portal | Có hồ sơ, điểm, lịch, tài khoản giả lập, cookie và BFF riêng. TC01, TC19, TC22. |
| DOD-02 | E-Learning | Có môn học, tài liệu, bài tập và khu giảng viên theo quyền, cookie và BFF riêng. TC02, TC09, TC19, TC22. |
| DOD-03 | Digital Library | Có danh mục, tìm kiếm và tài nguyên phân quyền, cookie và BFF riêng. TC03, TC09, TC19, TC22. |
| DOD-04 | SSO và logout | SSO qua ba RP, local logout hủy đúng RP, RP-Initiated Logout và Back-Channel Logout kết thúc các phiên đích. Có bằng chứng về thời hạn JWT và hành vi lỗi callback. TC02–TC03, TC12, TC15–TC16, TC21, TC26. |
| DOD-05 | MFA và RBAC | TOTP hợp lệ/sai có kiểm chứng, `STUDENT`/`TEACHER`/`ADMIN` có fixture và test 403/cho phép tại backend. TC09, TC11, TC22. |
| DOD-06 | Visualizer và audit | Sơ đồ và luồng mô phỏng có nhãn, có quan sát phiên từng RP và phép kiểm SSO có thời điểm, metadata/hạn/kết quả xác minh, event đã lọc và `unknown`. Có test quyền và rà soát nội dung xuất. TC23–TC24, TC28. |
| DOD-07 | Phiên và token | Code + PKCE, callback allowlist, chữ ký/claims, cookie đủ thuộc tính, CSRF, refresh, timeout và xử lý IdP outage. Ghi hành vi JWT offline sau logout. TC06–TC08, TC10, TC14, TC17–TC21, TC25–TC26. |
| DOD-08 | Threat Modeling | DFD và trust boundaries phản ánh hệ thống thực tế. Đủ sáu nhóm STRIDE, liên kết kiểm soát, test và rủi ro còn lại. |
| DOD-09 | Kiểm thử | Các ca bắt buộc có lần chạy và minh chứng đã lọc. Các lỗi được xử lý và kiểm lại, hoặc ghi trạng thái, mức ảnh hưởng và quyết định bàn giao. |
| DOD-10 | Thực nghiệm | Hai nhóm chạy điều kiện so sánh được, có số lần nhập mật khẩu, thời gian auth/truy cập, logout/outage, dữ liệu gốc đã lọc, bảng/biểu đồ và nhận xét giới hạn. TC29. |
| DOD-11 | Docker Compose | Setup từ môi trường sạch, dịch vụ healthy, có phiên bản đã chốt, thiết lập local TLS, secrets và quy trình restart/reset. TC27. |
| DOD-12 | Tài liệu kỹ thuật | README đủ để tái lập demo, tài liệu yêu cầu/kiến trúc/API/test/triển khai nhất quán, ADR và Task Log cập nhật. |
| DOD-13 | Báo cáo | Có lý thuyết, phương pháp, kiến trúc, STRIDE, kết quả, nguồn và hạn chế, truy vết tới test/biểu đồ thật. |
| DOD-14 | Slide | Nêu bài toán, thiết kế, thử nghiệm, luận điểm an toàn thông tin và kết luận. Nội dung thống nhất với báo cáo và dùng hình đã lọc. |
| DOD-15 | Video demo | Có luồng đăng nhập ba RP, vai trò, MFA, Visualizer, local/SLO và giải thích token/phiên. Dữ liệu và số liệu xem được, thông tin nhạy cảm đã được lọc. |

Hoàn thành kỹ thuật vào Ngày 8, báo cáo/slide/video vào Ngày 9 và kiểm tra đóng gói vào Ngày 10. Đối chiếu tiêu chí bằng bảng `DOD → TC/hiện vật → lần chạy hoặc bản v1.0 → trạng thái`. [Kế hoạch](../PROJECT_PLAN.md).

## Phụ trách kiểm chứng kỹ thuật

| Tiêu chí | Thành viên phụ trách |
| --- | --- |
| DOD-01–DOD-03 | TV2 hoàn thành ba RP. TV1 cung cấp cấu hình IdP. TV3 kiểm chứng chức năng, cookie và cấu hình tích hợp. |
| DOD-04–DOD-05 | TV1 phụ trách IdP/MFA/role, TV2 phụ trách RBAC và logout tại RP. TV3 kiểm chứng xuyên hệ thống. |
| DOD-06 | TV3 phụ trách Visualizer/kiểm chứng, TV2 cung cấp endpoint đã lọc, TV1 phụ trách nguồn audit và quyền kỹ thuật. |
| DOD-07 | TV2 phụ trách phiên/token tại BFF, TV1 phụ trách policy IdP, redirect và SLO phía IdP. TV3 kiểm chứng. |
| DOD-08–DOD-10 | TV3 điều phối STRIDE, test và thực nghiệm. TV1/TV2 xác minh kiểm soát và sửa lỗi theo vùng sở hữu. |
| DOD-11–DOD-12 | TV1 chủ trì Compose, tích hợp và đóng gói. TV2/TV3 cung cấp thông tin kỹ thuật cho phần mình. TV3 điều phối kiểm tra từ môi trường sạch. |
| DOD-13–DOD-15 | Các tiêu chí của dự án về báo cáo, slide và video demo. Phân công 01B chỉ áp dụng cho phần kỹ thuật và cung cấp minh chứng đã lọc. |

[Phân công chi tiết](TEAM_ASSIGNMENT.md) · [Nhóm kiểm thử](TEST_PLAN.md#phụ-trách-theo-nhóm-kịch-bản)
