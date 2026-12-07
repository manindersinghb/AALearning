import { createServer } from 'node:http';
import { createReadStream, realpathSync, statSync } from 'node:fs';
import { extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectPath } from './check-boundary.mjs';

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.wasm': 'application/wasm',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
};

function inside(base, target) {
  const part = relative(base, target);
  return !isAbsolute(part) && part !== '..' && !part.startsWith('../') && !part.startsWith('..\\');
}

function rangeFor(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (!match[1] && !match[2]) || !size) return false;
  const first = match[1] ? Number(match[1]) : null;
  const last = match[2] ? Number(match[2]) : null;
  if ([first, last].some(value => value !== null && !Number.isSafeInteger(value))) return false;
  if (first === null) return last > 0 ? { start: Math.max(0, size - last), end: size - 1 } : false;
  const end = last === null ? size - 1 : Math.min(last, size - 1);
  return first < size && first <= end ? { start: first, end } : false;
}

/** Serve this export only. Importing the helper does not open a listening socket. */
export function createPreviewServer() {
  const directory = projectPath('dist/web');
  const base = realpathSync(directory);
  const index = realpathSync(projectPath(join(directory, 'index.html')));
  if (!inside(base, index) || !statSync(index).isFile()) throw new Error('Run npm run build:web before previewing.');
  return createServer((request, response) => {
    const finish = (status, message, headers = {}) => {
      response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
      response.end(request.method === 'HEAD' ? undefined : message);
    };
    if (!['GET', 'HEAD'].includes(request.method)) return finish(405, 'Use GET or HEAD.', { Allow: 'GET, HEAD' });
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host ?? '')) return finish(403, 'Local preview only.');
    let pathname;
    try { pathname = decodeURIComponent((request.url ?? '/').split('?')[0]); }
    catch { return finish(400, 'Invalid path.'); }
    const parts = pathname.split('/').filter(Boolean);
    if (!pathname.startsWith('/') || pathname.startsWith('//') || /[\x00-\x1f\\:]/.test(pathname) ||
        parts.some(part => part === '.' || part === '..' || /[. ]$/.test(part))) return finish(403, 'Invalid path.');
    let target, size;
    try {
      target = realpathSync(projectPath(join(directory, ...(parts.length ? parts : ['index.html']))));
      if (!inside(base, target)) return finish(403, 'Invalid path.');
      const info = statSync(target);
      if (!info.isFile()) return finish(404, 'Not found.');
      size = info.size;
    } catch (error) {
      return finish(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 403, 'Not found.');
    }
    const range = rangeFor(request.headers.range, size);
    if (range === false) return finish(416, 'Range unavailable.', { 'Content-Range': 'bytes */' + size });
    const headers = {
      'Content-Type': mime[extname(target).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': range ? range.end - range.start + 1 : size,
      'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    };
    if (range) headers['Content-Range'] = 'bytes ' + range.start + '-' + range.end + '/' + size;
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === 'HEAD') return response.end();
    const stream = createReadStream(target, range || undefined);
    stream.on('error', () => response.destroy());
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--port' || !/^\d+$/.test(args[1]))) {
    throw new Error('Use npm run preview:web -- --port 8087.');
  }
  const port = args.length ? Number(args[1]) : 8087;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Port must be between 1 and 65535.');
  const server = createPreviewServer();
  server.on('error', error => { console.error('Local preview could not start:', error.code ?? error.message); process.exitCode = 1; });
  server.listen(port, '127.0.0.1', () => console.log('Local web export: http://127.0.0.1:' + port + '/'));
}
