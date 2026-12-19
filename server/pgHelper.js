/**
 * Helper dùng chung cho PostgreSQL (Supabase):
 *  - Chuyển placeholder `?` -> `$1, $2, ...`
 *  - Runner thống nhất: get / all / run
 *  - createPgRequestDb(connectionString): adapter theo từng request cho Cloudflare Workers
 */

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

function makePgRunner(client) {
  return {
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
  };
}

/**
 * Adapter PostgreSQL theo vòng đời từng HTTP request (dùng cho Cloudflare Workers).
 * Kết nối lazy khi có query đầu tiên và đóng sạch sau khi xử lý xong request.
 */
function createPgRequestDb(connectionString, { ssl = false } = {}) {
  const { Client } = require('pg');
  let client = null;
  let runner = null;

  async function ensureConnected() {
    if (!client) {
      client = new Client({
        connectionString,
        ssl: ssl ? { rejectUnauthorized: false } : false,
      });
      await client.connect();
      runner = makePgRunner(client);
    }
    return runner;
  }

  return {
    isPostgres: true,
    driver: 'supabase-postgres-worker',
    async get(sql, params) {
      return (await ensureConnected()).get(sql, params);
    },
    async all(sql, params) {
      return (await ensureConnected()).all(sql, params);
    },
    async run(sql, params) {
      return (await ensureConnected()).run(sql, params);
    },
    async transaction(fn) {
      const tx = await ensureConnected();
      await client.query('BEGIN');
      try {
        const result = await fn(tx);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    },
    async close() {
      if (client) {
        const c = client;
        client = null;
        runner = null;
        await c.end().catch(() => {});
      }
    },
  };
}

module.exports = { toPgParams, makePgRunner, createPgRequestDb };
