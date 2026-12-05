# FHES「顾问端巡访 / 对谈工作台」增量设计（R-CONS-VISIT）

| 项 | 内容 |
|---|---|
| 文档编号 | XYG-FW-CONS-VISIT-DESIGN-001 |
| 版本 / 日期 | V1.0 / 2026-11-08 |
| 作者 | 高见远（架构师） |
| 配套 PRD | `docs/FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md`（V1.0 / 2026-11-08，已裁定） |
| 真源包根 | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（所有相对路径以此为准） |
| 真源快照 | `src/consultant/app.js` md5=`8a1c75ec` / 852,965 B / 纯 CRLF（实测 `md5sum` 确认） |
| 纪律 | **仅产文档**；未修改任何真源 / 构建件 / 部署件；所有行号均亲自 Grep/Read 核实，PRD 行号漂移处已实测校正并在 §2 标注 |

> **独立管线声明（继承 PRD）**：本工作台是顾问端独立管线，不随客户端 V5.0.27 发布。构建产物 `publish-consultant/fhes-consultant-platform.html` = `publish-advisor/index.html` = `fhes-relay-svc/public/index.html`，三者须**字节全等**，md5 锁 `f21ea0ac`（实测全称为 `f21ea0ac4b40…`，913,828 B）。任何改动须经 `_rebuild_cons_p202.js` 从真源三件套 `{styles.css, app.js, index.html}` 重建并校验锁值不变。发布须经主理人显式授权（铁律，不在本轮自动执行）。

---

## §1 设计边界与不可触碰契约

### 1.1 独立管线边界
- 本设计只触及顾问端真源 `src/consultant/{app.js, styles.css, index.html}`；客户端 V5.0.27 不受影响（独立管线）。
- 数据落库走顾问端既有云端句柄 `fhesCloudCons()`（`app.js:9946`，endpoint `xunyibao-advisor-workbench.app.workbuddy.host`，publishableKey 含 `lrDReX`），与 L4 服务者操作台同范式。
- 「对谈」「工作台导航」为在役能力，本设计**只聚合挂载 + 接口对齐，不重写**；「巡访」为**从零新建**（全代码库 0 命中，见 §2）。

### 1.2 `f21ea0ac` 锁机制（实测，非照抄 PRD）
- 真源三件套：`src/consultant/{styles.css, app.js, index.html}`。
- `index.html` 为模板，含占位符 `@@STYLE@@`（`index.html:7`）与 `@@SCRIPT@@`（`index.html:103`）。
- 重建链：`_rebuild_cons_p202.js` → `RECOVER.assembleConsultant()` 读取三件套 → `INJECT.injectFbin(seed)`（`assets/fbin_deep_bank.seed.json`）注入种子 → CRLF 归一 → 写 `publish-consultant/fhes-consultant-platform.html` 并打印 `NEW_MD5`（脚本实测仅写**其一**副本）。
- **三副本字节全等**要求：为保持 `f21ea0ac` 锁，`publish-consultant/fhes-consultant-platform.html` 的字节须**同步复制 / 校验**至 `publish-advisor/index.html` 与 `fhes-relay-svc/public/index.html`（部署侧按字节复制保证；本设计禁止直接手改三副本 HTML）。
- 任何 `app.js` / `styles.css` / `index.html` 改动后，必须重跑 `_rebuild_cons_p202.js` 且三副本 md5 一致方可视为锁未破。

### 1.3 主理人已裁定口径（7 项，贯穿全文，不再作开放问题）
| 编号 | 裁定口径（逐字要点） | 本设计落实位置 |
|---|---|---|
| **Q1** | 巡访触发来源：顾问端手工排期为主（过渡）+ 阶段四孝心礼盒经 P1-02 运营后台自动派发为辅；巡访频次 12 次/年（每月 1 次）、超次发新码补购 ¥199/次（2026-11-09 索引 §四 S4-2 裁定，M-2 方案 A）；频次可调与超次计费功能本轮不实现 | §3/§4 P0-1、§6 T01 |
| **Q2** | 巡访 GPS/签到：默认关闭，需成员在客户端授权后才采集；不强制 | §4 P2-2、§6 T05、§8 |
| **Q3** | 巡访关联产品码核销：复用 P0-03 `POST /api/productcode/redeem`；「12 次巡访」即 `max_uses=12` 产品码，核销即记录、防复用。**巡访完成 = 调一次 redeem（复用既有端点，不新开发）** | §5.1、§6 T03 |
| **Q4** | 独立发布闸口：复用 `publish-advisor` 槽位 + `f21ea0ac` 锁；发布须主理人显式授权（铁律） | §8、§6 T06 |
| **Q5** | 巡访纪实回写档案：P2-3，fid 就绪后回写，回写前需成员授权 | §3 `family_id` 预留、§4 P2-3、§6 T05 |
| **Q6** | 对谈额度数值：复用既有 `quota=4` 口径（`consQuotaTotal(c)=Number(c.quota)||4`，`app.js:7489`） | §5.2、§6 T03 |
| **Q7** | 红旗分级扩展：复用 `consFlagLevel`，不新增巡访专属维度 | §5.3、§6 T04 |

### 1.4 不可触碰的既有契约（硬约束，工程师落地严禁破坏）
1. `consStartConsult(ownerId)`（`app.js:7520`）：发起对谈**唯一入口**，内部 `consSendNotify`（`app.js:7521` 调用、`app.js:10145` 定义）。**不得另写发起路径**，巡访→对谈必须走此函数。
2. 对谈额度核销 `consQuotaTotal/Used/Remain`（`app.js:7489/7490/7493`）：基于 `journeyBooksOf(c)`（`app.js:10948`）的 `consult` 类计数（`_bkCatOf(b)==='consult'`，`_bkCatOf` 定义 `app.js:7461`，使用处 `app.js:7491`），**口径不得变**。
3. 角色权益码状态机 `RC_STATUS_META`（`app.js:5485`，语义注释 `app.js:5483–5484`）：`active/disabled/exhausted/revoked`；`revoked` 为终态。巡访/对谈「可发起」判定复用 `status!=='active'` 关闭入口，**不得改状态机**。
4. `f21ea0ac` 三副本锁：绝不直接改 `publish-consultant/fhes-consultant-platform.html` / `publish-advisor/index.html` / `fhes-relay-svc/public/index.html`；改动须经 `_rebuild_cons_p202.js` 重建并校验。
5. 合规门（`fhesComplyGate`/`fhesMedicalRed`/`fhesFamilyRed`）在服务者视角**收紧不放松**；纪实文本禁医疗化、PII 脱敏。

---

## §2 现状证据（实测行号表）

### 2.1 巡访 = 全代码库 0 命中（实测）
- `Grep "巡访" src/consultant/app.js` → **No matches found**（0 命中）。
- `Grep "巡访" src/consultant/styles.css` → **No matches found**（0 命中）。
- `Grep "巡访" src/consultant/index.html` → **No matches found**（0 命中）。
- 结论：巡访为从零新建模块，无任何既有代码可挂载，须全新建。

### 2.2 对谈 / 工作台既有锚点（实测行号）
| 能力 | 实测位置 | 说明 |
|---|---|---|
| 工作台总览 render 函数 | `renderDash()` `app.js:1514`；结束于 `app.js:1616` | 写入 `$('page-dash').innerHTML` |
| 工作台导航项 `dash` | `app.js:586` `{id:'dash',n:'工作台总览'}` | 导航定义 |
| 工作台导航项 `workqueue` | `app.js:587` `{id:'workqueue',n:'工作队列'}` | 导航定义 |
| 导航分组 `NAV_GROUPS` | `app.js:609`（`var NAV_GROUPS=`）；`app.js:610` `{g:'工作台',ids:['dash','workqueue']}` | `dash`/`workqueue` 同组「工作台」 |
| 工作队列子页分发 | `mgRenderSub(id)` `app.js:635` | `orders/taskmgmt/booking/...` 分发 |
| 工作队列 tabs 定义 | `app.js:618` `workqueue:{tabs:[...]}` | 默认 `orders/taskmgmt/booking` |
| 红旗联动·对谈建议队列 | `consAdvisoryQueueHtml()` `app.js:7495–7519`；挂载于 `renderDash` `app.js:1615` | 既有渲染函数，本设计**零改动** |
| 发起对谈唯一入口 | `consStartConsult(ownerId)` `app.js:7520`；内部 `consSendNotify` `app.js:7521` | 不可另写路径 |
| 站内通知发送 | `consSendNotify(ownerId)` 定义 `app.js:10145` | 被 `consStartConsult` 调用 |
| 对谈额度总量 | `consQuotaTotal(c)` `app.js:7489` | `return Number(c&&c.quota)||4` |
| 对谈额度已用 | `consQuotaUsed(c)` `app.js:7490` | `journeyBooksOf(c).filter(_bkCatOf==='consult').length` |
| 对谈额度剩余 | `consQuotaRemain(c)` `app.js:7493` | `Math.max(0,Tot-Used)` |
| 红旗分级函数 | `consFlagLevel(c)` `app.js:7471` | 用 `cParse(c.cloudFamily)` `app.js:7474`、`c.cloudEmotionScan` `app.js:7482` |
| 客户 ownerId 解析 | `consOwnerIdOf(c)` `app.js:7494` | `c.ownerId||c.accountId||c.cloudCid||c.id` |
| 预约分类判定 | `_bkCatOf(b)` `app.js:7461` | 使用处 `app.js:7491/7529/7551` |
| 客户预约簿 | `journeyBooksOf(c)` `app.js:10948` | 按手机/姓名匹配 `state.books` |
| 角色权益码档位 | `RC_ROLE_CLIENT_TIER` `app.js:5478–5482` | `family/L2`,`entrepreneur/L3`,`advisor/L4` |
| 角色权益码状态机 | `RC_STATUS_META` `app.js:5485`（语义 `app.js:5483–5484`） | `active/disabled/exhausted/revoked` |
| 状态徽章 | `roleCodesStatusMeta(st)` `app.js:5534` | 读 `RC_STATUS_META` |
| 客户集合状态对象 | `var state={...}` `app.js:550`（`clients:[]` 在此声明） | `state.clients` 全文件广泛使用 |
| 取客户 | `getClient(id)` `app.js:569` | `state.clients.find(c=>c.id===id)` |
| 姓名脱敏 | `maskName(n)` `app.js:467` | 管理员看全量，其他看星号 |
| 手机脱敏 | `maskPhone(p)` `app.js:474` | 11 位 → `138****1234` |
| L0–L4 客户档案工作台 | `app.js:9679` 注释起点 | 脱敏范式复用 |
| 权限判定 | `canAccess(page)` `app.js:893` 读 `PAGE_PERM` `app.js:892` | **导航可见性真实门禁** |
| 角色级别 | `ROLE_LEVEL` `app.js:887` | `consultant:0,senior:1,admin:2` |
| 红旗显示判定 | `consDisFlag(m)` `app.js:4505` | 档案脱敏展示 |
| 档案成员读取 | `profMemOf(c)` `app.js:9558` | 家庭/成员展示 |
| 对谈结论保存 | `consSaveInterpretation(cid)` `app.js:6810` | P1-1 回写参考 |
| 云端下发 | `cloudPublish(id)` `app.js:7997` | 既有 `/api/opinion` 通道 |
| 顾问端云句柄 | `fhesCloudCons()` `app.js:9946` | 返回 `WorkBuddyCloud` 实例 |
| 待办样式范式 | `today-it`（AI 呼叫 `app.js:1550`、面对面 `app.js:1556`，均位于 `renderDash` 内） | 巡访概览卡可同款注入 |
| 卡片样式类 | `styles.css:36` `.card` / `:37` `.card-h` / `:38` `.card-b`；`:127` `.today-it` | 复用既有 CSS，无需新增 |

