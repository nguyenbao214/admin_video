/**
 * Smoke test end-to-end cho REST API (dùng database tạm, không ảnh hưởng dữ liệu thật).
 * Chạy: npm test
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');

const tmpDb = path.join(os.tmpdir(), `admin-video-test-${Date.now()}.sqlite`);
process.env.DB_PATH = tmpDb;

const app = require('../server');

let passed = 0;
async function step(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✔ ${name}`);
  } catch (err) {
    console.error(`  ✘ ${name}\n    ${err.message}`);
    process.exitCode = 1;
  }
}

(async () => {
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, url, { body, token } = {}) => {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data };
  };

  let adminToken, userToken, newVideoId;

  console.log('\nAuth');
  await step('admin1 đăng nhập bằng username', async () => {
    const r = await call('POST', '/api/auth/login', { body: { identifier: 'admin1', password: '123456' } });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.role, 'ADMIN');
    adminToken = r.data.token;
  });
  await step('user1 đăng nhập bằng email', async () => {
    const r = await call('POST', '/api/auth/login', { body: { identifier: 'user1@gmail.com', password: '123456' } });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.role, 'USER');
    userToken = r.data.token;
  });
  await step('sai mật khẩu -> 401', async () => {
    const r = await call('POST', '/api/auth/login', { body: { identifier: 'admin1', password: 'sai' } });
    assert.equal(r.status, 401);
  });
  await step('GET /me cần token', async () => {
    assert.equal((await call('GET', '/api/auth/me')).status, 401);
    const r = await call('GET', '/api/auth/me', { token: adminToken });
    assert.equal(r.data.user.username, 'admin1');
  });
  await step('đăng ký tài khoản mới (role USER) + chặn trùng', async () => {
    const r = await call('POST', '/api/auth/register', { body: { username: 'newbie', email: 'newbie@gmail.com', password: 'abcdef' } });
    assert.equal(r.status, 201);
    assert.equal(r.data.user.role, 'USER');
    const dup = await call('POST', '/api/auth/register', { body: { username: 'newbie', email: 'x@gmail.com', password: 'abcdef' } });
    assert.equal(dup.status, 409);
  });
  await step('quên mật khẩu -> đặt lại -> đăng nhập mật khẩu mới', async () => {
    const f = await call('POST', '/api/auth/forgot-password', { body: { email: 'newbie@gmail.com' } });
    assert.equal(f.status, 200);
    assert.match(f.data.resetToken, /^RST-\d{6}$/);
    const r = await call('POST', '/api/auth/reset-password', { body: { token: f.data.resetToken, newPassword: 'newpass1' } });
    assert.equal(r.status, 200);
    const reuse = await call('POST', '/api/auth/reset-password', { body: { token: f.data.resetToken, newPassword: 'again1' } });
    assert.equal(reuse.status, 400);
    const l = await call('POST', '/api/auth/login', { body: { identifier: 'newbie', password: 'newpass1' } });
    assert.equal(l.status, 200);
    const missing = await call('POST', '/api/auth/forgot-password', { body: { email: 'none@gmail.com' } });
    assert.equal(missing.status, 404);
  });

  console.log('\nDashboard');
  await step('summary: 12 video, tổng view, storage', async () => {
    const r = await call('GET', '/api/dashboard/summary', { token: userToken });
    assert.equal(r.data.totalVideos, 12);
    assert.equal(r.data.totalViews, 291050);
    assert.ok(r.data.totalStorageMB > 4000);
  });
  await step('top-videos: 10 video sắp xếp giảm dần', async () => {
    const { data } = await call('GET', '/api/dashboard/top-videos', { token: userToken });
    assert.equal(data.items.length, 10);
    assert.ok(data.items.every((v, i, a) => i === 0 || a[i - 1].views >= v.views));
  });
  await step('views-trend day=30 điểm, week=7, month=12', async () => {
    for (const [period, len] of [['day', 30], ['week', 7], ['month', 12]]) {
      const { data } = await call('GET', `/api/dashboard/views-trend?period=${period}`, { token: userToken });
      assert.equal(data.labels.length, len);
      assert.equal(data.values.length, len);
      assert.ok(data.values.some((v) => v > 0), `${period} có dữ liệu`);
    }
  });

  console.log('\nVideos');
  await step('danh sách + phân trang + tìm kiếm + lọc', async () => {
    const r = await call('GET', '/api/videos?page=2&limit=10', { token: userToken });
    assert.equal(r.data.items.length, 2);
    assert.equal(r.data.pagination.totalPages, 2);
    const s = await call('GET', `/api/videos?search=${encodeURIComponent('SQLite')}`, { token: userToken });
    assert.ok(s.data.items.length >= 1);
    const c = await call('GET', '/api/videos?category_id=5', { token: userToken });
    assert.equal(c.data.items.length, 2);
  });
  await step('USER không được thêm/sửa/xóa -> 403', async () => {
    assert.equal((await call('POST', '/api/videos', { token: userToken, body: { title: 'x' } })).status, 403);
    assert.equal((await call('PUT', '/api/videos/1', { token: userToken, body: { title: 'x' } })).status, 403);
    assert.equal((await call('DELETE', '/api/videos/1', { token: userToken })).status, 403);
  });
  await step('ADMIN thêm video (validate tiêu đề)', async () => {
    const bad = await call('POST', '/api/videos', { token: adminToken, body: { title: '' } });
    assert.equal(bad.status, 400);
    const r = await call('POST', '/api/videos', {
      token: adminToken,
      body: { title: 'Video test', views: 100, file_size_mb: 50.5, category_id: 1 },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.category_name, 'Lập trình Web');
    assert.equal(r.data.thumbnail, '/images/default-thumb.svg');
    newVideoId = r.data.id;
  });
  await step('ADMIN sửa video', async () => {
    const r = await call('PUT', `/api/videos/${newVideoId}`, { token: adminToken, body: { title: 'Video test (edited)', views: 999999 } });
    assert.equal(r.status, 200);
    assert.equal(r.data.title, 'Video test (edited)');
    assert.equal(r.data.file_size_mb, 50.5); // giữ nguyên trường không gửi
    const top = await call('GET', '/api/dashboard/top-videos', { token: adminToken });
    assert.equal(top.data.items[0].id, newVideoId, 'Dashboard cập nhật theo dữ liệu mới');
  });
  await step('ADMIN xóa video -> 404 khi xóa lại', async () => {
    assert.equal((await call('DELETE', `/api/videos/${newVideoId}`, { token: adminToken })).status, 200);
    assert.equal((await call('DELETE', `/api/videos/${newVideoId}`, { token: adminToken })).status, 404);
    const s = await call('GET', '/api/dashboard/summary', { token: adminToken });
    assert.equal(s.data.totalVideos, 12);
  });
  await step('xóa video cascade view logs', async () => {
    assert.equal((await call('DELETE', '/api/videos/12', { token: adminToken })).status, 200);
    const { db } = require('../server/db');
    const row = await db.get('SELECT COUNT(*) AS n FROM video_view_logs WHERE video_id = 12');
    assert.equal(Number(row.n), 0);
  });
  await step('categories', async () => {
    const r = await call('GET', '/api/categories', { token: userToken });
    assert.equal(r.data.items.length, 5);
  });

  console.log('\nPermissions (/api/users)');
  await step('seed đủ user1..user10 đăng nhập được với 123456', async () => {
    const u10 = await call('POST', '/api/auth/login', { body: { identifier: 'user10', password: '123456' } });
    assert.equal(u10.status, 200);
    assert.equal(u10.data.user.role, 'USER');
  });
  await step('USER không truy cập được /api/users -> 403', async () => {
    assert.equal((await call('GET', '/api/users', { token: userToken })).status, 403);
    assert.equal((await call('PATCH', '/api/users/3/role', { token: userToken, body: { role: 'ADMIN' } })).status, 403);
  });
  await step('ADMIN xem danh sách users + tìm kiếm + lọc role', async () => {
    const r = await call('GET', '/api/users?page=1&limit=10', { token: adminToken });
    assert.equal(r.status, 200);
    assert.ok(r.data.summary.total >= 11);
    assert.equal(r.data.items.length, 10);
    assert.equal(r.data.items[0].password_hash, undefined);
    const s = await call('GET', '/api/users?search=user10', { token: adminToken });
    assert.equal(s.data.items.length, 1);
    assert.equal(s.data.items[0].username, 'user10');
  });
  await step('ADMIN phân quyền user2 <-> ADMIN và chặn tự hạ quyền', async () => {
    const selfDemote = await call('PATCH', '/api/users/1/role', { token: adminToken, body: { role: 'USER' } });
    assert.equal(selfDemote.status, 400);
    const up = await call('PATCH', '/api/users/3/role', { token: adminToken, body: { role: 'ADMIN' } });
    assert.equal(up.status, 200);
    assert.equal(up.data.user.role, 'ADMIN');
    const login2 = await call('POST', '/api/auth/login', { body: { identifier: 'user2', password: '123456' } });
    assert.equal(login2.data.user.role, 'ADMIN');
    const down = await call('PATCH', '/api/users/3/role', { token: adminToken, body: { role: 'USER' } });
    assert.equal(down.status, 200);
    assert.equal(down.data.user.role, 'USER');
  });

  console.log('\nStatic');
  await step('các trang HTML + Chart.js được phục vụ', async () => {
    for (const p of ['/login.html', '/register.html', '/forgot-password.html', '/dashboard.html', '/videos.html',
      '/permissions.html', '/vendor/chart.js/chart.umd.min.js', '/images/thumbs/video-1.svg', '/css/style.css', '/js/api.js']) {
      const res = await fetch(base + p);
      assert.equal(res.status, 200, p);
    }
  });

  server.close();
  const { db } = require('../server/db');
  await db.close();
  fs.rmSync(tmpDb, { force: true });
  console.log(`\n${passed} bước kiểm thử đã chạy. ${process.exitCode ? 'CÓ LỖI!' : 'Tất cả đều PASS.'}\n`);
})();
