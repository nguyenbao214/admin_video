/**
 * Kiểm tra nhanh database (Supabase PostgreSQL hoặc SQLite):
 * in số dòng của từng bảng và danh sách tài khoản.
 * Chạy: npm run db:check
 */
const { db } = require('../server/db');

const tables = ['users', 'video_categories', 'videos', 'video_view_logs', 'password_resets'];

(async () => {
  await db.ready;
  console.log(`Driver:   ${db.driver}`);
  console.log(`Location: ${db.location}\n`);

  for (const table of tables) {
    const row = await db.get(`SELECT COUNT(*) AS count FROM ${table}`);
    console.log(`  ${table.padEnd(18)} ${String(row.count).padStart(6)} dòng`);
  }

  console.log('\nTài khoản:');
  for (const u of await db.all('SELECT id, username, email, role FROM users ORDER BY id')) {
    console.log(`  #${u.id} ${u.username.padEnd(10)} ${u.email.padEnd(22)} ${u.role}`);
  }

  await db.close();
})();
