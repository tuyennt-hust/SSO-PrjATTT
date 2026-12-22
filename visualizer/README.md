# Đài quan sát SSO · 04A

Visualizer là ứng dụng React/Vite tĩnh. Dùng checkout riêng để tránh ghi vào bundle đang được Nginx phục vụ. Từ root repo, cài dependency cho cả hai module. Hook `prebuild` biên dịch lại shared UI từ source trước khi đóng gói Visualizer.

```powershell
npm --prefix shared/frontend-components ci
npm --prefix visualizer ci
npm --prefix visualizer run build
npm --prefix visualizer test
```

Đầu ra `dist/` được gateway TV1 phục vụ trên HTTPS theo [hướng dẫn triển khai](../docs/DEPLOYMENT.md). Visualizer dùng lại ThemeProvider, thông tin ứng dụng và token màu của design system. Shell quan sát dùng điều hướng theo vùng, biểu đồ ranh giới và badge có nhãn với CSS riêng để duy trì CSP không dùng style inline.

| Vùng | Nguồn |
|---|---|
| Phiên RP và metadata | Ba endpoint `GET /api/session/status`, kèm credentials. Dữ liệu lỗi hoặc sai schema được hiển thị là `unknown`. |
| Lịch sử | Tối đa 24 chuyển đổi giữa các lần quan sát đã thực hiện, lưu trong bộ nhớ của tab. |
| Kiến trúc và luồng | Sơ đồ và kịch bản mô phỏng, tách khỏi dữ liệu đang quan sát. |
| Keycloak SSO và audit | Probe do người dùng mở, kiểm tra khả năng tái sử dụng phiên IdP tại thời điểm trả kết quả. Nhật ký đọc từ Student BFF với phiên ADMIN. |

Mỗi lượt đọc có hạn 4 giây. Lượt kế tiếp chờ 10 giây kể từ khi kết thúc lượt trước. Tab ẩn dừng polling và hủy lượt đang chạy, khi quay lại sẽ đọc mới. Metadata hiển thị theo quan sát của RP cùng thời điểm UTC+7. Endpoint quan sát của TV2 bỏ qua refresh và gia hạn idle nghiệp vụ.

Khi phát triển bằng Vite localhost, origin dev nằm ngoài CORS allowlist. Dùng bản build qua gateway HTTPS để kiểm tra phiên thật. Popup xác minh origin Student, cửa sổ nguồn, correlation UUID và đúng bốn trường `type`, `result`, `observedAt`, `correlation`. Nếu không nhận được kết quả hợp lệ trong 15 giây, trạng thái là `unknown`.

Audit chỉ tải sau khi người dùng chọn đọc. Khi mất phiên Student, nguồn từ chối quyền hoặc xác minh lại, giao diện xóa danh sách cũ. Audit trả `status` và tối đa 30 `events` đã lọc theo `source`, `eventType`, `app`, `occurredAt`, `outcome`. Phiên ADMIN cần access token còn hạn. Lượt đọc audit không refresh và không gia hạn idle nghiệp vụ.

Theo ADR-012, gateway nối ba RP trên `edge` với Keycloak trên `identity-gateway`. OIDC và Back-Channel Logout đi qua gateway `:443`. Student BFF đọc sự kiện qua allowlist `:9443`. PostgreSQL chỉ dùng `identity-data` với Keycloak. [Kiến trúc](../docs/ARCHITECTURE.md)
