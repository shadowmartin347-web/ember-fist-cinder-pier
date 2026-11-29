// Ember Fist — local dev server. Serves game/ at http://localhost:8080
// with the right MIME types for ES modules. Standard library only.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const port = Number(process.env.PORT || 8080);

createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url || '/', 'http://x').pathname);
  const path = join(root, url === '/' ? 'index.html' : url.replace(/^\//, ''));
  if (!path.startsWith(root) || !existsSync(path)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
}).listen(port, () => console.log(`Ember Fist at http://localhost:${port}/`));
