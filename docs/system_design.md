# FHES 六步闭环「练→调→证」数据回流 — 系统架构设计 + 任务分解

> 架构师：高见远（Gao）｜基于 PRD（`PRD_FHES_six_step_roadmap_P0_P5.md`，产品经理 许清楚）+ 现有架构事实
> 版本基线：V3.9.105 → 本方案目标版本 **V3.9.106**（首切 P0+P1）
> 范围：本回合只出架构与任务计划，不写实现代码。

---

## 1. 实现方案与框架选型

### 1.1 路线确认：**路线 B（扩展现有 WorkBuddy 云桥 KV，不建 Supabase）**

现有系统是「单文件 HTML + WorkBuddy 发布 + 目录决定应用 + 分站部署 + 无鉴权 KV + 轮询架构」。Supabase 的密钥注入、订阅（realtime）、沙箱外数据访问都与该架构冲突，改造成本被低估。**确认路线 B**。

### 1.2 关键架构洞察（采纳并落地，含一处工程修正）

PRD 洞察：**训练任务 / 打卡 / 顾问解读 / 报告历史不需要新增云桥端点**——它们应挂进既有的 `KEYS.family` v2 同步模型，随整个 family JSON 通过现有云桥轮询同步，零新端点、零新基础设施。

**工程修正（必须说明）**：经核对真源 `src/client/app.js`，家庭对象的跨端合并由 `mergeFamObj` → `_famMergeGroup`（L1549-1561）实现。该函数只在 group 级搬运**它已知的字段**（`group`/`logs`/`history`/`members`/`removed`），其余字段以「本地 A 为基底」构造 `out`，**云端 B 侧独有的新字段（如顾问新建、本地尚不存在的 `trainingTasks`）在 `pullSelfCloud`→`mergeFamilyVal` 时会被丢弃**（L1553 `for(var k in A)out[k]=A[k]` 只拷贝本地字段，L1558 也只覆盖已知字段）。

因此落地分两层：
- **客户端原创数据（打卡 `checkins`、复测 `reportsHistory`）**：直接嵌套进 `KEYS.family`（`groups[].logs` / `groups[].history`）。客户端是 family 的拥有者并负责 push，顾问端通过既有 `c.cloudFamily`（经 `pickSelfFamily`，顾问端 `syncAll` 已装载）免费读到，**无需新读路径**。安全。
- **顾问原创数据（训练任务 `trainingTasks`）**：需从顾问端回流到客户端。两种落点，二选一（**默认推荐方案 A**）：
  - **方案 A（默认·零 merge 核心改动，最稳）**：作为**独立 selfData 兄弟键** `wb_fhes_u_<uid>_training_tasks`，完全复用 `consTriConfirm`（顾问端 L1995-2016）的写回范式——读取云端已有 `selfData` → 只改一个键 → `POST /api/user/:accountId`。客户端在 `pullSelfCloud` 的「逐键合并」分支（`for k in sd.data`，L7639-7647）天然落地（云端有、本地无 → 直接写入）。**不触碰 104 套件守护的 merge 核心**。
  - **方案 B（贴合 PRD 字面·需改 merge 核心）**：嵌套进 `groups[].members[].trainingTasks`，但必须对 `_famMergeGroup`/`_mergeMembers` 做**最小向后兼容增强**（深合并未知字段 + 按 `id` 并数组成员）。改动局部、可测试，但需 T9 冒烟证明零回归。

> 文档其余部分以**方案 A** 为主线描述（风险最低、与既有 `TRI_CKEY`/`CONF_CKEY` 范式一致）；方案 B 作为可选变体列入「待明确事项」。无论选哪种，**都不新增云桥端点**。

### 1.3 为什么不需要新端点（闭环数据流）