### 2.3 ⚠️ PRD 行号漂移校正表（实测为准，工程师务必以本表行号落地）
| PRD 引用 | PRD 行号 | 实测行号 | 差异说明 |
|---|---|---|---|
| `applyNavVisibility` | L10053 | **不存在**（L10053 实为 `consMyCustomers` 内 `.filter` 行） | PRD 误引；真实门禁是 `canAccess()` `app.js:893` + `PAGE_PERM` `app.js:892` |
| `PAGE_PERM` | L1372 | **L892** | 漂移约 480 行 |
| `getClient` | L1130 | **L569** | 漂移约 560 行 |
| `maskName/maskPhone` | L9681–9682 | **L467 / L474** | 漂移约 9200 行（PRD 把二者误标到档案区） |
| `RC_STATUS_META` | L5483+ | **L5485**（注释 5483–5484） | 基本一致，定义行 5485 |
| `RC_ROLE_CLIENT_TIER` | L5477–5482 | **L5478–5482** | 定义行 5478 |
| `ROLE_LEVEL` | L1367 | **L887** | 漂移约 480 行 |
| `consDisFlag` | L9686 | **L4505** | 漂移约 5180 行 |
| `profMemOf` | L9686 | **L9558** | 漂移约 128 行 |
| `consSaveInterpretation` | L5569 | **L6810** | 漂移约 1240 行 |
| `state.clients` | L1111 | **L550**（对象声明）；全文件广泛使用 | L1111 非声明点，声明在 L550 的 `var state={...clients:[]...}` |
| `today-it` AI呼叫/面对面 | L1547 / L1553 | **L1550 / L1556**（含注释行 1547/1553） | 区块正确，具体行号微调 |

> 除上述漂移外，PRD 其余关键锚点（dash L586、workqueue L587、NAV_GROUPS L609–610、consAdvisoryQueueHtml L7495–7519、consStartConsult L7520、consQuota* L7489–7493、consFlagLevel L7471、consOwnerIdOf L7494、_bkCatOf L7461、journeyBooksOf L10948、L0–L4 档案 L9679、fhesCloudCons L9946）**实测一致**，可直接信赖。

---

## §3 巡访数据模型

### 3.1 云端表 `fhes_visits`（新增独立表，DDL 建议）
> 落库经 `fhesCloudCons()`（`app.js:9946`）的 `.database.from('fhes_visits')`，与 `profiles`（`app.js:10051`）同云。表名/字段仅设计，实现由工程师按既有云表范式落地。

```sql
-- 巡访记录表（顾问端独立新表）
create table fhes_visits (
  visit_id      text primary key,            -- 主键（UUID/时间戳）
  owner_id      text not null,               -- 客户 accountId（fid 进行中过渡键，必填）
  family_id     text default '',             -- 家庭键（P0-01 就绪后补，过渡空；见 Q5）
  advisor_id    text not null,               -- 执行顾问 accountId
  kind          text not null default 'phone', -- 'phone' 电话 / 'onsite' 上门
  plan_at       timestamptz,                 -- 计划时间
  exec_at       timestamptz,                 -- 实际执行时间
  status        text not null default 'planned', -- planned/doing/done/cancelled
  note          text default '',             -- 纪实（脱敏、禁医疗化、过合规词表）
  linked_consult text default '',            -- 关联对谈轨迹 id（P1-1 回写）
  gps_lat       double precision default null, -- GPS 纬度（Q2 默认不采集）
  gps_lng       double precision default null, -- GPS 经度（Q2 默认不采集）
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
-- 索引（按顾问 + 状态 + 计划时间过滤列表/统计）
create index idx_visits_advisor_status on fhes_visits(advisor_id, status);
create index idx_visits_owner on fhes_visits(owner_id);
create index idx_visits_family on fhes_visits(family_id);
create index idx_visits_plan on fhes_visits(advisor_id, plan_at);
-- 状态枚举约束
alter table fhes_visits add constraint chk_visit_status
  check (status in ('planned','doing','done','cancelled'));
```

### 3.2 状态机合法流转（禁止跳态，cancel 仅置态不删）
```mermaid
stateDiagram-v2
    [*] --> planned
    planned --> doing : 执行（置 doing）
    planned --> cancelled : 取消（仅置态）
    doing --> done : 完成（核销 redeem）
    doing --> cancelled : 取消（仅置态）
    done --> [*] : 终态
    cancelled --> [*] : 终态
    note right of planned
        禁止 planned→done（跳态）
        禁止 done/cancelled 回流
        cancel 不删记录，仅 status 变更
    end note
```

- **合法流转**：`planned→doing`、`planned→cancelled`、`doing→done`、`doing→cancelled`。
- **禁止**：`planned→done`（跳态）、`done→*`、`cancelled→*`、`doing→planned`。
- **取消语义**：`cancelled` 仅置态，`updated_at` 更新，**不物理删除**（轨迹保留，合规审计）。

### 3.3 与 `state.clients` 的本地镜像关系
- 「巡访」不新建客户模型，复用 `state.clients`（`app.js:550` 声明，`getClient(id)` `app.js:569` 读取）。
- 巡访记录的 `owner_id` 过渡期 = 客户 `accountId`（`consOwnerIdOf(c)` `app.js:7494` 同口径）；fid 就绪后补 `family_id`（`app.js` 既有家庭结构 `cloudFamily`，`app.js:7474` 解析）。
- 列表/统计先用「本地内存镜像」（`visits` 数组，挂在 `state` 或模块级变量）即时渲染，再异步与云端 `fhes_visits` 同步（复用 `cloudReady()`/`fhesCloudCons()` 范式）。
- PII 展示统一走 `maskName`（`app.js:467`）/`maskPhone`（`app.js:474`），与既有档案脱敏一致。

---

## §4 功能模块设计（PRD P0-1…P2-3 → 具体代码改动）

> 命名约定（新增，避免与既有冲突）：巡访相关函数统一前缀 `consVisit*`，页面 `renderVisits()`，状态机 `visitCanTransition()`/`visitSetStatus()`。所有新增代码**集中插入**既有函数区之间，**不改动**任何 §1.4 列出的既有函数体。

### 4.1 P0-1 巡访核心模块（从零新建）
- **挂载点**：工作队列新增「巡访任务」子区（见 4.2），并配套 `renderVisits()` 页面。
- **新增函数 / 签名**：
  ```js
  var consVisits = [];                                  // 本地内存镜像（模块级）
  function visitCanTransition(from, to){ /* 见 §3.2 合法表 */ }
  function visitSetStatus(vid, to, note){ /* 置态+写 updated_at+回云端+失败回滚 */ }
  function visitCreate(opt){ /* opt:{owner_id,kind,plan_at,advisor_id,note} → 落 fhes_visits */ }
  function visitList(filter){ /* 按状态/日期过滤 consVisits */ }
  function renderVisits(){ /* 写 $('page-workqueue') 或独立容器，列表+筛选+执行入口 */ }
  function consVisitAdvisoryQueueHtml(){ /* P1-3，见 4.5 */ }
  ```
- **复用原语**：`state.clients`（`app.js:550`）、`getClient`（`app.js:569`）、`maskName/maskPhone`（`app.js:467/474`）、`fhesCloudCons()`（`app.js:9946`）、`consOwnerIdOf`（`app.js:7494`）。
- **UI 区块**：列表行用既有 `.card/.card-h/.card-b`（`styles.css:36/37/38`）+ 行内按钮（同 `consAdvisoryQueueHtml` `app.js:7508` 的 flex 行样式）。
- **新建 vs 仅聚合边界**：本模块**全新建**（0 命中），无既有函数可聚合。

### 4.2 P0-2 工作台入口挂载巡访视图（dash / workqueue）
- **dash 概览卡（今日巡访）**：
  - 挂载点：`renderDash()`（`app.js:1514`），在 `app.js:1615`（`html+=consAdvisoryQueueHtml();`）**之前**插入「今日巡访」概览卡。
  - 新增 `visitDashCardHtml()`：用 `statCard()`（`app.js:1618`）风格或 `.card` 显示「待执行/执行中」计数 + 最近一次巡访纪实入口；与既有的「红旗对谈队列」（`consAdvisoryQueueHtml` `app.js:1615`）**并列**不冲突。
  - 未授权角色不可见：依赖 `canAccess('dash')`（`app.js:893`）既有门禁，无需新增。
- **workqueue 巡访任务子区**：
  - 挂载点：扩展 `workqueue` tabs 定义 `app.js:618` 加 `['visits','巡访任务']`；在 `mgRenderSub(id)`（`app.js:635`）加 `else if(id==='visits')renderVisits();`。
  - 复用 `workqueue` 既有权限（PAGE_PERM `workqueue:0` `app.js:892`，子 tab 不另设权限，与 `orders/taskmgmt/booking` 同范式）。
  - `renderVisits()` 列出待执行/逾期巡访，与 `today-it`（`styles.css:127`，AI 呼叫 `app.js:1550`/面对面 `app.js:1556` 范式）**并列**同款。
- **零改动既有**：`renderDash` 仅**插入**新卡，`consAdvisoryQueueHtml()` 调用保持；`mgRenderSub` 仅**追加**分支。

### 4.3 P0-3 对谈既有能力整合（不重写，只聚合 + 接口对齐）
- **零代码改动既有函数**：`consAdvisoryQueueHtml()`（`app.js:7495–7519`）、`consStartConsult`（`app.js:7520`）、`consQuotaTotal/Used/Remain`（`app.js:7489–7493`）**内部一律不改**。
- **仅聚合调用**：在 `renderDash`（`app.js:1615`）与 `renderVisits` 中确保 `consAdvisoryQueueHtml()` 被渲染；展示对谈额度用 `consQuotaRemain/Total/Used`（`app.js:7493/7489/7490`）。
- **合规文案**：沿用 `consAdvisoryQueueHtml` 内「零付费引导」说明（`app.js:7515`），不新增付费话术。
- **验收断言**：代码级比对 `app.js` 这些函数体行号/内容未变（H3 回归，见 §7）。

### 4.4 P1-1 巡访—对谈联动
- **巡访→对谈单向发起**：巡访执行页「转对谈」按钮 → `onclick="consStartConsult('+JSON.stringify(oid)+')"`（`oid=consOwnerIdOf(c)`，`app.js:7494`）。**必须走 `consStartConsult` 唯一入口**（`app.js:7520`），内部已 `consSendNotify`（`app.js:7521/10145`）。
- **对谈结论回写巡访**：对谈完成后，取该客户最新 `consult` 类预约 `journeyBooksOf(c).filter(_bkCatOf==='consult')`（`app.js:7491` 同口径）的首条 id，回写 `visit.linked_consult` 与 `visit.note`（沿用 L4 PRD `cloudPublish`/`consSaveInterpretation` `app.js:6810/7997` 的对谈结论 `snap.advisorNote`）。
- **零改动额度逻辑**：回写不触碰 `consQuota*`，仅读取。

