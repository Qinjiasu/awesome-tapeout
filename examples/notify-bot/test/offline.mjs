// 离线自测：不连节点、不连链，核对加密、签名、篡改检测和日志格式。
// Offline self-test: no network. Checks sealing, signing, tamper detection and log formatting.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openSelfNotice, verifySelfNotice } from '@taperelay/client';
import { loadOrCreateIdentity, normalizeAddress } from '../lib/identity.mjs';
import { buildNotice, clip, MAX_TEXT_BYTES } from '../lib/notify.mjs';
import { formatLog, TRANSFER_TOPIC } from '../lib/chain.mjs';

const dir = mkdtempSync(join(tmpdir(), 'tr-notify-'));
const host = 'relay1.taperelay.com:4246';
const bot = loadOrCreateIdentity(join(dir, 'bot.json'), { host });
const alice = loadOrCreateIdentity(join(dir, 'alice.json'), { host });
const eve = loadOrCreateIdentity(join(dir, 'eve.json'), { host });
let n = 0;
const ok = (name) => console.log(`✓ ${++n}. ${name}`);

// 1. 身份文件能存能读回 / identity round-trips through the file
const again = loadOrCreateIdentity(join(dir, 'bot.json'), { host });
assert.equal(again.account, bot.account);
assert.match(bot.account, /^key:0x[0-9a-f]{40}@relay1\.taperelay\.com:4246$/);
ok('identity file round-trip');

// 2. 收件人能核对并解密 / recipient verifies and decrypts
const text = '🔔 测试通知 hello TapeRelay';
const signed = await buildNotice(bot, alice.account, text, alice.keyPair.publicKey);
const item = { id: signed.id, ...JSON.parse(signed.body) };
const opened = openSelfNotice(item, alice.keyPair, { me: alice.account });
assert.equal(opened.ok, true);
assert.equal(opened.text, text);
assert.equal(opened.from, bot.account);
ok('recipient decrypts');

// 3. 发件人自己也能打开（已发送）/ sender can reopen its own copy
assert.equal(openSelfNotice(item, bot.keyPair, { me: bot.account, as: 'sender' }).text, text);
ok('sender copy decrypts');

// 4. 第三方打不开 / a third party cannot open it
assert.equal(openSelfNotice(item, eve.keyPair).ok, false);
ok('third party cannot decrypt');

// 5. 节点改了一个字节就核对不过 / a tampering node is detected
const tampered = structuredClone(item);
tampered.notice.createdAt += 1;
assert.equal(verifySelfNotice(tampered).ok, false);
ok('tampering detected');

// 6. 冒充发件人核对不过 / forged sender rejected
const forged = structuredClone(item);
forged.notice.from = eve.account;
assert.equal(verifySelfNotice(forged).ok, false);
ok('forged sender rejected');

// 7. 超长文字被截断到上限内 / long text is clipped under the limit
const long = '链'.repeat(5000);
assert.ok(new TextEncoder().encode(clip(long)).length <= MAX_TEXT_BYTES);
await buildNotice(bot, alice.account, long, alice.keyPair.publicKey);
ok('long text clipped and still fits');

// 8. 日志格式 / log formatting
const s = formatLog({
  blockNumber: '0x10', address: '0xabc', transactionHash: '0x' + 'ab'.repeat(32), data: '0x0de0b6b3a7640000',
  topics: [TRANSFER_TOPIC, '0x' + '0'.repeat(24) + '1'.repeat(40), '0x' + '0'.repeat(24) + '2'.repeat(40)],
});
assert.match(s, /Block: 16/);
assert.match(s, /Amount \(raw\): 1000000000000000000/);
ok('log formatting');

// 9. 漏写 key: 自动补上 / missing key: prefix is added
assert.equal(normalizeAddress('0xAB' + 'c'.repeat(38) + '@relay1.taperelay.com:4246'), 'key:0xab' + 'c'.repeat(38) + '@relay1.taperelay.com:4246');
assert.equal(normalizeAddress(bot.account), bot.account);
ok('address normalization');

console.log(`\n全部通过 / all ${n} checks passed`);
