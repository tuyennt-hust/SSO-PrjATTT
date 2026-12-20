# Kết quả kiểm thử

**Trạng thái Phase 0:** `TC01` đến `TC29` đều **NOT RUN**. Nhật ký này sẽ được cập nhật sau mỗi lần chạy có bằng chứng. [Danh sách kịch bản](TEST_PLAN.md).

## Mẫu bản ghi cho phase kiểm thử

| Run ID | TC | Thời điểm UTC | Build và cấu hình | Kết quả thực tế | Trạng thái | Minh chứng đã lọc | Lần kiểm lại |
| --- | --- | --- | --- | --- | --- | --- | --- |

Khi thực thi, dùng `PASS`, `FAIL` hoặc `BLOCKED` và ghi mốc, lý do và khác biệt quan sát được. Giữ lịch sử theo run ID và để các kịch bản chưa thực hiện ở `NOT RUN`.

## Phần thực nghiệm

Sau khi chạy, bổ sung liên kết bảng dữ liệu đã lọc trong `experiments/results/`, cấu hình kiểm soát, số mẫu, thống kê và biểu đồ. Ghi hạn chế và điều kiện loại mẫu. Dữ liệu chưa lọc nằm ở vùng cục bộ riêng theo [chính sách](../SECURITY.md).

## 05A-1 · Nghiệm thu chức năng và phiên

Mọi dòng dưới đây cùng run ID **05A1-20261219T070759Z**, ngày 19/12/2026 UTC, cấu hình **B1** tại commit `73f41d6`. [Minh chứng B1 theo mã TC và thời điểm](../tests/functional/05A1-20261219T070759Z.md) gồm image, trình duyệt, cấu hình, kết quả và giới hạn. Tiêu chí đầy đủ theo [TEST_PLAN](TEST_PLAN.md). API được quan sát qua Chrome CDP cùng origin. Chưa đối chiếu bằng Postman. Thứ tự RP là Student, E-Learning, Library.

| TC | UTC | Mong đợi | Quan sát B1 | Trạng thái | Rủi ro / tham chiếu |
| --- | --- | --- | --- | --- | --- |
| TC01 | 07:08:02.611 | Một mật khẩu, OIDC hợp lệ, cookie và hồ sơ đúng | IdP đổi code, BFF LOGIN, cookie Student và profile 200 khớp fixture khi đối chiếu | PASS | SEC-01/02 |
| TC02 | 07:08:04.433 | E-Learning SSO và phiên riêng | CODE_TO_TOKEN, cookie riêng, courses 200, không nhập lại | PASS | SEC-04 |
| TC03 | 07:08:05.890 | Library SSO, audience và cookie riêng | LOGIN thành công qua kiểm tra audience của BFF, cookie Library và books 200 | PASS | SEC-04, audience gián tiếp |
| TC04 | 07:13:07.766 | Từ chối mật khẩu sai, log và giới hạn theo policy | Có lỗi UI, LOGIN_ERROR và 401. Ngưỡng 5 đã đọc cấu hình, hoãn thử ngưỡng | BLOCKED | TM-02, TV1 |
| TC05 | 07:07:59.648 | API riêng trả 401 và UI công khai có login | Ba API 401, có lựa chọn login, không thấy dữ liệu riêng trong các dấu hiệu đã kiểm | PASS | SEC-06/09 |
| TC09 | 07:08:04–07:13:02 | Phân quyền teacher và tài nguyên theo role | Student 403, Teacher 200 với giảng dạy và 403 với tài liệu Admin, Admin 200 cả hai | PASS | TM-09 |
| TC12 | 07:08:07.372 | SLO E-Learning, callback hợp lệ và login mới cần xác thực | IdP LOGOUT, ba BACK_CHANNEL_LOGOUT success, ba API 401, hiện form mật khẩu | PASS | TM-05, mốc từng RP ở B1 |
| TC13 | 07:08:03.251 | Profile riêng tư yêu cầu login | E-Learning hiện form Keycloak khi profile thường đã đăng nhập | PASS | SEC-04 |
| TC15 | 07:08:02.815 | Kho phiên riêng, từ chối phiên RP khác | 200/401/401 trước SSO, ba LOGIN và cookie riêng sau SSO. Chưa kiểm trực tiếp từ chối phiên chéo tại kho | BLOCKED | TM-09, TV2/TV3 |
| TC16 | 07:08:06.304 | Logout Student cục bộ, SSO vào lại | 401/200/200 rồi 200/200/200, không nhập lại mật khẩu | PASS | FR-06/13 |
| TC22 | 07:08:02–07:13:02 | Nghiệp vụ và tìm kiếm theo ma trận fixture | Đúng tài khoản, hồ sơ/điểm/lịch, học liệu, khu giảng viên, danh mục, tìm kiếm 1/0 và quyền tài nguyên | PASS | FR-02/03/04/08, B1 |
| TC23 | 07:08:01–07:08:08 | Quan sát 1/2/3 phiên, probe, popup và nhãn mô phỏng | Đúng ba bước, probe có thời điểm, sau SLO cần login, popup bị chặn hiện unknown. Profile sạch không tạo cookie Student | PASS | FR-10/11, kiểm lại 07:27:51 |

