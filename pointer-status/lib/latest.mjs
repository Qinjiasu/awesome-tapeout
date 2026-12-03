// 读一个签名指针指向的最新内容（浏览器和 Node.js 通用）。
// Read the latest content behind a signed pointer (works in browsers and Node.js).
//
// 一个指针 = 「电路 1.2.0 的名字 status，现在指向清单 X」。名字不变，持有人可以随时把它换到新内容。
// 读的人向这枚电路的每台节点都问，在本机核对签名者是此刻的链上持有人，取版号最大的——
// 一台节点藏起最新版本、或者伪造一条，都没用。
import {
  createClient, createKernel, serversOf, chainOf, normalizeCircuitInput,
  readPointer, readObject, readFile, parseManifest, MAX_MANIFEST,
} from '@taperelay/client';

/** 电路此刻的持有人（读链）。The circuit's current holder, read from chain. */
export async function holderOf(kernel, account) {
  const r = await kernel.resolve(account, { chainId: chainOf(account) });
  if (!r?.holder) throw Object.assign(new Error(`读不到 ${account} 的持有人（状态 ${r?.status ?? '?'}）/ cannot read holder`), { code: 'no-holder' });
  return r.holder;
}

/** 只读指针本身。Read and verify just the pointer. */
export async function readLatestPointer({ circuit, name, kernel, client, servers, holder }) {
  const account = normalizeCircuitInput(circuit) ?? circuit;
  kernel ??= createKernel();
  client ??= createClient();
  servers ??= await serversOf(kernel, account);
  holder ??= await holderOf(kernel, account);
  const r = await readPointer(client, servers, { account, name, holder });
  return { ...r, account, servers: r.servers ?? [], asked: servers, client };
}

/**
 * 读指针，再按指针读回文件（逐块核对 SHA-256）。
 * Read the pointer, then the file it points to (every chunk verified by SHA-256).
 * 返回 / returns { pointer, signedBy, marks, servers, manifestHash, manifest, bytes }
 */
export async function readLatest(opts) {
  const p = await readLatestPointer(opts);
  if (!p.ok) {
    const why = { 'not-found': '这个名字还没有发布过 / not published yet', unverifiable: '节点给的指针都核对不过 / no pointer verified', unreachable: '一台节点都没连上 / no node reachable' }[p.reason] ?? p.reason;
    throw Object.assign(new Error(`${p.account} / ${opts.name}：${why}`), { code: p.reason, detail: p });
  }
  if (p.pointer.kind !== 'manifest') throw Object.assign(new Error(`不认识的指针类型 / unsupported kind: ${p.pointer.kind}`), { code: 'bad-kind' });
  const manifestHash = p.pointer.target.slice(2);
  const from = [...p.servers, ...p.asked.filter((s) => !p.servers.includes(s))];
  const mBytes = await readObject(p.client, from, manifestHash, { maxBytes: MAX_MANIFEST });
  const manifest = parseManifest(new TextDecoder('utf-8', { fatal: true }).decode(mBytes));
  const bytes = manifest.size > 0 ? await readFile(p.client, from, manifest) : new Uint8Array();
  return { pointer: p.pointer, signedBy: p.signedBy, marks: p.marks, conflict: p.conflict, servers: p.servers, behind: p.behind, manifestHash, manifest, bytes };
}