### 4.5 P1-3 红旗联动巡访建议队列（与对谈队列并列同款）
- **新增 `consVisitAdvisoryQueueHtml()`**：仿 `consAdvisoryQueueHtml`（`app.js:7495–7519`）结构，区块标题改为「🚩 红旗联动 · 巡访建议队列」。
- **复用分级**：`consFlagLevel(c)`（`app.js:7471`）— `red`=紧急、`yellow`=建议、`green`=不显示（与对谈队列 `app.js:7497` 同口径，满足 Q7 不复用新增维度）。
- **挂载点**：渲染于 `renderDash`（`app.js:1615` 附近）与 `renderVisits` 顶部，与对谈队列**并列同款** `.card/.card-h/.card-b` 样式。
- **交互**：点击「建巡访」→ 调 `visitCreate({owner_id:consOwnerIdOf(c),...})`（传 `oid`，走 4.1 新建流程）。
- **合规**：零付费引导、应急转介 `400-161-9995` 路径沿用既有（`app.js:7515` 同款说明）。

### 4.6 P1-2 与 L0–L4 客户档案 / 角色权益码边界对齐
- **档案脱敏**：复用 L9679「L0–L4 客户档案工作台」脱敏范式（`maskName/maskPhone` `app.js:467/474` + `consDisFlag` `app.js:4505` + `profMemOf` `app.js:9558`）。
- **入口关闭判定**：巡访/对谈「可发起」受 `RC_STATUS_META`（`app.js:5485`）约束 — 取客户持有的角色权益码 `status`，`status!=='active'`（即 `disabled/exhausted/revoked`）时**关闭「执行/转对谈」按钮**（与 PRD §8 Q4 终态 `revoked` 不可复用一致）。
- **判定位置**：在 `renderVisits` 的按钮渲染前调用 `roleCodesStatusMeta(st)`（`app.js:5534`）取徽章/状态；非 active 则禁用入口（不新增状态机字段）。

### 4.7 P2-1 巡访统计 / 提醒 / 导出
- **看板**：`renderVisits` 底部统计卡 — 完成率（`done`÷计划总数）、逾期率（计划时间 < 今且非 `done`）。计数直接来自 `consVisits` 内存镜像（与云端 `fhes_visits` 聚合一致）。
- **导出 CSV**：按月导出巡访纪实，导出前 `maskName/maskPhone` 脱敏（`app.js:467/474`）。
- **依赖**：机构看板范式复用 `ROLE_LEVEL`（`app.js:887`）admin 判定。

### 4.8 P2-2 巡访 GPS / 签到（Q2 默认关闭）
- **开关常量**：`var CONS_VISIT_GPS_ENABLED = false;`（默认关闭）。
- **采集条件**：仅当 `CONS_VISIT_GPS_ENABLED===true` 且客户在客户端授权后，才读取浏览器地理定位 API 写入 `gps_lat/gps_lng`。
- **本论实现**：仅留开关 + 字段（`§3.1`）+ 采集占位函数 `visitCaptureGps()`（内部 `if(!CONS_VISIT_GPS_ENABLED) return null;`）。默认不采集，符合 Q2/P2-2。

### 4.9 P2-3 巡访纪实回写家庭档案（Q5 fid 未就绪）
- **字段预留**：`fhes_visits.family_id`（`§3.1`）默认 `''`，fid 就绪后填值。
- **挂载点**：仅留回写函数签名 `visitWriteBackToFamily(vid)`（空实现/占位），fid 就绪且成员授权后才实现；过渡期 `family_id` 为空时所有家庭聚合处 `if(!family_id) 跳过`。
- **合规**：回写前须成员授权（PIPL），零实现本轮。

---

## §5 接口与云端约定

### 5.1 巡访核销 = 复用 P0-03 `redeem`（请求 / 响应 / 幂等 / 失败回滚）
- **裁定依据（Q3）**：巡访完成 = 调一次 `POST /api/productcode/redeem`（relay 端点，部署于 `lrDReX`），原子递增 `used_count` + 防复用 `reason:'used'`；「12 次巡访」即 `max_uses=12` 产品码。
- **请求示例**：
  ```json
  POST /api/productcode/redeem
  { "code": "<12次巡访产品码>", "owner_id": "<客户accountId>", "reason": "used", "ref": "<visit_id>" }
  ```
- **响应示例**：
  ```json
  { "ok": true, "used_count": 3, "max_uses": 12, "remaining": 9 }
  ```
- **幂等 / 防复用**：同一 `visit_id`（`ref`）重复 redeem 必须返回已核销（不二次递增）；relay 端以 `reason:'used'` 标记防复用。
- **失败回滚**：`visitSetStatus(vid,'done')` 前先调 redeem；若 redeem 失败/超时，**不置 `done`**，保持 `doing` 并提示「核销未完成，请重试」，避免「已记录但未核销」不一致（即 `fhes_visits.status` 与产品码 `used_count` 须一致）。
- **⚠️ 核实依赖（务必落地前验证）**：当前 P0-03 PRD（`FHES_P0-03_产品码交易闭环_增量PRD_V20261108.md`）§8 D-14 裁定「新增业务行为（云端核销状态写入 / `used_count` 递增 / 防复用）一律不做」（2026-11-08）。这与 R-CONS-VISIT Q3 裁定（redeem 已部署且原子递增+防复用）**存在口径张力**。本设计**按 Q3 主理人裁定执行**，但工程师落地前**必须实测** relay `/api/productcode/redeem` 端点确实已部署且实现原子递增+防复用（`reason:'used'`）；若端点未实装，**降级方案**：巡访完成仅写 `fhes_visits.status='done'`（不依赖 redeem），并在 PRD 回执中标注该降级，待 P0-03 端点就绪再接回。

### 5.2 `consStartConsult` 调用规范（巡访→对谈单向发起）
- 巡访执行页「转对谈」**唯一路径**：`consStartConsult(consOwnerIdOf(c))`（`app.js:7520`）。
- 内部已 `consSendNotify`（`app.js:7521`），顾问端经 relay 推送客户站内收件箱（推送 UI 见 `app.js:10112`）。
- **严禁**在巡访模块另写 `consSendNotify` 直发或自建发起函数（破坏 H3 回归与既有通知范式）。

### 5.3 红旗分级复用 `consFlagLevel` 生成巡访建议队列
- 巡访建议队列（`consVisitAdvisoryQueueHtml`，4.5）与对谈建议队列（`consAdvisoryQueueHtml`，`app.js:7495`）**共用** `consFlagLevel(c)`（`app.js:7471`）分级函数，保证两类建议口径一致（满足 Q7）。
- 分级口径：危机/高危既往史(level-A)/`redflags` 非空 → `red`（紧急）；level B/C 或预警级情绪扫描 → `yellow`（建议）；否则 `green`（不显示）。

### 5.4 角色权益码 `RC_STATUS_META` 对非 active 关闭入口
- 判定：`status = 客户角色权益码.status`；`status!=='active'`（`disabled/exhausted/revoked`）→ 关闭巡访「执行/转对谈」与对谈「发起对谈」入口。
- 实现复用 `roleCodesStatusMeta(st)`（`app.js:5534`）读取 `RC_STATUS_META`（`app.js:5485`）；`revoked` 为终态不可复用（PRD §8 口径）。
- 改动位置仅在 `renderVisits` / `consVisitAdvisoryQueueHtml` 的按钮渲染分支加 `if(status!=='active') disabled`，**不改动** `RC_STATUS_META` 定义。

---

## §6 任务分解（T01…T06，依赖链有序）

> 顺序满足：数据模型与状态机 → 挂载渲染 → 核销联动 → 聚合建议队列 → 统计/回写占位 → 重建与锁校验。凡「仅调用既有」的任务已在【零改动契约】列标注。

### T01 巡访数据模型 + 状态机
- **目标**：建立 `fhes_visits` 表约定、本地镜像 `consVisits`、状态机函数。
- **改动文件**：`src/consultant/app.js`（新增函数区，**不触碰** §1.4 既有函数）。
- **实测行号**：在 `app.js:7494`（`consOwnerIdOf`）之后或模块级集中区新增 `consVisits`/`visitCanTransition`/`visitSetStatus`/`visitCreate`/`visitList`。
- **具体改动点**：① 声明 `var consVisits=[]`；② 实现 `visitCanTransition(from,to)`（依据 §3.2 合法表，拒绝非法流转）；③ 实现 `visitSetStatus(vid,to,note)`（置态+`updated_at`+写云端 `fhesCloudCons().database.from('fhes_visits')`+失败回滚）；④ 实现 `visitCreate(opt)`（落 `fhes_visits`，`owner_id` 过渡=accountId，`family_id` 默认 `''`）；⑤ DDL 写入部署文档（非代码）。
- **依赖**：无。
- **验收**：单测 `visitCanTransition` 拒绝 `planned→done`、`done→*`；`visitCreate` 写入后 `consVisits` 与云端一致。
- **风险**：低（纯新增）。
- **零改动契约**：是（仅新增，不调用/不改既有）。

### T02 巡访核心模块 + 工作台挂载（P0-1 / P0-2）
- **目标**：实现 `renderVisits()` 列表/详情/执行，并在 `dash`/`workqueue` 挂载巡访视图。
- **改动文件**：`src/consultant/app.js`、`src/consultant/styles.css`（仅若需微调，优先复用既有 `.card` 类，实测 `.card/.card-h/.card-b` 已够用，`styles.css:36/37/38`）。
- **实测行号**：① `renderDash()` `app.js:1514`，在 `app.js:1615` 前插入 `visitDashCardHtml()`；② `workqueue` tabs `app.js:618` 加 `['visits','巡访任务']`；③ `mgRenderSub(id)` `app.js:635` 加 `else if(id==='visits')renderVisits();`；④ 新增 `renderVisits()/visitDashCardHtml()/visitOpen()/visitStart()/visitDone()/visitCancel()`。
- **具体改动点**：`renderVisits` 渲染筛选（全部/待执行/执行中/已完成/已取消）+ 列表行（客户 `maskName` `app.js:467`、类型、计划时间、状态、[执行]/[改期] 按钮）；执行页含纪实输入、`[转对谈]`/`[完成]`/`[取消]`；`[完成]`→`visitSetStatus('done')`，`[取消]`→`visitSetStatus('cancelled')`（仅置态）。
- **依赖**：T01。
- **验收**：`dash` 出现「今日巡访」卡；`workqueue` 出现「巡访任务」tab 且可列表/改状态；未授权角色不可见（复用 `canAccess` `app.js:893`）。
- **风险**：中（改动 `renderDash`/`mgRenderSub`，须保 `applyNavVisibility` 门禁语义——**注意实际门禁是 `canAccess` `app.js:893`，PRD 误引 `applyNavVisibility` 不存在**）。
- **零改动契约**：否（新增模块逻辑），但**不改** `renderDash` 既有卡片与 `consAdvisoryQueueHtml` 调用。

### T03 核销联动（巡访→redeem、巡访→对谈、对谈结论回写）（P0-3 联动 / P1-1）
- **目标**：巡访完成调 redeem；巡访→对谈走 `consStartConsult`；对谈结论回写 `visit`。
- **改动文件**：`src/consultant/app.js`（仅调用既有 + 新增回写字段写入）。
- **实测行号**：`consStartConsult` `app.js:7520`；`consOwnerIdOf` `app.js:7494`；`journeyBooksOf` `app.js:10948`；`consSaveInterpretation` `app.js:6810`；`cloudPublish` `app.js:7997`。
- **具体改动点**：① 巡访 `[完成]` 在 `visitSetStatus('done')` 前调 `POST /api/productcode/redeem`（§5.1，含失败回滚）；② 巡访执行页「转对谈」按钮 `onclick="consStartConsult('+JSON.stringify(consOwnerIdOf(c))+')'"`；③ 对谈完成后取 `journeyBooksOf(c).filter(_bkCatOf==='consult')`（`app.js:7491`）首条 id，回写 `visit.linked_consult` 与 `visit.note`。
- **依赖**：T01、T02。
- **验收**：巡访完成触发 redeem（或降级仅置 `done`，见 §5.1 核实依赖）；「转对谈」走 `consStartConsult` 且通知发出；回写 `linked_consult` 非空。
- **风险**：高（Q3 端点张力，见 §5.1；redeem 未实装须降级）。
- **零改动契约**：**是**——`consStartConsult`/`consQuota*`/`consAdvisoryQueueHtml` 内部**零改动**，仅调用。