TC06–TC08, TC10–TC11, TC14, TC17–TC21 và TC24–TC29 giữ **NOT RUN**. TC14 dành cho đợt resilience riêng.

## 05A-1 · Đối chiếu bổ sung

[05A1-FOLLOWUP-20261219T073202Z](../tests/functional/05A1-FOLLOWUP-20261219T073202Z.md) trên build B1 ngày 19/12/2026. Giữ nguyên kết quả từng lần chạy ở trên.

| TC | Kết quả cập nhật | Trạng thái hiện tại |
| --- | --- | --- |
| TC15 | B1 xác nhận phiên riêng. Đến 07:32:02 UTC, fixture kho phiên chấp nhận 3/3 phiên sở hữu và từ chối 6/6 cặp chéo ở cả hai thao tác. | PASS |
| TC04 | Đã đối chiếu chính sách realm và bằng chứng lỗi B1. Thiếu kiểm chứng ngưỡng trên fixture riêng được phê duyệt. | BLOCKED |

Tổng hiện tại **11 PASS, 0 FAIL, 1 BLOCKED, 17 NOT RUN**. TC03 giữ PASS với bằng chứng gián tiếp về audience. TC08 và lượt chạy Postman chưa thực hiện.

## 05A-2A · 05A2A-20261219T085326Z

[Mốc UTC, cấu hình, kết quả từng ca và giới hạn bằng chứng](../tests/security/05A2A-20261219T085326Z.md). Giữ nguyên lịch sử hai lượt 05A-1. TC08 đã kiểm tra audience riêng. Collection chỉ kiểm tra tĩnh và mô phỏng guard. HTTP chạy bằng Node, chưa chạy Postman.

| Trạng thái | Số ca | Mã |
| --- | --- | --- |
| PASS | 18 | TC01, TC02, TC03, TC05, TC06, TC07, TC08, TC09, TC12, TC13, TC15, TC16, TC17, TC20, TC21, TC22, TC23, TC25 |
| FAIL | 0 | — |
| BLOCKED | 7 | TC04, TC10, TC11, TC18, TC19, TC24, TC28 |
| NOT RUN | 4 | TC14, TC26, TC27, TC29 |

## 05A-2A-FINISH · 05A2A-FINISH-20261219T142153Z

[Đối chiếu từng tiêu chí, giờ UTC, nguồn và giới hạn](../tests/security/05A2A-FINISH-20261219T142153Z.md). TC10, TC19, TC24 và TC28 chuyển sang PASS. TC11 thiếu xác nhận browser sạch ở lượt OTP lỗi. TC18 thiếu kiểm chứng verifier thực tế và phiên cuối callback. TC04 giữ nguyên. Postman vẫn NOT RUN.

