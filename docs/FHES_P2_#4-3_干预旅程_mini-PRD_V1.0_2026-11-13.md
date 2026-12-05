# FHES P2 · #4-3 干预旅程模块 · 组件级 mini-PRD V1.0（2026-11-13）

> **口径**：代码为权威源（客户端真源 `publish-client-v412/fhes-workspace.html`，现 V5.0.32）。本文为 #4-3 的组件级最小规格，供工程师实现前对齐；实现仍须先落本 PRD（铁律：先出规格再动码），所有部署须经主理人当轮显式授权。
> **配套**：`FHES_P2实施规格与门禁清单_权威底稿_V1.0_2026-11-13.md` §2.3（#4-3 最小规格）、§4 门禁清单、§5 风险。

## 0. 目标与范围
- **目标**：把报告内**只读静态**的「干预方案草案（周期表）」`rptPlanCycle`（`:20771` 内）升级为**可逐条打卡 / 勾选 / 追踪**的引导式干预旅程模块。
- **范围（MVP）**：3 个周期步骤（第1周 / 第2-4周 / 第30天后）可勾选完成、按序解锁、进度持久化、进度条展示。
- **不在此轮**：跨账户旅程同步（= #9 交付物）、顾问编排旅程、周期问卷自动扩展为任意维度微行动（列为后续扩展，非 MVP）。

## 1. 现状坐标（只读实证）
| 项目 | 坐标 | 说明 |
|---|---|---|
| 静态草案 | `rptConsultPlanHtml` 内 `:20771` `rptPlanCycle` 表（第1周/第2-4周/第30天后三行，含 目标/动作/追踪指标/复评时间） | 只读，不可推进 |
| 复用·状态机组件 | `stepRowHtml(o)` `:16822` | 已含 `o.done`/`o.locked` 状态着色、`o.n`(标题)/`o.state`(状态)/`o.d`(可展开详情, 经 `toggleStepDetail`)/`o.btn`(操作按钮)/`o.doneTxt`/`o.warn` |
| 复用·打卡模式 | `practiceCardHtml(mid)` `:15015` | 成熟「练习场」：按 `practiceEntry(mid,k)` 取 streak、连续天数、`checkInPractice` 打卡；可借鉴其「连续 N/目标 天 + 今天已打卡 ✓」呈现 |
| 挂载宿主 | `renderDashboard()` `:5891` | 以 id 容器模式挂载：`renderHomeHero`/`renderFamIdxDetail`/`renderWeiyishengHomeCard`/`renderLeiCard`/`renderFamCommon` 等，末尾 `try{renderFamCommon()}catch(e){}` `:5924` |
| 键族约定 | `localStorage`：`fhes_self_report_free_<mid>`(`:16796`)、`wb_fhes_pain_<pk>`(`:4666`)、`fhes_act_<pk>`、`fhes_elder_profile_<uid>` 等 | 键名 `fhes_<域>_<标识>`，JSON 序列化；新增键须沿用此约定 |

## 2. 数据模型（localStorage，仅本地，不触 fid* 云端）
- **键**：`fhes_intervention_journey_<mid>`（`mid` 缺省 `'me'`）。
- **结构**：
```json
{
  "updatedAt": 1700000000000,
  "steps": [
    {"id":"c1","period":"第1周","goal":"降低执行难度","action":"<micro||acts[0]||先做最容易启动的一件>","track":"<ind>","reassess":"第7天","status":"todo","doneTs":null},
    {"id":"c2","period":"第2-4周","goal":"稳定节律","action":"<actStr>","track":"打卡完成率；目标信号项严重度","reassess":"第30天","status":"locked","doneTs":null},
    {"id":"c3","period":"第30天后","goal":"复评与扩展","action":"视改善情况加入节奏与作息微调","track":"四象限变化；综合评分变化","reassess":"第60天","status":"locked","doneTs":null}
  ]
}
```
- 初始 steps 由 `rptPlanCycle` 的三行直接映射（action/track 复用其已算出的 `micro`/`acts`/`actStr`/`ind` 口径，避免重复计算逻辑）。
- **解锁规则**：`c[n].status` 初始 `c1=todo`、`c2/c3=locked`；仅当前序步骤 `done` 后下一序 `locked→todo`。

