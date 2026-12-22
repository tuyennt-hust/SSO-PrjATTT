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

## 12/12/2026 · Nhiệm vụ 03C · Đóng gói Docker, Mạng Edge & Tích hợp Keycloak Back-Channel Logout (TV2)

- **Phạm vi thực hiện & rà soát hợp đồng hạ tầng:**
  - Khảo sát [docker-compose.yml](docker-compose.yml), [hosts.conf](infrastructure/nginx/hosts.conf), [DEPLOYMENT.md](docs/DEPLOYMENT.md) và [API_CONTRACT.md](docs/API_CONTRACT.md): mạng Docker là `hust-sso-lab_edge` (external), gateway giữ alias `idp.hust-sso.test` tại `${LAB_GATEWAY_IP:-172.31.253.10}` và định tuyến tới `student-bff:8080`, `elearning-bff:8080`, `library-bff:8080`.
  - Chỉ sửa/tạo trong `shared/backend-core/`, `applications/{student-portal,elearning,digital-library}/` và `TASK_LOG.md`. Không sửa `visualizer/`, `identity-provider/`, cấu hình root, `.env` hay file TLS của TV1.
- **Xác minh JWT Back-Channel Logout 1.0 (`shared/backend-core`):**
  - Bổ sung [LabBackChannelLogoutService.java](shared/backend-core/src/main/java/com/hust/sso/core/security/LabBackChannelLogoutService.java) và cập nhật [LabSecurityConfiguration.java](shared/backend-core/src/main/java/com/hust/sso/core/security/LabSecurityConfiguration.java), [LabSessionController.java](shared/backend-core/src/main/java/com/hust/sso/core/web/LabSessionController.java), [LabSessionStore.java](shared/backend-core/src/main/java/com/hust/sso/core/session/LabSessionStore.java).
  - Cấu hình `NimbusJwtDecoder` trỏ tới Keycloak JWKS (`lab.bff.jwk-set-uri`), mở `DefaultJOSEObjectTypeVerifier` cho `logout+jwt` (đồng thời ép `typ=logout+jwt` khi có mặt), kiểm tra `iss`, `aud` chứa `clientId`, `iat`/`exp`, claim `events` chứa `http://schemas.openid.net/event/backchannel-logout`, từ chối token chứa `nonce`, chống replay `jti` và gọi `invalidateByOidcSid` (hoặc `invalidateBySubject` khi tắt cờ bắt buộc `sid`).
  - Trả `200 OK` (`Cache-Control: no-store`, idempotent) khi hợp lệ và `400 Bad Request` khi token lỗi hoặc bị replay.
- **Truststore PKCS12 & SSL Runtime:**
  - Hỗ trợ nạp `rp-truststore.p12` qua `JAVA_TOOL_OPTIONS` (`-Djavax.net.ssl.trustStore=/run/secrets/rp-truststore.p12 ...`) hoặc Spring Boot SSL bundle (`spring.ssl.bundle.jks.lab-idp.truststore` dưới profile `ssl-bundle` trong `application.yml` của cả 3 RP) cho `RestClientAuthorizationCodeTokenResponseClient`, `OidcUserService` và `NimbusJwtDecoder`.
- **Multi-stage Dockerfiles & Compose Edge Wiring:**
  - Tạo [student-portal/Dockerfile](applications/student-portal/Dockerfile), [elearning/Dockerfile](applications/elearning/Dockerfile), [digital-library/Dockerfile](applications/digital-library/Dockerfile): Stage 1 (`node:22-alpine`) build `@hust-sso/ui` và RP frontend; Stage 2 (`maven:3.9-eclipse-temurin-21`) cài `backend-core` và đóng gói Spring Boot JAR kèm `frontend/dist`; Stage 3 (`eclipse-temurin:21-jre-alpine`) chạy non-root `appuser`, expose `8080`, healthcheck `/actuator/health`.
  - Tạo [applications/docker-compose.apps.yml](applications/docker-compose.apps.yml) gắn 3 service vào mạng external `hust-sso-lab_edge` với alias `student-bff`, `elearning-bff`, `library-bff`, ánh xạ `extra_hosts` `idp.hust-sso.test` tới `${LAB_GATEWAY_IP:-172.31.253.10}`, mount read-only `rp-truststore.p12` và nhận `LAB_*_CLIENT_SECRET` / `LAB_TRUSTSTORE_PASSWORD` từ biến môi trường.
- **Kết quả kiểm chứng:**
  - Maven (`JAVA_HOME` JDK `25.0.2`, `--release 21`): `shared/backend-core` (`3/3` PASS gồm `BackChannelLogoutValidatorTest` dùng cặp khóa RSA tạm ký `logout+jwt`, kiểm tra invalidation, replay `jti`, sai `aud`, thiếu `events`, chứa `nonce`, sai `typ`, sai chữ ký); `student-portal-bff` (`4/4` PASS gồm endpoint `/logout/connect/back-channel/student-portal`); `elearning-bff` (`2/2` PASS); `digital-library-bff` (`2/2` PASS).
  - Docker (`desktop-linux`): `docker compose -f applications/docker-compose.apps.yml config --quiet` **PASS (`COMPOSE_CONFIG_OK`)**; `docker build` cho cả 3 image `hust-sso-lab/{student-portal,elearning,digital-library}-bff:0.1.0` **PASS** (exit 0).
  - **Trạng thái kiểm thử chính thức & Git:** `TC01`–`TC29` giữ nguyên **`NOT RUN`**. Chưa stage, commit, push hay merge; chờ review.

## 15/12/2026 · Rà soát hiện trạng dự án

- Đọc tài liệu dự án và đối chiếu ba worktree với các Git ref cục bộ. TV1 và TV3 ở `188b8e0`. `origin/main` lưu cục bộ ở `9ef8f89`, đã có PR #2 gồm 03A/03B. Worktree TV2 có thêm thay đổi 03C về Docker và Back-Channel Logout đang chờ review.
- Xác nhận Visualizer, bộ test cấp lab và thực nghiệm vẫn là placeholder. Student BFF có route trạng thái phiên dùng chung, endpoint audit trả danh sách trống và probe trả 501. Các lượt build và test theo module được ghi trong nhật ký TV2. Kết quả chính thức `TC01`–`TC29` vẫn `NOT RUN`.
- Thử kết nối HTTPS tới năm origin trong phiên rà soát, cả năm chưa kết nối được cổng 443. Không xác nhận được trạng thái container vì quyền đọc cấu hình Docker và `.env` bị giới hạn. Việc còn mở là kiểm chứng tích hợp IdP với ba RP, hoàn thiện audit/probe và Visualizer, sau đó thu kết quả test và thực nghiệm phục vụ bàn giao. Rà soát chỉ cập nhật nhật ký này.

## 15/12/2026 · 03C-AUDIT · Runtime Recovery & Integration Review

- Fetch ref thành công. TV1 và TV3 ở `188b8e0`, TV2 và `origin/main` ở `9ef8f89`. Giữ diff 03C của TV2 và mục rà soát trước của TV1. Review hai trục Standards và Spec bằng skill `code-review`, chẩn đoán từ DNS/TCP đến Docker và HTTPS bằng `diagnosing-bugs`. Đọc `tdd` để đối chiếu phạm vi test hiện có, chưa thực hiện vòng red–green.
- Sandbox bị từ chối truy cập Docker Engine. Qua cơ chế phê duyệt, xác nhận ba container cũ ở trạng thái `Exited (255)`, rồi khởi động lại chính ba container đó. Cả ba healthy. Kiểm HTTPS bằng CA hiện có đạt cho năm hostname qua ánh xạ loopback của script. Discovery và JWKS HTTP 200, issuer đúng. Mạng edge và ba image BFF có sẵn, chưa có container ứng dụng.
- Kết luận `FIX REQUIRED`. RestClient mới bỏ converter OAuth2 khi đổi code. Back-Channel Logout chỉ xóa bản ghi phụ và chưa hủy quyền của servlet session. Compose có nguy cơ ghi mật khẩu truststore vào log khởi động. Dừng trước bước chạy BFF và browser smoke. TC01–TC29 giữ `NOT RUN`. Không sửa mã nguồn. Việc tiếp theo là sửa các blocker, kiểm lại phiên thực qua API sau logout và xác minh luồng browser trên ba RP.

