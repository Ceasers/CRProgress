# CRProgress — Clash Royale 账号进度追踪

参考 [Royale Progress](https://royaleprogress.com/en/) 深色竞技场风格的 **Clash Royale 账号升级进度追踪面板**，默认追踪账号 `#2G8890R8`（支持单账号配置覆盖），每日凌晨 **05:07（UTC+8）** 通过独立定时工作流自动拉取最新数据并部署至 GitHub Pages（并配 **05:37 UTC+8** 幂等兜底调度）。

- 线上地址：<https://ceasers.github.io/CRProgress/>
- 统计口径：基于 **2026 年 Clash Royale Lv.16 满级体系**（全链路金币 + 卡牌张数，无精英百搭卡），默认统计「已解锁战斗卡牌」，并提供勾选开关实时计入「防御塔兵种」或「未解锁卡牌」。

## 功能亮点

- **账号总览**：国王等级徽章、奖杯/最高杯/胜场/部落、综合满级进度条（卡数收集与金币投入双维度）及较昨日变化量。
- **核心汇总 KPI**：升至 Lv.16 所需总金币与仍缺总卡数（扣除当前持有张数）、满级卡数量与平均等级、可升级卡牌与仅差金币可满级数量、觉醒（Evolution）解锁进度。
- **稀有度拆解与可视化**：普通/稀有/史诗/传奇/英雄 5 大稀有度进度条、Lv.1–16 等级分布柱状图、每日进度趋势折线图（切换综合进度 / 剩余金币 / 剩余卡数）。
- **卡牌明细探索器**：支持「已解锁战斗卡 / 防御塔兵种 / 未解锁卡牌」分区、关键词搜索、稀有度与状态筛选、网格 ↔ 紧凑可排序响应式表格切换。
- **中/英双语切换**：默认中文界面，右上角可一键切换为 English。

<a id="api-token-setup"></a>
## 接入真实 API 数据（3 步完成）

由于 Clash Royale 官方 API 强制校验静态 IP 白名单，而 GitHub Actions 使用动态出口 IP，本项目默认通过 RoyaleAPI 官方代理 `https://proxy.royaleapi.dev/v1` 请求数据。

1. **申请 API Token**：打开 [Supercell Developer Portal](https://developer.clashroyale.com/) 登录并创建 Key，在 **Allowed IP Addresses** 中填写 RoyaleAPI 代理出口 IP：`45.79.218.79`。
2. **配置 GitHub Secret**：进入本仓库 `Settings → Secrets and variables → Actions → Secrets`，新建名为 `CR_API_TOKEN` 的 Secret，粘贴你的 Token。
3. **触发首次拉取**：进入仓库 `Actions → Daily Refresh & Deploy GitHub Pages → Run workflow`。成功后页面会自动切换为真实账号数据，并清除演示历史记录。

## 修改追踪账号

任选一种方式（单账号配置）：

- **推荐（免改代码）**：进入仓库 `Settings → Secrets and variables → Actions → Variables`，新建 Variable `PLAYER_TAG`，填入目标标签（如 `#2G8890R8`）。
- **修改默认配置**：编辑 `config/tracker.config.json` 中的 `playerTag` 字段并提交。
- **临时覆盖**：在 `Actions` 手动触发 `Run workflow` 时填写 `player_tag` 输入项。

## 本地开发与验证

```bash
npm install
npm test          # 运行 2026 版 Lv.16 升级表与计算引擎单元测试
npm run gen-demo  # 重新生成演示快照与 7 天模拟趋势
npm run dev       # 启动本地开发服务器
npm run build     # TypeScript 类型检查 + Vite 生产构建
```

本地测试拉取真实数据：

```bash
CR_API_TOKEN="your_token" PLAYER_TAG="#2G8890R8" npm run fetch-data
```

## 说明

本仓库与 Supercell 无关，未获其认可、赞助或特别批准。详见 [Supercell 玩家内容政策](https://supercell.com/en/fan-content-policy/)。
