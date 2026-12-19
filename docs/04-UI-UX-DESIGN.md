# 04. UI/UX Design Specification (Light Mode)

## 1. Phong cách thiết kế (Design Direction)

- **Chế độ màu bắt buộc**: **Light Mode** — nền trắng tinh khiết, độ tương phản cao, thoáng mắt, mang phong cách SaaS Admin hiện đại (giống Stripe / Linear Light / Vercel Light).
- **Nguyên tắc**:
  - Sử dụng nền trắng (`#FFFFFF`) cho các Card, Sidebar, Header, Modal và nền xám cực nhẹ (`#F8FAFC`) cho khu vực canvas chính để tạo chiều sâu tinh tế mà không nặng nề.
  - Viền mảnh `1px solid #E2E8F0` kết hợp bóng đổ rất nhẹ (`box-shadow`) thay vì khối màu tối.
  - Không dùng gradient chói hay dark background.

---

## 2. Design Tokens (`public/css/variables.css`)

```css
:root {
  /* Backgrounds */
  --bg-page: #F8FAFC;          /* Nền tổng thể vùng nội dung */
  --bg-surface: #FFFFFF;       /* Nền trắng cho Card, Sidebar, Table, Modal */
  --bg-subtle: #F1F5F9;        /* Nền hover nhẹ / header bảng / input phụ */

  /* Text Colors */
  --text-primary: #0F172A;     /* Chữ tiêu đề & nội dung chính */
  --text-secondary: #475569;   /* Chữ mô tả, nhãn cột */
  --text-muted: #94A3B8;       /* Placeholder, thông tin phụ */

  /* Brand & Accent */
  --primary: #2563EB;          /* Xanh dương chủ đạo (nút chính, active tab, chart line) */
  --primary-hover: #1D4ED8;
  --primary-soft: #EFF6FF;     /* Nền highlight item đang chọn */

  /* Semantic Colors */
  --success: #16A34A;
  --success-soft: #DCFCE7;
  --warning: #D97706;
  --warning-soft: #FEF3C7;
  --danger: #DC2626;           /* Nút Delete & thông báo lỗi */
  --danger-hover: #B91C1C;
  --danger-soft: #FEE2E2;

  /* Borders & Shadows */
  --border-color: #E2E8F0;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);

  /* Typography */
  --font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

  /* Layout */
  --sidebar-width: 240px;
  --topbar-height: 64px;
}
```

---

## 3. Bố cục chi tiết từng màn hình

### 3.1. Layout chung cho trang Quản trị (`dashboard.html`, `videos.html`)

```text
+------------------+---------------------------------------------------------+
|   SIDEBAR        |  TOPBAR (64px, nền trắng, viền dưới #E2E8F0)           |
|   (240px, trắng) |  [Tiêu đề trang]            [User: admin1 (ADMIN)] [Out]|
|                  +---------------------------------------------------------+
|  [Logo]          |                                                         |
|  VideoAdmin      |  MAIN CONTENT (nền #F8FAFC, padding 24px)               |
|                  |                                                         |
|  > Dashboard     |  ... Nội dung từng trang ...                            |
|    List Video    |                                                         |
|                  |                                                         |
|  --------------  |                                                         |
|  Role: ADMIN     |                                                         |
|  [Đăng xuất]     |                                                         |
+------------------+---------------------------------------------------------+
```

- **Sidebar**: Nền trắng `#FFFFFF`, viền phải `1px solid #E2E8F0`. Mục đang chọn có nền `--primary-soft` (`#EFF6FF`), chữ đậm `--primary` (`#2563EB`).
- **Topbar**: Hiển thị tên trang hiện tại bên trái; bên phải hiển thị avatar chữ cái đầu (ví dụ `A`), tên `username`, badge `ADMIN` / `USER` và nút đăng xuất.
- **Responsive**: Dưới `992px`, Sidebar có thể thu gọn thành menu toggle (hamburger button).

---

### 3.2. Trang Dashboard (`dashboard.html`)

1. **Hàng 1 — 3 Thẻ KPI (`grid-template-columns: repeat(3, 1fr)`, gap `20px`)**:
   - **Card 1: Tổng số video** — Icon máy quay (nền `#EFF6FF`, icon `#2563EB`), số lớn đậm (ví dụ `12`), nhãn phụ `"Tổng video trong hệ thống"`.
   - **Card 2: Tổng lượt xem** — Icon mắt/biểu đồ (nền `#DCFCE7`, icon `#16A34A`), số định dạng phân tách (ví dụ `290,700`), nhãn phụ `"Lượt xem tích lũy"`.
   - **Card 3: Dung lượng storage** — Icon ổ cứng/cloud (nền `#FEF3C7`, icon `#D97706`), hiển thị `4.22 GB / 50 GB` kèm thanh progress bar nhỏ phía dưới.

