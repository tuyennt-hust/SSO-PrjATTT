# Kịch bản demo dự kiến

**Trạng thái:** Khung Phase 0. Tên fixture, thời lượng, UI thực tế và số liệu chỉ được điền sau lần diễn tập có bằng chứng.

| Cảnh | Nội dung cần trình diễn | Minh chứng dự kiến |
| --- | --- | --- |
| 1 | Kiến trúc BFF, ba RP và trust boundaries | Sơ đồ Phase 0 cập nhật theo cấu hình v1.0. |
| 2 | Profile sạch đăng nhập Student, chuyển E-Learning và Library | TC01–TC03. Quan sát một lần nhập mật khẩu và ba trạng thái phiên riêng. |
| 3 | Vai trò, thử khu vực giảng viên và MFA ở profile sạch | TC09, TC11. Quay phần chuyển trạng thái, che màn hình nhập và thiết lập TOTP. |
| 4 | Visualizer trong chế độ sơ đồ và quan sát trực tiếp | TC23–TC24, TC28. Trình bày nguồn/thời điểm, phiên, probe, audit và metadata đã lọc. |
| 5 | Local logout rồi SLO, giải thích JWT vẫn có thể còn hạn | TC12, TC16, TC26. Trình bày trạng thái từng RP và bằng chứng đã lọc khi cần. |
| 6 | Hành vi khi IdP không khả dụng và so sánh baseline/SSO | TC14, TC29. Dùng số liệu thật, nêu điều kiện đo và giới hạn của mẫu. |

Trước khi quay, chuẩn bị profile cục bộ, fixture, dữ liệu hoàn chỉnh và bản thu thử. Kiểm từng khung hình trước khi xuất, gồm tab network, URL callback, console, OTP/QR, tài khoản quản trị và cookie/token. Chèn nguồn, kết quả và mốc thời gian sau Ngày 8. [Kết quả](TEST_RESULTS.md) · [Nghiệm thu](DEFINITION_OF_DONE.md).
