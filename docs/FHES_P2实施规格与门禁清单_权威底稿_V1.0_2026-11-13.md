# FHES P2 实施规格与门禁清单 · 权威底稿 V1.0（2026-11-13）

> **口径**：代码为权威源（V5.0.30 真源 `publish-client-v412/fhes-workspace.html`）。本文为 #4 / #8 的权威实施规格与门禁清单；工程师实现须先落盘本底稿，再依此动码。所有部署须经主理人当轮显式授权。
> **真源基准线**：客户端 V5.0.30（四戳 :292/:488/:500/:7443 全 `V5.0.30`，已部署 6QA9X，1,796,027B，6 副本字节全等，资产闸余量 53,973B）；顾问端/relay `fhes-relay-svc/` = 1.1.7（lrDReX）。
> **stale 作废**：V3.9.135 / V4.13 / 旧 10 路子流程 PPT / `FHES_SIPOC业务流程图.html`(V3.9.104) / `FHES全栈架构图_V3.9.135.html` 一律作废，仅作历史追溯。

## 0. 范围与依赖

- **P2 = #4 四缺口（独立三项先行 + 家庭视图深治理待 #9）+ #8 业务流 PPT**。
- **#9（P0-01 fid 模型）进行中**：#4 家庭级自助视图的「跨账户归户 / 聚合 / consent 遮挡」= #9 交付物，本轮回避；其基础本地渲染不阻塞。
- 本底稿把 #4 拆为 4 项、#8 拆为 1 项文档产物，逐项给出现状坐标、改动点、风险、挂载点。

## 1. #4 四缺口 · 现状对账（只读实证）

| 缺口 | 判定 | 关键坐标 | 缺什么 |
|---|---|---|---|
| #4-1 自报解读 | implemented（复用通用引擎） | `selfReportInterpret:16772`→`unifiedRecommend:8655`→`renderUnifiedPush:8720`；宿主 `renderQuizSelfReport:16750` | 自由症状自报→解释链路偏薄（仅 `rptEmotionBodyHtml` 零散呈现） |
| #4-2 顾问推荐传导 | implemented（但徽标混淆·真 bug） | 真推送 `:17376 snap.recommended`/`:17396 顾问匹配`；本地误标 `:6653 isRec=prodRelatedHit`/`:6635`/`:15750 顾问推荐徽标` | 能量站产品卡把**本地自动匹配**误标「顾问推荐」，与真顾问推送来源混淆 |
| #4-3 自助干预旅程 | partial（仅静态草案） | 静态 `rptPlanCycle:20751`；复用组件 `stepRowHtml:16802`/`practiceCardHtml:15015` | 无面向终端用户的**引导式、可逐条打卡推进**的干预旅程模块 |
| #4-4 家庭级自助视图 | implemented（本地；深治理待 #9） | `renderDashboard:5891` 聚合指数/进度/异常排名/共识分歧/趋势；`fid*` 云键族 `:940-955`；`fhesFidMemberBind:22742` no-op TODO | 跨账户聚合 / consent 遮挡依赖 #9；家庭「自助行动」层偏状态呈现 |

**STUB 检查**：对 `敬请期待|TODO|stub|占位|待实现|功能建设中` 检索**未命中任何缺口相关占位**（仅 HTML `placeholder` 属性误命中）。四缺口均非空白占位，P2 定位为「增强 / 模块新建 / 去混淆」，非从零填补。

## 2. #4 实施规格（分四项）

### 2.1 #4-1 自报解读（增强，非从零）
- **改动**：在「自查报告 / 身心觉察」区（`rptEmotionBodyHtml` 附近，约 `:421/:4851/:16352`）补一个轻量「自由症状自报」入口，复用 `unifiedRecommend`→`renderUnifiedPush` 产出可读解读；明确标注「仅供参考 · 不含顾问评审」（沿用 `:16772` 合规口径）。
- **文件**：`fhes-workspace.html` 单文件（6 副本同步）。
- **风险**：低。不改四戳语义外的结构，不引入新依赖。

