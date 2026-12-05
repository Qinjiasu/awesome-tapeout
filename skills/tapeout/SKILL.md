---
name: tapeout
description: Build on the TapeOut ecosystem (TapeRelay, DeWEB/TapeKit, TapeAPI, X Layer) by starting from the right existing open-source project or example instead of from scratch. Use this whenever the user mentions TapeOut, TapeRelay, DeWEB, TapeKit, TapeAPI, TapeStore, Spool, OpenYouTape, a .tape name, a circuit (电路) like 1.2.168, a trk1_ developer key, @taperelay/client, or wants to store files, share encrypted video, send gas-free messages, publish an updatable record, host an on-chain website, or back up data on X Layer / BNB Chain in a decentralized way, even if they don't name the ecosystem. 中文触发：TapeOut、TapeRelay、DeWEB、链上网站、去中心化网盘、加密视频分享、免 gas 消息、电路、开发者密钥。
---

# TapeOut ecosystem guide

Help the user get a working TapeOut app as fast as possible. The ecosystem already has runnable open-source pieces
for most common goals, so the best answer is usually "start from this project, change these files", not new code.
Write from the SDK only when nothing fits, and then borrow from the examples.

Reply in the user's language. Many users are Chinese-speaking; the projects' docs are bilingual.

## The map (30 seconds)

- **Circuit / `.tape` name**: an ERC-721 "circuit" owns an on-chain container. Names look like `<#ID>.<processor>.tape`
  on BNB Chain (`4246.0.tape`) and `<#ID>.<area>.<processor>.tape` elsewhere; area 2 is X Layer (`1.2.416.tape`).
  The holder of the circuit is the only one who can publish for it, and transferring the circuit moves that power.
- **DeWEB + TapeKit**: websites stored byte-for-byte in the container and opened by the TapeKit kernel or a gateway
  such as `https://1-2-416.tapekit.org`. Good for pages, not big files.
- **TapeRelay**: off-chain relay nodes for big files and messages, verified on the client by SHA-256 and signatures.
  No gas per upload or message. SDKs: `@taperelay/client`, `@tapestore/client`.
- **TapeAPI**: signed API services behind `.tape` names (BNB Chain), callable and verifiable, including over MCP.

## Step 1: find the closest starting point

Match the user's goal, then open only the reference file you need.

| The user wants to… | Start from | Read |
|---|---|---|
| A video site / film library others can browse | **OpenYouTape** | `references/ecosystem.md` |
| Share one encrypted video or file by link, play in any browser | **video-share** example | `references/examples.md` |
| Back up / sync files with tools they already use (AWS CLI, rclone, restic, boto3, AWS SDK) | **Spool** + taperelay-quickstart | `references/ecosystem.md` |
| Alerts, notifications, chat, any high-volume messaging without gas | **notify-bot** example | `references/examples.md` |
| A fixed address whose content changes: status page, release/version manifest, metadata or file catalog, remote config | **pointer-status** example | `references/examples.md` |
| Open or host an on-chain website, a `tape://` link, a gateway | **TapeKit** | `references/ecosystem.md` |
| Call or publish a signed API / MCP service behind a `.tape` name | **TapeAPI** (it ships its own skill) | `references/ecosystem.md` |
| Something else, or deep customization | the SDK | `references/sdk.md` |

If two fit, say which you'd pick and why in one line, then go. If the goal is vague ("build something on TapeOut"),
ask one question about what the app should do, offering two or three of the rows above as choices.

## Step 2: get it running before changing it

1. Fetch the code. For our examples, `bash scripts/get-example.sh <notify-bot|pointer-status|video-share> [dir]` copies
   just that folder. For other projects, `git clone` the repo named in `references/ecosystem.md`.
2. `npm install` (or `npm ci` where the project has a lockfile and says so), then the project's offline test
   (`npm test` for our examples). A passing offline test proves the environment before any keys are involved.
3. Only then set up keys (`references/setup.md`) and run against mainnet.

Running first matters because most failures are environmental (Node version, a mistyped key), and they are much
easier to fix before you have also edited the code.

## Step 3: adapt

Change as little as possible: the reference files list which files to edit for each project. Reuse the libraries
the examples export (`sendText`, `readLatest`, `prepareVideo`) rather than rewriting their logic. When writing new
code, follow `references/sdk.md` and check it against `references/pitfalls.md`.

## Keys, wallets and money

- The user creates circuits and developer keys themselves in the console with their wallet. Explain the steps; do
  not ask them to paste a private key, seed phrase or `trk1_…` key into the chat. Keys go in a local `.env` that is
  git-ignored, because a leaked developer key lets anyone publish or delete as that circuit until it expires.
- Say up front when something costs OKB (opening a circuit, publishing a DeWEB site, paid storage), so there are no
  surprises. Uploads and messages themselves cost no gas.
- Give developer keys only the scopes the task needs (`references/setup.md`).

## Before saying it works

- Run the offline test, then the real command, and show the user the output that proves it (a stored-on list, a
  share link that plays, a decrypted message, a pointer that reads back).
- Walk `references/pitfalls.md` for anything that deletes data or handles keys.
- TapeRelay is in its test period and the SDK changes. Note the SDK version you used (`npm ls @taperelay/client`); if
  an API in this skill doesn't match the installed package, trust the package's README and source.

## More

- Curated list of projects: https://github.com/spongemochi/awesome-tapeout
- Official developer guide: https://www.taperelay.com/developers
