# Tài liệu Thiết kế — Web Xem CAD/Revit & Dự toán Nhà ở Dân dụng (`NhaDuToan`)

- **Ngày lập:** 2026-12-29
- **Trạng thái:** Bản nháp chờ rà soát & phê duyệt
- **Phạm vi:** Dự án MVP chạy local (React/Vite + Python FastAPI + SQLite)
- **Phân vai:**
  - **Antigravity:** Ý tưởng sản phẩm, trải nghiệm người dùng (UX), thiết kế giao diện (UI), frontend React/Vite & hợp đồng API.
  - **Claude:** Backend Python FastAPI, tích hợp Autodesk Platform Services (APS), logic bóc tách/ước tính chi phí – vật liệu – tiến độ, so sánh phương án What-if, lưu trữ SQLite.

---

## 1. Mục tiêu & Lý do xây dựng (Intent & Why)

Người dùng hiện phải mở rời rạc nhiều công cụ khác nhau (AutoCAD/Revit để xem bản vẽ, Excel/máy tính để cộng tiền, công cụ khác để ước lượng tiến độ). Dự án này gom toàn bộ vào **một trang web duy nhất**, tập trung vào **nhà ở dân dụng** (nhà phố, biệt thự, nhà cấp 4).

**Tiêu chí thành công cốt lõi:** **đơn giản, dễ dùng, và quan trọng nhất là ai xem cũng hiểu** — từ chủ nhà không rành kỹ thuật đến kiến trúc sư (KTS) và nhà thầu đều nhìn vào là nắm ngay:
1. Ngôi nhà trông thế nào (3D hoặc bản vẽ 2D trực quan).
2. Ước tính tốn bao nhiêu tiền và chia theo từng giai đoạn dễ hiểu.
3. Cần mua những vật liệu gì theo đơn vị đời thường (bao xi măng, tấn thép, viên gạch, thùng sơn…).
4. Thi công mất khoảng bao lâu, cần trung bình bao nhiêu thợ.
5. Thử giả định thay đổi (*What-if*) thì chênh lệch tiền và thời gian thế nào.
6. Ghim ghi chú (*comment*) trực tiếp lên vị trí cụ thể trên mô hình/bản vẽ để trao đổi.

---

## 2. Mục tiêu, Phi mục tiêu & Điều cần tránh

### Mục tiêu (Goals)
- Tải lên trực tiếp file gốc **`.rvt`** (Revit) và **`.dwg`** (AutoCAD) qua **Autodesk Platform Services (APS)** gói Free.
- Hiển thị mô hình 3D (`.rvt`) hoặc bản vẽ 2D (`.dwg`) ngay trên trình duyệt bằng **APS Viewer SDK**.
- **Tự động tính** chi phí, vật liệu, thời gian thi công ngay sau khi file sẵn sàng (không bắt KTS/chủ nhà/nhà thầu phải tự gõ tổng).
- Cho phép **chỉnh tay** đơn giá, hao hụt hoặc thời lượng khi có báo giá thực tế, hiển thị rõ nhãn *"Tự tính"* vs *"Đã chỉnh tay"*.
- Hỗ trợ **Giả định thay đổi (What-if)** so sánh chênh lệch với bản gốc mà không làm ghi đè bản gốc.
- Hỗ trợ **Ghim comment trực tiếp** lên mô hình 3D hoặc bản vẽ 2D (kèm tên người ghi và trạng thái *Đang bàn / Đã chốt*).
- Có sẵn **1 nhà mẫu tích hợp** (không cần API key Autodesk, không tốn lượt dịch file) để xem thử và phát triển giao diện ngay lập tức.
- Giao diện hỗ trợ in/xuất PDF báo giá gọn gàng; backend hỗ trợ xuất CSV bảng vật liệu/chi phí.

### Phi mục tiêu (Non-goals — chưa làm ở MVP)
- Đăng nhập, phân quyền tài khoản, thanh toán, đa người dùng online theo thời gian thực (WebSocket).
- Công trình thương mại lớn, cao ốc, nhà xưởng phức tạp, MEP chuyên sâu (HVAC công nghiệp, PCCC).
- Hồ sơ dự toán pháp lý / định mức nhà nước đầy đủ mã hiệu công tác để đấu thầu.
- Hỗ trợ tải lên `.ifc` / `.dxf` trực tiếp ở v1 (có thể bổ sung sau khi `.rvt`/`.dwg` ổn định).
- So sánh nhiều phiên bản file CAD/Revit chồng lớp (version diff hình học) hay tự động kiểm tra va chạm (clash detection).
- CSDL đám mây (PostgreSQL/S3) — MVP dùng SQLite + thư mục file local.

### Điều cần tránh (Anti-goals — coi như thất bại nếu xảy ra)
- Giao diện chi chít nút bấm như "Revit thu nhỏ" khiến chủ nhà hoặc người không chuyên nhìn vào bị ngợp.
- Dùng thuật ngữ chuyên ngành khô khan (mã hiệu định mức, tên family thô) làm thông tin chính mà không dịch sang ngôn ngữ đời thường.
- Bắt người dùng phải tự điền bảng Excel dài thì mới thấy được tổng dự toán.
- Thử thay đổi What-if làm mất hoặc ghi đè âm thầm số liệu bản gốc.
- Dịch lại cùng một file `.rvt`/`.dwg` mỗi lần mở dự án, làm cạn hạn mức Free của APS.

---

## 3. Ràng buộc kỹ thuật & Hạn mức nền tảng

