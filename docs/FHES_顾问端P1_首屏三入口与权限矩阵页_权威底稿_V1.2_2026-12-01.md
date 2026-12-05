# FHES 顾问端 P1 首屏三入口与权限矩阵页 · 权威实施底稿 V1.2

- 日期：2026-12-01
- 前置：P0 客户360合并（`6b8e1a35`）已部署 + V1.1 原子页双向联动（`682c9755`）已部署
- 依据：`docs/FHES_顾问端三角色信息架构与操作顺畅度评估_V1.0_2026-12-01.md`（`832bd192`/14637B）
- 本轮性质：**本地实施 + 独立 QA**；部署/线上写/刷锁须另轮显式授权

---

## 0. 基线指纹（开工前实测，2026-12-01）

| 文件 | md5 | 字节 | 说明 |
|---|---|---|---|
| `src/consultant/app.js` | `<TOKEN_REDACTED>` | 987495 | 真源，唯一改动对象 |
| `publish-consultant/fhes-consultant-platform.html` | `<TOKEN_REDACTED>` | 1049388 | 重建产物（本轮不手改） |
| `fhes-relay-svc/public/index.html` | `<TOKEN_REDACTED>` | 1049388 | 副本 |
| `publish-advisor/index.html` | `<TOKEN_REDACTED>` | 1049388 | 副本 |
| `_publish_relay_newcloud/public/index.html` | `<TOKEN_REDACTED>` | 1049388 | 新云部署件 |
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` | 350981 | 禁改 |
| `_publish_relay_newcloud/data.json` | `<TOKEN_REDACTED>` | — | 禁改 |
| `contract_points.json` | `<TOKEN_REDACTED>` | 13100 | 禁改 |
| `_verify_advisor_slot.js` | `<TOKEN_REDACTED>` | — | 锁，部署后刷 |
| `_preflight_consultant_src.js` | `<TOKEN_REDACTED>` | — | 锁，部署后刷 |

---

## 1. 范围裁决（做 / 不做）

### 本轮做
- **F1 首屏三入口**（评估报告 A1/A2 + 用户"首屏三入口"）：`renderDash` 顶部加「今天要办 / 我的客户 / 业务动作」三入口卡片区。
- **F2 八类待办归三组**（评估报告 M5）：`renderDash` 的「今天要处理」按 紧急 / 待办 / 关注 三组归类，条目一条不丢。
- **F3 权限矩阵页接真值**（评估报告 A3）：`renderTags` 内权限矩阵升级——新增从 `PAGE_PERM` 真值派生的「角色权限总览（真值）」矩阵，当前角色列高亮，显示"当前角色可访问 N 个模块"。
- **F4 兑现空承诺**（评估报告 X3）：保留 22 项功能矩阵，但把「配置角色权限」「查看系统操作日志」两行明确标注"暂未开放"，不新建无能力页面。

### 本轮不做（防止越界/技术自嗨）
- **A4 晋升云端写**：需另轮授权，禁碰 `server.js`/`data.json`/user_roles。
- **M3 合并 rules/algo 两 Tab**：用户本轮未点名，不动。
- **A6 新手引导浮层**：用户本轮未点名，不动。
- **不改 `NAV_ITEMS` / `NAV_GROUPS`**：菜单统计保持 consultant=10 / senior=15 / admin=17，不新增侧栏入口。
- **不动 assess qtest/wec、不动 V3.0 派生、不动 P0/V1.1 三处反向联动、不动人员管理云端账号体系**。

---

## 2. 精确坐标（只读实测）

| 目标 | 行号 | 现状 |
|---|---|---|
| `PERM_MATRIX` 定义 | `app.js:157-169` | 22 项 × 3 角色静态 Y/N |
| `renderTags` 权限矩阵渲染 | `app.js:5538-5566` | 静态展示 `PERM_MATRIX`，仅 `renderTags` 用 |
| `renderDash` | `app.js:1806-1910` | 6 统计卡 + 云端同步 + 8 类平铺待办 + 最近工单 + 3 队列卡 |
| 今天要处理区块 | `app.js:1823-1901` | crisis/待审/退回/AI呼叫/预约/复评/周复盘/低完成率 8 类 |
| `statCard` | `app.js:1912` | 统计卡 helper |
| `canAccess` / `_consSessionLevel` | `app.js:1121-1140` | 真门禁：`lv >= (PAGE_PERM[page]||0)` |
| `PAGE_PERM` | `app.js:1118` | 页面级真值门禁（39 项） |
| `NAV_ITEMS` / `NAV_GROUPS` | `app.js:799-830` | 17 项导航 / 3 组 |
| `mgGo` / `switchPage` / `openDetail` | `app.js:849/1202/2211` | 现成跳转 helper |

---

## 3. 实施规格

### S1 · 首屏三入口卡片区 `consHomeEntries()`
- 新增纯函数 `consHomeEntries()`，在 `renderDash` 的统计卡之后、「今天要处理」之前插入。
- 三张入口卡（复用现有 `card`/`btn` 样式，不引入新 CSS 文件）：
  1. **今天要办**：显示待办总数 = 三组条目合计；点击用 `document.getElementById('consTodayList').scrollIntoView({behavior:'smooth',block:'start'})` 就地定位，不跳页。
  2. **我的客户**：显示 `state.clients.length`；点击 `switchPage('clients')`。
  3. **业务动作**：显示当前角色可访问动作数；点击 `consToggleBizActions()` 内联展开/收起动作快捷条。
- 三入口必须带唯一可测锚点：`id="consHomeEntries"`、`id="consEntryToday"`、`id="consEntryClients"`、`id="consEntryBiz"`。

### S2 · 业务动作按角色放行 `consBizActions()`
- 动作候选固定 6 项（不新增页面）：发码中心 `prodcode`、审核工单 `workqueue`、服务交付 `paidsvc`、报告发布 `assess`、客户主档 `clients`、云端同步 `cloudSync()`。
- 每项渲染前用 `canAccess(pageId)` 过滤（云端同步恒显示）。**顾问（consultant）不得看到 role≥1 的动作**（如发码中心 `prodcode:1`），避免撞无权限页——这正是 A2 的核心。
- 锚点：`id="consBizActions"`，每项 `data-act="<pageId>"`。

### S3 · 今天要办三组归类（M5）
- 把 `renderDash` 现有 8 类待办收集为三组数组后分组渲染，条目内容与 onclick **逐字保留**：
  - **紧急**（红）：危机 warning≤2、已退回 reopened、AI呼叫 aiUnsolved
  - **待办**（黄）：待审 pending_review、预约 face2face、待复评 reeval
  - **关注**（蓝）：需周复盘 weekly、完成率低 lowRate
- 整个待办区包在 `<div id="consTodayList">` 内，下分三组子容器 `id="consTodayUrgent"/"consTodayTodo"/"consTodayWatch"`，每组带组标题。
- **铁律**：8 类待办的每一条判断条件、文案、按钮 handler 与原 `app.js:1823-1901` 完全一致，只改"收集到数组 + 分组输出"的组织方式，不删任一类。
- 保留原 `if(!hasTask) html+='<div class="today-it">暂无紧急待处理事项</div>'` 语义。

### S4 · 权限矩阵接真值 `permLevelCan()` + 角色权限总览（A3）
- 新增纯函数 `permLevelCan(page, level)`：`return level >= (PAGE_PERM[page]||0)`。**不得调用 `canAccess`**（它读 `state.role`，无法对三角色分别算）。
- 在 `renderTags` 的 22 项功能矩阵之前，插入「角色权限总览（真值）」：
  - 遍历 `NAV_ITEMS`，按 `permLevelCan(it.id, 0/1/2)` 生成 3 列 Y/N 矩阵（真值来源 = `PAGE_PERM`，与 `canAccess` 同源）。
  - 当前角色（`state.role`）对应列加高亮 class `perm-cur`，并计算"当前角色可访问 N / M 个模块"显示。
  - 标注来源文案："本表由真门禁 `PAGE_PERM` 实时派生，与侧栏可见菜单一致"。
  - 锚点：`id="permTruthMatrix"`、`class="perm-cur"`、统计文案含"可访问"。
- 22 项功能矩阵保留，标题改为"功能权限说明（功能级）"，明确与真值总览区分。

### S5 · 兑现空承诺（X3）
- `PERM_MATRIX` 中「配置角色权限」「查看系统操作日志」两行，在 22 项矩阵渲染时，功能名后追加 `<span class="b-gray">（暂未开放）</span>` 标注。
- **不动 `PERM_MATRIX` 数据本身**（157-169 行一字不改），只在 `renderTags` 渲染层按功能名匹配追加标注。

---

## 4. 禁改项（硬约束）

1. 只改 `src/consultant/app.js`；**禁改** server.js / data.json / contract_points.json / 任何门禁脚本 / 任何副本 HTML。
2. 不改 `NAV_ITEMS`/`NAV_GROUPS`/`PAGE_PERM` 定义本体（真值源只读）。
3. 不改 `PERM_MATRIX` 数据（157-169 行）。
4. 不改 P0 三处（`consUnifiedClientBar`/`consSetCurCid`/`renderMerged` 注入）与 V1.1 三处反向联动（`rcdSelect`/`consFamSelectClient`/`profOpen`）。
5. 不改 assess qtest/wec、V3.0 派生、人员管理账号体系相关函数。
6. 编辑后必须：无 BOM、纯 CRLF（CR=LF+1、lone LF=0、末字节 0x0D）、`md5sum`+`wc -c` 复核。
7. 不部署、不线上写、不刷任何锁——本轮只交付本地真源 + QA 报告。

---

## 5. 门禁红定性（预期，非缺陷）

本地改 `app.js` 但未部署期间：
- `_verify_advisor_slot.js` A23 红：ZERO_REG 锁 `682c9755`，本地已变 → **未部署正确态**，禁提前刷锁。
- `_preflight_consultant_src.js` A2/B2 红：本地源≠线上 `fccc4494`；B3 线上仍 `fccc4494` PASS → **线上未被污染**。
- 上述红项须在部署并线上逐字节取证后，方可按授权刷新。

---

## 6. 变异真红清单（QA 必验）

| 编号 | 变异 | 期望断言 |
|---|---|---|
| M1 | 删除 `consHomeEntries()` 三入口之一 | "三入口齐全"断言红 |
| M2 | 三入口"我的客户"跳错页 | "我的客户→clients"断言红 |
| M3 | 业务动作未按 `canAccess` 放行（顾问看到 senior 页） | "角色放行"断言红 |
| M4 | M5 分组丢弃任一类待办 | "8 类待办一条不丢"断言红 |
| M5 | `permLevelCan` 改回读静态 `PERM_MATRIX` | "权限矩阵接真值"断言红 |
| M6 | 当前角色列高亮移除 | "当前角色列高亮"断言红 |
| M7 | 两行空承诺"暂未开放"标注移除 | "空承诺标注"断言红 |
| M8 | 破坏统计卡/最近工单等非本轮区域 | "零回归"断言红 |

控制组：C1 三入口存在且锚点唯一；C2 业务动作按三角色放行正确；C3 三组待办合计=原 8 类；C4 权限真值矩阵与 `PAGE_PERM` 逐项一致；C5 `PAGE_PERM`/`PERM_MATRIX`/NAV 定义未变；C6 菜单数 10/15/17 不变；C7 CRLF/BOM 合规。

---

## 7. 交付判据

1. 真源 `app.js` 改动落在 S1–S5 规格内，禁改项零触碰。
2. fresh-eyes QA：控制组全绿 + 变异 M1–M8 全 TRUE_RED（零假绿）。
3. 主线程独立复核 md5/字节/CRLF/改动点计数/门禁红项一致。
4. 输出本底稿 + QA 报告，提请部署授权（另轮）。
