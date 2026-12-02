# 发布手册（官方 MCP Registry / npm / GitHub / skills.sh）

代码和元数据已经写好，下面是**需要人来操作**的步骤。顺序有依赖关系：先 GitHub 和 npm，再官方 Registry，最后 skills.sh。

## 0. 已定事项（参照 PiPiAds 的做法）

| 事项 | 取值 |
|---|---|
| GitHub 仓库 | `pipiads-dev/etshop-mcp-server`（提交作者用 pipiads-dev 的 noreply 邮箱） |
| npm 包 | `@etshop/mcp-server`（npm 账号 livermore，组织 `etshop`） |
| Registry 名称 | `io.github.pipiads-dev/etshop`（用 GitHub 账号验证，和 PiPiAds 的 `io.github.pipiads-dev/pipiads` 同一种方式；**不依赖 DNS**） |
| 开源协议 | MIT |

`package.json` 里的 `mcpName` 必须和 `server.json` 里的 `name` 一致。

## 1. GitHub 仓库

1. 仓库：`https://github.com/pipiads-dev/etshop-mcp-server`。
2. Topics：`mcp` `mcp-server` `model-context-protocol` `etsy` `etsy-seo` `agent-skills` `claude` `claude-skills` `ecommerce` `product-research`。
3. `server.json` 里的 `icons` 指向 `main` 分支上的 `assets/etshop-icon.png`，必须先推送代码，图标地址才能访问。

## 2. npm 发布

```bash
npm login                      # 账号需属于 etshop 组织（在 npmjs.com 上创建组织）
npm run build && npm test
npm pack --dry-run             # 确认只包含 dist/、README.md、LICENSE、package.json
npm publish --access public    # prepublishOnly 会再执行一遍 build 和 test
```

发布后验证：`ETSHOP_API_KEY=xxx npx -y @etshop/mcp-server` 能启动，用 `npm run inspect` 能看到 28 个工具。

## 3. 官方 MCP Registry（registry.modelcontextprotocol.io）

Glama、PulseMCP、GitHub MCP Registry（VS Code 内置的 MCP 面板）等都从这里同步数据。前提是 npm 包已经发布，并且带有 `mcpName`。

```bash
brew install mcp-publisher
mcp-publisher login github     # 设备码登录：浏览器里用 pipiads-dev 账号打开 github.com/login/device，输入终端显示的码
mcp-publisher publish
curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.pipiads-dev/etshop"
```

**发新版本时**：`package.json`、`src/version.ts`、`server.json`（`version` 和 `packages[0].version`）三处版本号一起改（测试会检查前两处是否一致），然后依次 `npm publish` 和 `mcp-publisher publish`。

**以后可选：换成域名命名空间**。运维在 etshop.ai 根域名加上 TXT 记录 `v=MCPv1; k=ed25519; p=Moex7aVMDJ1dByyub6DGcprUJ+2tMEVfsYhocqvrGC0=` 之后，可以再发一个 `ai.etshop/mcp-server` 条目，命令是 `mcp-publisher login dns --domain etshop.ai`（私钥在本机 `~/.config/etshop-mcp/registry-key.pem`）。注意那会是一个新条目，旧条目要另外处理。

## 4. skills.sh

skills.sh 不用单独提交：用户执行 `npx skills add pipiads-dev/etshop-mcp-server` 之后，这个仓库就会被收录，并按安装量排名。我们能做的：

1. 仓库公开，`skills/*/SKILL.md` 放在默认路径（已就绪）。
2. 自己先执行一次 `npx skills add pipiads-dev/etshop-mcp-server`，确认 6 个 skill 都能识别并安装，同时也产生了第一个安装量。
3. 在 README、官网 `/doc` 页面和 API 控制台放上安装命令，引导用户安装，排名靠安装量推上去。
4. 仓库有 star 之后，SkillsMP、claudemarketplaces.com 等站点会自动抓取（SkillsMP 要求 2 个以上 star）。

## 5. LobeHub MCP 市场

已发布，identifier 是 `pipiads-dev-etshop-mcp-server`，清单文件是仓库根目录的 `lhm.plugin.json`。market-cli 0.0.48 版没有 `plugin submit` 命令，流程如下：

```bash
npx -y @lobehub/market-cli login             # 用 pipiads-dev 登录
npx -y @lobehub/market-cli github connect
# 生成清单：必须在空的临时目录里执行。在仓库里执行的话，npx 会把 @etshop/mcp-server 解析成本仓库，导致启动失败。
# 临时目录里还要放一个只有 description 的 package.json，否则 init 会报错。
npx -y @lobehub/market-cli plugin init --stdio "npx -y @etshop/mcp-server"
npx -y @lobehub/market-cli plugin publish https://github.com/pipiads-dev/etshop-mcp-server   # 首次发布
npx -y @lobehub/market-cli plugin update     # 发新版本时（在 lhm.plugin.json 所在目录执行）
npx -y @lobehub/market-cli plugin list       # 查看状态
```

Skills：CLI 只能给**已归属自己**的 skill 发新版本，不能新建。要等 LobeHub 爬虫从 GitHub 收录后，先执行 `lhm skill claim <identifier>` 认领，再执行 `lhm skill publish --dir skills/<name> --identifier <identifier>`。

## 6. 腾讯 WorkBuddy（open.workbuddy.cn）

上架包由脚本生成：`node scripts/build-workbuddy.mjs`，产物在 `dist-workbuddy/` 下。

- `etshop-etsy-connector.zip`：**连接器包**，主推这个。用 stdio 启动 `npx -y @etshop/mcp-server@<版本号>`（WorkBuddy 要求锁定版本），由 WorkBuddy 托管 Node 运行时，npm 源优先用 npmmirror。认证方式是 `auth_mode: "token"`，用户在表单里填 `ETSHOP_API_KEY`。包里带上了全部 6 个 skill。源文件在 `workbuddy/connector/`。
- `skills/<name>.zip`：技能市场用的 6 个独立包。打包时把 `workbuddy/skills-meta.json` 里的 display_name、中英文介绍、示例等 WorkBuddy 专用字段注入到 frontmatter；仓库里的 `skills/*/SKILL.md` 保持标准格式，不改。

前置条件：用微信登录开放平台，完成实名认证（企业用营业执照，个人用身份证加人脸），然后上传 zip、提交审核，审核通过后点"发布"。

发新版本时：同时改 `workbuddy/connector/connector-meta.json` 的 `version` 和 `mcp.json` 里锁定的包版本（脚本会检查二者都和 package.json 一致），重新打包后提交审核。

## 7. 发布前检查

- [ ] 用真实 API Key 跑一遍：`get_credits_balance` → `search_keyword` → `get_keyword_analytics` → `search_products(page_size=3)` → `get_product_details`
- [ ] 在 Claude Code 里加载这些 skills，用 “Is linen napkins a good Etsy niche?” 跑通 `etsy-niche-research`
- [ ] `npm pack --dry-run` 的包内容正确
- [ ] `server.json` 和 `package.json` 的版本号、名称一致
