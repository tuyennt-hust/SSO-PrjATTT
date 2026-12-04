# Phân tích bảo mật

**Trạng thái:** Khung Phase 0. Mỗi mục sẽ gắn bằng chứng từ test, cấu hình và lần chạy thật.

| Chủ đề | Giả thuyết hoặc điểm cần phân tích | Nguồn minh chứng dự kiến |
| --- | --- | --- |
| Tập trung danh tính | SSO giảm tương tác nhập mật khẩu, đồng thời làm IdP trở thành thành phần trọng yếu. | DFD, TC14, TC29 |
| BFF, cookie và CSRF | Server-side token giảm phơi bày token trong JS, cookie tự gửi đòi hỏi CSRF. Đánh giá thêm trình duyệt, cache và XSS. | TC17, TC19, TC24 |
| Tách loại token và audience | ID Token thiết lập danh tính, Access Token theo scope/audience, Refresh Token dùng đổi token và Logout Token dành riêng cho invalidation. | TC06–TC08, TC20, TC21, TC25 |
| Logout và cửa sổ hiệu lực | So thời điểm local logout, kết thúc SSO, xác nhận callback và `exp` của Access Token. Ghi hành vi khi một RP không nhận callback. | TC12, TC16, TC26 |
| Phân quyền và MFA | Đánh giá policy và hành vi cho từng role, trường hợp chưa đăng ký TOTP và phiên SSO thỏa policy. | TC09, TC11, TC22 |
| Telemetry và dấu vết | Kiểm tra dữ liệu nào quan sát trực tiếp, nguồn và hạn chế của probe, mức quyền audit và quá trình lọc. | TC23, TC24, TC28 |

## Phần hoàn thiện sau triển khai

Chèn bảng `mối đe dọa → kiểm soát đã kiểm chứng → test run → bằng chứng → rủi ro tồn dư`, kết quả offline JWT và callback, giới hạn thực nghiệm và các sai khác giữa thiết kế với hệ thống thực. [Mô hình STRIDE](THREAT_MODEL.md) · [Kết quả](TEST_RESULTS.md).
