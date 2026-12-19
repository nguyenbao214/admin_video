# 01. Product Requirements Document (PRD)

## 1. Tổng quan sản phẩm

**Admin Video Management** là ứng dụng web quản trị video giúp quản trị viên theo dõi hiệu suất lượt xem, dung lượng lưu trữ và quản lý danh sách video một cách trực quan trên nền giao diện sáng (Light Mode).

### Ràng buộc kỹ thuật bắt buộc
- **Chỉ sử dụng HTML, CSS, JavaScript** (không dùng React/Vue/Angular/TypeScript hay Python/PHP/Java).
- **Cơ sở dữ liệu**: **SQLite** (lưu trữ cục bộ trong file `.sqlite` / `.db`).
- **Giao diện**: Tông màu sáng, nền trắng (**Light Mode**).

---

## 2. Phân quyền người dùng (Roles & Permissions)

Hệ thống có 2 vai trò chính trong bảng `users`:

| Tính năng | `ADMIN` (`admin1`) | `USER` (`user1`) |
|---|:---:|:---:|
| Đăng nhập / Đăng ký / Quên mật khẩu | ✅ | ✅ |
| Xem trang Dashboard & Biểu đồ | ✅ | ✅ |
| Xem danh sách Video (`List Video`) | ✅ | ✅ |
| Thêm mới Video | ✅ | ❌ (ẩn hoặc khóa nút) |
| Sửa Video (`Edit`) | ✅ | ❌ |
| Xóa Video (`Delete`) | ✅ | ❌ |

> **Lưu ý khi đăng ký mới**: Tài khoản tạo từ trang `Register` mặc định có `role = 'USER'`.

---

## 3. Yêu cầu chi tiết từng trang

### 3.1. Trang Dashboard (`dashboard.html`)
Trang tổng quan hiển thị số liệu thống kê thực từ SQLite:

1. **3 Thẻ thống kê (KPI Cards)**:
   - **Tổng số video**: Tổng số bản ghi video trong bảng `videos`.
   - **Tổng lượt xem**: Tổng cột `views` của toàn bộ video.
   - **Dung lượng storage**: Tổng cột `file_size_mb` của toàn bộ video (hiển thị định dạng dễ đọc như `MB` hoặc `GB`, kèm thanh tiến trình so với hạn mức lưu trữ, ví dụ `50 GB`).

2. **Biểu đồ cột (Bar Chart) — Top 10 video nhiều lượt xem nhất**:
   - Truy vấn 10 video có `views` cao nhất sắp xếp giảm dần (`ORDER BY views DESC LIMIT 10`).
   - Trục X (hoặc trục Y với Horizontal Bar): Tên video (rút gọn nếu quá dài, hover hiển thị đầy đủ tên).
   - Trục còn lại: Số lượt xem (`views`).

3. **Biểu đồ đường (Line Chart) — Lượt xem theo ngày / tháng**:
   - Có nút chuyển đổi chế độ xem: **Theo ngày (7/30 ngày gần nhất)** và **Theo tháng (12 tháng trong năm)**.
   - Truy vấn tổng hợp từ bảng `video_view_logs`.
   - Hover lên từng điểm dữ liệu hiển thị ngày/tháng và tổng lượt xem tương ứng.

---

### 3.2. Trang List Video (`videos.html`)
Trang quản lý toàn bộ danh sách video dưới dạng bảng (Data Table):

1. **Các cột bắt buộc**:
   - `ID`: Mã định danh video (`id`).
   - `Title`: Tiêu đề video (kèm badge danh mục từ `video_categories` nếu có).
   - `Thumbnail`: Hình ảnh thu nhỏ (`thumbnail`) hiển thị gọn gàng dạng `16:9` bo góc (có ảnh fallback nếu link lỗi).
   - `Views`: Số lượt xem định dạng có dấu phân cách hàng nghìn (ví dụ `12,450`).
   - `Action`: 2 nút thao tác:
     - **Edit**: Mở modal chỉnh sửa thông tin video (`title`, `thumbnail`, `category_id`, `views`, `file_size_mb`, `description`).
     - **Delete**: Hiện hộp thoại xác nhận trước khi xóa vĩnh viễn video khỏi SQLite.

