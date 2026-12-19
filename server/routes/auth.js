/**
 * Auth API: login, register, forgot-password, reset-password, me
 */
const bcrypt = require('bcryptjs');
const { createRouter } = require('../router');
const { signToken, requireAuth } = require('../middleware/authMiddleware');

const router = createRouter();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_.]{3,30}$/;
const RESET_TOKEN_TTL_MINUTES = 15;

const publicUser = (u) => ({ id: u.id, username: u.username, email: u.email, role: u.role });
const str = (v) => (typeof v === 'string' ? v.trim() : '');

function randomSixDigits() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return 100000 + (buf[0] % 900000);
}

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const identifier = str(req.body?.identifier);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const remember = Boolean(req.body?.remember);

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập tài khoản và mật khẩu' });
  }

  const user = await req.db.get(
    'SELECT * FROM users WHERE username = ? OR lower(email) = lower(?)',
    [identifier, identifier]
  );

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không chính xác' });
  }

  res.json({
    message: 'Đăng nhập thành công',
    token: await signToken(user, remember, req.env),
    user: publicUser(user),
  });
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const username = str(req.body?.username);
  const email = str(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ error: 'Username phải từ 3-30 ký tự, chỉ gồm chữ, số, dấu _ hoặc .' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Email không đúng định dạng' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' });
  }

  const exists = await req.db.get(
    'SELECT username, email FROM users WHERE username = ? OR lower(email) = ?',
    [username, email]
  );
  if (exists) {
    const field = exists.username === username ? 'Username' : 'Email';
    return res.status(409).json({ error: `${field} đã được sử dụng` });
  }

  const result = await req.db.run(
    "INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, 'USER')",
    [username, email, bcrypt.hashSync(password, 10)]
  );

  const user = await req.db.get('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json({ message: 'Đăng ký tài khoản thành công', user: publicUser(user) });
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Email không đúng định dạng' });
  }

  const user = await req.db.get('SELECT id, email FROM users WHERE lower(email) = ?', [email]);
  if (!user) {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản với email này' });
  }

  await req.db.run('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [user.id]);

  let token;
  do {
    token = `RST-${randomSixDigits()}`;
  } while (await req.db.get('SELECT 1 FROM password_resets WHERE token = ?', [token]));

  const expiresExpr = req.db.isPostgres
    ? `NOW() + INTERVAL '${RESET_TOKEN_TTL_MINUTES} minutes'`
    : `datetime('now', '+${RESET_TOKEN_TTL_MINUTES} minutes')`;

  await req.db.run(
    `INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ${expiresExpr})`,
    [user.id, token]
  );

  console.log(`[forgot-password] ${user.email} -> ${token}`);

  res.json({
    message: `Đã tạo mã đặt lại mật khẩu (hiệu lực ${RESET_TOKEN_TTL_MINUTES} phút)`,
    resetToken: token,
  });
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  const token = str(req.body?.token).toUpperCase();
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!token) return res.status(400).json({ error: 'Vui lòng nhập mã đặt lại mật khẩu' });
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
  }

  const nowExpr = req.db.isPostgres ? 'NOW()' : "datetime('now')";
  const reset = await req.db.get(
    `SELECT * FROM password_resets WHERE token = ? AND used = 0 AND expires_at > ${nowExpr}`,
    [token]
  );
  if (!reset) {
    return res.status(400).json({ error: 'Mã không hợp lệ, đã được sử dụng hoặc đã hết hạn' });
  }

  await req.db.transaction(async (tx) => {
    await tx.run(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [bcrypt.hashSync(newPassword, 10), reset.user_id]
    );
    await tx.run('UPDATE password_resets SET used = 1 WHERE id = ?', [reset.id]);
  });

  res.json({ message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
