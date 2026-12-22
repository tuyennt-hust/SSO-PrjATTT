# HUST SSO Lab · Đăng nhập một lần với OpenID Connect

**Nhập môn An toàn thông tin · Nhóm 13 · Đại học Bách khoa Hà Nội**

[Hướng dẫn triển khai](docs/DEPLOYMENT.md) · [Kịch bản demo](docs/DEMO_SCRIPT.md) · [Kết quả kiểm thử](docs/TEST_RESULTS.md)

Dự án minh họa cách ba ứng dụng học vụ dùng chung đăng nhập Keycloak, phân quyền tại từng BFF và kết thúc phiên cục bộ hoặc toàn hệ thống. Visualizer giúp đối chiếu phiên RP, kết quả probe IdP và audit đã lọc. Dữ liệu mặc định là giả lập.

```mermaid
flowchart LR
  Browser[Trình duyệt] -->|HTTPS 443| GW[Nginx]
  GW --> KC[Keycloak]
  KC --> PG[(PostgreSQL)]
  GW --> RP[Student · E-Learning · Library / React + Spring BFF]
  GW --> V[Visualizer tĩnh]
  RP -->|OIDC qua gateway| GW
  KC -->|Back-channel logout| GW
```

Mỗi RP có cookie và phiên riêng. BFF đổi code qua OIDC Authorization Code + PKCE và giữ token phía server. Student BFF dùng listener nội bộ 9443 cho audit. Xem [kiến trúc](docs/ARCHITECTURE.md), [ADR](docs/ARCHITECTURE_DECISIONS.md) và [luồng xác thực](docs/AUTHENTICATION_FLOW.md).

## Mã nguồn và trách nhiệm

| Thành viên | Phạm vi |
| --- | --- |
| TV1 · Tuyền | `infrastructure/`, `identity-provider/`, Compose gốc, launcher, HTTPS và tích hợp |
| TV2 · Phúc | `shared/`, `applications/`, ba BFF và giao diện RP |
| TV3 · Thành | `visualizer/`, `tests/`, `experiments/`, kiểm thử và thực nghiệm |

[Phân công](docs/TEAM_ASSIGNMENT.md) · [Quy trình Git](docs/GIT_WORKFLOW.md) · [Nhật ký](docs/TASK_LOG.md)

## Cài đặt từ ZIP hoặc Git

Dùng Windows PowerShell 5.1, Git for Windows kèm OpenSSL 3, curl.exe, Python 3, Node 24.23 với npm 11 và Docker Desktop Linux containers (Compose v5.8.1 hoặc bản hỗ trợ `--wait` và `config --hash`). Cần cổng loopback 443, quyền đọc repository và kết nối registry npm, Maven Central, Docker Hub và Quay. Build BFF trong Docker dùng Java 21, Maven 3.9 và Node 22. Test Maven ngoài Docker cần JDK 21 và Maven 3.9.x. Stack gồm Spring Boot 4.1.3, React 19.3, Vite 8.4.1 cho RP, Keycloak 26.8.2, PostgreSQL 17.12 và Nginx 1.30.8. Xem [lựa chọn công nghệ](docs/TECH_STACK.md).

Dùng Docker context riêng, không có project `hust-sso-lab` hoặc `hust-sso-lab-apps` cũ. Đổi tên thư mục clone vẫn dùng chung tên project và volume.

**Nếu nhận file ZIP**, giải nén toàn bộ, giữ cả các tệp bắt đầu bằng dấu chấm và mở PowerShell tại thư mục chứa `SSO-Lab.ps1`. Bỏ qua khối lệnh tải mã nguồn bên dưới. Vẫn cần Git for Windows để dùng OpenSSL và kiểm tra thay đổi mã nguồn. Launcher tự tạo và dọn kho Git tạm ngoài thư mục giải nén.

**Nếu dùng Git**, chạy hai lệnh sau.

```powershell
git clone https://github.com/tuyennt-hust/SSO-PrjATTT.git
cd SSO-PrjATTT
```