```
顾问端 ──POST /api/user/:accountId(selfData 含 trainingTasks)──▶ 云桥KV
                                                        │
客户端 ◀──GET /api/users(2.5s轮询) pullSelfCloud 合并──┘
客户端 ──POST /api/user/:id(selfData 含 checkins/reportsHistory)──▶ 云桥KV
                                                        │
顾问端 ◀──GET /api/all(12s轮询) syncAll→c.cloudFamily──┘
顾问端 ──POST /api/opinion/:cid(结构化解读)──▶ 云桥KV
                                                        │
客户端 ◀──GET /api/submit/:cid(2.5s轮询)→KEYS.syncReport──┘
```
整条链路复用既有 `POST /api/user/:id`、`GET /api/users`、`GET /api/all`、`GET /api/submit/:cid`、`POST /api/opinion/:cid` 五类端点。P3 解读复用既有 opinion/report 通道。

---

## 2. 文件列表（精确到真源 src/）

> 禁止直接改单文件产物（`fhes-workspace.html` / `fhes-consultant-platform.html`）；改 `src/` 真源后 `_build.js` 重新拼装，`_sync_all91.js` 同步 5 副本。

### 客户端（C 端自助）
| 路径 | 改动性质 | 说明 |
|---|---|---|
| `src/client/app.js` | 改 | `defaultFamily` 加新字段默认空数组；`famData`/`saveFam` 兼容；T3「今天要处理」卡片 + 打卡逻辑（改 `renderToday`）；T5 复测追加 `reportsHistory`；T6 从 `KEYS.syncReport` 渲染解读与历史对比；T1 merge/兄弟键读路径 |
| `src/client/styles.css` | 改 | 任务卡、打卡按钮、完成度/预警、报告对比样式 |
| `src/client/index.html` | 改（小） | 仅必要时加 DOM 容器（多数由 JS `innerHTML` 注入，无需改） |

### 顾问端（B 端工作台）
| 路径 | 改动性质 | 说明 |
|---|---|---|
| `src/consultant/app.js` | 改 | T2 训练任务 CRUD UI（创建/编辑/删除/分配成员，写回客户端 selfData，复刻 `consTriConfirm`）；T4 完成度追踪 + 未打卡预警（读 `c.cloudFamily` + 兄弟键）；T5 周期结束触发复测标记；T6 `cloudPublish` 注入结构化解读 |
| `src/consultant/styles.css` | 改 | 顾问任务看板、完成度进度条、预警红标样式 |
| `src/consultant/index.html` | 改（小） | 任务管理页容器 |

### 工程/测试（根目录，不改构建链）
| 路径 | 改动性质 | 说明 |
|---|---|---|
| `_build.js` | **不改** | 函数式 `replace` 拼装 `@@STYLE@@`/`@@SCRIPT@@`，已满足 |
| `_sync_all91.js` | **不改** | 同步 5 副本目录 |
| `_smoke_all.js` | 改 | SUITES 数组追加新套件 `_smoke_closedloop_v3106.js` |
| `_smoke_compliance.js` | 改（小） | 确认新增文案过 69 项禁用词（BANNED/vocabOld/modsOld）零残留 |
| `docs/_smoke_closedloop_v3106.js`（新建） | 新建 | 领域断言：默认值/合并/回流/不覆盖 |

**不新建模块文件**：构建链只拼 `index.html`+`styles.css`+`app.js`，无打包器；新逻辑一律内联进 `app.js`（与现有全量逻辑同处），避免新增占位符与 `_build.js` 改动（KISS、符合现状）。

---

## 3. 数据结构与接口（JSON Schema 草案）

### 3.1 `KEYS.family` v2 扩展（在既有 group 上新增字段）

