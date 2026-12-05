# pointer-status · 地址不变、内容可更新的状态页

用 TapeRelay 的**签名指针**做一个「固定地址、随时换内容」的页面：服务状态页、更新日志、项目主页、最新版下载地址……

```
电路 1.2.0 的名字 status  ──指针（持有人签名，带版本号）──▶  清单 X（某个文件）
                     发布新版本后  ──▶  清单 Y
```

- **地址永远是 `1.2.0 / status`**，内容随时换，也能一条命令回滚。
- **读的人不用钱包、不用密钥**，浏览器或命令行都能读。
- **不信任节点**：读的人向所有节点要指针，在本机核对签名者是**此刻的链上持有人**，取版本号最大的。节点藏起新版本、伪造一条、改指向，都没用。
- **电路转让，旧持有人签的立刻失效**：读的时候按链上的当前持有人核对。
- 内容本身逐块按 SHA-256 核对。

## 快速开始

需要 Node.js ≥ 22.12，以及一枚电路和开发者密钥（在[控制台](https://taperelay.com/console/)创建；生成密钥时勾上**存文件**和**指针**两项权限）。

```bash
npm install
npm test                                   # 离线自测（内存里的假节点，不联网）
cp .env.example .env                       # 填 TAPERELAY_KEY
```

**发布**：

```bash
npm run publish:status -- status.example.md            # 上传并把 status 指过去
npm run publish:status -- --text "✅ 全部正常" --name status
npm run publish:status -- index.html --name homepage   # 换个名字就是另一个页面
npm run publish:status -- --target <旧清单哈希>          # 回滚，不重新上传
```

**读取（谁都能读）**：

```bash
node read.mjs 1.2.0 status
node read.mjs 1.2.0 homepage --out page.html
```

**网页**：

```bash
npm run web          # 打开 http://127.0.0.1:8290/?c=1.2.0&n=status
```

网页支持文本 / Markdown（原样显示）、HTML（在不跑脚本的沙箱 iframe 里显示）、图片，其他类型给下载链接。

## 怎么工作

| 步骤 | SDK 函数 |
|---|---|
| 上传内容，拿到清单哈希 | `createTapeStore().upload` |
| 读现在的版本号 | `readPointer` |
| 做指针（版本号 = max(现在, 上一个 + 1)） | `makePointer` |
| 用开发者密钥签、写到每台节点 | `signPointer`、`publishPointer` |
| 读：找节点、读链上持有人、核对、取最新 | `serversOf`、`createKernel().resolve`、`readPointer` |
| 按清单读回文件 | `readObject`、`parseManifest`、`readFile` |

`lib/latest.mjs` 的 `readLatest({ circuit, name })` 在浏览器和 Node.js 都能用，可以直接拿进你的项目。

## 自测覆盖了什么

`test/offline.mjs` 用三台内存里的假节点跑完整流程：

1. 没发布过的名字报 not-found
2. 发布 v1 并读回
3. v2 只写到两台，读的人仍拿到 v2，第三台被标成「落后」
4. 旧版本号写不进去
5. 恶意节点塞一条别人签的「更新版本」，被忽略
6. 节点改了指针的指向，签名核对不过，退回到核对通过的最新一条
7. 电路换了持有人，旧持有人签的指针失效

## 注意

- 同一个名字 5 分钟内改太多次，版本号会超前于时间，节点会拒收，等几分钟再发。
- 开发者密钥签的指针，读的时候会标明「由会话密钥签发」，这是正常的；想去掉这个标记，可以改用持有人钱包签（`walletAuth`）。
- `.env` 里是密钥，**不要提交**（已写进 `.gitignore`）。

---

## English

A page with a **fixed address and updatable content** — status page, changelog, homepage, "latest download" link — built on TapeRelay **signed pointers**. Readers query every node, verify locally that the signer is the circuit's **current on-chain holder**, and take the highest version, so a node cannot hide, forge or redirect updates. After a circuit transfer, the former holder's pointers stop verifying.

```bash
npm install && npm test
cp .env.example .env                                    # TAPERELAY_KEY with "objects" + "pointers" scopes
npm run publish:status -- status.example.md             # publish
npm run publish:status -- --target <old-manifest>       # roll back
node read.mjs 1.2.0 status                              # read (no key needed)
npm run web                                             # http://127.0.0.1:8290/?c=1.2.0&n=status
```

`lib/latest.mjs` (`readLatest`) works in both browsers and Node.js.

License: MIT
