# Threat Model theo STRIDE

**Trạng thái:** 05A-FINAL tại be5dfc4. Phạm vi là lab cục bộ với ba RP, Keycloak, gateway, database, Visualizer và quá trình xuất minh chứng. Ma trận giữ ưu tiên thiết kế. Bảng đối chiếu bên dưới phân biệt triển khai và bằng chứng.

## Tài sản và tác nhân

| Tài sản | Nơi xử lý hoặc lưu | Mục tiêu bảo vệ |
| --- | --- | --- |
| Mật khẩu, mã và seed TOTP | Browser/thiết bị TOTP và Keycloak | Bí mật, đúng tài khoản, cách ly khỏi BFF |
| Code, verifier, `state`, `nonce` và cookie | Browser ở bước thích hợp, BFF, IdP | Ràng buộc giao dịch và chống đánh cắp, thay đổi hoặc dùng lại |
| ID/Access/Refresh/Logout Token, khóa ký | BFF và IdP. Khóa ký riêng tại Keycloak | Xác thực nguồn và mục đích, bảo mật token, giới hạn tuổi thọ |
| Client secret, credential DB/audit, TLS private key | Cấu hình cục bộ và đúng tiến trình sở hữu | Bí mật, quyền tối thiểu, thay được khi cần |
| Phiên, liên kết `sid`, role và fixture | Từng BFF, Keycloak, PostgreSQL của IdP | Cô lập phiên, bảo toàn quyền, thu hồi trạng thái đúng phạm vi |
| Audit, metadata và minh chứng | IdP/BFF, Visualizer, nơi lưu cục bộ | Khả năng đối chiếu, quyền đọc và lọc trước khi chia sẻ |

Tác nhân gồm người dùng giả lập với quyền khác nhau, quản trị viên lab, browser bên ngoài origin tin cậy, dịch vụ Compose, người có quyền máy host và người đọc minh chứng.

## DFD cấp 1

```mermaid
flowchart LR
    subgraph TB1[TB1 · Máy người dùng]
        Browser[Trình duyệt]
        OTP[Thiết bị TOTP]
        Viz[Visualizer trong browser]
    end
    Edge[HTTPS gateway]
    subgraph TB2[TB2 · Miền RP]
        RP[Ba BFF độc lập]
        Sessions[(Ba kho phiên và token riêng)]
    end
    subgraph TB3[TB3 · Định danh]
        IdP[Keycloak]
    end
    subgraph TB4[TB4 · Mạng dữ liệu]
        DB[(PostgreSQL)]
    end
    subgraph TB5[TB5 · Xuất bằng chứng]
        Filter[Chiếu metadata và rà soát]
        Evidence[(Minh chứng đã lọc)]
    end
    OTP -->|F1 · Người dùng nhập OTP| Browser
    Browser <-->|F2 · Code, cookie RP và nghiệp vụ qua TLS| Edge
    Edge <-->|F3 · Login, cookie IdP và redirect| IdP
    Edge <-->|F4 · BFF route trong mạng lab| RP
    RP <-->|F5 · TLS 443, code exchange, JWKS và refresh| Edge
    IdP -->|F6 · Back-channel qua TLS 443| Edge
    Edge -->|F6 · Callback nội bộ| RP
    RP <-->|F7 · Phiên, token và sid| Sessions
    IdP <-->|F8 · Realm, user, session và audit| DB
    Viz <-->|F9 · CORS status và audit đã lọc qua gateway| Edge
    RP -->|F10 · Metadata và log đã lọc| Filter
    Filter --> Evidence
    RP -->|F11 · Student BFF qua TLS 9443| Edge
    Edge -->|F11 · GET user events| IdP
```

TB1 đi qua gateway với TLS, cookie theo hostname và dữ liệu browser chưa được tin cậy mặc định. TB2 có thêm ranh giới logic và kho phiên riêng giữa ba RP. TB3 có credential và chính sách độc lập với RP. TB4 dành riêng cho kết nối database của IdP. TB5 là ranh giới chia sẻ bản ghi đã qua lọc, phía ngoài các kho bí mật. F3 gồm cả giao dịch đăng nhập và probe SSO có IdP cookie. F5, F6 và F11 đi qua route HTTPS nội bộ theo [kiến trúc](ARCHITECTURE.md).

## Ma trận STRIDE

