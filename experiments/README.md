# 04C · So sánh baseline và SSO

Baseline có ba ứng dụng xác thực độc lập. Mỗi tiến trình giữ verifier scrypt với salt riêng, kho phiên trong bộ nhớ và cookie riêng, dùng chung fixture STUDENT giả lập để so sánh. Gateway baseline lắng nghe loopback trên các cổng 8444–8446 và chỉ chuyển tiếp cookie baseline đúng ứng dụng. Cả hai chế độ dùng cùng tên máy chủ TLS cho từng ứng dụng. Vì cookie không phân biệt cổng, hãy giữ profile trình duyệt tách riêng khi chuyển chế độ.

Gateway SSO chỉ chuyển tiếp cookie phiên của RP tương ứng, cookie trạng thái logout và cookie probe của Student khớp state trên callback. OIDC và CSRF của BFF dùng phiên servlet. Hai gateway loại cookie sai chế độ trước khi chuyển tiếp upstream. Phép đo vẫn dùng profile riêng để kiểm soát phiên và cache.

## Tái lập

1. Dùng cấu hình lab đã triển khai theo [DEPLOYMENT.md](../docs/DEPLOYMENT.md) và build ba frontend bằng lockfile của TV2. Từ TV1, nếu dùng ba worktree cùng cấp như lúc đo, thiết lập các đường dẫn dưới đây. Dùng bundle frontend tương ứng với ba RP đang phục vụ ở chế độ SSO.

   ```powershell
   $env:LAB_BASELINE_DIR = '../HUST-SSO-TV3/experiments/baseline'
   $env:LAB_BASELINE_STUDENT_DIST = '../HUST-SSO-TV2/applications/student-portal/frontend/dist'
   $env:LAB_BASELINE_ELEARNING_DIST = '../HUST-SSO-TV2/applications/elearning/frontend/dist'
   $env:LAB_BASELINE_LIBRARY_DIST = '../HUST-SSO-TV2/applications/digital-library/frontend/dist'
   docker compose --profile baseline config --quiet
   docker compose --profile baseline up -d --wait baseline-gateway
   node infrastructure/check-https.cjs
   ```

2. Từ TV3, dùng Node có WebSocket tích hợp và Chrome đã tin cậy CA của lab. Nếu cần, đặt `LAB_TV1_DIR` và `LAB_CHROME_PATH`. Script đọc mật khẩu STUDENT trong môi trường hoặc `.env` của TV1. Chọn thư mục kết quả chưa tồn tại để giữ dữ liệu các lần trước. Gắn nhãn môi trường qua `LAB_EXPERIMENT_CONFIG_REF` và ghi kèm thời điểm UTC, commit nền, các thay đổi cục bộ, phiên bản trình duyệt và cấu hình chạy. Mặc định thực hiện sáu cặp.

   ```powershell
   $env:LAB_EXPERIMENT_CONFIG_REF = '<nhãn cấu hình thực tế>'
   node --test experiments/baseline/baseline.test.mjs experiments/analysis.test.mjs
   node experiments/cookie-forwarding.test.mjs
   node experiments/measure.mjs experiments/results/new-run
   node experiments/analyze-and-plot.mjs experiments/results/new-run
   node experiments/logout-and-offline-jwt.mjs experiments/results/new-logout.json
   ```

3. Chạy outage riêng sau khi được phép tạm dừng Keycloak. Kiểm tra TTL Access Token áp dụng trong realm, đặt `LAB_ACCESS_TOKEN_TTL_SECONDS`, và chọn file kết quả mới. `LAB_DOCKER_CONTEXT` mặc định là `desktop-linux`. Chạy preflight trước. Script dừng rồi khởi động lại đúng container hiện có. Một tiến trình giám sát độc lập khởi động lại container nếu tiến trình chính thoát hoặc vượt thời hạn theo dõi. Sau khi chạy, kiểm tra sáu container, Discovery, JWKS và đăng nhập.

   ```powershell
   $env:LAB_ACCESS_TOKEN_TTL_SECONDS = '180'
   $env:LAB_EXPERIMENT_OUTAGE = 'experiments/results/new-outage.json'
   node experiments/outage-experiment.mjs --preflight
   node experiments/outage-experiment.mjs --approved-local-outage
   ```

   Chỉ một người vận hành chạy outage trên lab tại cùng thời điểm. Nếu tiến trình chính kết thúc trước khi phục hồi xong, kiểm tra trạng thái Docker và file `*.watchdog.json` cạnh file kết quả. Tiến trình giám sát chỉ ghi file này nếu phải tự khôi phục.

