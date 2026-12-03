# video-share · 加密视频分享，打开链接边下边播

一条命令把视频传到 TapeRelay，得到一条分享链接。对方用任何普通浏览器打开就能**边下边播、随意拖动进度条**，不要钱包、不要插件、不付 gas。

- **端到端加密**：视频按 1 MiB 一块，用随机钥匙加密后才离开你的电脑。钥匙写在链接 `#` 后面，浏览器不会把它发给任何服务器，节点手里只有密文。
- **打开即播**：上传前自动把 MP4/MOV 的目录（moov）挪到文件开头，不用先下载文件末尾。
- **拖到哪取到哪**：播放器只取需要的那几块，每块在浏览器里按 SHA-256 核对再解密，节点改了一个字节就拒收。
- **多家运营方**：同时传到 3 台节点，任意 2 台存好就能用；断了重跑，只补节点缺的块。
- **大文件不占内存**：上传时用 `fs.openAsBlob` 按块读，几 GB 的视频也行。

支持 MP4、MOV、M4V、M4A、WebM 边下边播；其他格式小于 200 MiB 时整个读完再播，再大就给下载按钮。

## 快速开始

需要 Node.js ≥ 22.12，以及一枚电路和开发者密钥（在[控制台](https://taperelay.com/console/)创建，生成密钥时勾上**存文件**）。

```bash
npm install
npm test                    # 离线自测（不联网）
cp .env.example .env        # 填 TAPERELAY_KEY
```

**上传**：

```bash
npm run upload -- ~/Movies/demo.mp4
```

输出示例：

```
🎬 demo.mp4  412.3 MiB
✓ 加密完成（video/mp4，目录已挪到开头，打开即播）  9.8s
⬆ relay1 100%  relay2 100%  relay3 100%
✓ 已存到: relay1.taperelay.com:4246, relay2.taperelay.com:4246
🔗 分享链接:
http://localhost:8291/f/1.2.0.tape/3a51da…#k=YFaaZZ…&s=relay1.taperelay.com:4246,relay2.taperelay.com:4246
```

**播放**：

```bash
npm run player              # 打开链接，或者打开 http://localhost:8291/ 粘贴链接
```

## 把播放页部署出去

`web/player.html` + `web/player.css` 是纯静态页面，可以放到任何 HTTPS 主机上，比如你的 DeWEB 容器网站、GitHub Pages 或自己的服务器。要求有两条：

1. 把 `/f/*` 路径都返回 `player.html`；
2. 能访问到 `@taperelay/client` 和 `@noble/*` 的文件（照 `player.html` 里的 import map 改路径）。

部署好以后，上传时指定播放页地址：

```bash
npm run upload -- demo.mp4 --base https://video.example.com
# 或者在 .env 里写 PLAYER_BASE=https://video.example.com
```

## 嵌进你自己的页面

播放器就是 SDK 里的 `mountPlayer`，三行就能用：

```html
<div id="player"></div>
<script type="module">
  import { mountPlayer } from '@taperelay/client';
  mountPlayer(document.getElementById('player'), { link: location.href }, { layout: 'compact' });
</script>
```

`lib/prepare.mjs` 不联网，浏览器里也能用：拿它做"网页里选文件 → 加密 → 上传"的页面，配合会话密钥（`authorizeSession`），整个过程都不经过你的后台。

## 怎么工作

| 步骤 | SDK 函数 |
|---|---|
| MP4 目录挪到开头 | `faststart` |
| 分块加密、算出所有对象 | `planEncryptedFile` |
| 同时传到几台，只传缺的 | `uploadToServers` |
| 生成分享链接（钥匙在 `#` 后） | `shareLink` |
| 播放：读信封、核对承诺值、按需取块解密、喂给 `<video>` | `mountPlayer`（内部是 `openEncryptedFileWithKey` + `chunkedReader` + `streamMedia`） |

## 自测覆盖了什么

`npm test` 用内存里的假节点跑完整读写流程（8 项）：

1. moov 在末尾的 MP4 被挪到开头，大小不变
2. 分享链接能解析回同一个文件和钥匙
3. 用链接里的钥匙解密回完整视频
4. 跨 4 个加密块的任意区间读（拖动进度条就是这样读的）
5. 节点存的对象里找不到任何原文
6. 钥匙不对打不开
7. 节点改了一块，读到那块就报错，其他块照常
8. 文件类型识别

另外，我们在 Chromium 里用模拟节点实测过：MP4 和 WebM 都能播，拖动进度条后能从新位置接着播到结尾。

## 注意

- **拿到链接的人都能看**：只发给想给的人。上传记录（含链接）存在 `.data/links.jsonl`，不会被提交。
- `.data/file-secret.txt` 是你自己的文件密钥，靠它以后还能打开自己传过的文件，请备份。
- 链接里的 `&s=` 是存了文件的节点，播放页会先去这几台取，省掉读链。

---

## English

Upload a video to TapeRelay **end-to-end encrypted** and get a share link that **streams in any browser** with seeking — no wallet, no plugin, no gas. The key lives after `#`, so it never reaches any server, and nodes only ever hold ciphertext. MP4/MOV files are faststarted before upload so playback starts immediately; the player fetches only the chunks it needs and verifies each by SHA-256 before decrypting.

```bash
npm install && npm test
cp .env.example .env                         # TAPERELAY_KEY with the "objects" scope
npm run upload -- movie.mp4                  # prints a share link
npm run player                               # open the link (or paste it at http://localhost:8291/)
npm run upload -- movie.mp4 --base https://your-player-host   # once the player is deployed
```

Deploy `web/player.html` + `web/player.css` to any HTTPS host that serves `player.html` for `/f/*`. Embed in your own page with `mountPlayer(el, { link: location.href })`.

License: MIT