## 17/12/2026 · Nhiệm vụ 03C-FIX · BFF Security Remediation

- Phạm vi TV2 tại `9ef8f89`. Khôi phục converter và error handler OAuth2 trên Spring Boot 4.1.3 / Spring Security 7.1.3. Dùng CA lab cho token, UserInfo và JWKS. Xác minh issuer, audience, subject và `azp` theo loại token.
- API nghiệp vụ yêu cầu phiên RP hiệu lực. Back-Channel Logout vô hiệu hóa servlet session chứa authorized client. Refresh phía server kiểm lại quyền và xác minh ID Token mới nếu IdP trả về. Status polling đọc trạng thái mà không refresh hoặc gia hạn idle. Thực thi Origin, CSRF, 303, logout state gắn với cookie hai phút và return path hữu hạn.
- Compose mount chứng chỉ CA **công khai** ở chế độ chỉ đọc. Entry point tạo PKCS12 chỉ chứa CA, dùng mật khẩu kiểm tra tính toàn vẹn công khai và bỏ `JAVA_TOOL_OPTIONS` chứa mật khẩu truststore thực. `.dockerignore` ở root dùng allowlist cho build context chung của ba RP. Đề xuất TV2 duy trì danh sách đầu vào build và TV1 review phạm vi root khi tích hợp.
- Standards và Spec rà độc lập. Đã sửa các phát hiện về cập nhật quyền sau refresh, ID Token mới, `azp`, browser-bound logout state, thứ tự ghi replay, thao tác đọc trạng thái và CRLF của entry point. Ba cấu hình provider vẫn dùng endpoint cố định theo hợp đồng bàn giao. Discovery vẫn là phép kiểm tra riêng của hạ tầng.
- Regression đạt exit 0 cho core 4/4, Student 4/4, E-Learning 2/2, Library 2/2, shared UI 22/22 khi chạy một worker, và production build shared UI cùng cả ba frontend. Lượt trước báo timeout ở một test Showcase. Lượt Maven trước phát hiện fixture truyền response null và đã sửa fixture. `TC01`–`TC29` vẫn `NOT RUN`.
- Docker Desktop ban đầu tắt. Sau khi mở lại, khởi động đúng ba container TV1 cũ và xác nhận healthy, Discovery/JWKS đạt. Compose config, build ba image và up ba BFF đều exit 0. Ba BFF healthy trên mạng edge, gateway trả 200 ở ba trang chủ và login trả 302. Bộ đếm log đã lọc ghi nhận 3 ứng dụng khởi động, 0 dòng echo tùy chọn hoặc mật khẩu truststore, 0 lỗi nạp CA.
- Chrome dùng trust mặc định và tới Keycloak qua HTTPS. Sau khi xác thực fixture Student, Keycloak trả required action `VERIFY_PROFILE` với trường email. Dừng tại màn hình này để giữ dữ liệu định danh hiện có. Chưa tới callback đổi code. E-Learning/Library SSO, cookie sau login, local logout, SLO, RBAC/MFA và refresh trên trình duyệt còn chờ profile Student được hoàn tất với email giả lập được chấp thuận. Hồ sơ test chính thức vẫn `NOT RUN`.

## 17/12/2026 · 03C-RUNTIME · TV1

- Realm `hust-sso-lab` yêu cầu email, tên và họ trong ngữ cảnh người dùng. Ba fixture đã có đủ tên và họ, thiếu email. `VERIFY_PROFILE` đang bật và được kích hoạt khi đăng nhập với hồ sơ thiếu thuộc tính bắt buộc. `verifyEmail` là cấu hình riêng và đang tắt.
- Cập nhật duy nhất email của `lab-student`, `lab-teacher` và `lab-app-admin` qua Admin CLI trong realm hiện hữu. Mỗi địa chỉ dùng username tương ứng và miền `example.test`. Đọc lại xác nhận `emailVerified=false`, thông tin hồ sơ khác khớp trước thao tác và Teacher/Admin vẫn có `CONFIGURE_TOTP`. Thêm ba email vào realm JSON để tái lập cho lần import mới. Kiểm tra JSON đạt 3/3 fixture.
- Cả sáu container healthy sau cập nhật. Kiểm HTTPS qua CA lab, Discovery, issuer, JWKS và công bố S256 đạt. Chrome dùng DNS và trust mặc định, Student đi qua callback OIDC và truy cập API điểm. Nhật ký TV2 ghi kết quả các luồng ứng dụng. TC01–TC29 vẫn `NOT RUN`.

## 17/12/2026 · 03C-RUNTIME · TV2

- Sau khi TV1 bổ sung email fixture, Chrome dùng DNS và xác minh TLS mặc định. Student hoàn tất callback và gọi API điểm `200`. E-Learning và Digital Library tạo phiên qua SSO trong cùng Chrome. Ba cookie RP độc lập, host-only, `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`.
- Local logout tại Library chỉ làm API Library trả `401`, còn Student và E-Learning trả `200`. Library đăng nhập lại qua phiên IdP. Single Logout sau đó làm cả ba API nghiệp vụ trả `401`, gồm hai RP nhận callback. Student nhận `403` ở API giảng viên. Admin tới bước TOTP trong một phiên Chrome riêng.
- Thêm `LabEffectiveSessionLifecycleTest` cho idle/absolute expiration và thứ tự refresh–Back-Channel Logout trên hai luồng. Lượt kiểm core đạt 6/6, Student 4/4, E-Learning 2/2, Library 2/2 và shared UI 22/22, đều exit 0. Phần thay đổi TV2 của nhiệm vụ này chỉ gồm test và nhật ký. Dùng lại image BFF đã build ở 03C-FIX. TC01–TC29 vẫn `NOT RUN`.
- Sau 185 giây kể từ lượt đăng nhập mới, API môn học E-Learning trả `200` qua phiên RP hiện hữu, vượt TTL Access Token 180 giây. Teacher cũng tới bước TOTP. Hai lượt MFA dừng ở bước yêu cầu TOTP, giữ nguyên enrollment và credential. Chrome smoke Student/Teacher và Chrome smoke Admin đều exit 0.
- Review Standards phát hiện hai ca hết hạn dùng chung authentication sau khi request đầu xóa context. Đã tách idle và absolute thành hai test độc lập. Suite core cuối đạt 7/7, exit 0. Review Spec xác nhận thay đổi hồ sơ chỉ bổ sung email và test đồng thời dùng refresh/JWT giả lập để kiểm thứ tự invalidation.

## 17/12/2026 · 03C-UI · TV2

