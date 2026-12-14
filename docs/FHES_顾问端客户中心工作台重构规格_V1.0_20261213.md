# FHES 顾问端客户中心工作台重构规格 V1.0

- 日期：2026-12-13
- 对象：顾问端真源 `_publish_relay_newcloud/public/index.html`（基线指纹 `024d73bf`，1,482,106 B）
- 定位背景：顾问端资产丰富但**客户画像（L0–L4）与客户进程（SIPOC/LEI/工单）分散在多页**，顾问需跨页拼一个客户全貌，"管理难"。本次按 FHES 模型重构侧栏为**客户中心工作台**，让顾问选一个客户即可在一处看清画像与进程，并可一键下钻。
- 主理人拍板三项口径（2026-12-13 21:21）：
  1. **主线组织 = 客户中心工作台**：侧栏顶部固定「当前客户」卡（画像摘要 + 进程进度），一键切换客户；把「选客户→看画像→推进度→做处理」收成主线，其余功能收进「更多」。
  2. **画像呈现 = 侧栏摘要卡 + 跳转完整档案**：侧栏显示 L0 身份 / L1 评估 / LEI 段位 / 授权状态 / 合规红旗摘要，点击跳到完整 L0–L4 档案页（不新建页、不复制内容）。
  3. **进程口径 = FHES 三阶段 + LEI 段位**：探微→问道→日新完成度 + LEI 五段位（觉知/启动/笃行/自主/共益），复用现有真源，不造新公式。
- 工程纪律：文档先行 → 备份 → 动码 → 验证（语法守卫 + 变异零假绿 + 全回归）→ 预览 → 显式授权才上线。

---

## 1. 现状诊断（源码取证）

### 1.1 导航体系
- `NAV_ITEMS`（@1405）19 项；`NAV_GROUPS`（@1432）四组：工作台 / 客户与评估 / 运营与交付 / 模型进化；`MERGED`（@1441）7 个合并入口走页内 Tab。
- `buildNav()`（@1765）按组渲染，`navItemEl(id)` 绑定 `switchPage(id)`；权限 `canAccess(id)` + `PAGE_PERM`。

### 1.2 四个结构性痛点（与用户诉求对应）

| # | 痛点 | 源码证据 |
|---|---|---|
| 1 | **客户画像深藏**：完整 L0–L4 档案在 `renderProfile()`（@12967），需进「客户主档→客户档案」Tab 才能看；侧栏无任何画像摘要 | `page-profile` 嵌在 `page-clients` 内，非一级入口 |
| 2 | **进程分散三处**：三阶段完成度在 `renderJourney()`（@14717，SIPOC 三段），LEI 在档案 L1，报告授权在 `renderReports()`（@2275），工单在 SLA 六态 | 无一处汇总"这个客户走到哪" |
| 3 | **切换客户要反复跳页**：统一选择条 `consUnifiedClientBar()`（@1338）只在旅程页渲染，档案页用自己的 `profOpen()`（@12837），两处选择不同步体验 | `state.curCid` / `state.profCid` 双状态 |
| 4 | **合规红旗不前置**：医疗红线 `consCrisisOf()` / 家道红旗 `consFamilyRed()`（@11610/11658）只在档案页内横幅提示，侧栏无提示 | 顾问切换客户时看不到风险 |

### 1.3 可复用真源资产（取证确认，全部单一定义、无覆盖链）

| 用途 | 函数 / 数据 | 位置 |
|---|---|---|
| 客户列表 + 当前客户 | `profList()` / `profClient()` / `consClientByKey()` / `state.curCid` | @12844 / 12855 / 1327 |
| 切换客户 | `consSetCurCid(cid,opts)` / `profOpen(cid)` | @1369 / 12837 |
| 身份画像 | `c.name/phone/gender/age/id` / `maskName` / `maskPhone` / `isAdminRole` | renderProfile 内 |
| 授权状态 | `c.cloudSynced` / `c.cloudRptConsent` | renderProfile 内 |
| 合规红旗 | `consCrisisOf(c)` / `consFamilyRed(c)` | @11610 / 11658 |
| LEI 段位 | `computeLEI(consLeiEvidence(c,d))` → `{noData,total,cls}`；`leiTotal` / `leiTier` | @11803 / 11826 |
| 三阶段完成 | `consMemberKinds(c,mid)` → `{tanwei,wendao,weiyisheng,...}` | @1996 |
| 家庭/成员 | `journeyMembersOf(c)` / `profMemberName(c)` | 旅程页 / @12869 |
| 跳转下钻 | `switchPage('clients')` + `profOpen(cid)`；`switchPage('journey')`；`switchPage('modelevo')` | switchPage @1813 |
| 量化分 | `FHES_QUANT.quantOf/viewOf/explainOf` | @6705–6898 |

> 与客户端侧栏不同：顾问端这几个函数都是**唯一定义、无覆盖链**，可直接调用，无需处理覆盖后版本。

---

## 2. 重构目标：客户中心工作台（侧栏为主）

### 2.1 侧栏结构（自上而下）

