# 05. REST API Specification

Base URL mặc định khi chạy local: `http://localhost:3000/api`

- Định dạng request & response: `application/json`
- Xác thực cho các route được bảo vệ: Header `Authorization: Bearer <jwt_token>`

---

## 1. Authentication API (`/api/auth`)

### 1.1. Đăng nhập — `POST /api/auth/login`
- **Public** (không cần token).
- **Request Body**:
```json
{
  "identifier": "admin1",
  "password": "123456"
}
```
*(Trường `identifier` chấp nhận cả `username` hoặc `email`.)*

- **Response `200 OK`**:
```json
{
  "message": "Đăng nhập thành công",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "username": "admin1",
    "email": "admin1@gmail.com",
    "role": "ADMIN"
  }
}
```
- **Error `401 Unauthorized`**:
```json
{ "error": "Tài khoản hoặc mật khẩu không chính xác" }
```

---

### 1.2. Đăng ký — `POST /api/auth/register`
- **Public**.
- **Request Body**:
```json
{
  "username": "newuser",
  "email": "newuser@gmail.com",
  "password": "123456"
}
```
- **Response `201 Created`**:
```json
{
  "message": "Đăng ký tài khoản thành công",
  "user": {
    "id": 3,
    "username": "newuser",
    "email": "newuser@gmail.com",
    "role": "USER"
  }
}
```
- **Error `409 Conflict`**: Username hoặc email đã tồn tại.

---

### 1.3. Quên mật khẩu (Tạo Reset Token) — `POST /api/auth/forgot-password`
- **Public**.
- **Request Body**:
```json
{
  "email": "user1@gmail.com"
}
```
- **Response `200 OK`** (mô phỏng local trả về token để người dùng test ngay):
```json
{
  "message": "Đã tạo mã đặt lại mật khẩu (hiệu lực 15 phút)",
  "resetToken": "RST-849201"
}
```
- **Error `404 Not Found`**: Không tìm thấy email trong hệ thống.

---

### 1.4. Đặt lại mật khẩu mới — `POST /api/auth/reset-password`
- **Public**.
- **Request Body**:
```json
{
  "token": "RST-849201",
  "newPassword": "newpassword123"
}
```
- **Response `200 OK`**:
```json
{
  "message": "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại."
}
```
- **Error `400 Bad Request`**: Token không hợp lệ, đã sử dụng hoặc hết hạn.

---

### 1.5. Lấy thông tin user hiện tại — `GET /api/auth/me`
- **Requires Auth** (`ADMIN` hoặc `USER`).
- **Response `200 OK`**:
```json
{
  "user": {
    "id": 1,
    "username": "admin1",
    "email": "admin1@gmail.com",
    "role": "ADMIN"
  }
}
```

---

## 2. Dashboard API (`/api/dashboard`)

Tất cả endpoint Dashboard yêu cầu đã đăng nhập (`ADMIN` hoặc `USER`).

### 2.1. Tổng quan KPI — `GET /api/dashboard/summary`
- **Response `200 OK`**:
```json
{
  "totalVideos": 12,
  "totalViews": 290700,
  "totalStorageMB": 4317.8,
  "storageQuotaGB": 50
}
```

### 2.2. Top 10 video nhiều lượt xem nhất — `GET /api/dashboard/top-videos`
- **Response `200 OK`**:
```json
{
  "items": [
    { "id": 1, "title": "Học Vibe Coding từ con số 0 trong 30 phút", "views": 48500 },
    { "id": 2, "title": "HTML & CSS Light Mode Admin Dashboard Full Tutorial", "views": 39200 }
  ]
}
```

### 2.3. Lượt xem theo ngày / tháng — `GET /api/dashboard/views-trend?period=day|month`
- Query param `period`:
  - `day` (mặc định): tổng lượt xem từng ngày trong 30 ngày gần nhất.
  - `month`: tổng lượt xem từng tháng trong 12 tháng gần nhất.
- **Response `200 OK`**:
```json
{
  "period": "day",
  "labels": ["2026-11-20", "2026-11-21", "2026-11-22"],
  "values": [3240, 4120, 3890]
}
```

---

## 3. Videos API (`/api/videos`)

### 3.1. Danh sách video — `GET /api/videos`
- **Requires Auth** (`ADMIN` hoặc `USER`).
- **Query Params (tùy chọn)**:
  - `search`: tìm kiếm theo `title`
  - `category_id`: lọc theo danh mục
  - `page` (mặc định `1`) & `limit` (mặc định `10`)
- **Response `200 OK`**:
```json
{
  "items": [
    {
      "id": 1,
      "title": "Học Vibe Coding từ con số 0 trong 30 phút",
      "description": "Hướng dẫn thực chiến Vibe Coding",
      "thumbnail": "https://picsum.photos/seed/video1/320/180",
      "video_url": "https://example.com/videos/1.mp4",
      "file_size_mb": 420.5,
      "duration_seconds": 1800,
      "views": 48500,
      "category_id": 2,
      "category_name": "Vibe Coding & AI",
      "status": "PUBLISHED",
      "created_at": "2026-11-01 08:00:00"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 12,
    "totalPages": 2
  }
}
```

### 3.2. Chi tiết 1 video — `GET /api/videos/:id`
- **Requires Auth** (`ADMIN` hoặc `USER`).

### 3.3. Thêm mới video — `POST /api/videos`
- **Requires Role**: `ADMIN` (`403 Forbidden` nếu là `USER`).
- **Request Body**:
```json
{
  "title": "Video hướng dẫn mới",
  "description": "Mô tả chi tiết",
  "thumbnail": "https://picsum.photos/seed/new/320/180",
  "video_url": "",
  "file_size_mb": 150.5,
  "views": 0,
  "category_id": 1
}
```
- **Response `201 Created`**: Trả về object video vừa tạo.

### 3.4. Cập nhật video (Edit) — `PUT /api/videos/:id`
- **Requires Role**: `ADMIN`.
- **Request Body**: Các trường cần cập nhật (`title`, `description`, `thumbnail`, `file_size_mb`, `views`, `category_id`, `status`).
- **Response `200 OK`**: Trả về object video sau khi cập nhật.

### 3.5. Xóa video (Delete) — `DELETE /api/videos/:id`
- **Requires Role**: `ADMIN`.
- **Response `200 OK`**:
```json
{ "message": "Đã xóa video thành công", "deletedId": 1 }
```

---

## 4. Categories API (`/api/categories`)

### 4.1. Lấy danh sách danh mục — `GET /api/categories`
- **Requires Auth** (`ADMIN` hoặc `USER`).
- **Response `200 OK`**:
```json
{
  "items": [
    { "id": 1, "name": "Lập trình Web", "slug": "lap-trinh-web" },
    { "id": 2, "name": "Vibe Coding & AI", "slug": "vibe-coding-ai" }
  ]
}
```

---

## 5. Quy ước mã lỗi HTTP chuẩn

| HTTP Status | Ý nghĩa |
|---|---|
| `200` / `201` | Thành công / Tạo mới thành công |
| `400` | Dữ liệu đầu vào không hợp lệ (thiếu trường bắt buộc, sai định dạng) |
| `401` | Chưa đăng nhập hoặc token hết hạn |
| `403` | Không đủ quyền (ví dụ tài khoản `USER` gọi API sửa/xóa video) |
| `404` | Không tìm thấy tài nguyên (video/email không tồn tại) |
| `409` | Xung đột dữ liệu (trùng username hoặc email) |
| `500` | Lỗi máy chủ nội bộ |
