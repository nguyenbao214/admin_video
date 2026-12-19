/**
 * Micro-router thuần JS (~60 dòng) tương thích cả Node.js (Express) và Cloudflare Workers.
 * Hỗ trợ: use(), get(), post(), put(), patch(), delete(), route lồng nhau và :param.
 */
function compilePath(pattern) {
  const keys = [];
  const escaped = pattern
    .replace(/\/+$/, '')
    .replace(/:([a-zA-Z_]\w*)/g, (_, k) => {
      keys.push(k);
      return '([^/]+)';
    });
  return { regex: new RegExp(`^${escaped || ''}/?$`), keys };
}

function createRouter() {
  const middlewares = [];
  const routes = [];
  const mounts = [];

  const add = (method, path, ...handlers) => {
    routes.push({ method, ...compilePath(path), handlers });
  };

  async function runChain(handlers, req, res) {
    let idx = 0;
    async function next() {
      if (res.sent || idx >= handlers.length) return;
      const fn = handlers[idx++];
      let calledNext = false;
      await fn(req, res, () => {
        calledNext = true;
      });
      if (calledNext && !res.sent) await next();
    }
    await next();
  }

  return {
    use(...args) {
      if (typeof args[0] === 'function') {
        middlewares.push(...args);
      } else {
        mounts.push({ prefix: args[0].replace(/\/+$/, ''), router: args[1] });
      }
    },
    get: (p, ...h) => add('GET', p, ...h),
    post: (p, ...h) => add('POST', p, ...h),
    put: (p, ...h) => add('PUT', p, ...h),
    patch: (p, ...h) => add('PATCH', p, ...h),
    delete: (p, ...h) => add('DELETE', p, ...h),

    async dispatch(method, pathname, req, res) {
      // Thử mount router con trước
      for (const m of mounts) {
        if (pathname === m.prefix || pathname.startsWith(`${m.prefix}/`)) {
          const subPath = pathname.slice(m.prefix.length) || '/';
          return m.router.dispatch(method, subPath, req, res);
        }
      }

      // Tìm route khớp method + path
      const cleanPath = pathname === '' ? '/' : pathname;
      let matched = null;
      let params = {};
      for (const r of routes) {
        if (r.method !== method) continue;
        const hit = cleanPath.match(r.regex);
        if (hit) {
          matched = r;
          r.keys.forEach((k, i) => (params[k] = decodeURIComponent(hit[i + 1])));
          break;
        }
      }
      if (!matched) return false;

      req.params = params;
      await runChain([...middlewares, ...matched.handlers], req, res);
      return true;
    },
  };
}

module.exports = { createRouter };
