# 贡献指南 / Contributing

欢迎把你的 TapeOut 生态项目加进来！提一个 PR，在 README 对应分类里加一行就行。
Add your TapeOut project with a PR: one line in the right section of the README.

## 收录标准 / Inclusion bar

- **开源**：有明确的开源协议（仓库里有 LICENSE 文件）。
  **Open source** with a clear license file.
- **能跑**：README 写明怎么安装、怎么运行；需要电路或密钥的，写清楚怎么拿。
  **Runs**: the README says how to install and run it, and how to get a circuit or key if needed.
- **安全**：仓库里不能有私钥、开发者密钥（`trk1_…`）或助记词。
  **Safe**: no private keys, developer keys (`trk1_…`) or seed phrases in the repo.
- **注明 SDK 版本**：测试期接口会变，写上你测试过的 `@taperelay/client` 版本。
  **Note the SDK version** you tested with.
- **在 X Layer 主网跑通过**的，可以加 🟢。
  Add 🟢 if it has been run on X Layer mainnet.

## 格式 / Format

```markdown
- [项目名](链接) - 一句话说清楚它做什么。by 作者 🟢 🔑
```

- 描述以动词或名词开头，一句话，句号结尾；不写「最好的」「史上第一」这类形容词。
  One plain sentence, no superlatives.
- 中文写在 `README.md`，英文写在 `README.en.md`，两边都加。
  Add the entry to both `README.md` (Chinese) and `README.en.md` (English).
- 放在分类的末尾，或按字母顺序。
  Append to the section, or keep alphabetical order.

图例 / Legend：🟢 主网实测 · 🔑 需要电路 / 开发者密钥 · 🆓 不需要电路

## 分类 / Sections

| 分类 | 放什么 |
|---|---|
| 应用 / Apps | 面向最终用户的完整产品 |
| 工具与网关 / Tools | 给开发者或运营方用的工具、网关、CLI |
| 示例与教程 / Examples | 演示某个能力的小项目、教程 |
| 踩坑记录 / Pitfalls | 容易出错的地方和解决办法（附链接） |

## 想把代码直接放进本仓库？/ Code in this repo

`examples/` 收录维护者自己的示例。外部项目默认以链接收录，代码留在作者仓库，由作者维护。
如果你希望把代码移进来，请在 PR 里说明，并确认你是作者、同意以 MIT 协议收录。
External projects are listed by link and stay in their authors' repos. To move code into `examples/`, say so in the PR and confirm you are the author and agree to MIT.

## 维护 / Maintenance

- 每次推送会自动跑 `examples/` 的离线测试，并检查清单里的链接是否失效。
- 长期无法访问、或明显不再维护的项目，会移到归档或删除。
- Each push runs the example tests and checks the list's links; dead or abandoned projects may be archived or removed.
