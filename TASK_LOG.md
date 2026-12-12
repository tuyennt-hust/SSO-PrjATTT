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

## 05/12/2026 · Nhiệm vụ 02A · Environment & Identity Infrastructure

- Bắt đầu Phase 1 trên `feat/tv1-identity-infrastructure` từ `ba0244c`. Working tree sạch lúc bắt đầu. Đối chiếu `origin` chính thức, cả bốn nhánh GitHub vẫn trỏ cùng commit tại thời điểm kiểm tra.
- Xác minh Windows/WSL 2 và Docker Linux dưới tài khoản Windows. Phân loại công cụ cần cho TV1, TV2 và TV3, ghi điều kiện cổng, RAM, ổ đĩa, DNS và TLS. Đối chiếu lại phiên bản nguồn chính thức. [Bộ công nghệ](docs/TECH_STACK.md).
- Tạo Compose đã pin digest, mẫu biến môi trường, Nginx, realm và công cụ khởi tạo TLS/smoke check. `.env` thật và vật liệu TLS nằm trong đường dẫn đã được Git ignore. Cổng công bố của lab chỉ là `127.0.0.1:443`.
- Đã chạy `compose config --quiet`, `nginx -t`, kiểm ba container healthy, HTTPS bằng CA lab, Discovery/JWKS, issuer, S256 công bố và giới hạn Admin REST qua gateway. Admin CLI đối chiếu realm, ba client, URI, cấu hình PKCE, audience, logout, fixture và role. Sau khi tạo lại container với volume cũ, realm được giữ. Chuyển Keycloak sang local cache phù hợp một instance sau khi cấu hình cache cluster báo phân vùng trong lần recreate.
- Cập nhật bàn giao cho TV2/TV3. Chờ quyền cấu hình Windows hosts/trust nếu cần truy cập browser, sau đó nối Student BFF, truststore Java và hoàn thiện audit theo mốc tích hợp. Giữ 29 test case `NOT RUN`. [Triển khai](docs/DEPLOYMENT.md) · [Hợp đồng](docs/API_CONTRACT.md).
- Thay đổi 02A ở working tree để người dùng và ChatGPT Project ATTT duyệt. Chưa commit, push hoặc merge.

## 05/12/2026 · Nhiệm vụ 02W · Git Worktree Setup

- ChatGPT Project ATTT nghiệm thu `PASS` theo kết quả bàn giao. Ba workspace được xác minh ở `ba0244c` gồm `HUST-SSO-LAB` cho TV1, `HUST-SSO-TV2` cho TV2 và `HUST-SSO-TV3` cho TV3. Hai worktree mới sạch và dùng cùng Git common directory với TV1.
- Đối chiếu đủ 12 tệp 02A, staged/unstaged diff và danh sách untracked. Các dấu vân tay trước và sau trùng nhau. Docker giữ cùng container, thời điểm khởi động và số lần restart. 02W không commit, push hoặc merge.

## 05/12/2026 · Nhiệm vụ 02B · Infrastructure Finalization & Handover

