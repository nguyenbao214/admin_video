/**
 * Entry point (Cloudflare Workers):
 *  - /api/* -> handleApi() kết nối Supabase PostgreSQL (DATABASE_URL / Hyperdrive / PROJECT_URL + DATABASE_PASSWORD)
 *  - /*     -> phục vụ file tĩnh trong thư mục public/ qua env.ASSETS
 */
const { createPgRequestDb } = require('./server/pgHelper');
const { handleApi } = require('./server/api');

function resolveConnectionString(env) {
  if (env.HYPERDRIVE?.connectionString) return env.HYPERDRIVE.connectionString;

  const direct = env.SUPABASE_DB_URL || env.DATABASE_URL;
  if (direct && /^postgres(ql)?:\/\//i.test(direct.trim())) {
    return direct.trim();
  }

  if (env.PROJECT_URL && env.DATABASE_PASSWORD) {
    try {
      const ref = new URL(env.PROJECT_URL).hostname.split('.')[0];
      const host = env.DB_POOLER_HOST || 'aws-0-eu-west-1.pooler.supabase.com';
      return `postgresql://postgres.${ref}:${encodeURIComponent(env.DATABASE_PASSWORD)}@${host}:5432/postgres`;
    } catch {
      return null;
    }
  }
  return null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      const connStr = resolveConnectionString(env);
      if (!connStr) {
        return Response.json(
          {
            error:
              'Chưa cấu hình DATABASE_URL (hoặc PROJECT_URL + DATABASE_PASSWORD) trong Cloudflare Worker Settings -> Runtime variables and secrets.',
          },
          { status: 500 }
        );
      }

      let body = {};
      if (!['GET', 'HEAD'].includes(request.method)) {
        const text = await request.text();
        if (text) {
          try {
            body = JSON.parse(text);
          } catch {
            return Response.json({ error: 'Dữ liệu JSON không hợp lệ' }, { status: 400 });
          }
        }
      }

      const db = createPgRequestDb(connStr);
      try {
        const out = await handleApi({
          method: request.method,
          pathname: url.pathname,
          query: Object.fromEntries(url.searchParams),
          headers: Object.fromEntries(request.headers),
          body,
          db,
          env,
        });
        return Response.json(out.body, { status: out.status });
      } catch (err) {
        console.error('Worker API error:', err);
        return Response.json({ error: 'Lỗi máy chủ nội bộ' }, { status: 500 });
      } finally {
        ctx.waitUntil(db.close());
      }
    }

    if (url.pathname === '/') {
      return Response.redirect(new URL('/dashboard.html', url), 302);
    }

    return env.ASSETS.fetch(request);
  },
};
