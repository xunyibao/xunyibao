# FHES 路线B 真回执闭环 实施规格 V1.1（主理人已拍板·取证订正·待动码授权）

- 日期：2026-12-04
- 状态：**主理人已拍板 P0-1~P0-5；三份只读取证已完成并订正底稿漂移；本稿为实施规格；仍未改任何码、未部署**
- 前置：`docs/FHES_路线B_真回执闭环_设计底稿_V1.0_2026-12-04.md`（设计取证）
- 取证方式：只读取证；中文 UTF-8 字节用 `md5sum` + `wc -c` + Node Buffer 核验，未用 `string.length`/`len(str)`。
- 动码铁律：**备份 → 底稿（本稿）→ 真源单改 → QA 真红（FALSE_GREEN=0）→ 逐端显式授权部署 → 线上逐字节取证 → 刷双锁 → 真浏览器**。未授权不得动码、不得部署、不得线上写。

## 0. 主理人拍板结果（P0-1~P0-5，2026-12-04）

| 项 | 拍板结论 | 实施含义 |
|---|---|---|
| P0-1 零新增采集口径 | **推荐解读：合规** | 签署=业务确认动作，采纳 7 条规避清单（§4），不构成新增健康采集，路线B 可实施 |
| P0-2 签署范围 | **仅客户本人签署** | 砍掉顾问代签分支；不实现 `b3WritebackOwnerGuard` 代签写；relay 零改更彻底 |
| P0-3 撤回机制 | **允许撤回/重签** | `status` 状态机 `signed ↔ revoked`（无记录=pending）；二次确认防误触 |
| P0-4 家庭轨 | **个人轨先行** | 仅 `wb_fhes_u_<uid>_receipt_<mid>`；家庭 `wb_fhes_fid_<fid>_receipt_f` 另轮 |
| P0-5 relay 边界 | **relay 零改** | 走 selfData 主写 + submit `svc_` 通道；relay `server.js` 不改、不新增端点 |

**相对 V1.0 设计底稿的收窄**：砍掉顾问代签、家庭 fid 轨、relay 新增端点；新增撤回/重签状态机；键族 `<uid>` 由"entNid 或 cloudUid 二选一"**锁定为 `cloudUid()` + 数字守卫**。

## 1. 当前真源指纹（2026-12-04 实测，V1.0 §0 已过期）

