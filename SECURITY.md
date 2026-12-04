# Chính sách an toàn cho lab

**Trạng thái:** Đặc tả Phase 0. Các kiểm soát dưới đây là tiêu chí thiết kế và cần bằng chứng ở những phase tiếp theo.

## Phạm vi và tài sản

Kiểm thử trên môi trường cục bộ do người dùng sở hữu với tài khoản giả lập. Tài sản nhạy cảm gồm mật khẩu, OTP/seed/QR đăng ký TOTP, khóa ký, CA private key, client secret, cookie ID phiên, code, verifier và token. Nhật ký và kết quả thực nghiệm cũng cần kiểm tra trước khi chia sẻ.

## Kiểm soát dự kiến

- HTTPS và issuer cố định. Allowlist chính xác callback và post-logout URI, xác minh chữ ký và claim theo loại token, dùng PKCE `S256`, `state`, `nonce` và thời hạn ngắn cho giao dịch OIDC.
- Token và thông tin xác thực client được xử lý server-side. Phiên từng RP có cookie host-only `Secure`, `HttpOnly`, `SameSite=Lax`, với `Path=/`. Đổi ID phiên sau xác thực, kiểm tra CSRF cho thao tác thay đổi phiên và kiểm tra RBAC tại backend.
- Hạn chế cổng và đường dẫn qua gateway, kiểm tra hostname và forwarded headers, giới hạn quyền audit, lọc theo danh sách cho phép trước khi tạo log hoặc metadata công khai trong lab.
- Bí mật sinh riêng khi dựng lab, đặt vào vùng cấu hình cục bộ bị ignore hoặc mount file chỉ đọc. Kiểm tra nội dung realm export, lịch sử Git, Postman, log, ảnh và video trước khi bàn giao. `.gitignore` không bảo vệ tệp từng được theo dõi.
- Khi phát hiện lộ giá trị nhạy cảm, ghi nhận loại dữ liệu và vị trí đã lọc, dừng chia sẻ minh chứng, đổi hoặc thu hồi credential/phiên bị ảnh hưởng trước khi tiếp tục.

## Kiểm chứng và báo lỗi

Liên hệ người phụ trách lab bằng mô tả đã lọc, điều kiện, kết quả mong đợi/thực tế và ID test. Ghi tham chiếu minh chứng tại máy lab. Đối chiếu [mô hình STRIDE](docs/THREAT_MODEL.md), [yêu cầu](docs/REQUIREMENTS.md) và [kế hoạch test](docs/TEST_PLAN.md).
