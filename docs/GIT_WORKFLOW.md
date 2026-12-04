# Quy trình Git và Pull Request

Áp dụng sau khi nhóm được giao thiết lập Git. Bảng ghi tên nhánh dự kiến cho ba luồng phát triển.

| Thành viên | Branch |
| --- | --- |
| TV1 — Tuyền | `feat/tv1-identity-infrastructure` |
| TV2 — Phúc | `feat/tv2-applications` |
| TV3 — Thành | `feat/tv3-visualizer-testing` |

1. Bắt đầu từng đợt trên cơ sở `main` mới nhất khi nhánh tích hợp đã sẵn sàng. Giữ thay đổi theo quyền sở hữu. Trước khi thay đổi hợp đồng hoặc tệp của thành viên khác, lấy đồng thuận của người liên quan.
2. Commit theo từng đầu việc có thể rà soát, ghi ID yêu cầu/test khi phù hợp. Trước commit và PR, rà soát diff, fixture, cấu hình Postman, log và minh chứng. Secret, token, mật khẩu và private key chỉ nằm ở môi trường cục bộ phù hợp.
3. Mở PR nhỏ vào `main` thường xuyên, ưu tiên các mốc bàn giao. Ghi mục đích, tệp/vùng ảnh hưởng, phụ thuộc PR, thay đổi hợp đồng, bằng chứng đã lọc và trạng thái test thực tế. Nếu chuyển sang API mới cần nhiều PR, đánh dấu thứ tự tích hợp rõ trong các PR.
4. Bên sở hữu vùng thay đổi và bên tiêu thụ hợp đồng rà soát phần liên quan. Cập nhật nhánh theo `main`, xử lý xung đột cùng chủ sở hữu và kiểm tra lại thay đổi sau khi đồng bộ.
5. Tuyền chịu trách nhiệm tích hợp vào `main` sau khi trao đổi và rà soát. Ưu tiên PR cung cấp cấu hình/hợp đồng trước PR tiêu thụ. Xác minh lại mốc tích hợp tương ứng, ghi kết quả thực tế, rồi đồng bộ các nhánh trước đợt làm việc tiếp theo.

Khi xung đột liên quan Compose/gateway, schema API, mapper realm hoặc file dùng chung, giữ PR chờ quyết định của bên liên quan và cập nhật lại test/hợp đồng theo phương án đã thống nhất. [Quyền sở hữu](FILE_OWNERSHIP.md) · [Phân công](TEAM_ASSIGNMENT.md)
