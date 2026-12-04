# Luồng xác thực, đăng xuất và vòng đời phiên

**Trạng thái:** Thiết kế Phase 0. Ký hiệu RP chỉ BFF của ứng dụng. Các giá trị dưới đây là cấu hình đề xuất.

## 1. Đăng nhập lần đầu

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant B as Browser
    participant R as Student BFF
    participant K as Keycloak
    U->>B: Mở Student Portal và chọn Đăng nhập
    B->>R: GET /login
    R->>R: Lưu giao dịch ngắn hạn với state, nonce, verifier
    R-->>B: Chuyển hướng tới authorization endpoint với S256 challenge
    B->>K: Authorization request
    K-->>B: Màn hình xác thực Keycloak
    U->>B: Nhập thông tin tại origin IdP
    B->>K: Thực hiện xác thực theo policy
    K-->>B: Redirect với code và state tới callback đã đăng ký
    B->>R: GET callback đã đăng ký
    R->>R: Đối chiếu state với giao dịch và dùng một lần
    R->>K: Đổi code qua TLS với verifier và xác thực client
    K-->>R: ID, Access và Refresh Token
    R->>R: Xác minh token và đổi ID phiên
    R-->>B: Cookie phiên Student và redirect nội bộ
    B->>R: GET API nghiệp vụ với cookie Student
```

Lỗi xác thực, sai callback hoặc lỗi xác minh không được tạo phiên đã xác thực. Chuyển lỗi sang thông báo đã lọc và ghi mã nguyên nhân. Giảm lộ URL callback bằng no-store, `Referrer-Policy: no-referrer`, bỏ query/body nhạy cảm khỏi log và chuyển ngay sang route sạch.

## 2. Mở ứng dụng thứ hai hoặc thứ ba

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant B as Browser
    participant R as E-Learning hoặc Library BFF
    participant K as Keycloak
    U->>B: Mở ứng dụng khác và chọn Đăng nhập
    B->>R: GET /login trên origin RP mới
    R-->>B: Redirect với client ID và giao dịch PKCE của RP này
    B->>K: Authorization request kèm cookie IdP
    alt Phiên IdP đáp ứng policy hiện tại
        K-->>B: Redirect với code mới cho RP này
        B->>R: GET callback của RP này
        R->>K: Token exchange với verifier và credential riêng
        K-->>R: Token cho RP này
        R-->>B: Cookie phiên của RP mới sau khi xác minh
    else Phiên IdP không còn hoặc cần xác thực bổ sung
        K-->>B: Yêu cầu đăng nhập hoặc xác thực bổ sung
    end
```

## 3. MFA bằng TOTP

```mermaid
sequenceDiagram
    actor U as Người dùng giả lập
    participant B as Browser
    participant K as Keycloak
    participant T as Ứng dụng TOTP
    participant R as BFF
    B->>K: Xác thực mật khẩu trong code flow
    K-->>B: Đăng ký TOTP lần đầu hoặc yêu cầu OTP
    U->>T: Đăng ký trên thiết bị lab và lấy OTP
    U->>B: Nhập OTP tại origin Keycloak
    B->>K: Gửi OTP theo form của Keycloak
    alt OTP hợp lệ
        K-->>B: Tiếp tục code flow với code mới
        B->>R: GET callback
        R->>K: Đổi code bằng PKCE và xác thực client
        R-->>B: Tạo phiên sau xác minh token
    else OTP không hợp lệ
        K-->>B: Yêu cầu thử lại theo policy
    end
```

Tài khoản có MFA được chọn trước. Với kịch bản MFA lạnh, bắt đầu bằng browser profile sạch. SSO sau đó có thể tái sử dụng phiên đã đạt policy. Không thu QR, seed hoặc OTP làm minh chứng.

## 4. Đăng xuất cục bộ

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as RP hiện tại
    participant S as Kho phiên riêng của RP
    participant K as Keycloak
    B->>R: POST /logout/local với CSRF proof
    R->>S: Hủy phiên và token, dọn chỉ mục OIDC
    R-->>B: Xóa cookie RP và trả trang công khai
    Note over B,K: Phiên IdP và các phiên RP khác tiếp tục theo thời hạn của chúng
    B->>R: Chủ động đăng nhập lại
    R-->>B: Bắt đầu giao dịch OIDC mới
    B->>K: Dùng cookie IdP khi còn hợp lệ
```

Trang sau logout là trang công khai, tránh tự kích hoạt OIDC login ngay sau khi hủy phiên.

## 5. Đăng xuất tập trung

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as RP khởi tạo
    participant K as Keycloak
    participant O as Các RP đã tham gia
    B->>A: POST /logout/sso với CSRF proof
    A->>A: Tạo logout state riêng, xóa phiên và token cục bộ
    A-->>B: 303 tới end_session_endpoint với client_id và state
    B->>K: Gửi yêu cầu RP-Initiated Logout và cookie IdP
    K-->>B: Hiển thị xác nhận khi được yêu cầu
    alt Người dùng xác nhận logout
        K->>K: Kết thúc phiên SSO
        par Callback tới RP khởi tạo nếu còn liên kết
            K->>A: POST Logout Token đã ký
            A-->>K: Kết quả xử lý idempotent
        and Callback tới các RP đã tham gia
            K->>O: POST Logout Token riêng cho từng client
            O->>O: Xác minh, xóa phiên và token tương ứng
            O-->>K: Kết quả xử lý
        end
        K-->>B: Redirect tới post_logout_redirect_uri và state
        B->>A: GET /logout/complete
        A-->>B: Đối chiếu state và hiển thị kết quả đã biết
    else Hủy thao tác hoặc Keycloak không khả dụng
        Note over B,O: Local logout đã có hiệu lực tại RP khởi tạo, SLO chưa được xác nhận
    end
```