### 2.2 #4-2 顾问推荐传导（徽标去混淆 · 真 bug 修复）★本轮首做
- **现状**：能量站产品卡 `:6653` `isRec=(recAllowed!==false)&&prodRelatedHit(p,abnSet)` 由**本地** `prodRelatedHit(:6635)` 算出，却在 `:15750` 渲染「顾问推荐」徽标；真正顾问推送走 `:17376 snap.recommended` / `:17396 顾问匹配` 徽标。两类来源混为一谈。
- **改动**：将 `:6653` 本地匹配徽标文案改为「为你推荐」（或去除「顾问」字眼），与 `:17396` 真实顾问推送「顾问匹配」徽标区分；保留真顾问推送链路与 `app.js:8578-8581 fhesComplyGate` 合规硬拦截不动。
- **风险**：低。纯徽标/文案区分，逻辑最小改动。

### 2.3 #4-3 自助干预旅程（新建引导式模块 · 最大构建）
- **现状**：仅报告内静态「干预方案草案（周期表）」`rptPlanCycle:20751`（只读，不可推进）；可复用 `stepRowHtml:16802`（含 `locked/done` 状态机）/ `practiceCardHtml:15015`（问道练习场陪伴）。
- **改动**：新建「干预旅程」视图，把静态草案升级为**可逐条打卡 / 勾选 / 追踪**的旅程；状态机复用 `stepRowHtml` 的 `locked/done`；进度持久化到 `localStorage`（沿用既有键族约定，不触碰 `fid*` 云端治理）。
- **挂载点**：家主页 `dashboard`（`renderDashboard:5891` 区域）新增子区块，或自查报告后「开始干预旅程」按钮。
- **风险**：中。新增 UI 模块 + 状态持久化；须 6 副本同步 + 四戳 + 资产闸（余量 53,973B 须监控，避免逼近上限）。建议先出组件级 mini-PRD 再动码（本底稿 §2.3 即最小规格）。

### 2.4 #4-4 家庭级自助视图（基础本地渲染已可用；深治理待 #9）
- **现状**：`renderDashboard:5891` 已聚合家庭综合指数 / 成员自查进度 / 异常排名 / 家庭共识·分歧 / 趋势与分布图；`fid*` 云键族 `:940-955` + `fidMirror` 已预留。跨账户归户 `fhesFidMemberBind:22742` 是 no-op TODO，依赖 #9。
- **改动（P2 范围）**：仅做本地视图增强 / 合规文案核对；**不动跨账户治理**。跨账户聚合与 consent 遮挡留待 #9 交付后对接。
- **风险**：低（仅本地增强）。深治理 = #9 交付物，本轮回避。

## 3. #8 业务流 PPT（文档产物 · 基于 V5.0.30）

- **作废**：`FHES_SIPOC业务流程图.html`(V3.9.104)、旧 10 路子流程 PPT(V3.9.x)、`FHES全栈架构图_V3.9.135.html` 等。
- **主流程**：测评→报告→购买 全链（入口 `switchTab:5238` → 测评 `switchStageTab:16684` → 报告 `openReportView:19612` → 购买 `bookProduct:17210`）。
- **8 子流程（按 V5.0.30 真源重拆，替换旧 10 路）**：