- Xác minh ba dịch vụ healthy, Compose hợp lệ, Nginx đúng cú pháp, cổng host chỉ publish loopback 443 và năm hostname phân giải đúng trên Docker edge. Qua TLS, Discovery nội bộ trả 200, audit nội bộ chưa xác thực trả 401 và route audit qua host trả 404.
- Cập nhật `infrastructure/setup-local.ps1` để xác minh chuỗi chứng chỉ và cả năm hostname khi tạo bộ mới hoặc dùng lại bộ cũ. Bổ sung smoke Node cho cả năm origin và thêm `infrastructure/CheckJavaHttps.java` kiểm Discovery bằng truststore PKCS12. Syntax PowerShell/Node hợp lệ. Hai lượt setup bảo toàn SHA-256 của `.env` và bốn tệp TLS hiện có. Java 17 trả HTTP 200 qua TLS 1.3 với CA lab và ánh xạ DNS riêng cho JVM.
- Đối chiếu Discovery, issuer, JWKS, client, policy realm, role và required action TOTP với runtime. Rà soát 13 tệp bàn giao cùng quy tắc ignore. Giá trị biến bí mật cục bộ và private key vắng mặt trong tập này theo phép đối chiếu.
- Cập nhật README, tài liệu triển khai, công nghệ và API contract để bàn giao TV2/TV3. Windows chưa phân giải hostname và chưa tin CA. Chrome tái hiện hai lỗi độc lập. Người dùng chọn giữ nguyên hosts và trust store Windows. Temurin 21 cho 03B chưa xác minh. Đăng nhập qua BFF và tích hợp audit/Visualizer chờ mốc tương ứng. [Triển khai](docs/DEPLOYMENT.md) · [Hợp đồng API](docs/API_CONTRACT.md)
- Kiểm tra 53 liên kết nội bộ và anchor. Bộ TLS dở trong fixture tạm bị từ chối trước khi ghi `.env`. Sau thay đổi, Compose, realm JSON, mẫu `.env` và hai cấu hình Nginx vẫn khớp SHA-256 đã lưu ở 02W.
- `TC01`–`TC29` giữ `NOT RUN`. TV2/TV3 sạch, `main` giữ `ba0244c` và cấu hình tác giả Git khớp preflight. `git diff --check` đạt và 13 tệp bàn giao đang ở working tree để review.

## 05/12/2026 · Nhiệm vụ 02B-FIX · Local DNS & Browser Trust

