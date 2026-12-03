#!/usr/bin/env node
// 读一个名字现在指向的内容。不要密钥、不要钱包，谁都能读。
// Read what a name currently points to. No key, no wallet — anyone can read.
//
//   node read.mjs 1.2.0 status
//   node read.mjs 1.2.0 homepage --out page.html
import { writeFileSync } from 'node:fs';
import { readLatest } from './lib/latest.mjs';

const [circuit, name = 'status', ...rest] = process.argv.slice(2);
if (!circuit) { console.error('用法 / usage: node read.mjs <电路 circuit, e.g. 1.2.0> [name] [--out file]'); process.exit(2); }
const out = rest[0] === '--out' ? rest[1] : null;

try {
  const r = await readLatest({ circuit, name });
  const when = new Date(r.pointer.createdAt * 1000).toLocaleString();
  console.error(`✓ ${circuit}/${name}  版本 / version ${r.pointer.version}（${when}）`);
  console.error(`  签名 / signed by: ${r.signedBy === 'holder' ? '持有人钱包 / holder wallet' : '持有人授权的密钥 / holder-authorized key'}`);
  console.error(`  文件 / file: ${r.manifest.name}  ${r.manifest.contentType}  ${r.manifest.size} bytes  manifest ${r.manifestHash.slice(0, 12)}…`);
  console.error(`  一致的节点 / agreeing nodes: ${r.servers.join(', ')}${r.behind.length ? `；落后 / behind: ${r.behind.join(', ')}` : ''}`);
  for (const m of r.marks) console.error(`  ⚠ ${m}`);
  if (out) { writeFileSync(out, r.bytes); console.error(`  → 已保存 / saved to ${out}`); }
  else if (/^(text\/|application\/json)/.test(r.manifest.contentType)) process.stdout.write(`\n${new TextDecoder().decode(r.bytes)}\n`);
  else console.error('  （二进制内容，用 --out 保存 / binary content, use --out）');
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exit(1);
}
