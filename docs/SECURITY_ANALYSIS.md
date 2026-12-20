# Phân tích bảo mật kỹ thuật · 05A-FINAL

Phạm vi là ba RP tại `be5dfc4`. [STRIDE](THREAT_MODEL.md) mô tả tài sản và biên tin cậy. [Sổ kết quả](TEST_RESULTS.md) quyết định trạng thái từng ca. Kết quả một thành phần chỉ áp dụng cho đường xử lý đã đo.

## Cách đọc bằng chứng

- **F** gồm [05A1](../tests/functional/05A1-20261219T070759Z.md) và [bổ sung](../tests/functional/05A1-FOLLOWUP-20261219T073202Z.md).
- **S** gồm [05A2A](../tests/security/05A2A-20261219T085326Z.md) và [FINISH](../tests/security/05A2A-FINISH-20261219T142153Z.md).
- **N** là mục 05A-FINAL trong sổ kết quả. **C** là [bộ đo 04C](../experiments/results/cookie-isolation/summary.json).
- Tên lớp Java bên dưới thuộc [backend-core](../shared/backend-core/src/main/java/com/hust/sso/core/). Đường dẫn cấu hình gồm [realm](../identity-provider/realm/hust-sso-lab-realm.json), [gateway](../infrastructure/nginx/hosts.conf), [IdP](../docker-compose.yml) và [RP](../applications/docker-compose.apps.yml).

## Kiểm soát, phép đo và giới hạn

| Mối đe dọa | Điểm thực thi | Phạm vi chứng minh | Rủi ro tồn dư |
| --- | --- | --- | --- |
| TM-03 · Code flow | security/LabSecurityConfiguration bật PKCE, realm giới hạn URI và S256. BFF đổi code phía máy chủ | F TC01–03 quan sát đăng nhập và SSO, S TC10 kiểm URI, N TC18 kiểm yêu cầu S256 trong MockMvc | Chưa quan sát IdP thật từ chối verifier sai trong cùng chuỗi với kho phiên |
| TM-03 · Ràng buộc | security/LabAuthorizationRequests giữ transaction theo phiên, kiểm state, tiêu thụ một lần và hạn 120 s. Spring OIDC đối chiếu nonce | S TC18 dùng đồng hồ và provider với decoder giả lập. N kiểm sai state tới API Student | Provider giả lập không chứng minh mọi nhánh callback xuyên hệ thống |
| TM-01 · JWT | LabSecurityConfiguration dùng JWKS, issuer và validator ID Token theo registration. Access Token phải khớp subject, audience và azp | S TC06–08 kiểm chữ ký, thời hạn, audience bằng fixture. TC25 kiểm tính liên tục danh tính | Kết quả offline phụ thuộc đồng hồ và khóa tin cậy. ID Token không cấp quyền API |
| TM-06/09 · BFF | session/LabSessionStore giữ trạng thái riêng từng tiến trình. Cookie host-only, Secure, HttpOnly, SameSite. Gateway lọc cookie theo RP | F TC05/13/15, S TC19 và [hồi quy cookie](../experiments/results/cookie-isolation-regression.json) | Restart BFF có thể mất phiên. XSS cùng origin vẫn gửi được hành động trong phiên |
| TM-04 · CSRF | LabSecurityConfiguration dùng CSRF theo phiên. web/LabSessionController kiểm Origin và state khi quay về. Back-channel xác thực riêng | S TC17/21, F TC16 phân biệt logout cục bộ | CORS chỉ kiểm soát quyền đọc của browser. Phải giữ kiểm tra POST ở backend |
| TM-09 · RBAC | security/LabRoleMapper và kiểm tra quyền phía API từng RP | F TC09/22 kiểm role và tác vụ, N kiểm API ẩn danh | Ma trận role đã đo không bao phủ route bổ sung sau này |
| TM-02 · MFA | Realm quy định giới hạn lỗi và TOTP. IdP xử lý bước xác thực trước khi phát code | F TC04 có LOGIN_ERROR. S TC11 có OTP lỗi rồi login thành công | Thiếu quan sát ngưỡng thực và trạng thái RP ngay sau lỗi trong profile sạch cùng lượt |
| TM-04/05/10 · SSO và SLO | LabSessionController hủy phiên cục bộ. security/LabBackChannelLogoutService xác minh Logout Token và liên kết sid | F TC02/03/12/16, S TC21. [04C](../experiments/results/logout_and_offline_jwt.json) ghi API 401 trong khi fixture JWT riêng còn hạn được chấp nhận, fixture hết hạn bị từ chối. N TC26 tách từng RP | Xóa phiên tại IdP không tự thu hồi JWT offline. Fixture không phải token của phiên đã hủy |
| TM-08 · Refresh | security/LabEffectiveSessionFilter kiểm hạn, refresh và xác minh lại danh tính trước khi lưu. Đọc trạng thái không gia hạn phiên | S TC20/25 kiểm lifecycle, N TC14 đối chiếu [outage](../experiments/results/outage_retry.json) | Mất IdP chặn login và refresh. Một lần phục hồi không chứng minh mọi lỗi mạng lúc xoay refresh token |
| TM-05/09 · Audit | security/LabAuditController yêu cầu ADMIN qua LabSecurityConfiguration, dùng reader và lọc bốn loại sự kiện. Nginx 9443 chỉ cho GET đường dẫn events | S TC28 kiểm quyền và bộ lọc. N TC27 kiểm route và lưu trữ | Quyền view-events rộng hơn API công bố. Không dùng audit lọc để suy ra mọi callback đã đến |
| TM-06 · Visualizer | security/LabProbeController, LabProbeTransactions và [idp-data.ts](../visualizer/src/idp-data.ts) tách probe khỏi đăng nhập, kiểm cấu trúc dữ liệu. CORS giới hạn origin | F TC23, S TC24/28 kiểm phản hồi và metadata | Trạng thái tại thời điểm đọc có thể lỗi thời. Phân biệt dữ liệu mock, kết quả probe và phiên nghiệp vụ |
| TM-07/08 · Vận hành | Compose cô lập DB, TLS dừng tại gateway. Script setup-local giới hạn quyền file | N TC27 trên môi trường riêng. Kiểm tra Git là kiểm tra tĩnh | HTTP nội bộ và quyền Docker thuộc biên tin cậy. Ignore rule không ngăn IDE gửi nội dung tệp |

