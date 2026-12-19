-- =========================================================
-- Dữ liệu mẫu tĩnh (danh mục + video)
-- Tài khoản (admin1, user1) và video_view_logs được tạo bằng
-- JavaScript trong server/db.js vì cần hash mật khẩu bằng bcrypt
-- và sinh dữ liệu lượt xem theo ngày tương đối với ngày hiện tại.
-- =========================================================

INSERT OR IGNORE INTO video_categories (id, name, slug, description) VALUES
(1, 'Lập trình Web', 'lap-trinh-web', 'Video hướng dẫn HTML, CSS, JavaScript'),
(2, 'Vibe Coding & AI', 'vibe-coding-ai', 'Ứng dụng AI xây dựng phần mềm'),
(3, 'Cơ sở dữ liệu', 'co-so-du-lieu', 'SQLite, SQL và tối ưu truy vấn'),
(4, 'Thiết kế UI/UX', 'thiet-ke-ui-ux', 'Thiết kế giao diện Light Mode hiện đại'),
(5, 'DevOps & Deploy', 'devops-deploy', 'Triển khai ứng dụng web thực tế');

INSERT OR IGNORE INTO videos (id, title, description, thumbnail, video_url, file_size_mb, duration_seconds, views, category_id, uploaded_by, status) VALUES
(1,  'Học Vibe Coding từ con số 0 trong 30 phút', 'Hướng dẫn thực chiến Vibe Coding cho người mới bắt đầu', '/images/thumbs/video-1.svg', '', 420.5, 1800, 48500, 2, 1, 'PUBLISHED'),
(2,  'HTML & CSS Light Mode Admin Dashboard Full Tutorial', 'Dựng giao diện trang quản trị nền trắng từ A đến Z', '/images/thumbs/video-2.svg', '', 615.0, 2640, 39200, 1, 1, 'PUBLISHED'),
(3,  'JavaScript Fetch API & Async/Await Dễ Hiểu', 'Gọi API bằng fetch, xử lý lỗi và async/await', '/images/thumbs/video-3.svg', '', 380.2, 1520, 34100, 1, 1, 'PUBLISHED'),
(4,  'Thiết kế Database SQLite chuẩn cho Web App', 'Thiết kế bảng, khóa ngoại và index trong SQLite', '/images/thumbs/video-4.svg', '', 295.8, 1260, 29800, 3, 1, 'PUBLISHED'),
(5,  'Vẽ biểu đồ đẹp với Chart.js trên nền trắng', 'Biểu đồ cột, biểu đồ đường với Chart.js', '/images/thumbs/video-5.svg', '', 240.0, 980, 26400, 4, 1, 'PUBLISHED'),
(6,  'Xây dựng hệ thống Login/Register bảo mật bằng JWT', 'Đăng nhập, đăng ký, phân quyền với JWT & bcrypt', '/images/thumbs/video-6.svg', '', 510.4, 2280, 24900, 1, 1, 'PUBLISHED'),
(7,  'Tối ưu câu lệnh SQL cho Dashboard thống kê', 'GROUP BY, SUM, strftime và index cho báo cáo', '/images/thumbs/video-7.svg', '', 310.0, 1340, 19750, 3, 1, 'PUBLISHED'),
(8,  '10 mẹo viết Prompt Vibe Coding ra code sạch', 'Cách chia nhỏ yêu cầu để AI viết code chính xác', '/images/thumbs/video-8.svg', '', 190.5, 760, 18300, 2, 1, 'PUBLISHED'),
(9,  'Responsive CSS Grid & Flexbox cho trang quản trị', 'Bố cục linh hoạt cho desktop, tablet, mobile', '/images/thumbs/video-9.svg', '', 275.3, 1150, 15600, 4, 1, 'PUBLISHED'),
(10, 'CRUD Video mượt mà không cần reload trang', 'Thêm, sửa, xóa dữ liệu bằng Vanilla JavaScript', '/images/thumbs/video-10.svg', '', 330.0, 1420, 14200, 1, 1, 'PUBLISHED'),
(11, 'Deploy ứng dụng Node.js + SQLite miễn phí', 'Đưa ứng dụng lên Internet nhanh chóng', '/images/thumbs/video-11.svg', '', 215.6, 900, 11400, 5, 1, 'PUBLISHED'),
(12, 'Backup và quản lý dung lượng Storage video', 'Sao lưu dữ liệu và tối ưu dung lượng lưu trữ', '/images/thumbs/video-12.svg', '', 485.0, 2050, 8900, 5, 1, 'DRAFT');
