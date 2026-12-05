# FHES P1-03 埋点数据管道与报表 · 实施对账底稿（V1.0）

> **文档编号**：XYG-P1-03-IMPL-01
> **版本**：V1.0　**日期**：2026-11-06　**状态**：✅ 复验结论：P1-03 在真源中**已实现且闸口全绿、已随 V5.0.25 上线**（本底稿初版基于陈旧读取，部分"差距"已不实，详见下方【⚠️ 底稿修正】）
> **上位文档**：《后续 8 方案上线就绪度评估与落地设计 V1.0》§4.2（P1-03）
> **关联底稿**：P2-02 获客归因（已部署）、P2-03 文档代码对账规范（闸口）
> **SLOGAN**：询健康之道，祐生命之光

---

## ⚠️ 底稿修正（2026-11-06 复验 · 关键）

起草本底稿时对真源的读取止于 @22764，恰好错过 @22781 起的报表实现，导致 §1/§2 多项"缺口"判断**不实**。复验（真源 + 发布闸口 `fhes_release_gate.js`）结论如下：

| 原底稿判断 | 真源复验事实 | 处置 |
|---|---|---|
| §1 "无独立报表页（缺口 G2）" | `renderCloudFunnelReport()`(@22781) + `renderMyFunnelJourney()`(@22805) **已存在**，并在练习场景页挂载点 `fhesFunnelCard`/`fhesCloudFunnelCard`(@18233-18237) **已接线调用** | G2 实际已完成，无需新增 |
| §1 "ev() 主路径仍只写 quick_life_results" | `_trackFlush`(@22731) 写 `quick_life_results`（**有意保留为主回退链路**）+ (@22732) 写 `fhes_events`（新链路）；`fhesFunnelAggCloud`(@22756) 读 `fhes_events` | G1 实际已完成（双写分流已落地） |
| §2 G3 "事件命名空间未固化" | `FHES_EVENT_CODES`(@22724) 已含全部 14 个 `ev()` 调用码；`ev()`(@22730) 对未登记码**软告警**（非硬错） | G3 已完成 |
| §2 G4 "uid 脱敏未强制断言" | `hashUid`(@22723) 已用于 `_trackFlush` 落 `fhes_events.uid_hash`；契约点 `p1_03_mutation_guard`(M2) + `fhes_events_schema` 已 PASS | G4 已完成 |
| §2 G5 "报表无闸口断言" | `p1_03_mutation_guard`(required，**3 组变异 MUTATION_OK**：未登记码软告警 M1 / fhes_events 写失败主链路仍落库 M2 / 云读失败报表回退 M3) + `p1_03_cloud_probe`(warn) 已登记并 PASS | G5 已完成 |

**发布闸口实测（2026-11-06）**：`node fhes_release_gate.js` → **PASS=17 / FAIL=0 / WARN=0 · GATE=GREEN**；其中 `fhes_events_schema`/`p1_03_mutation_guard`/`p1_03_cloud_probe` 三项 P1-03 契约点全绿。

**⛔ 原 T2（移除 `_trackFlush` 对 `quick_life_results` 的回退写）严禁执行**：该双写是 `p1_03_mutation_guard` **M2 的断言前提**（"fhes_events 写失败 → 主链路 quick_life_results 仍落库"），移除会导致 required 契约点转 RED，违反"保护闸口"。故 T2 按"维持双写"闭环，而非"改为单写 fhes_events"。

**结论**：P1-03 工程实现 + 变异验证 + 上线取证**均已由既往轮次完成**，本底稿 T1-T3 与 T4 三新契约点均属**冗余**。原定 T7 部署亦已随 V5.0.25 上线。本期无需改码，仅做文档回填（见 §9 回填项：就绪度文档 §4.2 改 ✅ 实施定稿）。

---

---

## 0. 一句话目标与范围