```jsonc
// 既有结构：{ v:2, activeId, groups:[FamilyGroup], tombstones? }
// FamilyGroup 在既有 {id,group,members,logs,history,removed,updatedAt} 上扩展：
{
  "id": "FG-XXXX",
  "group": { "name": "张先生的家庭", "plan": "family_basic",
             "sessions": {"used":0,"total":6}, "expires": "" },
  "members": [ Member ],                 // 既有，Member 新增 trainingTasks
  "logs":     [ LogEntry ],             // 既有；新增 type:'checkin'/'task'/'retest'
  "history":  [ ReportRecord ],         // 既有（保留）
  "reportsHistory": [ ReportRecord ],   // ★新增：周期复测历史（追加，不覆盖）
  "removed":  [ {"id": "...", "at": 0} ],
  "updatedAt": 1730000000000
}
```

### 3.2 Member 新增字段
```jsonc
{
  "id": "me" | "P<PHONE_REDACTED>",          // 既有标识
  "name": "张先生", "relation": "本人", "gender": "男", "age": 42,
  "role": "owner", "isMinor": false, "phone": "<PHONE_REDACTED>",
  "updatedAt": 1730000000000,
  "trainingTasks": [ TrainingTask ]     // ★新增：顾问分配的训练任务（方案A下改存兄弟键）
}
```

### 3.3 新增数据对象 Schema

**TrainingTask**（顾问创建）
| 字段 | 类型 | 必填 | 示例 |
|---|---|---|---|
| id | string | ✅ | `"TT-1730000000001"` |
| memberId | string | ✅ | `"me"` / `"P<PHONE_REDACTED>"` |
| title | string | ✅ | `"每日饮水 1500ml"` |
| desc | string | ❌ | `"分次完成，记录感受"` |
| goal | string | ❌ | `"改善饮水规律性"` |
| freq | enum | ✅ | `"daily"\|"weekly"\|"monthly"` |
| startAt | long(ms) | ✅ | `1730000000000` |
| dueAt | long(ms) | ❌ | `1730592000000` |
| status | enum | ✅ | `"todo"\|"doing"\|"done"` |
| createdBy | enum | ✅ | `"consultant"\|"client"` |
| createdAt | long | ✅ | `1730000000000` |
| updatedAt | long | ✅ | `1730000000000` |

**Checkin**（客户端打卡）
| 字段 | 类型 | 必填 | 示例 |
|---|---|---|---|
| id | string | ✅ | `"CK-1730000000001"` |
| taskId | string | ✅ | `"TT-1730000000001"` |
| memberId | string | ✅ | `"me"` |
| at | string(ISO) | ✅ | `"2026-10-01 08:30"` |
| note | string | ❌ | `"已完成，轻微腹胀"` |
| done | bool | ✅ | `true` |

**ReportRecord**（周期复测 / reportsHistory）
| 字段 | 类型 | 必填 | 示例 |
|---|---|---|---|
| id | string | ✅ | `"RP-2026Q4-me"` |
| cycle | string | ✅ | `"2026-Q4"` |
| memberId | string | ✅ | `"me"` |
| at | string(ISO) | ✅ | `"2026-12-20 10:00"` |
| snapshot | object | ✅ | `{"score":78,"indices":[{"k":"sleep","v":72}]}`（轻量快照，不存全量） |
| summary | string | ❌ | `"本轮睡眠维度提升 6 分"` |
| advisorInterpretation | AdvisorInterpretation\|null | ❌ | 见下（P3 也可走 opinion 通道） |

**AdvisorInterpretation**（P3 结构化解读）
| 字段 | 类型 | 必填 | 示例 |
|---|---|---|---|
| text | string | ✅ | `"结合两轮复测，睡眠相关习惯已趋稳…"` |
| highlights | string[] | ❌ | `["睡眠+6","精力+3"]` |
| by | string | ✅ | `"王顾问"` |
| at | long | ✅ | `1730592000000` |

> 类图见 `docs/class-diagram.mermaid`。

---

## 4. 程序调用流程（时序）

完整时序（顾问建任务→同步→客户端打卡→回流→顾问看完成度→周期复测→历史对比）见 `docs/sequence-diagram.mermaid`。要点：

