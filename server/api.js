/**
 * Tập hợp toàn bộ REST API của ứng dụng (dùng chung cho Express và Cloudflare Worker).
 */
const { createRouter } = require('./router');

const apiRouter = createRouter();

apiRouter.get('/health', async (req, res) => {
  await req.db.get('SELECT 1 AS ok');
  res.json({ status: 'ok', driver: req.db.driver });
});

apiRouter.use('/auth', require('./routes/auth'));
apiRouter.use('/dashboard', require('./routes/dashboard'));
apiRouter.use('/videos', require('./routes/videos'));
apiRouter.use('/categories', require('./routes/categories'));
apiRouter.use('/users', require('./routes/users'));

/**
 * Xử lý 1 API request bất kể chạy trên Node.js hay Cloudflare Workers.
 * @returns {Promise<{ status: number, body: unknown }>}
 */
async function handleApi({ method, pathname, query = {}, headers = {}, body = {}, db, env = {} }) {
  const req = {
    method: method.toUpperCase(),
    pathname,
    query,
    headers,
    body: body && typeof body === 'object' ? body : {},
    params: {},
    db,
    env,
    user: null,
  };

  const out = { status: 200, body: null, sent: false };
  const res = {
    get sent() {
      return out.sent;
    },
    status(code) {
      out.status = code;
      return res;
    },
    json(data) {
      out.body = data;
      out.sent = true;
      return res;
    },
  };

  const subPath = pathname.replace(/^\/api(?=\/|$)/, '') || '/';
  const matched = await apiRouter.dispatch(req.method, subPath, req, res);
  if (!matched && !out.sent) {
    return { status: 404, body: { error: `Không tìm thấy API: ${req.method} ${pathname}` } };
  }
  return { status: out.status, body: out.body };
}

module.exports = { handleApi };
