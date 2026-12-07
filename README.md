# Awesome TapeOut [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

简体中文 · [English](README.en.md)

> TapeOut 生态（TapeRelay · DeWEB · X Layer）的开源项目、示例、工具和教程精选。

在 TapeOut 上做应用，不用再到处找资料：能跑的示例、能直接用的工具、踩过的坑，都整理在这里。

**收录标准**：开源、能跑、写明怎么用。想加自己的项目？看 [贡献指南](CONTRIBUTING.md)，提一个 PR 就行。

## 目录

- [官方资源](#官方资源)
- [应用](#应用)
- [工具与网关](#工具与网关)
- [示例与教程](#示例与教程)
- [AI Skill](#ai-skill)
- [踩坑记录](#踩坑记录)
- [路线图](#路线图)

图例：🟢 已在 X Layer 主网实测 · 🔑 需要电路 / 开发者密钥 · 🆓 不需要电路，零成本

## 官方资源

- [TapeRelay 官网](https://taperelay.com) - 基于端侧验证的去中心化文件与消息传递网络。
- [开发者指南](https://taperelay.com/developers) - 快速开始、官方示例和 AI 开发手册。
- [控制台](https://taperelay.com/console/) - 创建电路、生成开发者密钥。
- [`@taperelay/client`](https://www.npmjs.com/package/@taperelay/client) - 官方客户端 SDK：上传、下载、加密、消息、指针、播放器。
- [`@tapestore/client`](https://www.npmjs.com/package/@tapestore/client) - 官方存储封装：一行上传，多节点副本与修复。
- [TapeOut Protocol](https://github.com/TapeOutProtocol) - TapeOut 官方 GitHub 组织（TapeOut Labs）。
  - [TapeKit](https://github.com/TapeOutProtocol/TapeKit) - 开源浏览器引擎：从链上读取网站数据，逐字节核对链上的 SHA-256，不靠 DNS 和服务器打开网站。
- [TapeOut Community Foundation](https://github.com/TapeOut-Foundation) - TapeOut 社区基金会的 GitHub 组织。X：[@TapeOutCF](https://x.com/TapeOutCF)
- [TapeKit / DeWEB](https://tapekit.org/) - 把网站发布到链上容器。
- [网盘 Demo](https://test.taperelay.com) · [聊天 Demo](https://1388-2-265.tapekit.org) - 官方演示站。

## 应用

- [OpenYouTape](https://github.com/xiaozhanyangx/OpenYouTape) - 开源去中心化影视网站：片库和视频存在 TapeRelay，观众页可发布到 DeWEB，打开即看，不用注册或连接钱包。[在线体验](https://1-2-416.tapekit.org/) · by [@xiaozhanyangx](https://x.com/xiaozhanyangx) 🟢 🔑

## 工具与网关

- [TapeAPI](https://github.com/BruceLanLan/tapeapi) - TapeOut 的签名 API 层：从链上读出 `.tape` 名字背后的服务并调用，在本机核对回答确实由该服务签名；含 SDK、MCP 签名代理、AI 服务旁路和[在线调试台](https://tapeapi.fun/playground/)。运行在 BNB Chain 主网。by [@BruceBlue](https://x.com/BruceBlue)
- [Spool](https://github.com/miracle352/spool) - S3 兼容网关：AWS CLI、rclone、restic、各语言 AWS SDK 改一个地址，就能把文件存进 TapeRelay。带免费测试密钥和在线控制台。[spoolhq.xyz](https://spoolhq.xyz) · by [@ThePythonBoy352](https://x.com/ThePythonBoy352) 🟢
- [tapetape-bot](https://github.com/spongemochi/tapetape-bot-sdk) - 给 TapeTape 加密聊天写 bot 的开源 SDK（`npm install tapetape-bot`）：用户点邀请链接加 bot 为好友，在聊天里和它对话；十几行代码就能写一个，写好可以申请上架 Bot 商城。走免费消息层，不要电路和 gas。by [@spongemochi](https://x.com/spongemochi) 🟢 🆓

## 示例与教程

- [taperelay-quickstart](https://github.com/miracle352/spool/tree/main/examples/taperelay-quickstart) - 用 AWS CLI、rclone、restic、Python、JavaScript 读写 TapeRelay，每个脚本都会自己核对结果；附「共享块删除」踩坑与修复。by [@ThePythonBoy352](https://x.com/ThePythonBoy352) 🟢
- [notify-bot](examples/notify-bot) - 盯住 X Layer 合约事件，用免费消息层推送端到端加密通知。不要电路、钱包和 gas。by [@spongemochi](https://x.com/spongemochi) 🟢 🆓
- [pointer-status](examples/pointer-status) - 签名指针：地址不变、内容可更新的页面，读者在本机核对持有人签名。适合状态页、版本清单、元数据目录。by [@spongemochi](https://x.com/spongemochi) 🟢 🔑
- [video-share](examples/video-share) - 视频加密上传，得到一条分享链接，任何浏览器打开边下边播、可拖动；附可嵌入的播放页。by [@spongemochi](https://x.com/spongemochi) 🟢 🔑
- [approval-guard](https://github.com/Qinjiasu/tape-sentinel/tree/main/examples/approval-guard) - 盯住一个钱包的 ERC-20 授权：本地额度账本 + 无限额度/大额授权的端到端加密告警，撤销即从账本消失。不要电路、钱包和 gas。by [@Qgg1688](https://x.com/Qgg1688) 🟢 🆓

## AI Skill

- [tapeout](skills/) - 给 Claude、ChatGPT 等用的生态技能包：按需求推荐现成项目和示例、教怎么装怎么改，没有现成的再按 SDK 写，并避开已知的坑。by [@spongemochi](https://x.com/spongemochi)
- [tapeapi](https://github.com/BruceLanLan/tapeapi/blob/main/SKILL.md) - TapeAPI 自带的技能：安全地调用 `.tape` 名字背后的签名服务。by [@BruceBlue](https://x.com/BruceBlue)

## 踩坑记录

- **开发者密钥前缀写重**：控制台复制的密钥本身以 `trk1_` 开头，写进 `.env` 时不要再加一次，否则 SDK 会报「密钥写法不对」。
- **免费层地址要带 `key:`**：用户身份的完整写法是 `key:0x…@节点:端口`，漏掉 `key:` 会被当成格式错误。
- **删一个文件，可能连带别的文件丢数据**：同一个容器里，相同的 1 MiB 块只存一份。用 `store.remove(manifest, { keep })` 删除时，要把仍在使用的文件都放进 `keep`；传 `keep: []` 的话，共享这些块的其他文件会在保留期结束后丢失。详见 [taperelay-quickstart 的说明与演示](https://github.com/miracle352/spool/tree/main/examples/taperelay-quickstart)。
- **测试期 SDK 接口会变**：收录的项目会注明测试过的 SDK 版本，升级前先看对应项目的说明。

## 路线图

- [x] TapeOut 生态 AI Skill（[skills/tapeout](skills/)）
- [ ] 更多语言的示例（Python 原生 SDK、Go、Rust）
- [ ] 按场景整理的教程：网盘、聊天、视频站、链上通知

## 示例怎么跑

`examples/` 下的每个示例都是独立的小项目：

```bash
git clone https://github.com/spongemochi/awesome-tapeout.git
cd awesome-tapeout/examples/notify-bot      # 或 pointer-status、video-share
npm install && npm test                      # 离线自测
```

然后照各自的 README 运行。需要 Node.js ≥ 22.12。

## 许可

清单内容和 `examples/` 下的代码都采用 [MIT](LICENSE) 协议。收录的外部项目以各自仓库的协议为准。
