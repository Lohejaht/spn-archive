import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const args = process.argv.slice(2);
const portArg = args.indexOf('--port');
const port = Number(portArg >= 0 ? args[portArg + 1] : process.env.PORT || 4173);

const MIME = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.yml', 'application/yaml; charset=utf-8'],
  ['.yaml', 'application/yaml; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
]);

function send(response, status, message, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(message);
}

const server = http.createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method || 'GET')) {
    send(response, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    return;
  }

  let pathname;
  let search = '';
  try {
    const parsed = new URL(request.url || '/', 'http://localhost');
    pathname = decodeURIComponent(parsed.pathname);
    search = parsed.search;
  } catch {
    send(response, 400, 'Bad Request');
    return;
  }

  let relativePath = pathname.replace(/^\/+/, '');
  if (!relativePath) relativePath = 'index.html';
  let target = path.resolve(DIST, relativePath);

  if (target !== DIST && !target.startsWith(`${DIST}${path.sep}`)) {
    send(response, 403, 'Forbidden');
    return;
  }

  // Canonicalise directory URLs like /admin -> /admin/ so relative CMS assets load.
  if (relativePath !== 'index.html' && !pathname.endsWith('/')) {
    try {
      const candidate = await stat(target);
      if (candidate.isDirectory()) {
        response.writeHead(302, {
          Location: `${pathname}/${search}`,
          'Cache-Control': 'no-store',
        });
        response.end();
        return;
      }
    } catch {
      // Not a directory; continue to file handling.
    }
  }

  try {
    let info = await stat(target);
    if (info.isDirectory()) {
      target = path.join(target, 'index.html');
      info = await stat(target);
    }
    if (!info.isFile()) throw new Error('not a file');

    response.writeHead(200, {
      'Content-Type': MIME.get(path.extname(target).toLowerCase()) || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-store',
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(target).pipe(response);
  } catch {
    // Mirror GitHub Pages' extensionless .html resolution.
    if (!path.extname(target)) {
      const htmlCandidate = `${target}.html`;
      if (htmlCandidate.startsWith(`${DIST}${path.sep}`)) {
        try {
          const info = await stat(htmlCandidate);
          if (info.isFile()) {
            response.writeHead(200, {
              'Content-Type': MIME.get('.html'),
              'Content-Length': info.size,
              'Cache-Control': 'no-store',
            });
            if (request.method === 'HEAD') response.end();
            else createReadStream(htmlCandidate).pipe(response);
            return;
          }
        } catch {
          // Fall through to 404.
        }
      }
    }
    send(response, 404, 'Not Found');
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`端口 ${port} 已被占用，可使用 pnpm dev --port 4180 指定其他端口。`);
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`SPN 本地预览：http://127.0.0.1:${port}/`);
  console.log(`管理面板入口（本地预览）：http://127.0.0.1:${port}/admin/`);
  console.log('按 Ctrl+C 结束。');
});