### 3.1. Autodesk Platform Services (APS) — Gói Free hàng tháng
| Hạng mục | Hạn mức Free / tháng | Áp dụng cho dự án |
| --- | --- | --- |
| Complex Jobs | **20 lượt** | Mọi file **`.rvt`** (bất kể dung lượng), `.ifc` > 10MB |
| Simple Jobs | **60 lượt** | File **`.dwg`** (≤ 500MB), `.ifc` ≤ 10MB |
| Basic API Calls | **300.000 lượt** | Đọc metadata, thuộc tính cấu kiện, manifest |
| APS Viewer SDK | **Miễn phí** | Hiển thị 3D/2D trong trình duyệt |

- **Quy tắc bắt buộc để tiết kiệm lượt:**
  - Tách riêng bảng `translation_cache` theo **SHA-256 hash** của file. Khi người dùng tải lại file đã từng dịch thành công trên máy, backend tạo **một dự án mới độc lập** (comment, override, What-if riêng) nhưng **tái sử dụng `urn` và metadata cache**, không gọi `POST job` lại.
  - Khi xoá dự án (`DELETE /api/projects/:id`), mặc định **giữ lại** `translation_cache` và file trên OSS bucket (chế độ `persistent`) để lần sau tải lại không mất thêm lượt dịch Free.
  - Lưu bộ đếm số lượt Complex/Simple đã dùng theo tháng hiện tại trong SQLite (tăng mỗi khi thực sự gửi `POST job` lên APS, kể cả job bị lỗi dịch, để không đếm thiếu hạn mức) và hiển thị minh bạch trên Trang chủ.
  - Khi chưa cấu hình biến môi trường APS (`APS_CLIENT_ID`, `APS_CLIENT_SECRET`), ứng dụng vẫn khởi động bình thường và cho phép dùng **nhà mẫu** (không crash).

### 3.2. Sự khác nhau giữa `.rvt` và `.dwg`
- **`.rvt` (BIM 3D):** Có cây cấu kiện, tầng (*Levels*), loại cấu kiện (*Walls, Floors, Columns, Structural Framing, Structural Foundations, Roofs, Doors, Windows, Rooms*), diện tích và thể tích. Backend trích xuất tự động từ Model Derivative metadata.
- **`.dwg` (CAD 2D):** Chỉ gồm đường nét/lớp vẽ, không có sẵn chiều cao tầng, thể tích hay vật liệu 3D. Vì vậy sau khi dịch & hiển thị bản vẽ 2D, UI **không giả vờ tự đoán chính xác 100%** mà mở một bảng hỏi ngắn 6 thông số đời thường (diện tích xây dựng/tầng, số tầng, chiều cao tầng trung bình, loại móng, loại mái, gói hoàn thiện) rồi tính toán từ đó.

### 3.3. Môi trường chạy local
- **Máy đích:** Windows (đã cài Python và Node.js).
- Chạy dev bằng 2 tiến trình local:
  - Backend: `uvicorn` tại `http://127.0.0.1:8000`
  - Frontend: Vite dev server tại `http://127.0.0.1:5173`, proxy `/api` → `http://127.0.0.1:8000` (tránh lỗi CORS khi phát triển).

---

## 4. Các phương án đã cân nhắc (Approaches)

| Phương án | Mô tả ngắn | Đánh đổi | Quyết định |
| --- | --- | --- | --- |
| 1. HTML/Tailwind/JS thuần + FastAPI | Không cần Node.js/build step, Python phục vụ cả UI lẫn API | Nhẹ nhất nhưng khó quản lý state phức tạp khi app lớn lên | Không chọn |
| **2. React/Vite + Tailwind + Python FastAPI + SQLite** | Tách rõ `frontend/` và `backend/` chuẩn SaaS, quản lý state tốt cho liên kết 2 chiều, What-if & comment | Cần Node.js và chạy 2 server khi dev (người dùng đã cài Node.js) | **Đã chọn** |
| 3. Prototype mock độc lập, Claude tự chọn backend stack | Tối đa linh hoạt cho Claude chọn framework backend | Phải giữ hợp đồng chặt tay hơn, dễ lệch chi tiết nhỏ lúc ghép | Không chọn |

---

## 5. Kiến trúc hệ thống & Cấu trúc thư mục

```mermaid
flowchart LR
  U["Trình duyệt (React + Vite + Tailwind)"]
  V["APS Viewer SDK (3D/2D CDN)"]
  API["FastAPI Backend (Python)"]
  DB[("SQLite + Cache file local")]
  APS["Autodesk Platform Services (OSS + Model Derivative)"]

  U <-->|"/api/* JSON"| API
  U <-->|"Token read-only + URN"| V
  V <-->|"Stream SVF2"| APS
  API <-->|"SHA-256 cache, dự án, override, What-if, comment"| DB
  API <-->|"Upload, dịch 1 lần, đọc metadata"| APS
```

