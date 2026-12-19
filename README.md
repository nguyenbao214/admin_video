# VideoAdmin — Website Admin Quản Lý Video

Website quản trị video viết bằng **HTML, CSS, JavaScript** và **SQLite**, giao diện **Light Mode** (nền trắng).
Tài liệu đặc tả chi tiết nằm trong thư mục [`docs/`](./docs/README.md).

## Tính năng

- **Dashboard**: tổng số video, tổng lượt xem, dung lượng storage (kèm thanh % hạn mức), biểu đồ cột Top 10 video, biểu đồ đường lượt xem theo 7 ngày / 30 ngày / 12 tháng.
- **List Video**: bảng gồm `id`, `title`, `thumbnail`, `views`, `action (Edit, Delete)`; tìm kiếm, lọc danh mục, sắp xếp, phân trang, modal Thêm/Sửa/Xóa.
- **Phân quyền** (`/permissions.html`): chỉ hiển thị cho tài khoản `ADMIN` (ẩn hoàn toàn với `USER` và chặn truy cập); cho phép nâng/hạ quyền từng tài khoản giữa `USER` và `ADMIN`.
- **Login / Register / Forgot Password**: JWT + mật khẩu hash bằng bcrypt; quên mật khẩu bằng mã `RST-xxxxxx` (hiệu lực 15 phút).
- **Quyền truy cập**: `ADMIN` được thêm/sửa/xóa video và phân quyền tài khoản; `USER` chỉ xem (chặn cả trên giao diện lẫn API).

## Yêu cầu

- **Node.js ≥ 22.13** (dự án dùng module SQLite tích hợp sẵn `node:sqlite`, không cần cài hay build thêm driver SQLite).

## Chạy dự án

```bash
npm install
npm start
```

Mở trình duyệt: **http://localhost:3000**

> Trên Windows PowerShell, nếu gặp lỗi *"running scripts is disabled"* thì dùng `npm.cmd install` và `npm.cmd start`.

Lần chạy đầu tiên, server tự tạo file `database/database.sqlite` và nạp dữ liệu mẫu.

| Username | Email | Password | Role |
|---|---|---|---|
| `admin1` | `admin1@gmail.com` | `123456` | `ADMIN` |
| `user1` .. `user10` | `user1@gmail.com` .. `user10@gmail.com` | `123456` | `USER` |

## Các lệnh

| Lệnh | Mô tả |
|---|---|
| `npm start` | Chạy server tại cổng 3000 |
| `npm run dev` | Chạy server, tự khởi động lại khi sửa code |
| `npm test` | Smoke test toàn bộ API (dùng database tạm, không ảnh hưởng dữ liệu thật) |
| `npm run db:check` | In số dòng của từng bảng và danh sách tài khoản |
| `npm run db:reset` | Xóa database và tạo lại dữ liệu mẫu (tắt server trước) |

Biến môi trường tùy chọn: `PORT` (mặc định 3000), `JWT_SECRET`, `DB_PATH`, `STORAGE_QUOTA_GB` (mặc định 50).

## Cấu trúc thư mục

```text
admin_video/
├── docs/                    # Bộ tài liệu đặc tả (.md)
├── database/
│   ├── schema.sql           # 5 bảng: users, video_categories, videos, video_view_logs, password_resets
│   ├── seed.sql             # Danh mục + 12 video mẫu
│   └── database.sqlite      # Sinh tự động khi chạy lần đầu
├── server/
│   ├── db.js                # Kết nối SQLite, chạy schema, seed tài khoản + lượt xem 365 ngày
│   ├── middleware/authMiddleware.js
│   └── routes/              # auth.js, dashboard.js, videos.js, categories.js, users.js
├── public/                  # Frontend HTML/CSS/JS thuần
│   ├── login.html, register.html, forgot-password.html
│   ├── dashboard.html, videos.html, permissions.html
│   ├── css/                 # variables.css, style.css, auth.css
│   ├── js/                  # api.js, layout.js, auth.js, dashboard.js, videos.js, permissions.js
│   └── images/              # favicon, default-thumb.svg, thumbs/
├── scripts/                 # check-db, reset-db, smoke-test, generate-thumbs
└── server.js                # Entry point Express
```

## Kết nối Database (Supabase PostgreSQL / SQLite)

Dự án hỗ trợ cả **Supabase PostgreSQL** (mặc định khi có file `.env` chứa `DATABASE_URL`) và **SQLite** cục bộ (`DB_DRIVER=sqlite` hoặc chạy `npm test`).

- Cấu hình mẫu: xem [`.env.example`](./.env.example).
- Schema PostgreSQL: [`database/schema.postgres.sql`](./database/schema.postgres.sql) (tự động tạo bảng & nạp dữ liệu mẫu lần đầu).
- Client Supabase JS: [`server/supabase.js`](./server/supabase.js).

## Ghi chú kỹ thuật

- Dùng `node:sqlite` thay cho `better-sqlite3` (tài liệu cho phép dùng thư viện nào cũng được): API gần như giống hệt, nhưng không cần build native module trên Windows.
- Chart.js được phục vụ từ `node_modules` qua đường dẫn `/vendor/chart.js/`, nên Dashboard vẫn chạy khi không có mạng.
- Ngày trong `video_view_logs` lưu theo UTC (khớp với `date('now')` của SQLite).
- Quên mật khẩu: vì là môi trường học tập nên không gửi email thật; mã được hiển thị ngay trên giao diện và in ra console của server.