把"行为事件"从测评结果表 `quick_life_results` 中**分流**到独立 `fhes_events` 表，并新增**轻量只读转化漏斗报表页**（客户端用户自看自身漏斗），复用既有 `ev()`/`fhesFunnelAgg()`。**不依赖 P0-02 配置中心、不依赖 P1-02 后台**，独立于缺失基座先行。

> 边界：本期只做"采集分流 + 用户自看漏斗"。顾问侧跨客户聚合、服务端 ETL 管道、渠道/UTM 归因归 P2-02 增强与后续轮，不在本期 MVP。

---

## 1. 现状实证（2026-11-06 真源代码实测）

| 实证 | 位置 | 结论 |
|---|---|---|
| `ev(code,payload)` 缓冲 | 客户端 @22716 | 已通 |
| `_trackFlush(uid)` → 双写 | 客户端 @22731（写 `quick_life_results`·**有意保留主回退链路**）+ @22732（写 `fhes_events`·新链路） | **已闭环（复验 2026-11-06）**：双写分流已落地，非缺口 |
| `fhesFunnelAgg()` 客户端漏斗聚合 | 客户端 @22734 | 已通，可复用 |
| `trackObserveProducts()` IntersectionObserver 曝光 | 客户端 @22733 | 已通 |
| `hashUid`（盐值脱敏） | 客户端 @22723 | 已通，已强制用于事件 `uid_hash` |
| `fhes_events` 已接线路由 | 客户端 @22732（写）/ @22756 `fhesFunnelAggCloud`（读云端聚合） | 表已存在、schema 契约已绿，读写全链路已通 |
| "转化漏斗" 报表 UI | `renderCloudFunnelReport()`(@22781) + `renderMyFunnelJourney()`(@22805)，挂载点 @18233-18237 | **已闭环（复验 2026-11-06）**：独立只读报表页已存在并已接线 |
| 闸口既有 P1-03 契约点 | `contract_points.json`：`fhes_events_schema`(PASS) / `p1_03_mutation_guard`(required·3 组变异全 MUTATION_OK) / `p1_03_cloud_probe`(warn) | 表结构 + 报表渲染(含降级) + 事件分流 + 脱敏断言**均已覆盖** |

> ⚠️ 本节初版（基于陈旧读取）所标"缺口 G1-G5"经 2026-11-06 复验**全部已闭环**，详见顶部【⚠️ 底稿修正】。结论修正为：**采集、分流、独立事件表、只读漏斗报表、命名空间、脱敏、闸口断言均已由既往轮次完成并随 V5.0.25 上线**，本期无需改码。

---

## 2. 差距清单（本轮需闭环）

| # | 差距 | 类型 | 处理方式 |
|---|---|---|---|
| G1 | `ev()` 行为事件仍写 `quick_life_results`，与测评结果混表 | 架构 | `_trackFlush` 按事件类型分流：测评结果 → `quick_life_results`（保持），行为/归因事件 → `fhes_events` |
| G2 | 无独立只读漏斗报表页 | 功能 | 客户端新增"我的转化漏斗"视图（读 `fhes_events`，复用 `fhesFunnelAgg`） |
| G3 | 事件命名空间未固化（新增事件未强制登记） | 契约 | 在中央 `FHES_EVENT_CODES` 登记全部 `code`，新增须登记（P2-02 已建此表，扩展即可） |
| G4 | uid 脱敏仅"已做"但未在事件写入路径强制断言 | 隐私 | 契约点断言：落 `fhes_events` 的 `uid_hash` 必为 `hashUid` 产物，禁止明文 uid |
| G5 | 报表无闸口断言（防"改绿"） | 质量 | 新增 `p1_03_report_render` 契约点 + 变异测试 |

---

## 3. 最小可上线范围（MVP）