### Cấu trúc thư mục đề xuất
```text
Building web design/
├── docs/superpowers/specs/          # Tài liệu thiết kế này
├── frontend/                        # React + Vite + Tailwind (Antigravity thiết kế)
│   ├── src/
│   │   ├── components/
│   │   │   ├── viewer/              # ApsViewer.jsx + SampleHouseSvg.jsx (fallback nhà mẫu)
│   │   │   ├── summary/             # KpiCards, CostTab, MaterialTab, TimelineTab, CommentsTab
│   │   │   ├── scenarios/           # WhatIfDrawer, CompareModal
│   │   │   ├── dwg/                 # DwgGuidedForm.jsx
│   │   │   └── common/              # Badge, Toast, EmptyState, PrintReport
│   │   ├── pages/
│   │   │   ├── HomePage.jsx         # Danh sách dự án, upload, nhà mẫu, hạn mức APS
│   │   │   └── WorkspacePage.jsx    # Bố cục A (song song 2 cột)
│   │   ├── services/
│   │   │   ├── api.js               # Adapter gọi REST API (hỗ trợ VITE_USE_MOCK=true)
│   │   │   └── mockData.js          # Dữ liệu mẫu nhà phố 2 tầng 5×15m
│   │   └── styles/                  # Design tokens CSS variables
│   ├── .env.example                 # VITE_USE_MOCK=false
│   └── vite.config.js               # Proxy /api -> http://127.0.0.1:8000
└── backend/                         # Python FastAPI + SQLite (Claude triển khai)
    ├── app/
    │   ├── main.py                  # FastAPI app & routers
    │   ├── config.py                # Đọc .env (APS keys, paths, SQLite URL)
    │   ├── db.py                    # SQLite schema & helpers
    │   ├── aps_client.py            # OAuth 2-legged, OSS upload, Model Derivative, metadata
    │   ├── extractor.py             # Trích xuất khối lượng từ metadata .rvt + mapping dbId <-> stage
    │   ├── estimator.py             # Công thức nhà ở dân dụng, bảng đơn giá mặc định, tiến độ, What-if diff
    │   └── routers/                 # projects, aps, estimate, scenarios, comments, export
    ├── data/                        # SQLite DB & cache metadata (gitignored)
    ├── .env.example                 # APS_CLIENT_ID, APS_CLIENT_SECRET, APS_BUCKET_KEY
    └── requirements.txt
```

---

## 6. Thiết kế Giao diện & Trải nghiệm (UI/UX — Bố cục A)

### 6.1. Nguyên tắc ngôn ngữ & trình bày
- **Mọi từ ngữ đều hướng tới người không chuyên:**
  - Dùng *Móng & nền*, *Phần thô*, *Hoàn thiện*, *Điện nước* thay vì thuật ngữ kỹ thuật cứng.
  - Quy đổi vật tư sang đơn vị quen thuộc: `bao xi măng (50kg)`, `tấn thép`, `viên gạch`, `m³ cát/đá`, `thùng sơn (18L)`, `m² gạch lát`, `bộ cửa`, `cuộn dây điện`, `m ống nước`, `bộ thiết bị WC`.
  - Định dạng số kiểu Việt Nam: `1,13 tỷ`, `465 triệu`, `7,5 triệu/m²`, `25.000 viên`; dùng `tabular-nums` cho mọi con số để thẳng hàng.
- **Minh bạch nguồn số liệu:** Mỗi hạng mục/đơn giá có nhãn rõ:
  - `Tự tính` (lấy từ mô hình + đơn giá mặc định)
  - `Ước tính từ thông số nhập` (đối với file `.dwg` 2D)
  - `Đã chỉnh tay` (kèm tên người chỉnh nếu có, và nút *Khôi phục mặc định*)
- **Không gây rối mắt:** Thông tin chi tiết (đơn giá từng món, ghi chú kỹ thuật, tỷ lệ hao hụt) chỉ xổ ra khi người dùng bấm mở; màn hình mặc định chỉ hiển thị tổng quan gọn gàng.

### 6.2. Hệ màu & Visual Tokens *(đề xuất thiết kế)*
- Phong cách sạch sẽ, sáng (light-first), gợi cảm giác bản vẽ kiến trúc hiện đại, tương phản cao:
  - Nền trang: `#F8FAFC`, thẻ: `#FFFFFF`, viền mảnh: `#E2E8F0`
  - Chữ chính: `#0F172A`, chữ phụ: `#64748B`
  - Màu nhấn chính: `#2563EB` (xanh kiến trúc)
  - **Mã màu 4 giai đoạn (thống nhất xuyên suốt 3D filter, thanh chi phí, danh sách vật liệu và biểu đồ tiến độ):**
    - `mong` (Móng & nền): `#D97706` (vàng đất)
    - `tho` (Phần thô): `#2563EB` (xanh kết cấu)
    - `hoanthien` (Hoàn thiện): `#059669` (xanh ngọc)
    - `mep` (Điện nước): `#7C3AED` (tím kỹ thuật)

### 6.3. Màn hình 1 — Trang chủ / Danh sách dự án (`/`)
1. **Thanh đầu trang:** Logo `NhaDuToan`, huy hiệu nhỏ hiển thị hạn mức APS tháng này (vd: `RVT: 2/20 · DWG: 5/60`). Nếu chưa cấu hình key APS, hiện banner nhỏ hướng dẫn thêm key (không chặn nút *Dùng thử nhà mẫu*).
2. **Khu vực tải file trung tâm:** Vùng kéo thả hỗ trợ `.rvt` và `.dwg` (tối đa 500MB cho `.dwg`; ghi rõ *"Mỗi file chỉ dịch 1 lần — mở lại miễn phí"*). Cạnh đó có nút nổi bật **"Dùng thử nhà mẫu (Nhà phố 2 tầng)"**.
3. **Danh sách dự án đã lưu:** Dạng thẻ gọn gồm: tên file, nhãn loại (`RVT 3D` / `DWG 2D` / `NHÀ MẪU`), trạng thái (*Đang dịch…* / *Sẵn sàng* / *Cần nhập thông số* / *Lỗi*), tổng dự toán ước tính, ngày tạo, nút mở & nút xoá.

### 6.4. Màn hình 2 — Không gian làm việc chính (`/projects/:id`, **Bố cục A**)
- **Top bar (1 hàng gọn):**
  - Nút quay lại Trang chủ · Tên dự án + nhãn loại file (`RVT 3D` / `DWG 2D` / `NHÀ MẪU`) + cảnh báo nhỏ nếu là ước tính tham khảo
  - Bộ chọn **Phương án đang xem** (dropdown: `Bản gốc` + danh sách các phương án *What-if*)
  - Nút `Thử thay đổi` (mở What-if drawer)
  - Nút `So sánh` (mở modal so sánh Bản gốc vs What-if khi có ≥ 1 phương án)
  - Nút `Xuất báo giá` (menu: *In / Lưu PDF*, *Tải bảng CSV*)

