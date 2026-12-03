#!/usr/bin/env node
// 发布一个新版本：上传文件 → 把名字（指针）指到它。地址不变，内容换新。
// Publish a new version: upload a file, then point the name at it. Same address, new content.
//
//   node publish.mjs status.md                     # 名字默认取 POINTER_NAME（默认 status）
//   node publish.mjs index.html --name homepage
//   node publish.mjs --text "服务正常 ✅" --name status
//   node publish.mjs --target <manifest哈希> --name status   # 回滚到旧版本，不重新上传 / roll back without re-uploading
import { readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { createTapeStore } from '@tapestore/client';
import {
  createClient, createKernel, serversOf, developerKeyAuth, describeDeveloperKey,
  makePointer, signPointer, publishPointer, POINTER_NAME,
} from '@taperelay/client';
import { readLatestPointer, holderOf } from './lib/latest.mjs';

const TYPES = {
  '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
};

function args(argv) {
  const out = { file: null, name: process.env.POINTER_NAME || 'status', text: null, target: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--name') out.name = argv[++i];
    else if (a === '--text') out.text = argv[++i];
    else if (a === '--target') out.target = argv[++i];
    else if (!a.startsWith('--')) out.file = a;
  }
  return out;
}

const opt = args(process.argv.slice(2));
if (!opt.file && opt.text === null && !opt.target) {
  console.error('用法 / usage: node publish.mjs <file> [--name status] | --text "…" | --target <manifest>');
  process.exit(2);
}
if (!POINTER_NAME.test(opt.name)) { console.error('名字要是 1～21 个小写字母、数字或 -（不以 - 开头结尾）/ name: 1–21 chars of a-z 0-9 -'); process.exit(2); }

const devKey = process.env.TAPERELAY_KEY;
let info;
try { info = describeDeveloperKey(devKey); } catch (e) {
  console.error(`✗ ${e.message}\n  在控制台 https://taperelay.com/console/ 生成开发者密钥，写进 .env 的 TAPERELAY_KEY / create a developer key and put it in .env`);
  process.exit(2);
}
for (const s of ['objects', 'pointers']) {
  if (!info.scopes.includes(s)) { console.error(`开发者密钥缺少「${s}」权限：到控制台重新生成，勾上 存文件 和 指针 / key lacks the "${s}" scope`); process.exit(2); }
}
const account = info.account;
const now = () => Math.floor(Date.now() / 1000);

// 1. 上传内容（或者直接用旧的清单回滚）/ upload, or reuse an old manifest to roll back
let manifest = opt.target;
if (!manifest) {
  const store = createTapeStore({ developerKey: devKey });
  const bytes = opt.text !== null ? new TextEncoder().encode(opt.text) : readFileSync(opt.file);
  const name = opt.text !== null ? `${opt.name}.txt` : basename(opt.file);
  const contentType = opt.text !== null ? TYPES['.txt'] : TYPES[extname(name).toLowerCase()] ?? 'application/octet-stream';
  console.log(`⬆ 上传 / uploading ${name}（${bytes.length} bytes, ${contentType}）…`);
  const f = await store.upload(bytes, { name, contentType });
  manifest = f.manifest;
  console.log(`✓ 已存到 / stored on ${f.stored.join(', ')}${f.pending.length ? `（后台继续 / still syncing: ${f.pending.join(', ')}）` : ''}`);
}
if (!/^[0-9a-f]{64}$/.test(manifest)) { console.error('--target 要是 64 位小写十六进制的清单哈希 / manifest hash'); process.exit(2); }

// 2. 读现在的版本号（新版本号必须更大）/ read the current version (the new one must be higher)
const kernel = createKernel();
const client = createClient();
let servers;
try { servers = (await serversOf(kernel, account)).filter((s) => info.servers.includes(s)); } catch { servers = []; }
if (!servers.length) servers = info.servers;                    // 发现文件读不到时用密钥里写的 / fall back to the key's servers
const holder = await holderOf(kernel, account);
const cur = await readLatestPointer({ circuit: account, name: opt.name, kernel, client, servers, holder });
const previous = cur.ok ? cur.pointer.version : 0;
if (cur.ok && cur.pointer.target === `0x${manifest}`) console.log('ℹ 内容没变，照样发一个新版本号 / content unchanged, bumping version anyway');

// 3. 签指针、写到每台节点 / sign the pointer and write it to every node
const pointer = makePointer({ account, name: opt.name, target: manifest, previous, now: now() });
const signed = await signPointer(developerKeyAuth(devKey), pointer);
const r = await publishPointer(client, servers, developerKeyAuth(devKey), signed);

console.log(`\n${r.stored.length ? '✓' : '✗'} 指针 / pointer ${account.replace(/\.tape$/, '')}/${opt.name} → ${manifest.slice(0, 12)}…  版本 / version ${pointer.version}`);
if (r.stored.length) console.log(`  写入 / stored: ${r.stored.join(', ')}`);
if (r.newer.length) console.log(`  ⚠ 这几台已有更新的版本 / newer version exists on: ${r.newer.join(', ')}`);
if (r.failed.length) console.log(`  ✗ 失败 / failed: ${r.failed.map((f) => `${f.server}(${f.code})`).join(', ')}`);
console.log(`\n读取 / read:  node read.mjs ${account.replace(/\.tape$/, '')} ${opt.name}`);
console.log(`回滚用 / to roll back later:  node publish.mjs --target ${manifest} --name ${opt.name}`);
process.exit(r.stored.length ? 0 : 1);
