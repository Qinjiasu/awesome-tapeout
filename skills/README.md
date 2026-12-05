# AI Skills

给 AI 用的 TapeOut 生态技能包。装上以后，Claude、ChatGPT 等会先判断你想做什么，推荐合适的现成项目或示例，告诉你怎么装、怎么改；没有现成的，再按 SDK 写代码，并避开已知的坑。

Agent skills for the TapeOut ecosystem. Once installed, Claude, ChatGPT and other tools that support the Agent Skills
format pick the right existing project or example for your goal, show how to install and adapt it, and fall back to
the SDK with known pitfalls in mind.

## tapeout

| 文件 | 内容 |
|---|---|
| [SKILL.md](tapeout/SKILL.md) | 入口：按需求选路线、先跑通再改、密钥与费用、交付前检查 |
| [references/ecosystem.md](tapeout/references/ecosystem.md) | OpenYouTape、Spool、TapeKit、TapeAPI：做什么、什么时候选、怎么装 |
| [references/examples.md](tapeout/references/examples.md) | notify-bot、pointer-status、video-share：怎么跑、改哪几个文件 |
| [references/sdk.md](tapeout/references/sdk.md) | 从零写：密钥、文件、加密分享、播放器、免费消息、签名指针 |
| [references/setup.md](tapeout/references/setup.md) | 电路、开发者密钥、权限、`.env` 安全 |
| [references/pitfalls.md](tapeout/references/pitfalls.md) | 踩过的坑 |
| [scripts/get-example.sh](tapeout/scripts/get-example.sh) | 只拉某一个示例：`bash get-example.sh pointer-status my-app` |

## 安装 / Install

先把 `skills/tapeout` 文件夹打成 zip（或在 [Releases](https://github.com/spongemochi/awesome-tapeout/releases) 下载 `tapeout.skill`）。
Zip the `skills/tapeout` folder (or download `tapeout.skill` from Releases).

- **Claude（网页 / 桌面）**：设置里的 Skills 页面，上传压缩包。Upload the zip on the Skills page in Settings.
- **Claude Code**：`cp -R skills/tapeout ~/.claude/skills/`
- **ChatGPT**：侧边栏 Plugins → Skills → Add → Upload from your computer。
- **其他支持 Agent Skills 格式的工具**：按各自说明导入同一个文件夹。Other Agent Skills tools: import the same folder.

装好后直接说需求就行，例如：
Then just describe what you want, for example:

- 「我想做一个视频站，观众不用钱包就能看」
- 「用 restic 把服务器备份到 X Layer」
- 「合约 owner 一变就给我发加密通知」
- 「我想在一个固定地址放 NFT 元数据目录，能更新但别人改不了」

## 版本 / Version

基于 `@taperelay/client@0.1.0-test.132`（2026-12）。TapeRelay 还在测试期，SDK 更新后这里会跟着更新。
Written against `@taperelay/client@0.1.0-test.132` (December 2026).
