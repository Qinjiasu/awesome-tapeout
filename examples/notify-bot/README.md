# notify-bot · 链上事件加密通知机器人

盯住 X Layer 上的一个合约，有事件就用 TapeRelay **免费消息层**把**端到端加密**的通知推给订阅者。

- **不要电路、不要钱包、不付 gas**：免费层的身份就是一把本地私钥，开身份不花钱。
- **节点看不到内容**：消息在发件端加密，只有收件人（和发件人自己）打得开。
- **不信任节点**：收件端在本机核对签名，节点改一个字节或冒充发件人都会被拒收。
- **零第三方依赖**：只用 `@taperelay/client` 和 Node 自带的 `fetch`。

适合拿来改成：DAO 提案提醒、NFT 成交通知、大额转账告警、合约 owner 变更告警……

## 快速开始

需要 Node.js ≥ 22.12。

```bash
npm install
npm test                      # 离线自测（不联网）
cp .env.example .env          # 填 WATCH_ADDRESS
```

**1. 订阅者**（另一个终端，或另一台电脑）：

```bash
npm run listen                # 打印「我的地址」，复制下来
```

**2. 机器人**：

```bash
npm run whoami                # 打印机器人地址
cp subscribers.example.txt subscribers.txt   # 把订阅者地址加进去
```

**3. 订阅者批准机器人**（免费层反垃圾：收件人不批准就收不到）：

```bash
npm run listen -- --allow key:0x…@relay1.taperelay.com:4246
```

**4. 发一条试试，然后开始盯链**：

```bash
npm run send -- key:0x订阅者…@relay1.taperelay.com:4246 "你好，TapeRelay"
npm run watch
```

订阅者终端会实时打印解密后的通知。

## 怎么工作

```
X Layer ──eth_getLogs──▶ bot.mjs ──加密+签名──▶ 机器人的节点 ──转发──▶ 订阅者的节点 ──SSE 推送──▶ listen.mjs（核对+解密）
```

| 步骤 | SDK 函数 |
|---|---|
| 开身份 | `newSelfIdentity`、`selfAuth`、`generateKeyPair` |
| 公开加密公钥 / 取对方公钥 | `publishSelfKey` / `fetchSelfKey` |
| 加密、签名、交给节点 | `makeSelfNotice` → `signSelfNotice` → `submitSelfNotice` |
| 批准发件人 | `updateSenders({ allow })` |
| 实时接收（自动重连、本机核对解密） | `subscribeNotices({ keyPair })` |

代码分三块，可以单独拿走用：

- `lib/identity.mjs`：身份文件的建立、读回、公开公钥
- `lib/notify.mjs`：给任意用户身份发一条加密文字（`sendText`）
- `lib/chain.mjs`：不依赖 ethers/viem 的 X Layer 日志轮询

## 注意

- `.data/` 里是机器人和订阅者的私钥，**不要提交、要备份**（已写进 `.gitignore`）。
- 一条消息加密后最多 4 KiB（原文约 2,800 字节），超长会被截断。
- 身份绑定背书节点：`TAPERELAY_HOST` 换了就是新身份。
- 进度存在 `.data/state.json`，重启从上次的区块接着读，不重复推送。

---

## English

Watch a contract on X Layer and push **end-to-end encrypted** notices to subscribers over TapeRelay's **free messaging layer** — no circuit, no wallet, no gas. Recipients verify signatures and decrypt locally, so relay nodes can neither read nor forge messages.

```bash
npm install && npm test
cp .env.example .env                 # set WATCH_ADDRESS
npm run listen                       # subscriber: prints its address
npm run whoami                       # bot: prints its address; add subscribers to subscribers.txt
npm run listen -- --allow <bot>      # subscriber allows the bot (once)
npm run send -- <subscriber> "hi"    # one-off test
npm run watch                        # start watching
```

Reusable pieces: `lib/identity.mjs` (identity file + key publishing), `lib/notify.mjs` (`sendText` to any user identity), `lib/chain.mjs` (dependency-free log polling). Keep `.data/` secret and backed up.

License: MIT