- **Cột trái (~58–60% màn hình desktop):**
  - **Thanh công cụ trên khung viewer (gọn 1 hàng):**
    - Cụm pill lọc nhanh giai đoạn: `Toàn bộ` | `Móng` | `Phần thô` | `Hoàn thiện` | `Điện nước`
    - Nút bật/tắt `Ghim ghi chú` (khi bật, con trỏ chuyển sang chế độ đặt pin lên mô hình/bản vẽ)
    - Nút `Khôi phục góc nhìn`
  - **Khung hiển thị:**
    - Với `.rvt` / `.dwg` đã dịch: **APS Viewer** hiển thị 3D (hoặc 2D), đồng thời vẽ các **chấm pin comment** nổi trên vị trí tương ứng (lọc theo trạng thái *Đang bàn / Đã chốt* nếu muốn).
    - Với *nhà mẫu*: Hiển thị **sơ đồ SVG mặt cắt tương tác** (tham chiếu bản phác thảo `layout-mockup.html` đã gửi trong phiên brainstorming), vẫn bấm được từng giai đoạn và thử đặt ghim comment bình thường.
  - **Dải trạng thái dưới khung viewer:** Giải thích ngắn *"Đang xem: Phần thô (đã cô lập cấu kiện)"* hoặc nhắc *"Nhấp vào một điểm trên mô hình để gắn ghi chú"*.

- **Cột phải (~40–42% màn hình desktop):**
  - **2 thẻ KPI nổi bật (luôn cố định phía trên):**
    - **Tổng dự toán** (vd: `1,13 tỷ`, dòng phụ `≈ 7,5 triệu/m² · Gói Tiêu chuẩn`). Nếu đang xem một giai đoạn đơn lẻ thì đổi thành tổng của giai đoạn đó (`465 triệu · 41% tổng chi phí`). Nếu đang xem *What-if*, hiện chip chênh lệch so với bản gốc (`+85 triệu` màu đỏ nhạt hoặc `-40 triệu` màu xanh lá).
    - **Thời gian thi công** (vd: `20 tuần`, dòng phụ `Trung bình 8–9 thợ/ngày`). Tương tự hiện chip `+2 tuần` / `-1 tuần` khi xem *What-if*.
  - **4 tab nội dung:**
    1. **Chi phí:** Danh sách 4 giai đoạn có thanh tỷ trọng màu, số tiền, mô tả ngắn đời thường. Bấm vào 1 giai đoạn để **mở rộng chi tiết** (các khoản mục con + nút *Chỉnh tay đơn giá / thời lượng* + nhãn `Tự tính` / `Đã chỉnh tay`) và **đồng bộ làm sáng trên mô hình**.
    2. **Vật liệu:** Danh sách vật liệu theo giai đoạn (tên vật liệu, số lượng + đơn vị đời thường, đơn giá, thành tiền, `% hao hụt`), cho phép chỉnh đơn giá/hao hụt và hiện rõ ghi chú hao hụt.
    3. **Tiến độ:** Biểu đồ Gantt đơn giản theo **tuần** (`Tuần 1` → `Tuần N`) thể hiện chồng lấn tự nhiên (vd: Điện nước chạy song song cuối Phần thô / đầu Hoàn thiện), kèm số thợ trung bình mỗi giai đoạn và nút chỉnh nhanh số tuần hoặc số thợ.
    4. **Ghi chú (Comments):** Danh sách ghim comment (lọc *Tất cả / Đang bàn / Đã chốt*). Bấm 1 ghi chú → Viewer tự xoay/phóng về đúng góc nhìn & làm nổi bật chấm pin đó. Cho phép sửa nội dung, đổi trạng thái, xoá, và thêm tên người ghi đơn giản (*Chủ nhà / KTS / Nhà thầu / tên tự nhập*).

### 6.5. Liên kết hai chiều (3D ↔ Bảng dự toán)
- Backend chọn **1 viewable chuẩn (`default_viewable_guid`)** cho mỗi file (ưu tiên view 3D mặc định với `.rvt`, hoặc `Model`/view chính với `.dwg`) để frontend và backend luôn dùng chung đúng hệ `dbId` và toạ độ pin.
- Frontend tải bản đồ ánh xạ `dbId` → giai đoạn qua endpoint riêng **`GET /api/projects/:id/elements`** (cache 1 lần khi mở dự án, không tải lại mỗi lần đổi What-if hay sửa đơn giá).
- **Từ bảng → 3D:** Bấm giai đoạn `tho` → Viewer gọi `isolate()` hoặc tô màu nhấn mạnh các `dbId` thuộc `tho` và làm mờ các phần còn lại.
- **Từ 3D → bảng:** Bấm vào một bức tường/sàn/cột trên Viewer → đọc `dbId`, tra map từ `/elements`, tự chọn đúng giai đoạn tương ứng bên phải và hiển thị hộp thông tin ngắn gọn (*"Tường gạch tầng 1 · ~18,5 m² · Thuộc Phần thô"*).

