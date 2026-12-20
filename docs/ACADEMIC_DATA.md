# Dữ liệu học vụ mô phỏng

Ba BFF đọc cùng định nghĩa `AcademicData` khi biên dịch. Học kỳ 2026.1 có sáu học phần. Lịch, nội dung lớp và tài liệu liên kết theo mã học phần. Mốc thời gian của bài tập và thông báo cố định cho tháng 12/2026, không tự chuyển sang học kỳ mới.

## Quy tắc điểm

Điểm tổng trên thang 10 bằng 40% điểm quá trình cộng 60% điểm thi, làm tròn một chữ số thập phân trước khi xếp loại. Bảng dưới áp dụng từ ngưỡng ghi trên từng dòng đến ngay trước ngưỡng tiếp theo.

| Ngưỡng | Điểm chữ | Hệ 4 |
|---|---|---|
| 0 | F | 0 |
| 4 | D | 1 |
| 5 | D+ | 1,5 |
| 5,5 | C | 2 |
| 6,5 | C+ | 2,5 |
| 7 | B | 3 |
| 8 | B+ | 3,5 |
| 8,5 | A | 4 |
| 9,5 | A+ | 4 |

GPA dùng các môn đã tổng kết trong kỳ. CPA dùng tất cả các môn đã tổng kết từ đầu khóa đến kỳ đang xem. Cả hai lấy tổng tích điểm hệ 4 và số tín chỉ chia cho tổng tín chỉ đã tổng kết, hiển thị hai chữ số thập phân. Điểm F tính vào mẫu số nhưng không cộng vào tín chỉ đạt. Môn chưa có điểm thi chưa tính vào hai chỉ số. Dữ liệu hiện tại không có môn học lại.

## Hồ sơ và quyền truy cập

Mặc định dùng danh tính hư cấu. Khi cần hồ sơ riêng, dùng tệp UTF-8 trong thư mục `local-data/` bị Git bỏ qua và gắn chỉ đọc tại `/run/academic/identity.properties` cho từng BFF. Hai khóa bắt buộc để đối chiếu principal là `issuer` và `subject`. Chỉ vai trò chính STUDENT khớp cả hai mới nhận dữ liệu riêng. Các RP ngoài Student chỉ cần thêm `name`. Các trường hồ sơ là `name`, `id`, `birth`, `cohort`, `class`. Chỉ tài khoản sinh viên đã định cấu hình nhận hồ sơ này. Sau khi thay tệp cần khởi động lại BFF để nạp lại. Không đưa tệp vào ảnh Docker, ảnh chụp hay dữ liệu kiểm thử.

Quyền truy cập vẫn do BFF kiểm tra. Danh mục hiển thị siêu dữ liệu cho người đã đăng nhập. Nội dung phiếu đọc chỉ được trả qua endpoint tài nguyên sau kiểm tra quyền. Các phiếu đọc là nội dung tự biên soạn.
