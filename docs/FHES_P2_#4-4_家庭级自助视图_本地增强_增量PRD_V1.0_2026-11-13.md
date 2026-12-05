# FHES P2 · #4-4 家庭级自助视图（本地增强）· 增量 PRD V1.0（2026-11-13）

> **口径**：代码为权威源（客户端真源 `publish-client-v412/fhes-workspace.html`，现 **V5.0.33**）。本文件为 #4-4「本地增强」的组件级最小规格，供工程师实现前对齐；实现仍须先落本 PRD（铁律：先出规格再动码）。所有部署须经主理人当轮显式授权。
> **配套**：`FHES_P2实施规格与门禁清单_权威底稿_V1.0_2026-11-13.md` §2.4（#4-4 范围：仅本地视图增强 / 合规文案核对；跨账户治理留 #9）、§4 门禁清单、§5 风险。
> **上位样例**：`FHES_P2_#4-3_干预旅程_mini-PRD_V1.0_2026-11-13.md`（同构 0–9 章）。

## 0. 目标与范围
- **目标**：在家庭·主页（`mainTierOverview`）补齐「成员自查进度对照」视图，让家庭主理人一眼看清**每位成员完成了哪几阶（探微 / 问道 / 微医生）**；并对家庭视图全部文案做**合规逐处核对**（非医学评估口径），统一声明。
- **范围（MVP）**：
  1. 新增「家庭成员自查进度对照」卡（纯本地渲染，复用既有 `rptFamilyCoverage` / `rptMembersRings` / `rptFamilyHeatHtml`）。
  2. 对家庭视图所有出现「诊断 / 医学 / 诊」语义的文案逐处核对，按项目合规框架统一为「觉察 / 参考 / 非医学评估」，并补齐必要的免责声明。
- **不在此轮**：跨账户归户 / 聚合 / consent 遮挡（=`#9` 交付物，依赖 `fhesFidMemberBind:22742` 的 no-op TODO，本轮**不碰** `fid*` 云键族写通道与跨账户读取）。

## 1. 现状坐标（只读实证）
| 项目 | 坐标 | 说明 |
|---|---|---|
| 仪表盘宿主 | `renderDashboard()` `:5891` | 末尾 `:5925 renderFamCommon` / `:5926 renderFamConsensus` / `:5927 renderInterventionJourney`，均 `try/catch` 包裹 |
| 主页模板 | `mainTierOverview` `:165-189` | 含 `r2IdxCard`(fhi/memCount/sessRemain) / `r2AbnCard` / `famConsensusCard`(:184-187) / `interventionJourneyCard`(:188)；**无成员逐阶进度对照卡** |
| 数据明细模板 | `mainTierData` `:195-220` | 含趋势/分布/成员列表(:207-209 memberList)/共性关注项(:211-214 famCommonBox)/家庭动态(:215-218) |
| 复用·成员覆盖 | `rptFamilyCoverage(fm)` `:20500` | 返回每位成员 `tp.stages` 各阶 `done/tot`、`snap.score/has` —— **已算好，未被仪表盘调用** |
| 复用·完成度环 | `rptMembersRings(cov)` `:20509` | 输入 `rptFamilyCoverage` 结果，渲染成员完成度环（conic-gradient）—— 现仅报告页 `rptFamilyReportHtml` 用 |
| 复用·关注热力 | `rptFamilyHeatHtml(cm,fm)` `:20523` | 成员 × 关注项热力图（已算好，现仅报告页用） |
| 家庭共识免责 | `famConsensusInnerHtml` `:20483` | 已含「家庭共识视图基于成员自报，仅供家庭内部觉察参考，非医学评估」声明 |
| 合规框架 | 项目口径 | 「测诊练调陪证 → 测察练调陪证」；非医疗用语统一「觉察 / 参考 / 非医学评估」，禁草率全局替换，须逐处核对 |
| fid* 云键族 | `:940-955` + `fidMirror` | 已预留；跨账户归户 `fhesFidMemberBind:22742` 为 no-op TODO（#9 交付），本轮**不动** |

## 2. 数据模型（全部本地，零 fid* 云端读取）
- 成员逐阶进度直接复用 `rptFamilyCoverage(fm)` 的输出（本地 `localTestPlan(m.id)` + `rptSnapOf(m.id)`），**不触发任何 `fid*` 键读**。
- 无需新增 `localStorage` 键；渲染为纯派生视图（与 `renderFamConsensus` 同性质）。

## 3. 组件设计
### 3.1 新增函数（客户端真源）
- `renderFamCoverage(fm)`：调用 `rptFamilyCoverage(fm)` 得 `cov`；若 `cov` 为空直接 `return`；否则渲染：
  - 顶部：`rptMembersRings(cov)` 完成度环（每位成员 探微/问道/微医生 三阶聚合百分比）。
  - 中部：`rptFamilyHeatHtml(cm,fm)` 成员 × 关注项热力（调用 `rptFamilyCommon(fm)` 取 `cm`），呈现谁在哪些关注项上重叠。
  - 底部免责声明：`家庭成员自查进度基于本人本地自评，仅供家庭内部觉察参考，非医学评估`。
- 写入容器 `famCoverageBox`（见 §4 挂载点）；`getElementById('famCoverageBox')` 为空则静默 `return`。

### 3.2 复用（不重写）
- `rptFamilyCoverage`(:20500) / `rptMembersRings`(:20509) / `rptFamilyHeatHtml`(:20523) / `rptFamilyCommon` 全部直接复用。
- 样式沿用既有 `.card` / `.card-title` / `var(--*)` 变量，不引入新 CSS 类名体系。

