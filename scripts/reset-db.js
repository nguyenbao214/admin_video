/**
 * Xóa dữ liệu và tạo lại từ đầu với dữ liệu mẫu (hỗ trợ cả Supabase PostgreSQL & SQLite).
 * Chạy: npm run db:reset   (hãy tắt server trước khi chạy)
 */
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ quiet: true });

const usePostgres =
  Boolean(process.env.DATABASE_URL) &&
  process.env.DB_DRIVER !== 'sqlite' &&
  !process.env.DB_PATH;

(async () => {
  if (usePostgres) {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
    console.log('Đang xóa bảng cũ trên Supabase PostgreSQL...');
    await pool.query('DROP TABLE IF EXISTS password_resets, video_view_logs, videos, video_categories, users CASCADE');
    await pool.end();
  } else {
    const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'database', 'database.sqlite');
    for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`, `${dbPath}-journal`]) {
      if (fs.existsSync(file)) fs.rmSync(file);
    }
    console.log('Đã xóa database SQLite cũ.');
  }

  console.log('Đang khởi tạo lại schema & dữ liệu mẫu...');
  require('./check-db');
})();
