/**
 * Lớp truy cập CSDL thống nhất (Async) cho cả Supabase PostgreSQL và SQLite:
 *  - Nếu có DATABASE_URL (và không ép DB_DRIVER=sqlite / DB_PATH): kết nối Supabase PostgreSQL qua `pg`.
 *  - Ngược lại: dùng `node:sqlite` cục bộ (tiện chạy offline hoặc chạy smoke-test với database tạm).
 *
 * API chung:
 *  - await db.ready
 *  - await db.get(sql, params)
 *  - await db.all(sql, params)
 *  - await db.run(sql, params)          -> { changes, lastInsertRowid }
 *  - await db.transaction(async (tx) => ...)
 *  - await db.close()
 */
require('dotenv').config({ quiet: true });

const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');

const DB_DIR = path.join(__dirname, '..', 'database');
const SQLITE_SCHEMA_PATH = path.join(DB_DIR, 'schema.sql');
const PG_SCHEMA_PATH = path.join(DB_DIR, 'schema.postgres.sql');
const SEED_PATH = path.join(DB_DIR, 'seed.sql');

const usePostgres =
  Boolean(process.env.DATABASE_URL) &&
  process.env.DB_DRIVER !== 'sqlite' &&
  !process.env.DB_PATH;

/** Chuyển placeholder `?` (SQLite) sang `$1, $2, ...` (PostgreSQL). */
function toPgParams(sql) {
  let i = 0;
  let inQuote = false;
  let out = '';
  for (let p = 0; p < sql.length; p++) {
    const ch = sql[p];
    if (ch === "'") {
      if (inQuote && sql[p + 1] === "'") {
        out += "''";
        p++;
        continue;
      }
      inQuote = !inQuote;
      out += ch;
    } else if (ch === '?' && !inQuote) {
      out += `$${++i}`;
    } else {
      out += ch;
    }
  }
  return out;
}

/** PRNG có seed cố định để dữ liệu mẫu ổn định giữa các lần reset. */
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ngày dạng YYYY-MM-DD theo UTC (khớp với CURRENT_DATE / date('now')). */
function utcDateString(daysAgo) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function buildSeedUsers() {
  const hash = bcrypt.hashSync('123456', 10);
  const users = [[1, 'admin1', 'admin1@gmail.com', hash, 'ADMIN']];
  for (let i = 1; i <= 10; i++) {
    users.push([i + 1, `user${i}`, `user${i}@gmail.com`, hash, 'USER']);
  }
  return users;
}

function buildSeedViewLogs(videos) {
  const rand = mulberry32(2026);
  const DAYS = 365;
  const rows = [];
  for (const video of videos) {
    const avg = Number(video.views) / DAYS;
    for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo--) {
      const growth = 0.45 + 1.1 * (1 - daysAgo / DAYS);
      const weekly = 1 + 0.18 * Math.sin((daysAgo / 7) * Math.PI * 2);
      const noise = 0.6 + rand() * 0.8;
      const count = Math.max(0, Math.round(avg * growth * weekly * noise));
      rows.push([video.id, utcDateString(daysAgo), count]);
    }
  }
  return rows;
}