### 6.6. Bảng hỏi bổ sung cho file `.dwg` 2D (`DwgGuidedForm`)
Tự mở ngay sau khi dịch `.dwg` xong nếu chưa có `dwg_inputs`. Gồm 6 trường chính có giá trị gợi ý sẵn:
1. Loại nhà (`house_type`): *Nhà cấp 4* (`cap4`) / *Nhà phố* (`nha_pho`) / *Biệt thự* (`biet_thu`)
2. Diện tích xây dựng 1 tầng (`area_per_floor_m2`, m²) *(gợi ý dùng thước đo trong APS Viewer 2D để đo nhanh)*
3. Số tầng (`floors`: 1, 2, 3, 4…)
4. Chiều cao trung bình mỗi tầng (`floor_height_m`, mặc định `3.6`)
5. Loại móng (`foundation_type`): *Móng đơn* (`don`) / *Móng băng* (`bang`) / *Móng cọc* (`coc`)
6. Gói hoàn thiện (`tier`): *Cơ bản* (`basic`) / *Tiêu chuẩn* (`standard`) / *Khá* (`premium`)
*(Tuỳ chọn nâng cao thu gọn: loại mái `roof_type`, vật liệu tường `wall_material`, số mặt tiền `facade_count`: `1 | 2 | 3`).*

Nếu tải lại một file `.dwg` trùng SHA-256 cache, dự án mới vẫn bắt đầu ở trạng thái `needs_dwg_inputs` (không tự sao chép giả định của dự án cũ). Khi sửa lại `dwg_inputs` trên dự án đã `ready`, hệ thống tính lại `auto_value` nhưng **giữ nguyên** các đơn giá chỉnh tay và các phương án What-if đã tạo.

### 6.7. Trạng thái biên & Responsive
- **Đang tải/dịch file:** Hiển thị bước rõ ràng (*"1/3 Đang tải file lên Autodesk"* → *"2/3 Đang dựng mô hình 3D (có thể mất 1–3 phút với file Revit lớn)"* → *"3/3 Đang đọc khối lượng cấu kiện"*), không khoá người dùng khỏi trang chủ.
- **Lỗi dịch file / thiếu APS key:** Hiện thông báo tiếng Việt thân thiện, lý do dễ hiểu, nút *Thử lại* hoặc *Mở nhà mẫu*.
- **Dưới `1024px` (mobile/màn hình hẹp):** Xếp dọc — 2 thẻ KPI thu gọn dính trên cùng, khung Viewer cao ~45% màn hình, phía dưới là 4 tab chi tiết.

---

## 7. Mô hình dữ liệu & Logic tính toán (Domain Model)

### 7.1. Định danh chuẩn
- **Giai đoạn (`stage_id`):** `"mong"` | `"tho"` | `"hoanthien"` | `"mep"`
- **Loại nhà (`house_type`):** `"cap4"` | `"nha_pho"` | `"biet_thu"`
- **Gói hoàn thiện (`tier`):** `"basic"` | `"standard"` | `"premium"`
- **Loại móng (`foundation_type`):** `"don"` | `"bang"` | `"coc"`
- **Loại mái (`roof_type`):** `"ton"` | `"betong"` | `"ngoi"`
- **Vật liệu tường (`wall_material`):** `"gach_dac"` | `"gach_nhe"`
- **Số mặt tiền (`facade_count`):** `1` | `2` | `3`
- **Nguồn file (`source_type`):** `"rvt"` | `"dwg"` | `"sample"`
- **Trạng thái dự án (`status`):** `"uploading"` | `"translating"` | `"needs_dwg_inputs"` | `"ready"` | `"error"`

### 7.2. Cấu trúc chi phí giai đoạn & Quy tắc nhân công
Để tab **Chi phí** và tab **Vật liệu** luôn cộng khớp tuyệt đối (`materials_cost + labor_cost == effective_cost`):
- Mỗi giai đoạn tách rõ:
  - `materials_cost`: tổng `effective_total` của các vật liệu (`items[]`) trong giai đoạn đó.
  - `labor_cost`: chi phí nhân công & máy thi công (khoán gọn theo m²/khối lượng, dễ hiểu với nhà ở dân dụng Việt Nam).
- **Quy tắc tiến độ ↔ chi phí:** Khi người dùng chỉnh tay số tuần (`duration_weeks`) hoặc số thợ (`workers` / `crew_size`) để đẩy nhanh hoặc kéo dài tiến độ, **tổng `labor_cost` giữ nguyên** (cùng khối lượng công việc, chỉ thay đổi tốc độ thi công). Chỉ khi người dùng sửa trực tiếp `labor_cost` thì tổng chi phí nhân công mới đổi.

### 7.3. Cơ chế Tự tính vs Chỉnh tay (Overrides)
Mỗi dòng vật liệu / chi phí và mỗi giai đoạn tiến độ đều theo mô hình:
- `auto_value`: giá trị backend tự tính từ mô hình + đơn giá/năng suất mặc định.
- `override_value`: `null` nếu chưa chỉnh, hoặc số người dùng đã nhập.
- `effective_value`: `override_value ?? auto_value`.
- `is_overridden`: `boolean`.
- `updated_by_label`: chuỗi tự do (vd: `"Nhà thầu"`, `"Chủ nhà"`).
- `updated_at`: ISO timestamp.

**Phạm vi override:**
- **Đơn giá & hao hụt vật liệu áp dụng toàn dự án theo `key`** (vd: `"thep"`, `"xi_mang"` — cùng một loại thép thì giá 1 tấn giống nhau ở cả Móng lẫn Phần thô).
- `PUT /api/projects/:id/overrides` **luôn chỉnh bản gốc (`baseline`)**. Các phương án What-if **kế thừa** override của bản gốc, trừ khi `assumptions` của riêng phương án đó ghi đè cùng khoá. Khi người dùng đang xem một phương án What-if và sửa giá, frontend gọi `PATCH /api/projects/:id/scenarios/:sid` (không làm bẩn bản gốc).
- Mọi thao tác chỉnh tay đều **hoàn nguyên được** về `auto_value`.

