# 06. Hướng Dẫn Thực Hành Vibe Coding (Step-by-Step Prompts)

Khi học **Vibe Coding**, bí quyết để AI tạo ra code sạch, đúng yêu cầu và ít lỗi nhất là **chia nhỏ công việc theo từng giai đoạn (Phase)** và luôn tham chiếu các file `.md` đã chuẩn bị sẵn.

Dưới đây là **6 Prompt chuẩn** bạn chỉ cần copy-paste lần lượt theo thứ tự.

---

## Phase 1: Khởi tạo dự án & Database SQLite + Seed Data

```text
Hãy đọc kỹ các file docs/02-ARCHITECTURE.md và docs/03-DATABASE-SCHEMA.md.

Thực hiện Phase 1:
1. Khởi tạo package.json (Node.js thuần JavaScript) với các thư viện cần thiết: express, better-sqlite3 (hoặc sqlite3), bcryptjs, jsonwebtoken, cors.
2. Tạo file database/schema.sql với đầy đủ các bảng: users, video_categories, videos, video_view_logs, password_resets.
3. Tạo file server/db.js tự động khởi tạo file database/database.sqlite, chạy schema.sql và tự động seed dữ liệu mẫu nếu bảng users đang trống:
   - Tài khoản 1: username "admin1", email "admin1@gmail.com", password "123456" (đã hash bằng bcryptjs), role "ADMIN".
   - Tài khoản 2: username "user1", email "user1@gmail.com", password "123456" (đã hash bằng bcryptjs), role "USER".
   - 5 video_categories mẫu, 12 videos mẫu có views & file_size_mb đa dạng, và dữ liệu video_view_logs trong 30 ngày gần nhất & 12 tháng gần nhất.
4. Viết một script kiểm tra nhanh để xác nhận database tạo thành công và in ra số dòng của từng bảng.
```

---

## Phase 2: Xây dựng Backend REST API (JavaScript + Express + SQLite)

```text
Hãy đọc kỹ docs/05-API-SPEC.md và docs/02-ARCHITECTURE.md.

Thực hiện Phase 2:
1. Tạo server/middleware/authMiddleware.js xác thực JWT token và middleware requireAdmin kiểm tra role === 'ADMIN'.
2. Tạo đầy đủ các route trong server/routes/:
   - auth.js: POST /login, POST /register, POST /forgot-password, POST /reset-password, GET /me
   - dashboard.js: GET /summary, GET /top-videos, GET /views-trend?period=day|month
   - videos.js: GET /, GET /:id, POST /, PUT /:id, DELETE /:id
   - categories.js: GET /
3. Tạo server.js cấu hình Express, phục vụ file tĩnh từ thư mục public/, gắn các API route và chạy trên port 3000.
4. Kiểm thử các endpoint chính (đăng nhập bằng admin1/123456, lấy dashboard summary, lấy danh sách videos).
```

---

## Phase 3: Thiết kế CSS Light Mode & 3 Trang Auth (Login, Register, Forgot Password)

```text
Hãy đọc kỹ docs/04-UI-UX-DESIGN.md và docs/01-PRD.md.

Thực hiện Phase 3 (chỉ dùng HTML, CSS, Vanilla JavaScript, giao diện Light Mode nền trắng sạch đẹp):
1. Tạo public/css/variables.css, public/css/style.css, public/css/auth.css đúng chuẩn bảng màu Light Mode nền trắng.
2. Tạo public/js/api.js quản lý gọi fetch API kèm JWT token, lưu/xóa session và tự động redirect về login.html khi chưa đăng nhập.
3. Tạo 3 trang:
   - public/login.html (có gợi ý tài khoản demo admin1/123456 và user1/123456)
   - public/register.html (validation mật khẩu & confirm password, đăng ký thành công lưu vào SQLite)
   - public/forgot-password.html (luồng 2 bước: nhập email lấy resetToken -> nhập token & mật khẩu mới để cập nhật SQLite)
4. Tạo public/js/auth.js kết nối đầy đủ 3 trang trên với /api/auth/*.
```

