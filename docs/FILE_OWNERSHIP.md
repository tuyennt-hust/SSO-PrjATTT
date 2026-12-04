# Quyền sở hữu file và thư mục

| Đường dẫn từ root | Chủ sở hữu | Phạm vi |
| --- | --- | --- |
| `identity-provider/`, `infrastructure/` | TV1 — Tuyền | Realm, PostgreSQL, gateway TLS và vận hành lab. |
| `docker-compose.yml`, `.env.example`, `.gitignore` | TV1 — Tuyền | Cấu hình và biến dùng chung. `docker-compose.yml` và `.env.example` thuộc nhiệm vụ triển khai sau. |
| `shared/`, `applications/` | TV2 — Phúc | Module dùng chung và cả ba BFF/React. |
| `visualizer/`, `experiments/`, `tests/` | TV3 — Thành | Visualizer, baseline, Postman, bộ kiểm thử, dụng cụ đo và dữ liệu đã lọc. |
| `docs/` và Markdown ở root | Tài liệu kỹ thuật dùng chung | Mỗi thành viên cập nhật nội dung liên quan tới phần mình, phối hợp trước khi đổi nội dung ảnh hưởng bên khác. TV1 tích hợp vào `main`. |
| `report/`, `presentation/` | Ngoài phân công kỹ thuật 01B | Giữ theo mốc bàn giao của dự án. |

Thành viên đề xuất thay đổi đường dẫn do người khác sở hữu bằng cách mô tả nhu cầu, phụ thuộc và ảnh hưởng trước. Chủ sở hữu thực hiện thay đổi hoặc đồng ý rõ để người đề xuất sửa. PR đụng nhiều vùng cần chủ sở hữu từng vùng liên quan rà soát trước khi TV1 tích hợp.

Với cấu hình giao nhau, TV2 cung cấp thông tin BFF và TV3 cung cấp thông tin build Visualizer/profile Baseline. TV1 thực hiện thay đổi ở Compose, gateway hoặc `.env.example`. Với hợp đồng API dùng chung, bên cung cấp và bên sử dụng thống nhất trước, sau đó từng người sửa phần mình sở hữu. [Quy trình Git](GIT_WORKFLOW.md) · [Hợp đồng API](API_CONTRACT.md)
