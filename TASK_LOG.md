# Nhật ký nhiệm vụ

## 02/12/2026 · Nhiệm vụ 01 · Phase 0

**Trạng thái hoàn thành ở mức tài liệu thiết kế.**

- Rà soát thư mục cha của dự án. Ban đầu có thư mục `HUST-SSO` trống và tệp `Báo cáo BTL.docx`. Tạo thư mục mới `HUST-SSO-LAB` theo đề bài. Tác vụ chỉ ghi trong thư mục mới. Ở lần kiểm tra cuối, thư mục `HUST-SSO` ban đầu không còn xuất hiện trong workspace và tệp Word vẫn hiện diện với kích thước 111.607 byte.
- Tạo 6 tài liệu Markdown tại root, 14 tài liệu Markdown trong `docs/`, `.gitignore` và 18 `.gitkeep` rỗng. `report/` chỉ chứa cấu trúc thư mục. Danh mục tài liệu có trong [README](README.md).
- Đặc tả ba BFF, Keycloak và PostgreSQL, các origin HTTPS, luồng SSO/SLO/MFA, quản lý token và Visualizer. Ghi 11 ADR, 7 vấn đề mở, 10 sơ đồ Mermaid và threat model STRIDE. Chốt kế hoạch 10 ngày ở mức đề xuất và thiết kế tiêu chí v1.0.
- Đối chiếu bộ phiên bản với tài liệu chính thức. [Chi tiết và môi trường](docs/TECH_STACK.md).
- Lập 29 test case, toàn bộ ở trạng thái `NOT RUN`. Chuẩn bị phương pháp đo baseline và SSO, chưa có lần chạy hoặc số liệu. [Kế hoạch test](docs/TEST_PLAN.md) · [Kết quả](docs/TEST_RESULTS.md).
- Kiểm tra tĩnh đúng danh sách 39 tệp, 18 placeholder rỗng, 71 liên kết nội bộ, 27 yêu cầu có test liên kết và 10 khối Mermaid đúng số lượng, cân bằng các nhóm lệnh. Sơ đồ chưa được chạy qua renderer. Kiểm thử ứng dụng và tích hợp runtime thuộc phase triển khai.
- Phase 0 chỉ bổ sung cấu trúc, đặc tả và placeholder. Việc chuẩn bị runtime, Docker Compose, realm, mã nguồn, kiểm thử chạy thật và GitHub thuộc các nhiệm vụ sau.

