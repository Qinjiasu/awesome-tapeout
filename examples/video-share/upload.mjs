#!/usr/bin/env node
// 上传一个视频（加密 + 边下边播），打印分享链接。拿到链接的人用任何浏览器打开就能看，不要钱包、不要插件。
// Upload a video (encrypted + streamable) and print a share link anyone can open in a normal browser.
//
//   node upload.mjs movie.mp4
//   node upload.mjs movie.mp4 --base https://player.example.com   # 播放页部署在别处时 / if the player is hosted elsewhere
import { openAsBlob, existsSync, readFileSync, writeFileSync, mkdirSync, appendFileSync, chmodSync } from 'node:fs';
import { basename } from 'node:path';
import { randomBytes } from 'node:crypto';
import { createClient, developerKeyAuth, describeDeveloperKey, uploadToServers } from '@taperelay/client';
import { prepareVideo, linkFor, selfKeyFromSecret } from './lib/prepare.mjs';

const DATA = process.env.DATA_DIR || '.data';
const argv = process.argv.slice(2);
const file = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--base');
const bi = argv.indexOf('--base');
const base = bi >= 0 ? argv[bi + 1] : process.env.PLAYER_BASE || 'http://localhost:8291';
if (!file) { console.error('用法 / usage: node upload.mjs <video> [--base https://your-player-host]'); process.exit(2); }
if (!existsSync(file)) { console.error(`找不到文件 / not found: ${file}`); process.exit(2); }

// 开发者密钥 / developer key
const devKey = process.env.TAPERELAY_KEY;
let info;
try { info = describeDeveloperKey(devKey); } catch (e) {
  console.error(`✗ ${e.message}\n  在控制台 https://taperelay.com/console/ 生成开发者密钥（勾上「存文件」），写进 .env 的 TAPERELAY_KEY`);
  process.exit(2);
}
if (!info.scopes.includes('objects')) { console.error('开发者密钥缺少「存文件」权限 / key lacks the "objects" scope'); process.exit(2); }

// 自己的文件密钥：没有就生成一把存进 .data（以后用它还能打开自己传过的文件）
// File secret: generated once into .data if not set (lets you reopen your own uploads later)
let secret = process.env.MY_FILE_SECRET;
if (!secret) {
  const f = `${DATA}/file-secret.txt`;
  if (existsSync(f)) secret = readFileSync(f, 'utf8').trim();
  else {
    secret = randomBytes(32).toString('hex');
    mkdirSync(DATA, { recursive: true });
    writeFileSync(f, secret + '\n', { mode: 0o600 });
    try { chmodSync(f, 0o600); } catch { /* Windows */ }
    console.log(`✓ 已生成文件密钥 / generated file secret → ${f}（请备份 / back it up）`);
  }
}

const name = basename(file);
const blob = await openAsBlob(file);                               // 不把整个文件读进内存 / not loaded into memory
console.log(`🎬 ${name}  ${(blob.size / 1048576).toFixed(1)} MiB`);

const t0 = Date.now();
const { plan, moved, contentType } = await prepareVideo(blob, { name, circuit: info.account, selfKey: selfKeyFromSecret(secret) });
console.log(`✓ 加密完成 / encrypted（${contentType}${moved ? '，目录已挪到开头，打开即播 / moov moved to front' : ''}）  ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// 同时传到几家运营方；只传节点缺的块，断了重跑会接着传
// Upload to several operators in parallel; only missing objects are sent, so a rerun resumes
const servers = info.primary.slice(0, 3);
const progress = new Map();
let last = 0, quiet = false;
const show = (force = false) => {
  if (quiet || (!force && Date.now() - last < 300)) return;
  last = Date.now();
  const parts = servers.map((s) => { const p = progress.get(s); return `${s.split('.')[0]} ${p ? Math.floor((p.done / p.total) * 100) : 0}%`; });
  process.stdout.write(`\r⬆ ${parts.join('  ')}   `);
};
const r = await uploadToServers(createClient(), servers, developerKeyAuth(devKey), null, {
  plan, onProgress: ({ server, done, total }) => { progress.set(server, { done, total }); show(); },
});
show(true);
quiet = true;                                                   // 之后后台补传不再刷进度行 / stop redrawing after this
process.stdout.write('\n');
if (!r.stored) {
  console.error(`✗ ${r.message}`);
  plan.dispose();
  process.exit(1);
}

const link = linkFor({ base, circuit: info.account, plan, servers: r.ok });
mkdirSync(DATA, { recursive: true });
appendFileSync(`${DATA}/links.jsonl`, JSON.stringify({ name, size: blob.size, envelope: plan.envelope.sha256, link, at: new Date().toISOString() }) + '\n', { mode: 0o600 });

console.log(`✓ 已存到 / stored on: ${r.ok.join(', ')}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
console.log(`\n🔗 分享链接 / share link（拿到链接就能看，请只发给想给的人 / anyone with it can watch）:\n${link}\n`);
if (base.startsWith('http://localhost')) console.log('本机播放先运行 / to play locally first run:  npm run player');

if (r.pending.length) {
  console.log(`… 还在后台补传 / still syncing: ${r.pending.map((p) => p.server).join(', ')}（等它完成 / waiting）`);
  const s = await r.settled;
  console.log(`✓ 全部完成 / settled: ok ${s.ok.length}${s.failed.length ? `，失败 / failed ${s.failed.map((f) => f.server).join(', ')}` : ''}`);
}
plan.dispose();