- Người dùng chọn phương án A. Đi qua cơ chế nâng quyền Windows để bổ sung đúng khối năm tên lab vào hosts. Giữ bản sao `%LOCALAPPDATA%\HUST-SSO-Lab\02B-FIX\hosts-before.bak` với SHA-256 `CE2DEAFC927665458C83699940EA6C9423ABAC014A5AE54D46D3F2E751AB54E3`. Đối chiếu byte xác nhận tệp hosts mới giữ nguyên bản gốc và chỉ có khối bổ sung. Cả năm tên phân giải về loopback và kết nối TCP 443.
- Kiểm tra CA công khai, SAN, chuỗi gateway, thời hạn và quyền khóa ký. Khóa CA có quyền đọc cho `BUILTIN\Users` và quyền sửa cho `Authenticated Users` do thừa hưởng ACL. Dừng bước nhập CA. CA vắng mặt ở cả hai Windows Root store. Chrome headless dùng resolver và TLS mặc định, báo `ERR_CERT_AUTHORITY_INVALID` ở năm origin, Discovery và JWKS.
- Compose, `nginx -t`, OIDC Discovery/JWKS và issuer đều đạt regression. Node kết nối bằng DNS Windows và CA lab. Java 17 kết nối bằng DNS Windows và PKCS12 tạm, trả HTTP 200 qua TLS 1.3. Ba container tiếp tục healthy. `TC01`–`TC29` giữ `NOT RUN`.
- Cập nhật README, triển khai và nhật ký với bằng chứng 02B-FIX và cách hoàn tác. `setup-local.ps1` tiếp tục là bước khởi tạo vật liệu TLS của dự án. Phần trust còn mở cho đến khi xử lý khóa CA và xác nhận lại chứng chỉ cụ thể. Temurin 21 và Maven chưa xác minh trên PATH. [Triển khai và hoàn tác](docs/DEPLOYMENT.md#hoàn-tác-dns-và-trust)

## 05/12/2026 · Nhiệm vụ 02B-FIX2 · CA Security Hardening & Certificate Rotation

- Tái hiện setup cũ chấp nhận khóa có ACL kế thừa chứa nhóm người dùng rộng. Windows từ chối quyền `WRITE_DAC` của tài khoản vận hành trên thư mục và hai khóa cũ. Chưa có bằng chứng khóa đã bị lấy, song bộ CA cũ không đủ điều kiện để thiết lập trust.
- Setup từ chối bộ TLS có ACL hoặc owner không an toàn. Chế độ `-PrepareRotation` tạo bộ mới trong thư mục bảo vệ, chỉ cấp quyền cho tài khoản vận hành và `SYSTEM`. Chạy lại giữ nguyên SHA-256 của bộ đang chạy và bộ ứng viên. Chuỗi, cặp cert/key, năm SAN, Nginx syntax với bind mount ứng viên và quyền đọc CA công khai của Keycloak đều được kiểm tra.
- Tạo PKCS12 từ CA công khai mới, lưu passphrase dưới DPAPI của người vận hành. Đã đối chiếu bản sao rollback được bảo vệ với bộ TLS cũ và lưu ACL trước thao tác. Chuyển bộ TLS đang phục vụ chờ xác nhận UAC. Current User trust và browser với CA mới chưa chạy. [Quy trình xoay vòng](docs/DEPLOYMENT.md#chuẩn-bị-xoay-vòng-tls)
- Trên bộ đang phục vụ, Windows DNS đạt 5/5, Node và Docker nội bộ xác minh HTTPS, Java trả HTTP 200 qua TLS 1.3, ba container tiếp tục healthy. Postflight kiểm tra 13 tệp, hai worktree sạch, cấu hình tác giả và `main` giữ nguyên, `TC01`–`TC29` vẫn `NOT RUN`.
- Tại lần tiếp nối, ACL của chín đối tượng TLS cũ khớp bản lưu và hai thư mục chứa bộ ứng viên và rollback vẫn chặn kế thừa. Đã trình phạm vi `WRITE_DAC` cần Administrator và chuẩn bị lệnh nâng quyền, chuyển TLS và rollback. Kiểm tra cú pháp các lệnh chuẩn bị đạt. Thay đổi hệ thống vẫn chờ xác nhận UAC cụ thể.
- Sau khi người dùng phê duyệt, một tiến trình UAC sửa DACL của đúng chín đối tượng. Kiểm tra owner của từng đối tượng giữ nguyên. Xác minh tài khoản vận hành mở được hai khóa cũ sau hardening và hai khóa mới tại vị trí cuối. Hai khóa mới chỉ cấp quyền cho tài khoản vận hành và `SYSTEM`. Rollback và bộ cũ nằm trong vùng bảo vệ.
- Lần chuyển đầu tiên đã rollback và xác minh lại bộ cũ vì kiểm tra mount chỉ nhận dấu `/` trong khi Docker trả đường dẫn Windows. Sửa phép kiểm tra và triển khai lại cùng bộ ứng viên. Nginx phục vụ đúng chứng chỉ mới trên năm origin. Keycloak nạp lại CA công khai mới. PostgreSQL giữ container và thời điểm khởi động. Node, Discovery, JWKS, issuer, Java HTTP 200 qua TLS 1.3 và Docker internal HTTPS HTTP 200 đều đạt. Ba container healthy.
- CA mới tại `secrets/tls/lab-ca.crt` giữ SHA-256 `B3EB2BE7745E2CD71092E0FC9A3BD242ED84195B182E1C90ED11042747E1BC2B` và thumbprint `CDA04D9EF68CFB74FD7E7BB748D25710CF56BBD2`. Dừng tại `WAITING FOR CA APPROVAL`. Cả hai Windows Root store vẫn vắng CA lab và `TC01`–`TC29` giữ `NOT RUN`.
- Sau khi người dùng xác nhận fingerprint, kiểm tra lại tệp CA công khai, ACL của hai khóa và chứng chỉ đang phục vụ trên cả năm tên. Nhập đúng một CA đã xác nhận vào `Cert:\CurrentUser\Root`. Đối chiếu trước và sau xác nhận các mục khác và `LocalMachine\Root` giữ nguyên. CA cũ vắng mặt ở cả hai kho. Windows hosts giữ nguyên.
- Chrome 158.0.8127.108 với phân giải và xác minh TLS mặc định báo `secure` qua TLS 1.3 trên cả năm origin. Root IdP trả 404, ba RP trả 502 và Visualizer trả 503. Discovery và JWKS trả 200, issuer khớp và JWKS có khóa. Java qua PKCS12 riêng, Docker internal HTTPS, Node, Compose, Nginx và container health đạt.
- Nghiệm thu `02B-FIX2` PASS trong phạm vi hạ tầng. Đã cập nhật README và tài liệu triển khai, gồm thumbprint chính xác để gỡ CA đã thêm và vị trí bản sao lưu hosts. Hai worktree TV2/TV3 sạch và 29 test case chính thức giữ `NOT RUN`. [Kết quả và hoàn tác](docs/DEPLOYMENT.md#kết-quả-02b-fix2)

## 05/12/2026 · Nhiệm vụ 02C và 02C-FIX

- 02C kết luận `FIX REQUIRED BEFORE COMMIT` với F01 là blocker. Các finding còn lại gồm F02 ghi `.env` trực tiếp, F03 bộ TLS dùng lại thiếu kiểm cặp khóa, F04 listener audit thiếu default reject, F05 thiếu điều kiện callback BFF và F06 thiếu bước kiểm mount và mốc kết thúc rollback.
- F01/F02 bổ sung ACL ngay lúc tạo tệp tạm, kiểm owner, ACL và tám credential literal trước khi công bố nguyên tử. Fixture giả lập xác nhận tạo mới, chạy lại giữ byte, từ chối thiếu biến, lỗi cú pháp, nội suy và ACL rộng, giữ tệp đích khi có xung đột, dọn staging sau lỗi. `.env` thật đủ biến và giữ nguyên byte. Tài khoản vận hành thiếu `WRITE_DAC` và `WRITE_OWNER` trên tệp thật. Khắc phục ACL của tệp này chờ phê duyệt UAC riêng.
- F03 dùng chung phép kiểm loại tệp, ACL, hai cặp cert/key riêng biệt, chuỗi, thời hạn và năm tên. Bộ hiện hành đạt kiểm tra chỉ đọc. Fixture cách ly từ chối tệp thiếu, khóa sai và khóa dùng chung. CA đang dùng giữ fingerprint cũ.
- F04 thêm default reject và kiểm Host cho audit nội bộ. `nginx -t` đạt trước reload gateway. Route hợp lệ yêu cầu xác thực (401), Host sai trả 421 và SNI khác bị từ chối khi bắt tay. Audit qua host trả 404 và gateway chỉ publish loopback 443.
- F05 ghi rõ alias `edge` và port 8080 cho BFF ở worktree TV2. F06 ghi đối chiếu nguồn, đích, read-only, chuẩn hóa đường dẫn Windows và điều kiện kết thúc rollback. Các bản sao rollback hiện có được giữ lại. [Hợp đồng](docs/API_CONTRACT.md#kết-nối-bff-với-gateway) · [Runbook](docs/DEPLOYMENT.md#kiểm-tra-bind-mount-sau-rotation-và-rollback)
- Review lại Standards và Spec. Đã xử lý nội suy credential và tách khóa CA/gateway phát hiện trong lượt review. Trường hợp ngắt tiến trình cưỡng bức giữa các lần chuyển tệp TLS vẫn có thể để lại bộ thiếu. Setup sẽ từ chối bộ đó khi chạy lại. DNS 5/5, Chrome 7/7, Node, Java, Docker Discovery/JWKS và ba container healthy. `TC01`–`TC29` giữ `NOT RUN`. F01 dừng tại checkpoint phê duyệt UAC cho tệp thật.
- Sau khi người dùng xác nhận đường dẫn `.env` trong repo, một tiến trình PowerShell qua UAC đổi owner và DACL của đúng tệp này. Lưu metadata ACL cũ tại `secrets/tls/02c-fix-env-acl-before.sddl` trong vùng bảo vệ ngoài Git. Owner khớp SID tài khoản vận hành, chặn kế thừa, chỉ còn tài khoản này và `SYSTEM` có ACE cho phép. Đối chiếu SHA-256 trước và sau xác nhận toàn bộ byte giữ nguyên. Quyền rộng trước đây là rủi ro lịch sử. Kết quả kiểm tra hiện tại không xác định được credential đã từng bị sao chép hay chưa.
- Bằng PowerShell thường, tài khoản vận hành mở được `.env`, kiểm đủ tám credential và chạy lại setup thành công. `.env` và bốn tệp TLS giữ nguyên SHA-256. `docker compose --env-file .env config --quiet` đạt. Cả ba container giữ nguyên thời điểm khởi động và tiếp tục healthy.
- F01–F06 đã đóng. Tập 15 tệp qua kiểm tra Git và rà credential. TV2/TV3 sạch, Git author và HEAD/`main` giữ nguyên, `TC01`–`TC29` vẫn `NOT RUN`. Kết quả `READY FOR COMMIT APPROVAL`.

## 05/12/2026 · Nhiệm vụ 02D · TV1 Commit & Push

- Preflight xác nhận TV1 ở `feat/tv1-identity-infrastructure`, HEAD `ba0244c`, với 5 tệp modified, 10 untracked và 0 staged. TV2 và TV3 sạch. `main` và bốn ref GitHub được kiểm tra đều ở `ba0244c`. Cấu hình Git author khớp checkpoint 02C-FIX và `git diff --check` đạt.
- Phạm vi bàn giao gồm 15 tệp đã duyệt. Commit và push chỉ áp dụng cho nhánh TV1 sau khi audit Git index đạt. Báo cáo 02D ghi SHA và kết quả xác minh remote sau thao tác.

## 11/12/2026 · Nhiệm vụ 02E · Đồng bộ nhánh sau PR #1

- Xác minh baseline tại `D:\ATTT\HUST-SSO-TV2` trên nhánh `feat/tv2-applications` ở commit `188b8e0f5d9acd5ba099712d6462987cef7b8459` (*Merge pull request #1 from tuyennt-hust/feat/tv1-identity-infrastructure*), working tree sạch trước khi triển khai Phase 2 (TV2).

## 11/12/2026 · Nhiệm vụ 03A · Shared Design System & Frontend Foundation (TV2)

- **Phạm vi thực hiện:** Chỉ sửa trong `shared/frontend-components/`, `applications/{student-portal,elearning,digital-library}/frontend/` và `TASK_LOG.md` của worktree `D:\ATTT\HUST-SSO-TV2`. Không chạm `visualizer/`, `infrastructure/`, `identity-provider/` hay file cấu hình root; không tạo BFF, không gọi OIDC/Keycloak, không lưu token và không có form nhập mật khẩu.
- **Nghiên cứu & công cụ thiết kế:** Chạy `ui-ux-pro-max` sinh `shared/frontend-components/design-system/hust-sso-lab/{MASTER.md,tokens.json,tokens.css}` và ghi nhận tinh chỉnh Waseda × Keio × HUST (nền giấy ấm `#FAF9F6`, crimson `#8F1D2C`, navy `#1E3A5F`, font `Be Vietnam Pro` / `Newsreader` / `JetBrains Mono` đóng gói qua `@fontsource/*`, icon `lucide-react`) trong `RESEARCH_NOTES.md`.
- **Sản phẩm kỹ thuật:**
  - Gói `@hust-sso/ui` tại `shared/frontend-components/` gồm token TS/CSS, 4 `AppIdentity` (`student-portal`, `elearning`, `digital-library`, `sso-visualizer`), `ThemeProvider`, đầy đủ Layout/Inputs/Data/Feedback/Auth UI Primitives (props & callbacks only), fixture giả lập có nhãn rõ (`academicFixtures.ts`), và tài liệu hướng dẫn [SHARED_DESIGN_SYSTEM.md](shared/frontend-components/docs/SHARED_DESIGN_SYSTEM.md).
  - Dev Showcase Playground (`showcase/index.html`, `src/showcase/ShowcaseApp.tsx`) tách khỏi barrel export sản phẩm `src/index.ts`.
  - Ba khung frontend độc lập cho `student-portal`, `elearning`, `digital-library` tiêu thụ `@hust-sso/ui` và build riêng biệt bằng Vite `8.4.1` + React `19.3.0`.
- **Kiểm chứng & Impeccable audit:**
  - `tsc --noEmit` (0 lỗi), `eslint .` (0 lỗi, gồm `jsx-a11y`), `vitest run` (`4/4` files, `17/17` tests pass, gồm kiểm tra `axe-core` trên `ShowcaseApp` và xác minh tách `ShowcaseApp` khỏi `dist/index.js`).
  - Build thư viện `@hust-sso/ui`, `build:showcase` và build độc lập cả 3 RP frontend đều đạt (`exit 0`).
  - Quét `impeccable detect` trên mã nguồn (`0` phát hiện) và trên Showcase render thật qua Puppeteer ở 4 viewport (`390x844`, `768x1024`, `1024x768`, `1440x900`). Lượt 1 phát hiện và đã sửa: `nested-cards`, `tiny-text` (`11px` → `12px`), `text-overflow` ở `1024px`, hamburger button ở desktop, wrap header ở `390px`, `unbalanced-heading` và `body-text-viewport-edge` ở `768px`. Lượt cuối đạt `0` lỗi / `0` cảnh báo trên cả 4 viewport (còn `1` advisory `em-dash-overuse` do chuỗi nhãn `"HUST SSO Lab — Academic Simulation System"`).
  - Lưu ý kỹ năng: `mattpocock-skills` (`tdd`, `code-review`) chưa được cài đặt trong registry `.agents/skills` trên máy; đã áp dụng quy trình TDD và tự rà soát mã nguồn thay thế và ghi rõ trong báo cáo.
- **Trạng thái kiểm thử chính thức & Git:** `TC01`–`TC29` giữ nguyên `NOT RUN`. Không stage, commit, push, merge hay clean; chờ duyệt thiết kế và bước tích hợp BFF ở Task `03B`.

## 12/12/2026 · Nhiệm vụ 03B · Tích hợp 3 RP Frontend với Spring Boot BFF & Luồng Auth/CSRF (TV2)

- **Phạm vi thực hiện & rà soát tiền điều kiện:**
  - Kiểm tra worktree `D:\ATTT\HUST-SSO-TV2` trên nhánh `feat/tv2-applications` (sau commit `e960b56`): trước khi làm `03B`, `shared/backend-core/` và `applications/*/backend/` chưa có mã nguồn Spring Boot. Sau khi xác nhận với người dùng, đã dựng trọn bộ `shared/backend-core` + 3 BFF Spring Boot `4.1.3` (Java 21 bytecode, giữ nguyên route theo `docs/API_CONTRACT.md`) và tích hợp với cả 3 frontend.
  - Chỉ sửa/tạo trong `shared/frontend-components/`, `shared/backend-core/`, `applications/{student-portal,elearning,digital-library}/{frontend,backend}/` và `TASK_LOG.md`. Không sửa `visualizer/`, `infrastructure/`, `identity-provider/`, file cấu hình root, `.env` hay khóa TLS từ `HUST-SSO-LAB`.
- **Shared BFF Session & CSRF Client (`@hust-sso/ui`):**
  - Bổ sung [bffClient.ts](shared/frontend-components/src/bff/bffClient.ts), [useBffSession.ts](shared/frontend-components/src/bff/useBffSession.ts) và [types.ts](shared/frontend-components/src/bff/types.ts), export qua [index.ts](shared/frontend-components/src/index.ts) (giữ `ShowcaseApp` ngoài barrel production).
  - `useBffSession` gọi `GET /api/session` với `credentials: 'include'`, tự re-validate có debounce trên `window.focus` và `visibilitychange` để phát hiện SLO/hết hạn chéo RP; ánh xạ đầy đủ `loading`, `authenticated` (`active`), `unauthenticated` (`inactive`), `expired` (`401`), `idp_unavailable` (`502`/`503`/`504`) và `forbidden` (`403`).
  - `bffFetch` / `bffPost` chỉ lưu CSRF proof trong bộ nhớ JS (hoặc đọc fallback cookie `XSRF-TOKEN`), không dùng `localStorage`/`sessionStorage`, gắn header CSRF cho các method thay đổi trạng thái và tự động retry đúng 1 lần khi nhận `403` bằng cách làm mới `GET /api/session`.
- **Nối 3 RP Frontend với BFF & API nghiệp vụ:**
  - `applications/student-portal/frontend`, `applications/elearning/frontend`, `applications/digital-library/frontend` dùng `LoginAction` (`window.location.assign('/login')`), `LocalLogoutAction` (`bffPost('/logout/local')`), `SsoLogoutAction` (qua `ConfirmationDialog` → `bffPost('/logout/sso')` → `window.location.assign(redirectUrl)`), và gắn `SessionExpiredState` / `IdpUnavailableState` / `ForbiddenState`.
  - Tải dữ liệu sống từ BFF theo đúng hợp đồng `API_CONTRACT.md`: Student (`/api/profile`, `/api/grades`, `/api/schedule`, `/api/account`), E-Learning (`/api/courses`, `/api/materials`, `/api/assignments`, `/api/teacher`), Digital Library (`/api/books?q=…`, `/api/resources/{resourceId}`).
- **Spring Boot 4.1.3 BFF & Đóng gói tĩnh (`shared/backend-core` + 3 RP `backend/`):**
  - `shared/backend-core` (`com.hust.sso:backend-core`) cung cấp `LabSecurityConfiguration` (OAuth2 Authorization Code + PKCE `S256`, tách JSON `401`/`403` cho `/api/**`, bật CSRF `X-CSRF-TOKEN` trên `/logout/local` và `/logout/sso`, miễn trừ `/logout/connect/back-channel/**`, CORS giới hạn cho `https://visualizer.hust-sso.test` trên `/api/session/status`), `LabSessionStore` (idle 10 phút, max 30 phút, index theo `sid` + chống replay `jti`), `LabSessionController` và `LabSpaFallbackController`.
  - Mỗi RP `backend/pom.xml` dùng `maven-resources-plugin` (`generate-resources`) sao chép `../frontend/dist` vào `target/classes/static` khi đóng gói JAR. Quy trình build chuẩn ghi tại [build-all.ps1](shared/backend-core/build-all.ps1).
- **Kết quả kiểm tra (không chạy `TC01`–`TC29`):**
  - `@hust-sso/ui`: `tsc --noEmit` PASS, `eslint .` PASS, `vitest run` **5/5 files, 21/21 tests PASS** (gồm `bffClient.test.tsx`), `npm run build` PASS.
  - 3 RP frontend (`student-portal`, `elearning`, `digital-library`): `tsc --noEmit && vite build` **PASS**; quét `dist/assets/*.js` xác nhận không rò `ShowcaseApp`, không có `localStorage`/`sessionStorage`, không có `input[type="password"]` và không gọi trực tiếp Keycloak từ frontend.
  - Maven (với `JAVA_HOME` JDK `25.0.2`, `--release 21`, Spring Boot `4.1.3`): `shared/backend-core` `clean install` PASS (`LabSessionStoreTest`: 1/1); `student-portal-bff` PASS (`StudentPortalSecurityTests`: 3/3); `elearning-bff` PASS (`ElearningSecurityTests`: 2/2); `digital-library-bff` PASS (`DigitalLibrarySecurityTests`: 2/2). Đã xác minh thực tế `POST /logout/local` và `POST /logout/sso` trả `403` khi thiếu CSRF token và `200` khi có CSRF token hợp lệ, RBAC trả `401`/`403`/`200`, và route SPA fallback forward `/index.html`.
  - **Trạng thái kiểm thử chính thức & Git:** `TC01`–`TC29` giữ nguyên **`NOT RUN`**. Thay đổi đang ở working tree (chưa stage/commit/push/merge) chờ review.
