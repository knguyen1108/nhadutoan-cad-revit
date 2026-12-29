# NhaDuToan – backend

## Chạy trên Windows (PowerShell, trong thư mục backend)
    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    copy .env.example .env        # để trống key vẫn dùng được nhà mẫu
    .venv\Scripts\python -m pytest
    .venv\Scripts\python -m uvicorn app.main:app --reload --port 8000

Tài liệu API tự sinh: http://127.0.0.1:8000/docs

## Ghi chú ghép nối cho frontend
- `PATCH .../scenarios/:sid` thay **toàn bộ** `assumptions`: gửi lại cả object (lấy từ `estimate.assumptions`).
- Ngoài spec: `assumptions.wastage_overrides`, `assumptions.stage_overrides` (chỉnh trong What-if);
  `baseline-specs` nhận thêm `area_m2`, `floors`; hạng mục có thêm `auto_total`, `auto_wastage_pct`, `updated_at`.
- Nhà mẫu: `/elements` dùng id `1`–`11` (xem `app/sample.py`), sơ đồ SVG cần dùng cùng id.

## Giới hạn
- Phần gọi Autodesk chưa được chạy với key thật.
- Đơn giá, định mức, năng suất trong `app/estimator.py` là số ước lượng, chưa đối chiếu nguồn giá.