| # | 子流程 | 代码入口 / 锚点 | 状态 |
|---|---|---|---|
| 1 | 探微初查（身心基线 36 题） | `switchStageTab(0)`/`tanwei:16684`；`:2537/:6770/:9340` | ✅ |
| 2 | 问道适宜改进（57 题深度自评） | `switchStageTab(1)`/`wendao:16684`；`:6775/:7538` | ✅ |
| 3 | 微壹生精报（日新状态回顾 / 年度健康报告） | `weiyisheng:6436/:6533/:6560`；显示别名「微医生」`:12446` | ✅ |
| 4 | 自查报告（六根 / 34 项 / 身心觉察 / child / elder） | `specSheetById:9303`；`openReportView:19612`；快查 `:421` | ✅ |
| 5 | 顾问推荐接收（问顾问 AI + 顾问报告送达） | `callAdvisor:17327`；`openNotifCenter:70`；`advisorDot:130` | ✅ |
| 6 | 购买下单（产品码核销 / 角色权益码） | `bookProduct:17210`；`openRoleCodeModal:10998`；`switchProdSub:18127` | ✅（P0-03 模型） |
| 7 | 家庭数据 / 家庭级自助视图 | 家庭看板 `switchHomeSub('main'):129`；`renderDashboard:5891` | ⚠ 依赖 #9（标注） |
| 8 | 干预旅程（打卡 / 复盘 / 生活赋能指数） | `openCheckin:13771`；`openCheckinHub:13760`；生活赋能指数 `:6424` | ✅（#4-3 增强后更完整） |

- **交叉索引**：复用 `FHES_文档代码对照索引_V1.md` 刷新到 V5.0.30，确保「文件↔业务流」可追溯。
- **交付**：`workbuddy-pptx` 生成 `.pptx`（1 主 + 8 子，每流程覆盖「业务流 / 所需文件 / 判定逻辑」）。

## 4. 实施顺序与门禁清单

### 4.1 顺序（风险从低到高）
1. **#4-2 徽标去混淆**（低风险 bug 修复）★本轮首做
2. **#4-1 自由症状自报增强**（低）
3. **#8 业务流 PPT**（文档产物，独立 skill）
4. **#4-3 干预旅程模块**（中，最大构建，建议 mini-PRD 后动码）
5. **#4-4 仅本地增强**（低）；深治理待 #9

### 4.2 每次客户端面改动必过门禁（子集，禁整跑 `fhes_release_gate.js`）
- [ ] 改客户端真源 `publish-client-v412/fhes-workspace.html`
- [ ] 升版 V5.0.30→V5.0.31：四戳 `:292/:488/:500/:7443` 全改 `V5.0.31`
- [ ] `fhes_sku_fingerprint.json:2` `version`→`V5.0.31`（md5 字段不动）
- [ ] `contract_points.json:62` `cmd`→`V5.0.31`，重算该 json md5，回写 `:18-23 version_source_matches_fingerprint`
- [ ] `_verify_advisor_slot.js:82` ZERO_REG 第 4 项 cp.json md5 **自指闭环**（＝上一步算出的新 md5）
- [ ] 6 副本手动 `cp -p` 保 CRLF（**禁跑 `_sync_all92.js`**），重算 6 副本 md5 全等、`bareLF=0`
- [ ] 资产闸：单文件 ≤1,850,000B（余量监控，警惕 #4-3 新增模块逼近距离）
- [ ] 门禁子集验证：`node _verify_cloud_sep.js`（须同步改 `:108` 断言 `version:'V5.0.31'`）→ 30/30；`node _verify_advisor_slot.js` → 24/24；`node _preflight_local133.js V5.0.31` → 68/68
- [ ] 反向字节证明：除声明改动外零漂移

### 4.3 禁跑清单（铁律，违者断链/真实云写）
- `_sync_all92.js`（覆盖 487B 跳转壳）
- `fhes_release_gate.js`（`:76-81 execSync` 含 `DELETE fhes_relay_events` 整表删 + 真实云写）
- `_verify_relay_cloud.js:102` / `_verify_online_sep01.js:189` / `_g9b_apply.js:51` / `_verify_p1_03_events_probe.js` / `fhes_sku_export.js` 非 `--check`

### 4.4 部署铁律
- 所有部署须主理人**当轮显式授权**。
- 客户端源仅 `publish-personal/`→6QA9X（`?sharecode=KZGFZR2XWI`）；顾问/relay 源仅 `fhes-relay-svc/`→lrDReX（`?sharecode=VKBTMFSNEY`）。两 sharecode 作用域不同、不互相替代。
- B 方法真实 JWT 取证仅主理人 Console 执行；token 不出浏览器 / 不落盘 / 不打印。

