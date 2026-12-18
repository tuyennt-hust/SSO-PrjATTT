# Đài quan sát SSO · 04A

Visualizer là ứng dụng React/Vite tĩnh. Từ root repo, build design system rồi cài và build Visualizer:

```powershell
npm --prefix shared/frontend-components ci
npm --prefix shared/frontend-components run build
npm --prefix visualizer ci
npm --prefix visualizer test
npm --prefix visualizer run build
```

Đầu ra `dist/` được gateway TV1 phục vụ trên HTTPS theo [hướng dẫn triển khai](../docs/DEPLOYMENT.md). Visualizer dùng lại ThemeProvider, thông tin ứng dụng và token màu của design system. Shell quan sát dùng điều hướng theo vùng, biểu đồ ranh giới và badge có nhãn với CSS riêng để duy trì CSP không dùng style inline.

| Vùng | Nguồn |
|---|---|
| Phiên RP và metadata | Ba endpoint `GET /api/session/status`, kèm credentials. Dữ liệu lỗi hoặc sai schema được hiển thị là `unknown`. |
| Lịch sử | Tối đa 24 chuyển đổi giữa các lần quan sát đã thực hiện, lưu trong bộ nhớ của tab. |
| Kiến trúc và luồng | Sơ đồ và kịch bản mô phỏng, tách khỏi dữ liệu đang quan sát. |
| Keycloak SSO và audit | Chờ 04B. Trạng thái phiên IdP chưa được xác định qua Visualizer ở mốc này. |

Mỗi lượt đọc có hạn 4 giây. Lượt kế tiếp chờ 10 giây kể từ khi kết thúc lượt trước. Tab ẩn dừng polling và hủy lượt đang chạy, khi quay lại sẽ đọc mới. Metadata hiển thị theo quan sát của RP cùng thời điểm UTC+7. Endpoint quan sát của TV2 bỏ qua refresh và gia hạn idle nghiệp vụ.

Khi phát triển bằng Vite localhost, origin dev nằm ngoài CORS allowlist. Dùng bản build qua gateway HTTPS để kiểm tra phiên thật. 04B cần tích hợp probe Student BFF với ràng buộc popup và kết quả được xác minh, cùng endpoint audit đã lọc và quyền đọc server-side.