### 7.4. Giả định gốc (`baseline_specs`) & Giả định thay đổi (What-if Scenarios)
Mỗi dự án (kể cả `.rvt` và `sample`) đều lưu một bộ `baseline_specs` dùng làm mốc so sánh cho What-if:
- Với `.dwg`: lấy trực tiếp từ `dwg_inputs`.
- Với `.rvt` / `sample`: backend tự điền giá trị mặc định rõ ràng (`tier: "standard"`, `foundation_type: "bang"`, `roof_type: "betong"`, `wall_material: "gach_dac"`, `house_type: "nha_pho"`, `facade_count: 1`, còn `area_m2` và `floors` lấy từ metadata `.rvt` hoặc dữ liệu mẫu) và cho phép người dùng chỉnh lại nếu muốn qua `PUT /api/projects/:id/baseline-specs`.

Mỗi dự án luôn có **1 bản gốc** (`is_baseline: true`, không bị ghi đè khi tạo What-if). Một phương án *What-if* lưu một object `assumptions` gồm các thay đổi so với `baseline_specs`:
```json
{
  "tier": "premium",
  "foundation_type": "bang",
  "roof_type": "ngoi",
  "wall_material": "gach_nhe",
  "floors_delta": 0,
  "area_multiplier": 1.0,
  "crew_size": 10,
  "unit_price_overrides": {
    "thep": 16500000
  }
}
```
Khi có `floors_delta` hoặc `area_multiplier`, phần thân/hoàn thiện/điện nước co giãn theo tỷ lệ; phần móng điều chỉnh nhẹ hơn theo hệ số phù hợp (để Claude cân chỉnh trong `estimator.py`).

### 7.5. Ghim ghi chú (Comment Pins)
Hỗ trợ cả 3D (`.rvt`), 2D (`.dwg`), và sơ đồ SVG (nhà mẫu):
```json
{
  "id": "c_01",
  "project_id": "p_01",
  "author_label": "Chủ nhà",
  "body": "Cửa sổ phòng ngủ 1 mở rộng thêm 30cm cho sáng.",
  "status": "open",
  "stage_id": "hoanthien",
  "anchor": {
    "anchor_type": "world3d",
    "position": { "x": 12.4, "y": 4.2, "z": 3.1 },
    "db_id": 4512,
    "viewable_guid": "abc-123",
    "camera_state": { "position": [20, 12, 18], "target": [12, 4, 3] }
  },
  "created_at": "2026-12-29T15:00:00Z"
}
```
- `anchor_type`: `"world3d"` (tọa độ thực trên APS Viewer 3D), `"sheet2d"` (tọa độ trên bản vẽ 2D), hoặc `"svg_pct"` (`x, y` theo % trên sơ đồ SVG nhà mẫu).
- `status`: `"open"` (*Đang bàn*) | `"resolved"` (*Đã chốt*).

---

## 8. Hợp đồng dữ liệu Frontend ↔ Backend (REST API Contract)

Tất cả endpoint có tiền tố `/api`, trả JSON UTF-8. Lỗi trả `{ "error": { "code": "...", "message": "Thông báo tiếng Việt dễ hiểu" } }` với HTTP status tương ứng (`400`, `404`, `409`, `422`, `500`).

**Quy ước tiền tệ & thời gian:**
- Tiền tệ trong API tính theo đơn vị **VNĐ (số nguyên)** — frontend tự format sang `triệu` / `tỷ`.
- Thời gian trong API dùng ISO-8601 UTC (`2026-12-29T15:00:00Z`).
- Tiến độ tính theo **tuần** (`integer` hoặc bước `0.5`).

### 8.1. Hệ thống & APS
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/api/health` | Kiểm tra server sống, trả `{ "ok": true, "aps_configured": bool }` |
| `GET` | `/api/aps/quota` | Trả hạn mức tháng hiện tại: `{ "month": "2026-12", "complex_used": 2, "complex_limit": 20, "simple_used": 5, "simple_limit": 60 }` |
| `GET` | `/api/aps/token` | Trả access token **read-only** (`viewables:read`) cho APS Viewer: `{ "access_token": "...", "expires_in": 3599 }` |

### 8.2. Dự án & Tải file
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/api/projects` | Danh sách dự án tóm tắt (kèm `status`, `source_type`, `total_cost`, `total_weeks`, `created_at`) |
| `POST` | `/api/projects/upload` | `multipart/form-data` (`file`: `.rvt` hoặc `.dwg`, optional `name`). Dedupe theo SHA-256: luôn tạo **dự án mới độc lập**; nếu trúng cache thì gắn ngay `urn` + metadata (`ready` với `.rvt`, `needs_dwg_inputs` với `.dwg`). |
| `POST` | `/api/projects/sample` | Tạo ngay dự án **nhà phố 2 tầng 5×15m mẫu** (`source_type: "sample"`, `status: "ready"`, không gọi APS). |
| `GET` | `/api/projects/:id` | Chi tiết dự án, `urn`, `default_viewable_guid`, `viewables[]` (`[{ guid, name, role: "3d"\|"2d" }]`), `status`, `baseline_specs`, `dwg_inputs`, `extraction_summary`. |
| `GET` | `/api/projects/:id/status` | Polling nhẹ tiến độ dịch file: `{ "status": "translating", "progress_pct": 45, "step_label": "Đang dựng mô hình 3D...", "error_message": null }`. |
| `POST` | `/api/projects/:id/retry` | Gửi lại job dịch APS cho dự án đang ở trạng thái `error` (dùng lại file đã tải lên OSS/local, không bắt upload lại). |
| `PUT` | `/api/projects/:id/dwg-inputs` | Lưu thông số `.dwg` (`house_type`, `area_per_floor_m2`, `floors`, `floor_height_m`, `foundation_type`, `tier`, `roof_type`, `wall_material`, `facade_count`), chuyển `status` → `"ready"`; nếu sửa lại thì giữ nguyên override đơn giá & What-if. |
| `PUT` | `/api/projects/:id/baseline-specs` | Cập nhật giả định mặc định (`tier`, `foundation_type`, `roof_type`, `wall_material`, `house_type`, `facade_count`) cho dự án `.rvt` / `sample`. |
| `DELETE` | `/api/projects/:id` | Xoá dự án (comments/overrides/scenarios); **giữ lại** `translation_cache` và object OSS để không mất lượt dịch khi tải lại file. |