2. **Tính năng hỗ trợ nâng cao trải nghiệm (khuyến nghị)**:
   - Nút **+ Thêm video** (`Add Video`) cho tài khoản `ADMIN`.
   - Thanh tìm kiếm theo `title` và bộ lọc theo `video_categories`.
   - Phân trang (Pagination) hoặc hiển thị số lượng bản ghi.

---

### 3.3. Trang Login (`login.html`)
- Form đăng nhập gồm:
  - Ô nhập `Username` hoặc `Email`.
  - Ô nhập `Password` (có nút ẩn/hiện mật khẩu).
  - Checkbox `Remember me` (tùy chọn).
  - Nút **Đăng nhập**.
- Liên kết điều hướng:
  - Chuyển sang trang **Forgot Password**.
  - Chuyển sang trang **Register**.
- Xử lý lỗi rõ ràng: sai tài khoản/mật khẩu hiển thị thông báo lỗi inline.
- Đăng nhập thành công → lưu phiên đăng nhập (token/session) và chuyển hướng sang `dashboard.html`.

---

### 3.4. Trang Register (`register.html`)
- Form đăng ký gồm:
  - `Username` (duy nhất, tối thiểu 3 ký tự).
  - `Email` (đúng định dạng email, duy nhất).
  - `Password` (tối thiểu 6 ký tự).
  - `Confirm Password` (phải khớp với Password).
  - Nút **Đăng ký**.
- Validation cả phía Client (JS) và Server (Node.js).
- Đăng ký thành công → lưu vào bảng `users` với `role = 'USER'` và thông báo thành công / chuyển hướng về `login.html`.

---

### 3.5. Trang Forgot Password (`forgot-password.html`)
- **Bước 1 — Yêu cầu đặt lại mật khẩu**:
  - Người dùng nhập `Email` đã đăng ký.
  - Hệ thống kiểm tra email tồn tại trong bảng `users`, tạo mã xác nhận / reset token lưu vào bảng `password_resets` (hết hạn sau 15 phút).
  - Vì chạy local học tập (không cần SMTP mail server thật), hệ thống trả về mã/link reset ngay trên giao diện mô phỏng (hoặc log console server) để người dùng test luồng hoàn chỉnh.
- **Bước 2 — Đặt mật khẩu mới**:
  - Nhập `Reset Token` + `Mật khẩu mới` + `Xác nhận mật khẩu mới`.
  - Cập nhật mật khẩu trong bảng `users`, đánh dấu token đã sử dụng (`used = 1`) và chuyển về `login.html`.

---

## 4. Tiêu chí nghiệm thu (Acceptance Criteria)

- [ ] Toàn bộ dự án chỉ dùng HTML, CSS, JavaScript và SQLite.
- [ ] Giao diện toàn bộ các trang đều ở chế độ **Light Mode** nền trắng sạch sẽ, không vỡ bố cục trên desktop/tablet.
- [ ] Đăng nhập thành công bằng `admin1` / `123456` và `user1` / `123456`.
- [ ] Chưa đăng nhập mà truy cập `dashboard.html` hoặc `videos.html` sẽ tự động chuyển về `login.html`.
- [ ] Dashboard hiển thị đúng 3 KPI (Tổng video, Tổng lượt xem, Dung lượng storage) và 2 biểu đồ (Top 10 cột + Lượt xem đường theo ngày/tháng).
- [ ] Trang List Video hiển thị đủ `id`, `title`, `thumbnail`, `views`, `action (Edit, Delete)`.
- [ ] Sửa hoặc xóa video xong thì số liệu trên Dashboard và List Video cập nhật đồng bộ ngay lập tức.
- [ ] Đăng ký tài khoản mới và Quên mật khẩu hoạt động trọn vẹn với SQLite.
