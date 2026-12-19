# 02. System Architecture (Kiến Trúc Hệ Thống)

## 1. Tech Stack (100% HTML / CSS / JavaScript + SQLite)

Vì trình duyệt web không thể đọc/ghi trực tiếp file SQLite trên ổ cứng vì lý do bảo mật, dự án sử dụng kiến trúc **Client – Server nhẹ bằng JavaScript**:

| Thành phần | Công nghệ sử dụng | Lý do lựa chọn |
|---|---|---|
| **Frontend UI** | HTML5, CSS3 (thuần, CSS Variables) | Đúng yêu cầu chỉ dùng HTML/CSS/JS, không cần build step |
| **Frontend Logic** | Vanilla JavaScript (`ES6+`, `fetch API`) | Dễ học, trực quan cho người mới học Vibe Coding |
| **Biểu đồ (Charts)** | `Chart.js` (nhúng qua CDN JS) hoặc Canvas thuần | Vẽ biểu đồ cột & biểu đồ đường đẹp, responsive, hỗ trợ tooltip tốt |
| **Backend Server** | Node.js + Express.js (JavaScript) | Cùng ngôn ngữ JS, cài đặt nhanh, xử lý REST API gọn gàng |
| **Database** | SQLite 3 (`better-sqlite3` hoặc `sqlite3`) | Không cần cài server DB phức tạp, lưu trọn trong 1 file `database.sqlite` |
| **Auth & Security** | `bcryptjs` (hash mật khẩu) + `jsonwebtoken` (JWT) | Bảo mật mật khẩu trong DB, dễ kiểm tra phân quyền `ADMIN` / `USER` |

---

## 2. Sơ đồ kiến trúc tổng quan

```mermaid
flowchart LR
    subgraph Browser["Frontend (HTML + CSS + Vanilla JS)"]
        Login["login.html / register.html / forgot-password.html"]
        Dash["dashboard.html (KPIs + Bar/Line Charts)"]
        List["videos.html (Table + Edit/Delete Modal)"]
    end

    subgraph Server["Backend (Node.js + Express - JavaScript)"]
        AuthAPI["/api/auth/*"]
        DashAPI["/api/dashboard/*"]
        VideoAPI["/api/videos/*"]
        CatAPI["/api/categories/*"]
        MW["Auth & Role Middleware (JWT)"]
    end

    subgraph DB["SQLite (database.sqlite)"]
        Users[(users)]
        Videos[(videos)]
        Cats[(video_categories)]
        Logs[(video_view_logs)]
        Resets[(password_resets)]
    end

    Browser -- "HTTP JSON (fetch)" --> MW
    MW --> AuthAPI & DashAPI & VideoAPI & CatAPI
    AuthAPI --> Users & Resets
    DashAPI --> Videos & Logs
    VideoAPI --> Videos & Cats & Logs
    CatAPI --> Cats
```

---

## 3. Cấu trúc thư mục dự án đề xuất

```text
admin_video/
├── docs/                       # Bộ tài liệu .MD hướng dẫn Vibe Coding
│   ├── README.md
│   ├── 01-PRD.md
│   ├── 02-ARCHITECTURE.md
│   ├── 03-DATABASE-SCHEMA.md
│   ├── 04-UI-UX-DESIGN.md
│   ├── 05-API-SPEC.md
│   └── 06-VIBE-CODING-PROMPTS.md
├── database/
│   ├── schema.sql              # Câu lệnh tạo bảng SQLite
│   ├── seed.sql                # Dữ liệu mẫu (admin1, user1, videos, categories, view logs)
│   └── database.sqlite         # File SQLite được sinh ra khi khởi tạo
├── server/
│   ├── db.js                   # Kết nối SQLite & tự động init schema + seed
│   ├── middleware/
│   │   └── authMiddleware.js   # Xác thực JWT & kiểm tra role ADMIN
│   └── routes/
│       ├── auth.js             # Login, Register, Forgot/Reset Password
│       ├── dashboard.js        # KPIs, Top 10 Videos, Views theo ngày/tháng
│       ├── videos.js           # CRUD Videos
│       └── categories.js       # Lấy danh sách danh mục video
├── public/                     # Static Frontend (HTML, CSS, JS)
│   ├── login.html
│   ├── register.html
│   ├── forgot-password.html
│   ├── dashboard.html
│   ├── videos.html
│   ├── css/
│   │   ├── variables.css       # Bảng màu Light Mode, font, shadow, radius
│   │   ├── style.css           # Layout chung (Sidebar, Topbar, Table, Modal, Card)
│   │   └── auth.css            # Style riêng cho 3 trang Auth
│   ├── js/
│   │   ├── api.js              # Hàm helper gọi fetch API kèm JWT token
│   │   ├── auth.js             # Xử lý Login, Register, Forgot Password, Logout
│   │   ├── dashboard.js        # Load KPI + render Bar Chart & Line Chart
│   │   └── videos.js           # Load List Video, tìm kiếm, Add/Edit/Delete Modal
│   └── images/
│       └── default-thumb.svg   # Ảnh fallback khi thumbnail lỗi
├── server.js                   # Entry point khởi chạy Express & phục vụ thư mục public/
└── package.json                # Quản lý dependencies (express, better-sqlite3, bcryptjs, jsonwebtoken)
```

---

## 4. Luồng hoạt động chính

### 4.1. Luồng khởi động lần đầu
1. Chạy `npm start` (hoặc `node server.js`).
2. `server/db.js` kiểm tra file `database/database.sqlite`.
3. Nếu chưa có bảng → tự động chạy `schema.sql`.
4. Nếu bảng `users` đang rỗng → tự động chạy hàm seed tạo sẵn tài khoản `admin1` (ADMIN), `user1` (USER), danh mục video, 12 video mẫu và lịch sử lượt xem theo ngày/tháng.
5. Server lắng nghe tại `http://localhost:3000` và phục vụ trực tiếp các file HTML/CSS/JS trong thư mục `public/`.

### 4.2. Luồng xác thực (Authentication Guard)
1. Người dùng đăng nhập tại `/login.html` → Backend trả về `{ token, user }`.
2. Frontend lưu `token` và thông tin `user` vào `localStorage`.
3. Khi truy cập `/dashboard.html` hoặc `/videos.html`:
   - `api.js` kiểm tra `localStorage.getItem('token')`. Nếu không có → chuyển hướng ngay về `/login.html`.
   - Mọi request API đều gắn header `Authorization: Bearer <token>`.
   - Nếu API trả mã `401 Unauthorized` → xóa token và chuyển hướng về `/login.html`.
4. Nếu `user.role !== 'ADMIN'`:
   - Frontend ẩn các nút `Add Video`, `Edit`, `Delete`.
   - Backend vẫn kiểm tra lại `req.user.role === 'ADMIN'` ở middleware để bảo vệ tuyệt đối.