## Phương pháp và dữ liệu

- Chạy trên cùng máy Windows và Chrome headless CDP. Mỗi nhóm có một warm-up riêng, loại khỏi bảng thống kê. Mỗi lượt baseline hoặc SSO có một profile sạch dùng xuyên suốt Student Portal → E-Learning → Digital Library. Xen kẽ baseline trước và SSO trước giữa các cặp. Fixture STUDENT chỉ dùng mật khẩu. Không chạy probe hoặc MFA trong lượt đo.
- Đồng hồ monotonic đo xác thực từ thao tác nhấn Đăng nhập tới khi giao diện xác nhận phiên RP. Đo truy cập từ khi bắt đầu điều hướng đến nội dung đã tải sau xác thực. Student xác nhận lịch đã tải, E-Learning xác nhận tiến độ giả lập trong danh sách học phần, Library xác nhận tiêu đề sách thực tế trong bảng dữ liệu. Đếm thao tác gửi biểu mẫu mật khẩu. Kết quả workflow là tổng ba số đo từng app, bỏ thời gian chuyển giữa các app. Tính median và IQR bằng nội suy tuyến tính ở các phân vị 25%, 50%, 75%.
- [Dữ liệu checkpoint](results/baseline_vs_sso.csv) có 36 quan sát thành công, 12 lượt theo nhóm, sáu cặp. Kết quả đã đối chiếu độc lập với [tóm tắt gốc](results/summary.json). Giữ nguyên dữ liệu và biểu đồ gốc. Mốc `Kết quả tra cứu` ở Library có thể xuất hiện trước khi API `/api/books` trả dữ liệu nên loại thời gian truy cập Library và tổng truy cập checkpoint khỏi kết luận chính.
- [Lượt trung gian](results/paired-rerun/baseline_vs_sso.csv) cũng giữ nguyên sáu cặp và warm-up. Rà soát sau lượt này xác nhận script vẫn dùng mốc Library cũ, nên lượt đó có cùng giới hạn truy cập như checkpoint.
- [04C-RESUME](results/protected-markers/baseline_vs_sso.csv) có 36/36 quan sát đạt, sáu cặp và sáu [quan sát warm-up](results/protected-markers/warmup.csv) riêng. Lượt `04C-RESUME-20261219-PROTECTED-MARKERS` chạy ngày 19/12/2026 trên Chrome `159.0.8154.112`, Node `24.23.0`, image baseline đã pin trong Compose, và ba worktree tại `3d2afd628871d1bf96176e1e51938a88dddd598c` với thay đổi 04C cục bộ. SHA-256 của script đo trong lượt này là `fd7edbf62c2c0d95d6d99faeed5213d7bdcb44d023200efdc010026707a70361`. Các cặp baseline/SSO phục vụ cùng HTML, JS và CSS theo đối chiếu SHA-256 trên cả ba ứng dụng.
- Công cụ phân tích chỉ đưa cặp có đủ sáu quan sát thành công vào thống kê chính, ghi lý do loại cặp và giữ dòng thất bại trong CSV. IQR và median chênh lệch theo cặp tính trực tiếp từ hiệu từng cặp. Chạy lại lệnh phân tích trên một bản sao của thư mục kết quả để tạo `summary.json` và SVG.

## Kết quả chính

Sau thay đổi đường dẫn chuyển tiếp cookie, [bộ `cookie-isolation`](results/cookie-isolation/baseline_vs_sso.csv) là dữ liệu chính. Lượt `04C-COOKIE-FIX-20261219` dùng cùng cách đo và sáu cặp hoàn chỉnh, 36/36 quan sát đạt. Giữ bộ `protected-markers` làm mốc trước sửa gateway.