## 5. 风险与待决
- **#4-3 干预旅程**为最大构建，建议先出组件级 mini-PRD（或本底稿 §2.3 即最小规格）再动码；资产闸余量须紧盯。
- **#8 PPT** 须基于 V5.0.30 真源锚点，勿用 stale 文档；子流程 7 须标注「⚠ 依赖 #9 fid 模型（P0 进行中）」。
- **#4-4 深治理** = #9 交付物，本轮回避，仅本地增强。
- 任何客户端面改动均触发 V5.0.31 升版联动（四戳 + sku 指纹 + cp.json + 6 锁自指闭环），不得跳过。

## 6. 实施记录（滚动）

- **2026-11-13 · #4-2 顾问推荐传导徽标去混淆（首个落地项）**：
  - **改动**：`publish-client-v412/fhes-workspace.html` 能量站产品卡 `:6660` 与 `tanweiDwBoxHtml:15750` 的**本地自动匹配**徽标由「顾问推荐」更正为「为你推荐」；真顾问推送仍为 `:17396`「顾问匹配」（`renderAdvisorRecs` 经 `KEYS.syncReport.snap.recommended`，含 `fhesComplyGate` 合规硬拦截）。两类来源彻底区分。
  - **升版联动**：四戳 `:292/:488/:500/:7443` → V5.0.31；`fhes_sku_fingerprint.json:2` version→V5.0.31（md5 字段 `bf561b9e…` 不动）；`contract_points.json:62` cmd→`_preflight_local133.js V5.0.31`，重算 md5=`<TOKEN_REDACTED>` 回写 `_verify_advisor_slot.js:82` ZERO_REG 自指闭环；`_verify_cloud_sep.js:108` 断言→`version:'V5.0.31'`.
  - **6 副本**手动 `cp -p` 同步（禁 `_sync_all92.js`），md5 全等 `<TOKEN_REDACTED>`、bareLF=0、1,796,246B ≤ 1,850,000B。
  - **门禁子集全绿**：`_verify_cloud_sep.js` 30/30 PASS；`_verify_advisor_slot.js` 24/24 ALL_PASS（A23 零回归）；`_preflight_local133.js V5.0.31` 68/68 ALL PASS。
  - **状态**：已实现 + 门禁全绿 + **已部署 6QA9X（verified=true，线上逐字节一致 `5b087c9e…`）**。线上复验 HTTP 200 / 1,796,246B / md5 与本地真源全等 / 四戳 V5.0.31 全现 / 徽标「为你推荐」已生效。

- **2026-11-13 · #4-1 自由症状自报增强（第二项落地）**：
  - **改动**：`publish-client-v412/fhes-workspace.html` 新增 `selfReportFreeSymptom(mid)`（`:16785`）+ `saveFreeSymptom(mid)`（`:16793`）；在 `renderQuizSelfReport`（`:16757` 后）拼装，于「自测解读」下新增「自由症状自报」入口——`localStorage` 持久化自由文本、标注「仅供参考 · 不含顾问评审，建议结合探微初查 / 身心觉察定位本源」。复用既有 `escHtml`，不臆造解读引擎（捕获+回显+合规标注，对应 Explore 实证「自由自报→解释链路偏薄」）。
  - **升版联动**：四戳 `:292/:488/:500/:7443` → V5.0.32；`fhes_sku_fingerprint.json:2` version→V5.0.32（md5 字段 `bf561b9e…` 不动）；`contract_points.json:62` cmd→`_preflight_local133.js V5.0.32`，重算 md5=`<TOKEN_REDACTED>` 回写 `_verify_advisor_slot.js:82` ZERO_REG 自指闭环；`_verify_cloud_sep.js:108` 断言→`version:'V5.0.32'`.
  - **6 副本**手动 `cp -p` 同步（禁 `_sync_all92.js`），md5 全等 `<TOKEN_REDACTED>`、bareLF=0、1,798,166B ≤ 1,850,000B。
  - **门禁子集全绿**：`_verify_cloud_sep.js` 30/30 PASS；`_verify_advisor_slot.js` 24/24 ALL_PASS（A23 零回归）；`_preflight_local133.js V5.0.32` 68/68 ALL PASS。
  - **状态**：已实现 + 门禁全绿 + **已部署 6QA9X（verified）**。部署工具回报 `SITES_START_FAILED` 为就绪探针 60s 超时**假阴性**；经 curl 纯 GET 只读复验：HTTP 200 / SIZE 1,798,166B / live md5 `<TOKEN_REDACTED>` **与本地真源逐字节一致**；`selfReportFreeSymptom`/`saveFreeSymptom` 已上线、`为你推荐`（#4-2）仍在、零 V5.0.31 残留。结论：**V5.0.32 已正式上线 6QA9X**，以字节级复验为准。

