/**
 * Middleware xác thực JWT và kiểm tra quyền ADMIN.
 */
const jwt = require('jsonwebtoken');
const { db } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'vibe-coding-admin-video-secret-change-me';

function signToken(user, remember = false) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: remember ? '7d' : '1d' }
  );
}

/** Bắt buộc đăng nhập: đọc header `Authorization: Bearer <token>`. */
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Bạn chưa đăng nhập' });
  }
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại' });
  }

  // Lấy lại user từ DB để phản ánh đúng role hiện tại / user đã bị xóa
  const user = await db.get('SELECT id, username, email, role FROM users WHERE id = ?', [payload.id]);
  if (!user) return res.status(401).json({ error: 'Tài khoản không còn tồn tại' });
  req.user = user;
  next();
}

/** Chỉ cho phép ADMIN (dùng sau requireAuth). */
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này (chỉ ADMIN)' });
  }
  next();
}

module.exports = { signToken, requireAuth, requireAdmin };