**Với cả hai cách**, khởi tạo cấu hình tại máy mới.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\infrastructure\setup-local.ps1
python identity-provider/configure-audit.py --prepare
```

Hai bước khởi tạo thủ công tạo TLS và credential ngẫu nhiên tại máy mới. [Mẫu biến](.env.example) để trống giá trị nhạy cảm, ví dụ `LAB_DB_PASSWORD=`. Để setup tạo `.env` với ACL riêng. Không sao chép mẫu trống thành cấu hình chạy. Biến audit được thêm riêng. Không dùng mật khẩu hay bản sao database của máy demo.

Theo [DNS và trust](docs/DEPLOYMENT.md#dns-và-trust-của-windows), ánh xạ năm hostname dưới đây tới 127.0.0.1. Xác minh fingerprint trước khi tự phê duyệt tin cậy CA công khai `secrets/tls/lab-ca.crt` trong Current User Root. Giữ khóa riêng ngoài Git. Launcher không sửa hosts hay trust store.

```powershell
.\SSO-Lab.ps1 Build
.\SSO-Lab.ps1 Start -Timeout 300
.\SSO-Lab.ps1 Status
.\SSO-Lab.ps1 Doctor
```

`Build` cài từ lockfile, dựng UI dùng chung, Visualizer và ba image BFF khi dịch vụ đã dừng. `Start` kiểm tra dấu build cục bộ, chờ PostgreSQL, Keycloak và gateway, thử Discovery rồi mới chạy ba BFF. Timeout tính theo từng nhóm Compose. `Status` liệt kê container, `Doctor` kiểm tra cấu hình và thử HTTPS nếu gateway đang chạy. `.\SSO-Lab.ps1 Stop` dừng BFF trước hạ tầng. `.\SSO-Lab.ps1 Restart` kiểm tra trước khi dừng và khởi động lại. Cả hai làm gián đoạn phiên. Profile baseline nằm ngoài sáu dịch vụ này.

## Tài khoản và demo

Realm mới tự import khi database trống. Người vận hành lấy riêng mật khẩu tương ứng trong `.env` bằng trình soạn thảo cục bộ, tránh terminal, ghi hình và đồng bộ đám mây. Khi được yêu cầu, Teacher và Admin dùng ứng dụng TOTP quét QR riêng tư, nhập mã hiện hành và giữ thiết bị cho lần sau. Realm đã tồn tại giữ tài khoản và MFA cũ.

| Fixture | Biến mật khẩu | Quyền bổ sung ngoài danh mục chung và tài khoản |
| --- | --- | --- |
| lab-student | LAB_STUDENT_PASSWORD | Hồ sơ, điểm và lịch của mình |
| lab-teacher | LAB_TEACHER_PASSWORD | Khu vực giảng viên và tài liệu giảng dạy |
| lab-app-admin | LAB_APP_ADMIN_PASSWORD | Quyền giảng viên, tài liệu hạn chế và audit |

ADMIN ứng dụng không phải quản trị Keycloak. [Quyền API](docs/API_CONTRACT.md) · [Học vụ giả lập và cấu hình tùy chọn](docs/ACADEMIC_DATA.md)

1. Dùng profile trình duyệt sạch vào [Student](https://student.hust-sso.test), sau đó [E-Learning](https://elearning.hust-sso.test) và [Library](https://library.hust-sso.test). Quan sát chuyển hướng tới [IdP](https://idp.hust-sso.test/realms/hust-sso-lab/.well-known/openid-configuration).
2. Mở [Visualizer](https://visualizer.hust-sso.test), kiểm phiên rồi so sánh Local Logout và SLO.
3. Dùng các profile riêng cho Teacher và Admin để kiểm MFA, RBAC và audit theo [kịch bản](docs/DEMO_SCRIPT.md).

## Kiểm thử và xử lý lỗi

Nếu chính sách của máy cho phép, có thể gọi từng script bằng `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\SSO-Lab.ps1 Status` và thay lệnh cuối theo nhu cầu. Kiểm tra điều phối ngoại tuyến bằng `.\infrastructure\test-launcher.ps1`. Fixture giả lập Docker, npm, Git, DNS, TLS và HTTP trong thư mục tạm. Launcher dành cho checkout tích hợp với đường dẫn mount mặc định. Khi tách worktree, dùng Status và Doctor để chẩn đoán, giữ nguyên override riêng. Doctor trả lỗi nếu không xác nhận được nguồn build dù probe HTTPS đạt.

Trong checkout thử riêng, chạy `.\shared\backend-core\build-all.ps1`, sau đó [test Visualizer](visualizer/README.md) và `python identity-provider/tests/check-login-theme.py`. Chạy Doctor trên lab hoạt động. [Kế hoạch](docs/TEST_PLAN.md) và [bằng chứng 05A](docs/TEST_RESULTS.md) phân biệt kiểm thử cũ với lần chạy mới.

- Nếu Compose lỗi, kiểm tra Docker context, `docker compose config --quiet`, ACL và bước chuẩn bị audit. Không in cấu hình đã nội suy.
- Nếu HTTPS lỗi, kiểm tra DNS, ngày hết hạn, CA và cổng 443. Nếu Visualizer trả 503, kiểm tra mount và `visualizer/dist/index.html`.
- Khi thiếu dấu build hoặc image cũ, đối chiếu checkout, override và mount cá nhân trước khi dừng. Dựng lại bằng Build trên môi trường riêng. Launcher giữ container hiện có. Nếu image hoặc cấu hình khác, người vận hành phải duyệt việc tạo lại đúng dịch vụ liên quan. Không dùng Stop cho demo tách worktree chưa có dấu build nếu chưa có phương án mở lại.
- Nếu đăng nhập thất bại sau thay đổi cấu hình, đối chiếu realm đã import và đồng hồ TOTP. Không reset volume hoặc thay credential. Xem [vận hành](docs/DEPLOYMENT.md).

Chỉ dùng trong lab cục bộ. Người có quyền Docker có thể đọc biến container. Đăng xuất không đảm bảo mọi JWT hết hạn tức thời. Dấu build hỗ trợ phát hiện thay đổi cục bộ, không chứng thực nguồn cung ứng. [Bảo mật](SECURITY.md) · [Giới hạn](docs/SECURITY_ANALYSIS.md) · [Threat model](docs/THREAT_MODEL.md)
