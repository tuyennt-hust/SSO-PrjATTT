# Kế hoạch kiểm thử và thực nghiệm

Kế hoạch gốc từ Phase 0. Kết quả thực thi nằm trong [TEST_RESULTS](TEST_RESULTS.md). Ma trận 29/29 kế thừa từ 05A. Khi chạy lại, ghi riêng run ID và giữ NOT RUN cho mục chưa thực hiện trong lần mới. Xem [demo](DEMO_SCRIPT.md) và [test Visualizer](../visualizer/README.md). Chỉ dùng tài khoản, dữ liệu, keys kiểm thử và hệ thống lab cục bộ do người dùng sở hữu.

## Điều kiện thực hiện

- Ghi phiên bản build, image, trình duyệt/profile, cấu hình TTL/audience/MFA, thời điểm UTC và `run_id`. Kiểm TLS, đồng hồ và health trước khi bắt đầu.
- Dùng browser để xác minh cookie, UX, redirect, MFA và SSO. Dùng Postman với biến cục bộ để kiểm tra API đã triển khai. Kiểm tra token lỗi qua fixture tổng hợp ở biên validator cô lập trong lab, tách khỏi token/cấu hình sử dụng thật.
- Đăng nhập với fixture có role được chỉ định. Dọn trạng thái giữa ca khi cần, giữ nguyên profile ở các ca SSO. Thu mã phản hồi, mốc thời gian, thuộc tính cookie và event đã lọc. Tránh thu raw request chứa credential hoặc export HAR.

## Phụ trách theo nhóm kịch bản

TV3 — Thành sở hữu bộ test, Postman, điều phối lần chạy và tổng hợp kết quả. TV1 và TV2 cung cấp môi trường, fixture hoặc kết quả đối chiếu theo nhóm bên dưới, đồng thời sửa lỗi trong phần mình sở hữu. TV3 ghi kết quả kiểm tra lại theo run ID và minh chứng đã lọc. [Phân công](TEAM_ASSIGNMENT.md).

| Nhóm | Ca kiểm thử | Chủ trì kiểm thử | Phối hợp kỹ thuật |
| --- | --- | --- | --- |
| Đăng nhập, SSO và cô lập trình duyệt/phiên | TC01–TC03, TC13, TC15 | TV3 | TV1 cung cấp realm/client và fixture. TV2 cung cấp ba RP và dấu vết phiên đã lọc. |
| IdP, redirect và MFA | TC04, TC10, TC11 | TV3 | TV1 chuẩn bị policy, URI và tài khoản, TV2 đối chiếu callback RP. |
| API nghiệp vụ, RBAC và local logout | TC05, TC09, TC16, TC22 | TV3 | TV2 cung cấp route, fixture ứng dụng và xử lý lỗi RP. TV1 hỗ trợ tài khoản/role. |
| Validator, giao dịch, cookie và refresh tại RP | TC06–TC08, TC17–TC20, TC25 | TV3 | TV2 cung cấp điểm kiểm tra và hỗ trợ fixture cô lập. TV1 đối chiếu issuer, chính sách token và audience khi cần. |
| SLO, outage và thời hạn JWT | TC12, TC14, TC21, TC26 | TV3 | TV1 điều phối lab và quan sát IdP. TV2 cung cấp trạng thái callback, refresh và phiên từ RP. |
| Visualizer, CORS và audit | TC23, TC24, TC28 | TV3 | TV2 cung cấp API và lọc dữ liệu. TV1 đối chiếu nguồn sự kiện, gateway và quyền audit. |
| Compose và môi trường sạch | TC27 | TV3 | TV1 chuẩn bị môi trường, kiểm DNS/TLS, volume và health. TV2 hỗ trợ kiểm startup RP. |
| Baseline và thực nghiệm | TC29 | TV3 | TV1 giữ cấu hình lab và điều phối outage/reset. TV2 giữ bản build RP, fixture và điểm đo nhất quán. |

Mock chỉ dùng phát triển và kiểm tra hiển thị. Minh chứng nghiệm thu, CSV và biểu đồ so sánh dùng dữ liệu từ lần chạy thật với cấu hình được ghi lại.

## Kịch bản