**Phạm vi đề xuất cho nhiệm vụ tiếp theo.** Khi được giao, kiểm tra điều kiện máy lab, DNS/TLS và phiên bản. Chuẩn bị Compose cho gateway, Keycloak và PostgreSQL, chính sách bí mật và realm lab ban đầu. Xác minh Discovery, issuer, TLS và đăng ký ba client ở mức cấu hình. [Thiết kế triển khai](docs/DEPLOYMENT.md) · [Vấn đề mở](docs/ARCHITECTURE_DECISIONS.md#vấn-đề-còn-mở).

## 02/12/2026 · Nhiệm vụ 01B · Phân công kỹ thuật

**Hoàn thành cập nhật tài liệu trong Phase 0.**

- Tạo `docs/TEAM_ASSIGNMENT.md`, `docs/FILE_OWNERSHIP.md`, `docs/GIT_WORKFLOW.md`. Ghi ba nhánh dự kiến, phạm vi sở hữu, trách nhiệm của TV1 — Tuyền, TV2 — Phúc, TV3 — Thành và quy trình TV1 tích hợp PR vào `main`.
- Cập nhật `AGENTS.md`, `PROJECT_CONTEXT.md`, `PROJECT_PLAN.md`, `README.md`, `TASK_LOG.md`, `docs/REQUIREMENTS.md`, `docs/API_CONTRACT.md`, `docs/TEST_PLAN.md` và `docs/DEFINITION_OF_DONE.md`. Đồng bộ người phụ trách các vấn đề mở trong `docs/ARCHITECTURE_DECISIONS.md`.
- Phân công 27 yêu cầu, 8 nhóm bao phủ đủ 29 test case và phần nghiệm thu kỹ thuật. Giữ nguyên tiêu chí Phase 0/v1.0 và trạng thái `NOT RUN`. Kế hoạch 10 ngày ghi luồng làm việc song song, mốc bàn giao IdP → BFF → Visualizer, phối hợp audit và đo trên môi trường ổn định.
- Phạm vi, kiến trúc, công nghệ, yêu cầu bảo mật và thời hạn 10 ngày giữ nguyên. Báo cáo học thuật, slide, video và thuyết trình theo kế hoạch chung. Tác vụ chỉ tạo và cập nhật Markdown, dừng ở Phase 0. [Phân công](docs/TEAM_ASSIGNMENT.md) · [Kế hoạch](PROJECT_PLAN.md) · [Kế hoạch test](docs/TEST_PLAN.md).

## 04/12/2026 · Nhiệm vụ 01C · Pre-GitHub audit

- `git status` và `git rev-parse` xác nhận thư mục dự án chưa là Git repository. Rà soát 42 tệp gồm 23 Markdown, 18 `.gitkeep` rỗng và `.gitignore`. Tệp lớn nhất là `docs/TEST_PLAN.md` (14.591 byte). Tệp Word ở thư mục cha nằm ngoài phạm vi đưa lên GitHub.
- Rà soát nội dung theo mẫu credential phổ biến và các tham chiếu về bí mật. Chưa phát hiện giá trị mật khẩu, token, secret, private key hoặc tệp môi trường để loại khỏi snapshot. Chuyển tham chiếu đường dẫn tuyệt đối trong nhật ký sang mô tả tương đối. Đề xuất TV1 cân nhắc ignore keystore/SSH private key, bản sao database và output cục bộ theo đường dẫn thực tế khi triển khai. Giữ `.env.example` ở dạng mẫu và rà soát staged diff trước commit.
- Kiểm 97 liên kết nội bộ, đối chiếu kế hoạch 10 ngày với phạm vi sở hữu, bàn giao và tên nhánh. Tất cả 29 test case giữ `NOT RUN`. Tài liệu đủ để nhóm xem thiết kế và phân công sau khi có remote. URL clone, quyền truy cập và hướng dẫn khởi động thực tế phụ thuộc các bước thiết lập sau. [README](README.md) · [Quy trình Git](docs/GIT_WORKFLOW.md).
- Snapshot tài liệu sẵn sàng cho lần push đầu sau khi nhóm chốt repo/visibility, quyền truy cập và kiểm tra danh sách tệp staged. Đề xuất repo private, TV1 tích hợp vào `main`, TV2/TV3 làm việc trên nhánh đã phân công. Chờ người dùng quyết định bước tiếp theo. Nhiệm vụ này chỉ sửa nhật ký trong Phase 0.

## 04/12/2026 · Nhiệm vụ 01D · Chuẩn bị snapshot Git đầu tiên

- Xác minh có thể đọc repository `tuyennt-hust/SSO-PrjATTT` và Git chưa thấy ref nào trên remote lúc kiểm tra. Khởi tạo `main` tại thư mục dự án, bổ sung URL clone và lệnh chuyển nhánh cho từng thành viên trong [README](README.md).
- Chuẩn bị snapshot Phase 0 gồm 42 tệp tài liệu, placeholder và `.gitignore`. Tệp báo cáo Word trong thư mục cha nằm ngoài snapshot. Kế hoạch bàn giao dùng cùng snapshot cho `main` và ba nhánh trong [quy trình Git](docs/GIT_WORKFLOW.md).
- Giữ 29 test case ở trạng thái `NOT RUN`. Snapshot chỉ gồm tài liệu và cấu trúc Phase 0.