## ADR-012 và bí mật vận hành

Theo [ADR-012](ARCHITECTURE_DECISIONS.md), RP chỉ ở edge, Keycloak ở identity-gateway và identity-data. Gateway giữ hai đường truy cập 443 và 9443. Kiểm tra trực tiếp trên IdP thử nghiệm xác nhận reader đọc được cả admin-events và events/config, nhưng đọc users và clients trả 403. Từ edge, admin-events trả 404. Do đó cô lập mạng và allowlist là một phần của kiểm soát quyền. Nếu gateway hoặc Keycloak mất tính toàn vẹn thì giới hạn này không còn bảo đảm.

Sự cố IDE còn mở. Phạm vi gồm LAB_ADMIN_PASSWORD, LAB_STUDENT_CLIENT_SECRET, LAB_ELEARNING_CLIENT_SECRET và khả năng lộ một phần LAB_DB_PASSWORD. Chưa có bằng chứng đưa các giá trị đó vào Git từ kiểm tra PREP. Chưa xoay hoặc thu hồi phiên. Trước khi thay đổi cần phê duyệt bảo trì, kiểm chứng khả năng phục hồi DB và đường quản trị độc lập, đồng bộ credential đã lưu với từng dịch vụ, xác minh audit, MFA và phiên sau thay đổi.

## Đánh đổi đo được

