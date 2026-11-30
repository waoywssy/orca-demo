const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const auth = require('./lib/auth');

const port = Number(process.env.PORT || 3000);
const rootDir = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const ROUTE_ALIASES = {
  '/login': '/pages/login/',
  '/login/': '/pages/login/',
  '/water-margin': '/pages/water-margin/',
  '/water-margin/': '/pages/water-margin/',
  '/three-kingdoms': '/pages/three-kingdoms/',
  '/three-kingdoms/': '/pages/three-kingdoms/',
  '/sanguo': '/pages/three-kingdoms/',
  '/sanguo.html': '/pages/three-kingdoms/',
  '/red-chamber': '/pages/red-chamber/',
  '/red-chamber/': '/pages/red-chamber/',
  '/journey-to-the-west': '/pages/journey-to-the-west/',
  '/journey-to-the-west/': '/pages/journey-to-the-west/',
  '/xiyou': '/pages/journey-to-the-west/',
  '/fengshen': '/pages/fengshen/',
  '/fengshen/': '/pages/fengshen/',
  '/xiaolin-guangji': '/pages/xiaolin-guangji/',
  '/xiaolin-guangji/': '/pages/xiaolin-guangji/',
  '/dashboard': '/pages/dashboard/',
  '/dashboard/': '/pages/dashboard/',
};

const MAX_BODY_BYTES = 10 * 1024;

function sendJson(res, statusCode, data, headers = {}) {
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers,
  });
  res.end(JSON.stringify(data));
}

function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 1) continue;
    try {
      cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      // Ignore malformed cookies; they must not break the auth endpoint.
    }
  }
  return cookies;
}

// shortcut: 未启 TLS 时不加 Secure；线上置 COOKIE_SECURE=1（或放到 HTTPS 反代之后）。
function sessionCookie(token, maxAge) {
  const secure = process.env.COOKIE_SECURE === '1' ? '; Secure' : '';
  return `sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        reject(Object.assign(new Error('payload too large'), { status: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function handleAuthApi(req, res, pathname) {
  const cookies = parseCookies(req.headers.cookie);

  if (pathname === '/api/auth/me') {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { error: '仅支持 GET' });
      return;
    }
    const session = auth.getSession(cookies.sid);
    sendJson(res, 200, { user: session ? { username: session.username } : null });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: '仅支持 POST' });
    return;
  }

  // 只收 JSON：简单表单无法带该头，天然挡住大部分 CSRF。
  if (!/^application\/json(?:\s*;|\s*$)/i.test(req.headers['content-type'] || '')) {
    sendJson(res, 415, { error: '请求需为 application/json' });
    return;
  }

  if (pathname === '/api/auth/logout') {
    auth.destroySession(cookies.sid);
    sendJson(res, 200, { ok: true }, { 'set-cookie': sessionCookie('', 0) });
    return;
  }

  let body;
  try {
    body = JSON.parse(await readBody(req));
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      sendJson(res, 400, { error: '请求格式错误' });
      return;
    }
  } catch (err) {
    sendJson(res, err.status || 400, { error: err.status ? '请求体过大' : '请求格式错误' });
    return;
  }

  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (pathname === '/api/auth/register') {
    const result = auth.register(username, password);
    if (!result.ok) {
      sendJson(res, 400, { error: result.error });
      return;
    }
    sendJson(
      res,
      201,
      { user: { username: result.username } },
      { 'set-cookie': sessionCookie(auth.createSession(result.username), auth.SESSION_TTL_SECONDS) }
    );
    return;
  }

  if (pathname === '/api/auth/login') {
    const result = auth.login(username, password, req.socket.remoteAddress || 'unknown');
    if (!result.ok) {
      sendJson(res, result.rateLimited ? 429 : 401, { error: result.error });
      return;
    }
    sendJson(
      res,
      200,
      { user: { username: result.username } },
      { 'set-cookie': sessionCookie(result.token, auth.SESSION_TTL_SECONDS) }
    );
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
}

function isAllowedPath(relPath) {
  if (relPath === 'index.html') return true;
  return relPath.startsWith('pages' + path.sep);
}

function sendText(res, statusCode, message) {
  res.writeHead(statusCode, { 'content-type': 'text/plain; charset=utf-8' });
  res.end(message);
}

const server = http.createServer((req, res) => {
  const rawPath = ((req.url || '/').split('?')[0] || '/');
  if (rawPath.startsWith('/api/auth/')) {
    handleAuthApi(req, res, rawPath).catch((err) => {
      if (res.headersSent) {
        res.end();
        return;
      }
      sendJson(res, 500, { error: '服务器错误' });
      console.error('[auth]', err);
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Method not allowed');
    return;
  }

  let pathname;
  try {
    const rawPath = (req.url || '/').split('?')[0];
    pathname = decodeURIComponent(rawPath);
  } catch {
    sendText(res, 400, 'Bad request');
    return;
  }

  if (ROUTE_ALIASES[pathname]) {
    res.writeHead(302, { location: ROUTE_ALIASES[pathname] });
    res.end();
    return;
  }

  const normalized = pathname === '/' ? '/index.html' : pathname;
  const candidate = path.resolve(rootDir, '.' + normalized);
  const relPath = path.relative(rootDir, candidate);

  if (relPath.startsWith('..') || path.isAbsolute(relPath)) {
    sendText(res, 403, 'Forbidden');
    return;
  }

  fs.stat(candidate, (statErr, stats) => {
    if (statErr) {
      sendText(res, 404, 'Not found');
      return;
    }

    let filePath = candidate;
    let fileRel = relPath;

    if (stats.isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(302, { location: pathname + '/' });
        res.end();
        return;
      }
      filePath = path.join(candidate, 'index.html');
      fileRel = path.relative(rootDir, filePath);
    }

    if (!isAllowedPath(fileRel)) {
      sendText(res, 404, 'Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const stream = fs.createReadStream(filePath);

    stream.on('open', () => {
      res.writeHead(200, { 'content-type': contentType });
      if (req.method === 'HEAD') {
        stream.destroy();
        res.end();
        return;
      }
      stream.pipe(res);
    });

    stream.on('error', (err) => {
      if (!res.headersSent) {
        sendText(res, err.code === 'ENOENT' ? 404 : 500, err.code === 'ENOENT' ? 'Not found' : 'Internal server error');
      } else {
        res.end();
      }
    });
  });
});

if (require.main === module) {
  server.listen(port, () => {
    console.log('四大名著主题页面服务已启动：http://localhost:' + port);
  });
}

module.exports = { server };