// =====================================================================
// Driver 1: Supabase PostgreSQL (`pg`)
// =====================================================================
function createPostgresAdapter() {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 10,
  });

  const makeRunner = (client) => ({
    async exec(sql) {
      return client.query(sql);
    },
    async get(sql, params = []) {
      const res = await client.query(toPgParams(sql), params);
      return res.rows[0] || null;
    },
    async all(sql, params = []) {
      const res = await client.query(toPgParams(sql), params);
      return res.rows;
    },
    async run(sql, params = []) {
      let pgSql = toPgParams(sql);
      const isInsert = /^\s*insert\b/i.test(pgSql);
      if (isInsert && !/\breturning\b/i.test(pgSql)) {
        pgSql = pgSql.replace(/;\s*$/, '') + ' RETURNING id';
      }
      const res = await client.query(pgSql, params);
      return {
        changes: res.rowCount ?? 0,
        lastInsertRowid: res.rows?.[0]?.id ?? null,
      };
    },
  });

  const poolRunner = makeRunner(pool);

  async function transaction(fn) {
    const client = await pool.connect();
    const tx = makeRunner(client);
    try {
      await client.query('BEGIN');
      const result = await fn(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async function init() {
    await pool.query(fs.readFileSync(PG_SCHEMA_PATH, 'utf8'));
    const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM users');
    if (rows[0].count > 0) return;

    await transaction(async (tx) => {
      // 1. Users (admin1 + user1..user10)
      for (const u of buildSeedUsers()) {
        await tx.run(
          'INSERT INTO users (id, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING',
          u
        );
      }

      // 2. Categories + Videos từ seed.sql (chuyển INSERT OR IGNORE -> ON CONFLICT DO NOTHING)
      const pgSeed = fs
        .readFileSync(SEED_PATH, 'utf8')
        .replace(/INSERT OR IGNORE INTO\s+([\s\S]*?);/gi, 'INSERT INTO $1 ON CONFLICT DO NOTHING;');
      await tx.exec(pgSeed);

      // 3. View logs (batch 1 query bằng UNNEST để seed 4380 dòng trong < 1s)
      const videos = await tx.all('SELECT id, views FROM videos ORDER BY id');
      const logs = buildSeedViewLogs(videos);
      await tx.all(
        `INSERT INTO video_view_logs (video_id, view_date, views_count)
         SELECT * FROM UNNEST($1::int[], $2::text[], $3::int[])
         ON CONFLICT (video_id, view_date) DO NOTHING`,
        [logs.map((r) => r[0]), logs.map((r) => r[1]), logs.map((r) => r[2])]
      );

      // 4. Đồng bộ sequence id sau khi insert explicit id
      for (const tbl of ['users', 'video_categories', 'videos', 'video_view_logs']) {
        await tx.get(
          `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1))`
        );
      }
    });
    console.log('[db:supabase] Đã khởi tạo schema & dữ liệu mẫu trên Supabase PostgreSQL.');
  }

  return {
    isPostgres: true,
    driver: 'supabase-postgres',
    location: process.env.SUPABASE_URL || 'Supabase PostgreSQL',
    ...poolRunner,
    transaction,
    init,
    close: () => pool.end(),
  };
}

// =====================================================================
// Driver 2: SQLite (`node:sqlite`)
// =====================================================================
function createSqliteAdapter() {
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = process.env.DB_PATH || path.join(DB_DIR, 'database.sqlite');
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA foreign_keys = ON;');

  const runner = {
    async exec(sql) {
      sqlite.exec(sql);
    },
    async get(sql, params = []) {
      return sqlite.prepare(sql).get(...params) || null;
    },
    async all(sql, params = []) {
      return sqlite.prepare(sql).all(...params);
    },
    async run(sql, params = []) {
      const info = sqlite.prepare(sql).run(...params);
      return {
        changes: info.changes ?? 0,
        lastInsertRowid: info.lastInsertRowid != null ? Number(info.lastInsertRowid) : null,
      };
    },
  };

  async function transaction(fn) {
    sqlite.exec('BEGIN');
    try {
      const result = await fn(runner);
      sqlite.exec('COMMIT');
      return result;
    } catch (err) {
      sqlite.exec('ROLLBACK');
      throw err;
    }
  }

  async function init() {
    sqlite.exec(fs.readFileSync(SQLITE_SCHEMA_PATH, 'utf8'));
    const row = sqlite.prepare('SELECT COUNT(*) AS count FROM users').get();
    if (row.count > 0) return;

    await transaction(async (tx) => {
      for (const u of buildSeedUsers()) {
        await tx.run(
          'INSERT OR IGNORE INTO users (id, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
          u
        );
      }
      sqlite.exec(fs.readFileSync(SEED_PATH, 'utf8'));
      const videos = await tx.all('SELECT id, views FROM videos ORDER BY id');
      const insert = sqlite.prepare(
        'INSERT OR IGNORE INTO video_view_logs (video_id, view_date, views_count) VALUES (?, ?, ?)'
      );
      for (const log of buildSeedViewLogs(videos)) {
        insert.run(...log);
      }
    });
    console.log('[db:sqlite] Đã khởi tạo dữ liệu mẫu (admin1, user1..user10, 5 danh mục, 12 video, 365 ngày lượt xem).');
  }

  return {
    isPostgres: false,
    driver: 'sqlite',
    location: dbPath,
    ...runner,
    transaction,
    init,
    close: async () => sqlite.close(),
  };
}

// =====================================================================
// Export singleton adapter (tự động await ready trước mọi truy vấn)
// =====================================================================
const adapter = usePostgres ? createPostgresAdapter() : createSqliteAdapter();
const ready = adapter.init().catch((err) => {
  console.error(`[db] Lỗi khởi tạo (${adapter.driver}):`, err.message);
  throw err;
});

const db = {
  isPostgres: adapter.isPostgres,
  driver: adapter.driver,
  location: adapter.location,
  ready,
  async get(sql, params) {
    await ready;
    return adapter.get(sql, params);
  },
  async all(sql, params) {
    await ready;
    return adapter.all(sql, params);
  },
  async run(sql, params) {
    await ready;
    return adapter.run(sql, params);
  },
  async transaction(fn) {
    await ready;
    return adapter.transaction(fn);
  },
  async close() {
    await ready.catch(() => {});
    return adapter.close();
  },
};

module.exports = { db };
