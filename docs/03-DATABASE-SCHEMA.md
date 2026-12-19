# 03. Database Schema (Thiết Kế CSDL SQLite)

## 1. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    users ||--o{ videos : "uploads (uploaded_by)"
    users ||--o{ password_resets : "requests"
    video_categories ||--o{ videos : "categorizes"
    videos ||--o{ video_view_logs : "tracks daily views"

    users {
        INTEGER id PK
        TEXT username UK
        TEXT email UK
        TEXT password_hash
        TEXT role "ADMIN | USER"
        DATETIME created_at
        DATETIME updated_at
    }

    video_categories {
        INTEGER id PK
        TEXT name UK
        TEXT slug UK
        TEXT description
        DATETIME created_at
    }

    videos {
        INTEGER id PK
        TEXT title
        TEXT description
        TEXT thumbnail
        TEXT video_url
        REAL file_size_mb
        INTEGER duration_seconds
        INTEGER views
        INTEGER category_id FK
        INTEGER uploaded_by FK
        TEXT status "PUBLISHED | DRAFT | PRIVATE"
        DATETIME created_at
        DATETIME updated_at
    }

    video_view_logs {
        INTEGER id PK
        INTEGER video_id FK
        TEXT view_date "YYYY-MM-DD"
        INTEGER views_count
    }

    password_resets {
        INTEGER id PK
        INTEGER user_id FK
        TEXT token UK
        DATETIME expires_at
        INTEGER used "0 | 1"
        DATETIME created_at
    }
```

---

## 2. Giải thích các bảng

1. **`users`**: Lưu thông tin tài khoản đăng nhập và phân quyền (`ADMIN` hoặc `USER`).
2. **`video_categories`**: Danh mục phân loại video (ví dụ: Lập trình, Thiết kế, AI & Data, Kỹ năng mềm, Giải trí).
3. **`videos`**: Bảng trung tâm chứa thông tin video (`id`, `title`, `thumbnail`, `views`, `file_size_mb`, `category_id`, `uploaded_by`...).
4. **`video_view_logs`**: Lưu lượt xem chi tiết theo từng ngày (`YYYY-MM-DD`) của từng video — giúp truy vấn biểu đồ đường (**lượt xem theo ngày / theo tháng**) trên Dashboard chính xác và thực tế.
5. **`password_resets`**: Lưu mã khôi phục mật khẩu tạm thời cho trang **Forgot Password**.

---

## 3. Câu lệnh SQL tạo bảng (`database/schema.sql`)

```sql
PRAGMA foreign_keys = ON;

-- 1. Bảng quản lý người dùng
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('ADMIN', 'USER')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng danh mục video
CREATE TABLE IF NOT EXISTS video_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bảng quản lý video
CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    thumbnail TEXT NOT NULL,
    video_url TEXT DEFAULT '',
    file_size_mb REAL NOT NULL DEFAULT 0,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    category_id INTEGER,
    uploaded_by INTEGER,
    status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('PUBLISHED', 'DRAFT', 'PRIVATE')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES video_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 4. Bảng thống kê lượt xem theo ngày (phục vụ Line Chart ngày/tháng)
CREATE TABLE IF NOT EXISTS video_view_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id INTEGER NOT NULL,
    view_date TEXT NOT NULL, -- Định dạng YYYY-MM-DD
    views_count INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
    UNIQUE(video_id, view_date)
);

-- 5. Bảng hỗ trợ quên mật khẩu (Forgot Password)
CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    used INTEGER NOT NULL DEFAULT 0 CHECK (used IN (0, 1)),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Index tối ưu tốc độ truy vấn Dashboard & List Video
CREATE INDEX IF NOT EXISTS idx_videos_views ON videos(views DESC);
CREATE INDEX IF NOT EXISTS idx_videos_category ON videos(category_id);
CREATE INDEX IF NOT EXISTS idx_view_logs_date ON video_view_logs(view_date);
```

---

## 4. Dữ liệu mẫu khởi tạo (Seed Data Specification)

### 4.1. Tài khoản mặc định (Bắt buộc)

Khi chạy script seed bằng Node.js, dùng `bcryptjs.hashSync('123456', 10)` để mã hóa mật khẩu trước khi `INSERT`:

| username | email | password (plain) | role |
|---|---|---|---|
| `admin1` | `admin1@gmail.com` | `123456` | `ADMIN` |
| `user1` | `user1@gmail.com` | `123456` | `USER` |

### 4.2. Danh mục mẫu (`video_categories`)

```sql
INSERT OR IGNORE INTO video_categories (id, name, slug, description) VALUES
(1, 'Lập trình Web', 'lap-trinh-web', 'Video hướng dẫn HTML, CSS, JavaScript'),
(2, 'Vibe Coding & AI', 'vibe-coding-ai', 'Ứng dụng AI xây dựng phần mềm'),
(3, 'Cơ sở dữ liệu', 'co-so-du-lieu', 'SQLite, SQL và tối ưu truy vấn'),
(4, 'Thiết kế UI/UX', 'thiet-ke-ui-ux', 'Thiết kế giao diện Light Mode hiện đại'),
(5, 'DevOps & Deploy', 'devops-deploy', 'Triển khai ứng dụng web thực tế');
```

### 4.3. Video mẫu (`videos` — 12 video để đủ Top 10 + phân trang)

Gợi ý dữ liệu mẫu đa dạng lượt xem (`views`) và dung lượng (`file_size_mb`) để Dashboard hiển thị sinh động ngay lần chạy đầu tiên:

| ID | Title | Category ID | Views | File Size (MB) |
|---|---|---:|---:|---:|
| 1 | Học Vibe Coding từ con số 0 trong 30 phút | 2 | 48500 | 420.5 |
| 2 | HTML & CSS Light Mode Admin Dashboard Full Tutorial | 1 | 39200 | 615.0 |
| 3 | JavaScript Fetch API & Async/Await Dễ Hiểu | 1 | 34100 | 380.2 |
| 4 | Thiết kế Database SQLite chuẩn cho Web App | 3 | 29800 | 295.8 |
| 5 | Vẽ biểu đồ đẹp với Chart.js trên nền trắng | 4 | 26400 | 240.0 |
| 6 | Xây dựng hệ thống Login/Register bảo mật bằng JWT | 1 | 24900 | 510.4 |
| 7 | Tối ưu câu lệnh SQL cho Dashboard thống kê | 3 | 19750 | 310.0 |
| 8 | 10 mẹo viết Prompt Vibe Coding ra code sạch | 2 | 18300 | 190.5 |
| 9 | Responsive CSS Grid & Flexbox cho trang quản trị | 4 | 15600 | 275.3 |
| 10 | CRUD Video mượt mà không cần reload trang | 1 | 14200 | 330.0 |
| 11 | Deploy ứng dụng Node.js + SQLite miễn phí | 5 | 11400 | 215.6 |
| 12 | Backup và quản lý dung lượng Storage video | 5 | 8900 | 485.0 |

> **Thumbnail mẫu**: Có thể dùng ảnh placeholder ổn định (ví dụ SVG data URI tạo theo từng chủ đề hoặc `https://picsum.photos/seed/video1/320/180` kèm fallback `public/images/default-thumb.svg`).

### 4.4. Dữ liệu `video_view_logs`
Script seed nên sinh dữ liệu lượt xem cho:
- **30 ngày gần nhất** (mỗi ngày nhiều video có lượt xem ngẫu nhiên từ 100 đến 2.500) → phục vụ chế độ xem **Theo ngày**.
- **6–12 tháng gần nhất** (mỗi tháng có bản ghi rải đều) → phục vụ chế độ xem **Theo tháng**.

---

## 5. Các câu lệnh SQL trọng tâm cho Dashboard

```sql
-- Tổng số video, Tổng lượt xem, Tổng dung lượng Storage (MB)
SELECT
    COUNT(*) AS total_videos,
    COALESCE(SUM(views), 0) AS total_views,
    ROUND(COALESCE(SUM(file_size_mb), 0), 2) AS total_storage_mb
FROM videos;

-- Top 10 video nhiều lượt xem nhất (Bar Chart)
SELECT id, title, views
FROM videos
ORDER BY views DESC
LIMIT 10;

-- Lượt xem theo ngày (30 ngày gần nhất - Line Chart)
SELECT view_date AS label, SUM(views_count) AS total_views
FROM video_view_logs
WHERE view_date >= date('now', '-30 days')
GROUP BY view_date
ORDER BY view_date ASC;

-- Lượt xem theo tháng (12 tháng gần nhất - Line Chart)
SELECT strftime('%Y-%m', view_date) AS label, SUM(views_count) AS total_views
FROM video_view_logs
WHERE view_date >= date('now', '-12 months')
GROUP BY strftime('%Y-%m', view_date)
ORDER BY label ASC;
```