### 8.3. Dự toán, Chỉnh tay & Ánh xạ 3D
- `GET /api/projects/:id/elements`
  Trả dữ liệu ánh xạ tĩnh riêng (cache 1 lần phía frontend khi mở dự án):
  ```json
  {
    "project_id": "p_01",
    "viewable_guid": "abc-123",
    "elements": {
      "4512": { "stage_id": "tho", "label": "Tường gạch tầng 1", "metric": "18,5 m²" }
    }
  }
  ```
- `GET /api/projects/:id/estimate?scenario_id=<optional>`
  Trả cấu trúc chính dùng cho **toàn bộ cột phải** (delta được đặt phẳng trong `kpis` và từng `stage`, kèm `material_highlights` có schema rõ ràng):
```json
{
  "project_id": "p_01",
  "scenario_id": "sc_baseline",
  "scenario_name": "Bản gốc",
  "is_baseline": true,
  "estimation_source": "rvt_extracted",
  "confidence": "high",
  "tier": "standard",
  "area_m2": 150,
  "kpis": {
    "total_cost": 1125000000,
    "cost_per_m2": 7500000,
    "total_weeks": 20,
    "avg_workers": 8,
    "total_cost_delta": 0,
    "total_weeks_delta": 0
  },
  "stages": [
    {
      "id": "tho",
      "name": "Phần thô",
      "description": "Khung bê tông cốt thép và xây tường gạch",
      "materials_cost": 315000000,
      "auto_labor_cost": 150000000,
      "effective_labor_cost": 150000000,
      "auto_cost": 465000000,
      "effective_cost": 465000000,
      "cost_pct": 41,
      "is_overridden": false,
      "start_week": 4,
      "auto_duration_weeks": 7,
      "effective_duration_weeks": 7,
      "auto_workers": 9,
      "effective_workers": 9,
      "cost_delta": 0,
      "weeks_delta": 0,
      "items": [
        {
          "key": "thep",
          "name": "Thép xây dựng",
          "unit": "tấn",
          "auto_qty": 6.1,
          "wastage_pct": 5,
          "effective_qty": 6.4,
          "auto_unit_price": 15500000,
          "override_unit_price": null,
          "effective_unit_price": 15500000,
          "effective_total": 99200000,
          "is_overridden": false,
          "updated_by_label": null
        }
      ]
    }
  ],
  "material_highlights": [
    {
      "key": "gach_nhe",
      "name": "Gạch nhẹ",
      "unit": "viên",
      "qty_delta": 18000,
      "cost_delta": 32000000,
      "summary": "Đổi sang gạch nhẹ giúp giảm tải nhưng chi phí vật tư tăng ~32 triệu"
    }
  ],
  "notes": [
    "Đã tính sẵn hệ số hao hụt 5–7% cho vật tư chính."
  ]
}
```
- `PUT /api/projects/:id/overrides` *(chỉ chỉnh bản gốc; sửa trong What-if dùng `PATCH /scenarios/:sid`)*:
  ```json
  {
    "updated_by_label": "Nhà thầu",
    "material_overrides": [
      { "key": "thep", "unit_price": 16200000, "wastage_pct": 5 }
    ],
    "stage_overrides": [
      { "stage_id": "tho", "duration_weeks": 6, "workers": 10, "labor_cost": null }
    ],
    "reset_keys": []
  }
  ```
  Quy ước `reset_keys`: `"material:<key>"`, `"material_wastage:<key>"`, `"stage_duration:<stage_id>"`, `"stage_workers:<stage_id>"`, `"stage_labor:<stage_id>"`, hoặc `"all"`. Backend lưu override, tính lại và trả về cùng schema của `GET /estimate`.

### 8.4. Giả định thay đổi (What-if Scenarios)
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/api/projects/:id/scenarios` | Danh sách phương án (luôn có bản gốc `is_baseline: true` đứng đầu) |
| `POST` | `/api/projects/:id/scenarios` | Tạo phương án What-if mới (`name`, `assumptions`), trả bản ghi kèm `kpis`, `stages[]` và `material_highlights` (theo schema `/estimate`). |
| `PATCH` | `/api/projects/:id/scenarios/:sid` | Cập nhật tên hoặc `assumptions` của phương án What-if; trả bản ghi kèm `kpis`, `stages[]` và `material_highlights` (theo schema `/estimate`). |
| `DELETE` | `/api/projects/:id/scenarios/:sid` | Xoá phương án (không cho xoá bản gốc) |

### 8.5. Ghim ghi chú (Comments)
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/api/projects/:id/comments?status=all\|open\|resolved` | Danh sách ghim comment của dự án |
| `POST` | `/api/projects/:id/comments` | Tạo ghim mới (`author_label`, `body`, `stage_id`, `anchor`) |
| `PATCH` | `/api/projects/:id/comments/:cid` | Cập nhật `body`, `status` (`open`/`resolved`) |
| `DELETE` | `/api/projects/:id/comments/:cid` | Xoá ghim comment |

### 8.6. Xuất báo giá
| Method | Endpoint | Mô tả |
| --- | --- | --- |
| `GET` | `/api/projects/:id/export?scenario_id=<optional>&format=csv` | Tải file CSV UTF-8 BOM (mở thẳng bằng Excel tiếng Việt không lỗi font) |