### T04 聚合建议队列 + 角色权益码入口判定（P1-3 / P1-2）
- **目标**：红旗巡访建议队列（复用 `consFlagLevel`）+ 非 active 关闭入口。
- **改动文件**：`src/consultant/app.js`。
- **实测行号**：`consFlagLevel` `app.js:7471`；`consAdvisoryQueueHtml` `app.js:7495–7519`（仿结构）；`RC_STATUS_META` `app.js:5485`；`roleCodesStatusMeta` `app.js:5534`；`consDisFlag` `app.js:4505`；`profMemOf` `app.js:9558`。
- **具体改动点**：① 新增 `consVisitAdvisoryQueueHtml()`（仿 `app.js:7495–7519`，标题改「巡访建议队列」，`red`/`yellow` 同款徽章，点击「建巡访」→`visitCreate`）；② 挂载于 `renderDash`（`app.js:1615` 附近）与 `renderVisits` 顶部；③ `renderVisits` 按钮渲染前取客户角色码 `status`，`status!=='active'` 禁用「执行/转对谈」。
- **依赖**：T01、T02。
- **验收**：红旗客户出现在巡访建议区；分级与对谈队列一致；`revoked/exhausted/disabled` 时入口关闭。
- **风险**：低（全调用既有）。
- **零改动契约**：**是**——`consFlagLevel`/`RC_STATUS_META`/`roleCodesStatusMeta` 仅调用，不新增巡访维度（Q7）。

### T05 统计/导出 + GPS 默认关 + family_id 占位（P2-1/2/3）
- **目标**：完成率/逾期率看板 + CSV 导出（脱敏）；GPS 开关默认关；`family_id` 占位。
- **改动文件**：`src/consultant/app.js`。
- **实测行号**：`maskName/maskPhone` `app.js:467/474`；`ROLE_LEVEL` `app.js:887`；`visitSetStatus`/`consVisits`（T01）。
- **具体改动点**：① `renderVisits` 底部统计卡（完成率/逾期率，来自 `consVisits`）；② 导出 CSV 前 `maskName/maskPhone` 脱敏；③ 常量 `var CONS_VISIT_GPS_ENABLED=false;`（默认关），`visitCaptureGps()` 内 `if(!CONS_VISIT_GPS_ENABLED) return null;`；④ `fhes_visits.family_id` 默认 `''`，`visitWriteBackToFamily(vid)` 占位空实现，`if(!family_id) 跳过` 容错。
- **依赖**：T02。
- **验收**：看板计数= `fhes_visits` 聚合；导出脱敏；GPS 默认不采集；`family_id` 空值不报错。
- **风险**：低。
- **零改动契约**：是（仅新增展示/开关/占位，调用既有脱敏）。

### T06 重建与锁校验 + 合规门禁 + 回归（H3/H4/H6）
- **目标**：重建三副本保 `f21ea0ac` 字节全等；合规 154/154 全绿；回归既有函数未变。
- **改动文件**：`_rebuild_cons_p202.js`（仅运行，不改脚本逻辑）、`src/consultant/{app.js,styles.css,index.html}`（前序任务已改）。
- **实测行号**：`_rebuild_cons_p202.js` 写 `publish-consultant/fhes-consultant-platform.html` 并打印 `NEW_MD5`（脚本实测仅写其一副本）；`app.js` 快照 md5 `8a1c75ec`。
- **具体改动点**：① 重跑 `_rebuild_cons_p202.js` → 取 `NEW_MD5`，须 = `f21ea0ac4b40…`；② 将产物**字节复制**至 `publish-advisor/index.html` 与 `fhes-relay-svc/public/index.html`，校验三副本 md5 一致；③ 跑合规门（154/154）脚本，新增文案零 BANNED 词；④ 回归断言 `consStartConsult`/`consQuota*`/`consAdvisoryQueueHtml` 函数体未变（H3）。
- **依赖**：T01–T05。
- **验收**：H3（`app.js` 既有函数行号/内容未变）、H4（三副本字节全等 + `f21ea0ac`）、H6（合规 154/154）。
- **风险**：中（锁破坏即阻断发布）。
- **零改动契约**：是（本任务不写业务代码，仅重建/校验/合规）。

---

## §7 验收（映射 PRD H1–H6 + 可执行门禁脚本建议）

### 7.1 H1–H6 映射
| 验收项 | 内容 | 对应任务 | 取证方式 |
|---|---|---|---|
| **H1** | 巡访可新建/列表/状态流转（planned→doing→done/cancelled），非法流转被拒 | T01/T02 | `visitCanTransition` 单测 + 手动流转 |
| **H2** | `dash` 与 `workqueue` 均出现巡访视图，与 AI 呼叫/面对面并列不冲突 | T02 | 断言 `renderDash` 输出含「今日巡访」；`workqueue` tabs 含 `visits` |
| **H3** | 对谈建议队列/发起对谈/`consStartConsult` 行为与改动前一致（回归） | T03/T06 | 比对 `app.js` 中 `consStartConsult` `app.js:7520`、`consQuota*` `7489–7493`、`consAdvisoryQueueHtml` `7495–7519` **函数体字节未变** |
| **H4** | 三副本字节全等，md5 锁仍 `f21ea0ac` | T06 | `node _rebuild_cons_p202.js` → `NEW_MD5` 比对 + 三副本 md5 一致 |
| **H5** | `revoked`/`exhausted`/`disabled` 时巡访/对谈入口关闭 | T04 | mock 客户 `roleCode.status` 单测入口禁用 |
| **H6** | 合规门 154/154 全绿（新增文案零 BANNED 词） | T06 | 既有合规 `_smoke_*` 脚本 + 词表扫描 |

### 7.2 可执行门禁 / 取证脚本建议（**只读核验为主，不自动发布**）
```bash
# H4：重建 + 三副本字节全等校验（须先安装 node 依赖）
node _rebuild_cons_p202.js
NEW=$(node -e "console.log(require('crypto').createHash('md5').update(require('fs').readFileSync('publish-consultant/fhes-consultant-platform.html')).digest('hex'))")
echo "NEW_MD5=$NEW  (期望 f21ea0ac4b40…)"
for f in publish-consultant/fhes-consultant-platform.html publish-advisor/index.html fhes-relay-svc/public/index.html; do
  echo "$f -> $(md5sum "$f" | cut -d' ' -f1)"
done
# 三行 md5 须完全一致

# H3：既有函数体回归（示例：抽取 app.js 指定行区间，比对基线快照）
# consStartConsult 7520-7522 / consQuota* 7489-7493 / consAdvisoryQueueHtml 7495-7519
# 用 git diff 或 sed 抽取与 8a1c75ec 快照比对，确认仅“新增”而无“改动”

# H1：状态机单测（片段）
node -e "/* visitCanTransition('planned','done')===false ; ('planned','doing')===true ; ('done','planned')===false */"

# H6：合规词表扫描（沿用既有 FBIN_BANNED_WORDS / _smoke 合规门）
# grep 新增文案是否命中受限词；确认 154/154 全绿
```
> 所有脚本仅做**只读取证**，不触发发布；发布须经主理人显式授权（Q4 铁律）。

---

## §8 风险与回滚

### 8.1 真源快照保留
- `src/consultant/app.js` 当前快照 md5=`8a1c75ec` / 852,965 B / 纯 CRLF（实测 `md5sum` 确认）。落盘保留于版本库/备份，作为回滚基线。
- 任何实施前先 `git stash` / 打标签，确保可一键还原至 `8a1c75ec`。

### 8.2 `_rebuild_cons_p202.js` 回滚锁值步骤
1. 若重建后 `NEW_MD5 ≠ f21ea0ac4b40…` 或三副本 md5 不一致 → 说明 `src` 改动破坏锁或注入异常。
2. 回退：`git checkout <8a1c75ec快照> -- src/consultant/app.js src/consultant/styles.css src/consultant/index.html`。
3. 重跑 `node _rebuild_cons_p202.js`，校验 `NEW_MD5` 恢复且三副本字节全等。
4. **禁止**直接手改 `publish-consultant/fhes-consultant-platform.html` / `publish-advisor/index.html` / `fhes-relay-svc/public/index.html` 任一副本（违者必破 `f21ea0ac` 锁）。

### 8.3 GPS（Q2）默认关闭开关位置
- 开关常量 `CONS_VISIT_GPS_ENABLED`（默认 `false`，见 T05 / §4.8）。
- 采集仅在 `CONS_VISIT_GPS_ENABLED===true` 且客户客户端授权后触发；本论默认不采集，符合 Q2「默认关闭、授权后采集、不强制」。

### 8.4 fid 未就绪时 `family_id` 过渡空值处理
- `fhes_visits.family_id` 默认 `''`（空），过渡期所有家庭聚合/回写处 `if(!family_id) 跳过`（见 T05 / §4.9）。
- fid（P0-01）就绪且成员授权（Q5）后，填值不破坏既有；回写函数 `visitWriteBackToFamily` 届时实现。

### 8.5 其他风险
- **合规收紧**：纪实文本过 `_smoke_compliance` 词表，PII 走 `maskName/maskPhone`（`app.js:467/474`）；命中医疗红线/家道红旗仅关怀/转介，零付费引导（沿用 `app.js:7515` 说明）。
- **redeem 端点张力**（最高风险）：见 §5.1 核实依赖——P0-03 PRD D-14「used_count 递增/防复用一律不做」与 Q3「redeem 已部署且原子递增」冲突，落地前必须实测端点，否则按降级方案仅写 `fhes_visits.status='done'`。

---

## 附：工程师落地最易踩的 3 个坑（架构师提示）
1. **误改 `consStartConsult` / `consQuota*` / `consAdvisoryQueueHtml` 内部**（破坏 H3 回归与已上线对谈能力）。纪律：巡访→对谈**只能** `onclick="consStartConsult(oid)"` 调用，额度展示**只能**读 `consQuotaRemain/Total/Used`，**零重写**。
2. **破坏 `f21ea0ac` 三副本锁**。任何 `app.js/styles.css/index.html` 改动**必须**经 `_rebuild_cons_p202.js` 重建并校验三副本字节全等；**严禁**直接手改三个 HTML 产物（脚本实测仅写 `publish-consultant` 其一，另两副本须按字节复制校验）。
3. **redeem 端点未核实即上线**（Q3 与 P0-03 D-14 口径张力）。若 relay `/api/productcode/redeem` 未实装原子递增+防复用（`reason:'used'`），巡访核销须**降级**为仅写 `fhes_visits.status='done'`，否则会出现「已记录但未核销 / 超用」静默不一致。
4. （附加）**行号漂移导致挂载点错**：PRD 多处行号漂移（如 `applyNavVisibility` 不存在、真实门禁是 `canAccess` `app.js:893`；`PAGE_PERM` 在 `app.js:892` 非 `1372`；`maskName/maskPhone` 在 `467/474` 非 `9681`）。**一律以本设计 §2 实测行号为准**。

---

## §9 主理人复核勘误（2026-11-08，QA 取证后追加）

> 本章为**增量勘误**，不改写 §1–§8 原文（保留架构师原始产出可追溯）。工程师实现已落地并经独立 QA，以下为以真实代码 / 线上端点为准的事实修订与待裁决项。**本章效力高于 §1–§8 中与之冲突的表述。**

