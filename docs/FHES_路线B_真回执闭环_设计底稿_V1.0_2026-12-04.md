# FHES 路线B 真回执闭环 设计底稿 V1.0（只读取证·未实施·待授权）

- 日期：2026-12-04
- 状态：**设计底稿；零代码改动；仅取证 + 方案；实施与部署均未授权**
- 取证方式：Grep/Read 逐段精读；中文 UTF-8 字节用 `md5sum` + `wc -c` + Node `Buffer.from(s,'utf8')` 核验，**未用** `string.length` / `len(str)`。示例实证：`客户履约回执` = 18 字节，`printf | md5sum` = `<TOKEN_REDACTED>` 与 Node Buffer 一致。
- 前置基线：`docs/FHES_D4aD4b_双向可见_权威对账底稿_V1.1_2026-12-04.md`（主理人已拍板路线A / 个人轨先行 / relay 零改；路线B 整体挂账）。
- 需求原话：路线B 要新建真正的"客户回执签署对象"，并把顾问端 `station.svc` 服务进程上云。

## 0. 结论摘要（先看这里）

1. **已知事实全部复核成立**：客户端无任何回执签署/上传入口（四关键词 0 命中）；顾问端 `receipt` 是顾问单方"已交付"；`gift` 礼盒回执声明但未解析；`station.svc` 纯 localStorage 不上云。详见 §1。
2. **"零新增采集"判断（核心）**：真回执签署**不必然违反**"零新增采集"——若严格限定签署对象为**业务确认动作**（签署人=平台签发 uid、服务端授时、签署对象复用既有键 ID、无健康/评分/症状字段），则属"既有数据的状态确认"而非"新增健康数据采集"；但若按"系统禁止任何新增写入字段"的最严口径解读，则路线B 属硬违反。**必须由主理人明确裁定口径**（§4.1 给出 A/B 两方案与规避清单）。
3. **与路线A 并存无冲突**：路线A 已落地（顾问端 `pickSelfJourney()` L1296 + 客户端 `fhes-journey.b57a69ce.js` L586-760），路线B 的新对象用**独立键族** `wb_fhes_u_<uid>_receipt_<mid>` / `svc_<svcId>`，与 `journey_` / `psvc_` 三族互不覆盖，可渐进并存。
4. **工作量与风险**：路线B 是真闭环，跨两端 + relay + 云端字段映射，工作量显著大于路线A；最大风险是"零新增采集"口径风险、`entNid()≠cloudUid()` 键族漂移风险（底稿 §10.2）、资产闸空间风险（主 HTML 仅余 604B，新 UI 必须走外置件）。
5. **当前权威源指纹（落盘时复核）**：

