/**
 * Entry point: Express server phục vụ REST API + file tĩnh trong public/
 * Chạy: npm start  ->  http://localhost:3000
 */
const path = require('node:path');
const express = require('express');

const { db } = require('./server/db'); // khởi tạo database + seed lần đầu

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// ----- API -----
app.get('/api/health', async (req, res) => {
  await db.get('SELECT 1 AS ok');
  res.json({ status: 'ok', driver: db.driver });
});
app.use('/api/auth', require('./server/routes/auth'));
app.use('/api/dashboard', require('./server/routes/dashboard'));
app.use('/api/videos', require('./server/routes/videos'));
app.use('/api/categories', require('./server/routes/categories'));
app.use('/api/users', require('./server/routes/users'));

app.use('/api', (req, res) => {
  res.status(404).json({ error: `Không tìm thấy API: ${req.method} ${req.originalUrl}` });
});

// ----- Frontend -----
// Chart.js phục vụ từ node_modules để chạy được cả khi offline
app.use('/vendor/chart.js', express.static(path.join(__dirname, 'node_modules', 'chart.js', 'dist')));
app.get('/', (req, res) => res.redirect('/dashboard.html'));
app.use(express.static(path.join(__dirname, 'public')));

// ----- Error handler -----
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Dữ liệu JSON không hợp lệ' });
  }
  console.error(err);
  res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
});

if (require.main === module) {
  db.ready
    .then(() => {
      const server = app.listen(PORT, (err) => {
        // Express 5 gọi callback kèm lỗi nếu không mở được cổng
        if (err) return;
        console.log(`\n  Admin Video đang chạy tại: http://localhost:${PORT}`);
        console.log(`  Database: ${db.driver} (${db.location})`);
        console.log('  Tài khoản: admin1 / 123456 (ADMIN)  |  user1..user10 / 123456 (USER)\n');
      });
      server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.error(`Cổng ${PORT} đang được sử dụng. Hãy chạy với cổng khác, ví dụ: PORT=3001 npm start`);
        } else {
          console.error('Lỗi khởi động server:', err);
        }
        process.exit(1);
      });
    })
    .catch((err) => {
      console.error('Không thể kết nối database:', err);
      process.exit(1);
    });
}

module.exports = app;
