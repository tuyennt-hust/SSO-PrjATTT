# Kịch bản trình diễn sau 05A

Dùng lab đã được phép trình diễn. Kiểm tra sáu dịch vụ bằng `.\SSO-Lab.ps1 Status`, kiểm tra HTTPS bằng Doctor và chuẩn bị ba profile trình duyệt riêng. Với demo tách worktree, kiểm tra nguồn bundle nếu Doctor cảnh báo thiếu dấu build. Không quay mật khẩu, QR, OTP, cookie, callback, tab Network hoặc dữ liệu cá nhân.

| Bước | Thao tác | Điều cần giải thích |
| --- | --- | --- |
| 1 | Mở sơ đồ Visualizer rồi chuyển sang quan sát trực tiếp | Sơ đồ minh họa không xác nhận phiên thật. Kiểm tra nguồn và thời điểm quan sát. |
| 2 | Đăng nhập Student bằng lab-student, mở E-Learning và Library trong cùng profile | Một phiên IdP giúp tạo ba phiên RP. Đối chiếu trạng thái trong Visualizer. |
| 3 | Đăng xuất cục bộ ở một RP, quan sát hai RP còn lại trước khi quay lại RP vừa thoát | IdP có thể cấp phiên mới mà không hỏi lại mật khẩu. |
| 4 | Chọn Single Logout, đợi callback và kiểm tra lại ba RP cùng probe IdP | Phân biệt kết thúc phiên với thời hạn JWT. Nếu probe trả unknown, ghi nhận chưa xác định. |
| 5 | Dùng profile khác cho lab-teacher, nhập TOTP ngoài khung hình và mở khu vực giảng viên | Đối chiếu quyền với Student. Kiểm tra tài liệu giảng dạy. |
| 6 | Dùng lab-app-admin trong profile thứ ba, đăng nhập qua Student, mở Visualizer và yêu cầu đọc audit | Chỉ ADMIN đọc sự kiện đã lọc. Phiên Student và access token phải còn hạn. Đăng xuất sau demo. |

Không gây outage khi trình diễn. Dùng [kết quả nghiệm thu](TEST_RESULTS.md) và [thực nghiệm](../experiments/README.md) để thảo luận TC14 và TC29. Giữ nguyên tập 04C và điều kiện đo gốc. [Kiểm thử Visualizer](../visualizer/README.md) · [Tiêu chí nghiệm thu](DEFINITION_OF_DONE.md).