| 文件 | MD5 | 字节 | 说明 |
|---|---|---|---|
| `publish-personal/fhes-workspace.html` | `<TOKEN_REDACTED>` | 1,849,724 | 客户端权威源；三副本（含 index/family）全等；预算上限 1,850,000，**余 276 B** |
| `src/consultant/app.js` | `<TOKEN_REDACTED>` | 1,003,411 | 顾问端真源（路线A 后）；全库仅 3 份命中（真源+2 QA影子） |
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` | 352,926 | relay 权威源；本轮零改 |
| `publish-personal/fhes-journey.b57a69ce.js` | `<TOKEN_REDACTED>` | 37,979 | 路线A D4a 外置件（现网引用） |
| `publish-personal/fhes-homeia.1091cfb1.js` | `<TOKEN_REDACTED>` | 7,514 | 家主页 IA 外置件（现网引用） |
| `publish-consultant/fhes-consultant-platform.html` | `<TOKEN_REDACTED>` | 1,065,304 | 顾问端交付 HTML，改 app.js 后须 `_rebuild_cons_p202.js` 重建 |

> V1.0 §0 记 HTML=`8303f0df`、app.js=`b905b296`（HTML 为 OTP 修复前旧值）。本稿以磁盘实测为准。

## 2. 三份只读取证的订正清单（★动码必须以本稿为准，不得照抄 V1.0 行号）

### 2.1 S0 前置：entNid ≠ cloudUid（底稿 R2 已闭合）
- `entNid()` L10874：`return (typeof cloudUid==='function'&&cloudUid())||(curUser()||{}).id||'';` —— cloudUid 为空时回退**本地 U 串**（如 `<EXAMPLE_UID>`）。
- `cloudUid()` L1026：先取 `window.FHES_ACCT.uid`（由 `qtAcctBoot()` 的 `getSession().user.id` 写入，L16469-16471），兜底 `curUser().uid`，无值返回 null。
- L10978-10980 明示：SMS 登录后未触发 `qtAcctBoot` 的窗口内仍可能是本地 U 串。
- **裁决**：回执键 `<uid>` 锁定 `cloudUid()`，且必须加 `/^\d+$/` 数字守卫，否则 fail-closed（不写、不展示假成功）。用户未登录时签署按钮不显示。

### 2.2 客户端锚点（底稿 V1.0 行号均漂移）
| 项 | V1.0 记 | **实测当前真源** |
|---|---|---|
| `renderDlvReceipt()` | L19234 | **L19240**（单行函数）；容器 `#fhesDlvRcpt` 在 **L462**（`<div class="card" id="fhesServiceHub">` 底部） |
| 回执数据源 | `snap.deliverables` | `load(KEYS.syncReport)`，`KEYS.syncReport=PREFIX+'sync_report'`（L1005）；上游 `globalSync` L19257 |
| 顾问端写入值 | `已交付` | `m.receipt[t]='已交付'` 是**中文字符串，无 pending 枚举** → **"待签署"必须定义为"无签署记录"，不能依赖字符串枚举** |
| 外置件加载位置 | — | head **L560** homeia / **L561** journey；早于 L19240 函数声明 → **不能顶层包装 `window.renderDlvReceipt`** |
| `pushSelfCloud` | — | 不在主 HTML，实为 `fhes-rx-shelf.7c4e1a9b3f2d.js:1022`；按 `isSyncKey` 前缀 `wb_fhes_u_<nid>_` 自动收录（L1027） |
| `serverTs` 授时链 | relay L1765/1766 | 现行 relay `server.js` **L1300/L1316**（V1.0 引的是旧备份 `_bak_a4_promote_predeploy_20261201_205551`） |
| 本地存储 | — | 主 HTML `save` L1040 / `load` L1041（JSON 序列化）；外置件 `lsGet` L57 / `lsSet` L58（原始字符串） |

### 2.3 顾问端锚点（底稿 V1.0 行号均漂移）
| 项 | V1.0 记 | **实测当前真源** |
|---|---|---|
| `stSaveSvc` / `stSvcNext` | L4649-4666 / 4673 | L4649-4666 / L4667-4674，**均无 apiPost**；结尾分别 L4665 / L4673 |
| svc 对象字段 | 含 doneDate | 创建于 L4662-4663 `{id,cid,pid,amount,paidDate,next,status,prog:[],logs:[]}`；`doneDate` 仅 L4671 写；logs 项 `{ts,txt}` |
| 状态机 | wait_pay/running/done | 枚举 L3959（含 cancel）；默认 L4654；赋值 L4658；推进 L4669-4670；完成 L4671 |
| `syncAll` | L8358/8386 | 定义 L8290；已存在客户分支 D4b 挂载 **L8357-8360**（`up.cloudJourney=_cJny`）；新建客户分支 D4b 挂载 **L8386**（`cloudJourney:pickSelfJourney(u.selfData)`） |
| `pickSelfJourney` | L1295-1320 | L1295 正则 `/^wb_fhes_u_.+?_journey_(.+)$/`；L1296-1320 解析；**专用 receipt 正则未命中，需新定义** |
| `consDlvConfirm` | L4265-4282 | L4265-4282；`m.receipt[t]='已交付'` 在 **L4269**；D4b 只读块 L4283-4334（L4306 读 `c.cloudJourney`，L4307 标题「客户旅程进度（履约回执 · 只读）」） |
| `renderDeliverables` | — | L4335-4374；L4369 `try{h+=consJourneyProgressHtml(cid)}catch(e){}` 为签署状态展示锚点 |
| `apiPost` | — | L7689，带 `x-fhes-user-token`（顾问端 JWT）；**owner_id 不自动注入，由调用方传** |

## 3. 数据契约（实施锁定）

