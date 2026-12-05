# FHES 文档代码对照索引 · V1（2026-11-13 刷新）

> **基准版本**：客户端 V5.0.32（真源 `publish-client-v412/fhes-workspace.html`，6 副本字节全等）；顾问端/relay `fhes-relay-svc/` = 1.1.7（lrDReX）。
> **口径**：代码为权威源。本索引锚定行号为 V5.0.32 真源实测位置（函数名稳定，行号随版本微调）。所有部署须主理人当轮显式授权。
> **配套底稿**：`FHES_P2实施规格与门禁清单_权威底稿_V1.0_2026-11-13.md` §3（#8 业务流 PPT 规格）。
> **刷新说明**：原 V4.99.15 自动生成索引（2026-10-25）已作废，本轮按 P2 底稿 §3 重做「文件 ↔ 业务流」对照，指向当前 V5.0.32。

## 一、文件 ↔ 业务流 交叉对照

| 业务流 | 代码入口 / 锚点（V5.0.32 真源） | 涉及文件 | 状态 / 依赖 |
|---|---|---|---|
| **主流程**：测评→报告→购买 全链路 | `switchTab:5238` → `switchStageTab:16684` → `openReportView:19612` → `bookProduct:17210` | `fhes-workspace.html`（6 副本） | ✅ |
| 子1 探微初查（身心基线 36 题） | `switchStageTab(0)` / `tanwei` `:2537` `:6770` `:9340` | `fhes-workspace.html`（题库内联） | ✅ |
| 子2 问道适宜改进（57 题深度自评） | `switchStageTab(1)` / `wendao` `:6775` `:7538` | `fhes-workspace.html` | ✅（57 题作练习后复测） |
| 子3 微壹生精报（日新回顾 / 年度报告） | `weiyisheng` `:6436` `:6533` `:6560`；显示别名「微医生」`:12446` | `fhes-workspace.html` | ✅ |
| 子4 自查报告（六根 / 34 项 / 身心觉察 / child / elder） | `specSheetById:9303`；`openReportView:19612`；快查 `:421` | `fhes-workspace.html` | ✅ |
| 子5 顾问推荐接收（问顾问 AI + 顾问报告送达） | `callAdvisor:17327`；`openNotifCenter:70`；`advisorDot:130`；真推送 `:17376 snap.recommended` / `:17396 顾问匹配` | `fhes-workspace.html` + `fhes-relay-svc/`（relay） | ✅（V5.0.31 徽标去混淆：「为你推荐」vs「顾问匹配」） |
| 子6 购买下单（产品码核销 / 角色权益码） | `bookProduct:17210`；`openRoleCodeModal:10998`；`switchProdSub:18127` | `fhes-workspace.html`（P0-03 产品码模型） | ✅（购买人≠使用人已上线，产品码 `VISIT12-20261109-001`） |
| 子7 家庭数据 / 家庭级自助视图 | 家庭看板 `switchHomeSub('main'):129`；`renderDashboard:5891`；`fid*` 云键族 `:940-955` | `fhes-workspace.html` | ⚠ **依赖 #9**（fid 模型 P0 进行中；本轮仅本地渲染可用） |
| 子8 干预旅程（打卡 / 复盘 / 生活赋能指数） | `openCheckin:13771`；`openCheckinHub:13760`；生活赋能指数 `:6424`；复用 `stepRowHtml:16802` / `practiceCardHtml:15015` | `fhes-workspace.html` | ✅（#4-3 增强后更完整，中风险建议 mini-PRD 后动码） |

## 二、6 副本路径与部署域（可溯源）

| 副本 | 路径 | 角色 |
|---|---|---|
| 真源 | `publish-client-v412/fhes-workspace.html` | 客户端唯一真源（改动入口） |
| 根 | `fhes-workspace.html` | 6 副本之一 |
| publish-client | `publish-client/fhes-workspace.html` | 6 副本之一 |
| publish-personal | `publish-personal/family.html` / `publish-personal/index.html` | 部署源 → 6QA9X |
| web-client | `web-client/family.html` | 6 副本之一（非部署源） |

- 客户端部署域：`6QA9X`（`xunyibao-family-health.app.workbuddy.host`，`?sharecode=KZGFZR2XWI`）。
- 顾问/relay 部署域：`lrDReX`（`xunyibao-advisor-workbench.app.workbuddy.host`，`?sharecode=VKBTMFSNEY`）。
- 两 sharecode 作用域不同、不互相替代。

## 三、门禁与版本铁律（摘录）

- 四戳互锁：`:292` / `:488` / `:500` / `:7443` 须全等于当前版本号（现 V5.0.32）。
- 资产闸：单文件 ≤ 1,850,000B（V5.0.32 = 1,798,166B，余量 51,834B）。
- 门禁子集（禁整跑 `fhes_release_gate.js`）：`_verify_cloud_sep.js`（30 条）/ `_verify_advisor_slot.js`（24 条，含 A23 零回归 + ZERO_REG 自指闭环）/ `_preflight_local133.js V5.0.XX`（68 条）。
- 禁跑清单：`_sync_all92.js`、`fhes_release_gate.js`、`_verify_relay_cloud.js:102` 等。
- 部署铁律：须主理人当轮显式授权；客户端源仅 `publish-personal/`→6QA9X。
