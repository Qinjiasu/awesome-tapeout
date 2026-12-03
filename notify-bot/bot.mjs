#!/usr/bin/env node
// TapeRelay 链上事件通知机器人：盯住 X Layer 上一个合约的事件，用免费消息层把加密通知推给订阅者。
// TapeRelay on-chain notify bot: watch a contract on X Layer and push encrypted notices to subscribers.
//
//   node bot.mjs whoami                 # 建身份、公开加密公钥，打印机器人地址 / create identity, print bot address
//   node bot.mjs send <地址> "文字"      # 发一条试试 / send one test message
//   node bot.mjs watch                  # 开始盯链 / start watching (config in .env, subscribers in subscribers.txt)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { isSelfAccount } from '@taperelay/client';
import { loadOrCreateIdentity, ensurePublishedKey, normalizeAddress } from './lib/identity.mjs';
import { sendText, createKeyCache } from './lib/notify.mjs';
import { createRpc, watchLogs, formatLog, TRANSFER_TOPIC, XLAYER_RPCS } from './lib/chain.mjs';

const DATA = process.env.DATA_DIR || '.data';
const ID_FILE = `${DATA}/bot-identity.json`;
const STATE_FILE = `${DATA}/state.json`;
const SUBS_FILE = process.env.SUBSCRIBERS_FILE || 'subscribers.txt';

async function boot() {
  const id = loadOrCreateIdentity(ID_FILE);
  const status = await ensurePublishedKey(id);
  if (id.created) console.log(`✓ 新身份已保存到 / new identity saved to ${ID_FILE}（备份好，丢了身份就没了 / back it up）`);
  if (status === 'published') console.log('✓ 加密公钥已公开 / encryption key published');
  return id;
}

function readSubscribers() {
  if (!existsSync(SUBS_FILE)) return [];
  const list = readFileSync(SUBS_FILE, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#')).map(normalizeAddress);
  const bad = list.filter((s) => !isSelfAccount(s));
  if (bad.length) console.warn(`⚠ 跳过写法不对的地址 / skipping malformed addresses: ${bad.join(', ')}`);
  return list.filter((s) => isSelfAccount(s));
}

const loadState = () => (existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : {});
function saveState(s) { mkdirSync(DATA, { recursive: true }); writeFileSync(STATE_FILE, JSON.stringify(s) + '\n'); }

async function broadcast(id, text, keyOf) {
  const subs = readSubscribers();                       // 每次重读，改名单不用重启 / re-read so edits apply live
  const results = await Promise.allSettled(subs.map((to) => sendText(id, to, text, { keyOf })));
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') console.log(`  → ${subs[i]} ✓`);
    else console.warn(`  → ${subs[i]} ✗ ${r.reason?.message ?? r.reason}`);
  });
}

const [cmd = 'help', ...args] = process.argv.slice(2);

if (cmd === 'whoami') {
  const id = await boot();
  console.log(`\n机器人地址 / bot address:\n  ${id.account}\n\n订阅者要先批准这个地址才收得到：node listen.mjs --allow ${id.account}`);
} else if (cmd === 'send') {
  const [rawTo, ...rest] = args;
  const to = rawTo && normalizeAddress(rawTo);
  if (!to || !rest.length) { console.error('用法 / usage: node bot.mjs send <key:0x…@host:port> "text"'); process.exit(2); }
  const id = await boot();
  const r = await sendText(id, to, rest.join(' '));
  console.log(`✓ 已交给节点 / submitted to ${r.server}，id ${r.id}`);
} else if (cmd === 'watch') {
  const address = process.env.WATCH_ADDRESS;
  if (!address) { console.error('先在 .env 里写 WATCH_ADDRESS（要盯的合约地址）/ set WATCH_ADDRESS in .env'); process.exit(2); }
  const topic0 = process.env.WATCH_TOPIC0 || TRANSFER_TOPIC;
  const label = process.env.WATCH_LABEL || 'X Layer 合约事件';
  const rpcs = process.env.XLAYER_RPC ? process.env.XLAYER_RPC.split(',') : XLAYER_RPCS;
  const id = await boot();
  const keyOf = createKeyCache();
  const state = loadState();
  const fromBlock = state.address === address && state.topic0 === topic0 && Number.isSafeInteger(state.next) ? state.next
    : process.env.FROM_BLOCK ? Number(process.env.FROM_BLOCK) : null;
  console.log(`👀 盯着 / watching ${address}（topic0 ${topic0.slice(0, 10)}…），订阅者 / subscribers: ${readSubscribers().length}`);
  console.log(`   机器人 / bot: ${id.account}`);
  watchLogs({
    rpc: createRpc(rpcs), address, topics: [topic0], fromBlock,
    intervalMs: Number(process.env.POLL_MS || 5000),
    onLog: async (log) => { console.log(`• block ${parseInt(log.blockNumber, 16)} tx ${log.transactionHash}`); await broadcast(id, formatLog(log, { label }), keyOf); },
    onProgress: (next) => saveState({ address, topic0, next }),
    onError: (e) => console.warn(`⚠ ${e.message ?? e}（稍后重试 / retrying）`),
  });
} else {
  console.log(`用法 / usage:
  node bot.mjs whoami               打印机器人地址 / print bot address
  node bot.mjs send <地址> "文字"    发一条测试消息 / send a test message
  node bot.mjs watch                盯链并推送 / watch the chain and push notices`);
}