C và N TC29 dùng sáu cặp Student password-only. Tổng số lần gửi mật khẩu trung vị giảm từ 3 xuống 1. Trung vị tổng thời gian xác thực tăng từ 548,65 lên 735,22 ms, truy cập tăng từ 1.145,38 lên 1.370,22 ms. Trung vị hiệu truy cập từng cặp là +237,33 ms. Không lấy hiệu hai trung vị để thay số này. SSO giảm thao tác nhập lại nhưng phụ thuộc đường chuyển hướng và IdP. Cỡ mẫu nhỏ, warm-up, cache, tự động hóa và tài nguyên cùng host giới hạn khả năng suy rộng sang người dùng thật, MFA hay tải đồng thời.

## 05A-CLOSE · 20/12/2026 · bổ sung sau 05A-APP-FINAL

Kết quả dưới đây bổ sung lịch sử, không thay đổi lần đo 04C. Sáu cặp (36 quan sát) của 04C-COOKIE-FIX-20261219 được lưu trong 113234e, sau thay đổi hạ tầng cf50538, tích hợp ở 487292e. Đây là bản trước thay đổi giao diện và dữ liệu nghiệp vụ. Không có cơ sở xác nhận working tree lúc đo sạch tại một SHA duy nhất. Warm-up riêng, Student chỉ dùng mật khẩu, Chrome CDP, một máy, cỡ mẫu nhỏ. Không dùng thời gian cũ để mô tả bản hiện tại.

Hồ sơ hiển thị từng phụ thuộc tên đăng nhập có thể tái cấp. TV2 đã yêu cầu principal OIDC đã xác thực, vai trò chính STUDENT và cặp issuer/subject được ghim cục bộ. Tệp thiếu hoặc không khớp trả hồ sơ giả lập. Danh tính hiển thị không cấp vai trò, không thay đổi sub hoặc tên đăng nhập. Hai RP ngoài Student chỉ nhận trường tên cùng cặp ghim. Không ghi giá trị vào bằng chứng.

Đã phát hiện và tái hiện lỗi sau callback sai state. Callback đầu tiên bị từ chối, nhưng trang lỗi tự chuyển hướng sang một giao dịch mới và cookie SSO cho phép giao dịch mới thành công. Không có bằng chứng giao dịch sai vượt qua validator. TV2 chặn tự thử lại bằng phản hồi 401 no-store tại /login?error. Muốn tiếp tục phải chủ động về trang chủ.

**Sự cố IDE vẫn mở.** AP01–02 đã được duyệt có điều kiện trong khung bảo trì hiện tại. Chưa có bằng chứng phục hồi bản sao DB hoặc đường quản trị độc lập đã xác minh. Lần kiểm tra chỉ thấy một user trong master. Khởi động lại thành công với volume cũ không chứng minh khả năng restore. Chưa thay bí mật hay chủ động thu hồi phiên trên IdP chính. Việc thay BFF làm mất phiên bộ nhớ. Đối chiếu lại phạm vi tất cả biến được hiển thị trong IDE, gồm cả thư viện và audit nếu liên quan. Chỉ xoay sau khi thử khôi phục độc lập, kiểm số tài khoản và đăng ký MFA, đăng nhập quản trị dự phòng và có kế hoạch hoàn tác từng dịch vụ. Sau đó kiểm lại DB, discovery, code exchange từng RP, SLO, MFA và quyền audit. Không suy diễn rằng Git sạch đồng nghĩa bí mật chưa bị lộ.

Sau sửa, 05A-CLOSE-20261220 xác nhận TC04 khóa tạm đúng ngưỡng và phục hồi, TC11 lỗi OTP không tạo phiên, TC14 không đăng nhập được khi IdP ngừng hoạt động, TC18 cả bốn giao dịch lỗi đều kết thúc với API phiên 401. Không còn lỗi tự thử lại trong các ca đã chạy. Ma trận đạt 29 PASS nhưng chưa đủ điều kiện đóng sự cố credential.

## 05A-SECURE-20261220 · hoàn tất AP01–02

Ngày 20/12/2026 (UTC+7). Mục này cập nhật trạng thái hiện tại, giữ nguyên lịch sử 05A-CLOSE. Đã hoàn tất bảo trì đối với phạm vi credential hạ tầng đã xác định trong sự cố IDE.

