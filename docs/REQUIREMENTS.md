# Đặc tả yêu cầu

**Trạng thái:** Thiết kế Phase 0. Mã yêu cầu được giữ ổn định để liên kết với [kiểm thử](TEST_PLAN.md), [mối đe dọa](THREAT_MODEL.md) và báo cáo.

Cột **Phụ trách** ghi người triển khai hoặc phối hợp theo [phân công kỹ thuật](TEAM_ASSIGNMENT.md). TV3 điều phối kiểm thử theo nhóm ca. Ở NFR-04, phân công chỉ áp dụng cho phần kỹ thuật và mốc tích hợp.

## Chức năng

| ID | Yêu cầu | Điều kiện quan sát được | Phụ trách |
| --- | --- | --- | --- |
| FR-01 | Keycloak quản lý định danh giả lập, phiên SSO, token, vai trò và sự kiện | Xác thực và phát token qua realm lab, lưu sự kiện đăng nhập thành công/thất bại và đăng xuất theo cấu hình. | TV1 |
| FR-02 | Student Portal | Hiển thị hồ sơ, điểm, thời khóa biểu và tài khoản giả lập theo phiên hiện hành. | TV2 |
| FR-03 | E-Learning | Hiển thị môn học, tài liệu, bài tập và khu vực giảng viên. | TV2 |
| FR-04 | Digital Library | Liệt kê, tìm kiếm sách và giới hạn tài nguyên theo vai trò. | TV2 |
| FR-05 | SSO qua ba ứng dụng | Sau lần xác thực đầu tiên, hai RP sau tự tạo phiên mà không yêu cầu nhập lại mật khẩu khi phiên SSO còn phù hợp chính sách. | TV2 + TV1 |
| FR-06 | Local logout | Chỉ phiên RP phát lệnh và bộ token server-side bên RP đó bị xóa. Có thể SSO lại qua Keycloak. | TV2 |
| FR-07 | Single Logout (SLO) | Hỗ trợ RP-Initiated Logout và Keycloak gửi Back-Channel Logout. RP đã nhận và xác minh callback loại bỏ phiên tương ứng. | TV1 (IdP), TV2 (RP) |
| FR-08 | RBAC | Có vai trò `STUDENT`, `TEACHER`, `ADMIN`. Backend trả 403 cho người đã đăng nhập thiếu quyền. | TV1 (IdP), TV2 (RP) |
| FR-09 | MFA TOTP | Keycloak yêu cầu OTP trên tài khoản được gán chính sách MFA. TOTP sai không tạo phiên ứng dụng. | TV1 |
| FR-10 | Kiến trúc và luồng trong Visualizer | Trình bày sơ đồ dự kiến/chế độ mô phỏng với nhãn rõ cùng trạng thái ứng dụng từ quan sát thực tế. | TV3 |
| FR-11 | Trạng thái trực tiếp trong Visualizer | Hiển thị trạng thái mỗi phiên ứng dụng, SSO quan sát tại thời điểm kiểm tra, loại token, hạn và kết quả xác minh đã lọc, cùng `unknown` khi thiếu dữ liệu. | TV3 + TV2 |
| FR-12 | Nhật ký xác thực | Keycloak có audit và BFF ghi sự kiện ứng dụng. Visualizer hiển thị sự kiện IdP đã lọc cho `ADMIN` và lịch sử thay đổi trạng thái quan sát trong tab. | TV1 (nguồn), TV2 (API), TV3 (hiển thị và kiểm chứng) |
| FR-13 | Quản lý phiên và vòng đời token | Theo dõi ID Token, Access Token, Refresh Token phía server và xử lý hạn, refresh, local/SLO và lỗi IdP. Phân biệt phiên đã kết thúc và JWT có thể còn hạn. | TV2 (RP), TV1 (policy IdP) |
| FR-14 | Thực nghiệm so sánh auth độc lập và SSO | Đo số lượt nhập mật khẩu, thời gian xác thực/truy cập cùng hành vi logout/outage, xuất bảng và biểu đồ từ lần chạy thật. | TV3 + TV1/TV2 |

## Bảo mật

