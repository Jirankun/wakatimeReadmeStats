// Local development server: serves index.html, static assets, and the
// /api/hackatimeStats handler. Vercel serves the same handler in production;
// this file is only used by `npm start`.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';

import handler from '../api/hackatimeStats.js';

const root = process.cwd();
const port = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/hackatimeStats') {
    const query = Object.fromEntries(url.searchParams.entries());
    const apiRes = {
      statusCode: 200,
      setHeader(key, value) { res.setHeader(key, value); },
      status(code) { res.statusCode = code; return this; },
      send(body) { res.end(String(body)); }
    };

    try {
      await handler({ query }, apiRes);
    } catch (error) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(`Server error: ${error.message || error}`);
    }
    return;
  }

  const relative = decodeURIComponent(url.pathname);
  const filePath = path.join(root, relative === '/' ? 'index.html' : relative.replace(/^\/+/, ''));

  if (!filePath.startsWith(root + path.sep) && filePath !== path.join(root, 'index.html')) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not found');
      return;
    }

    res.setHeader('Content-Type', MIME_TYPES[path.extname(filePath)] || 'application/octet-stream');
    res.end(data);
  });
});

server.listen(port, () => {
  console.log(`hackatimeReadmeStats berjalan di http://localhost:${port}`);
});