| ID | Kịch bản và thao tác | Kết quả mong đợi | Yêu cầu | Trạng thái |
| --- | --- | --- | --- | --- |
| TC01 | Browser sạch, đăng nhập Student bằng tài khoản giả lập hợp lệ. Quan sát redirect và log lọc cho code exchange. | Một lần nhập mật khẩu, xác minh token thành công, cookie Student được tạo và API trả nội dung dự kiến. | FR-01, FR-05, SEC-01, SEC-02 | NOT RUN |
| TC02 | Sau TC01, mở E-Learning và chọn đăng nhập trong cùng browser. | Keycloak dùng phiên hiện có, E-Learning nhận giao dịch OIDC và cookie riêng, không nhập lại mật khẩu. | FR-05, SEC-04 | NOT RUN |
| TC03 | Sau TC02, mở Digital Library và đăng nhập trong cùng browser. | Tương tự TC02 cho Library, token có audience của Library và cookie Library được tạo. | FR-05, SEC-04 | NOT RUN |
| TC04 | Dùng profile sạch, nhập sai mật khẩu của fixture. Kiểm chính sách giới hạn thất bại bằng cấu hình và test ngưỡng theo fixture được chỉ định. | Keycloak không tạo phiên RP, có sự kiện lỗi và hành vi giới hạn đúng cấu hình. | FR-01, FR-12, SEC-09 | NOT RUN |
| TC05 | Gọi API được bảo vệ tại mỗi RP trong profile sạch, sau đó mở trang công khai. | API trả 401, trang công khai có lựa chọn đăng nhập và không lộ dữ liệu. | SEC-06, SEC-09 | NOT RUN |
| TC06 | Đưa fixture JWT có chữ ký sai đã chuẩn bị sẵn vào kiểm thử validator cô lập. | Validator từ chối do chữ ký, dữ liệu không đi tiếp đến nhánh đã xác thực. | SEC-02 | NOT RUN |
| TC07 | Đưa fixture JWT đã qua `exp` và leeway vào kiểm thử validator cô lập. | Validator báo hết hạn, không cho dùng token. | FR-13, SEC-02 | NOT RUN |
| TC08 | Đưa fixture JWT chữ ký hợp lệ cho audience khác vào kiểm thử validator của RP. | Validator từ chối audience sai. | SEC-02, SEC-04 | NOT RUN |
| TC09 | Dùng `STUDENT` đọc `/api/teacher` và tài nguyên hạn chế, sau đó lặp với role có quyền. | `STUDENT` nhận 403. Role phù hợp được phục vụ theo ma trận. | FR-08, SEC-06 | NOT RUN |
| TC10 | Qua môi trường thử cấu hình cục bộ, gửi yêu cầu với URI login và post-logout khác mục đăng ký. | Keycloak không phát code hoặc chuyển hướng đến URI ngoài allowlist. Callback hợp lệ vẫn hoạt động. | SEC-03 | NOT RUN |
| TC11 | Browser sạch, đăng nhập fixture buộc MFA. Quan sát đăng ký TOTP nếu mới, thử OTP sai rồi OTP hợp lệ. | OTP sai không tạo phiên, OTP hợp lệ hoàn thành code flow. Bằng chứng che mọi thông tin TOTP. | FR-09, SEC-09 | NOT RUN |
| TC12 | Tạo ba phiên trong cùng browser. Khởi tạo và xác nhận logout tập trung từ E-Learning. Quan sát log và truy cập lại mỗi API trước khi bắt đầu login mới. | IdP ghi logout, callback hợp lệ tới RP tham gia, các phiên RP bị hủy. Lần login mới cần xác thực. Ghi thời gian từng RP và không dùng trang hoàn tất để suy ra callback. | FR-07, FR-12, SEC-07 | NOT RUN |
| TC13 | Đăng nhập ở profile thường rồi mở app khác ở một profile riêng tư mới. | Phiên IdP ở profile thường không được kế thừa, profile mới cần xác thực. | FR-05, SEC-04 | NOT RUN |
| TC14 | Với một phiên đang hoạt động và một profile sạch, dừng IdP trong lab, kiểm login mới và API với Access Token trước/sau hạn. Sau đó phục hồi IdP. | Login mới không hoàn tất. API đang có phiên và token hợp lệ hoạt động theo policy, khi cần refresh trả 503 trong timeout. Phục hồi gia hạn hợp lệ hoặc yêu cầu login lại theo kết quả. | FR-13, SEC-09 | NOT RUN |
| TC15 | Tạo phiên Student rồi kiểm E-Learning và Library trước khi bắt đầu SSO, sau đó xem ba lần login độc lập. | Hai RP mới chưa có phiên. Sau OIDC, mỗi RP tự tạo session store entry, không chấp nhận phiên RP khác. | FR-05, SEC-04 | NOT RUN |
| TC16 | Sau khi có ba phiên, local logout tại Student. Đọc API cả ba và đăng nhập lại Student. | Student nhận 401, hai RP kia hoạt động. IdP còn phiên cho lần SSO trở lại nếu đáp ứng policy. | FR-06, FR-13 | NOT RUN |
| TC17 | Với phiên hợp lệ, kiểm logout POST qua test request thiếu CSRF proof và origin ngoài allowlist, sau đó thử thao tác đúng. | Yêu cầu thiếu bảo vệ nhận 403 và không thay đổi phiên. Logout hợp lệ thành công. | SEC-05 | NOT RUN |
| TC18 | Kiểm callback bằng fixture giao dịch đã hết hạn, `state` sai, `nonce` sai hoặc verifier không khớp. | RP/IdP từ chối theo đúng lớp kiểm tra. Không có phiên đã xác thực. | SEC-01, SEC-02 | NOT RUN |
| TC19 | Đọc cookie flags và bằng chứng lọc từ browser. Kiểm ID rotate sau login và cô lập cookie theo host, quan sát mỗi runtime. | Mỗi RP có cookie host-only đúng thuộc tính và session store riêng. Không có token trong JS storage, browser API nghiệp vụ hay cookie. | SEC-04, SEC-05, SEC-08 | NOT RUN |
| TC20 | Trong profile có phiên, kiểm các trường hợp idle, absolute, Access Token đến hạn, nhiều request cùng lúc và refresh bị từ chối. Tách từng trường hợp bằng fixture phù hợp. | Idle/absolute đóng phiên. Có tối đa một refresh đồng thời mỗi phiên, token mới được xác minh và refresh bị từ chối hủy phiên. | FR-13, SEC-02, SEC-09 | NOT RUN |
| TC21 | Kiểm validator logout với fixture tổng hợp sai audience, sai event hoặc thiếu claim và control có `sid` hợp lệ. Quan sát xử lý lặp lại với control. | Fixture lỗi không ảnh hưởng phiên. Control hủy đúng phiên theo issuer/client/`sid`, xử lý lặp không làm đổi phiên khác. | FR-07, SEC-02, SEC-07 | NOT RUN |
| TC22 | Thực hiện chức năng nghiệp vụ theo ma trận fixture tại ba ứng dụng. Kiểm tìm kiếm có kết quả và không có kết quả, kiểm dữ liệu theo tài khoản. | Đủ hồ sơ/điểm/lịch/tài khoản, môn học/tài liệu/bài tập/khu giảng viên và danh mục/tìm kiếm/tài nguyên theo quyền. | FR-02, FR-03, FR-04, FR-08, NFR-01 | NOT RUN |
| TC23 | Mở Visualizer với một, hai rồi ba phiên RP. Kiểm probe trước và sau SLO, mô phỏng trường hợp popup bị chặn hoặc IdP timeout. | Trạng thái RP tách biệt, probe hiện đúng nguồn và thời điểm hoặc `unknown`. Sơ đồ mô phỏng gắn nhãn. Probe không tạo phiên Student. | FR-10, FR-11, SEC-08 | NOT RUN |
| TC24 | Kiểm response Visualizer và endpoint status/audit ở origin cho phép và origin ngoài allowlist. Rà soát log, export, browser storage và kiểm polling qua hết idle. | Chỉ các trường allowlist. Audit không đọc được qua origin không cho phép. No-store đúng thiết kế, polling không kéo dài idle hay làm mới token. | FR-11, SEC-05, SEC-08 | NOT RUN |
| TC25 | Xác minh token refresh giữ nguyên subject và phân quyền hợp lệ. Kiểm logout khi refresh đang xử lý bằng test fixture trễ. | Bộ token thay nguyên tử khi hợp lệ. Kết quả đến muộn không phục hồi phiên đã hủy. | FR-13, SEC-01, SEC-02 | NOT RUN |
| TC26 | Ở phiên lab kiểm soát, quan sát SLO với một callback tạm không tới đích. Trong lượt thành công, dùng validator offline cô lập đối chiếu JWT hợp lệ trước/sau `exp` bằng metadata lọc. | Ghi riêng RP nhận/thất bại và kiểm hành vi timeout/refresh sau lỗi. JWT còn hạn có thể được validator offline chấp nhận trong khi API có phiên đã bị hủy trả 401. JWT hết hạn bị từ chối. | FR-07, FR-13, SEC-07, NFR-03 | NOT RUN |
| TC27 | Dựng lab từ cấu hình sạch trong phase triển khai. Kiểm DNS/TLS, health, cổng bind, route quản trị, image và volume khi restart. | Origin và issuer đúng, không publish BFF/DB, chỉ quản trị theo đường cục bộ giới hạn, fixture tái tạo được, realm/audit theo chính sách volume. | SEC-03, SEC-09, NFR-01, NFR-02 | NOT RUN |
| TC28 | Sinh sự kiện login/lỗi/logout trong lab. Dùng `ADMIN` và role thường đọc audit, kiểm quyền credential kỹ thuật bằng ma trận quyền. | Keycloak/BFF có dấu vết tương ứng. Visualizer audit chỉ cho `ADMIN`, credential kỹ thuật có quyền đọc sự kiện tối thiểu, dữ liệu xuất đã lọc. | FR-12, SEC-06, SEC-08, NFR-03 | NOT RUN |
| TC29 | Chạy nhóm baseline và SSO theo phương pháp bên dưới. Kiểm hành vi logout và outage trong các lượt riêng. | Có dữ liệu thô đã lọc, số lần nhập mật khẩu, thời gian, ghi chú điều kiện, bảng/biểu đồ tái lập được. | FR-14, NFR-03, NFR-04 | NOT RUN |