---

## Phase 4: Xây dựng Trang Dashboard & 2 Biểu Đồ

```text
Hãy đọc kỹ docs/01-PRD.md (mục 3.1 Dashboard) và docs/04-UI-UX-DESIGN.md (mục 3.2).

Thực hiện Phase 4:
1. Tạo public/dashboard.html với layout Sidebar + Topbar tông màu sáng nền trắng (Light Mode), hiển thị thông tin user đang đăng nhập và nút Logout.
2. Hiển thị 3 thẻ KPI lấy dữ liệu thật từ GET /api/dashboard/summary:
   - Tổng số video
   - Tổng lượt xem
   - Dung lượng storage (định dạng GB/MB kèm thanh tiến trình)
3. Nhúng Chart.js qua CDN và tạo public/js/dashboard.js vẽ 2 biểu đồ trên nền trắng:
   - Biểu đồ cột: Top 10 video nhiều lượt xem nhất (từ GET /api/dashboard/top-videos).
   - Biểu đồ đường (Line Chart): Lượt xem theo ngày / tháng (từ GET /api/dashboard/views-trend) có nút chuyển đổi giữa "Theo ngày" và "Theo tháng".
```

---

## Phase 5: Xây dựng Trang List Video (Bảng + Edit / Delete / Add)

```text
Hãy đọc kỹ docs/01-PRD.md (mục 3.2 List Video) và docs/04-UI-UX-DESIGN.md (mục 3.3).

Thực hiện Phase 5:
1. Tạo public/videos.html dùng chung Sidebar & Topbar Light Mode với dashboard.html.
2. Tạo bảng danh sách video hiển thị đầy đủ các cột: id, title, thumbnail (ảnh 16:9 có fallback default-thumb.svg), views, action (Edit, Delete).
3. Thêm ô tìm kiếm theo tiêu đề, lọc theo danh mục (video_categories), phân trang và nút "+ Thêm video".
4. Xây dựng Modal Thêm/Sửa video và Modal Xác nhận Xóa kết nối đầy đủ API POST/PUT/DELETE /api/videos trong public/js/videos.js.
5. Áp dụng phân quyền UI: nếu đăng nhập bằng user1 (role USER) thì ẩn các nút Thêm/Edit/Delete; nếu đăng nhập bằng admin1 (role ADMIN) thì thao tác đầy đủ.
```

---

## Phase 6: Kiểm thử toàn diện & Hoàn thiện

```text
Hãy chạy server và kiểm thử toàn bộ luồng hoạt động end-to-end:
1. Đăng nhập bằng admin1 / 123456 -> kiểm tra Dashboard (3 KPI + 2 biểu đồ) và List Video (thêm, sửa, xóa 1 video rồi kiểm tra KPI Dashboard có tự cập nhật không).
2. Đăng xuất và đăng nhập bằng user1 / 123456 -> kiểm tra quyền USER chỉ được xem, không sửa/xóa được video (cả UI lẫn API).
3. Kiểm tra trang Register tạo tài khoản mới và đăng nhập lại bằng tài khoản đó.
4. Kiểm tra trang Forgot Password đặt lại mật khẩu và đăng nhập bằng mật khẩu mới.
5. Rà soát lại giao diện Light Mode trên cả màn hình desktop và mobile để đảm bảo không vỡ bố cục, không có lỗi console.
```

---

## Mẹo nhỏ khi Vibe Coding bị lỗi
- Nếu gặp lỗi trên terminal hoặc browser console, **copy nguyên văn thông báo lỗi** gửi lại cho AI kèm câu: *"Đọc lại `docs/03-DATABASE-SCHEMA.md` (hoặc `docs/05-API-SPEC.md`) và sửa lỗi sau mà không làm hỏng các tính năng đã chạy."*
- Không sửa quá nhiều file cùng lúc; test từng tính năng nhỏ ngay sau khi AI vừa code xong.
