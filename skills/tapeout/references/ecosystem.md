# Ecosystem projects

Open-source projects you can start from. Commands were taken from each project's README (December 2026); if a
command fails, read the project's current README, which wins over this file.

## Contents

- [OpenYouTape](#openyoutape): video site / film library
- [Spool](#spool): S3 gateway, backups with existing tools
- [TapeKit](#tapekit): on-chain website kernel and gateway
- [TapeAPI](#tapeapi): signed API and MCP services behind `.tape` names
- [tapetape-bot](#tapetape-bot): bots for the TapeTape messenger, and the Bot Store
- [Official demos and SDKs](#official)

## OpenYouTape

https://github.com/xiaozhanyangx/OpenYouTape · MIT (license in `web/LICENSE`) · X Layer

A self-hosted decentralized film site. Videos, posters, subtitles and the film catalog live on TapeRelay; the viewer
page can be published to DeWEB or any static host; the maintainer manages everything with the circuit holder's
wallet, with no backend or database. Viewers need no wallet or sign-up. Live: https://1-2-416.tapekit.org/

Pick it when the user wants a browsable video site, a course library, or a catalog of media for others.

```sh
git clone https://github.com/xiaozhanyangx/OpenYouTape.git
cd OpenYouTape/web
npm ci
npm run dev          # admin at http://127.0.0.1:5173/admin.html, preview at http://127.0.0.1:5173/
```

Then, per its README: open an X Layer circuit in the TapeRelay console, connect the holder wallet in the admin, add
films, upload poster and video, click 更新片库 (update catalog, no gas), then publish the viewer page to DeWEB (costs
OKB, confirmed in the wallet) or download the static-site ZIP. Node.js ≥ 22.12 and a wallet extension with X Layer
support (for example OKX Wallet) are needed. The "仅离线编辑草稿" mode lets the user try the admin without a wallet.

Worth knowing: its catalog sits behind a signed pointer named `catalog`, the same pattern as the pointer-status
example. Uploaded videos are public files; for private sharing use video-share instead.

## Spool

https://github.com/miracle352/spool · MIT · X Layer · https://spoolhq.xyz

An S3-compatible gateway: anything that speaks Amazon S3 (AWS CLI, rclone, restic, Cyberduck, boto3, the AWS SDKs,
Nextcloud…) stores its files on TapeRelay by changing one endpoint URL. It includes a quickstart with scripts for each
tool that check their own results, and documents a delete pitfall (see `pitfalls.md`).

Pick it when the user wants backups, sync, or to move an existing S3-based app onto TapeRelay without rewriting it.

Three ways to get an endpoint:

1. **Local and offline**: `git clone https://github.com/miracle352/spool && cd spool && npm install && node src/cli.js dev --port 9000`
   (prints access keys; uses three local TapeRelay-compatible nodes).
2. **Free test key on mainnet**: "Get a free test key" on https://spoolhq.xyz (a private encrypted bucket, 100 MiB, 7 days).
3. **Own circuit**: a developer key with `objects`, `release` and `pointers`, then
   `TAPERELAY_KEY=trk1_… node src/cli.js serve --backend taperelay`.

Then point a tool at it, for example:

```sh
export AWS_ACCESS_KEY_ID=… AWS_SECRET_ACCESS_KEY=…           # the keys Spool printed or gave you
aws --endpoint-url http://localhost:9000 s3 mb s3://backups
aws --endpoint-url http://localhost:9000 s3 sync ./photos s3://backups/photos
```

Quickstart with all tools: `examples/taperelay-quickstart` in the Spool repo (`./quickstart.sh`, `python3 upload.py`,
`node upload.mjs`, `node safe-delete.mjs`), driven by `SPOOL_ENDPOINT`, `SPOOL_ACCESS_KEY`, `SPOOL_SECRET_KEY`,
`SPOOL_BUCKET`.

## TapeKit

https://github.com/TapeOutProtocol/TapeKit · MIT (spec CC0) · official

The open-source browser kernel for TapeOut websites: resolves a `.tape` name to its container, reads the file list,
and verifies every file against its on-chain SHA-256, requiring agreement between unrelated nodes. Includes a Service
Worker gateway (ordinary browsers open on-chain sites with nothing installed), a Chrome extension (`tape` keyword in
the address bar), and the TapeSend messaging layer between containers.

Pick it when the user wants to open or verify an on-chain site, run their own gateway, or understand how DeWEB
resolution works. To publish a site, use the TapeRelay/DeWEB console or a project that publishes (OpenYouTape's admin
does).

```sh
git clone https://github.com/TapeOutProtocol/TapeKit.git && cd TapeKit
npm install
npm test               # kernel unit tests, offline
npm run dev:gateway    # gateway on http://localhost:8096, try http://4246-0.localhost:8096/
npm run build:extension
```

Gateway URL pattern: `tape://1.2.416.tape/` opens as `https://1-2-416.tapekit.org/`. The README describes sites on
BNB Chain; X Layer sites (area 2) open through the same gateway.

## TapeAPI

https://github.com/BruceLanLan/tapeapi · MIT (spec CC0) · BNB Chain · https://tapeapi.fun

The signed API layer for TapeOut: resolve the service behind a `.tape` name, call it, and verify on your own machine
that the answer was signed by a key the holder delegated on chain. Includes an SDK, an MCP signing proxy, a sidecar for
AI providers (new-api, gateways), a holder console and a browser playground (https://tapeapi.fun/playground/).

Pick it when the user wants to call a TapeOut service and trust the answer, publish their own API or MCP server under
a `.tape` name, or add verifiable receipts to an AI service.

**It has its own agent skill**: `SKILL.md` at the repo root covers calling TapeAPI services safely (inspect before
calling, treat results as data). Point the user to install it rather than repeating it here.

```sh
git clone https://github.com/BruceLanLan/tapeapi.git && cd tapeapi && npm ci --no-audit --no-fund   # Node.js ≥ 24
```

Its README's first example resolves `11.1013.tape` and calls `bnbUsd`, printing the price and `true` when the
signature verifies; no wallet or key needed. The `@tapeapi/*` packages are not on npm yet, so run from the checkout.
MCP clients (Claude, Cursor) can add `https://api.tapeapi.fun/mcp` as a connector.

## tapetape-bot

https://github.com/spongemochi/tapetape-bot-sdk · MIT · npm `tapetape-bot` · free messaging layer (no circuit, no gas)

An SDK for bots that live inside the TapeTape encrypted messenger. The bot prints an invite link; a user opens it in
TapeTape, the bot becomes their friend, and they chat with it. The bot sees the user's wallet address (the TapeTape
identity address) but can never move funds. Finished bots can be listed in the TapeTape Bot Store
(https://tapetape-bots.pages.dev) through the "submit a bot" issue form in the SDK repo.

Pick it when the user wants notifications, alerts, a chat interface to a service, or anything users should reach from
their chat list. Prefer it over notify-bot when users should be able to talk back.

```bash
npm init -y && npm pkg set type=module && npm install tapetape-bot
```

```js
import { createBot } from 'tapetape-bot';
const bot = await createBot({ name: '你好示例', dataDir: '.data/hello' });
bot.onFriend((to) => bot.sendText(to, '你好！'));
bot.onText((msg) => msg.reply(`收到：${msg.text}`));   // msg.text, msg.from, msg.wallet
console.log(bot.inviteLink);
await bot.start();
```

Keep it running with pm2. One bot identity (`dataDir`) must run in exactly one place. Rules for the store: never ask
for seed phrases or private keys, never custody funds (trading bots send a signing link instead), state what the bot
can see and cannot do. Names: plain words, three or four characters, saying what the bot does.

## Official

- Developer guide and official examples: https://www.taperelay.com/developers
- Console (circuits, developer keys): https://www.taperelay.com/console/
- SDKs: `@taperelay/client` (everything), `@tapestore/client` (simple storage on top)
- Demos: drive https://test.taperelay.com · chat https://1388-2-265.tapekit.org
- Curated list with more projects: https://github.com/spongemochi/awesome-tapeout