### 3.1 客户回执签署对象（个人轨）
- 键：`wb_fhes_u_<cloudUid()>_receipt_<mid>`（`<mid>` = 被签署对象 id，复用既有 deliverable/journey 键 ID，不新建客户录入项）
- 写入通道：客户端 `apiPost('/api/user/'+cloudUid(), {id:cloudUid(), selfData:{data:{[receiptKey]:obj}}})`，经 relay `mergeSelfData()` 逐键合并（relay 零改）；或写本地后由 `pushSelfCloud()` 自动收录（推荐，复用 isSyncKey 前缀）
- 值结构：
```
{
  v: 1,
  kind: 'customer_receipt',
  rid: '<既有 deliverable/journey 键 ID>',
  targetKey: 'wb_fhes_u_<uid>_journey_<mid> | dlv_<cid>',
  signerUid: '<cloudUid()，平台签发数字 uid，/^\\d+$/ 守卫>',
  signTs: <serverTs>,          // 服务端授时，不依赖客户端时钟
  consent: true,               // 单布尔同意声明，非问卷
  status: 'signed' | 'revoked',
  ver: <signTs>                // 乐观锁版本号
}
```
- **状态机（P0-3）**：无签署记录 = `pending`；首次签 = `signed`（写键）；撤回 = `revoked`（改同一键 status，不删键，留痕）；重签 = `signed`（再改 status + 更新 signTs/ver）。二次确认弹窗防误触。
- **明确不写入**：健康/症状/评分/分值/工具名/诊断词/客户输入正文（签署≠评价反馈）。

### 3.2 服务进程流水 `svc_`（P0-1 合规，仅换存储位置）
- 写入：顾问端 `stSaveSvc`/`stSvcNext` 在 `saveState()` 后追加 `apiPost('/api/submit/svc_'+svc.id, rec)`
- 值结构：`{id:'svc_<svcId>', kind:'svc_progress', svcId, cid, owner_id:consOwnerIdOf(consClientByKey(cid)), product:pid, amount, status, paidDate, next, doneDate, prog, logs:[{ts,txt,by}], by:(currentUser&&currentUser.name)||'顾问', at:Date.now(), ver:at}`
- 失败降级：本地照存 + `cloudSynced:false`（同路线A 降级口径）
- 读取展示：客户端外置件增「服务进程流水」区块，按 `status` 映射三阶段（wait_pay→c1、running→c2、done→c3），`logs[].txt` 经 `clientSafeText()` 过滤
- **归属**：`svc_` 带 `owner_id` 走 `b3CallerOwns`（本人 OR 绑定顾问）；不进 `B3_OWNER_EXEMPT_EXACT` 白名单（R6）

## 4. 「零新增采集」7 条规避清单（P0-1 合规依据，逐条强制）
1. 签署对象不含健康/症状/评分/分值/工具名/诊断词
2. 签署人 = `cloudUid()`（平台签发数字 uid），不新采姓名/手机号/身份证
3. 签署时间 = 服务端 `serverTs`，不依赖客户端时钟
4. 签署对象 rid 复用既有键 ID，不新建客户录入表单
5. `consent` 为单布尔，非问卷
6. `svc_progress` 字段全部来自 `station.svc` 既有字段，仅换存储位置
7. 禁止在签署入口嵌入评价/反馈打分

## 5. 实施规格（逐端，精确挂载点）

### 5.1 客户端（主 HTML 零增字节，逻辑走新 hash 外置件）
1. **新建外置件** `fhes-journey.<newhash>.js`（基于 `b57a69ce` 版 37,979B 扩展，新 hash = 新文件 md5 前 8 位），承载：
   - `MutationObserver` 监听 `#fhesDlvRcpt`，每次 `innerHTML` 重绘后检查签署状态键并追加「确认收到并签署」按钮（仅 `status!=='signed'` 且 `cloudUid()` 为数字时显示）
   - `clientSafeText()` 过滤（复用 L596-606）
   - `renderSvcProgress()` 服务进程流水区块（挂旅程页 `renderShell()` L709+，阶段映射复用 `advisorStageKinds()`）
   - 签署/撤回/重签动作：写 `wb_fhes_u_<cloudUid()>_receipt_<mid>` 本地键 → 调 `pushSelfCloud()` 推云 → 二次确认 → 刷新展示
