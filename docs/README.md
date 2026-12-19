# Admin Video Management — Bộ Tài Liệu Vibe Coding

Chào mừng bạn đến với bộ tài liệu đặc tả dự án **Website Admin Quản Lý Video** dành cho người học **Vibe Coding**.

Bộ tài liệu này được thiết kế chuẩn mực để bạn có thể đọc hiểu tổng thể dự án và cung cấp trực tiếp làm **ngữ cảnh (context)** cho AI Coding Assistant xây dựng sản phẩm hoàn chỉnh, nhất quán, hạn chế tối đa lỗi sai lệch yêu cầu.

---

## 1. Tóm tắt thông số dự án

| Hạng mục | Chi tiết |
|---|---|
| **Tên dự án** | Video Admin Dashboard (Website quản lý video) |
| **Ngôn ngữ lập trình** | Chỉ sử dụng **HTML, CSS, JavaScript** (Frontend: Vanilla HTML/CSS/JS; Backend: Node.js + JavaScript thuần/Express) |
| **Cơ sở dữ liệu** | **SQLite** (file local `database.sqlite`) |
| **Giao diện (Theme)** | **Light Mode** — tông màu sáng, nền trắng chủ đạo, hiện đại, tối giản |
| **Các trang chính** | Dashboard, List Video, Login, Register, Forgot Password |
| **Tài khoản mẫu** | `admin1` (ADMIN) và `user1` (USER) — mật khẩu mặc định `123456` |

---

## 2. Danh sách file tài liệu trong gói

| File | Mục đích |
|---|---|
| [README.md](./README.md) | Tổng quan dự án và hướng dẫn sử dụng bộ tài liệu để Vibe Coding |
| [01-PRD.md](./01-PRD.md) | Yêu cầu sản phẩm (PRD): mục tiêu, phân quyền, mô tả chi tiết từng trang & tiêu chí nghiệm thu |
| [02-ARCHITECTURE.md](./02-ARCHITECTURE.md) | Kiến trúc hệ thống, cấu trúc thư mục mã nguồn và luồng hoạt động Frontend ↔ Backend ↔ SQLite |
| [03-DATABASE-SCHEMA.md](./03-DATABASE-SCHEMA.md) | Thiết kế CSDL SQLite: sơ đồ ERD, câu lệnh `CREATE TABLE` và dữ liệu mẫu (`seed.sql`) |
| [04-UI-UX-DESIGN.md](./04-UI-UX-DESIGN.md) | Thiết kế giao diện Light Mode: bảng màu, typography, bố cục từng màn hình |
| [05-API-SPEC.md](./05-API-SPEC.md) | Đặc tả các API endpoints, request/response JSON mẫu và cơ chế xác thực |
| [06-VIBE-CODING-PROMPTS.md](./06-VIBE-CODING-PROMPTS.md) | Bộ prompt từng bước (Phase 1 → Phase 6) để copy-paste và build hoàn chỉnh cùng AI |

---

## 3. Cách sử dụng bộ tài liệu khi học Vibe Coding

1. **Giải nén** file ZIP vào thư mục `docs/` trong dự án của bạn.
2. **Đọc lướt** `01-PRD.md` và `03-DATABASE-SCHEMA.md` để nắm rõ tính năng và cấu trúc bảng dữ liệu.
3. **Mở `06-VIBE-CODING-PROMPTS.md`** và chạy lần lượt từng Phase với AI (không yêu cầu AI làm tất cả trong 1 prompt duy nhất để tránh code bị rối hoặc thiếu tính năng).
4. **Kiểm tra sau mỗi Phase** theo danh sách checklist nghiệm thu trước khi chuyển sang Phase tiếp theo.

---

## 4. Tài khoản đăng nhập mặc định (Seed Accounts)

| Username | Email | Password | Role | Quyền hạn |
|---|---|---|---|---|
| `admin1` | `admin1@gmail.com` | `123456` | `ADMIN` | Toàn quyền xem Dashboard, thêm/sửa/xóa video, quản lý danh mục & người dùng |
| `user1` | `user1@gmail.com` | `123456` | `USER` | Xem Dashboard & danh sách video (chỉ đọc hoặc giới hạn quyền theo cấu hình) |