- **2026-11-13 · #8 业务流 PPT（文档产物 · 独立 skill · 进行中）**：
  - **规格**：底稿 §3（1 主流程 + 8 子流程，基于 V5.0.32 真源重拆，替换作废旧 10 路）；每流程覆盖「业务流 / 所需文件 / 判定逻辑」；子流程 7 须标注「⚠ 依赖 #9 fid 模型（P0 进行中）」。
  - **交叉索引**：`docs/FHES_文档代码对照索引_V1.md` 已刷新至 V5.0.32（覆盖原 V4.99.15 stale 自动生成版），含「文件↔业务流」对照、6 副本路径与部署域、门禁/版本铁律摘录。
  - **PPT 生成**：`workbuddy-pptx` 技能后台逐页生成完成（项目目录 `docs/FHES_业务流PPT/`，文件 `FHES_业务流全景.pptx`，**10 页＝封面+主流程+8子流程**，通用场景·医疗青绿配色·雅黑/黑体；每页覆盖「业务流/所需文件/判定逻辑」，子流程7标注「⚠ 依赖 #9」；全页 lint 通过）。
  - **状态**：交叉索引已落盘（刷新至 V5.0.32）；PPT 已交付（10 页，逐页校验通过）；纯文档产物，无部署动作。

- **2026-11-13 · #4-3 干预旅程模块（组件级 mini-PRD 已落盘 · 待动码）**：
  - **依据**：主理人 AskUserQuestion 回执选「先出 mini-PRD」再动码（中风险最大构建）。
  - **现状坐标（只读实证）**：静态草案 `rptPlanCycle`（`:20771` 内，3 周期行）只读不可推进；复用 `stepRowHtml(o)`（`:16822`，含 `done`/`locked` 状态机、`o.d` 经 `toggleStepDetail` 展开、`o.btn`）；打卡模式参考 `practiceCardHtml(mid)`（`:15015`，streak/连续天数/`checkInPractice`）；宿主 `renderDashboard()`（`:5891`）id 容器挂载；localStorage 键族 `fhes_*`/`wb_fhes_*`（如 `:16796`、`wb_fhes_pain_:4666`）。
  - **PRD 落盘**：`docs/FHES_P2_#4-3_干预旅程_mini-PRD_V1.0_2026-11-13.md`（V1.0）。含：目标/范围（MVP=3 周期步可打卡按序解锁+进度条）、数据模型（localStorage `fhes_intervention_journey_<mid>`，3 步由 rptPlanCycle 三行映射，locked→todo 解锁链）、新增函数（load/save/render/checkIn/open）、复用 stepRowHtml、挂载点（renderDashboard 末尾+家主页模板容器+报告页「开始干预旅程」按钮）、升版 V5.0.32→V5.0.33 联动、资产闸预算（余量 51,834B，模块增量 ≤~15KB）、风险/非目标、验收标准、实施顺序。
  - **状态**：**已实装并部署 6QA9X（主理人当轮显式授权）**——按 PRD 动码完成：新增 6 函数（journeyPlanSteps/loadJourney/saveJourney/renderInterventionJourney/checkInJourney/openInterventionJourney），挂载（renderDashboard 末尾 + 家主页 mainTierOverview 容器 interventionJourneyBox + 报告 rptPlanCycle 后「开始干预旅程」按钮）；升版 V5.0.32→V5.0.33（四戳 + fhes_sku_fingerprint + contract_points cmd + ZERO_REG 自指 + cloud_sep 断言）；6 副本 cp -p 同步（md5 `901dbf11…`/1,804,009B/纯CRLF）；门禁子集全绿（cloud-sep 30/30、advisor-slot 24/24 A23零回归、preflight V5.0.33 68/68、webclient_slot 26/26）；线上 curl 字节级复验一致（live md5=`901dbf11…`，新函数命中，无 V5.0.32 残留）。

