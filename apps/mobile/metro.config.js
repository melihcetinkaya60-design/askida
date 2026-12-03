// Expo varsayılan Metro yapılandırması (monorepo/workspace çözümlemesi dahil).
const { getDefaultConfig } = require('expo/metro-config');
const http = require('http');

const API_TARGET = { host: '127.0.0.1', port: 4000 };
const API_TIMEOUT_MS = 60000;

/**
 * Yalnızca geliştirme: `/api/...` isteklerini yerel API'ye (127.0.0.1:4000) yönlendirir, `/api` önekini siler.
 * Böylece Expo tüneli (`expo start --tunnel`) üzerinden telefon hem paketleyiciye hem API'ye ulaşır.
 * Gövde ham akış olarak aktarılır (multipart yüklemeler dahil).
 */
function apiProxy(req, res, next) {
  if (!req.url || !req.url.startsWith('/api/')) return next();

  const fail = () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: "API'ye ulaşılamadı" }));
  };

  const headers = { ...req.headers, host: `${API_TARGET.host}:${API_TARGET.port}` };
  const upstream = http.request(
    { ...API_TARGET, method: req.method, path: req.url.slice('/api'.length), headers },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    },
  );
  upstream.setTimeout(API_TIMEOUT_MS, () => upstream.destroy(new Error('timeout')));
  upstream.on('error', fail);
  req.on('aborted', () => upstream.destroy());
  req.pipe(upstream);
}

const config = getDefaultConfig(__dirname);

const prevEnhance = config.server && config.server.enhanceMiddleware;
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware, server) => {
    const base = prevEnhance ? prevEnhance(middleware, server) : middleware;
    return (req, res, next) => apiProxy(req, res, () => base(req, res, next));
  },
};

module.exports = config;