2. **Hàng 2 — 2 Biểu đồ (`grid-template-columns: 1fr 1fr`, hoặc xếp dọc ở màn nhỏ)**:
   - **Card Trái — Biểu đồ cột (Bar Chart): Top 10 video nhiều lượt xem nhất**:
     - Tiêu đề: `"Top 10 video nhiều lượt xem nhất"`.
     - Màu cột: `#2563EB` bo góc trên `6px`, hover `#1D4ED8`.
     - Gợi ý dùng **Horizontal Bar Chart** (`indexAxis: 'y'`) để tên video tiếng Việt hiển thị rõ ràng, dễ đọc mà không bị nghiêng chữ.
   - **Card Phải — Biểu đồ đường (Line Chart): Lượt xem theo ngày / tháng**:
     - Tiêu đề: `"Xu hướng lượt xem"` kèm nhóm 2 nút segmented toggle bên góc phải: `[ Theo ngày ]` | `[ Theo tháng ]`.
     - Đường vẽ màu `#2563EB`, vùng phủ nhẹ dưới đường màu `rgba(37, 99, 235, 0.1)`, điểm dữ liệu tròn trắng viền xanh, lưới ngang mảnh `#F1F5F9`.

---

### 3.3. Trang List Video (`videos.html`)

1. **Header Bar của bảng**:
   - Bên trái: Ô tìm kiếm theo tiêu đề (`Tìm kiếm video...`) + Dropdown lọc theo danh mục (`Tất cả danh mục`, `Lập trình Web`, ...).
   - Bên phải: Nút chính `+ Thêm video` màu `--primary` (chỉ hiển thị với `ADMIN`).

2. **Bảng dữ liệu (Data Table)** trên nền trắng bo góc `12px`, viền `#E2E8F0`:
   - Các cột theo đúng yêu cầu:
     - `ID` (căn giữa, `#1`, `#2`...)
     - `Thumbnail` (ảnh `96px x 54px`, tỉ lệ `16:9`, `object-fit: cover`, bo góc `6px`)
     - `Title` (chữ đậm `#0F172A`, dòng nhỏ bên dưới hiện badge tên Category & dung lượng MB)
     - `Views` (căn phải, dạng số `48,500`)
     - `Action` (căn phải, chứa 2 nút rõ ràng):
       - Nút **Edit**: viền/nền xanh nhạt (`#EFF6FF`, chữ `#2563EB`).
       - Nút **Delete**: viền/nền đỏ nhạt (`#FEE2E2`, chữ `#DC2626`).

3. **Modal Thêm / Sửa Video**:
   - Nền trắng bo góc `14px`, lớp phủ ngoài `rgba(15, 23, 42, 0.35)`.
   - Form gồm: Title, Thumbnail URL (có ảnh preview live), Category (dropdown), Views, File Size (MB), Description.
   - Nút `Hủy` và `Lưu thay đổi`.

4. **Modal Xác nhận Xóa**:
   - Thông báo rõ tên video sắp xóa + nút `Hủy` và nút `Xóa video` màu đỏ `--danger`.

---

### 3.4. Ba trang Xác thực (`login.html`, `register.html`, `forgot-password.html`)

- **Bố cục**: Căn giữa toàn màn hình trên nền sáng `#F8FAFC` (có thể thêm họa tiết chấm grid cực nhẹ).
- **Thẻ Form (Auth Card)**: Nền trắng `#FFFFFF`, rộng tối đa `420px`, padding `32px`, bo góc `14px`, viền `1px solid #E2E8F0`, shadow nhẹ.
- **Thành phần chung**:
  - Logo + tên app `VideoAdmin` ở đỉnh card.
  - Tiêu đề trang (`Đăng nhập`, `Tạo tài khoản`, `Quên mật khẩu`) và dòng mô tả ngắn.
  - Các ô input nền trắng, viền `#CBD5E1`, focus viền `#2563EB` kèm ring nhẹ `0 0 0 3px rgba(37,99,235,0.12)`.
  - Vùng hiển thị thông báo lỗi (nền `#FEE2E2`, chữ `#B91C1C`) hoặc thành công (nền `#DCFCE7`, chữ `#15803D`).
  - Nút submit full-width màu `#2563EB`, chữ trắng, bo góc `8px`.
  - Link chuyển đổi qua lại giữa `Login`, `Register`, `Forgot Password` ở cuối card.
- **Gợi ý tiện ích cho trang Login (học tập)**:
  - Có một box nhỏ ghi chú tài khoản demo (`admin1 / 123456` và `user1 / 123456`) giúp kiểm thử nhanh trong quá trình học Vibe Coding.
