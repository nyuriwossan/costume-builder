/* テスト用の静的サーバー。GitHub Pages と同じく /costume-builder/ のサブパスで配信する。
 * LEGACY_DIR を渡すと、同じoriginの /outfit-prompt-workshop/ に旧工房を置く（保存領域の独立性の検証用）。 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
export function serve({ root, legacyDir = null, port = 0, extra = [] }) {
  const mounts = [['/costume-builder/', root], ...extra];
  if (legacyDir) mounts.push(['/outfit-prompt-workshop/', legacyDir]);
  const server = http.createServer(async (req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const m = mounts.find(([p]) => url.startsWith(p));
    if (!m) { res.writeHead(404).end('not found'); return; }
    let file = normalize(join(m[1], url.slice(m[0].length)));
    if (!file.startsWith(m[1])) { res.writeHead(403).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((r) => server.listen(port, '127.0.0.1', () => r({ server, origin: `http://127.0.0.1:${server.address().port}` })));
}
