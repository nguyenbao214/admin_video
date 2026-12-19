/**
 * Middleware xác thực JWT và kiểm tra quyền ADMIN.
 */
const { signJwt, verifyJwt } = require('../jwt');

function signToken(user, remember = false, env = {}) {
  return signJwt(
    { id: user.id, username: user.username, role: user.role },
    env.JWT_SECRET,
    remember ? 7 * 86400 : 86400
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
    payload = await verifyJwt(token, req.env?.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại' });
  }

  // Lấy lại user từ DB để phản ánh đúng role hiện tại / user đã bị xóa
  const user = await req.db.get('SELECT id, username, email, role FROM users WHERE id = ?', [payload.id]);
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
