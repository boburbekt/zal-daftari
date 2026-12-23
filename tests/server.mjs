// GitHub Pages kabi: ilova /zal-daftari/ papkasida turadi. close() dan keyin server umuman yo'q.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export async function serve() {
  const s = http.createServer(async (q, r) => {
    let p = new URL(q.url, 'http://x').pathname;
    if (!p.startsWith('/zal-daftari/')) return r.writeHead(404).end();
    p = p.slice(13) || 'index.html';
    try { const b = await fs.readFile(path.join(ROOT, p)); r.writeHead(200, { 'content-type': TYPE[path.extname(p)] ?? 'text/plain' }).end(b); } catch { r.writeHead(404).end(); }
  });
  await new Promise((ok) => s.listen(0, 'localhost', ok));
  return { url: `http://localhost:${s.address().port}/zal-daftari/`, close: () => new Promise((ok) => { s.closeAllConnections(); s.close(ok); }) };
}