1. **顾问建任务（T2）**：顾问端构造 `TrainingTask[]` → 读云端已有 `selfData` → `POST /api/user/:accountId`（方案 A 写兄弟键，方案 B 写 family.members[].trainingTasks）。
2. **客户端同步（T3）**：2.5s 轮询 `GET /api/users` → `pullSelfCloud`/`mergeFamilyVal` 合并 → `famData()` 拿到任务 → `renderToday()` 渲染「今天要处理」卡片。
3. **客户端打卡（T3）**：`fm=famData(); fm.logs.unshift(checkin); saveFam(fm)`（遵守保存链铁律）→ `pushSelfCloud` 经 `POST /api/user/:id` 回流。
4. **顾问看完成度（T4）**：12s 轮询 `GET /api/all` → `syncAll` 装载 `c.cloudFamily`/兄弟键 → 计算完成度、未打卡超阈值标红预警。
5. **周期复测（T5）**：客户端周期结束触发复测 → `fm.reportsHistory.push(record)`（**追加，不覆盖**）→ `saveFam` → 回流。
6. **解读回流（T6）**：顾问读 `reportsHistory` → 写 `AdvisorInterpretation` → `cloudPublish` 经 `POST /api/opinion/:cid` 下发 → 客户端 2.5s 轮询落地 `KEYS.syncReport` → 「我的」页展示报告+解读+历史对比。

---

## 5. 任务列表（有序、含依赖、按实现顺序）

> 首切 = P0(路线B) + P1(练 MVP 最短闭环)。P2/P3/P4 仅给轻量占位，P5 标为后续（需新建后端）。
> 每个任务：改文件 / 依赖 / 验收标准。

### T1 · 数据模型扩展 + 保存链/合并兼容  【P0 基础】
- **改文件**：`src/client/app.js`（`defaultFamily` 加 `trainingTasks:[]`、`checkins:[]`、`reportsHistory:[]` 默认；`famData`/`saveFam` 兼容；如需方案 B 则增强 `_famMergeGroup`/`_mergeMembers` 深合并）、`src/consultant/app.js`（顾问端本地读写兼容）、`_smoke_all.js`（登记 T9 套件）
- **依赖**：无
- **验收**：① `famData()` 返回结构含新字段且老数据（无新字段）不报错；② 方案 B 下 `_famMergeGroup` 双向深合并未知字段与按 id 数组成员，旧字段行为不变；方案 A 下兄弟键在 `pullSelfCloud` 落地；③ 全量 104+ 套件仍 0 失败。

### T2 · 顾问端训练任务 CRUD UI  【P1 练·建任务】
- **改文件**：`src/consultant/app.js`（任务列表/新建/编辑/删除/分配成员弹窗 + 写回客户端 selfData，复刻 `consTriConfirm` POST 范式）、`src/consultant/styles.css`、`src/consultant/index.html`（容器）
- **依赖**：T1
- **验收**：顾问可创建/编辑/删除/分配给指定成员训练任务（含 freq/周期）；写回后客户端在 T3 可见；**不触碰 `logs`/`history` 以免与客户端写冲突**。

### T3 · 客户端「今天要处理」卡片 + 打卡  【P1 练·打卡回流】
- **改文件**：`src/client/app.js`（`renderToday` 注入任务卡；打卡写 `checkins`/`logs` 遵守 `fm=famData();改;saveFam(fm)`）、`src/client/styles.css`
- **依赖**：T1、T2（读任务）
- **验收**：首页卡片展示当日待处理任务；点击打卡写入并即时回流（2.5s 内顾问端可见）；重复打卡/未到时不误记。

### T4 · 顾问端完成度追踪 + 未打卡预警  【P1 练·可见可证】
- **改文件**：`src/consultant/app.js`（读 `c.cloudFamily`/兄弟键计算完成度、未打卡阈值预警，12s 轮询自动刷新）、`src/consultant/styles.css`
- **依赖**：T1、T2、T3
- **验收**：顾问看板按成员显示任务完成度；未打卡超阈值（如 ≥2 天）标红/预警；跨设备数据 12s 内刷新一致。