```
┌ 品牌区（FHES 顾问工作台 / SLOGAN）            保留
├ 【当前客户卡】★新增主区
│   · 客户选择下拉（consUnifiedClientBar 同源客户池，onchange→consSetCurCid）
│   · 身份行：姓名（按角色脱敏）/ 客户号 / 家庭组
│   · 评估行：综合评分 / 预警等级 / 授权状态
│   · LEI 行：分值 / 五段位徽标
│   · 合规红旗：医疗红线/家道红旗醒目提示（非空才显示）
│   · 进程条：探微→问道→日新 三点完成态 + LEI 段位
│   · 下钻按钮：完整档案 / 客户旅程 / 模型诊断
├ 主工作组（选客户后要干的活）★新增
│   客户档案 · 客户旅程 · 报告查询 · 工单 · 模型诊断（一级直达）
├ 原四组导航（工作台/客户与评估/运营与交付/模型进化）  保留，收进「更多」
└ 底部：版本号 / 设置                          保留
```

### 2.2 交互

- 客户下拉切换 → `consSetCurCid(cid)` 同步 `state.curCid`/`state.profCid`/`state.famSel.cid`，并**重渲染侧栏摘要卡**（不跳页，顾问停留在当前工作页）。
- 摘要卡每个字段都从真源函数现取；**无数据一律标「—/暂无」，不推算、不补 0、不伪造**。
- 下钻按钮用现成 `switchPage` + `profOpen`，不改任何原子页渲染函数。

---

## 3. 进程口径（FHES 三阶段 + LEI 段位）

| 元素 | 取数 | 显示 |
|---|---|---|
| 探微 | `consMemberKinds(c,mid).tanwei` | ✓ 完成 / ○ 未开始 |
| 问道 | `consMemberKinds(c,mid).wendao` | ✓ / ○ |
| 日新 | `consMemberKinds(c,mid).weiyisheng` | ✓ / ○ |
| LEI 段位 | `computeLEI(consLeiEvidence(c,derived(c.id)))` | L1 觉知 / L2 启动 / L3 笃行 / L4 自主 / L5 共益；无数据显示「暂无评估数据」 |
| 授权闸门 | `c.cloudRptConsent` | 未授权只显示完成度，不展示报告内容（沿用现有闸门口径） |

---

## 4. 函数级整改清单（深度重构范围）

采用**追加覆盖块**策略：原文件字节逐字零改动，仅在最后一个 `</body>` 前追加 `<script id="advClientHubScript">`，运行时做四件事：

| # | 整改项 | 实现 | 边界 |
|---|---|---|---|
| A1 | 侧栏顶部插入当前客户卡 | 在 `#nav` 前插入 `advHubCard` 容器 + 渲染函数 | 不动 `#nav` 原有 buildNav 产物 |
| A2 | 客户切换联动 | 覆盖 `consSetCurCid`（原函数体调完后追加重渲染侧栏卡） | 保留原函数全部副作用 |
| A3 | 覆盖 `buildNav` 增主工作组 | 在原 buildNav 结果前插「主工作组」四个一级直达按钮；原四组导航整体收进可折叠「更多」 | 不改 NAV_ITEMS/NAV_GROUPS/PAGE_PERM |
| A4 | 摘要卡取数 | 调 profList/profClient/computeLEI/consMemberKinds/consCrisisOf/consFamilyRed | 只读，不写任何客户数据 |

---

## 5. 不变量（验收硬闸）

1. 顾问端 QUANT 引擎四块（量化分显现 / 体系扩展 / 展示分层 / 客户话解释）逐字相等。
2. 客户端文件零改动（指纹保持 `c1a14a64`）。
3. 整页所有 script 块可编译（语法守卫 bad=0）——堵住整页瘫痪漏洞。
4. CRLF 保真（loneLF=0）；UTF-8 中文正常。
5. `NAV_ITEMS` 19 项 / `NAV_GROUPS` 四组 / `MERGED` 7 入口 / `PAGE_PERM` 权限全部不动。
6. 所有原子页渲染函数（renderProfile/renderJourney/renderReports 等）零改动。
7. 报告授权闸门口径不变（未授权不展示正文）。
8. 全部既有回归 + 新增专项（含变异零假绿）通过。

---

## 6. 验证方案

- 新增 `_advhub_test.js`：断言客户卡结构 / 三阶段+LEI 进程 / 合规红旗 / 客户切换联动 / 主工作组入口 / 变异零假绿。
- 语法守卫 `_syntax_guard_test.js`：整页 script 块编译 bad=0。
- 全套既有回归：全部 exit=0（本轮顾问端改动，须确保模型/量化/B19/C8 等不回归）。
- 不变量：引擎四块逐字相等、客户端指纹不变、CRLF loneLF=0。
- 无头加载 + 独立预览截图（脱离登录态以便完整展示侧栏）。

---

## 7. 状态

- 规格先行完成，三项口径已拍板。
- 下一步：备份 → 动码 → 验证 → 预览 → **待授权上线**（未授权不动线上）。