| ID / Loại | Rủi ro và luồng | Ưu tiên ban đầu | Kiểm soát thiết kế | Kiểm chứng |
| --- | --- | --- | --- | --- |
| TM-01 / S | Nhầm issuer, chữ ký hoặc token phát cho RP khác ở F5/F6 | Cao | Issuer cố định, JWKS/thuật toán cho phép, audience và xác minh cho từng loại. `SEC-02`, `SEC-07` | TC06–TC08, TC21 |
| TM-02 / S | Danh tính bị dùng sai hoặc thử mật khẩu lặp lại tại F3 | Cao | Keycloak MFA, hạn chế thất bại đăng nhập, audit lỗi. `FR-09`, `SEC-09` | TC04, TC11, TC28 |
| TM-03 / T | Giao dịch callback, redirect, `state` hoặc verifier bị thay đổi ở F2/F5 | Cao | PKCE, nonce/state, allowlist URI và gateway kiểm soát forwarded headers. `SEC-01`, `SEC-03` | TC10, TC18, TC27 |
| TM-04 / T | Logout hoặc session action do origin khác kích hoạt ở F2/F6 | Cao | CSRF/Origin cho browser, Logout Token được xác minh cho back-channel, kiểm soát lặp. `SEC-05`, `SEC-07` | TC17, TC21 |
| TM-05 / R | Thiếu dấu vết phân biệt local logout, IdP logout và callback thất bại ở F6/F10 | Vừa | Timestamp UTC, nguồn, loại, kết quả và ID lần chạy đã lọc, liên kết giữa test và minh chứng. `FR-12`, `NFR-03` | TC12, TC26, TC28 |
| TM-06 / I | Rò token, PII, OTP hoặc credential qua UI, log hoặc bằng chứng ở F2/F9/F10 | Cao | Server-side token store, metadata allowlist, CORS, no-store, lọc log và rà soát export. `SEC-04`, `SEC-08` | TC19, TC24, TC28 |
| TM-07 / I | Bí mật bị lộ qua kho Git, cấu hình, môi trường hoặc database ở F7/F8/F11 | Cao | Vùng secret cục bộ, quyền tối thiểu, database mạng riêng, lọc export. `SEC-08`, `SEC-09` | TC24, TC27 |
| TM-08 / D | Mất IdP hoặc RP, callback hoặc refresh lỗi ở F5/F6 | Cao | Timeout hữu hạn, bootstrap/health checks, fail closed với token hết hạn, ghi propagation failure. `FR-13`, `SEC-09` | TC14, TC20, TC26 |
| TM-09 / E | Tăng quyền hoặc đọc dữ liệu RP khác ở F2/F7/F11 | Cao | Kiểm RBAC backend, kho phiên host-only, giới hạn audit service account. `SEC-04`, `SEC-06`, `SEC-08` | TC09, TC15, TC19, TC28 |
| TM-10 / E | JWT cũ vẫn được một validator offline chấp nhận sau logout ở F5 | Vừa | TTL ngắn và bảo vệ API theo phiên, đánh giá khác biệt giữa các lớp. `FR-07`, `FR-13` | TC12, TC26 |

## Rủi ro tồn dư và lần rà soát tiếp theo

Docker host, trình duyệt, CA lab và gateway là thành phần có mức tin cậy cao. Edge TLS để HTTP ở đoạn mạng nội bộ lab. IdP và gateway là điểm lỗi tập trung. Callback có thể thất bại và access token JWT có thể còn hạn. XSS trên origin RP vẫn có thể thao tác với quyền phiên browser, nên cần giới hạn script và đường dẫn nhập liệu khi triển khai. Rà soát lại khi thay đổi gateway, chính sách realm hoặc nơi lưu phiên. [Phân tích bảo mật](SECURITY_ANALYSIS.md).

## Đối chiếu sau triển khai · 05A-FINAL

F, S, N trỏ tới các lượt 05A1, 05A2A và 05A-FINAL trong [sổ nghiệm thu](TEST_RESULTS.md). [Phân tích chi tiết](SECURITY_ANALYSIS.md) liên kết từng lớp và cấu hình. S là giả mạo, T là sửa đổi, R là chối bỏ, I là lộ thông tin, D là từ chối dịch vụ, E là nâng quyền.