| ID | Yêu cầu | Điều kiện quan sát được | Phụ trách |
| --- | --- | --- | --- |
| SEC-01 | OIDC Authorization Code + PKCE S256 | Mỗi giao dịch có `state`, `nonce`, PKCE riêng, hết hạn ngắn, xử lý một lần. Client confidential xác thực tại token endpoint. | TV2 + TV1 |
| SEC-02 | Xác minh token theo mục đích | Xác minh thuật toán được phép/chữ ký bằng JWKS và các claim như `iss`, `aud`, `exp`, `nonce` hoặc `events` theo từng loại. Lỗi xác minh bị từ chối trước khi sử dụng token. | TV2 + TV1 |
| SEC-03 | Redirect URI nghiêm ngặt | Callback và post-logout redirect đăng ký chính xác. Return path nội bộ theo allowlist và scheme/host được cấu hình cố định. | TV1 + TV2 |
| SEC-04 | Cô lập phiên và token | Ba confidential client, secret, origin, cookie host-only và kho phiên độc lập. Token và secret nằm server-side. | TV1 (client), TV2 (phiên) |
| SEC-05 | Bảo vệ phiên trình duyệt | Cookie `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`, không có `Domain`. Xoay ID sau login và kiểm tra CSRF/Origin cho thao tác thay đổi trạng thái. | TV2 |
| SEC-06 | Phân quyền phía server | Ánh xạ danh sách vai trò đã phê duyệt từ dữ liệu đã xác minh, kiểm tra ở mọi API nghiệp vụ và audit. | TV2 + TV1 |
| SEC-07 | Bảo mật SLO | Kiểm tra Logout Token theo OIDC, khoanh đúng client/`sid`, kiểm soát lặp lại, xác minh `state` tại callback browser và ghi nhận kết quả theo RP. | TV2 + TV1 |
| SEC-08 | Bảo vệ bí mật và dữ liệu quan sát | Chỉ cho phép metadata định sẵn. Lọc log, bằng chứng và export. Audit `ADMIN` dùng quyền đọc tối thiểu server-side, CORS allowlist chỉ cho Visualizer trên endpoint đọc phù hợp. | TV1 + TV2 + TV3 |
| SEC-09 | Giới hạn truy cập và xử lý lỗi | HTTPS ở gateway, kiểm soát mạng và trust boundary. Giới hạn và theo dõi thất bại đăng nhập tại IdP. Từ chối truy cập khi dữ liệu xác thực bắt buộc thiếu hoặc hết hiệu lực. | TV1 (IdP/hạ tầng), TV2 (RP) |

## Phi chức năng

| ID | Yêu cầu | Cách nghiệm thu | Phụ trách |
| --- | --- | --- | --- |
| NFR-01 | Lab cục bộ, dữ liệu giả lập | Rà soát Compose, tài khoản, dữ liệu mẫu và các tải ra ngoài. | TV1 + TV2/TV3 |
| NFR-02 | Tái tạo được môi trường | Docker Compose, phiên bản/digest đã chốt, thiết lập TLS/DNS/secret và hướng dẫn khởi động lại sạch. | TV1 |
| NFR-03 | Có thể kiểm toán và truy vết | STRIDE, DFD, liên kết ID, sự kiện đã lọc, test run có thời điểm và minh chứng. Mọi test chưa chạy có `NOT RUN`. | TV3 + TV1/TV2 |
| NFR-04 | Demo rõ và khả thi trong 10 ngày | Các chức năng bảo mật chính chạy end-to-end ngày 8, có báo cáo/slide/video ngày 9 và checklist đóng gói ngày 10. | TV1 (mốc kỹ thuật), TV2/TV3 phối hợp |

## Ma trận quyền đề xuất

| Vai trò | Student Portal | E-Learning | Digital Library | Visualizer |
| --- | --- | --- | --- | --- |
| `STUDENT` | Hồ sơ/điểm/thời khóa biểu/tài khoản của chính fixture đang đăng nhập | Xem khóa học, tài liệu, bài tập | Danh mục, tìm kiếm, tài nguyên phổ thông | Phiên đang có trong browser, metadata lọc và sơ đồ |
| `TEACHER` | Thông tin tài khoản của mình | Nội dung cơ bản và khu giảng viên | Tài nguyên phổ thông và tài nguyên giảng dạy | Quyền quan sát phiên của mình |
| `ADMIN` | Thông tin tài khoản của mình | Nội dung cơ bản và khu giảng viên | Tài nguyên phổ thông và tài nguyên hạn chế | Thêm audit IdP đã lọc qua Student BFF |

Các quyền được cấp rõ theo từng route. Role `ADMIN` của lab là vai trò ứng dụng. Quyền quản trị Keycloak dùng tài khoản quản trị lab riêng.
