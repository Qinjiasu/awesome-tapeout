#!/usr/bin/env node
// 播放页的小服务器：/ 和 /f/… 都给 player.html，另外只发 web/ 和 SDK 的文件。
// Tiny server for the player: / and /f/... serve player.html; otherwise only web/ and SDK files.
// 分享链接的钥匙在 # 后面，浏览器不会发给这个服务器。The key in the link (after #) never reaches this server.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const PORT = Number(process.env.PORT || 8291);
const ROOT = resolve('.');
const ALLOW = ['web', 'node_modules/@taperelay/client', 'node_modules/@noble'].map((p) => resolve(ROOT, p) + sep);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/' || path.startsWith('/f/')) path = '/web/player.html';
  const file = resolve(ROOT, '.' + path);
  if (!ALLOW.some((dir) => file.startsWith(dir))) { res.writeHead(404).end('not found'); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache', 'Referrer-Policy': 'no-referrer' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(PORT, '127.0.0.1', () => console.log(`▶ 播放页 / player:  http://localhost:${PORT}/   （把分享链接粘进去，或直接打开链接 / paste or open a share link）`));
