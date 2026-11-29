const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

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
  '/dashboard': '/pages/dashboard/',
  '/dashboard/': '/pages/dashboard/',
};

function isAllowedPath(relPath) {
  if (relPath === 'index.html') return true;
  return relPath.startsWith('pages' + path.sep);
}

function sendText(res, statusCode, message) {
  res.writeHead(statusCode, { 'content-type': 'text/plain; charset=utf-8' });
  res.end(message);
}

const server = http.createServer((req, res) => {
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