- **2026-11-13 · #4-4 家庭级自助视图（本地增强 · 增量 PRD 已落盘 · 待动码）**：
  - **依据**：主理人第二条指令「下一步可据授权推进 #4-4 本地增强」；底稿 §2.4 范围＝仅本地视图增强 / 合规文案核对，跨账户治理留 #9。
  - **现状坐标（只读实证）**：仪表盘 `renderDashboard()`（`:5891`）`mainTierOverview`（`:165-189`）已含 hero/家庭生活化指数卡/高频关注项/家庭共识视图/我的干预旅程（#4-3 新增），**缺成员逐阶进度对照**；`rptFamilyCoverage`（`:20500`）/`rptMembersRings`（`:20509`）/`rptFamilyHeatHtml`（`:20523`）已算好但仅报告页调用；`fid*` 云键族（`:940-955`）+ `fhesFidMemberBind:22742` no-op TODO 依赖 #9。
  - **PRD 落盘**：`docs/FHES_P2_#4-4_家庭级自助视图_本地增强_增量PRD_V1.0_2026-11-13.md`（V1.0）。含：目标/范围（MVP=新增「家庭成员自查进度对照」卡 + 合规文案逐处核对 C1–C6；不动跨账户治理）、数据模型（零 fid* 读取，复用 rptFamilyCoverage 派生）、新增函数（renderFamCoverage(fm)）、复用（rptMembersRings/rptFamilyHeatHtml/rptFamilyCommon）、挂载点（mainTierOverview 在 famConsensusCard 后插入 famCoverageCard + renderDashboard:5926 后 try 调用）、升版 V5.0.33→V5.0.34 联动、资产闸预算（现 1,804,009B，余量 45,991B，增量 ≤~8KB）、风险/非目标、验收标准、实施顺序。
  - **状态**：**已实装并部署 6QA9X（主理人当轮显式授权「开动」）**——按 PRD 动码完成：新增 `renderFamCoverage(fm)` 函数（复用 rptFamilyCoverage/rptMembersRings/rptFamilyHeatHtml，零 fid* 读取）+ 家主页 `mainTierOverview` 容器 `famCoverageCard`/`famCoverageBox` + `renderDashboard`（`:5927` 后）调用；合规逐处核对 C1–C6（含 C6 静态占位「已授权」→「已自查」）；升版 V5.0.33→V5.0.34（四戳 + fhes_sku_fingerprint + contract_points cmd + ZERO_REG 自指 + cloud_sep 断言）。6 副本 cp -p 同步（md5 `<TOKEN_REDACTED>`/1,805,502B/纯CRLF）；门禁子集全绿（cloud-sep 30/30、advisor-slot 24/24 A23零回归、preflight V5.0.34 68/68）；线上 curl 字节级复验一致（live md5=`<TOKEN_REDACTED>`，新函数命中，V5.0.33 仅 changelog/溯源注释 2 处良性残留）。跨账户治理（#9）未触碰。

## 7. 变更记录
- V1.0（2026-11-13）：依据两轮只读调研（客户端 #4 四缺口 + #8 流程基础）落盘；#4 拆 4 项、#8 拆 1 文档产物；含门禁清单与禁跑清单。