| 文件 | MD5 | 字节 | 说明 |
|---|---|---|---|
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` | 352,926 | relay 权威源 |
| `src/consultant/app.js` | `<TOKEN_REDACTED>` | 1,003,411 | 顾问端真源（路线A 后） |
| `publish-personal/fhes-workspace.html` | `<TOKEN_REDACTED>` | 1,849,396 | 客户端部署真源（路线A 后） |
| `publish-personal/fhes-journey.b57a69ce.js` | `<TOKEN_REDACTED>` | 37,979 | 路线A 外置件（现网引用） |

> ⚠️ 指纹订正：D4a/D4b 底稿 §0 记 HTML=`8284fce2…`、app.js=`eaaa908d…`，二者均为**路线A 实施前**基线（app.js 现命中 `_bak_d4b_routeA_20261204_010100/`）。本底稿以当前磁盘真源为准；HTML 字节数同为 1,849,396（路线A 在外置件 + 定点替换中做了等长置换）。

## 1. 现状证据表（源码逐条复核）

| # | 已知事实 | 源码位置（当前真源） | 复核结论 |
|---|---|---|---|
| A1 | 客户端无回执确认/上传入口 | `publish-personal/` 全目录（排除 `_bak`）检索「履约回执/服务回执/确认回执/上传回执」→ **0 files**；`rcpt` 全库无消费方 | ✅ 成立 |
| A2 | 客户端只有"顾问已交付"展示，无客户签署 | `fhes-workspace.html:19234` `renderDlvReceipt()` 读 `snap.deliverables`，渲染 `✓ …· 顾问已交付`；`:21879`「顾问已与客户确认」为只读展示串 | ✅ 成立（展示 ≠ 签署） |
| A3 | 顾问端 `receipt` = 顾问单方"已交付" | `src/consultant/app.js:4265-4282` `consDlvConfirm()`：`m.receipt[t]='已交付'` → `apiPost('/api/submit/dlv_'+cid, {kind:'delivery_receipt', ...})` | ✅ 成立 |
| A4 | `gift` 礼盒回执声明但不可见 | `app.js:4100` `DLV_SUBS` 含 `['gift','礼盒回执']`；`:1280` `SELF_DLV_RE=/^wb_fhes_u_.+?_(weekly\|brief\|meeting)_(.+)$/` 不含 gift → `pickSelfDeliverables()` 不解析 | ✅ 成立 |
| A5 | `station.svc` 纯本地不上云 | `app.js:3987` `stData()`、`:718` `saveState()`（localStorage）；`:4649-4666` `stSaveSvc()` 无 `apiPost`（4600-4700 段 apiPost 计数=0）；状态机 `:4669` `wait_pay→running→done` | ✅ 成立 |
| A6 | 路线A 已落地（个人轨） | `app.js:1295-1320` `SELF_JOURNEY_RE`/`pickSelfJourney()`；`:8386` `cloudJourney:pickSelfJourney(u.selfData)`；客户端 `fhes-journey.b57a69ce.js:586-760` D4a 服务内容展示 | ✅ 成立 |
| A7 | 旅程键族唯一合法写法 | `fhes-journey.b57a69ce.js:197-211`：个人 `wb_fhes_u_<uid>_journey_<mid>`、家庭 `wb_fhes_fid_<fid>_journey_f`；`_journey_p`/`journeyp` 0 命中 | ✅ 成立 |
| A8 | relay 无 journey/receipt 专用端点 | `_publish_relay_newcloud/server.js`：写 `POST /api/user/:id` L1719-1767（纯写入，返回体不含 selfData）；`mergeSelfData()` L378-396 逐键合并；读 `GET /api/users` L1267、`GET /api/all` L1228-1246 | ✅ 成立 |
| A9 | submit 读回通道可行 | `server.js:1228-1246` `/api/all` 对 submits 是整表对象原样赋值（开闸态仅按 `b3RowVisible` 做行级 key 过滤）；五字段投影只在 `:1343` `GET /api/submit/<id>` | ✅ 成立 |
| A10 | 归属内核可用 | `server.js:528-533` `b3CallerOwns()`（本人 OR `DB.advisor_of` 绑定顾问）；`:1036-1044` `fidAccessibleBy()`；`:574-612` `b3WritebackOwnerGuard()`（数字 uid 正则 `/^[1-9][0-9]*$/` + 归属校验） | ✅ 成立 |

## 2. 方案设计

### 2.1 真回执签署对象（数据契约）

**设计原则**：独立键族、最小字段、复用平台身份与授时、不采健康信息。

**键族**（第三族，与 `journey_` / `psvc_` 并列，互不覆盖）：
- 客户回执签署对象：`wb_fhes_u_<uid>_receipt_<mid>`（个人轨；家庭轨 `wb_fhes_fid_<fid>_receipt_f` 另轮）
- 服务进程流水对象：`svc_<svcId>`（作为 relay submit 记录，键前缀 `svc_` 与 `psvc_`/`dlv_` 区分）

**回执签署对象值结构**（字段逐项对应"零新增采集"论证，见 §4.1）：
```
{
  v: 1,                          // 结构版本
  kind: 'customer_receipt',      // 与 delivery_receipt（顾问单方）区分
  rid: '<receiptId>',            // 对象ID，复用既有 deliverable 键 ID，不新建客户录入项
  targetKey: 'wb_fhes_u_<uid>_journey_<mid> | dlv_<cid>', // 指向被签署的既有对象
  signerUid: '<平台签发数字uid>',  // 直接取 JWT sub（cloudUid()），不另采姓名/手机号
  signTs: <serverTs>,            // 服务端授时（复用 relay L1765/1766 的 serverTs 机制）
  consent: true,                 // 同意声明勾选（单布尔，非健康信息）
  status: 'signed' | 'pending',  // 签署状态
  ver: <signTs>                  // 乐观锁版本号
}
```
**明确不写入**：任何健康/症状/评分/分值/工具名/诊断词；任何客户输入的正文（签署 ≠ 评价/反馈）。

**写入端点**（relay 侧，复用现有哑 KV，不改 server.js 主体逻辑）：
- 主写：`POST /api/user/:uid`，body.selfData.data[receiptKey] = 上述对象（走 `mergeSelfData()` L378-396 逐键合并，不覆盖其他键）。
- 归属写：当顾问代客户签署（如面对面代签）时，走 `POST /api/submit/<receiptKey>` 并带 `owner_id=<数字uid>`，由 `b3WritebackOwnerGuard()` L574-612 校验本人 OR 绑定顾问。
- 读回：顾问端 `GET /api/all` → `u.selfData` → `pickSelfReceipt(sd)`；客户端 `GET /api/users` 或新增只读端点（见 relay 隐私底稿）。

### 2.2 客户签署入口位置（资产闸约束）

- **不新增页面**。挂载在**既有**交付回执展示卡 `renderDlvReceipt()`（`fhes-workspace.html:19234`）下方，增加「客户确认签署」按钮（仅当 `status:'pending'` 且登录态有效时显示）。
- 逻辑**必须走外置件**：主 HTML 仅余 604B（底稿 §6），新增 JS 放进 `fhes-journey` 外置件的新 hash 版本（如 `fhes-journey.<newhash>.js`），主 HTML 仅做 1 处等长/定点替换（先 dryrun 后 apply，Buffer 字节级，每 old 串命中恰好 1 次）。
- 签署动作：`apiPost('/api/user/'+cloudUid(), {selfData:{data:{[receiptKey]: obj}}})` → 成功后本地 `lsSet(receiptKey, obj)` 并 `renderDlvReceipt()` 刷新为「已签署 + 日期」。
- XSS 与铁律：所有展示串过 `escHtml`；按钮文案用人的语言（"确认收到并签署"），不出现工具名/raw/分值。

### 2.3 station.svc 上云字段映射

**现状字段**（`app.js:3987-3996` / `4649-4673`）：`{id, cid, pid, amount, paidDate, next, status(wait_pay|running|done), doneDate, prog[], logs[{ts,txt}]}`。

**映射目标**（relay submit 记录 `svc_<svcId>`）：
```
{
  id: 'svc_<svcId>',
  kind: 'svc_progress',
  svcId: <svcId>, cid: <cid>, owner_id: <客户数字uid>,  // 归属内核可判
  product: <pid>, amount: <amount>,
  status: 'wait_pay'|'running'|'done',
  paidDate, next, doneDate,
  prog: <prog>,                       // 复用，不新增采集
  logs: [{ts, txt, by}],              // by=顾问名，复用既有
  by: '<顾问>', at: <Date.now()>, ver: <at>
}
```
- **写入改造**：`stSaveSvc()` / `stSvcNext()`（L4649-4673）在 `saveState()` 后追加 `apiPost('/api/submit/svc_'+svc.id, rec)`；失败降级本地 + `cloudSynced:false`（同路线A 降级口径）。
- **读取展示**：客户端 `fhes-journey` 外置件 `renderShell()` L709+ 增"服务进程流水"区块，按 `svc_<svcId>` 的 `status` 映射三阶段（wait_pay→c1、running→c2、done→c3），复用 `advisorStageKinds()` 的现有阶段映射；只展示 `logs[].txt` 经 `clientSafeText()`（L596-606）过滤后的文本。
- **字段不新增采集**：`logs[].txt` 是顾问手录备注（现状已采），`amount/paidDate` 是既有付费服务字段（现状已采），上云只是改变存储位置，不改变采集内容。`by` 取 `currentUser.name`（现状已有）。

## 3. 与路线A 的兼容/并存关系

| 维度 | 路线A（已上线） | 路线B（本设计） | 并存裁决 |
|---|---|---|---|
| D4b 回执 | 客户旅程进度代回执（`journey_` 键族） | 真签署对象（`receipt_` 键族） | 两族独立；客户端展示区并列"进度"与"签署"，互不覆盖 |
| D4a 服务进程 | 服务内容代进程（`psvc_` submit） | 真进程流水（`svc_` submit） | `psvc_` 与 `svc_` 前缀不同；`b3ResolveOwner()` L493-507 的 `psvc_` 解析分支不影响 `svc_` |
| relay | 零改 | 复用 selfData / submit 通道（若走 §2.1 主写则 relay 亦零改） | 完全兼容 |
| 铁律 | 零新增采集 ✅ | 见 §4.1（有口径风险） | 需主理人裁定 |

**渐进策略**：路线A 的展示继续保留（快速可见）；路线B 真回执对象作为"增强层"叠加。若主理人裁定"零新增采集"口径禁止任何新写入，则路线B 整体不启动，维持路线A 现状。

## 4. 铁律合规论证（逐条）

### 4.1 「零新增采集」——核心判断与规避方案

**语义溯源**：九铁律原文（docs/FHES家庭端IA重构与干预旅程流程执行_定稿_V1.1:208-212）中"零新增采集"与"算法不改 / 不造第四类报告"并列，语境是**约束评估/健康数据采集**——"只读已有测评与打卡数据"。它禁止的是**从客户身上采新的健康信号**，不是禁止一切业务状态写入。

**明确判断（三档）**：
- ✅ **合规（推荐解读）**：回执签署 = 对既有交付物的**业务确认动作**。签署人身份直接取平台签发 uid（`cloudUid()`/JWT sub），时间取服务端授时，对象复用既有键 ID，不含任何健康/评分/症状字段 → 属"既有数据的状态确认"，**不构成新增健康数据采集**，符合"零新增采集"精神。
- ⚠️ **边界风险（需谨慎设计）**：若签署入口附带"评价/反馈正文/满意度打分"，则超出确认动作、接近新增采集 → **本设计明确禁止**此类字段（§2.1）。
- ⛔ **硬违反（最严口径）**：若主理人将"零新增采集"解读为"系统禁止任何新写入字段"，则路线B 任何新对象都属违反 → 路线B 不可实施，需显式豁免或放弃。

**规避清单（满足推荐解读的设计约束）**：
1. 签署对象不含健康/症状/评分/分值/工具名/诊断词；
2. 签署人 = 平台签发数字 uid（`cloudUid()`），不新采姓名/手机号/身份证；
3. 签署时间 = 服务端 `serverTs`，不依赖客户端时钟；
4. 签署对象 ID 复用既有 `journey_`/`dlv_` 键 ID，不新建客户录入表单；
5. `consent` 为单布尔（同意声明），非问卷；
6. `svc_progress` 上云字段全部来自 `station.svc` 既有字段，仅换存储位置；
7. 禁止在签署入口嵌入评价/反馈打分（防滑向新增采集）。

**结论**：在推荐解读下，路线B 可通过上述 7 条规避达成"零新增采集"合规；但必须由主理人在 §7 P0 明确裁定口径，否则不得启动。

### 4.2 其余八条铁律

- 无总分 / 无医疗诊断：签署对象与 `svc_progress` 均不生成新分值、不输出诊断词 ✅
- raw 不进客户视图 / 工具名不进客户视图：`clientSafeText()` L596-606 + `escHtml` 过滤 ✅
- 六链称谓：沿用既有阶段称谓，不造新称谓 ✅
- 算法不改：不触碰 `fhes-rs-framework` / 评分代码 ✅
- 不造第四类报告：`svc_progress` 是履约流水，不是报告；不进报告体系 ✅
- 归属隔离：个人 `receipt_` / 家庭 `receipt_f` 分键族；`svc_` 带 `owner_id` 走 `b3CallerOwns` ✅
- 数字 uid 平台签发验签：签署人取 `cloudUid()`（平台账户态）+ relay `verifyUserSession()` L858-874 验签 ✅

## 5. 风险清单

| # | 风险 | 等级 | 缓解 |
|---|---|---|---|
| R1 | "零新增采集"口径被判为硬违反 | **P0** | 主理人先裁定 §4.1；不确定则不启动 |
| R2 | `entNid() ≠ cloudUid()` 导致签署键族漂移（底稿 §10.2） | **P0** | 实施前实测两者恒等；个人轨统一用 `cloudUid()` 拼键 |
| R3 | 主 HTML 仅余 604B，新 UI 放不下 | P1 | 全部走外置件新 hash；主 HTML 只做定点等长替换 |
| R4 | 客户签署误触/无撤回 | P1 | 加二次确认 + `status` 可置 `pending` 撤回（需授权定义） |
| R5 | 顾问代签绕过本人意愿 | P1 | 代签必须走 `b3WritebackOwnerGuard` 且留 `advisor_write_audit` |
| R6 | `svc_` 新前缀未纳入 `B3_OWNER_EXEMPT_EXACT` 白名单 | P1 | 明确 `svc_` 走归属校验，不进配置豁免；读端 `/api/all` 开闸态会被 `b3RowVisible` 过滤，需验证可见性 |
| R7 | relay 部署漂移（权威源 vs 冻结源指纹不同） | P1 | 只改 `_publish_relay_newcloud/server.js`；`fhes-relay-svc/server.js` 是冻结源，禁改 |
| R8 | 路线A/B 展示区叠染导致 UI 拥挤 | P2 | 旅程页分 Tab 或折叠区，沿用现有卡片样式 |

## 6. 分阶段实施计划与工作量

| 阶段 | 内容 | 面 | 工作量（相对） |
|---|---|---|---|
| S0 前置 | 主理人裁定零新增采集口径；实测 `entNid==cloudUid`；备份三真源 + 外置件 | 文档/实测 | 小 |
| S1 契约 | 落盘 `receipt_` / `svc_` 键族与字段规格（本底稿升级为实施规格） | 文档 | 小 |
| S2 顾问端 | `stSaveSvc`/`stSvcNext` 加 `apiPost svc_`；新增 `pickSelfReceipt()`（仿 `pickSelfJourney`）挂 `syncAll` L8358/8386 | app.js 四副本 + 刷锁 | 中 |
| S3 客户端 | 新 hash 外置件增签署按钮 + 服务进程流水区块；主 HTML 定点替换；6 副本同步 + CRLF | 外置件 + HTML | 中 |
| S4 relay | 若走 §2.1 主写（selfData）则 relay 零改；若走代签则复用现有 `b3WritebackOwnerGuard`，无需新增端点 | server.js（可选） | 小~中 |
| S5 QA | 控制组全绿 + OLD 反向真红 + 变异 TRUE RED（FALSE_GREEN=0） | 隔离副本 | 中 |
| S6 授权部署 | 两端分别显式授权；线上逐字节取证 + 真浏览器验收 | 部署 | 中 |

- **总工作量判断**：约等于路线A 的 2~3 倍（跨两端 + 新契约 + 归属验证），属独立需求级别；建议在路线A 稳定后再排期。
- **前置硬约束**：不得在 S0 未裁定前进入 S2；不得绕开"备份→底稿→真源单改→QA 真红→授权部署→线上取证→刷双锁→真浏览器"流程。

## 7. 实施前置与授权请求

**必须主理人拍板**：
1. **P0-1（口径裁定）**：确认 §4.1 推荐解读（业务确认 = 零新增采集合规）是否成立？若要求最严口径，路线B 是否直接放弃？
2. **P0-2（签署范围）**：是否允许"客户本人签署"（推荐）？是否允许"顾问代签"（需归属内核 + 审计）？
3. **P0-3（撤回机制）**：签署后是否允许撤回/重签（涉及 `status` 状态机）？
4. **P0-4（家庭轨）**：本轮是否仅个人 uid 轨（与路线A 一致）？家庭 fid 轨另轮？
5. **P0-5（relay 边界）**：路线B 是否仍然坚持 relay 零改（走 selfData 主写）？若允许 relay 增端点，与 privacy 底稿的 `GET /api/records/journey` 是否合并实施？

**授权请求**：本底稿仅为设计取证，**未改任何代码、未部署**。待 P0-1~P0-5 拍板后，先升级为实施规格，再逐阶段申请实施与双端部署授权。
