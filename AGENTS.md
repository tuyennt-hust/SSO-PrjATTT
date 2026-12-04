# Quy tắc làm việc trong HUST SSO Lab

1. Trước mỗi nhiệm vụ, đọc `PROJECT_CONTEXT.md`, `PROJECT_PLAN.md`, `TASK_LOG.md` và các tài liệu yêu cầu, kiến trúc, an toàn hoặc test liên quan. Kiểm tra trạng thái workspace trước khi sửa.
2. Thực hiện đúng phạm vi người dùng giao, giữ stack và kiến trúc đã thống nhất. Chỉ bắt đầu nhiệm vụ hoặc phase tiếp theo khi có yêu cầu. Ghi ADR và mô tả lý do, hệ quả, cách kiểm chứng nếu đề xuất thay đổi kiến trúc quan trọng.
3. Bảo toàn công việc của người dùng. Kiểm tra thay đổi hiện có, chỉnh đúng phần được giao và tránh xóa hay ghi đè nội dung đang làm.
4. Chỉ sử dụng dữ liệu và tài khoản giả lập. Phạm vi test là lab cục bộ do người dùng sở hữu. Giữ token, mật khẩu, mã và seed TOTP, client secret, session ID và private key ngoài tài liệu, repository, log, ảnh và video.
5. Ghi rõ phần dự kiến, phần đã triển khai và phần đã kiểm chứng. Duy trì `NOT RUN` khi chưa chạy. Chỉ ghi số liệu và kết quả từ lần chạy có minh chứng đã lọc.
6. Sau mỗi nhiệm vụ, cập nhật `TASK_LOG.md` với phạm vi, file thay đổi, kiểm tra đã thực hiện, kết quả, giới hạn và việc còn mở. Giải thích các quyết định kỹ thuật ảnh hưởng tới triển khai hoặc kết luận nghiên cứu.
7. Viết tài liệu chủ yếu bằng tiếng Việt, giữ tên tệp và thuật ngữ kỹ thuật bằng tiếng Anh khi phù hợp. Giữ liên kết giữa yêu cầu, test case, tiêu chí nghiệm thu và minh chứng.
8. Đọc [phân công](docs/TEAM_ASSIGNMENT.md) và [quyền sở hữu](docs/FILE_OWNERSHIP.md) trước khi sửa. Trao đổi với chủ sở hữu trước khi sửa vùng của người khác. Thống nhất với bên cung cấp và sử dụng trước khi đổi hợp đồng API. Khi Git được thiết lập, tích hợp thường xuyên bằng PR do TV1 — Tuyền đưa vào `main`. [Quy trình Git](docs/GIT_WORKFLOW.md).
9. Gắn nhãn dữ liệu mock của Visualizer và chỉ ghi kết quả thực nghiệm từ lần chạy thật. Phân công TV1–TV3 trong Nhiệm vụ 01B áp dụng cho công việc kỹ thuật.
