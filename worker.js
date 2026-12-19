/**
 * Entry point (Cloudflare Workers):
 *  - /api/* -> handleApi() kết nối Supabase PostgreSQL (DATABASE_URL hoặc Hyperdrive)
 *  - /*     -> phục vụ file tĩnh trong thư mục public/ qua env.ASSETS
 */
const { createPgRequestDb } = require('./server/pgHelper');
const { handleApi } = require('./server/api');

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      const connStr = env.HYPERDRIVE?.connectionString || env.DATABASE_URL;
      if (!connStr) {
        return Response.json(
          {
            error:
              'Chưa cấu hình DATABASE_URL (hoặc Hyperdrive) trong Cloudflare Worker Settings -> Variables and Secrets.',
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