### 9.1 事实修订 A —— `f21ea0ac` 锁的正确语义（推翻 T06 / §7 H4 / §8.2 的「md5 字面值不变」）

- **原文错误**：§6 T06「重跑 `_rebuild_cons_p202.js` → 取 `NEW_MD5`，须 = `f21ea0ac4b40…`」、§7 H4「md5 锁仍 `f21ea0ac`」、§8.2「若重建后 `NEW_MD5 ≠ f21ea0ac…` 即破坏锁」。
- **为何不成立**：巡访模块从零新建，`app.js` 由 852,965 B 增至 878,539 B（+25,574 B），重建产物必然变化（实测 939,443 B）。「新增代码」与「md5 字面值恒等于旧值」数学上不可兼得，照原文执行工程师无法交付。
- **正确语义**（以门禁脚本自身注释为准，非推测）：
  - `contract_points.json:54` note：「顾问端真品 md5 锁（**改造后刷新**）；偏差=源漂移」
  - `_preflight_consultant_src.js:23` 注释：「…改造后**经重建刷新**，2026-11-07」
  - ⇒ 锁 = **①三副本字节全等**（不变量）+ **②门禁常量随每次改造同步刷新到新 md5**（可变基线）。`f21ea0ac` 是当前基线值，不是永久常量。
- **受影响刷新点（共 4 处，须一次性同步，否则门禁必然转红）**：`contract_points.json:54 expectMd5`、`_preflight_consultant_src.js:23 ONLINE_MD5`、`_verify_advisor_slot.js:79–80`（两处 913828/md5 及其 ZERO_REG 中 `src/consultant/app.js` 的 852965/`8a1c75ec`）、以及三副本字节数。**本轮未执行**（属发布准备，见 9.4）。

### 9.2 事实修订 B —— `redeem` 真实端点契约（推翻 §5.1 的请求/响应示例）

- **实测证据**（2026-11-08 线上只读探针，未产生任何核销）：`GET /api/health` → 200；`POST /api/productcode/redeem` 空探针 → `400 {"ok":0,"matched":false,"reason":"badreq","usedCount":0}`。端点即 `fhes-relay-svc/server.js:312–339` 的实现版，Q3「复用已部署端点」成立。
- **真实契约**：请求 `uid` 必填；`['order','phone','code','kind']` 中**至少 2 个非空**作为匹配条件（`_prov.every` 逐字段比对 `productcodes` 行）；响应 `{ok, matched, reason, usedCount, resolved}`。
- **§5.1 的 `{code, owner_id, reason, ref}` 为误述**；工程师实现 `{uid, code, kind}` 与真实端点对齐（`uid` + 2 个 prov），响应读 `r.matched/r.usedCount/r.reason` 亦对齐。
- **防复用口径纠正**：relay 是按 `max_uses` 封顶（`used>=max` → `reason:'used'`），**没有 `ref`/`visit_id` 幂等去重**。§5.1「同一 visit_id 重复 redeem 返回已核销」不成立。当前实现依赖状态机 `done` 终态 + UI 不再显示完成按钮来避免重复核销，业务上可闭环，但须在 P0-03 补 `ref` 幂等后才具备账实强一致。
- ⚠️ **潜在匹配失败**：工程师以 `kind:'phone'/'onsite'`（巡访类型）作为 prov 字段，而 relay 的 `kind` 是**产品码行**字段（默认 `'product'`）。若阶段四礼盒产品码行的 `kind` 非 `phone/onsite`，将返回 `notfound`。当前过渡期 `CONS_VISIT_PRODUCT_CODE=''` 使 `consVisitRedeem` 直接返回 `no-code`、不调用端点，故本轮不触发；P1-02 派发产品码时须按 `order/phone/code` 口径建码或对 `kind` 取值对齐。

### 9.3 事实修订 C —— P0-03「D-14 张力」已证伪

- §5.1 与 §8.5 依据旧 PRD §8 D-14「used_count 递增/防复用一律不做」推断端点可能未实装、要求降级。**该前提已过时**：P0-03 后续实施轮已上线 `redeem`（原子 `used_count++` + `max_uses` 封顶），9.2 线上探针为证。
- ⇒ **无需降级方案**；Q3 按「巡访完成调一次 redeem」执行。架构师提示的「最易踩坑 3」就此关闭。

### 9.4 待主理人裁决 / 授权项（本轮一律未执行，铁律）

| 编号 | 事项 | 两种口径 | 本轮状态 |
|---|---|---|---|
| **D-1** | redeem 失败/未配置产品码时，巡访是否置 `done` | 设计 §5.1 严格口径：失败**不置 done**，保持 `doing` + 留痕 + 提示重试 | **已裁决（T94 落地）**：主理人 2026-11-09 授权「#2 + #5 一并推进」，D-1 切回严格口径并上线；产品码 `VISIT12-20261109-001` 已派发、`CONS_VISIT_PRODUCT_CODE` 已绑值，核销失败保持 `doing`，第 13 次触发 `used` 提示补购 ¥199/次 |
| **D-2** | 重建三副本 + 刷新 4 处门禁常量 + 独立发布 | 属 Q4 已裁定的「独立发布闸口」，**发布须主理人当轮显式授权** | **未执行**。真源 `app.js` 已改（878,539 B / `c783e924`），三副本仍 `f21ea0ac`/913,828 B，**当前处于已知的源—产物失同步状态**，线上仍为旧版且功能可达，无用户可见回归 |

### 9.5 工程师实现 3 处缺陷及 QA 修复（已闭环）

| # | 缺陷 | 违反 | 修复 |
|---|---|---|---|
| 1 | `consVisitAdvisoryQueueHtml()` 客户名 `escHtml(c.name)` 未脱敏（其余 4 处均已 `maskName`） | PRD 合规「PII 脱敏展示」 | 改 `escHtml(maskName(c.name\|\|'客户'))` |
| 2 | `consVisitFinish()` 对 `planned` 隐式置 `doing` 再 `done`，且 UI 对 planned 显示「完成」 | 设计 §3.2 / H1「禁止 planned→done 跳态」 | 守卫改仅 `doing` 可完成；删除隐式跳态；模态/列表按钮按状态条件化 |
| 3 | 新增段 4 处 `color:#94A3B8` | 项目铁律（须 `var(--color-text-subtle)`） | 替换为 `color:var(--color-text-subtle)` |

- 修复保持 **纯 CRLF（bareLF=0）**、6 个既有契约函数体与基线逐字节一致。
- 独立 QA：真实 Chromium 运行态 0 pageerror、状态机真值表全对、非法跳态被拒、`renderVisits()` 实渲染、Q2 GPS 默认关、Q5 `family_id` 空值容错均通过；**3 组缺陷回退变异各自精确变红（真红、零假绿）**。证据见 `_work_consvisit_qa/verify.out.json`。

---

## §10 主理人裁定与本地收口记录（2026-11-08，V1.1 定稿）

### 10.1 两项裁定（已闭环，不再作开放问题）

| 编号 | 主理人裁定 | 落实 |
|---|---|---|
| **D-1** | **D-1 严格口径：已落地（T94）** —— redeem 失败 / 产品码未配置（极端兜底）时，巡访**不置 done**，保持 `doing`，`note` 标注失败原因并提示重试，保证数据不自欺 | 2026-11-09 主理人授权「#2 + #5 一并推进」，relay `redeem` 补 `ref` 幂等 + 顾问端 `consVisitFinish` 切严格口径，并派发产品码 `VISIT12-20261109-001`（`max_uses=12`/365 天/`kind=phone`），`CONS_VISIT_PRODUCT_CODE` 绑值；详见 §11.12 |
| **D-2** | **仅本地收口：授权** —— 重建三副本 + 精确刷新门禁常量 + 全门禁复跑；**不发布**，线上保持旧版 | 已执行，见 10.2 |

### 10.2 本地收口执行结果（脚本 `_work_consvisit_qa/local_close.cjs`）

- **收口前真红基线**：`node _preflight_consultant_src.js` → A2/B2 FAIL（源构建产物 ≠ 线上真品）；`node _verify_advisor_slot.js` → A23 FAIL（`app.js` 已改而 ZERO_REG 仍锁旧值）。
- **重建**：`node _rebuild_cons_p202.js` → 产物 `939,443 B / md5 <TOKEN_REDACTED>` / 纯 CRLF（CRLF=12,125，bareLF=0）；字节复制到 `publish-advisor/index.html` 与 `fhes-relay-svc/public/index.html`，**三副本字节全等**。
- **门禁刷新 4 处**（逐处精确命中数断言、保持纯 LF）：
  | 文件 | 刷新内容 |
  |---|---|
  | `contract_points.json:54` | `expectMd5` → `927495d2…`；note 改为本轮留痕；新自身指纹 `28be4618…` / 9,745 B |
  | `_preflight_consultant_src.js:23` | `ONLINE_MD5` → `927495d2…`；注释追加刷新日期 |
  | `_verify_advisor_slot.js:78–81` | ZERO_REG 四行 → `app.js` `c783e924…`/878,539 B、两副本 `927495d2…`/939,443 B、`contract_points.json` `28be4618…`/9,745 B；注释追加合法刷新留痕 |
- **自指解法**：先改 `contract_points.json` → 计算其新 md5 → 再写入 `_verify_advisor_slot.js` 的 ZERO_REG；后置断言校验自指闭环、旧值零残留。
- **备份**：`_bak_consvisit_local_20261108/`（7 个文件，含三副本、3 份门禁、真源），可一键回滚。

### 10.3 复跑验证（全部实跑，非自报）

| 门禁 | 收口前 | 收口后 |
|---|---|---|
| `_preflight_consultant_src.js` | A2/B2 FAIL | **5/5 GATE PASS**（A2/B2 转绿） |
| `_verify_advisor_slot.js` | A23 FAIL | **24/24 ALL_PASS**（A23 转绿） |
| `_preflight_local133.js V5.0.27`（嵌套漂移守卫） | — | **68/68 ALL PASS** |
| 客户端 6 副本 | `3bbd2563` | **`3bbd2563` 零回归** |
| 新制品真实 Chromium | — | **0 pageerror**、状态机/流程/渲染/Q2/Q5 全通过 |
| **门禁变异**（`gate_mutation.cjs`） | — | **IS_PASS: YES**：基线全绿；改槽位副本 → `_verify_advisor_slot.js` 真红；改顾问真品 → 两门禁同时真红 ⇒ 非「改绿」 |

### 10.4 线上零变更终检（穿透 CDN）

- 顾问端 `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY` → 仍 `<TOKEN_REDACTED>`（旧版）
- 客户端 `https://xunyibao-family-health.app.workbuddy.host/` → 仍 `<TOKEN_REDACTED>`（V5.0.27）
- ⇒ **未部署、未发布、未上线**；本地制品已就绪待发布。

### 10.5 唯一剩余闸口

**独立发布上线**须主理人**另轮当轮显式授权**（Q4 铁律）；届时复用 `publish-advisor` 槽位，发布后须做穿透 CDN 逐字节取证 + 真实 Chromium 点选验证。

> 【V1.2 注】本闸口已于 2026-11-08 当晚执行完毕，见 §11；原文保留以便追溯。§10.5 中「复用 `publish-advisor` 槽位」的措辞为逻辑槽位名，**实际物理部署目录以 `.genie` 权威映射 `fhes-relay-svc/` 为准**（`publish-advisor/` 无 server.js，不可作 relay 源）。

---

## §11 顾问端独立发布上线记录（2026-11-08，V1.2 定稿）