| ID | Điều kiện và hậu quả | Kiểm soát đã triển khai và bằng chứng | Rủi ro còn lại |
| --- | --- | --- | --- |
| TM-01 | Token không đúng nguồn hoặc đích có thể gắn nhầm danh tính | JWKS, issuer, hạn và binding theo RP. S TC06–08/21 | Đồng hồ, truststore và phân phối khóa phải tin cậy |
| TM-02 | Lộ mật khẩu hoặc đăng nhập lỗi liên tiếp gây chiếm dụng hay khóa tài khoản | Policy realm, TOTP, LOGIN_ERROR. F/S TC04/11/28 | TC04/11 còn thiếu bằng chứng cùng lượt. Lộ credential quản trị có thể ảnh hưởng cả realm |
| TM-03 | Phản hồi không thuộc giao dịch có thể gắn sai phiên | URI cố định, PKCE S256, state, nonce, TTL. S TC10/18 và N TC18 | Chưa khép kín nhánh verifier thật |
| TM-04 | Browser gửi cookie tự động hoặc thông báo lặp làm mất phiên ngoài ý muốn | Kiểm Origin, CSRF và Logout Token theo sid. S TC17/21 | Script cùng origin vẫn có quyền phiên |
| TM-05 | Thiếu dấu thời gian hoặc nguồn khiến không xác định được RP đã nhận SLO | Audit lọc của Student, đối chiếu HTTP riêng từng RP. F TC12, S TC28, N TC26 | Bản ghi lọc không phải nhật ký bất biến |
| TM-06 | Dữ liệu từ IdP đi qua browser hoặc export gây lộ thông tin | Token giữ trong BFF, CORS, no-store, allowlist metadata. S TC19/24/28 | Không kiểm soát được mọi ảnh, tiện ích IDE và log bên ngoài |
| TM-07 | Máy host có thể đọc cấu hình hoặc nội dung đã chọn, làm lộ quyền DB và client | ACL, Git/Docker ignore, mạng DB riêng. N TC27 và đánh giá PREP | Đã có sự cố IDE, AP01–02 đang hoãn |
| TM-08 | Mất IdP hoặc một callback làm gián đoạn refresh hay kéo dài phiên | Timeout, kiểm hạn, xử lý từ chối refresh. S TC20, N TC14/26 | Gateway và IdP vẫn là điểm lỗi tập trung |
| TM-09 | Tài khoản sai role hoặc reader quá quyền có thể xem dữ liệu khác phạm vi | RBAC, kho phiên riêng, ADR-012 và allowlist tại 9443. F TC09/15/22, S TC28, N TC27 | Keycloak hoặc gateway bị chiếm quyền có thể vô hiệu hóa biên lọc |
| TM-10 | Validator chỉ dựa trên JWT có thể chấp nhận token sau SLO | Phiên BFF được kiểm riêng, JWT có hạn. F TC12, N TC26 | Validator ngoại tuyến không biết việc hủy phiên trước exp |

Baseline dùng ba xác thực riêng trong profile thực nghiệm. Không đưa credential baseline vào F3. F5 qua Edge tiếp tục tới IdP bằng tuyến realm của F3. F11 chỉ dành cho Student BFF. F10 là bước lọc trước khi đưa dữ liệu ra khỏi vùng cục bộ, không phải kênh gửi log thô từ browser.

## 05A-CLOSE · cập nhật rủi ro sau đối chiếu 20/12/2026

- TM-02. AP01–02 được duyệt với điều kiện khôi phục. Rủi ro lộ credential qua ngữ cảnh IDE còn mở. Không ghi giá trị vào báo cáo. Kiểm thử MFA trên fixture riêng đã quan sát RP 401 sau OTP lỗi, đăng nhập thành công sau OTP đúng ở cùng profile sạch.
- TM-03. Sau callback bị từ chối, chuyển hướng tự động từ trang lỗi từng khởi tạo giao dịch SSO khác. TV2 trả 401 tại trang lỗi, không tự đăng nhập lại. Đối chiếu bằng chứng TC18 trong TEST_RESULTS của TV3.
- Tái cấp tên đăng nhập có thể dẫn tới lộ hồ sơ cục bộ. TV2 ràng buộc đồng thời issuer, subject, vai trò chính và principal OIDC đã xác thực. Kiểm thử âm với subject/issuer khác, vai trò khác và trạng thái chưa xác thực. Khi cấp lại tài khoản phải kiểm chứng định danh mới trước khi cập nhật ghim.
- Khi IdP thử nghiệm ngừng hoạt động, trình duyệt sạch không đăng nhập được. Rủi ro phụ thuộc IdP vẫn tồn tại. Thời gian đo lịch sử trước nâng cấp không phải SLO hiệu năng cho giao diện hiện tại.

## 05A-SECURE-20261220 · cập nhật TM-02

Đã hoàn tất AP01–02 sau khi khôi phục độc lập dữ liệu và xác minh quản trị viên dự phòng được duyệt. Đã thay thế hai mật khẩu hạ tầng và bốn bí mật client, kiểm tra quyền audit, OTP đã đăng ký và phiên đăng nhập trên hệ thống chính. Xem SECURITY_ANALYSIS mục 05A-SECURE-20261220. Mục rủi ro ở 05A-CLOSE là lịch sử trước bảo trì.

Giữ quản trị viên dự phòng làm đường khôi phục có kiểm soát. Rủi ro tồn dư gồm lộ hồ sơ Windows, phụ thuộc máy lưu trữ, bản sao lưu chứa trạng thái bí mật cũ và lịch sử hội thoại IDE. Không chia sẻ tệp cấu hình, bản sao hoặc vật liệu khôi phục. Khi phục hồi từ mốc cũ cần kiểm tra lại quyền, thay bí mật cũ và vô hiệu hóa phiên không còn tin cậy trước khi mở dịch vụ.
