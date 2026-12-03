// 极简的 X Layer 事件轮询（只用 fetch + JSON-RPC，不引第三方库）。
// Minimal X Layer log polling with plain fetch + JSON-RPC, no extra dependencies.

export const XLAYER_RPCS = ['https://rpc.xlayer.tech', 'https://xlayerrpc.okx.com', 'https://xlayer.drpc.org'];
export const EXPLORER_TX = 'https://www.oklink.com/xlayer/tx/';
/** ERC-20 / ERC-721 Transfer(address,address,uint256) */
export const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

export function createRpc(urls = XLAYER_RPCS, { http = fetch } = {}) {
  let id = 0;
  return async function call(method, params = []) {
    let last;
    for (const url of urls) {
      try {
        const res = await http(url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
        });
        const j = await res.json();
        if (j.error) throw new Error(`${method}: ${j.error.message ?? JSON.stringify(j.error)}`);
        return j.result;
      } catch (e) { last = e; }
    }
    throw last ?? new Error(`${method}: no RPC reachable`);
  };
}

const short = (h) => (typeof h === 'string' && h.length > 14 ? `${h.slice(0, 8)}…${h.slice(-6)}` : h);
const topicAddr = (t) => (typeof t === 'string' && t.length === 66 ? `0x${t.slice(26)}` : null);

/** 把一条日志写成人能读的通知文字。Turn a log into human-readable notice text. */
export function formatLog(log, { label = '合约事件 / Contract event' } = {}) {
  const block = parseInt(log.blockNumber, 16);
  const lines = [`🔔 ${label}`, `区块 / Block: ${block}`, `合约 / Contract: ${log.address}`];
  if (log.topics?.[0] === TRANSFER_TOPIC && log.topics.length >= 3) {
    lines.push(`Transfer: ${short(topicAddr(log.topics[1]))} → ${short(topicAddr(log.topics[2]))}`);
    if (log.topics.length === 4) lines.push(`Token ID: ${BigInt(log.topics[3]).toString()}`);
    else if (log.data && log.data !== '0x') lines.push(`Amount (raw): ${BigInt(log.data).toString()}`);
  } else {
    lines.push(`Topic0: ${short(log.topics?.[0] ?? '-')}`);
  }
  lines.push(`${EXPLORER_TX}${log.transactionHash}`);
  return lines.join('\n');
}

/**
 * 轮询新日志，每条调 onLog。返回 stop()。
 * Poll for new logs and call onLog for each. Returns stop().
 */
export function watchLogs({ rpc, address, topics = [], fromBlock = null, intervalMs = 5000, maxRange = 100, onLog, onError = console.error, onProgress = () => {} }) {
  let stopped = false;
  let next = fromBlock;
  (async () => {
    while (!stopped) {
      try {
        const latest = parseInt(await rpc('eth_blockNumber'), 16);
        if (next === null) next = latest;                       // 默认从现在开始，不补历史 / start from now
        while (!stopped && next <= latest) {
          const to = Math.min(latest, next + maxRange - 1);
          const logs = await rpc('eth_getLogs', [{
            address, topics: topics.length ? topics : undefined,
            fromBlock: `0x${next.toString(16)}`, toBlock: `0x${to.toString(16)}`,
          }]);
          for (const log of logs) if (!log.removed) await onLog(log);
          next = to + 1;
          onProgress(next);
        }
      } catch (e) { onError(e); }
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  })();
  return () => { stopped = true; };
}