**Khôi phục.** Trước thay đổi, sau khi lập đường quản trị dự phòng và sau rotation, đã tạo bản sao PostgreSQL 17 định dạng custom, bảo vệ bằng Windows DPAPI theo người dùng và ACL ngoài Git. Mỗi lần kiểm tra dùng một PostgreSQL riêng không mạng, dữ liệu trên tmpfs, không mount volume chính. pg_restore trong một transaction thành công. Đối chiếu toàn bộ nội dung 14 nhóm bảng định danh và cấu hình, số bảng (101), vai trò, đăng ký OTP, chỉ mục và pg_amcheck đạt. Công cụ đọc lại bản sao cuối đã chạy độc lập thành công. Bản sao logic cần tạo lại role PostgreSQL và database đích trước phục hồi. Không khôi phục đè, không thực hiện cutover hoặc thử mất máy.

**Quản trị.** Có phê duyệt riêng để tạo và giữ một quản trị viên dự phòng trong master realm. Đã xác thực bằng hai tài khoản riêng trên Keycloak chính và kiểm chứng quyền quản trị qua Admin REST trước khi đổi bí mật, sau đổi và sau khởi động lại. Số tài khoản master tăng 1 lên 2. Đã đổi mật khẩu quản trị hiện hữu qua API quản trị và kết thúc phiên của tài khoản này. Biến bootstrap chỉ phục vụ khởi tạo, được đồng bộ riêng. Không vô hiệu hóa quản trị viên cũ.

**Bảo trì.** Đã đổi mật khẩu role PostgreSQL, mật khẩu quản trị hiện hữu, bí mật ba BFF và client đọc audit. Đã kiểm tra kết nối TCP, giá trị cấu hình đang chạy khớp với bản mới, bốn client khớp phản hồi quản trị và không có thuộc tính lưu bí mật luân chuyển cũ. Tái tạo các container liên quan bằng Compose trên volume cũ. Phiên BFF trong bộ nhớ bị mất. Không thực hiện thu hồi hàng loạt mọi phiên người dùng tại IdP.

**Đối chiếu.** So với mốc ngay trước rotation, đối chiếu các hàng client chỉ thấy thay đổi bí mật và thời điểm sửa của đúng bốn client. Thay đổi user và credential chỉ thuộc quản trị viên cũ, gồm mốc hiệu lực phiên, phiên bản, dữ liệu và thời điểm đổi mật khẩu. Không thay đổi cấu hình realm, role mapping hoặc MFA của ứng dụng. Sau bảo trì có 2 realm, 17 client, 6 user gồm 4 ở realm ứng dụng, 9 ánh xạ vai trò người dùng, 2 đăng ký OTP, 5 credential mật khẩu. Các tệp hồ sơ học vụ cục bộ không đổi.

**Hồi quy.** Discovery và JWKS qua Chrome dùng trust mặc định trả 200. Đăng nhập Student và đăng nhập tương tác ADMIN ứng dụng thành công. ADMIN đã có OTP đăng ký. Không lưu dữ liệu nhập MFA. Ba RP nhận đúng vai trò, API audit trả 403 cho Student và 200 cho ADMIN. Cả hai lượt xác nhận SSO, phân quyền, đăng xuất cục bộ tại Student, SSO trở lại, SLO và Visualizer 1 → 3 → 0. Kiểm tra hồ sơ Student khớp cấu hình bằng đối chiếu trong bộ nhớ. 10/10 container chính healthy. Giữ nguyên 29 PASS của 05A-CLOSE.

**Rủi ro còn lại.** Việc thay thế bí mật không xóa được lịch sử IDE hoặc loại trừ việc sử dụng trước khi thay. Bản sao trước bảo trì chứa trạng thái cũ, phải tiếp tục bảo vệ và không dùng để khởi động lại tùy tiện. DPAPI phụ thuộc hồ sơ Windows và máy lưu bản sao. Chưa có bản escrow ngoài máy được kiểm chứng. Kiểm soát chặt quyền truy cập tài khoản dự phòng và không mở tệp bí mật trong ngữ cảnh chia sẻ.