| Tổng ba ứng dụng, n = 6 cặp | Baseline median (IQR) | SSO median (IQR) | SSO − baseline theo cặp, median (IQR) |
| --- | ---: | ---: | ---: |
| Gửi mật khẩu | 3 (0) | 1 (0) | −2 (0) |
| Xác thực (ms) | 548,65 (50,17) | 735,22 (76,37) | +197,26 (124,59) |
| Truy cập (ms) | 1.145,38 (123,66) | 1.370,22 (107,43) | +237,33 (191,87) |

Trong cấu hình đã đo, SSO giảm hai lần gửi mật khẩu. Tổng thời gian truy cập trung vị cao hơn baseline. Kết quả thời gian phụ thuộc vào một máy lab, sáu cặp, cách thao tác tự động, profile/cache, trình duyệt, tải máy, trang đăng nhập và triển khai riêng của Node với Keycloak/BFF. Giữ tất cả lượt hợp lệ. Lượt đo không tính thời gian người dùng đọc hoặc gõ mật khẩu. Không suy rộng thời gian này sang người dùng thật, MFA hay hệ thống production.

- [Thống kê theo từng app](results/cookie-isolation/summary.json)
- [Biểu đồ xác thực](results/cookie-isolation/charts/auth_duration_by_app.svg)
- [Biểu đồ truy cập](results/cookie-isolation/charts/access_duration_by_app.svg)
- [Biểu đồ số lần gửi mật khẩu](results/cookie-isolation/charts/password_submissions_comparison.svg)

## Logout và JWT offline

[Hồi quy cùng một profile Chrome](results/cookie-isolation-regression.json) xác nhận phiên baseline không tạo phiên SSO, phiên SSO không tạo phiên baseline, thiếu CSRF bị từ chối ở cả hai chế độ và SLO không xóa các phiên baseline còn hoạt động. Bằng chứng chỉ lưu tên và thuộc tính cookie, mã HTTP và thời gian.

[Kết quả checkpoint](results/logout_and_offline_jwt.json) ghi nhận đăng nhập baseline chỉ tạo phiên Student (`200/401/401`). Sau local logout ở cả hai chế độ, Student trả `401` và hai ứng dụng còn lại trả `200`. Sau SLO, cả ba RP đều trả `401` khi được kiểm tra. Thời gian 18 ms và 30 ms của local logout gồm lấy session/CSRF và POST. Mốc 280 ms của SLO có thêm bước xác nhận luồng đăng xuất nên dùng để mô tả lần chạy riêng. Fixture RS256 tổng hợp với cặp khóa tạm thời xác minh chữ ký và `exp` offline. Fixture còn hạn được chấp nhận, fixture hết hạn bị từ chối. Phép thử API trả `401` sau SLO dùng phiên lab thật.

## Outage và phục hồi

- [Lượt đầu](results/outage_and_recovery.json) dừng ở bước ghi nhận yêu cầu đăng nhập mới. Keycloak trở lại healthy, Discovery và JWKS trả `200`. Script chưa xác nhận được đăng nhập sau phục hồi trong lượt này.
- [Lượt thử lại](results/outage_retry.json) ghi nhận luồng đăng nhập mới ở Student nhận `302 → 302 → 504` sau 3.038 ms. Ba RP đang có phiên trả `200` trong 16–21 ms ngay sau khi dừng IdP. Cả ba baseline tạo phiên riêng và đọc API bảo vệ với `200` trong lúc IdP ngừng hoạt động.
- Mốc sau hạn dựa trên TTL Access Token 180 giây từ realm, cộng thời điểm cuối cùng xác nhận API hoạt động và khoảng đệm hai giây. Script không lấy hạn ID Token ở `/api/session/status` thay cho hạn Access Token. Sau mốc này, ba RP trả `503 idp_unavailable` trong 4.050–4.059 ms. Giới hạn mỗi yêu cầu trình duyệt là 10 giây, giới hạn probe Node là 12 giây.
- Khởi động lại cùng container Keycloak. Discovery và JWKS trả `200`, một profile sạch đăng nhập lại thành công và ba phiên RP đã có đều đọc API với `200`. Kết quả mô tả một lần outage có kiểm soát của cấu hình này. TC01–TC29 vẫn giữ `NOT RUN` đến 05A.