> 主理人本轮显式授权「顾问端独立发布上线」，Q4 铁律闸口关闭。本章为增量留痕，不改写 §1–§10 原文。

### 11.1 发布前取证（部署目标与源）

| 项 | 实测 | 判定 |
|---|---|---|
| lrDReX 权威 `.genie` | `appId=wbapp_lrDReXkYidh0zgWetbmYVG`，`localDir=fhes-relay-svc`，`appType=web`，**无 entryHtml** | Node http-service，须整目录发布 |
| `applications.yaml` | 未收录 lrDReX、名称陈旧 | stale，不采信 |
| `fhes-relay-svc/` | `server.js`(25,965B)+`package.json`+`public/index.html`(939,443B)+冻结资产 | **合法 relay 源** |
| `publish-advisor/` | 纯静态三件套，无 server.js | ⛔ 绝不可作 relay 源 |
| 本地三副本 | 均 `927495d2…`/939,443B/CRLF 12,125/bareLF=0 | 字节全等 |
| 门禁 | `_verify_advisor_slot.js` **24/24 ALL_PASS**；`_preflight_consultant_src.js` **5/5 GATE PASS** | 全绿，可发布 |
| 资产闸 | `fhes-relay-svc` 合计 1,416,808B；`fhes-data.28a5157fbb2c.js`=`bd0d5f9e…`/353,088B | 冻结资产未动 |
| 线上现状 | 顾问端 `f21ea0ac`/913,828B；客户端 `3bbd2563`/1,782,624B | 确认未发布 |
| 回滚备 | `_bak_t90_predeploy/rollback_advisor_V5026_f21ea0ac.html`（另 `_bak_consvisit_local_20261108/` 三份旧版） | 可一键回滚 |

- `server.js` 核证：`PORT=process.env.PORT||8765`、`HOST='0.0.0.0'`；`package.json` 有 `start: node server.js` + `main`；`serveStatic()` 把 `/` → `public/index.html` 并 `fs.readFile` 原样 `res.end(buf)`，**零加工** ⇒ 线上 md5 必然等于本地 `public/index.html`。
- ⚠️ **分享码网关**：不带 `?sharecode=VKBTMFSNEY` 时所有请求（含 `/api/*`）均返回 403「链接不完整」页，属平台网关层而非 `server.js` 逻辑；线上取证（HTML 与 API）一律须带该参数。

### 11.2 发布动作

- 授权：主理人「顾问端独立发布上线」（当轮显式，Q4 满足）。
- 调用：`workbuddy_sites_deploy(action=deploy, directory=E:\…\fhes-relay-svc, language=node, appName=询易宝顾问工作台, domainPrefix=xunyibao-advisor-workbench, userAskedToPublish=true)`。
- 返回：`sites_deploy_result`，`sandboxId=<TOKEN_REDACTED>`，`deployedAs=http-service`，`verified:true`，shareLink 保持 `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY`。
- 部署工具新写的工作区根 `.genie` 与包根权威 `.genie` **逐字段一致**（appId/name/localDir/appType），未复现 T89 的 name 误标。

### 11.3 发布后穿透 CDN 逐字节取证

| 入口 | 结果 |
|---|---|
| `/?sharecode=…`（3 次独立 no-cache 请求） | 200 / **939,443B / `<TOKEN_REDACTED>`** / CRLF 12,125 / bareLF=0 / V5.0.x×20 / `page-visits=true` / `consVisitAdvisoryQueueHtml=true` |
| `/index.html?sharecode=…` | 同上（200 / 939,443B / `927495d2…`） |
| `/api/health?sharecode=…` | 200 `fhes-sync-bridge ok (cloud=on)` |
| `/api/productcode/redeem?sharecode=…` 空 body / 仅 uid | 400 `nouid` / 400 `badreq`（契约零回归） |
| 客户端 6QA9X `/` | 200 / 1,782,624B / `3bbd2563…`（零回归） |

⇒ 线上顾问端由 `f21ea0ac`/913,828B 切换为 `927495d2`/939,443B，**与本地三副本逐字节全等**。工具 `verified:true` 未被直接采信，全部经独立复验。

### 11.4 真实 Chromium 线上点选（`_work_consvisit_qa/live_probe_t90.cjs`）

- 0 `pageerror`、0 `requestfailed`；title「FHES顾问统一管理平台」，非 403 gate 页，`#page-visits` 存在。
- 15 个符号（11 个新增 `visit*`/`consVisit*` + `consStartConsult`/`consQuotaRemain`/`consFlagLevel`/`fhesCloudCons`）全部 `function`；`fhesCloudCons()`=`bound`。
- 状态机真值表全对（4 条非法跳态/回流均 false）；新建→`planned→done` 被拒、`doing→done` 成功、终态 `done`。
- `mgGo('workqueue','visits')` 调用成功；`renderVisits()` 实渲染 1,685 字符，含「巡访任务/巡访统计/新建巡访」；真实点击「新建巡访」无报错。

### 11.5 3 条 console 404 的精确归因（新增已知缺口，非本次回归）

- 现象：线上探针出现 3 条 `Failed to load resource: 404`。lead 分阶段归因（`probe_404_attribution.out.json`）为「页面加载 0 / `fhesCloudCons()` 初始化 0 / 新建·流转巡访阶段 3 个」；**独立 QA（T91）进一步精确复现**：这 3 条是 **POST** 请求（PostgREST upsert，`fetch/XHR`，**不是** script/image/favicon/stylesheet），均由 `/.cloud/database/rest/fhes_visits?columns="visit_id",…,"updated_at"` 发出，逐条对应 `visitCreate` 1 条 + `visitSetStatus(doing)` 1 条 + `visitSetStatus(done)` 1 条；`planned→done` 被状态机拒绝、不触发第 4 次，故恰好 3 条。
- **纯加载态澄清**：T91 用 4 个场景（含精确复刻 lead 的「无 `_t` / domcontentloaded / 4500ms」）验证纯页面加载均为 0 console.error / 0 pageerror / 0 requestfailed / 0 个 HTTP>=400，首屏仅 2 个响应（主文档 200 + `workbuddy-cloud-sdk.js` 200）⇒ **3 条 404 不是加载期缺失的静态资源，而是探针自身 flow 用例触发的云端写入**。
- 根因：lrDReX 云库**尚未创建 `fhes_visits` 表**（REST 404）。代码层 `src/consultant/app.js:7495–7512`：`consVisitPersist()` 以 `localStorage['fhes_visits_local']` 为主路径；`consVisitCloudUpsert()` 对 `fhes_visits` 的写入是 best-effort 且 `.catch(function(){})` **静默吞错** ⇒ 0 pageerror、功能降级到本机草稿仍可用，但**数据未上云、跨设备同步不通**。
- **因果对照（T91，零云库写入）**：QA 用 `page.route` 拦截所有写请求并 `fulfill(404)` 零转发；场景 A（覆盖 `consVisitCloudUpsert` 为空函数）→ 0 条 404、9 个步骤全成功（`cloudBind=bound` / `visitCreate=1` / `badJump=false` / `doing=true` / `done=true` / `mgGo=called` / `renderVisits=1680` / `click=CLICKED`）；场景 B（启用云写）→ 恰好 3 条 404 ⇒ 404 与巡访交互链路的因果关系被变异验证锁定。
- **服务端直探实证**（2026-11-08，决定性）：`GET /.cloud/database/rest/fhes_visits` + anon publishableKey → `404 DATABASE_PGRST205 Could not find the table 'public.fhes_visits' in the schema cache`；对照组**同一 key** 请求 `fhes_relay_store?select=collection,key&limit=1` → 200 且返回真实数据行 ⇒ **确证为表缺失，非 RLS 权限拒绝、非 key 失效**（修法确定为「建表 + RLS」，而非仅调整策略）。
- ⚠️ 探测口径：`sharecode` 不可拼进云 REST query（PostgREST 当 filter 解析 → `DATABASE_PGRST100 failed to parse filter`）；云 REST 路径本身不走分享码网关，带 `x-wb-webapp-access-key` 即可。不带 sharecode 的 favicon / apple-touch-icon / manifest / robots 返回 **403「链接不完整」gate 页（2,988B）而非 404**；带 sharecode 时 Node `serveStatic` 对不存在的 favicon 才返回 404，且浏览器纯加载态并未请求 ⇒ **与这 3 条 404 无关**。
- 资产实测：`workbuddy-cloud-sdk.js` 71,891B / `c52b7ce1…` 首屏自然加载 200；`fhes-data.28a5157fbb2c.js` 353,088B / `bd0d5f9e…` 为**懒加载**（`fetch(DATA_FILE)`，首屏不请求），须显式 `GET`（带 `&_t=`）验证 200；`/index.html` 200。
- 定性：**不是本次发布引入的回归**，而是 §8.4 / Q5「fid 就绪后回写」尚未兑现的既有缺口（P0-01 fid 数据模型 + 云 schema seed 未落地），亦印证诊断铁律「门禁绿灯 / 0 console error 不能排除静默 catch 失败」。
- ⚠️ **取证纪律差异（如实留痕）**：lead 的 `live_probe_t90.cjs` 未做写请求拦截，其 flow 用例实际向 lrDReX 发出 3 次 POST upsert；因表不存在均返回 404，**零数据落库**。T91 全程按只读约束拦截、零转发。**后续线上探针一律以 T91 口径为准**（写请求必须拦截）。
- 后续待办（须主理人另轮裁决，本轮未动代码、未建表）：见 §11.8。当前按过渡口径「本机草稿」运行，符合 D-1 裁定。

### 11.6 结论

**IS_PASS: YES（独立发布上线完成，功能级口径）**。代码层、门禁层、字节层、运行态层、API 契约层、零回归层全部取证通过；唯一新增识别项为 `fhes_visits` 云表未建（既有缺口、静默降级、不在本轮验收范围，见 §11.7 口径裁定）。

### 11.7 独立 QA（T91）交叉验证与验收口径裁定（2026-11-08）

- 独立 QA `t90-live-qa` 以 fresh-eyes 复跑 2 轮，交付 `_work_consvisit_qa/live_probe_t91_{fresh,round2,round2b}.*` 与 `live_probe_t91_summary.json`。其 **4 项指派判据（页面运行态 / 巡访模块 / 云绑定 / 家庭端零回归）全部通过**，与 lead 结论一致（主文档 200/939,443B/`927495d2`/CRLF、`/api/health` 200、0 pageerror、15 符号齐、状态机真值全对、`renderVisits()` 实渲染、`fhesCloudCons()`=bound、点击无异常、家庭端 0 error 且四阶段字符串齐）。
- **QA 判定 `IS_PASS: NO`**，唯一原因是新发现的 P1 数据链缺陷（`KI-T91-1`：云端 `public.fhes_visits` 表缺失）。QA 明确写明「若本次上线口径仅到『页面运行态 + 本地 localStorage 镜像』，则这 4 项判据为 PASS，请主理人按口径裁定」。⇒ **两结论非事实冲突，是验收口径差异**。
- **Lead 口径裁定（本轮）**：维持 **IS_PASS: YES（功能级上线通过）**，依据四条：
  1. PRD **Q5「fid 就绪后回写」** 明确把云端持久化排在 P0-01 fid 数据模型之后；
  2. 本设计 **§8.4「fid 未就绪时 `family_id` 空值过渡」** 约定本机草稿；
  3. 主理人 **D-1 裁定「过渡期务实口径 / 已本地归档」**（§10.1）；
  4. 本轮授权范围仅「顾问端独立发布上线」，**不含云 schema 变更**（所有部署/建库须另轮授权）。
  ⇒ 云端持久化**不在本轮验收范围**，不构成上线阻断；页面、状态机、渲染、核销联动均可用。