## Phương pháp thực nghiệm đề xuất

1. Dùng baseline có ba xác thực độc lập với bí mật giả lập và kho phiên riêng. Baseline chỉ chạy trong profile Compose lab tách biệt, giữ cùng fixture/UI/route bảo vệ và điều kiện phần cứng. So sánh chính dùng fixture `STUDENT` password-only cho cả hai nhóm. Đo MFA ở lượt riêng và ghi rõ khác biệt giữa các cơ chế xác thực.
2. Dùng cùng trình duyệt/cấu hình cache và profile sạch cho mỗi lượt. Khởi động trước hệ thống và xác định điều kiện warm-up. Chạy thứ tự Student → E-Learning → Library cùng một người thao tác. Xen kẽ thứ tự nhóm baseline/SSO giữa cặp chạy. Đề xuất tối thiểu 5 cặp lượt hoàn chỉnh, ghi cả lỗi và lý do loại lượt khi có. Không chạy probe SSO trong lượt đo.
3. Đếm lần người dùng gửi mật khẩu trên cả ba ứng dụng và ghi lỗi nhập và lượt thử lại. Dùng đồng hồ monotonic chung của bộ đo browser hoặc quy trình bấm giờ thống nhất. Với mỗi app, ghi thời gian xác thực từ thao tác bắt đầu đăng nhập đến xác nhận phiên RP tạo thành công và thời gian truy cập từ mở app đến nội dung bảo vệ đầu tiên. Thu marker/timestamp đã lọc.
4. Dùng lượt riêng cho local logout, SLO, offline JWT và IdP outage. Ghi thời điểm thao tác, kết quả từng RP, tới hạn token và lúc hệ thống phục hồi khi quan sát được. Dùng cùng trình tự ở hai nhóm chỗ có hành vi tương ứng, ghi các mục riêng của SSO.
5. Lưu dữ liệu trong `experiments/results/` sau khi lọc. Trường tối thiểu gồm `run_id`, nhóm, lượt/thứ tự, app, profile, lần gửi mật khẩu, hai số đo ms, kết quả, mốc cấu hình, lỗi và ID minh chứng. Báo cáo `n`, median/IQR nếu đủ mẫu và biểu đồ theo app/nhóm. Ghi ảnh hưởng thao tác người, cache, môi trường và cỡ mẫu. Chỉ dùng kết quả từ lần chạy thật. [Nhật ký kết quả](TEST_RESULTS.md).
