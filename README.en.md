# Awesome TapeOut [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

[简体中文](README.md) · English

> A curated list of open-source projects, examples, tools and tutorials for the TapeOut ecosystem (TapeRelay · DeWEB · X Layer).

Runnable examples, ready-to-use tools and known pitfalls, in one place.

**Inclusion bar**: open source, runs, explains how to use it. Want to add yours? See [CONTRIBUTING](CONTRIBUTING.md) and open a PR.

## Contents

- [Official](#official)
- [Apps](#apps)
- [Tools and gateways](#tools-and-gateways)
- [Examples and tutorials](#examples-and-tutorials)
- [AI skills](#ai-skills)
- [Pitfalls](#pitfalls)
- [Roadmap](#roadmap)

Legend: 🟢 tested on X Layer mainnet · 🔑 needs a circuit / developer key · 🆓 no circuit, free

## Official

- [TapeRelay](https://taperelay.com) - A decentralized file and message network with client-side verification.
- [Developer guide](https://taperelay.com/developers) - Quick start, official examples and the AI development handbook.
- [Console](https://taperelay.com/console/) - Create a circuit and developer keys.
- [`@taperelay/client`](https://www.npmjs.com/package/@taperelay/client) - Official SDK: upload, download, encryption, messaging, pointers, player.
- [`@tapestore/client`](https://www.npmjs.com/package/@tapestore/client) - Official storage wrapper: one-line upload, multi-node replicas and repair.
- [TapeOut Protocol](https://github.com/TapeOutProtocol) - The official TapeOut GitHub organization (TapeOut Labs).
  - [TapeKit](https://github.com/TapeOutProtocol/TapeKit) - Open-source browser engine: reads website data from chain, checks every byte against on-chain SHA-256, and opens the site without DNS or servers.
- [TapeOut Community Foundation](https://github.com/TapeOut-Foundation) - The TapeOut community foundation's GitHub organization. X: [@TapeOutCF](https://x.com/TapeOutCF)
- [TapeKit / DeWEB](https://tapekit.org/) - Publish websites to on-chain containers.
- [Drive demo](https://test.taperelay.com) · [Chat demo](https://1388-2-265.tapekit.org) - Official demos.

## Apps

- [OpenYouTape](https://github.com/xiaozhanyangx/OpenYouTape) - Open-source decentralized film site: library and videos on TapeRelay, viewer page publishable to DeWEB, no sign-up or wallet to watch. [Live](https://1-2-416.tapekit.org/) · by [@xiaozhanyangx](https://x.com/xiaozhanyangx) 🟢 🔑

## Tools and gateways

- [TapeAPI](https://github.com/BruceLanLan/tapeapi) - The signed API layer for TapeOut: resolve the service behind a `.tape` name, call it, and verify on your own machine that the answer was signed by that service; includes an SDK, an MCP signing proxy, an AI provider sidecar and a [playground](https://tapeapi.fun/playground/). Runs on BNB Chain mainnet. by [@BruceBlue](https://x.com/BruceBlue)
- [Spool](https://github.com/miracle352/spool) - S3-compatible gateway: point the AWS CLI, rclone, restic or any AWS SDK at it and files are stored on TapeRelay. Free test keys and a web console. [spoolhq.xyz](https://spoolhq.xyz) · by [@ThePythonBoy352](https://x.com/ThePythonBoy352) 🟢
- [tapetape-bot](https://github.com/spongemochi/tapetape-bot-sdk) - Open-source SDK for TapeTape messenger bots (`npm install tapetape-bot`): users add a bot with an invite link and chat with it; a bot takes about a dozen lines, and finished bots can be listed in the Bot Store. Uses the free messaging layer: no circuit, no gas. by [@spongemochi](https://x.com/spongemochi) 🟢 🆓

## Examples and tutorials

- [taperelay-quickstart](https://github.com/miracle352/spool/tree/main/examples/taperelay-quickstart) - Use TapeRelay from the AWS CLI, rclone, restic, Python and JavaScript, each script checking its own result; plus the shared-chunk delete pitfall and its fix. by [@ThePythonBoy352](https://x.com/ThePythonBoy352) 🟢
- [notify-bot](examples/notify-bot) - Watch X Layer contract events and push end-to-end encrypted notices over the free messaging layer. No circuit, wallet or gas. by [@spongemochi](https://x.com/spongemochi) 🟢 🆓
- [pointer-status](examples/pointer-status) - Signed pointers: a fixed address with updatable content, verified against the circuit's holder by the reader. Good for status pages, release manifests and metadata catalogs. by [@spongemochi](https://x.com/spongemochi) 🟢 🔑
- [video-share](examples/video-share) - Upload a video encrypted, get a share link that streams with seeking in any browser; embeddable player included. by [@spongemochi](https://x.com/spongemochi) 🟢 🔑
- [approval-guard](https://github.com/Qinjiasu/tape-sentinel/tree/main/examples/approval-guard) - Watch one wallet's ERC-20 approvals: a local allowance ledger plus end-to-end encrypted alerts for unlimited or oversized allowances; a revoked allowance leaves the ledger. No circuit, wallet or gas. by [@Qgg1688](https://x.com/Qgg1688) 🟢 🆓

## AI skills

- [tapeout](skills/) - An ecosystem skill for Claude, ChatGPT and other Agent Skills tools: recommends the right project or example for a goal, shows how to install and adapt it, and falls back to the SDK with known pitfalls in mind. by [@spongemochi](https://x.com/spongemochi)
- [tapeapi](https://github.com/BruceLanLan/tapeapi/blob/main/SKILL.md) - TapeAPI's own skill for calling signed `.tape` services safely. by [@BruceBlue](https://x.com/BruceBlue)

## Pitfalls

- **Doubled key prefix**: keys copied from the console already start with `trk1_`; don't add it again in `.env`.
- **Free-layer addresses need `key:`**: a user identity is `key:0x…@host:port`.
- **Deleting one file can lose another's data**: identical 1 MiB chunks are stored once per container. When calling `store.remove(manifest, { keep })`, list every file you still use in `keep`; with `keep: []`, files sharing those chunks disappear when retention ends. See [taperelay-quickstart](https://github.com/miracle352/spool/tree/main/examples/taperelay-quickstart).
- **The SDK changes during the test period**: listed projects note the SDK version they were tested with.

## Roadmap

- [x] An AI skill for the TapeOut ecosystem ([skills/tapeout](skills/))
- [ ] Examples in more languages (native Python, Go, Rust)
- [ ] Scenario tutorials: drive, chat, video site, on-chain alerts

## Running the examples

```bash
git clone https://github.com/spongemochi/awesome-tapeout.git
cd awesome-tapeout/examples/notify-bot      # or pointer-status, video-share
npm install && npm test                      # offline self-test
```

Node.js ≥ 22.12. Then follow each example's README.

## License

The list and the code under `examples/` are [MIT](LICENSE). Listed external projects keep their own licenses.