### 3.3 合规文案逐处核对清单（实现时执行，逐处比对，禁全局替换）
| # | 位置 | 当前文案（核对） | 动作 |
|---|---|---|---|
| C1 | `:168` dashHero sub | 「汇总家庭成员的生活习惯自查与状态参考，一眼掌握全家节奏」 | 合规，保留 |
| C2 | `:20483` 共识免责 | 「家庭共识视图基于成员自报，仅供家庭内部觉察参考，非医学评估」 | 合规，保留；新卡复用同义声明 |
| C3 | `:5886` 共性引导 | 「建议全家一起调整：从共有关注项入手…」 | 合规，保留 |
| C4 | 新卡底部声明 | （新增） | 加「非医学评估」免责 |
| C5 | 全家庭视图扫描 | 检索「诊断 / 诊 / 病症 / 治疗」等 | 若出现且非合规框架词（测察练调陪证之「察」），改为「觉察 / 参考」；项目框架词「察」保留不误改 |
| C6 | `r2IdxCard`(:171-178) | 「家庭生活化指数 / 已授权 N 成员」 | 若「授权」语义易误解为医疗授权，统一为「已自查 N 成员」口径（与 `:5909 familyAuth` `已自查 N/M 成员` 对齐） |

> 合规核对以「逐处比对 + 仅改越界文案」为原则，禁止 `sed`/全局替换；改后须确保家庭视图所有声明口径一致（觉察 / 参考 / 非医学评估）。

## 4. 挂载点
1. **模板容器**：在 `mainTierOverview` 中，`famConsensusCard`(:184-187) 之后、`interventionJourneyCard`(:188) 之前插入：
   ```html
   <div class="card" id="famCoverageCard">
     <div class="card-title">家庭成员自查进度 <span class="sub" id="famCoverageSub">探微 / 问道 / 微医生 三阶对照</span></div>
     <div id="famCoverageBox"></div>
   </div>
   ```
2. **JS 调用**：`renderDashboard()` `:5926` `renderFamConsensus(fm)` 之后追加 `try{renderFamCoverage(fm)}catch(e){}`（与既有 try/catch 链一致）。

## 5. 升版联动与门禁（铁律，禁整跑 `fhes_release_gate.js`）
- 客户端升版 **V5.0.33 → V5.0.34**：
  - 四戳 `:292/:488/:500/:7443` 全改 `V5.0.34`（同 #4-3 坐标）。
  - `fhes_sku_fingerprint.json:2` `version`→V5.0.34（md5 字段 `bf561b9e…` 不动）。
  - `contract_points.json:62` `cmd`→`_preflight_local133.js V5.0.34`，重算该 json md5 回写 `_verify_advisor_slot.js:82` ZERO_REG 第4项（自指闭环）。
  - `_verify_cloud_sep.js:108` 断言→`version:'V5.0.34'`。
- 6 副本手动 `cp -p` 同步（**禁 `_sync_all92.js`**），重算 6 副本 md5 全等、`bareLF=0`、≤1,850,000B。
- 门禁子集：`_verify_cloud_sep.js` 30/30；`_verify_advisor_slot.js` 24/24（A23 零回归）；`_preflight_local133.js V5.0.34` 68/68（其内部版本戳断言须同步刷新为 V5.0.34）。

## 6. 资产闸预算
- 当前单文件 **1,804,009B**（#4-3 部署后），余量 **45,991B**（≤1,850,000B）。
- 本模块新增（1 卡 HTML + 1 函数 + 合规声明）增量控制在 **≤ ~8KB**；实现后须复核 `wc -c` 余量仍 >35KB，避免逼近上限（若超预算须回退或拆小）。

## 7. 风险与非目标
- **风险（低）**：纯本地视图增强 + 文案核对；复用既有已验证函数，无新状态机；须 6 副本同步 + 四戳 + 资产闸监控。
- **非目标**：跨账户归户 / 聚合 / consent 遮挡（#9）；`fid*` 云键写通道；顾问侧家庭编排；任意远端家庭数据拉取。

## 8. 验收标准
1. 家主页 `mainTierOverview` 出现「家庭成员自查进度」卡，以 `rptMembersRings` 渲染成员完成度环、`rptFamilyHeatHtml` 渲染关注热力；空成员时静默不报错。
2. 卡底部含「非医学评估」免责声明，口径与 `:20483` 共识声明一致。
3. 合规逐处核对 C1–C6 全部落实（保留合规项、修正越界项），家庭视图声明口径统一。
4. 零 `fid*` 云端读取 / 写入；不影响 `renderFamConsensus` / `renderInterventionJourney` 既有渲染。
5. 6 副本 md5 全等、bareLF=0；门禁子集全绿；升版联动四戳 + 6 锁一致。
6. 如经主理人授权部署：线上 curl 字节级一致、新函数 `renderFamCoverage` 命中。

## 9. 实施顺序（建议）
1. 落本 PRD（已完成）→ 2. 合规逐处核对 C1–C6（仅文案）→ 3. 写 `renderFamCoverage(fm)` + 模板容器 + `renderDashboard` 调用 → 4. 升版 V5.0.34 联动 → 5. 6 副本同步 → 6. 门禁子集 → 7. 反向字节证明 → 8. （若授权）部署 6QA9X + curl 复验。
