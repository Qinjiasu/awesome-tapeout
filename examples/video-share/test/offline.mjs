// 离线自测：不连节点。核对「挪目录 → 加密 → 链接 → 按需读、逐块核对解密」整条链路。
// Offline self-test, no network: faststart → encrypt → link → ranged, verified, decrypted reads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { openEncryptedFileWithKey, parseShareLink, chunkedReader, sha256Hex, ENCRYPTED_CHUNK } from '@taperelay/client';
import { prepareVideo, linkFor, selfKeyFromSecret, contentTypeFor } from '../lib/prepare.mjs';

let n = 0;
const ok = (name) => console.log(`✓ ${++n}. ${name}`);
const circuit = '1.2.0';
const selfKey = selfKeyFromSecret(randomBytes(32).toString('hex'));
const topBoxes = (b) => { const out = []; for (let p = 0; p < b.length;) { const v = new DataView(b.buffer, b.byteOffset + p); const s = v.getUint32(0); out.push(String.fromCharCode(...b.subarray(p + 4, p + 8))); p += s; } return out; };

/** 内存里的假节点：按内容哈希存对象，读的时候和真客户端一样核对哈希。Fake node: content-addressed, verifies hashes like the real client. */
async function fakeNode(plan) {
  const objects = new Map();
  for (let i = 0; i < plan.chunkHashes.length; i++) objects.set(plan.chunkHashes[i], await plan.chunkBytes(i));
  for (const o of [...plan.indexObjects, plan.envelope]) objects.set(o.sha256, o.bytes);
  const client = {
    async getObject(_server, sha) {
      const b = objects.get(sha);
      if (!b) throw Object.assign(new Error('not-found'), { code: 'not-found' });
      if (sha256Hex(b) !== sha) throw Object.assign(new Error('hash-mismatch'), { code: 'hash-mismatch' });
      return b;
    },
  };
  return { client, objects };
}

// 1. moov 在末尾的 MP4，挪到开头 / moov at the end gets moved to the front
const mp4 = new Uint8Array(readFileSync(new URL('./fixtures/moov-at-end.mp4', import.meta.url)));
// 只看 moov 和 mdat 的先后：系统或软件可能往文件里加别的盒子（例如 C2PA 内容凭证的 uuid）
// Only the moov/mdat order matters; tools may insert other boxes (e.g. a C2PA uuid box)
assert.ok(topBoxes(mp4).indexOf('moov') > topBoxes(mp4).indexOf('mdat'));
const v = await prepareVideo(mp4, { name: 'clip.mp4', circuit, selfKey });
assert.equal(v.moved, true);
assert.ok(topBoxes(v.data).indexOf('moov') < topBoxes(v.data).indexOf('mdat'));
assert.equal(v.data.length, mp4.length);
ok('faststart moves moov before mdat (same size)');

// 2. 分享链接能解析回同一个文件和钥匙 / share link round-trips
const link = linkFor({ base: 'https://player.example.com', circuit, plan: v.plan, servers: ['relay1.taperelay.com:4246'] });
const parsed = parseShareLink(link);
assert.equal(parsed.envelope, v.plan.envelope.sha256);
assert.deepEqual([...parsed.fileKey], [...v.plan.fileKey]);
assert.deepEqual(parsed.servers, ['relay1.taperelay.com:4246']);
assert.match(link, /^https:\/\/player\.example\.com\/f\/1\.2\.0\.tape\/[0-9a-f]{64}#k=/);
ok('share link round-trips (key only after #)');

// 3. 用链接里的钥匙读回完整视频 / the key from the link decrypts the whole video
let node = await fakeNode(v.plan);
let f = await openEncryptedFileWithKey(node.client, ['a:1'], parsed.envelope, parsed.fileKey);
assert.equal(f.manifest.contentType, 'video/mp4');
assert.deepEqual(await f.read(), v.data);
f.close();
ok('decrypts back to the faststarted MP4');

// 4. 多块文件的任意区间读（拖动进度条就是这样读的）/ random ranged reads across chunks (how seeking works)
const big = randomBytes(Math.floor(3.5 * ENCRYPTED_CHUNK));
const b = await prepareVideo(new Uint8Array(big), { name: 'big.webm', circuit, selfKey });
node = await fakeNode(b.plan);
f = await openEncryptedFileWithKey(node.client, ['a:1'], b.plan.envelope.sha256, b.plan.fileKey);
const reader = chunkedReader(f);
for (const [a, e] of [[0, 10], [ENCRYPTED_CHUNK - 5, ENCRYPTED_CHUNK + 5], [2 * ENCRYPTED_CHUNK + 123, big.length], [17, 3 * ENCRYPTED_CHUNK]]) {
  assert.deepEqual(await reader.read(a, e), new Uint8Array(big.subarray(a, e)));
}
assert.ok(b.plan.chunkHashes.length === 4);
f.close();
ok('ranged reads across 4 encrypted chunks');

// 5. 节点只有密文：任何对象里都找不到原文 / nodes hold ciphertext only
const probe = Buffer.from(big.subarray(1000, 1064));
for (const bytes of node.objects.values()) assert.equal(Buffer.from(bytes).indexOf(probe), -1);
ok('stored objects contain no plaintext');

// 6. 钥匙不对打不开 / a wrong key is rejected
await assert.rejects(openEncryptedFileWithKey(node.client, ['a:1'], b.plan.envelope.sha256, new Uint8Array(randomBytes(32))), (e) => e.code === 'commitment-mismatch');
ok('wrong key rejected');

// 7. 节点改了一块，读到那里就报错，不给半截假内容 / a tampered chunk is refused
const h = b.plan.chunkHashes[1];
const bad = Uint8Array.from(node.objects.get(h)); bad[100] ^= 1;
node.objects.set(h, bad);
f = await openEncryptedFileWithKey(node.client, ['a:1'], b.plan.envelope.sha256, b.plan.fileKey);
assert.deepEqual(await f.read(0, 100), new Uint8Array(big.subarray(0, 100)));
await assert.rejects(f.read(ENCRYPTED_CHUNK + 10, ENCRYPTED_CHUNK + 20));
f.close();
ok('tampered chunk refused, untouched chunks still readable');

// 8. 类型 / content types
assert.equal(contentTypeFor('a.MOV'), 'video/quicktime');
assert.equal(contentTypeFor('a.webm'), 'video/webm');
ok('content types');

v.plan.dispose(); b.plan.dispose();
console.log(`\n全部通过 / all ${n} checks passed`);