### T5 · 周期结束复测触发 + reportsHistory 不覆盖  【P1 证·历史】
- **改文件**：`src/client/app.js`（周期结束触发复测、生成 `ReportRecord` 并 `reportsHistory.push`，**追加不覆盖**）、`src/consultant/app.js`（顾问端读取 reportsHistory 做对比）
- **依赖**：T1、T3
- **验收**：每次复测在 `reportsHistory` 追加新条目，旧条目永久保留；顾问端可见两轮对比。

### T6 · 顾问结构化解读(P3)回流客户端  【P3 察·透明化】
- **改文件**：`src/consultant/app.js`（`cloudPublish` 注入 `advisorInterpretation` 到 report 通道）、`src/client/app.js`（从 `KEYS.syncReport` 渲染解读 + 历史对比）、`src/client/styles.css`
- **依赖**：T1、T5
- **验收**：顾问在 reportsHistory 基础上写结构化解读，经既有 `/api/opinion/:cid` 下发，客户端「我的」页展示报告+解读+历史对比；**零新端点**。

### T7 · 趋势面板(P4)  【P4 证·趋势】— 轻量占位
- **改文件**：`src/client/app.js`、`src/consultant/app.js`（复用现有 radar/趋势组件渲染 `reportsHistory` 多维趋势）
- **依赖**：T5
- **验收**：基于多轮 `reportsHistory` 生成趋势视图（不展开实现，留待 P4 迭代）。

### T8 · 事件引擎(P2)轻量版  【P2 陪·事件】— 轻量占位
- **改文件**：`src/consultant/app.js`（基于 T4 完成度/未打卡触发轻量提醒事件，沿用 `BroadcastChannel('fhes_sync')` + 现有告警位）
- **依赖**：T4
- **验收**：完成度/未打卡触发提醒事件（不展开实现，留待 P2 迭代，复用现有云桥零新后端）。

### T9 · 冒烟测试扩展  【质量门禁】
- **改文件**：新建 `docs/_smoke_closedloop_v3106.js`、`_smoke_all.js`（SUITES 追加）
- **依赖**：T1–T6
- **验收**：104+ 套件保持通过；新增断言覆盖 `trainingTasks`/`checkins`/`reportsHistory` 默认值、合并、回流、不覆盖。

### T10 · 合规校验  【红线】
- **改文件**：`_smoke_compliance.js`（确认新增文案过 69 项禁用词零残留）
- **依赖**：T2、T3、T6（新文案）
- **验收**：BANNED(39)+vocabOld(16)+modsOld(14)=69 项在两端构建产物零残留；新模块名/新词登记到位。

### T11 · P5 商业闭环（标注：本回合不做，唯一需新建后端）
- **说明**：P5 计费/漏斗是路线图中**唯一明确需新建后端**的分期，超出本回合 P0+P1 首切范围，列为后续；届时另起架构评审。

---

## 6. 依赖包列表

**无新增第三方依赖。** 全程纯前端 + 既有 WorkBuddy 云桥：
- 存储：`localStorage`（前缀 `wb_fhes_`）
- 同步：`fetch`（`apiGet`/`apiPost`）、`BroadcastChannel('fhes_sync')`、定时轮询（客户端 2.5s / 顾问端 12s）
- 日期：原生 `Date`（不引 moment/dayjs）
- 构建：`_build.js`（Node 原生 `fs`，函数式 `replace`）
- 测试：Node 原生 `child_process`（`_smoke_all.js`）

---

## 7. 共享知识（跨文件约定）

