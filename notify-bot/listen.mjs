#!/usr/bin/env node
// 订阅者：建自己的身份、批准机器人发消息、实时接收并在本地核对、解密。
// Subscriber: create an identity, allow the bot, then receive, verify and decrypt notices live.
//
//   node listen.mjs                     # 打印自己的地址并开始收 / print your address and listen
//   node listen.mjs --allow <机器人地址>  # 先批准机器人（只要一次）/ allow the bot first (once)
import { updateSenders, listSenders, subscribeNotices, isSelfAccount } from '@taperelay/client';
import { loadOrCreateIdentity, ensurePublishedKey, nowSec, normalizeAddress } from './lib/identity.mjs';

const DATA = process.env.DATA_DIR || '.data';
const id = loadOrCreateIdentity(`${DATA}/listener-identity.json`);
await ensurePublishedKey(id);
console.log(`我的地址 / my address:\n  ${id.account}\n（把它加进机器人的 subscribers.txt / add it to the bot's subscribers.txt）\n`);

const i = process.argv.indexOf('--allow');
if (i > 0) {
  const who = normalizeAddress(process.argv[i + 1]);
  if (!isSelfAccount(who)) { console.error('--allow 后面要跟 key:0x…@host:port 形式的地址'); process.exit(2); }
  await updateSenders(fetch, id.auth, { allow: [who], now: nowSec() });
  console.log(`✓ 已批准 / allowed ${who}`);
}

try {
  const { items = [] } = await listSenders(fetch, id.auth, { state: 'pending', now: nowSec() });
  if (items.length) console.log(`ℹ 有 ${items.length} 个陌生人在等批准 / pending senders:`, items.map((x) => x.account ?? x).join(', '));
} catch { /* 不影响接收 / not essential */ }

console.log('📡 等消息中…（Ctrl+C 退出）/ listening… (Ctrl+C to quit)\n');
const seen = new Set();
const stop = subscribeNotices(fetch, id.auth, {
  keyPair: id.keyPair,                       // 收到就在本机核对签名并解密 / verified and decrypted locally
  now: nowSec,
  onNotice: (n) => {
    if (seen.has(n.id)) return;               // 重连时可能重复推，按 id 去重 / dedupe across reconnects
    seen.add(n.id);
    console.log(`── ${new Date(n.createdAt * 1000).toLocaleString()}  from ${n.from}\n${n.text ?? `(${n.message.length} bytes binary)`}\n`);
  },
  onError: (e) => console.warn(`⚠ ${e.message ?? e}（会自动重连 / will reconnect）`),
});
process.on('SIGINT', () => { stop(); process.exit(0); });