2. **主 HTML 定点等长替换**：L561 `<script src="fhes-journey.b57a69ce.js?v=b57a69ce">` → 新 hash 版（8 位 hash 等长，主 HTML 字节数不变）；每 old 串命中恰好 1 次，Buffer 字节级。
3. **六副本同步**：`fhes-workspace.html` / `index.html` / `family.html`（`publish-personal/`）+ 根 / `publish-client/` / `publish-client-v412/`，CRLF 判据 `cr=lf+1, loneLf=0, loneCr=1, 末字节0x0D`。新外置件同步到各发布目录（asset_query_version_match 门禁）。
4. 预算约束：主 HTML 余 276B，任何主 HTML 增字都必须外置；总量不得超 1,850,000B。

### 5.2 顾问端（改 app.js 真源 → 重建交付 HTML）
1. `stSaveSvc()` L4665 后、`stSvcNext()` L4673 后追加 `apiPost('/api/submit/svc_'+svc.id, rec)`（rec 含 owner_id，失败降级 `cloudSynced:false`）
2. 新增 `pickSelfReceipt(sd)`，仿 L1295-1320 `pickSelfJourney`，新正则 `/^wb_fhes_u_.+?_receipt_(.+)$/`，解析 signed/revoked 状态
3. `syncAll()` 两处挂载：L8358-8360（已存在客户分支 `up.cloudReceipt=_cRcp`）、L8386（新建客户分支 `cloudReceipt:pickSelfReceipt(u.selfData)`）
4. 交付卡签署状态只读展示：`renderDeliverables()` L4369 旁追加，读 `c.cloudReceipt`，展示「客户已签署 / 待客户签署 / 客户已撤回」，走 `clientSafeText` 等价过滤
5. 改后 `_rebuild_cons_p202.js` 重建 `publish-consultant/fhes-consultant-platform.html`，刷四副本锁；`fhes-relay-svc/server.js` 冻结源禁改

### 5.3 relay
- **零改**。复用 `mergeSelfData()`（L378-396）、`POST /api/user/:id`（L1719-1767）、`GET /api/all`（L1228-1246）、`GET /api/submit/<id>`（L1343 五字段投影）、`b3CallerOwns()`（L528-533）。不新增端点、不改 schema、不写线上。

## 6. QA 判据（动码后、部署前，隔离副本）
- 控制组：路线A 既有能力全绿（D4a/D4b、journey_/psvc_ 读回不受影响）
- OLD 反向真红：移除新逻辑锚点后新断言必须 FAIL
- 变异 TRUE RED（FALSE_GREEN=0）：篡改 cloudUid 数字守卫 / 状态机 / owner_id / XSS 过滤，断言必须命中真红
- 字节门禁：主 HTML 三副本 md5 全等、CRLF 判据、总量 ≤1,850,000B、asset_query_version_match 全绿
- fhes_release_gate 全绿（当前基线 PASS=23 FAIL=0，路线B 改动后须重新全绿）

## 7. 逐阶段授权请求（本稿不自动获得）
| 阶段 | 内容 | 授权状态 |
|---|---|---|
| S1 客户端 | 新 hash 外置件 + 主 HTML 等长替换 + 六副本同步 | **待授权** |
| S2 顾问端 | app.js 单改 + 重建交付 HTML + 刷四副本锁 | **待授权** |
| S3 QA | 隔离副本控制/反向/变异 + 字节门禁 + gate | 随 S1/S2 授权执行 |
| S4 部署 | 客户端 6QA9X + 顾问端新云 7JURFAAY5E 逐端授权 | **逐端单独授权** |
| S5 线上取证 | Node https 逐字节 md5 + 三锁复核 | 随 S4 |
| S6 真浏览器 | 签署→撤回→重签→双端可见端到端 | 部署后 |

> 本稿完成 = 文档先行闭环。动码前须主理人明确授权 S1/S2；部署前须逐端单独授权 S4。历史授权不跨轮。