1. **保存链铁律**：`fm=famData(); 改 fm; saveFam(fm)` —— **禁止** `saveFam(famData())`（会丢失 `group` 级 `updatedAt` 碰撞与并发写入）。`saveFam` 内部自动 `fm.updatedAt=Date.now()`。
2. **同步时机**：客户端 `globalSync`/`pollLoop('__global_sync__')` **2.5s** 轮询 `GET /api/users`+`/api/submit/:cid`+`/api/all`；顾问端 `syncAll` **12s** 轮询 `GET /api/all`。跨标签页 `BroadcastChannel('fhes_sync')` 毫秒级；切回前台/focus 立即拉取。
3. **写回范式（顾问→客户端）**：必须复刻 `consTriConfirm`——先 `GET /api/all` 取 `db.users[accountId].selfData`，深克隆后**只改目标键**，再 `POST /api/user/:accountId {selfData:{ts,data}}`；禁止整体覆盖，以免清掉客户端其他键。
4. **版本戳**：单一常量 `APP_VERSION='V3.9.106'` 置于两端 `app.js` 顶部（真源 1 处/端）；冒烟与构建读取，禁止散落多处；升级时同步改 `docs/assertion-changes.md` 记录。
5. **审计日志（轻量追加式）**：复用既有 `groups[].logs`（已 `unshift`、上限 50），`checkin`/`task`/`retest` 均追加一条 `LogEntry{at,type,text}`，便于回溯；不新建独立审计结构。
6. **角色独占写（降并发冲突）**：顾问只写 `trainingTasks`；客户端只写 `checkins`/`reportsHistory`。避免同一 group 数组被双端并发 last-writer-wins 互相覆盖。

---

## 8. 待明确事项（需用户拍板）

1. **P0 是否真不需要新端点**：确认可行，但嵌套 `trainingTasks` 进 `KEYS.family` 需对 `_famMergeGroup`/`_mergeMembers` 做最小增强（否则云端独有字段在 `pullSelfCloud` 被丢弃，已验证 L1553-1558）。**默认推荐方案 A（独立 selfData 兄弟键，零 merge 改动）**；若坚持 PRD 字面嵌套，请确认接受 merge 核心改动（由 T1+T9 保障零回归）。
2. **P5 计费/漏斗是否本回合做**：按路线图 P5 是唯一需新建后端的分期；本方案仅覆盖 P0+P1 首切，P5 标 T11 后续。请确认本回合范围是否扩到 P5。
3. **历史报告是否回溯补 history**：线上既有家庭历史报告（首切前无 `reportsHistory`）是否回灌？建议首切只从上线日起新增，旧报告不回溯（避免脏数据），P4 阶段顾问按需补。请确认。
4. **训练任务归属层级**：挂 `groups[].members[].trainingTasks`（按成员）还是 `groups[].trainingTasks`（按组 + memberId 引用）？建议**按成员挂**，契合现有成员模型与 merge。
5. **部署域前缀**：上线时客户端/顾问端必须分别用 `xunyibao-family-health` / `xunyibao-consultant-99353` 两个 `domainPrefix` **分站发布**（同域会互覆盖 localStorage）；`domainPrefix` 每次必填，`appId` 仅 unpublish 用。
6. **跨设备并发策略强度**：当前靠「角色独占写 + per-task `updatedAt`」已够首切；如未来需更强并发安全，再上字段级版本戳（不在本回合）。

---

## 附：任务依赖图

```mermaid
graph TD
    T1[T1 数据模型+兼容] --> T2[T2 顾问建任务CRUD]
    T1 --> T3[T3 客户端卡片+打卡]
    T2 --> T3
    T1 --> T5[T5 周期复测+reportsHistory]
    T3 --> T4[T4 完成度+预警]
    T2 --> T4
    T3 --> T4
    T5 --> T6[T6 结构化解读回流]
    T1 --> T6
    T4 --> T8[T8 事件引擎P2]
    T5 --> T7[T7 趋势面板P4]
    T1 --> T9[T9 冒烟扩展]
    T2 --> T9
    T3 --> T9
    T6 --> T9
    T2 --> T10[T10 合规校验]
    T3 --> T10
    T6 --> T10
    T11[T11 P5商业闭环-后续] -.需新建后端.-> T11
```