Mỗi RP đăng ký `/logout/complete` chính xác. Đề xuất gửi `client_id` thay cho ID Token trên front channel, chấp nhận xác nhận ở IdP, và xác minh tính tương thích trên Keycloak đã chọn. `state` một lần được ràng buộc bằng cookie giao dịch logout ngắn hạn riêng với phiên vừa bị hủy. RP phát lệnh không lấy trang redirect làm bằng chứng rằng tất cả callback đã thành công.

Keycloak gửi `POST /logout/connect/back-channel/{registrationId}`. Đường dẫn server-to-server này là ngoại lệ CSRF và xác thực bằng loại Logout Token riêng. Theo đặc tả, kiểm chữ ký/thuật toán, `iss`, `aud`, `iat`, `exp`, `events`, `jti` và không chấp nhận `nonce`. Lab yêu cầu `sid` để giới hạn phạm vi invalidation. Kiểm soát lặp theo issuer/client/`jti` trong cửa sổ hợp lệ, ghi đã xử lý sau khi xóa thành công. Trả thành công cho callback hợp lệ đến phiên đã biến mất. Kiểm chứng claim Keycloak phát thực tế và khả năng Spring Security dùng tên cookie tùy chỉnh. Khi mất callback, app xử lý theo hạn phiên/refresh và ghi đây là propagation failure.

Mã nguồn Keycloak 26.8.2 cho thấy Logout Token được tạo với `exp` khoảng hai phút, audience theo client và `sid` khi bật **Backchannel logout session required**. Bật tùy chọn này cho cả ba RP và kiểm các giá trị đã lọc khi tích hợp. [Mã nguồn Keycloak 26.8.2](https://github.com/keycloak/keycloak/blob/26.8.2/services/src/main/java/org/keycloak/jose/jws/DefaultTokenManager.java).

## 6. Hạn phiên và vòng đời token

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as BFF
    participant S as Kho phiên riêng của RP
    participant K as Keycloak
    B->>R: GET nội dung bảo vệ với cookie RP
    R->>S: Kiểm phiên, idle, absolute và hạn Access Token
    alt Phiên thiếu hoặc hết hạn idle hay absolute
        R->>S: Xóa trạng thái phiên nếu tồn tại
        R-->>B: 401 và lựa chọn đăng nhập lại
    else Phiên còn hợp lệ và Access Token còn hạn
        R-->>B: Trả nội dung nếu role đủ quyền
    else Access Token tới hạn và phiên còn hợp lệ
        R->>K: Refresh qua TLS, một yêu cầu đồng thời mỗi phiên
        alt Token mới hợp lệ và phiên chưa bị hủy
            K-->>R: Token mới
            R->>S: Cập nhật token đã xác minh một cách nguyên tử
            R-->>B: Trả nội dung nếu role đủ quyền
        else Refresh bị từ chối hoặc lỗi xác minh
            R->>S: Xóa phiên, token và chỉ mục tương quan
            R-->>B: 401, yêu cầu xác thực lại
        else IdP tạm thời không khả dụng
            R-->>B: 503, chưa phục vụ nội dung bảo vệ
        end
    end
```

| Mục | Chính sách đề xuất |
| --- | --- |
| Giao dịch login/logout/probe | TTL 2 phút, một lần, ràng buộc browser. `state`, `nonce` và verifier dùng giá trị riêng theo giao dịch phù hợp. |
| ID Token | Xác minh chữ ký, thuật toán, issuer, audience, `azp` khi áp dụng, `exp`, `iat`, `nonce` của login. Dùng thiết lập danh tính ban đầu và đọc claim đã cho phép. Tại refresh, áp dụng quy tắc OIDC cho ID Token mới nếu có và kiểm liên tục subject. Hạn ID Token được hiển thị như metadata, độc lập với timeout của phiên local. |
| Access Token JWT | TTL 3 phút, đề xuất một audience riêng cho ngữ cảnh tài nguyên của mỗi RP, `azp` đúng client theo profile Keycloak. Kiểm chữ ký/thuật toán/JWKS, `iss`, `aud`, `exp`, `nbf` khi có và tính liên tục của `sub`. Kiểm quyền lại sau refresh. |
| Refresh Token | Lưu server-side. Dùng refresh online, luân chuyển theo cấu hình Keycloak, cập nhật cả bộ token khi thành công. Lấy hạn chỉ từ dữ liệu server-side đáng tin cậy khi có, hiển thị `unknown` khi thiếu. |
| Phiên RP | Idle 10 phút, tối đa 30 phút. Idle dựa trên timestamp hoạt động nghiệp vụ do BFF quản lý, độc lập với lần đọc phiên của servlet và polling. Lưu trong bộ nhớ từng RP. Dọn mục hết hạn và bảo đảm refresh hoàn thành muộn không khôi phục phiên đã bị logout. |
| Phiên Keycloak | SSO idle 15 phút, SSO max 45 phút. Xác minh trong Phase 1/2 ảnh hưởng của client-session timeout, refresh và sai lệch đồng hồ. |

Trong thời gian IdP ngừng chạy, route bảo vệ chỉ sử dụng trạng thái xác minh đã có và Access Token vẫn còn hạn. Khi cần IdP mà kết nối tạm lỗi, chặn nội dung với 503 và timeout hữu hạn. Khôi phục hoặc yêu cầu đăng nhập căn cứ kết quả refresh và hạn phiên. Với logout, JWT Access Token đã phát hành có thể vượt xác minh offline đến `exp` nếu validator chỉ dựa trên chữ ký và claims. Truy cập qua BFF vẫn cần phiên RP hợp lệ và không nhận bearer token từ trình duyệt.