- **同时全盘采纳 QA 的 P1 缺陷**，升级为下一轮必修项（§11.8），不因口径裁定而降级、不关闭。
- QA 补正已并入 §11.5：3 条 404 为 **POST upsert**，逐条对应 `visitCreate` / `visitSetStatus(doing)` / `visitSetStatus(done)`；纯加载态 4 场景 0 个 >=400；因果对照 A/B 变异验证；`fhes-data` 懒加载；favicon 403 gate 辨析；以及 lead 探针未拦截写请求的取证纪律差异。
- 其他低优先级辨析（P3）：未登录遮罩下真实鼠标点击按钮 0×0 不可达，属已知登录态表现，非白屏、非功能故障，自动化用 JS `click` 验证即可。

### 11.8 下一轮必修项（须主理人另轮授权，本轮未执行）

| # | 事项 | 验收判据 |
|---|---|---|
| 1 | lrDReX 云库补建 `public.fhes_visits` 表（14 列，列名取 upsert 请求的 `columns` 参数）+ 检查 RLS / anon 写权限 | 补建后复跑 T91 `Round2b` 场景 B → **0 条 404** |
| 2 | `consVisitCloudUpsert()` 增加失败可观测（`console.warn` + 本地待同步队列），去除静默吞错 | 断网 / 表缺失时页面有明确提示且数据不丢 |
| 3 | fid 归户（P0-01）就绪后实现 `visitWriteBackToFamily` 回写，填实 `family_id` | 巡访记录可跨设备 / 多端同步 |
| 4 | P0-03 补 `ref` 幂等 + P1-02 派发产品码后，D-1 由过渡口径切回严格口径 | 核销账实强一致 |

### 11.9 T92 云端补表闭环记录（#1，2026-11-08，主理人授权「走 #1+#2 最小闭环」）

> 本章记录 **#1「补建 `fhes_visits` 表 + RLS」** 的完整落地与取证；#2「去静默吞错」的代码侧改造另记。

#### 11.9.1 执行口径与安全边界

- 所有 MCP 数据库调用**显式传 `applicationId: "wbapp_lrDReXkYidh0zgWetbmYVG"`**；对 `wbapp_6QA9X2U5Kqo9y3DJ62Ehxf` 只用只读工具，对 `wbapp_VAhXk7Nuqz6prLX5suS0Vq` 零调用。
- ⚠️ **规范冲突与实证裁定**：`cloud-service/references/database/management.md:32` 写「`applicationId` 由可信侧注入，模型不得传」，但本会话 MCP 工具 schema 将其列为 **required**，且只读实测对两个 app 返回了不同表清单（lrDReX 9 张含 `fhes_relay_*`、6QA9X 6 张），**证明显式传参在本环境确实生效且必要**。据此全程显式指定，并在写操作前用 6QA9X 只读清单做跨云隔离对照。
- 按 management.md 要求：单语句单调用；`mode:"migrate"` 走管理员角色；`GRANT`（表级）与 `CREATE POLICY`（行级）**两道门都执行**；`CREATE POLICY` 前先 `DROP POLICY IF EXISTS` 保幂等。新表为空，`ENABLE ROW LEVEL SECURITY` 无存量数据风险。

#### 11.9.2 落地的 DDL（14 列，列名对齐 SDK upsert 的 `columns` 参数）

```sql
CREATE TABLE public.fhes_visits (
  visit_id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT '', family_id TEXT NOT NULL DEFAULT '',
  advisor_id TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL DEFAULT 'phone',
  plan_at TEXT NOT NULL DEFAULT '', exec_at TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'planned', note TEXT NOT NULL DEFAULT '',
  linked_consult TEXT NOT NULL DEFAULT '',
  gps_lat DOUBLE PRECISION, gps_lng DOUBLE PRECISION,
  created_at TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT ''
);
COMMENT ON TABLE public.fhes_visits IS 'FHES 顾问端巡访/对谈工作台：巡访任务与状态流转记录（R-CONS-VISIT，2026-11-08 补建；fid 归户后回写 family_id）';
ALTER TABLE public.fhes_visits ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.fhes_visits TO authenticated, anon;
DROP POLICY IF EXISTS fhes_visits_all ON public.fhes_visits;
CREATE POLICY fhes_visits_all ON public.fhes_visits FOR ALL TO authenticated, anon USING (true) WITH CHECK (true);
```

- **类型决策依据**：`plan_at/exec_at/created_at/updated_at` 用 `TEXT` 而非 `TIMESTAMPTZ`，因为 `visitCreate()`（app.js:7525–7532）写入的是 ISO 字符串且 **`exec_at` 初值为 `''`**；若用时间类型，首次 upsert 会因 `invalid input syntax` 失败。`gps_lat/gps_lng` 用可空 `DOUBLE PRECISION` 承接 `null`。`visit_id TEXT PRIMARY KEY` 承接 SDK `upsert([v])` 的 `on_conflict` 主键。
- **RLS 口径说明（治理风险，须留痕）**：策略为 `FOR ALL ... USING(true) WITH CHECK(true)` 全开放，与 lrDReX 现有 9 张表的 `xxx_all` 范式一致。未采用 `owner_id = auth.uid()` 是因为代码里的 `owner_id` 是客户 `accountId`、`advisor_id` 是 `window.CONS_ACCT.uid`，**均不等于 `auth.uid()`**，加此限制会直接导致 `42501` 写不进、闭环不成立。⇒ 当前为**过渡口径**；P0-01 fid 归户 + 顾问身份映射就绪后，应收紧为按 `advisor_id` / `family_id` 隔离的策略。

#### 11.9.3 验证矩阵（全部实跑）

| # | 判据 | 实测 | 结果 |
|---|---|---|---|
| 1 | `db_list_tables(lrDReX)` | 新增 `fhes_visits`，`RLSOn=true`，表注释正确 | ✅ |
| 2 | `db_describe_table(fhes_visits)` | 14 列、主键 `visit_id`、类型/默认值与 DDL 一致 | ✅ |
| 3 | `db_list_rls(lrDReX)` | 新增 `fhes_visits_all` / `ALL` / `Using=true` / `WithCheck=true` | ✅ |
| 4 | 线上 REST `GET /.cloud/database/rest/fhes_visits?select=*` | 由 `404 DATABASE_PGRST205` → **200 `[]`** | ✅ |
| 5 | SDK 等价写入往返（anon key） | `POST` upsert → **201**；`GET` 读回字段一致 → 200；`DELETE` 精确 WHERE → 204；清理后 `[]` → 200，**零残留** | ✅ |
| 6 | 线上真实 Chromium flow（`_work_t92/live_roundtrip.cjs`） | 3 次 POST upsert → `201/200/200`，**`httpGte400=[]`、`consoleErrors=[]`、`pageErrors=[]`**；readBack 200；清理 204；`verdict=PASS` | ✅ |
| 7 | 跨云隔离 | 6QA9X 的 `db_list_tables` 仍为 6 张、无 `fhes_visits` | ✅ |

⇒ **T91 `KI-T91-1`（3 条 404 / 数据未上云）的云端主因已闭环**；T91 建议的「复跑 Round2b 场景 B → 0 条 404」由判据 6 等价满足。

#### 11.9.4 新发现（已转入 #2 修复范围）

线上 flow 探针的 `readBack` 显示云端最终 `status='doing'`，而本地状态机已是 `done` ⇒ **同一 `visit_id` 的 3 次异步 upsert 无串行化，发生乱序覆盖，云端最终态可能落后于本地**。已把「per-visit_id 串行化/去抖 + 最后一次 payload.status==='done' 断言 + 对应真红变异」补充派给工程师，纳入 `consVisitCloudUpsert()` 重写范围。此为建表后才可观测到的新问题，非 #1 回归。

### 11.10 T92/#2 本地闭环记录（去静默吞错 + 串行化 + 自动消费，2026-11-08，待部署）

> 主理人授权「走 #1+#2 最小闭环」。#1 见 §11.9；本章记 #2 代码侧完整落地与 lead 独立验收。本章所有改动**仅本地**：线上顾问端仍 `927495d2`/939,443B，客户端 `3bbd2563`/1,782,624B，未部署、未发布。

#### 11.10.1 缺陷链与修复范围

| # | 缺陷 | 来源 | 修复 |
|---|---|---|---|
| 1 | `consVisitCloudUpsert()` 的 `.catch(function(){})` + `catch(e){}` 双重静默吞错 | §11.5 / QA §十一 | 全失败路径 `console.warn('[fhes-visits] …')`，含 visit_id 与 err.message / 原因 |
| 2 | 失败后数据只在本机、无任何留痕 | T91 P1 | `localStorage['fhes_visits_pending_sync']` 去重 visit_id 队列（零 PII 全文），读/写均 try/catch + warn |
| 3 | 同一 `visit_id` 三次异步 upsert 乱序覆盖（云端 `doing` vs 本地 `done`） | §11.9.4 / `_work_t92/live_roundtrip_t92.out.json` | `_consVisitWriteChain[vid]` + `_consVisitEnqueue()` 串行 Promise 链；调用时 `snap=[JSON.parse(JSON.stringify(v))]` 快照，杜绝活引用被 `visitSetStatus` 就地改写 |
| 4 | 待同步队列零消费触发点（死链） | lead 审读真源发现 | boot 两分支（`consVisitLoad()` 前置守卫后调 `consVisitSyncPending()`）+ `window.addEventListener('online', …)`，均带 try/catch + warn |

#### 11.10.2 终值（多轮干净 rebase 后的最终基线）

| 文件 | md5 | 字节 | 换行 |
|---|---|---|---|
| `src/consultant/app.js` | `<TOKEN_REDACTED>` | 884,790 | CRLF=11679 / bareLF=0 |
| `publish-consultant/fhes-consultant-platform.html` | `<TOKEN_REDACTED>` | 945,694 | CRLF=12271 / bareLF=0 |
| `publish-advisor/index.html` | 同上 | 945,694 | 同上 |
| `fhes-relay-svc/public/index.html` | 同上 | 945,694 | 同上 |

三副本逐字节全等。门禁常量刷新 4 处：`contract_points.json:54 expectMd5`、`_preflight_consultant_src.js:23 ONLINE_MD5`、`_verify_advisor_slot.js:78-82 ZERO_REG` 四行（含 `contract_points.json` 自身 `846af91b…`/9,834B 自指闭环）；严格「先改 cp 算新 md5，再写 ZERO_REG」。中间轮次值（`13412143`/`1f2f6424`、`05506b63`/`fb071d17`、`6abaeb5f`/`ea7ac83`）在三门禁文件与真源中零残留。备份 `_bak_visit_sync_T91_20261108/`（7 文件）与 `_bak_visit_sync_gap2_20261108/`（7 文件）均在包根，未混入 `publish-advisor/`（A03 实测 0）。

#### 11.10.3 Lead 独立验收（不采信工程师自报）

