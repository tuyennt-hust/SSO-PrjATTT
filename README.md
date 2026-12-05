# HUST SSO Lab

**Single Sign-On Research & Security Demonstration System** là bài tập lớn môn Nhập môn An toàn thông tin tại Đại học Bách khoa Hà Nội. Lab nghiên cứu SSO với OpenID Connect qua Student Portal, E-Learning và Digital Library. Mọi tài khoản và dữ liệu nghiệp vụ đều giả lập.

**Trạng thái hiện tại.** Gateway, Keycloak và PostgreSQL của TV1 đã qua smoke test hạ tầng. Xem setup, DNS, trust và kết quả 02B trong [Triển khai](docs/DEPLOYMENT.md). Xem thông số kết nối của BFF và Visualizer trong [Hợp đồng API](docs/API_CONTRACT.md#bàn-giao-hạ-tầng-tv1-ở-02b).

Trên máy TV1, Chrome đã xác minh HTTPS cho cả năm tên lab bằng Windows hosts và CA mới trong Current User Root. Discovery và JWKS trả HTTP 200. BFF và Visualizer vẫn chờ tích hợp. [Kết quả 02B-FIX2](docs/DEPLOYMENT.md#kết-quả-02b-fix2) · [Hoàn tác DNS và trust](docs/DEPLOYMENT.md#hoàn-tác-dns-và-trust)

Nhóm gồm **TV1 — Tuyền** (IdP, hạ tầng và tích hợp), **TV2 — Phúc** (ba ứng dụng và BFF), **TV3 — Thành** (Visualizer, kiểm thử và thực nghiệm).

## Clone và chọn nhánh

Clone từ repository chính thức bằng tài khoản GitHub có quyền truy cập.

```sh
git clone https://github.com/tuyennt-hust/SSO-PrjATTT.git HUST-SSO-LAB
cd HUST-SSO-LAB
```

| Thành viên | Lệnh chuyển sang nhánh phụ trách |
| --- | --- |
| TV1 — Tuyền | `git switch --track origin/feat/tv1-identity-infrastructure` |
| TV2 — Phúc | `git switch --track origin/feat/tv2-applications` |
| TV3 — Thành | `git switch --track origin/feat/tv3-visualizer-testing` |

Nếu nhánh đã có trên máy, dùng `git switch <tên-nhánh>`. Mở Pull Request từ nhánh làm việc vào `main` để Tuyền tích hợp. [Quy trình Git](docs/GIT_WORKFLOW.md)

Trên máy lab, các worktree trong `D:\ATTT` gồm `HUST-SSO-LAB` cho TV1, `HUST-SSO-TV2` cho TV2 và `HUST-SSO-TV3` cho TV3. Mở đúng thư mục phụ trách. Hai worktree TV2/TV3 dùng snapshot Phase 0 trong lúc TV1 chuẩn bị bàn giao thay đổi hạ tầng qua PR.

| Muốn xem | Tài liệu |
| --- | --- |
| Bối cảnh, lịch và nhật ký | [Bối cảnh](PROJECT_CONTEXT.md) · [Kế hoạch](PROJECT_PLAN.md) · [Nhật ký](TASK_LOG.md) |
| Phối hợp nhóm | [Phân công](docs/TEAM_ASSIGNMENT.md) · [Quyền sở hữu](docs/FILE_OWNERSHIP.md) · [Quy trình Git](docs/GIT_WORKFLOW.md) |
| Yêu cầu và kiến trúc | [Yêu cầu](docs/REQUIREMENTS.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Luồng xác thực](docs/AUTHENTICATION_FLOW.md) · [ADR](docs/ARCHITECTURE_DECISIONS.md) |
| Nền tảng | [Phiên bản](docs/TECH_STACK.md) · [Triển khai](docs/DEPLOYMENT.md) · [Hợp đồng API](docs/API_CONTRACT.md) |
| Bảo mật và kiểm chứng | [Chính sách](SECURITY.md) · [STRIDE](docs/THREAT_MODEL.md) · [Phân tích](docs/SECURITY_ANALYSIS.md) · [Kế hoạch test](docs/TEST_PLAN.md) · [Kết quả](docs/TEST_RESULTS.md) |
| Bàn giao | [Tiêu chí nghiệm thu](docs/DEFINITION_OF_DONE.md) · [Kịch bản demo](docs/DEMO_SCRIPT.md) · [Nguồn tham khảo](docs/REFERENCES.md) |

`applications/` chứa ba ứng dụng độc lập. `shared/` dành cho mã dùng lại. `identity-provider/`, `infrastructure/` và `visualizer/` dành cho Keycloak, triển khai cục bộ và giao diện quan sát. `experiments/` và `tests/` chứa thực nghiệm và kiểm thử. `report/` và `presentation/` dành cho báo cáo, hình minh họa và slide.
