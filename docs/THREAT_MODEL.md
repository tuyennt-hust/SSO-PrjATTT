# Threat Model theo STRIDE

**Trạng thái:** Mô hình sơ bộ Phase 0. Phạm vi là lab cục bộ với ba RP, Keycloak, gateway, database, Visualizer và quá trình xuất minh chứng. Các kiểm soát và mức rủi ro là đánh giá thiết kế.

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
    RP <-->|F5 · Code exchange, JWKS và refresh qua gateway| IdP
    IdP -->|F6 · Back-channel Logout Token qua gateway| RP
    RP <-->|F7 · Phiên, token và sid| Sessions
    IdP <-->|F8 · Realm, user, session và audit| DB
    Viz <-->|F9 · CORS status và audit đã lọc qua gateway| Edge
    RP -->|F10 · Metadata và log đã lọc| Filter
    Filter --> Evidence
    RP -->|F11 · Student BFF đọc user events| IdP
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

Docker host, trình duyệt, CA lab và gateway là thành phần có mức tin cậy cao. Edge TLS để HTTP ở đoạn mạng nội bộ lab. IdP và gateway là điểm lỗi tập trung. Callback có thể thất bại và access token JWT có thể còn hạn. XSS trên origin RP vẫn có thể thao tác với quyền phiên browser, nên cần giới hạn script và đường dẫn nhập liệu khi triển khai. Rà soát lại tại cuối ngày 4 và ngày 6, đối chiếu với cấu hình, luồng thực tế và số liệu. [Phân tích bảo mật](SECURITY_ANALYSIS.md).
