# Thiết kế triển khai cục bộ

Với checkout tích hợp, bắt đầu từ [launcher và hướng dẫn 05B](../README.md). Các lệnh Compose gốc bên dưới chỉ dựng hạ tầng, chưa gồm ba BFF. Không áp dụng lệnh đổi mount cho demo đang hoạt động. Launcher dùng CA lab với curl và kiểm tra thu hồi ở chế độ best effort vì CA cục bộ không cung cấp CRL. Trình duyệt vẫn cần trust riêng.

02A triển khai gateway, Keycloak và PostgreSQL. 02B kiểm chứng hạ tầng và bổ sung hướng dẫn DNS, TLS và Java trước khi tích hợp ứng dụng. [Các origin, cổng và mạng](ARCHITECTURE.md#quy-hoạch-origin-và-phiên).

## Kiểm tra vòng đời trên môi trường riêng

Chạy từ thư mục gốc của một checkout Git đã tích hợp, với cấu hình, CA và volume của riêng lab thử. Xem [khởi tạo](../README.md) trước khi chạy. Mỗi lệnh sau chỉ thực hiện khi lệnh trước trả mã 0. Dùng một tiến trình PowerShell cho mỗi lệnh để lấy exit code độc lập với trạng thái shell.

```powershell
foreach ($action in 'Build','Start','Doctor','Status','Restart','Stop','Start','Doctor') {
    powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\SSO-Lab.ps1 $action -Timeout 300
    if ($LASTEXITCODE -ne 0) { throw "Lỗi ở bước $action" }
}
```

Mặc định gateway publish 127.0.0.1:443. Khi thử trên cùng Docker Engine với demo, dùng bản sao riêng và đổi đồng bộ tên hai project, tag BFF, tên mạng edge phía ứng dụng, hai subnet, địa chỉ gateway và cổng publish. Kiểm tra các giá trị trong mẫu trước khi khởi tạo. Giữ nguyên cổng 443 và hostname OIDC bên trong Docker. Chỉ sau khi Compose của bản sao đã ánh xạ `127.0.0.1:19443:443`, thêm `-GatewayPort 19443` vào cuối lệnh gọi launcher trong vòng lặp. Tham số này dùng cho probe, không đổi Compose hay tự cô lập lab. Launcher đối chiếu cổng publish và dùng curl để kết nối loopback, giữ hostname khi xác minh TLS.

Khi chạy lần đầu, Keycloak cần thời gian khởi tạo schema và import realm. Chờ Discovery trả 200 trước khi mở ba BFF. Kiểm tra cả sáu dịch vụ healthy, các API phiên trả 401 khi truy cập ẩn danh và các route đăng nhập trả 302. Sau Stop, các container của hai project phải dừng và volume PostgreSQL vẫn tồn tại. Đối chiếu định danh cluster và số tài khoản trước và sau các lần khởi động. Không xuất thông tin đăng nhập.

## Dịch vụ và cấu hình

| Service | Vai trò | Phụ thuộc và dữ liệu |
| --- | --- | --- |
| `gateway` | TLS loopback và định tuyến theo hostname | Dùng CA/cert lab. Hostname Visualizer phục vụ bundle React tĩnh khi đã build. |
| `keycloak` | Realm, SSO, clients, TOTP, audit | Khởi động sau khi PostgreSQL sẵn sàng. Chốt hostname, trusted proxy, health và quyền truy cập admin. |
| `postgres` | Database dành cho Keycloak | Người dùng DB dành riêng, named volume, mạng `identity-data`. |
| `student-bff`, `elearning-bff`, `library-bff` | Mỗi service phục vụ bundle React và API cùng origin | Cấu hình issuer, client/secret, cookie, audience và truststore riêng phù hợp. Startup discovery cần endpoint Keycloak sẵn sàng qua gateway. |

Gateway cần định tuyến IdP trước khi các RP thực hiện discovery. Dự kiến dùng điều phối health và cơ chế phân giải upstream khi request đến để tránh vòng bootstrap do gateway chờ các RP còn đang chờ IdP. Thử cả khởi động sạch và restart từng service ở phase sau.

## Khởi tạo trên Windows

Trong thư mục dự án, dùng PowerShell trên tài khoản đang chạy Docker Desktop. Nếu Docker chưa có trên PATH, thêm thư mục `resources\bin` của Docker Desktop cho phiên shell để CLI tìm được cả credential helper.

```powershell
$dockerBin = Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin'
$env:Path = "$dockerBin;$env:Path"
docker --context desktop-linux version
docker --context desktop-linux compose version
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\infrastructure\setup-local.ps1
python identity-provider/configure-audit.py --prepare
docker --context desktop-linux compose config --quiet
docker --context desktop-linux compose up -d --wait --wait-timeout 300
docker --context desktop-linux compose ps
```

- Script sinh giá trị ngẫu nhiên riêng cho DB, bootstrap admin, ba confidential client và ba tài khoản giả lập. Lần đầu, chạy setup bằng PowerShell Windows trên NTFS, với tài khoản vận hành Docker Desktop. Thư mục TLS được tạo với ACL bảo vệ từ đầu, chỉ cấp quyền cho tài khoản đó và `SYSTEM`. Setup kiểm tra owner, ACL, chuỗi chứng chỉ và cả năm hostname khi chạy lại. Bộ TLS dở hoặc có ACL rộng sẽ làm setup dừng. `.env` và `secrets/` là dữ liệu cục bộ đã được Git ignore.
- PostgreSQL dùng volume của project và chỉ kết nối mạng `identity-data`. Nginx publish duy nhất `127.0.0.1:443`. Keycloak tin địa chỉ IP của gateway trên `identity-gateway` (`LAB_IDP_GATEWAY_IP`) và dùng local cache cho một instance. Nếu subnet mẫu trùng mạng Docker hiện có, đặt cặp `LAB_EDGE_SUBNET` / `LAB_GATEWAY_IP` hoặc `LAB_IDP_SUBNET` / `LAB_IDP_GATEWAY_IP` tương ứng trong `.env`. Giữ nguyên hostname và issuer.
- Keycloak import `identity-provider/realm/hust-sso-lab-realm.json` lúc khởi động lần đầu. Khi realm đã có trong volume, startup bỏ qua import để bảo toàn dữ liệu. Đổi tệp JSON hoặc .env sau bootstrap cần xử lý riêng với realm đang tồn tại. `docker compose down` giữ volume. Dùng một project thử nghiệm hoặc làm backup trước khi xem xét reset dữ liệu. [Quy tắc import Keycloak](https://www.keycloak.org/server/importExport).
- Cổng 443 chỉ proxy realm lab và tài nguyên tĩnh Keycloak ở origin IdP. Phiên bản 02A dùng CLI quản trị trong container. Listener HTTPS 9443 chỉ nội bộ, dành cho đường dẫn audit. Service account audit quyền tối thiểu và kết nối Student BFF được kiểm chứng ở mốc audit. Gateway định tuyến ba RP và phục vụ bundle tĩnh ở hostname Visualizer.
- PostgreSQL và Keycloak dùng credential cục bộ từ biến được truyền vào tiến trình container. Thành viên có quyền điều khiển Docker có thể đọc cấu hình container. Dùng `compose config --quiet` để kiểm cấu hình và tránh in nội dung đã nội suy.
- Setup tạo `.env` với ACL riêng cho tài khoản vận hành và `SYSTEM` ngay khi mở tệp tạm. Setup chỉ công bố tệp sau khi ghi và kiểm tra đủ biến. Lần chạy lại kiểm tra owner, ACL và biến bắt buộc, giữ nguyên credential hiện có. Mẫu hỗ trợ mỗi dòng một khai báo `TÊN=giá trị`. Tám credential bắt buộc dùng giá trị literal. Đặt giá trị có dấu đô la trong nháy đơn để Compose giữ nguyên. Nếu tệp cũ dùng ACL rộng hoặc owner khác, dừng và xin phê duyệt sửa đúng `.env` trước khi tiếp tục. Chạy fixture bằng `powershell.exe -NoProfile -File .\infrastructure\test-setup-local.ps1` khi đã có hai chứng chỉ công khai của lab. Fixture dùng khóa tổng hợp và thư mục tạm riêng. [Cú pháp môi trường Compose](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/)
- Đường tích hợp BFF hiện tại dùng Docker `edge`. Container trên worktree TV2 phải có alias `student-bff`, `elearning-bff` hoặc `library-bff` và nghe cổng 8080. DNS Windows chỉ đưa trình duyệt đến gateway. [Alias và callback](API_CONTRACT.md#kết-nối-bff-với-gateway)

### Visualizer tĩnh (04A)

Từ root checkout có mã TV3, build design system và ứng dụng:

```powershell
npm --prefix shared/frontend-components ci
npm --prefix visualizer ci
npm --prefix visualizer run build
```

Gateway mount thư mục `visualizer/dist` chỉ đọc và phục vụ tại `https://visualizer.hust-sso.test`. Nếu bundle chưa có, trang gốc trả 503. Chỉ mount thư mục đầu ra Vite. Giữ bundle sinh ra ngoài Git.

Với TV1 và TV3 trong hai worktree cùng cấp, chạy từ root TV1 sau khi build ở TV3:

```powershell
$env:LAB_VISUALIZER_DIST = '../HUST-SSO-TV3/visualizer/dist'
docker compose up -d --no-deps --wait gateway
```

Khi tạo lại gateway ở cấu hình tách worktree, đặt lại biến mount trong shell đang chạy Compose. Checkout đã tích hợp dùng mount mặc định và cùng lệnh Compose. CSP của Visualizer chỉ cho phép kết nối tới ba origin RP. CORS credentials trên endpoint trạng thái vẫn do từng BFF quản lý.

### Audit xác thực (04B)

`python identity-provider/configure-audit.py --prepare` bổ sung duy nhất credential riêng của reader vào `.env` cục bộ đã được setup bảo vệ. Chạy bước này trước khi dựng realm mới. Realm duy trì sự kiện xác thực trong bảy ngày. Client `lab-audit-reader` chỉ bật service account, tắt Full Scope Allowed và chỉ ánh xạ `realm-management/view-events`. Keycloak 26.8.2 yêu cầu scope `kc-admin-api` để cấp audience đúng cho Admin REST. [Hướng dẫn Keycloak 26.8.2](https://www.keycloak.org/docs/26.8.2/upgrading/#admin-rest-api-now-enforces-an-audience-check)

Với realm đang có, chạy `python identity-provider/configure-audit.py --apply`. Lệnh dùng Keycloak CLI trong container để cập nhật cấu hình sự kiện và áp dụng ánh xạ cho reader riêng. Phép kiểm xác nhận HTTP 403 khi reader đọc danh sách user hoặc client. Credential và payload sự kiện không xuất ra terminal. Lệnh sử dụng realm và volume đang chạy, giữ lại secret của reader đã tồn tại. Nếu reader từng được chỉnh sửa thủ công, kiểm tra lại các flow và role đã cấp trước khi đưa vào sử dụng. Script thêm ánh xạ cần thiết và giữ các ánh xạ đã có.

Student BFF đọc sự kiện qua `https://idp.hust-sso.test:9443/admin/realms/hust-sso-lab/events`. Gateway giữ listener này trên mạng edge và giới hạn ở đường dẫn đọc sự kiện xác thực. Cổng host 443 không công khai Admin REST. Truyền secret riêng cho Student qua env file cục bộ khi chạy cấu hình Compose TV2.

Vai trò tích hợp `view-events` cũng cho phép đọc admin events, cấu hình sự kiện và tóm tắt realm khi gọi Keycloak trực tiếp, vì Keycloak 26.8.2 kiểm tra chung qua `requireViewEvents()` và FGAP v2 chưa hỗ trợ tài nguyên Events. ADR-012 cô lập `keycloak` trên mạng nội bộ `identity-gateway` nối với `gateway`. BFF trên `edge` dùng gateway `:443` cho OIDC và listener `:9443` cho audit. Listener audit chỉ cho phép `GET /admin/realms/hust-sso-lab/events`. Quyền ghi cấu hình hoặc xóa sự kiện yêu cầu `manage-events` không được cấp. [Mã nguồn kiểm tra quyền trong Keycloak 26.8.2](https://github.com/keycloak/keycloak/blob/26.8.2/services/src/main/java/org/keycloak/services/resources/admin/RealmAdminResource.java#L768-L1034)

### DNS và trust của Windows

Năm hostname chính thức là `idp.hust-sso.test`, `student.hust-sso.test`, `elearning.hust-sso.test`, `library.hust-sso.test` và `visualizer.hust-sso.test`. Trên Windows, cả năm trỏ tới `127.0.0.1`. Trong Docker, cả năm là alias của gateway trên mạng `edge`. Issuer và callback dùng cùng hostname HTTPS ở hai môi trường.

Nếu Windows chưa phân giải các tên này, xác nhận gateway đang publish `127.0.0.1:443`. Xin phê duyệt và dùng quyền Administrator qua UAC chính thức để sửa `%SystemRoot%\System32\drivers\etc\hosts`. Sao lưu bản gốc ở vị trí riêng của người dùng ngoài Git, ghi SHA-256 và đối chiếu bản sao trước khi sửa. Xem các entry hiện có và chỉ bổ sung những dòng còn thiếu. Nếu tên đã trỏ đến địa chỉ khác, xác minh nguồn ánh xạ trước khi thay đổi. Giữ các dòng và comment hiện có.

```text
# BEGIN HUST SSO Lab
127.0.0.1 idp.hust-sso.test
127.0.0.1 student.hust-sso.test
127.0.0.1 elearning.hust-sso.test
127.0.0.1 library.hust-sso.test
127.0.0.1 visualizer.hust-sso.test
# END HUST SSO Lab
```

Kiểm tra từng tên bằng `[System.Net.Dns]::GetHostAddresses('<hostname>')` và kiểm tra TCP 443. Dùng OpenSSL để đối chiếu chuỗi chứng chỉ gateway và fingerprint SHA-256 của CA công khai `secrets/tls/lab-ca.crt`. Xem ACL của khóa ký bằng `Get-Acl -LiteralPath .\secrets\tls\lab-ca.key`. Nếu khóa có quyền đọc hoặc sửa quá rộng, dừng cài trust và xử lý việc bảo vệ và thay CA trước khi đánh giá lại.

Trước khi nhập CA, trình đường dẫn, fingerprint, phạm vi `Cert:\CurrentUser\Root` và rủi ro để người dùng xác nhận chứng chỉ cụ thể. Tin một CA gốc có hiệu lực với các chứng chỉ phù hợp do CA ký, kể cả ngoài các hostname lab. Sau khi xác nhận, chỉ nhập chứng chỉ công khai vào kho của người dùng hiện tại. Nếu đúng chứng chỉ đã tồn tại, ghi nhận và dùng lại. Lưu thumbprint và trạng thái có sẵn hay mới nhập để hoàn tác đúng mục. Mở Discovery và JWKS trong trình duyệt với phân giải và xác minh TLS mặc định. [URL Discovery](API_CONTRACT.md#bàn-giao-hạ-tầng-tv1-ở-02b)

### HTTPS và truststore Java

Smoke Node kiểm tra TLS của năm hostname, Discovery, issuer, JWKS, công bố PKCE và việc chặn route audit ở cổng host. Node dùng ánh xạ loopback và CA dự án trong từng request.

```powershell
node.exe infrastructure/check-https.cjs
```

Tạo truststore PKCS12 riêng từ CA công khai đã xác minh. Giữ tệp trong vùng cục bộ bị ignore và nhập passphrase ở prompt. Mục `hust-sso-lab` phải là `trustedCertEntry`.

```powershell
keytool -importcert -alias hust-sso-lab -file secrets/tls/lab-ca.crt -keystore secrets/tls/rp-truststore.p12 -storetype PKCS12
keytool -list -keystore secrets/tls/rp-truststore.p12 -storetype PKCS12
java infrastructure/CheckJavaHttps.java secrets/tls/rp-truststore.p12
```

Nếu DNS Windows còn chờ phê duyệt, đặt `-Djdk.net.hosts.file=<đường-dẫn>` trước tên tệp Java khi chạy smoke. Tệp ánh xạ riêng của JVM chỉ cần dòng `127.0.0.1 idp.hust-sso.test`. Smoke nhận passphrase từ prompt hoặc biến tiến trình `LAB_TRUSTSTORE_PASSWORD`. Keycloak đã mount CA công khai để gọi HTTPS nội bộ.

TV2 dùng Temurin 21 cho 03B. Cấu hình đường dẫn và passphrase của truststore từ môi trường cục bộ. Khi dùng Spring Boot SSL bundle, khai báo các thuộc tính `location`, `type` (PKCS12) và `password` dưới `spring.ssl.bundle.jks.<tên-bundle>.truststore`. Áp dụng trust này cho các HTTP client thực hiện Discovery, gọi token, lấy JWKS và đọc audit khi tích hợp. Giữ xác minh hostname ở mọi kết nối. [Spring Boot SSL bundles](https://docs.spring.io/spring-boot/4.1/reference/features/ssl.html)

### Chuẩn bị xoay vòng TLS

1. Chạy `powershell.exe -NoProfile -File .\infrastructure\setup-local.ps1 -PrepareRotation` bằng tài khoản vận hành. Tham số này tạo hoặc kiểm tra `secrets/tls-next/` và giữ nguyên bộ TLS đang phục vụ và `.env`. Trên máy khác, dùng setup thông thường để tạo bộ đầu tiên. Dùng `Get-Acl` kiểm tra thư mục và hai khóa trước khi chấp thuận CA.
2. Kiểm tra Nginx đọc được hai mount chỉ đọc cho gateway cert/key. Chỉ mount CA công khai vào Keycloak. Lưu bản sao rollback và DACL cũ trong thư mục riêng được bảo vệ. Sau khi phê duyệt thay đổi ACL nếu cần, chuyển bộ mới vào `secrets/tls/` và kiểm tra lại bind mounts. Nếu Docker vẫn giữ mount hoặc trust cũ, recreate đúng service cần nạp lại.
3. Sau khi bật bộ mới, tạo PKCS12 mới từ CA mới theo hướng dẫn bên trên. Dùng đường dẫn PKCS12 mới hoặc sao lưu bản cũ rồi đổi cấu hình runtime sang bản mới. Xác minh Discovery bằng Java với hostname chính thức. Xin xác nhận trực tiếp fingerprint trước khi nhập CA vào Current User.
4. Nếu cần rollback, phục hồi bộ gồm CA công khai, chứng chỉ và hai khóa từ bản sao đã bảo vệ rồi nạp lại đúng các service đã đổi. Chỉ dùng bộ cũ để phục hồi runtime lab tạm thời. Sau khi bộ mới hoạt động ổn định, xử lý khóa cũ trong thư mục cách ly theo quyết định của người vận hành. [Hoàn tác DNS và trust](#hoàn-tác-dns-và-trust)

#### Kiểm tra bind mount sau rotation và rollback

Từ root TV1, lấy container ID bằng `docker --context desktop-linux compose ps -q <service>` và đọc mount bằng `docker --context desktop-linux inspect --format '{{json .Mounts}}' <id>`. Đối chiếu từng trường `Source`, `Destination` và `RW`. Chuẩn hóa `Source` Windows bằng cách đổi `\` thành `/`, chuẩn hóa ký tự ổ đĩa và so sánh không phân biệt hoa thường với đường dẫn tuyệt đối từ root TV1. Nếu Docker Desktop trả đường dẫn theo VM, đối chiếu ánh xạ ổ đĩa của Docker trước khi so sánh. Ví dụ, `/run/desktop/mnt/host/d/...` tương ứng với `D:/...`. So sánh toàn bộ đường dẫn đã chuẩn hóa vì cùng tên tệp có thể xuất hiện trong bộ rollback.

| Service | Source từ root TV1 | Destination | RW |
| --- | --- | --- | --- |
| `gateway` | `secrets/tls/gateway.crt` | `/etc/nginx/tls/gateway.crt` | `false` |
| `gateway` | `secrets/tls/gateway.key` | `/etc/nginx/tls/gateway.key` | `false` |
| `keycloak` | `secrets/tls/lab-ca.crt` | `/opt/keycloak/conf/lab-ca.crt` | `false` |

Rà tất cả mount của ba service để xác nhận runtime không nhận khóa ký CA, thư mục `secrets/`, bộ ứng viên, bản sao rollback, PKCS12 hoặc DPAPI. Đối chiếu SHA-256 của cert/key gateway và CA công khai giữa file local và đích mount mà không in nội dung khóa. Sau khi chuyển bộ, kiểm `nginx -t`, certificate phục vụ thực tế, năm SAN, health, Discovery, JWKS và HTTPS Java bằng PKCS12 tương ứng. Sau rollback, lặp lại cùng phép kiểm trên bộ được phục hồi và xác nhận dịch vụ sử dụng đúng bộ đó.

Giữ bản sao rollback cho đến khi bộ mới qua các kiểm tra runtime, máy tích hợp đã cập nhật trust và người vận hành chấp thuận kết thúc thời gian rollback. Sau mốc này, kiểm kê cả bản sao và vật liệu gốc trong vùng cách ly. Xác nhận các bản không còn được mount hoặc dùng để khôi phục. Xin phép riêng trước khi gỡ từng bản sao khóa cũ đã liệt kê. Sau khi xử lý, kiểm tra lại các đường dẫn đã duyệt và ghi nhận kết quả. Quy trình gỡ CA công khai đã nhập nằm ở mục [Hoàn tác DNS và trust](#hoàn-tác-dns-và-trust).

### Kết quả 02B-FIX2

- UAC được dùng cho một tiến trình chỉ đổi DACL của chín đối tượng TLS cũ. Owner của từng đối tượng giữ nguyên. Bản sao rollback và vật liệu gốc đã cách ly trong `secrets/tls-rollback-02b-fix2/` với ACL bảo vệ.
- Bộ mới đã đưa vào `secrets/tls/`. Thư mục chặn kế thừa và hai khóa tại vị trí cuối chỉ cấp truy cập cho tài khoản vận hành và `SYSTEM`. Gateway mount read-only chứng chỉ và khóa gateway. Keycloak mount read-only CA công khai mới. Khóa ký CA nằm ngoài runtime.
- Recreate gateway và Keycloak để nạp lại bind mount và trust khởi động. PostgreSQL giữ container và thời điểm khởi động. Năm kết nối HTTPS qua DNS Windows khớp chứng chỉ gateway mới. Nginx, Discovery, JWKS, issuer, Node, Java 17 với PKCS12 mới và HTTPS nội bộ Docker đều đạt. Ba container healthy.
- PKCS12 mới và passphrase DPAPI nằm trong thư mục TLS bảo vệ trên máy vận hành. Người vận hành có thể tạo PKCS12 riêng từ CA công khai bằng quy trình trên khi bàn giao sang máy khác.
- Sau khi người dùng xác nhận SHA-256 `B3EB2BE7745E2CD71092E0FC9A3BD242ED84195B182E1C90ED11042747E1BC2B`, đã nhập đúng một CA công khai vào `Cert:\CurrentUser\Root`. Thumbprint mới thêm là `CDA04D9EF68CFB74FD7E7BB748D25710CF56BBD2`. Các mục khác và `LocalMachine\Root` giữ nguyên. CA cũ vắng mặt ở cả hai kho.
- Chrome headless dùng cấu hình DNS và TLS mặc định. Cả năm kết nối tới loopback đều báo `secure` qua TLS 1.3. Root IdP trả 404, Student/E-Learning/Library trả 502 và Visualizer trả 503. Discovery và JWKS đều trả 200 trong Chrome và trong Docker. Trong Chrome, issuer khớp URL đã thống nhất và JWKS có khóa công khai. Java với PKCS12 riêng trả 200 qua TLS 1.3. Cả ba container healthy.
- Nghiệm thu hạ tầng `02B-FIX2` đạt. Blocker Windows DNS và browser trust ghi trong 02B và 02B-FIX đã được xử lý. TC01–TC29 vẫn `NOT RUN`.

## Smoke check ngày 05/12/2026

| Kiểm tra | Kết quả quan sát |
| --- | --- |
| Compose, PostgreSQL, Keycloak và gateway | `compose config --quiet` và `nginx -t` thành công. Ba container báo `healthy`, host chỉ publish gateway trên `127.0.0.1:443` cho project này. Ba image đã pin digest trong Compose. |
| HTTPS và OIDC | CA riêng xác minh được kết nối tới hostname qua ánh xạ loopback. Discovery trả đúng issuer, endpoint auth/token/logout và JWKS. Metadata công bố `S256`. Gateway trả 404 cho đường dẫn Admin REST phía host, Visualizer trả 503 trong lúc chờ ứng dụng. |
| Dữ liệu realm | Import lần đầu thành công. Khi tạo lại container với cùng volume, Keycloak tìm thấy realm và bỏ qua import. |
| Đối chiếu bằng Admin CLI | Xác nhận ba client confidential, redirect exact, PKCE S256, audience mapper, cấu hình Back-Channel Logout và ba fixture được gán đúng role. Teacher và Admin có `CONFIGURE_TOTP`. Kiểm chính sách TTL, sự kiện và refresh rotation ở realm. |
| Trust của trình duyệt và Java | Chờ cấu hình DNS/trust theo từng máy và quyền người dùng. Smoke check chỉ dùng CA tường minh cho kết nối của Node. |

Các quan sát trên là kiểm chứng hạ tầng 02A. Luồng code + PKCE với RP, SSO/SLO, refresh, đăng ký/kiểm TOTP và quyền audit đi qua các mốc tích hợp tiếp theo. 29 test case giữ `NOT RUN`.

## Kết quả 02B ngày 05/12/2026

| Kiểm tra | Kết quả quan sát |
| --- | --- |
| Compose và cổng | `compose config --quiet`, `nginx -t` và `pg_isready` thành công. Ba container `healthy`. Gateway publish duy nhất `127.0.0.1:443`. Mạng `identity-data` là internal. |
| Docker DNS và HTTPS | Năm alias trỏ gateway `172.31.253.10`. Gateway phân giải `keycloak` và Keycloak phân giải `postgres`. Qua TLS có xác minh CA/hostname, Discovery trả HTTP 200 và audit nội bộ chưa xác thực trả HTTP 401. |
| Chứng chỉ và endpoint host | OpenSSL xác minh chuỗi CA và cả năm SAN. Leaf có hạn đến 04/03/2027 UTC, CA đến 04/12/2027 UTC. Node xác minh TLS cho năm tên, Discovery, issuer, JWKS, công bố `S256` và audit host trả HTTP 404. |
| Windows và Chrome | Windows chưa có ánh xạ năm tên và chưa tin CA. Chrome headless báo `ERR_NAME_NOT_RESOLVED`. Với ánh xạ riêng của tiến trình, Chrome báo `ERR_CERT_AUTHORITY_INVALID`. Người dùng chọn giữ nguyên Windows hosts và trust store. |
| Java và chạy lại setup | Temurin 17.0.21.1 nhận HTTP 200 qua TLS 1.3 bằng PKCS12 tạm với một CA công khai và ánh xạ riêng cho JVM. JDK 21 cho 03B chưa xác minh tại máy này. Hai lần chạy lại setup giữ nguyên SHA-256 của `.env` và bốn tệp TLS. |
| Realm và ứng dụng | Các trường đã kiểm tra của realm và ba client khớp JSON. Login qua BFF, MFA, SSO/SLO và dữ liệu Visualizer chờ tích hợp. |

## Kết quả 02B-FIX ngày 05/12/2026

Người dùng chọn phương án A để cấu hình Windows hosts và xem xét nhập CA vào Current User. Tiến trình Administrator thêm đúng khối năm tên lab. Bản sao lưu ở `%LOCALAPPDATA%\HUST-SSO-Lab\02B-FIX\hosts-before.bak`. Đối chiếu byte xác nhận tệp hosts mới bằng bản sao cộng đúng khối lab.

| Kiểm tra | Kết quả quan sát |
| --- | --- |
| Windows resolver và TCP | Cả năm tên phân giải duy nhất về `127.0.0.1` và kết nối TCP 443. |
| Trust Windows | CA công khai khớp chuỗi gateway. Khóa ký thừa hưởng quyền đọc của `BUILTIN\Users` và quyền sửa của `Authenticated Users`. Bước nhập dừng tại kiểm tra quyền khóa. CA vắng mặt ở cả Current User và Local Machine Root. |
| Chrome | Chrome headless với DNS và TLS mặc định báo `ERR_CERT_AUTHORITY_INVALID` ở cả năm origin, Discovery và JWKS. Chrome dừng trước khi nhận HTTP. |
| HTTPS với CA riêng của tiến trình | Node dùng DNS Windows và xác minh CA, hostname và chứng chỉ gateway đang phục vụ. Discovery/JWKS trả 200, issuer khớp. Root IdP trả 404. Ba RP trả 502 và Visualizer trả 503. |
| Regression Java và Docker | Java 17 dùng DNS Windows và PKCS12 tạm, nhận HTTP 200 qua TLS 1.3. Compose và Nginx đạt kiểm tra cấu hình. Ba container vẫn healthy và giữ nguyên thời điểm khởi động. |

### Hoàn tác DNS và trust

1. Mở hosts bằng trình chỉnh sửa chạy với quyền Administrator. Xác định khối giữa `# BEGIN HUST SSO Lab` và `# END HUST SSO Lab`. Chỉ gỡ marker và các dòng năm tên được thêm trong lần setup. Nếu khối đã được chỉnh sửa thêm, đối chiếu bản sao lưu và giữ các entry khác. Dùng bản sao để đối chiếu từng dòng, giữ lại các sửa đổi phát sinh sau setup.
2. Kiểm tra lại cả năm tên bằng resolver Windows và xác nhận các entry ngoài lab vẫn hiện diện. Giữ bản sao lưu trong hồ sơ cục bộ.
3. Trên máy TV1, mở `certmgr.msc` bằng cùng tài khoản đã nhập CA. Trong **Trusted Root Certification Authorities → Certificates** của Current User, kiểm tra Subject `HUST SSO Lab Local CA` và gỡ đúng mục có thumbprint `CDA04D9EF68CFB74FD7E7BB748D25710CF56BBD2`. Xác nhận `Test-Path -LiteralPath 'Cert:\CurrentUser\Root\CDA04D9EF68CFB74FD7E7BB748D25710CF56BBD2'` trả `False`. Giữ nguyên Local Machine và các mục khác. Trên máy khác, chỉ gỡ chứng chỉ được ghi nhận là mới thêm tại máy đó, theo thumbprint đã lưu.

## Giao diện xác thực Modern Keio

Keycloak 26.8.2 nạp theme `hust-modern-keio` từ bind mount chỉ đọc. Theme kế thừa `keycloak.v2`. Layout, bản dịch và font Be Vietnam Pro đi cùng repository. Realm import mới chọn theme này, bật `vi` và `en`, và đặt `vi` làm mặc định. Keycloak vẫn ưu tiên lựa chọn ngôn ngữ phù hợp mà người dùng hoặc trình duyệt đã đặt.

Với realm đã tồn tại, chạy `docker compose up -d --no-deps --wait keycloak` để bổ sung mount. Trong Keycloak Admin Console, chọn realm `hust-sso-lab`, đặt **Login theme** thành `hust-modern-keio`, bật **Internationalization**, chọn **Supported locales** là `vi` và `en`, rồi đặt **Default locale** thành `vi`. Nếu dùng Admin CLI đã xác thực, cập nhật đúng bốn trường bằng:

```sh
kcadm.sh update realms/hust-sso-lab -n -s loginTheme=hust-modern-keio \
  -s internationalizationEnabled=true -s 'supportedLocales=["vi","en"]' -s defaultLocale=vi
```

Ghi lại bốn giá trị hiện tại trước khi áp dụng. Để hoàn tác giao diện trên realm đang chạy, khôi phục bốn giá trị đó trong Admin Console. Khi cập nhật tài nguyên đã được cache, đổi tên tệp CSS trong `theme.properties` hoặc tạo lại riêng container Keycloak để loại cache trong container. Sau đó kiểm tra Discovery và đăng nhập từ Student Portal. Giữ nguyên volume PostgreSQL và các cấu hình đăng nhập khác.

Chạy `python identity-provider/tests/check-login-theme.py` để kiểm wiring, locale và tài nguyên địa phương. Khi nâng cấp Keycloak, dùng thêm `--parent-jar <đường-dẫn-jar-theme>` để đối chiếu shared layout với phiên bản upstream. Giấy phép Apache 2.0 của template và SIL OFL của font được lưu cùng theme.

## Kế hoạch lịch sử 02B trước tích hợp

1. TV1 và TV2 đối chiếu URI, truststore Java, mapper role/audience và luồng Authorization Code + PKCE khi có Student BFF. Tiếp tục đo và đối chiếu MFA, refresh và callback SLO.
2. Hoàn thiện service account audit chỉ đọc, kiểm giới hạn Admin REST từ Student BFF trước khi TV3 tích hợp.
3. Chạy toàn bộ `TC27` từ môi trường sạch, gồm restart và đối chiếu volume theo kế hoạch. [Công nghệ](TECH_STACK.md) · [Kế hoạch test](TEST_PLAN.md).

Image PostgreSQL hiện dùng role bootstrap `keycloak` do image tạo cho database lab. Role này có quyền superuser trong instance database cô lập. Việc tách role khởi tạo và role chạy Keycloak cần được xem xét trước khi mở rộng lab hoặc dùng ngoài máy cục bộ.