## 3. 组件设计
### 3.1 新增函数（客户端真源）
- `loadJourney(mid)` / `saveJourney(mid, obj)`：读写 `fhes_intervention_journey_<mid>`（try/catch 包裹，失败静默）。
- `renderInterventionJourney(mid)`：读取 journey，按 `stepRowHtml` 渲染每步；`o.done`/`o.locked` 控制着色；`o.n=period+' · '+goal`、`o.state`=状态文案（待启动/进行中/已完成/未解锁）、`o.d`=动作+追踪指标+复评时间、`o.btn`=「完成本步」按钮（`onclick="checkInJourney('<mid>','<id>')"`）。顶部加进度条（已完成/总数）。
- `checkInJourney(mid, id)`：置该步 `status='done'`、写 `doneTs`；解锁下一序 `locked→todo`；`saveJourney` 后 `renderInterventionJourney(mid)` 局部刷新。
- `openInterventionJourney()`：从报告页 `rptPlanCycle` 下方「开始干预旅程」按钮调用——`switchTab('home')` + `scrollIntoView` 到旅程容器。

### 3.2 复用（不重写）
- `stepRowHtml`(`:16822`) 直接承载状态机着色与详情展开（`toggleStepDetail` 已存在）。
- 进度条样式沿用既有 `cr-*` / `var(--*)` 变量，不引入新 CSS 类名体系。

## 4. 挂载点
1. **家主页**：`renderDashboard()` `:5891` 末尾（紧邻 `renderFamCommon` 之后）加 `try{renderInterventionJourney(mid)}catch(e){}`；并在**家主页 HTML 模板**对应区块加 `<div id="interventionJourneyBox"></div>` 容器（按现有 id 容器约定）。
2. **报告页入口**：`rptConsultPlanHtml` 的 `rptPlanCycle` 表（`:20787`）后追加「开始干预旅程」按钮（`onclick="openInterventionJourney()"`），形成「草案→旅程」衔接。

## 5. 升版联动与门禁（铁律，禁整跑 `fhes_release_gate.js`）
- 客户端升版 **V5.0.32 → V5.0.33**：
  - 四戳 `:292/:488/:500/:7443` 全改 `V5.0.33`。
  - `fhes_sku_fingerprint.json:2` `version`→V5.0.33（md5 字段 `bf561b9e…` 不动）。
  - `contract_points.json:62` `cmd`→`_preflight_local133.js V5.0.33`，重算该 json md5 回写 `_verify_advisor_slot.js:82` ZERO_REG 第4项（自指闭环）。
  - `_verify_cloud_sep.js:108` 断言→`version:'V5.0.33'`。
- 6 副本手动 `cp -p` 同步（**禁 `_sync_all92.js`**），重算 6 副本 md5 全等、`bareLF=0`、≤1,850,000B。
- 门禁子集：`_verify_cloud_sep.js` 30/30；`_verify_advisor_slot.js` 24/24（A23 零回归）；`_preflight_local133.js V5.0.33` 68/68。

## 6. 资产闸预算
- 当前单文件 1,798,166B，余量 **51,834B**（≤1,850,000B）。
- 本模块新增代码（4 函数 + 模板容器 + 按钮）控制在 **≤ ~15KB** 增量；实现后须复核 `wc -c` 余量仍 >35KB，避免逼近上限（若超预算须回退或拆小）。

## 7. 风险与非目标
- **风险（中）**：新增 UI 模块 + 状态持久化；须 6 副本同步 + 四戳 + 资产闸监控。
- **非目标**：跨账户旅程（#9）、云端同步旅程（仅本地 `fhes_intervention_journey_<mid>`，不写 `fid*`）、顾问侧编排、任意维度微行动自动扩展。

## 8. 验收标准
1. 家主页「干预旅程」区以 `stepRowHtml` 渲染 3 个周期步骤，状态着色正确（todo/locked/done）。
2. 勾选「完成本步」后该步变 done、下一序 locked→todo，刷新页面（localStorage）后状态保持。
3. 进度条反映已完成/总数；`o.d` 详情可展开（复用 `toggleStepDetail`）。
4. 报告页「开始干预旅程」按钮可跳到家主页旅程区。
5. 零 `fid*` 云端写入；6 副本 md5 全等、bareLF=0；门禁子集全绿；升版联动四戳+6锁一致。
6. 如经主理人授权部署：线上 curl 字节级一致、新函数命中。

## 9. 实施顺序（建议）
1. 落本 PRD（已完成）→ 2. 写 `loadJourney/saveJourney/renderInterventionJourney/checkInJourney/openInterventionJourney` → 3. 挂载（renderDashboard + 模板容器 + 报告按钮）→ 4. 升版 V5.0.33 联动 → 5. 6 副本同步 → 6. 门禁子集 → 7. 反向字节证明 → 8. （若授权）部署 6QA9X + curl 复验。