1. **事件分流落表**：`ev()`/`_trackFlush` 行为事件改写 `fhes_events`（表结构 `code, t, uid_hash, payload, sys, created_at`）；`quick_life_results` 仅保留测评结果写入（向后兼容，不破坏既有逻辑）。
2. **只读漏斗报表页**：客户端新增"我的转化漏斗"页（不依赖 P0-02），展示 曝光→自查→报告→点击→预约 转化漏斗，数据来自 6QA9X `fhes_events`（按当前用户 `hashUid` 过滤）。
3. **命名空间与脱敏固化**：`FHES_EVENT_CODES` 登记 canonical 集合；落库强制 `uid_hash=hashUid(uid)`。
4. **契约点接入 P2-03 闸口**：新增 `p1_03_report_render`（报表渲染 + 漏斗数据正确），变异证非假绿。

---

## 4. 技术方案（文件 / 函数级）

### 4.1 事件分流（`publish-client-v412/fhes-workspace.html`）
- 定位 `_trackFlush`（@22717 附近）与写 `quick_life_results` 的调用（@16341/16349/16749/22731）。
- 新增判定：若事件 `payload.__kind==='behavior'`（或 `code` 属于 `FHES_EVENT_CODES` 行为集），走 `fhesCloud().database.from('fhes_events').insert(...)`；`__kind==='assess_result'` 维持 `quick_life_results`。
- 写入字段：`{code, t:Date.now(), uid_hash:hashUid(uid), payload, sys:'behavior', created_at:new Date().toISOString()}`。
- **向后兼容**：既有测评结果写入路径逐字节不变；仅增量分流行为事件。

### 4.2 事件命名空间（`FHES_EVENT_CODES`）
- 扩展既有中央登记表（P2-02 已建），canonical 行为集：
  `p_expo`（曝光）/ `selfcheck_start` / `selfcheck_done` / `report_view` / `p_click`（点击）/ `p_book`（预约）/ `comply_block`（合规拦截）/ `bind_consultant`（顾问绑定·来自 P2-02）。
- 规则：`ev(code,...)` 若 `code` 不在 `FHES_EVENT_CODES` 直接抛错（开发期捕获未登记事件）。

### 4.3 只读漏斗报表页（客户端）
- 新增视图 `renderMyFunnel()`（挂载点类比现有 tab 渲染）：`fhesCloud().database.from('fhes_events').select('*').eq('uid_hash', hashUid(curUid)).order('t')` → `fhesFunnelAgg(rows)` → 渲染 5 段漏斗（曝光/自查/报告/点击/预约）+ 各段计数 + 转化率。
- UI 复用既有卡片/进度条样式；纯只读，无写入、无 P0-02 依赖。
- 入口：客户端"家主页"或独立"数据"tab 加一个入口按钮。

### 4.4 隐私
- 所有 `fhes_events` 写入 `uid_hash` 必为 `hashUid(uid)`（盐 `fhes_salt_v48`）；契约点断言禁止明文 `uid` 字段落库。

---

## 5. 契约点（接入 `contract_points.json` + 闸口）

| 契约点 | 类型 | 断言要点 | 来源 |
|---|---|---|---|
| `fhes_events_schema` | required（已有·PASS） | 表结构 `code/t/uid_hash/payload/sys/created_at` 存在 | §4.2.4 |
| `p1_03_mutation_guard` | required（已有·PASS） | 事件分流逻辑变异可捕获 | 既有 |
| `p1_03_cloud_probe` | required（已有·PASS） | 云端 `fhes_events` 真实读写 | 既有 |
| **`p1_03_report_render`** | **required（新增）** | 报表页渲染 5 段漏斗且计数与 `fhesFunnelAgg` 一致；缺事件类型时降级不抛异常 | 本底稿 G2/G5 |
| **`p1_03_event_namespace`** | **required（新增）** | 全部 `ev()` 调用 `code` ∈ `FHES_EVENT_CODES`；未登记即报错 | 本底稿 G3 |
| **`p1_03_uid_hash`** | **required（新增）** | `fhes_events` 落库行 `uid_hash` === `hashUid(uid)`，无明文 `uid` 字段 | 本底稿 G4 |