| Trạng thái | Số ca | Mã |
| --- | --- | --- |
| PASS | 22 | TC01, TC02, TC03, TC05, TC06, TC07, TC08, TC09, TC10, TC12, TC13, TC15, TC16, TC17, TC19, TC20, TC21, TC22, TC23, TC24, TC25, TC28 |
| FAIL | 0 | — |
| BLOCKED | 3 | TC04, TC11, TC18 |
| NOT RUN | 4 | TC14, TC26, TC27, TC29 |

## 05A-FINAL · 05A-FINAL-20261220T014155Z

[Minh chứng đã lọc, giới hạn và cách tái lập](../tests/security/05A-FINAL-20261220T014155Z.md). Giữ 22 PASS từ 05A-2A-FINISH. Bổ sung TC26, TC27, TC29. TC14 có số liệu outage nhưng thiếu bằng chứng profile browser sạch lúc login mới. TC04 thiếu ngưỡng, TC11 thiếu kiểm tra phiên sau OTP lỗi cùng lượt, TC18 thiếu kiểm chứng verifier thật và kho phiên cho mọi nhánh. Newman 6.2.3 đạt 10/10 GET và 16/16 assertion, không tính thêm ca.

| Trạng thái | Số ca | Mã |
| --- | --- | --- |
| PASS | 25 | TC01, TC02, TC03, TC05, TC06, TC07, TC08, TC09, TC10, TC12, TC13, TC15, TC16, TC17, TC19, TC20, TC21, TC22, TC23, TC24, TC25, TC26, TC27, TC28, TC29 |
| FAIL | 0 | — |
| BLOCKED | 4 | TC04, TC11, TC14, TC18 |
| NOT RUN | 0 | — |

## 05A-CLOSE · 05A-CLOSE-20261220 · trạng thái cuối

[Bằng chứng mới, kiểm thử hồi quy và giới hạn](../tests/security/05A-CLOSE-20261220.md). Kế thừa 25 PASS từ 05A-FINAL-20261220T014155Z, đối chiếu thêm các giao dịch sau nâng cấp. TC04 POLICY, TC11 INT, TC14 INT + 04C, TC18 TX sau sửa đều PASS. Không sửa các bảng lịch sử. AP01–02 chưa hoàn thành, tách khỏi 29 tiêu chí.

| Trạng thái | Số ca | Mã |
|---|---:|---|
| PASS |29| TC01, TC02, TC03, TC04, TC05, TC06, TC07, TC08, TC09, TC10, TC11, TC12, TC13, TC14, TC15, TC16, TC17, TC18, TC19, TC20, TC21, TC22, TC23, TC24, TC25, TC26, TC27, TC28, TC29 |
| FAIL |0| — |
| BLOCKED |0| — |
| NOT RUN |0| — |

## 05A-SECURE-20261220 · hồi quy sau bảo trì

Giữ nguyên 29 PASS của 05A-CLOSE. Lượt này dùng Chrome trên lab chính với phiên mới, không chạy lại toàn bộ TEST_PLAN.

| Kiểm tra | Kết quả |
|---|---|
| HTTPS, Discovery và JWKS | 200, issuer đúng, có khóa công khai |
| Student | Đúng vai trò trên ba RP, hồ sơ khớp, quyền giảng viên, tài nguyên quản trị và audit đều 403 |
| ADMIN ứng dụng | Đăng nhập tương tác qua Keycloak, tài khoản có đăng ký OTP. Hồ sơ Student 403, khu vực giảng viên, tài nguyên quản trị và audit 200 |
| Hai lượt | Visualizer 1 → 3 → 0, logout Student chỉ kết thúc phiên cục bộ, đăng nhập lại qua SSO và SLO trả 401 trên cả ba RP |
| Toàn vẹn | 10/10 healthy, 4 user realm ứng dụng, 2 đăng ký OTP, không đổi dữ liệu đo 04C |

Không ghi dữ liệu nhập MFA, token, cookie hay ảnh hồ sơ thật. Kiểm tra phục hồi và giới hạn bằng chứng được ghi tại mục 05A-SECURE-20261220 trong SECURITY_ANALYSIS của TV1.
