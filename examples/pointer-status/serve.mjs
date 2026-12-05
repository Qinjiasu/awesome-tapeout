#!/usr/bin/env node
// 本地预览状态页的小服务器（只发 web/、lib/ 和 SDK 的文件）。
// Tiny static server for the status page (serves only web/, lib/ and the SDK files).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const PORT = Number(process.env.PORT || 8290);
const ROOT = resolve('.');
const ALLOW = ['web', 'lib', 'node_modules/@taperelay/client', 'node_modules/@noble'].map((p) => resolve(ROOT, p) + sep);
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json' };

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/') path = '/web/index.html';
  const file = resolve(ROOT, '.' + path);
  if (!ALLOW.some((dir) => file.startsWith(dir))) { res.writeHead(404).end('not found'); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(PORT, '127.0.0.1', () => console.log(`打开 / open  http://127.0.0.1:${PORT}/?c=1.2.0&n=status`));
