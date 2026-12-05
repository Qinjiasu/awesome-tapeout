// 离线自测：用内存里的假节点，核对「发布新版本 → 读到最新 → 恶意节点无效」整条链路。
// Offline self-test with in-memory fake nodes: publish → read latest → malicious nodes are ignored.
import assert from 'node:assert/strict';
import {
  planPublicFile, makePointer, signPointer, publishPointer, walletAuth, keyWallet,
  normalizeCircuitInput, newPrivateKey, addressOf,
} from '@taperelay/client';
import { readLatest } from '../lib/latest.mjs';

let n = 0;
const ok = (name) => console.log(`✓ ${++n}. ${name}`);
const account = normalizeCircuitInput('1.2.0');
const holderKey = newPrivateKey();
const holder = addressOf(holderKey);
const auth = walletAuth(keyWallet(holderKey), account);
const SERVERS = ['a.example:4246', 'b.example:4246', 'c.example:4246'];

// ---- 假节点 / fake nodes ----
const objects = new Map();                         // 内容寻址，所有节点共用 / content-addressed, shared
const pointers = Object.fromEntries(SERVERS.map((s) => [s, new Map()]));
const err = (code) => Object.assign(new Error(code), { code });
const client = {
  async getObject(_server, sha) { if (!objects.has(sha)) throw err('not-found'); return objects.get(sha); },
  async getPointer(server, acct, name) {
    const v = pointers[server].get(`${acct}/${name}`);
    if (!v) throw err('not-found');
    return JSON.parse(v);
  },
  async putPointer(server, _auth, acct, name, body) {
    const text = new TextDecoder().decode(body);
    const key = `${acct}/${name}`;
    const old = pointers[server].get(key);
    if (old && JSON.parse(old).pointer.version >= JSON.parse(text).pointer.version) throw err('pointer-not-newer');
    pointers[server].set(key, text);
  },
};

async function upload(text, name = 'status.md') {
  const bytes = new TextEncoder().encode(text);
  const plan = await planPublicFile(bytes, { name, contentType: 'text/markdown; charset=utf-8', withManifest: true });
  plan.chunkHashes.forEach((h, i) => objects.set(h, bytes.subarray(i * 1048576, (i + 1) * 1048576)));
  for (const o of [...plan.indexObjects, plan.manifestObject]) objects.set(o.sha256, o.bytes);
  return plan.manifestObject.sha256;
}
async function publish(target, servers, { previous = 0, now, signer = auth } = {}) {
  const p = makePointer({ account, name: 'status', target, previous, now });
  return publishPointer(client, servers, signer, await signPointer(signer, p));
}
const read = (opts = {}) => readLatest({ circuit: '1.2.0', name: 'status', client, servers: SERVERS, holder, kernel: {}, ...opts });
const t0 = Math.floor(Date.now() / 1000);

// 1. 没发布过 / nothing yet
await assert.rejects(read(), (e) => e.code === 'not-found');
ok('unpublished name reports not-found');

// 2. 发布 v1 到三台，读回内容 / publish v1 to all three and read it back
const m1 = await upload('# 服务状态\n✅ 一切正常 / all good');
const r1 = await publish(m1, SERVERS, { now: t0 });
assert.deepEqual(r1.stored, SERVERS);
let got = await read();
assert.equal(new TextDecoder().decode(got.bytes), '# 服务状态\n✅ 一切正常 / all good');
assert.equal(got.signedBy, 'holder');
ok('v1 published and read back');

// 3. 同名换内容：v2 只写到两台，读的人仍拿到 v2 / v2 reaches only two nodes; readers still get v2
const m2 = await upload('# 服务状态\n⚠️ 维护中 / maintenance');
await publish(m2, SERVERS.slice(0, 2), { previous: got.pointer.version, now: t0 });
got = await read();
assert.match(new TextDecoder().decode(got.bytes), /维护中/);
assert.ok(got.pointer.version > t0 - 1);
assert.deepEqual(got.behind, ['c.example:4246']);
ok('newest version wins, stale node reported as behind');

// 4. 旧版本号写不进去 / an older version is refused
const r4 = await publish(m1, SERVERS, { previous: 0, now: t0 - 100 });
assert.equal(r4.newer.length, 3);
ok('older version refused by nodes that have newer');

// 5. 恶意节点塞一条别人签的「更新版本」，被忽略 / a node serving a forged higher version is ignored
const evilKey = newPrivateKey();
const evil = walletAuth(keyWallet(evilKey), account);
const m3 = await upload('# 被黑了 / hacked');
const forged = await signPointer(evil, makePointer({ account, name: 'status', target: m3, previous: got.pointer.version, now: t0 + 10 }));
pointers['b.example:4246'].set(`${account}/status`, forged.body);
got = await read();
assert.match(new TextDecoder().decode(got.bytes), /维护中/);
ok('forged pointer from a malicious node rejected');

// 6. 节点把指针里的 target 改了，签名核对不过 / a node rewriting the target is caught
const tampered = JSON.parse(pointers['a.example:4246'].get(`${account}/status`));
tampered.pointer.target = `0x${m1}`;
pointers['a.example:4246'].set(`${account}/status`, JSON.stringify(tampered));
got = await read();
assert.deepEqual(got.servers, ['c.example:4246']);            // 只剩 c 那条真的（v1）/ only c's genuine v1 verifies
assert.match(new TextDecoder().decode(got.bytes), /一切正常/);
ok('tampered pointer rejected, falls back to the newest verified one');

// 7. 电路转让后旧持有人签的指针失效 / after a transfer, the old holder's pointers stop verifying
pointers['a.example:4246'].delete(`${account}/status`);
await publish(m2, ['a.example:4246'], { previous: t0 + 20, now: t0 + 30 });
await assert.rejects(read({ holder: addressOf(newPrivateKey()) }), (e) => e.code === 'unverifiable');
ok('pointer from a former holder is unverifiable');

console.log(`\n全部通过 / all ${n} checks passed`);