- Chrome qua Nginx HTTPS tái hiện cả ba RP có `#root` rỗng và lỗi đọc `useState` từ dispatcher null, gồm Student có query UTM. HTML, CSS và JS được trả 200 đúng MIME. Keycloak login render bình thường. Kiểm tra graph production trước sửa tìm thấy hai React package roots ở cả ba bundle, từ RP và thư viện UI liên kết. Thêm Vite `resolve.dedupe` cho React/React DOM. `node applications/verify-react-build.cjs` báo đỏ trước sửa và xanh sau sửa.
- Impeccable phiên bản 4.13.1 / engine 0.1.35 phát hiện bảng đóng khung trong card. Bỏ lớp viền và nền riêng của bảng khi đã nằm trong card, giữ vùng cuộn ngang. UI/UX Pro Max cung cấp tiêu chí bàn phím, focus và bảng responsive. Giữ app shell, typography và palette của thiết kế chung.
- Rà screenshot phiên Student phát hiện subject OIDC nội bộ được dùng làm username hiển thị. Chiếu `preferred_username` và `name` hoặc nhãn tài khoản chung ở hai API giao diện. Subject nội bộ tiếp tục dùng cho xác thực và tương quan phiên. Test `LabPublicIdentityTest` xác nhận cả hai nhánh.
- Đối chiếu mã và tên với [SoICT](https://soict.hust.edu.vn/dao-tao-ttm), [đề cương IT4015](https://users.soict.hust.edu.vn/tungbt/it4015/), [chương trình Việt Nhật](https://soict.hust.edu.vn/wp-content/uploads/Bachelor-Hedspi-program.pdf) và [Thư viện HUST](https://library.hust.edu.vn/vi/node/779). Chỉnh tên IT3110, IT4240 và IT4260. Hồ sơ cá nhân, điểm, lịch và tiến độ là dữ liệu mô phỏng. Tên học phần công khai không xác nhận nội dung, tài liệu hoặc quan hệ giữa học phần và tài nguyên giả lập. Giao diện tham khảo cấu trúc học thuật của [Waseda](https://www.waseda.jp/top/en/) và [Keio](https://www.keio.ac.jp/en/).
- Đồng bộ JP3110 thành Tiếng Nhật chuyên ngành 1 theo [lịch thi công khai HUST](https://ctt.hust.edu.vn/Upload/Nguy%E1%BB%85n%20Qu%E1%BB%91c%20%C4%90%E1%BA%A1t/files/DTDH_Lichthi/2025-2026/LTCK-VN-ICT%20ky%2020251-26012026.pdf#page=4). Build và triển khai lại riêng Student, chụp lại ảnh đã đăng nhập và anonymous ở sáu chiều rộng.
- Chrome có DOM, controls, focus bằng Tab và không tràn ngang toàn trang ở 360, 390, 768, 1024, 1440 và 1920 px cho ba RP và trang login Keycloak. Student có query UTM cũng render. Axe ở 1440 px không báo vi phạm trong các trang chính đã đo. Impeccable quét URL ở 390 px sau sửa trả exit 0 cho ba RP. Lượt gắn Impeccable qua CDP trả exit 1, dùng kết quả Chrome và axe cho phiên xác thực và Keycloak.
- Chrome xác nhận nút login, callback, SSO, thuộc tính cookie, local logout, SSO re-entry và SLO qua API bảo vệ. Library mở chi tiết có link công khai, đóng bằng Escape và có kết quả rỗng khi tìm chuỗi vô nghĩa. Chrome mô phỏng 503 riêng trong phiên thử nghiệm cho cả ba RP, kiểm trạng thái loading, thông báo lỗi, nút thử lại và quay về trạng thái anonymous. Ảnh và log đã lọc nằm trong `local-evidence/03c-ui/`. Keycloak dùng theme tiếng Anh hiện hữu. TC01–TC29 vẫn `NOT RUN`.
- Suite Maven core 8/8, Student 4/4, E-Learning 2/2, Library 2/2. Shared UI 22/22. Production build shared UI và ba frontend đạt. Hai trục Standards và Spec kiểm tra nguyên nhân React trùng và phạm vi sửa. Ba image BFF đã build, sáu container tiếp tục healthy.

## 18/12/2026 · 03C-UI2 · Modern Keio

- TV1 thêm theme native `hust-modern-keio` cho Keycloak 26.8.2. Kế thừa `keycloak.v2`. Shared layout bổ sung nhận diện lab, ba dịch vụ và thông báo tài khoản giả lập. Form, action, validation, session scripts và password visibility vẫn là của Keycloak. Tài nguyên gồm CSS, sáu tệp WOFF2 Be Vietnam Pro, bản dịch Việt/Anh và giấy phép. Realm mới có theme và locale mặc định tiếng Việt. Realm đã tồn tại được cập nhật bốn thuộc tính theme/locale qua Admin CLI; mẫu cấu hình bảo mật trước và sau khớp.
- UI/UX Pro Max định hướng focus rõ, trường lớn và bảng màu đã duyệt. Impeccable 4.13.1 / Engine 0.1.35 quét Chrome qua CDP, exit 0. Standards và Spec rà layout, sở hữu file, tài nguyên và bản dịch. Đã bổ sung license Apache 2.0, kiểm đường dẫn CSS và giữ thông báo lockout giống lỗi thông tin xác thực thông thường trong tiếng Việt. Dùng chẩn đoán computed style để phát hiện stylesheet cũ còn cache sau restart, đổi tên asset và xác minh URL mới.
- Regression Python đạt khi so với template gốc trích từ image đang chạy. Chrome mặc định TLS và DNS render ở 360, 390, 768, 1024, 1440 và 1920 px. Hai màn nhỏ xếp dọc và bốn màn còn lại đo 40/60. Sáu lượt kiểm font, nhãn, Tab focus và không tràn ngang đều đạt. Axe không báo vi phạm trong lượt quét login desktop. Đổi locale Anh/Việt và nút hiện/ẩn mật khẩu hoạt động.
- Chrome xác minh sai thông tin đăng nhập, OIDC Student và API bảo vệ, SSO qua cả ba RP, local logout, SSO re-entry, xác nhận SLO theo theme và API sau SLO trả 401. Teacher và Admin tới màn thiết lập TOTP ở sáu chiều rộng. Không có fixture OTP đã đăng ký để kiểm mã hợp lệ; không ghi QR hoặc seed. Luồng cập nhật hồ sơ và lỗi xác thực 400 dùng theme. Sáu container healthy, HTTPS, Discovery và JWKS đạt. Ảnh và log đã lọc nằm tại `local-evidence/03c-ui2/`. TC01–TC29 vẫn `NOT RUN`.

## 18/12/2026 · 03C-UI3 · TV1

- Tinh gọn Modern Keio thành “Hệ thống xác thực tập trung”, giữ tên và biểu tượng ba dịch vụ, bỏ mô tả lặp. Rút gọn thông báo tài khoản giả lập và đồng bộ tiếng Anh. Giảm khoảng cách để phù hợp với phần nội dung đã rút gọn. Layout, màu, font và form Keycloak giữ thiết kế đã duyệt.
- Đổi tên stylesheet để nạp tài nguyên mới, khởi động lại riêng Keycloak. Kiểm tra theme Python và HTTPS/Discovery/JWKS đạt. Chrome render login ở 390 và 1440 px, axe desktop không báo vi phạm trong nhóm kiểm tra đã chọn. Impeccable quét CDP exit 0. Ảnh login nằm trong `local-evidence/03c-ui3/`. TC01–TC29 vẫn `NOT RUN`.

## 18/12/2026 · 03C-UI3 · TV2

- Tinh gọn app shell và nhãn xác thực. Giấu RP ID, origin và mô tả kỹ thuật trên ba portal, giữ metadata và hợp đồng API. Student ưu tiên tổng quan học vụ, lịch và điểm với màu navy. E-Learning dùng danh sách học phần hai cột và điều hướng ngang trên desktop. Library đặt tìm kiếm và danh mục ở trung tâm, dùng loại quyền có sẵn để lọc các mục danh mục và giữ kiểm tra truy cập ở backend.
- UI/UX Pro Max dùng tiêu chí bàn phím và responsive. Review Standards/Spec phát hiện tiêu đề của mục riêng có thể còn sau khi mất phiên, và vòng Tab chưa tính select trong footer của drawer. Đã sửa hai điểm, mở rộng test drawer cho Shift+Tab, Tab, Escape và trả focus. Bảng rộng ở mobile cuộn trong vùng riêng có thể nhận focus.
- Chrome xác minh ba portal ở 360, 390, 768, 1024, 1440 và 1920 px, không tràn ngang toàn trang. Menu di động giữ focus và trả lại nút mở khi Escape. Axe desktop không báo vi phạm trong nhóm kiểm tra đã chạy. Impeccable quét CDP exit 0 trên cả bốn giao diện. Ảnh và log đã lọc nằm trong `local-evidence/03c-ui3/` của TV1 và TV2.
- Build shared UI, ba frontend và ba image BFF đạt; kiểm bundle một React runtime mỗi RP đạt. Suite UI 22/22, core 8/8, Student 4/4, E-Learning 2/2, Library 2/2. Chrome xác minh OIDC callback, SSO, RBAC Student trả 403 ở API giảng viên, bộ lọc Library, local logout, re-entry và SLO khiến ba API bảo vệ trả 401. Sáu container healthy. TC01–TC29 vẫn `NOT RUN`.

## 18/12/2026 · 03D-FIX · TV1

- F04 bỏ khoảng trắng cuối dòng trong template Modern Keio. Checker chuẩn hóa khoảng trắng cuối dòng ở bản upstream trước khi đối chiếu phần layout kế thừa. Kiểm tra Python với JAR theme Keycloak 26.8.2 đang chạy đạt. Git index trống và TC01–TC29 vẫn `NOT RUN`.

## 18/12/2026 · 03D-FIX · TV2

- F01 chốt quyền từ Access Token đã xác minh tại điểm nhận request trong khóa kho phiên. Refresh dùng hạn JWT khi hạn đó đến trước thời hạn của Spring. Request đã được nhận đi tiếp với quyền tại thời điểm kiểm tra. Logout loại bỏ phiên trước khi refresh hoàn thành muộn có thể ghi trạng thái.
- F02 đăng ký phiên và đánh dấu SID bị thu hồi dùng cùng khóa. Dấu thu hồi có phạm vi issuer/client/SID và thời gian giữ hữu hạn, bao phủ hạn giao dịch callback. Listener servlet đưa thông báo kết thúc vào hàng đợi để tránh đảo thứ tự khóa với Tomcat.
- F03 áp TTL hai phút tại lúc tiêu thụ authorization request và trước khi đăng ký phiên. Giữ repository theo browser session, đối chiếu state và giữ nonce/PKCE của Spring. Test dùng đồng hồ cố định và latch.
- Checkpoint khôi phục xác nhận shared UI 22/22, build shared UI và ba frontend đạt, mỗi RP chỉ có một React runtime. Lượt Maven cũ phát hiện Student 403 do fixture Access Token mẫu thiếu roles. Fixture dùng chung đã được cập nhật để cung cấp claims cùng quyền của tài khoản mẫu. TC01–TC29 vẫn `NOT RUN`.
- Hai lượt Standards và Spec rà lại bản sửa. Ba image BFF build và chạy đạt. Sáu container healthy. Chrome xác nhận callback Student, SSO ba RP, Student bị từ chối ở API giảng viên, local logout giữ hai phiên còn lại, SSO re-entry và SLO trả 401 ở cả ba API bảo vệ. HTTPS năm hostname, Discovery và JWKS đạt. MFA Teacher/Admin với OTP hợp lệ còn chờ. Bằng chứng đã lọc ở `local-evidence/03d-fix/`.
- Maven cuối đạt core 17/17, Student 4/4, E-Learning 2/2 và Library 2/2. Quét 19 tệp TV1 và 58 tệp TV2 trong danh sách đề xuất không phát hiện dấu hiệu bí mật hay artifact sinh ra. Index hai nhánh trống, TV3 sạch. Hai rủi ro nhỏ còn lại gồm JWT hết hạn ngay sát điểm chấp nhận có thể buộc đăng nhập lại và bản ghi phiên có thể còn trong kho nếu servlet hết hạn lúc gắn listener.

## 18/12/2026 · 03D-FINAL · TV2

- Tái hiện bản ghi và chỉ mục SID còn sót khi gắn listener thất bại và xác nhận chưa có tác vụ dọn định kỳ. Spec review bổ sung trường hợp Tomcat có thể trả về bình thường dù listener không được gắn. Hồi quy đỏ trên cả ba tình huống.
- Callback chỉ thành công sau khi xác nhận listener được gắn. Nếu gắn lỗi, kho hoàn tác bản ghi và chỉ mục, callback từ chối phiên. Spring chạy tác vụ dọn sau mỗi 30 giây và hủy lịch khi đóng context. Tác vụ dọn bản ghi hết hạn và thông báo trong hàng đợi dưới khóa kho phiên, rồi dùng Servlet Accessor để vô hiệu hóa phía container sau khi thả khóa.
- Giữ nguyên hạn idle, absolute, thời gian giữ dấu thu hồi và replay. Kiểm thời gian logout token trong cùng vùng khóa với kiểm replay để tránh dùng thời điểm cũ nếu marker vừa được dọn. Bản sửa và test đều nằm trong danh sách 58 tệp đã duyệt. TC01–TC29 vẫn `NOT RUN`.
- Standards và Spec rà độc lập sau bản sửa cuối và không còn phát hiện chặn commit. Maven đạt 30/30 gồm core 22/22, Student 4/4, E-Learning 2/2 và Library 2/2. Test xác nhận tác vụ tự chạy và hủy khi đóng context, dọn được thông báo unbind cùng dấu hết hạn, giữ phiên còn hạn, và kết quả refresh hoặc logout không phục hồi phiên đã bị dọn.
- Build và triển khai lại ba BFF, cả sáu container healthy. Chrome xác nhận đăng nhập Student, SSO qua ba RP, RBAC Student, phạm vi local logout, SSO re-entry và SLO khiến cả ba API bảo vệ trả 401. Dùng lại bằng chứng UI/theme từ 03D-FIX. MFA với OTP hợp lệ chưa kiểm chứng. Log đã lọc nằm ở `local-evidence/03d-fix/session-final-chrome.log`.

## 18/12/2026 · 03E · Tích hợp TV1 và TV2

- PR TV1 #3 đã merge vào `main` tại `1e86977`. Cả hai lượt đồng bộ trước PR chỉ xung đột `TASK_LOG.md`. Lịch sử hai nhánh được giữ đầy đủ và sắp theo ngày.
- Standards và Spec xác nhận 18 tệp ngoài nhật ký của TV1 và 57 tệp ngoài nhật ký của TV2 khớp hai commit đã duyệt. Kiểm tra theme Keycloak 26.8.2, HTTPS, Discovery và JWKS đạt. Mã nguồn hợp nhất khớp các bản build đã kiểm chứng 03D-FINAL.
- Chrome kiểm tra tích hợp lại sau khi lấy main mới vào TV2. Student callback, SSO ba RP, RBAC, local logout, re-entry và SLO đạt. Sáu container healthy. Log đã lọc nằm ở `local-evidence/03d-fix/03e-integrated-chrome.log`. MFA bằng OTP hợp lệ chưa kiểm chứng. TC01–TC29 vẫn `NOT RUN`.

## 18/12/2026 · 04A · TV1

- Gateway phục vụ bundle Visualizer tĩnh từ mount chỉ đọc tại `https://visualizer.hust-sso.test`. Compose dùng đường dẫn tương đối, hỗ trợ trỏ tới đầu ra TV3 trong cấu hình tách worktree. Cấu hình Nginx chỉ phục vụ trang gốc và tài nguyên Vite, áp CSP giới hạn kết nối tới ba RP. Quy trình build theo lockfile và triển khai ghi tại [DEPLOYMENT.md](docs/DEPLOYMENT.md#visualizer-tĩnh-04a).
- `nginx -t` và Compose config đạt. Đã cập nhật riêng gateway. HTTPS năm hostname, Discovery, JWKS và tuyến audit phía host đạt. Giữ dữ liệu, CA và cấu hình máy hiện có. TC01–TC29 vẫn `NOT RUN`.

## 18/12/2026 · 04A · TV2

- Kiểm tra CORS từ Visualizer phát hiện GET trạng thái tạo servlet session dù chưa đăng nhập. Nguyên nhân là handler CSRF nạp token ngay lúc xuất thuộc tính request. `LabSecurityConfiguration.java` bỏ thao tác nạp sớm riêng cho `GET /api/session/status`. Các route nghiệp vụ, phát hành CSRF proof và bảo vệ logout POST giữ hành vi đã duyệt.
- `StudentPortalSecurityTests.java` tái hiện thất bại trước sửa rồi đạt sau sửa. Test kiểm phiên ẩn danh, danh sách thuộc tính servlet và bản ghi phiên nghiệp vụ của phiên có xác thực. Toàn backend đạt 31/31. Build và cập nhật cả ba BFF. HTTPS xác nhận CORS đúng origin, no-store và không phát cookie từ GET quan sát. TC01–TC29 vẫn `NOT RUN`.

## 18/12/2026 · 04A · TV3

- Thêm React/Vite Visualizer trong `visualizer/`. Giao diện tiếng Việt hiển thị ranh giới Browser, gateway, RP, Keycloak và mạng dữ liệu, cùng bốn kịch bản có nhãn mô phỏng. Dùng lại theme, danh tính RP và token thiết kế của UI dùng chung.
- Dữ liệu trực tiếp lấy từ ba endpoint status có credentials và no-store. Lượt đọc có hạn và dừng khi tab ẩn. Parser chiếu đúng trường metadata định sẵn, lỗi cho `unknown`, lịch sử giữ 24 lần chuyển trong bộ nhớ tab. Probe và audit chờ 04B.
- Chrome xác nhận một, hai và ba RP có phiên, local logout, SSO re-entry và SLO. Tiêm lỗi truyền tải và JSON hỏng vào lượt quan sát cho `unknown` đúng RP và khôi phục khi nối lại. Bước kiểm header phát hiện BFF tạo cookie khi quan sát chưa đăng nhập. Bản sửa TV2 và kiểm chứng cuối được thực hiện riêng. TC01–TC29 vẫn `NOT RUN`.
- Bản cuối đạt 13/13 test Visualizer và build production. Chrome qua HTTPS kiểm chứng lại toàn bộ luồng sau khi cập nhật TV2. Bàn phím Tab, Enter và Space hoạt động. 390, 768, 1440 và 1920 px không tràn ngang, axe không phát hiện vi phạm trong bộ quy tắc đã chạy, Impeccable 4.13.1 / Engine 0.1.35 trả 0 trên desktop và mobile. UI/UX Pro Max hỗ trợ hệ màu, phân cấp và kiểm điểm focus. Standards và Spec đã rà source và bản sửa TV2. Ảnh và log đã lọc nằm ở `local-evidence/04a/`. MFA bằng OTP hợp lệ và luồng 04B chưa kiểm chứng.

## 19/12/2026 · 04A-REVIEW · TV3

- Standards và Spec đã kiểm đúng phạm vi 4 tệp TV1, 3 tệp TV2 và 15 tệp TV3. Cổng staged diff xác minh danh sách tệp và quét dấu hiệu bí mật. Hai lượt cập nhật main chỉ xung đột tại TASK_LOG.md và giữ nguyên nội dung từng mục.
- Cài lại từ lockfile và đạt 13/13 test Visualizer. Dùng lại 31/31 test backend vì mã đã kiểm chứng giữ nguyên. Chrome qua HTTPS xác nhận login, SSO rồi local logout và SLO, cùng trạng thái unknown khi kết nối hoặc JSON lỗi. Probe và audit chờ 04B. MFA bằng OTP hợp lệ chưa xác minh và TC01–TC29 vẫn NOT RUN.

## 19/12/2026 · 04B · TV1

- Realm giữ bảy ngày sự kiện xác thực. Reader riêng chỉ ánh xạ `view-events` và dùng `kc-admin-api` theo Keycloak 26.8.2. Áp dụng lên realm hiện có qua CLI, giữ dữ liệu và credential hiện có. Keycloak trả 403 cho danh sách user/client. Listener 9443 đọc được sự kiện và từ chối các đường dẫn quản trị khác. Cổng công khai 443 trả 404 cho Admin REST.
- Giới hạn còn lại: `view-events` cũng cho phép đọc admin events và cấu hình sự kiện khi gọi Keycloak trực tiếp. Đã ghi nhận dưới mục Audit trong `docs/DEPLOYMENT.md`.

## 19/12/2026 · 04B-FIX · TV1

- Kiểm chứng tài liệu chính thức Keycloak 26.8.2 (`RealmAdminResource.requireViewEvents()` và FGAP v2 chỉ hỗ trợ Users, Groups, Clients, Roles, Organizations) cùng phép kiểm runtime của `lab-audit-reader`: gọi trực tiếp `keycloak:8080` cho 200 với `events`, `admin-events`, `events/config` và tóm tắt realm, còn `users`/`clients`/ghi trả 403; qua Nginx `:9443` chỉ `GET /events` trả 200 và các route khác trả 404/403.
- Theo phê duyệt ADR-012 của người dùng, tách `keycloak` khỏi mạng `edge` sang mạng nội bộ `identity-gateway` (`internal: true`) chỉ nối với `gateway` (cập nhật `KC_PROXY_TRUSTED_ADDRESSES` sang `172.31.254.10` và giữ alias các RP trên `gateway` cho Back-Channel Logout). Xác nhận từ mạng `edge` không thể phân giải/truy cập `keycloak:8080` (`EAI_AGAIN`), `reader-matrix.py` và `check-https.cjs` đạt.
- Sửa CSS theme `hust-modern-keio` (`modern-keio-refined.css`): chuyển viền focus từ `<input>` bên trong lên `.pf-v5-c-form-control:has(:focus-visible)` màu navy (`#15283d`), giữ viền mặc định xám trung tính, viền đỏ (`#8f1d2c`) chỉ cho trạng thái lỗi thật, nối liền khối nhóm mật khẩu + nút hiện/ẩn và đồng bộ style `#otp`. Recreate `keycloak` để xóa gzip cache tĩnh; `check-login-theme.py --parent-jar` đạt, Impeccable trên trang đăng nhập trả 0 phát hiện. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 04B-REVIEW · TV1

- Đối chiếu Standards và Spec từ baseline 04B. Sửa listener audit trong `infrastructure/nginx/hosts.conf` để chỉ chuyển tiếp GET và cập nhật `docs/ARCHITECTURE.md`, `docs/ARCHITECTURE_DECISIONS.md`, `docs/DEPLOYMENT.md` theo ADR-012.
- Từ Student BFF, kết nối TCP/HTTP trực tiếp tới cả hai IP Keycloak ở cổng 8080 đều hết thời gian chờ. Discovery qua gateway bằng TLS trả 200. Docker xác nhận Keycloak ngoài `edge`, trusted proxy khớp IP gateway trên `identity-gateway`, và 6/6 container healthy.
- Phép hồi quy HEAD từ 404 trước sửa sang 403 sau sửa. `nginx -t` đạt, chỉ reload gateway. Reader có đúng role quản trị realm `view-events`, GET audit trả 200 với 30 sự kiện đúng loại, OPTIONS trả 403, các route Users, Clients, Admin Events, Events Config và audit qua cổng 443 trả 404. Role `view-events` vẫn có phạm vi đọc rộng hơn khi gọi trực tiếp IdP.
- PostgreSQL giữ named volume hiện có. Truy vấn chỉ đọc đếm được credential mật khẩu của ba tài khoản thử, cùng một đăng ký TOTP cho Teacher và một cho Admin. Lượt review không chạy lại provisioning hay MFA thủ công. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 04B · TV2

- Probe có state, nonce, PKCE S256 và ràng buộc cookie độc lập theo giao dịch, hạn 120 giây và chỉ dùng một lần. Audit Student BFF yêu cầu ADMIN trên đường dẫn đọc, kể cả HEAD. Đã giới hạn loại sự kiện ở cả truy vấn Keycloak lẫn bộ lọc response. BFF ghi log xác thực đã lọc.
- Maven 35/35 sau khi bổ sung regression cho HEAD, CORS, `no-store`, probe đồng thời và replay. MockMvc xác nhận phiên ADMIN nhận trạng thái nguồn không khả dụng khi thiếu cấu hình. MFA bằng OTP hợp lệ và audit ADMIN đầu cuối vẫn cần kiểm chứng. TC01–TC29 vẫn `NOT RUN`.

## 19/12/2026 · 04B-REVIEW · TV2

- Rà soát Standards và Spec đối với giao dịch probe, xác minh OIDC, cổng quyền ADMIN và projection audit. Dùng lại log Maven 35/35. Chrome từ origin Visualizer xác nhận audit ẩn danh trả 401 và `Cache-Control: no-store`. Đối chiếu minh chứng 04B-FIX cho Teacher/Student bị từ chối và Admin đọc được audit sau MFA. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 04B · TV3

- Visualizer có nút probe trực tiếp, kiểm origin, cửa sổ, correlation và schema. Trường hợp không quan sát được IdP hiển thị `unknown` cùng thời điểm thử. Audit đọc sau thao tác của người dùng và xóa danh sách khi tab ẩn hoặc quan sát thấy phiên/quyền mất hiệu lực. Không lưu dữ liệu vào browser storage.
- Vitest 15/15 và build Vite đạt. Chrome xác nhận probe trước/sau đăng nhập, local logout và SLO. Ảnh desktop/mobile và log đã lọc nằm trong `local-evidence/04b/`. Impeccable trên giao diện đã render trả 0 phát hiện. MFA bằng OTP hợp lệ chưa xác minh. TC01–TC29 vẫn `NOT RUN`.

## 19/12/2026 · 04B-FIX · TV3

- Nghiệm thu MFA thực tế qua HTTPS với OTP nhập tay trên Chrome: `lab-teacher` bị từ chối khi nhập OTP sai, đăng nhập thành công với TOTP hợp lệ, SSO đủ 3 RP, probe `reusable`, bị từ chối đọc Audit (`HTTP 403`), và SLO xóa sạch 3 RP qua Back-Channel Logout trên mạng cô lập `identity-gateway`.
- `lab-app-admin` đăng nhập TOTP hợp lệ, đọc thành công sự kiện Audit đã lọc theo allowlist (`no-store`, không PII/token), tự động xóa danh sách Audit khỏi DOM sau local logout; `lab-student` bị từ chối Audit (`HTTP 403`).
- Regression: Vitest `15/15`, Vite build đạt, Maven TV2 `35/35` (24 + 7 + 2 + 2), 6/6 container `healthy`, Impeccable trên Visualizer khi hiển thị Audit chỉ còn 1 advisory `straggler` ở `figcaption` (exit 0). Minh chứng không nhạy cảm nằm ở `local-evidence/04b-fix/`. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 04B-REVIEW · TV3

- Rà soát Standards và Spec, cập nhật `visualizer/src/Architecture.tsx` và `visualizer/README.md` theo ADR-012. Đã gỡ giá trị mã thử khỏi nhật ký 04B-FIX và giữ kết quả bị từ chối. Dùng lại ảnh chụp cùng ghi nhận Chrome cho nghiệm thu MFA và audit.
- Vitest 15/15 và Vite build đạt sau khi sửa sơ đồ. Chrome headless xác nhận Keycloak hiển thị ngoài vùng `edge`, sơ đồ không tràn ngang ở 390 và 1440 px, và Tab tới username/password hiện viền focus navy 2 px. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 04C-RESUME · TV1

- Khôi phục checkpoint 04B `3d2afd6`. Profile `baseline` có ba tiến trình xác thực và gateway riêng. Chốt digest Node từ image hiện có, giữ hai mạng baseline riêng và chỉ mở các cổng HTTPS 8444–8446 trên loopback. Gateway baseline chỉ chuyển tiếp hai cookie của ứng dụng tương ứng. Dùng profile trình duyệt riêng vì cookie theo hostname và các hostname TLS được dùng chung với SSO.
- Compose config và `nginx -t` đạt. Chỉ cập nhật bốn container baseline. Đối chiếu SHA-256 trên HTML, JS và CSS xác nhận các cổng baseline dùng cùng bundle với ba RP. Preflight xác nhận 10 container healthy, Discovery/JWKS qua TLS và đăng nhập thông thường qua cả ba RP. Truy vấn PostgreSQL chỉ đọc xác nhận TTL Access Token 180 giây, ba credential mật khẩu và hai đăng ký TOTP.
- Keycloak chỉ được dừng và khởi động lại bằng container hiện có sau khi được phê duyệt. Giữ volume PostgreSQL, realm, TLS, tài khoản và topology ADR-012. TC01–TC29 giữ `NOT RUN`.
- Hậu kiểm xác nhận 6/6 container chính và 4/4 baseline healthy, Discovery/JWKS và tuyến kiểm tra HTTPS đạt. Keycloak chỉ nối hai mạng identity nội bộ, gateway nối `edge` và `identity-gateway`, ba BFF chỉ nối `edge`. PostgreSQL vẫn dùng `hust-sso-lab_postgres-data`. TTL vẫn 180 giây, còn ba credential mật khẩu và một đăng ký TOTP cho từng tài khoản Teacher và Admin.

## 19/12/2026 · 04C-RESUME · TV3

- Kiểm kê và ghi SHA-256 dữ liệu checkpoint. Tính lại 36/36 quan sát từ sáu cặp, phân biệt mốc hiển thị bảng Library với dữ liệu thật. Giữ nguyên checkpoint và lưu riêng lượt trung gian vẫn dùng mốc cũ. Lượt chính dùng hàng sách đã tải và tiến độ học phần đã xác thực, sáu cặp và 36/36 quan sát đạt. Bộ phân tích loại cặp thiếu khỏi thống kê và giữ dòng lỗi trong CSV. Kiểm tra độc lập từ CSV xác nhận median/IQR theo app và tổng workflow.
- Baseline và SSO lần lượt cần ba và một lần gửi mật khẩu. Tổng truy cập trung vị 1.343,35 và 1.718,56 ms, IQR 241,30 và 269,62 ms. Hiệu theo cặp trung vị +306,20 ms, IQR 317,22 ms. Lưu số liệu, SVG, giới hạn và hướng dẫn tại [experiments/README.md](experiments/README.md).
- Dùng minh chứng checkpoint cho cô lập phiên, local logout, SLO và JWT offline tổng hợp. Lượt outage đầu thiếu bằng chứng ở mốc đăng nhập mới nhưng khôi phục Discovery/JWKS về 200. Lượt thử lại có phê duyệt ghi nhận 504 khi đăng nhập mới, 200 trước hạn, 503 trong 4.050–4.059 ms sau hạn, và ba baseline vẫn trả 200. Sau khi khởi động lại cùng container, Discovery/JWKS, đăng nhập mới và ba phiên RP đều trả 200.
- Standards và Spec rà soát độc lập. Đã sửa containment file tĩnh, mốc nội dung, lọc dữ liệu lỗi, điều kiện đủ cặp, lưu bằng chứng outage và tự phục hồi. Baseline và analyzer đạt 3/3 test Node. Không dùng lại ảnh hay thực hiện lại MFA thủ công. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 04C-COOKIE-FIX · TV1

- Gateway SSO lọc cookie theo RP, giữ cookie logout và binding probe đúng state trên callback Student. Gateway baseline giữ cookie phiên và CSRF đăng nhập riêng. Cả hai bỏ tên cookie được phép bị lặp. Header Set-Cookie, tuyến Keycloak, cổng và profile Compose giữ nguyên.
- Test Nginx cô lập tái hiện lỗi baseline cookie đến SSO trước sửa và đạt 20/20 sau sửa. Hai gateway đều đạt `nginx -t` trước khi reload. HTTPS, Discovery và JWKS đạt, 6/6 container chính và 4/4 baseline healthy. Hậu kiểm chỉ đọc xác nhận mạng ADR-012, volume PostgreSQL, ba credential mật khẩu và hai đăng ký TOTP. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 04C-COOKIE-FIX · TV3

- Test upstream Nginx dùng cookie giả lập thất bại trước bản sửa và đạt 20/20 sau sửa. Chrome xác nhận baseline và SSO hoạt động trong cùng profile với phiên riêng, logout đúng phạm vi, SSO/SLO ba RP và POST thiếu CSRF bị từ chối. Bằng chứng `experiments/results/cookie-isolation-regression.json` chỉ giữ tên và thuộc tính cookie, trạng thái và thời gian.
- Đo lại sau khi sửa đường chuyển tiếp với sáu cặp và 36/36 quan sát đạt. Bộ chính `experiments/results/cookie-isolation/` giữ median truy cập 1.145,38 và 1.370,22 ms, hiệu theo cặp +237,33 ms, mật khẩu 3 và 1. Tính lại thống kê từ CSV. Giữ nguyên tất cả bộ cũ, dùng lại bằng chứng outage. TC01–TC29 giữ `NOT RUN`.

## 19/12/2026 · 05A-1 · TV3

- Run 05A1-20261219T070759Z trên 73f41d6. [Kết quả](docs/TEST_RESULTS.md) và [minh chứng đã lọc](tests/functional/05A1-20261219T070759Z.md) ghi 10 PASS, 2 BLOCKED và 17 NOT RUN. TC04 hoãn thử ngưỡng theo người vận hành. TC15 thiếu phép xác nhận trực tiếp từ chối phiên RP khác tại kho phiên.
- Đối chiếu Chrome CDP, sự kiện IdP và log BFF. API dùng fetch trong phiên Chrome, chưa chạy Postman. Rà soát Standards và Spec dẫn đến kiểm tra bổ sung dữ liệu công khai, fixture Student và probe trên profile sạch. Chưa phát hiện lỗi triển khai trong phần đã kiểm tra.

## 19/12/2026 · 05A-1-FINISH · TV3

- [Lượt bổ sung](tests/functional/05A1-FOLLOWUP-20261219T073202Z.md) dùng Tc15StoreIsolation.java trên lớp kho phiên của build 73f41d6. TC15 chuyển sang PASS với 3 đối chứng cục bộ và 6 cặp chéo. TC04 vẫn BLOCKED sau khi đọc policy, chờ phê duyệt môi trường và fixture riêng. [TEST_RESULTS](docs/TEST_RESULTS.md) ghi 11 PASS, 0 FAIL, 1 BLOCKED và 17 NOT RUN.
- TC03 có bằng chứng audience gián tiếp. Chưa có collection và chưa tìm thấy Postman CLI hoặc Newman trên PATH. Không cài đặt thêm hay chạy lại các ca đã đạt.

## 19/12/2026 · 05A-2A · TV3

- PR #13 đã tích hợp. Đồng bộ main và ba nhánh kỹ thuật bằng fast-forward tới 1bcd1d3. Đã push thường ba nhánh và đối chiếu tám ref.
- [Nghiệm thu 05A2A-20261219T085326Z](tests/security/05A2A-20261219T085326Z.md) bổ sung 7 PASS, 6 BLOCKED trong 13 ca. [Tổng hợp](docs/TEST_RESULTS.md) có 18 PASS, 0 FAIL, 7 BLOCKED, 4 NOT RUN. Chưa chạy Postman, chưa thử ngưỡng hay gián đoạn dịch vụ.

## 19/12/2026 · 05A-2A-FINISH · TV3

- [05A2A-FINISH-20261219T142153Z](tests/security/05A2A-FINISH-20261219T142153Z.md) bổ sung 4 PASS qua kiểm policy redirect, quan sát Chrome ba RP, test polling cô lập và đối chiếu ma trận audit. TC11 và TC18 còn thiếu bằng chứng. [TEST_RESULTS](docs/TEST_RESULTS.md) tổng hợp 22 PASS, 0 FAIL, 3 BLOCKED và 4 NOT RUN.
- Chưa chạy Postman, chưa cài runner. Không thử lại OTP sai hoặc thực hiện các ca hoãn.

## 20/12/2026 · 05A-FINAL · TV1

- Tại be5dfc4, cập nhật docs/THREAT_MODEL.md và docs/SECURITY_ANALYSIS.md. Đối chiếu DFD, TM-01–10, ADR-012, các lớp Spring, gateway, realm và bằng chứng TV3.
- Triển khai bản archive riêng, TLS và dữ liệu mới, edge riêng, chỉ bind loopback 18443. Sáu dịch vụ healthy sau restart. Xác minh giới hạn reader tại IdP và allowlist Nginx. Số liệu chi tiết thuộc lượt 05A-FINAL-20261220T014155Z của TV3.
- Không đổi kiến trúc hay mã ứng dụng. AP01–02 hoãn, còn rủi ro credential đã lộ. AP03–07 chỉ dùng lab riêng. Chưa phê duyệt 05B.

## 20/12/2026 · 05A-FINAL · TV3

- Cập nhật docs/TEST_RESULTS.md, thêm tests/security/05A-FINAL-20261220T014155Z.md và tests/security/05a-final.sh. Tái dùng 22 ca đạt và đối chiếu 04C trên bản sao. Không thay CSV, biểu đồ hay kết quả lịch sử.
- Hồi quy MockMvc ngoại tuyến đạt 1/1, Newman 10 GET và 16 assertion đạt. TC26 ghi nhận Library còn truy cập được trước hạn khi mất callback, sau hạn trả 401. TC29 tái lập đủ 6 cặp.
- TC04, TC11, TC14 và TC18 còn thiếu bằng chứng theo TEST_PLAN. Không thay implementation hoặc cấu hình lab đang dùng.

## 20/12/2026 · UI-UX-01 · TV2

- Thay giao diện công khai ba RP bằng PublicEntry, trạng thái chờ phiên, liên kết giữa dịch vụ và hướng dẫn. Cập nhật AppShell, subtitle, tiêu đề tab và favicon. Không đổi API, luồng phiên hoặc Visualizer.
- TypeScript và 23 test liên quan đạt. Build và triển khai từng BFF. Chrome kiểm 4 kích thước, 12 lượt chuyển đến IdP, không tràn ngang. Phiên đã đăng nhập và POST logout dùng fixture trình duyệt. Ảnh ngoài Git tại D:/ATTT/uiux01/neutral.

## 20/12/2026 · UI-UX-02 · TV2

- PublicEntry dùng thông báo giả lập công khai và minh họa SVG riêng cho từng dịch vụ. Bỏ FAQ và thẻ đăng nhập. Ba RP không truyền trạng thái dư vào SignedInUserSummary, giữ tên, vai trò và hành động đăng xuất.
- 13 kiểm thử frontend đạt. Chrome kiểm ba cổng, giao diện xác thực VI/EN và Visualizer ở bốn kích thước. Kiểm tra header và logout với fixture browser. Phát hiện màu hover kế thừa làm giảm tương phản, đã chỉnh quy tắc trong public-entry.css. Ảnh ngoài Git tại D:/ATTT/uiux01/ui02.
- TV1 cập nhật minh họa và viền focus của theme. TV3 chỉ thay tiêu đề, tên đầu trang và chân trang Visualizer. Không thay kết quả 05A hoặc chính sách xác thực.

## 20/12/2026 · 05A-APP-FINAL

- Student Portal, E-Learning và Digital Library dùng dữ liệu học vụ chỉ đọc và danh tính hiển thị theo vai trò. Quy tắc tính điểm trong docs/ACADEMIC_DATA.md. Hồ sơ tùy chọn nằm ngoài Git.
- Đã xử lý phản hồi rà soát độc lập về quyền đọc, nội dung riêng, mã học phần, focus và dự phòng hồ sơ. Ba BFF được thay tuần tự và healthy.
- 18 kiểm thử Vitest đạt. Spring offline trên bản sao tạm đạt 10/5/5 lượt gồm kiểm thử chung chạy lặp và xuất fixture. Chrome 1366×768 và 390×844 kiểm tra UI bằng fixture. Kiểm tra trực tiếp 401 và chuyển đến Keycloak, không đăng nhập tài khoản thật. Ảnh trong local-evidence/app-final/. Không thay ma trận nghiệm thu.
- Khai báo favicon SVG nội bộ dưới /assets/ để Visualizer không yêu cầu favicon mặc định. Build thành công, Chrome tải và giải mã được biểu tượng ở hai kích thước. Không thay cấu hình gateway, giao diện nghiệp vụ hay kết quả lịch sử.

## 20/12/2026 · 05A-CLOSE · TV1

THREAT_MODEL và SECURITY_ANALYSIS bổ sung rủi ro tái cấp tài khoản, tự thử lại SSO và giới hạn 04C. AP01–02 đã duyệt có điều kiện, chưa thể xoay do thiếu bằng chứng phục hồi DB và quyền quản trị dự phòng. 10 container chính healthy, giữ volume. Chưa tích hợp Git, chưa bắt đầu 05B.

## 20/12/2026 · 05A-CLOSE · TV2

AcademicIdentity kiểm tra issuer, subject và vai trò từ principal. LabSessionController dừng tự thử lại sau callback lỗi. Bổ sung kiểm thử và tài liệu hồ sơ. 11/5/5 lượt Spring offline đạt. Build và thay tuần tự ba BFF, Chrome kiểm tra truy cập ẩn danh và chuyển hướng. Chưa tích hợp Git, chưa bắt đầu 05B.

## 20/12/2026 · 05A-CLOSE · TV3

TEST_RESULTS và tests/security/05A-CLOSE-20261220.md bổ sung TC04, TC11, TC14, TC18 cùng hồi quy Chrome/Keycloak trên mạng cô lập. 29 PASS. Giữ nguyên lần chạy cũ và dữ liệu 04C. Sự cố credential còn mở. Chưa tích hợp Git, chưa bắt đầu 05B.

## 20/12/2026 · 05A-SECURE-20261220 · TV1

Hoàn tất AP01–02 sau kiểm thử pg_restore độc lập và xác minh đường quản trị dự phòng đã duyệt. Thay 6 bí mật hạ tầng, giữ volume và tài khoản ứng dụng. Đã cập nhật SECURITY_ANALYSIS, THREAT_MODEL và ghi giới hạn DPAPI. Chưa thực hiện thao tác tích hợp Git hoặc bắt đầu 05B.

## 20/12/2026 · 05A-SECURE-20261220 · TV2

Đồng bộ cấu hình cục bộ cho ba BFF và audit. Xác nhận tệp hồ sơ không đổi, mount chỉ đọc, vai trò và quyền đúng trên Student và ADMIN. Không sửa mã ứng dụng. Chưa thực hiện thao tác tích hợp Git hoặc bắt đầu 05B.

## 20/12/2026 · 05A-SECURE-20261220 · TV3

Bổ sung TEST_RESULTS cho hồi quy Chrome sau bảo trì. Không thay ma trận 29 PASS, run ID cũ hay dữ liệu thực nghiệm. Chưa thực hiện thao tác tích hợp Git hoặc bắt đầu 05B.

## 20/12/2026 · 05A-INTEGRATION-TV3

Đồng bộ origin/main afcbd67 vào TV3 96b56aa. Chỉ TASK_LOG.md xung đột. Đối chiếu 7 tệp TV3, ma trận 29 PASS và tham chiếu bảo mật. Giữ nguyên bằng chứng và dữ liệu 04C. Không chạy lại nghiệm thu. 05A-CLOSE ghi ngày địa phương và bản sửa TV2 chưa commit khi đo, không xác định được giờ UTC hay SHA chính xác của bản đã chạy. PR #16 đã đưa xử lý callback lỗi vào main. Chờ duyệt PR TV3.

## 22/12/2026 · 05B-FINAL · TV1, TV2, TV3

Baseline 817d88f. Ghi chung vào nhật ký TV1 để giữ lịch sử và tránh xung đột. Chưa tích hợp Git.

- TV1 thêm SSO-Lab.ps1 và infrastructure/test-launcher.ps1, cập nhật README.md, docs/DEPLOYMENT.md, .gitignore, .env.example và TASK_LOG.md. Dấu build cục bộ bao gồm nguồn, đầu ra Visualizer và ID image. Launcher không tự thay thế container, sửa trust, tạo credential hay xóa volume.
- TV2 cập nhật applications/docker-compose.apps.yml, applications/.gitattributes, shared/backend-core/build-all.ps1, shared/frontend-components/src/components/data/Table.tsx và docs/API_CONTRACT.md. Dùng CA tương đối trong checkout, cố định LF cho HTML và YAML đóng gói, dừng build khi lệnh lỗi. Ngoại lệ lint cục bộ giữ khả năng cuộn bảng bằng bàn phím.
- TV3 cập nhật visualizer/package.json, visualizer/README.md, docs/DEMO_SCRIPT.md và docs/TEST_PLAN.md. Build Visualizer tự biên dịch lại shared UI. Bundle đang phục vụ DWWh6BxJ chứa chuỗi cũ của appIdentities trước ae02ae5. Build sạch và build lại qua prebuild cùng cho q-55BPJg. Chưa thay mount demo.
- Bản xuất Git tách biệt, dùng registry và cache dependency. npm ci và build đạt cho năm module, typecheck và lint shared UI đạt sau sửa, Vitest 25 + 15 PASS. Maven 3.9.9, JDK 25.0.2 release 21 chạy clean install core và clean package ba BFF, 26 + 8 + 2 + 2 PASS. Chạy các bước riêng, chưa chạy trọn wrapper mới. Docker build ba tag riêng Java 21 đạt. Mỗi JAR so với runtime trùng 2 lớp RP, 27 lớp core và thư viện bên thứ ba. Khác xuống dòng HTML/YAML và đóng gói ZIP core, nội dung từng entry core trùng. Không tuyên bố byte-identical toàn JAR.
- Kiểm theme Python đạt, Compose gốc, baseline và apps hợp lệ, nginx -t đạt ở hai gateway. Status thật và fixture điều phối đạt. Doctor thật trả 1 đúng với demo tách worktree thiếu dấu build, cấu hình gateway và Keycloak có hash khác mặc định. Discovery và Visualizer 200, ba /api/session 401 và ba /login 302. Mười container vẫn healthy cùng ID. Chưa chạy vòng đời thật bằng launcher trên môi trường tích hợp mới. Không đọc lại tài khoản hay seed. Kế thừa 29/29 của 05A, giữ nguyên 04C.
- Standards Review đề nghị gom tra ID image và mount CA. Spec Review phát hiện mount ngoài và lỗi tạm thời khi gateway cập nhật DNS. Đã xử lý, bổ sung fixture kiểm từ chối mount, retry 502 và ngăn Restart khi bundle đổi. Kiểm liên kết nội bộ theo đường dẫn, mẫu bí mật phổ biến, lockfile và diff. Giữ dữ liệu cục bộ ngoài Git. Còn xác minh vòng đời trên Docker context riêng và đồng bộ bundle demo trong cửa sổ được duyệt.

## 22/12/2026 · 05B-FINISH · TV1, TV2, TV3

Tiếp nối 05B-FINAL trên 817d88f, giữ nguyên lịch sử. Đã kiểm tra cả ba worktree, gồm tên tệp ẩn và file bị bỏ qua, không mở nội dung credential. Cây dự kiến có 289 tệp. Không thay đổi tác giả, index, kết quả 29/29 của 05A hoặc dữ liệu thực nghiệm 04C.

- TV1 chuyển AGENTS.md ra ngoài Git và bổ sung .gitignore. Cập nhật PROJECT_CONTEXT.md để giữ công bố sử dụng công cụ, PROJECT_PLAN.md để phân biệt kế hoạch gốc, docs/DEFINITION_OF_DONE.md và docs/REFERENCES.md để nối lại tham chiếu. TASK_LOG.md giữ nguyên mọi mục cũ. TV2 chuyển MASTER.md và RESEARCH_NOTES.md trong shared/frontend-components/design-system/hust-sso-lab/ ra ngoài Git. Giữ token gốc, attribution và khuyến nghị về focus, lỗi và kiểm thử React trong shared/frontend-components/docs/SHARED_DESIGN_SYSTEM.md.
- TV1 cập nhật SSO-Lab.ps1, infrastructure/test-launcher.ps1, README.md và docs/DEPLOYMENT.md. Thời gian chờ mặc định mỗi nhóm Compose là 300 giây vì bootstrap đầu tiên thực tế vượt 180 giây. Xác minh tag do Compose trả về và cổng gateway loopback. Fixture ngoại tuyến đạt, dọn thư mục riêng sau khi chạy. Standards Review và Spec Review đã dẫn tới bổ sung nhật ký, dọn fixture và giữ bằng chứng thiết kế 03A.
- Bản xuất Git riêng kèm thay đổi TV2 chạy trọn shared/backend-core/build-all.ps1, exit 0. npm ci, typecheck, lint, build UI, 25 test shared UI và 38 test Maven đạt. Kết quả 15 test Visualizer thuộc lượt 05B-FINAL. Không cộng trùng.
- Kiểm chứng trên cùng Docker Engine với hai project lab05biso và lab05biso-apps riêng, cổng 19443, tag, subnet, CA, tài khoản và volume riêng. Lần Build đầu bị Git chặn do owner khác trong bản sao. Chỉ thiết lập safe.directory theo tiến trình cho đúng bản sao. Build, Start, Doctor, Status, Restart, Stop, Start, Doctor đều exit 0. Lần Start đầu truyền Timeout 300. Từ Doctor dùng thêm kiểm tra cổng publish. Sau Stop không còn container kiểm chứng đang chạy. Cluster PostgreSQL, volume lab05biso_postgres-data và tổng 5 bản ghi user_entity trên toàn instance thử giữ nguyên. Không suy diễn đây là số tài khoản của demo.
- TV3 xác minh JS mới index-q-55BPJg.js trùng hai build, nạp trước rồi thay index.html nguyên tử tại mount đã kiểm tra. SHA-256 HTML, JS và CSS lấy qua HTTPS khớp build sạch. Giữ JS cũ cho tab đang mở và bản dự phòng ngoài Git. Không dừng demo hay thay đổi mount cấu hình riêng. Doctor đạt trên lab tích hợp riêng. Không tạo dấu build giả cho demo tách worktree.
- Sau chu trình, Start và Doctor lặp lại đều trả 0. Build khi lab đang chạy và Doctor với cổng sai 19444 đều bị từ chối với mã 1, dấu build không đổi. Doctor cuối với cổng 19443 trả 0, nginx -t đạt, 6/6 container thử và 10/10 container demo healthy. Đối chiếu 228 liên kết nội bộ theo đường dẫn, git diff --check và kiểm tra index đạt trên ba worktree.