---

## 9. Các quyết định thiết kế đã tự chốt (Designer's Calls)

Các lựa chọn nhỏ dưới đây mình chủ động chốt để Claude và frontend có thể triển khai liền mạch — bạn có thể kiểm tra và yêu cầu đổi bất kỳ mục nào:

1. **Chế độ Mock (`VITE_USE_MOCK=true`) ở frontend:** Giúp dựng và duyệt trọn bộ giao diện React/Vite + nhà mẫu SVG ngay cả trước khi backend hoàn tất.
2. **Đơn vị tiền tệ trong API là VNĐ nguyên:** Tránh lỗi làm tròn khi tính chênh lệch What-if; tầng hiển thị chịu trách nhiệm rút gọn thành `triệu` / `tỷ`.
3. **Xuất PDF bằng giao diện in chuẩn của trình duyệt (`@media print`):** Nhẹ, sắc nét, giữ nguyên màu sắc và tiếng Việt mà không phải kéo thư viện sinh PDF nặng ở backend; xuất Excel dùng **CSV UTF-8 BOM**.
4. **Quy tắc overlap tiến độ đơn giản:** Cho phép `mep` bắt đầu song song vào phần cuối `tho` / đầu `hoanthien` để tổng số tuần thực tế sát nhà ở dân dụng Việt Nam.
5. **Dedupe file bằng SHA-256 & giữ cache khi xoá dự án:** Tạo bảng `translation_cache` tách khỏi `projects`; tải lại file trùng sẽ tạo dự án mới độc lập dùng chung `urn` đã dịch, và xoá dự án vẫn giữ cache + OSS object để bảo vệ hạn mức 20/60 lượt Free mỗi tháng.
6. **Tên người ghi (`author_label`) lưu dạng chọn nhanh/tự nhập** (`Chủ nhà`, `KTS`, `Nhà thầu`) vì MVP chưa có đăng nhập.
7. **Xoá bỏ override rõ ràng:** Mọi giá trị chỉnh tay đều có nút *Khôi phục mặc định* và giữ lại `auto_value`.
8. **Tách rõ `materials_cost` + `labor_cost` = `effective_cost`:** Giúp tab Chi phí và Vật liệu cộng khớp; tăng/giảm số thợ hoặc số tuần giữ nguyên `labor_cost` (mô hình khoán nhân công nhà ở Việt Nam).
9. **Đơn giá vật liệu chỉnh tay dùng chung theo `key` toàn dự án**; What-if kế thừa override bản gốc và sửa What-if không làm thay đổi bản gốc.
10. **Tách `GET /api/projects/:id/elements` khỏi `/estimate` và khoá 1 `default_viewable_guid`:** Giữ response dự toán gọn nhẹ ngay cả với file `.rvt` hàng chục nghìn cấu kiện và đảm bảo đồng bộ `dbId`/pin 3D.
11. **Đếm hạn mức APS ngay khi gửi `POST job` (kể cả job lỗi)** và bổ sung `POST /api/projects/:id/retry` để thử lại mà không bắt upload lại file.

---

## 10. Phần giao lại cho Claude / Người triển khai (Left to Builder)

- Chi tiết schema SQLite và script tạo bảng/migration trong `backend/app/db.py`.
- Chi tiết gọi HTTP/OAuth 2-legged của APS (`aps_client.py`), upload chunked nếu file lớn, cơ chế polling/background task khi dịch file.
- Bộ **đơn giá tham khảo nhà ở dân dụng Việt Nam** cụ thể (VNĐ/m², giá vật tư mặc định, định mức kg thép / bao xi măng / viên gạch trên m² hoặc m³ bê tông) và bảng **năng suất thi công**.
- Heuristic ánh xạ Revit Categories/Family Names → 4 `stage_id` và cơ chế fallback tham số theo diện tích khi file `.rvt` thiếu thuộc tính thể tích/diện tích.
- Bảo mật cơ bản: không trả `APS_CLIENT_SECRET` xuống client, chỉ cấp token scope `viewables:read`, kiểm tra phần mở rộng & dung lượng file upload, tránh path traversal.
- Viết unit test cho `estimator.py` (tính tổng, hao hụt, override/reset, What-if delta, tiến độ overlap) và test cache dedupe.

---

## 11. Rủi ro chính & Cách giảm thiểu

| Rủi ro | Mức độ | Cách giảm thiểu |
| --- | --- | --- |
| File `.rvt` thực tế đặt tên family không chuẩn, thiếu `Volume`/`Area` | Cao | Dùng ánh xạ theo `Category` trước, fallback sang công thức tham số theo diện tích tầng + hiển thị `confidence: "low" \| "medium"` để người dùng biết và kiểm tra lại. |
| Hết hạn mức 20 lượt Complex/tháng khi test `.rvt` | Cao | SHA-256 cache bắt buộc + dùng **nhà mẫu** để dev UI + hiển thị bộ đếm hạn mức ngay trên Trang chủ. |
| Đặt pin 3D trên APS Viewer bị lệch khi xoay camera | Trung bình | Lưu `world3d` (`x, y, z`) + `camera_state`, chiếu lại sang toạ độ màn hình qua `viewer.worldToClient()` mỗi lần camera đổi (`CAMERA_CHANGE_EVENT`). |
| CSV tiếng Việt bị vỡ font trên Excel Windows | Thấp | Ghi UTF-8 kèm BOM (`\ufeff`). |
| Người dùng không phân biệt được số *tự tính* vs *đã chỉnh tay* | Trung bình | Gắn badge riêng biệt rõ ràng trên từng dòng và luôn hiển thị `auto_value` khi rê chuột/mở chi tiết. |
