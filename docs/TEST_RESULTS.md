# Kết quả kiểm thử

**Trạng thái Phase 0:** `TC01` đến `TC29` đều **NOT RUN**. Nhật ký này sẽ được cập nhật sau mỗi lần chạy có bằng chứng. [Danh sách kịch bản](TEST_PLAN.md).

## Mẫu bản ghi cho phase kiểm thử

| Run ID | TC | Thời điểm UTC | Build và cấu hình | Kết quả thực tế | Trạng thái | Minh chứng đã lọc | Lần kiểm lại |
| --- | --- | --- | --- | --- | --- | --- | --- |

Khi thực thi, dùng `PASS`, `FAIL` hoặc `BLOCKED` và ghi mốc, lý do và khác biệt quan sát được. Giữ lịch sử theo run ID và để các kịch bản chưa thực hiện ở `NOT RUN`.

## Phần thực nghiệm

Sau khi chạy, bổ sung liên kết bảng dữ liệu đã lọc trong `experiments/results/`, cấu hình kiểm soát, số mẫu, thống kê và biểu đồ. Ghi hạn chế và điều kiện loại mẫu. Dữ liệu chưa lọc nằm ở vùng cục bộ riêng theo [chính sách](../SECURITY.md).
