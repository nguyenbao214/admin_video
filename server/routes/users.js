/**
 * Users / Permissions API (chỉ dành cho ADMIN)
 *  - GET /api/users: danh sách tài khoản (tìm kiếm, lọc role, phân trang)
 *  - PATCH /api/users/:id/role: phân quyền tài khoản (USER <-> ADMIN)
 */
const express = require('express');
const { db } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireAuth, requireAdmin);

const ROLES = ['ADMIN', 'USER'];

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /api/users?search=&role=&page=1&limit=10
router.get('/', async (req, res) => {
  const search = String(req.query.search || '').trim();
  const role = String(req.query.role || '').trim().toUpperCase();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const where = [];
  const params = [];
  if (search) {
    where.push('(LOWER(username) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (ROLES.includes(role)) {
    where.push('role = ?');
    params.push(role);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRow = await db.get(`SELECT COUNT(*) AS total FROM users ${whereSql}`, params);
  const total = Number(countRow.total);
  const items = await db.all(
    `SELECT id, username, email, role, created_at, updated_at
     FROM users ${whereSql}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );

  const s = await db.get(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END), 0) AS admins,
       COALESCE(SUM(CASE WHEN role = 'USER' THEN 1 ELSE 0 END), 0) AS users
     FROM users`
  );

  res.json({
    items,
    summary: {
      total: Number(s.total),
      admins: Number(s.admins),
      users: Number(s.users),
    },
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

// PATCH /api/users/:id/role
router.patch('/:id/role', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'ID tài khoản không hợp lệ' });

  const role = String(req.body?.role || '').trim().toUpperCase();
  if (!ROLES.includes(role)) {
    return res.status(400).json({ error: 'Quyền không hợp lệ (chỉ chấp nhận ADMIN hoặc USER)' });
  }

  if (id === req.user.id && role !== req.user.role) {
    return res.status(400).json({ error: 'Không thể tự thay đổi quyền của tài khoản đang đăng nhập' });
  }

  const user = await db.get('SELECT id, username, email, role FROM users WHERE id = ?', [id]);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });

  await db.run('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [role, id]);
  const updated = await db.get(
    'SELECT id, username, email, role, created_at, updated_at FROM users WHERE id = ?',
    [id]
  );

  res.json({
    message: `Đã cập nhật quyền cho ${updated.username} thành ${updated.role}`,
    user: updated,
  });
});

module.exports = router;