新增三点须带**变异测试**证非假绿（基线 ALL PASS 才变异；变异须使断言失败再恢复）。

---

## 6. 验证方案

1. **单元/变异**：`_verify_p1_03_funnel.js` —— 构造行为事件序列，`fhesFunnelAgg` 输出 5 段计数正确；变异（篡改某段计数/删事件类型）使 `p1_03_report_render` 失败（证非假绿）。
2. **云库往返**：`_verify_p1_03_events.js` —— 真实写入 `fhes_events`（INSERT→SELECT→DELETE，自带清理），断言 `uid_hash` 为脱敏值（`p1_03_uid_hash`）。
3. **命名空间**：静态断言 `ev()` 全部调用码 ∈ `FHES_EVENT_CODES`（`p1_03_event_namespace`）。
4. **发布闸口**：`node fhes_release_gate.js` 须 **17+X PASS / 0 FAIL**（在既有 17 点上新增上述 3 点，全绿方可授权部署）。

---

## 7. 任务分解（有序·含文件/依赖）

| 序 | 任务 | 文件 | 依赖 | 产出 |
|---|---|---|---|---|
| T1 | 扩展 `FHES_EVENT_CODES` 行为集 + `ev()` 登记校验 | `publish-client-v412/fhes-workspace.html` | 无 | 命名空间固化 |
| T2 | `_trackFlush` 事件分流（behavior→`fhes_events`，assess→`quick_life_results`） | 同上 | T1 | G1 闭环·向后兼容 |
| T3 | 新增 `renderMyFunnel()` 报表视图 + 入口 | 同上 | T2 | G2 闭环 |
| T4 | 三份新契约点 + 变异/云库验证脚本 | `contract_points.json` + `_verify_p1_03_*.js` | T1-T3 | G3-G5 闭环 |
| T5 | 客户端四副本同步（`cp -p`）+ `_minify_css_only` 重生 `family.html` | 包根/ publish-client/ publish-personal | T1-T3 | 副本等价 |
| T6 | 跑发布闸口（17+X 全绿） | `fhes_release_gate.js` | T4-T5 | GATE GREEN |
| T7 | 主理人当轮授权部署 6QA9X | `workbuddy_sites_deploy` | T6 | 上线 |

> ⚠️ 客户端部署铁律：真源改动必即同步四副本 + 重生 min 部署件；资产闸 `family.html` ≤ 1,750,000 B；CRLF 纯；md5 锁随有意改动刷新。

---

## 8. 部署与回滚

- **部署**：仅客户端 6QA9X（`domainPrefix=xunyibao-family-health` / `appId=6QA9X`），`userAskedToPublish` 须主理人当轮显式授权。
- **回滚**：`_trackFlush` 分流为**增量分支**，旧 `quick_life_results` 路径未改；若报表异常，可经开关（`P1_03_FUNNEL_ENABLED`）降级隐藏报表页，事件仍正常落 `fhes_events`，不影响主流程。

---

## 9. 风险与未决

- **R1 跨云读取**：客户端报表读 6QA9X `fhes_events`，与 P2-02 relay 读 lrDReX 是两套通道，不冲突（各自云库）。
- **R2 数据量**：`fhes_events` 随行为事件增长，本期不做服务端聚合/分页，报表仅取当前用户 `uid_hash` 过滤，量级可控。
- **未决**：顾问侧"跨客户漏斗聚合"归 P2-02 增强（复用其 relay `aggregateAcq` 模式），不在本期；服务端 ETL 管道归后续轮（依赖数据规模与 P1-02）。
- **底稿漂移提示**：本底稿须随实现回填《后续 8 方案上线就绪度评估 V1.0》§4.2 状态（当前该文档仍标注 P1-03 为"部分可上线·未建报表页"，实现后应改为 ✅ 实施定稿）。

---

> **审批闸门**：本底稿落盘后，进入「工程师实现 → QA 验证 → 主理人授权部署」；任何上线须经主理人当轮显式授权（不跨轮）。