| 判据 | 实测 |
|---|---|
| `_verify_advisor_slot.js` | 24/24 ALL_PASS |
| `_preflight_consultant_src.js` | 5/5 GATE PASS |
| `_preflight_local133.js V5.0.27` | 68/68 ALL PASS（含顾问端源漂移守卫 5/5） |
| 真实 Chromium `_work_visit_sync/verify_visit_sync.js` | **57/57 ALL_PASS**，0 pageerror；D13c `landed=planned>doing>done last=done`；D13e in-flight 峰值=1；D14 boot 自动消费 `syncCalls=1 posts=1 queue=[] missingWarn=false`；D15 `online` 消费 `calls=1 upserts=[…] queue=[]`；D11 本地 fulfill=4 / 真实转发=0 |
| 变异 `_work_visit_sync/mutate_visit_sync.js` | **20/20 MUTATION_OK**：FIXED 57/57；M1 24 红、M2 7 红、M3 4 红（`landed=done>doing>planned last=planned`、in-flight 峰值=3，**与线上 readBack=doing 同型**）、M4 精确 2 红 `{D14,D15}` 其余 55 绿；RESTORED/FIXED_AGAIN 57/57；MUT-19 真源与重建产物逐字节零污染 |
| 客户端 / 冻结资产 / 版本戳 | 6 副本 `3bbd2563`/1,782,624B；`fhes-data.28a5157fbb2c.js` `bd0d5f9e`/353,088B；顾问 V5.0.14 / 客户端 V5.0.27，四戳互锁未动 |
| 线上零变更 | `/` 与 `/index.html?sharecode` 均 200 / 939,443B / `927495d2`；`/api/health` 200；客户端 `/` 200 / 1,782,624B / `3bbd2563` |

#### 11.10.4 仍待闭环（须主理人另轮授权或后续排期）

1. **部署闸口**：#2 本地产物尚未发布至 lrDReX。部署须主理人**另轮、当轮显式授权**；发布源为 `fhes-relay-svc/` 整目录（http-service），非 `publish-advisor/`。
2. `visitWriteBackToFamily` fid 回写（Q5，P0-01 就绪后）；RLS 当前 `USING(true) WITH CHECK(true)` 全开放为过渡口径，待身份映射后按 `advisor_id`/`family_id` 收紧。
3. P0-03 补 `ref` 幂等 + P1-02 派发产品码后，D-1 由「过渡期务实口径」切回严格口径。
4. 已知非阻塞观察：`_consVisitWriteChain[vid]` 驻留已兑现 Promise 不主动清理；`_consVisitSyncBusy` 由 `setTimeout(…,0)` 释放，早于串行链清空队列，boot 与 `online` 紧邻触发可能重复入链同一 id —— 仅产生同 payload 重复写，不改变最终态。

### 11.11 T93 #2 独立部署上线记录（2026-11-08，主理人当轮授权）

> 主理人于本轮明确选择「授权部署上线」，满足 Q4 / 部署铁律的「另轮、当轮显式授权」。

#### 11.11.1 发布前取证

- `.wbapp_lrDReXkYidh0zgWetbmYVG.genie`：`appId=wbapp_lrDReXkYidh0zgWetbmYVG`、`localDir=…\fhes-relay-svc`、`appType=web` ⇒ 部署源为 **`fhes-relay-svc/` 整目录**（含 `server.js`/`package.json`/`public/`），非 `publish-advisor/`。
- 入口副本 `fhes-relay-svc/public/index.html` = `c0a69699…`/945,694B。
- 回滚备：`_bak_t93_predeploy/rollback_advisor_927495d2.html`（`927495d2…`/939,443B）、`_bak_t93_predeploy/client_baseline_3bbd2563.html`。
- API 基线：`/api/health` 200 `fhes-sync-bridge ok (cloud=on)`；redeem 空体 400 `nouid`、仅 uid 400 `badreq`。门禁终检 24/24 ALL_PASS。

#### 11.11.2 发布动作

`workbuddy_sites_deploy`：`action=deploy`、`directory=fhes-relay-svc/`、`language=node`、`userAskedToPublish=true` ⇒ `deployedAs=http-service`、`sandboxId=<TOKEN_REDACTED>`（复用 T90 sandbox）、shareLink 不变 `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY`。工具 `verified:true` 按铁律不足信，另行穿透 CDN 逐字节取证。

#### 11.11.3 发布后穿透 CDN 逐字节取证

| 入口 | HTTP | 字节 | md5 |
|---|---|---|---|
| `/?sharecode=…&_t=…` × 3（no-cache） | 200 | 945,694 | `c0a69699…` |
| `/index.html?sharecode=…&_t=…` | 200 | 945,694 | `c0a69699…` |

线上文件 `CRLF=12271 / bareLF=0 / crOnly=0`、版本戳 `FHES 顾问工作台 V5.0.14`；关键符号命中 `_consVisitEnqueue`×2、`_consVisitWriteChain`×3、`consVisitSyncPending`×7、`fhes_visits_pending_sync`×1 ⇒ 新代码确已上线。
API 契约零回归：health 200；redeem 空体 `nouid` 400、仅 uid `badreq` 400。客户端 6QA9X `/` 与 `/family.html` 均 200/1,782,624B/`3bbd2563` 零回归。云 REST `fhes_visits?select=visit_id,status&limit=1` 200 `[]`（表仍在，线上探针零写库故为空）。

#### 11.11.4 线上真实 Chromium 点探微（`_work_t93/live_probe_t93.cjs`）

按 T91 纪律用 `page.route` 拦截全部 `fhes_visits` 写请求并本地 fulfill 200，**零真实写云库**（`forwardedVisitWrites=0`、`localFulfilled=posts.length=5`）。判据 **12/12 PASS**：

- 0 pageerror / 0 console.error / 0 个 HTTP≥400；
- 10 个符号全为 function/object，`fhesCloudCons()`=`bound`；状态机真值全对（`planned→doing` true、`planned→done` false、`doing→done` true、`done→doing` false）；`renderVisits()` 实渲染 `#page-visits` 1,291 字符；
- flow `visitCreate → doing → done`：3 笔 POST `planned>doing>done`、末笔 `done`、**in-flight 峰值=1**（人为让第 1 笔最晚返回仍不被覆盖）、终态回流被拒；
- `online` 事件自动消费预置 pending（`before=1` → `queue=[]`）。
- 探针自身勘误：初版把 `renderVisits()` 当成有返回值的函数（实测无返回值、直接写 DOM），判据改为读 `#page-visits.innerHTML.length` 后转绿；属探针缺陷，非产品故障。

#### 11.11.5 结论与回滚

T92/#2 完整上线，线上顾问端由 `927495d2`/939,443B → **`c0a69699`/945,694B**。部署后本地文件 md5 未变，门禁复跑 24/24 + 5/5 + 68/68 全绿。回滚件 `_bak_t93_predeploy/rollback_advisor_927495d2.html`。§11.10.4 的部署闸口已关闭；T94 已就「ref 幂等 + D-1 严格化 + 巡访 12 次码派发」进一步闭环（见 §11.12），剩余项仅 fid 回写 / RLS 收紧二项后续排期。

#### 11.12 T94 ref 幂等 + D-1 严格化 + 巡访 12 次码派发（2026-11-09 上线记录）

主理人 2026-11-09 当轮授权「#2 + #5 一并推进」（P0-03 补 `ref` 幂等后 D-1 切严格口径 + 提前于 P1-02 派发 `max_uses=12` 产品码，属 S4-2 口径变更已授权）。权威口径见 `docs/FHES_T94_ref幂等与巡访产品码_权威对账底稿_V1.0.md`。

##### 11.12.1 改动面（与底稿三处取证一致）
- **relay ref 幂等**（`server.js` `<TOKEN_REDACTED>`/26,799B，纯 CRLF）：去重状态挂产品码行内 `_m.refs[ref]`（因 relay `rebuildFrom` 仅加载 8 类 collection、`redeems` 重启不加载）；命中则直接返回首次成功结果，**优先级高于状态/有效期/次数检查**。日志字段用已校验 `_ref`，非原始 `b.ref`。`ref` 须可选（客户端三处 redeem 用 `apiPostRetry(...,3)` 且不传 ref）。
- **D-1 严格化**（`app.js` `<TOKEN_REDACTED>`/885,591B，纯 CRLF）：`consVisitRedeem(v)` 核销 payload 增 `ref:'visit:'+v.visit_id`、`kind` 固定 `'phone'`（动态 kind 会让 onsite 巡访永远 notfound）；`consVisitFinish(vid)` 仅当 `r.matched===true` 调 `done`，否则保持 `doing` + `redeem_note` 留痕 + `showToast` 提示重试；`reason==='used'` 提示「巡访额度已用尽（12 次/年），请发新码补购 ¥199/次」。
- **产品码常量绑定**：`CONS_VISIT_PRODUCT_CODE='VISIT12-20261109-001'`（`app.js:7481`）。

##### 11.12.2 三副本重建 + 4 处门禁刷新
- 三副本（顾问端 `publish-consultant/fhes-consultant-platform.html`、`publish-advisor/index.html`、`fhes-relay-svc/public/index.html`）逐字节全等 **`<TOKEN_REDACTED>`/946,495B，CRLF=12282 / bareLF=0**。
- 4 处门禁常量刷新：`contract_points.json:54` expectMd5 + 自身 `<TOKEN_REDACTED>`/9,834B 自指闭环、`_preflight_consultant_src.js:23` ONLINE_MD5、`_verify_advisor_slot.js:78-82` ZERO_REG 四行。
- 变异真红：移除 ref 去重→幂等断言真红；移除 D-1 严格分支→V5 真红；改槽位/真品→门禁真红。证明非改绿。

##### 11.12.3 云端真实派发产品码
`VISIT12-20261109-001`：`kind=phone`、`max_uses=12`、`used_count=0`、`status=active`、有效期 365 天（valid_from≈1794163757453 → valid_until≈1825699757453，差 31,536,000,000ms）。幂等派发（先 GET 检查、已存在且字段正确则 skip），`issue_code.out.json` verdict=PASS。

##### 11.12.4 独立发布 + 穿透 CDN + 线上 Chromium 取证
- 部署：`workbuddy_sites_deploy` 覆盖 lrDReX（`deployedAs=http-service`，`sandboxId=<TOKEN_REDACTED>`，shareLink 不变）；工具 `verified:true` 不足信，另行穿透 CDN。
- 穿透 CDN 3 入口（root/index/index_alt）均 **`d6847109`/946,495B/CRLF 纯**、`/api/health` 200（cloud=on）；产品码存在且字段正确；客户端 `3bbd2563` 零回归 ⇒ `verify_online.out.json` verdict=PASS。
- 线上真实 Chromium（`live_probe_t94.cjs`，按 T91 纪律 `page.route` 拦截 `fhes_visits` 与 `/api/productcode/redeem` 写请求本地 fulfill，**零真实写云库、零产品码消耗**）：**12/12 PASS** —— `productCode=VISIT12-20261109-001`、两次 redeem payload 均 `code=VISIT12-20261109-001/kind=phone/ref=visit:V1794163793288-340`；`failStep.status=doing`（note「核销：未联机核销（neterr），巡访保持执行中，请重试」）、`successStep.status=done`；`inflightPeak=1`、`localFulfilledVisits=4`、`localFulfilledRedeems=2`、0 pageerror / 0 console.error / 0 个 HTTP≥400。

##### 11.12.5 结论与回滚
T93 `c0a69699`/945,694B → **T94 `d6847109`/946,495B**。部署后本地 md5 未变；门禁复跑 24/24 + 5/5 + 68/68 全绿。回滚备 `_bak_t94_predeploy/`（app.js、server.js、三副本、contract_points.json、两门禁脚本、客户端基线，改前均 `c0a69699`/`927495d2` 等字节全等）。后续排期（非本轮）：`visitWriteBackToFamily` fid 回写、RLS 按 `advisor_id`/`family_id` 收紧、P0-02+订阅层就绪后热更 S2-3 折扣、P1-02 就绪后频段可调 UI + 礼盒购买自动派发（12 次码已派发，仅缺自动触发）。

