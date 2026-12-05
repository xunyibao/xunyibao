# FHES 阶段二 · 方案 B 薄切片 — 实施权威对账底稿 V1.0

> 日期：2026-11-10　|　角色：架构师　|　状态：**规格（待实现）**
> 真源根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（Git Bash 下 `/e/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/` 同义，已确认可达）
> 写入边界：本稿为**唯一新建文件**；未修改任何现有文件，未运行任何构建/同步/门禁/部署脚本，未写云库、未发任何真实写请求、真实短信或产品码核销，未触碰 `_bak_swap_p202/` 游离副本。

## 前置说明：文档性质、标注图例与坐标简写

- 本稿是**规格**，不是实施报告：凡本轮方案 B 的实施项，一律用「待实现 / 规格」表述；**禁止写「已完成」**。§1 基线、§2 裁定表所述为线上既有事实 / 主理人裁定结论，非本轮完成项，按要求逐字保留。
- 标注图例：【代码实证】= 已对真源代码坐标逐条复核；【文档原文】= 逐字引自文档或主理人给定结论；【推断】= 由代码事实推演、尚待实证；「未取证」= 本地目录无对应产物或无法逐字核对，按主理人给定原文录入、不臆造。
- 坐标简写对应关系（精确到 `文件:行号`）：
  - `server.js` = `fhes-relay-svc/server.js`（本地复核 26,799B / `<TOKEN_REDACTED>`）
  - `app.js` = `src/consultant/app.js`（顾问端，886,590B / `<TOKEN_REDACTED>`）
  - `fhes-workspace.html` = `publish-client-v412/fhes-workspace.html`（客户端，1,784,069B / `<TOKEN_REDACTED>`）
  - `contract_points.json` = 根目录 `contract_points.json`
  - `fhes-data.*.js` = `publish-client-v412/fhes-data.28a5157fbb2c.js`（冻结 md5 `<TOKEN_REDACTED>`，本地复核一致）
- 本稿 §7 / §8 为**占位**，待两路补充并入并升 **V1.1** 前，**不构成工程师实现的授权依据**（见 §10）。

---

## §1 基线（逐字写入）

- 客户端 6QA9X 线上：`<TOKEN_REDACTED>` / 1,784,069B / V5.0.27（B1 fid + B3 云端核销），CDN MATCH=YES，发布闸 18/18 GREEN。【文档原文：主理人给定基线；本地源码侧 1,784,069B / `a29a3333…` 已复核一致【代码实证：`publish-client-v412/fhes-workspace.html` 字节+md5】；线上部署件 md5、CDN MATCH、发布闸 18/18 GREEN 为线上产物，本地目录无该产物，**未取证**】
- 顾问端 lrDReX 线上：`<TOKEN_REDACTED>` / 947,494B（T94 + B2 `ruleCfgSummary`），CDN 三入口 MATCH=YES；`consultant_md5_lock`=`7bf80f03…`；`src/consultant/app.js` 886,590B / `<TOKEN_REDACTED>`。【文档原文：主理人给定基线；本地 `src/consultant/app.js` 886,590B / `cb667b12…` 已复核一致【代码实证】；线上 947,494B / `7bf80f03…` / CDN 三入口 MATCH / `consultant_md5_lock` 为线上产物，**未取证**】
- `docs/FHES_遗留问题与待处理清单_V1.0_2026-11-10.md` 与《FHES_改善升级计划_V1.0.docx》均为 11-09/11-10 快照：客户端/顾问端指纹、B1/B2/B3 状态、Q-01/Q-02 全部 stale；底稿须列 stale 对照表（原文 vs 当前事实）。【文档原文；stale 对照表见下】
- 两套「阶段二」编号并存：改善升级计划 §3.2「业务闭环 5 项」vs `增量PRD索引` §一「家庭月度简报」。本方案采用**前者**，但须注明最终采用哪套仍待主理人裁决。【文档原文：`FHES_改善升级计划_V1.0.docx` §3.2 标题「阶段二 · 业务闭环（运营后台 + 触达 + 归因 + 商业化热更）」，docx 提取段 :220；`FHES_PRD阶段二至五_增量PRD索引_V1.0.md:15`「阶段二 | 家庭月度简报」】
- stale 补充：`docs/FHES_PRD阶段二至五_增量PRD索引_V1.0.md` L38「客户端收件箱未建」不成立（真源已建，见 §4 C2）；该文档 L42 自带「以代码为准」裁决规则。【文档原文：`FHES_PRD阶段二至五_增量PRD索引_V1.0.md:38`「P1-04 通知模块 | 🔶 分层：服务端已通 / 客户端未建 … 客户端收件箱与双端推送链路未建」；`:42`「凡 PRD / 设计表述与本表或代码现实不一致，一律以本表裁定口径为准，并以代码为准（见 §四附）」；真源收件箱已建见 `fhes-workspace.html:17130-17189`【代码实证】】

### §1.1 stale 对照表（原文 vs 当前事实）

| 维度 | 计划/清单 11-09/11-10 快照「原文」 | 当前事实 | 标注 |
|---|---|---|---|
| 客户端指纹 | 快照旧值（旧版本/旧 md5），本稿未逐字取证（**未取证**） | `<TOKEN_REDACTED>` / 1,784,069B / V5.0.27（B1 fid + B3 云端核销） | 【文档原文】vs【代码实证：本地字节+md5 复核一致】 |
| 顾问端指纹 | 快照旧值（旧版本/旧 md5），本稿未逐字取证（**未取证**） | `<TOKEN_REDACTED>` / 947,494B（T94 + B2 `ruleCfgSummary`）；`src/consultant/app.js` `cb667b12…`/886,590B | 【文档原文】vs【代码实证：app.js 复核一致；线上产物未取证】 |
| B1 状态 | 未归户 / 未闭环（快照） | 已闭环：V5.0.27（B1 fid） | 【文档原文】vs【文档原文：基线声明】 |
| B2 状态 | 未落地 / 未闭环（快照） | 已闭环：B2 `ruleCfgSummary` 随 lrDReX 上线（`app.js:9665` `ruleCfgSummary` / `:9573` `ALGO_DEF` / `:10010` `RULE_LOG`） | 【文档原文】vs【代码实证】 |
| B3 状态 | 「V2.0「只记账不实装」已闭环文档；Q-01/Q-02 增量设计已定稿，实现轮未授权完成」（`FHES_改善升级计划_V1.0.docx` B3 行，docx 提取段 :172） | 已闭环：B3 云端核销随 V5.0.27 上线；`POST /api/productcode/redeem` 已在 `server.js:312-350` | 【文档原文】vs【代码实证】 |
| Q-01 | 「P0-01 实现轮是否启动？」（`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:102`） | 已失效（B1 闭环） | 【文档原文】vs【文档原文：基线声明】 |
| Q-02 | 「P0-02 / P0-03(Q-01/Q-02) 实现轮授权？」（`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:103`） | 已失效（B2/B3 闭环） | 【文档原文】vs【文档原文：基线声明】 |

---

## §2 五项裁定表（逐字保留结论，不得改写）

> 本表结论逐字引用自主理人对账裁定【文档原文】；其代码依据见 §4 各节【代码实证】。

| 项 | 真源实际 | 硬前置（重裁） | 本轮用/不用 |
| C1 | 独立运营后台完全不存在（无 admin 产物）；仅顾问端内嵌「运营与交付」10 面板（app.js:612）；relay `freshDB()` server.js:22 集合无 orders/packages/config/pricing；page-orders(app.js:1671) 是本地工单、PAY:16 订单是内存 Map | 文档写 B2+B3，已闭环→前置解除；真前置是服务端数据面 + admin 鉴权 | 不用独立后台（订单/套餐/配置台 UI 必成空壳）；可用只读聚合视图 |
| C2 | 三缺：无通道/无触发层/无状态机；`notify()` 悬空零触达、/api/sms 404、pending_sms 死状态；零凭证、零频控、端点无鉴权 | 外部短信通道 D3，非代码基座 | 不用真实短信；可用 dry-run 抽象骨架 |
| C5 | P2-02 MVP 已全链路落地；缺的是设计文档写明「本期不含」的 UTM 多维 | 无硬前置（P1-03 已上线） | 用档 A（服务端 byChannel）；不用档 B（动 6 副本、历史数据无渠道可回填） |
| D1 | 折扣/券/时效计算 0 命中；PRD-002 裁定「本轮不设折扣、不设时效」有效；订阅层是本地 fm.group.expires；server.js:333-336 不校验价格 → 前端算折扣有资损风险 | 需解封 PRD-002 + FHES_PRICE_CFG 键族 + 订阅层云端化 + 服务端定价复核 | 不用（口径变更，非功能缺失） |
| D2 | 断点属实；但固定全局码 used_count 全局共享、uid 不参与匹配 → 串户 + 越权核销；relay 单点可接线 | 代码层面零前置；规划依赖 C1，最新底稿列「长期挂起/非本轮范围」 | 可用且方案 B 已批准落地（须记录口径偏离）；额度串户是否单列 hotfix 待裁决 |

---

## §3 架构决策

共享服务端事件触发基座 = relay `fhes-relay-svc/server.js` 的 `POST /api/productcode/redeem` 成功分支（`:337` `_m.used_count=_used+1` 之后、`:346` `send` 之前，`matched===true`）。D2 自动派发、C2 业务通知、C5 购买事件共用此唯一可信信号。【代码实证：`server.js:312-350`；`:337` `_m.used_count = _used + 1`；`:346` `send(res, 200, { ok:1, matched:true, reason:'ok', … })`；`:338-345` 为其后、`send` 之前的日志/`pUpsert` 区】

禁止把触发放客户端：4 个购买入口 `fhes-workspace.html:10618 / 22644 / 22948 / 23023` 成功分支只写 `localStorage['fhes_act_'+_pk]` + UI「购买完成」，可篡改、无回执、无 notify/无 /api/notification/无 ev。【代码实证：`:10618` `function activateVerify(){`、`:22644` `function fhesFilialGiftBuy(){`、`:22948` `function fhesBriefConvertBuy(){`、`:23023` `function fhesMeetingConsumeQuota(code, uid){`；成功分支写 `:10658`/`:22673`/`:22968` `localStorage.setItem('fhes_act_'+…)`，UI「购买完成」见 `:10660`/`:22675`；四入口分别调 `apiPostRetry('/api/productcode/redeem', …)` 见 `:10645`/`:22614`/`:23033`】`ev()`（`:22331`）仅本地缓冲 `u_<uid>_ev_buf` 上限 200（`if(buf.length>200)buf=buf.slice(buf.length-200)`）；`_trackFlush`（`:22332-22333`）fire-and-forget、失败重放可能重复、无回执；`FHES_EVENT_CODES`（`:22324-22330`，16 码）无购买/核销/通知类事件码。【代码实证】
- 附注【代码实证】：`ev()` 在 `:22331` 行末调用 `_trackFlush(uid)`，`:22332-22333` 内直写云端 `quick_life_results` / `fhes_events` 并 `apiPost('/api/events',{events:_attr})`；二者为同一调用链，均无回执处理。此为主理人分述之补充，不改变结论。

落在 relay 单点的收益：客户端 6 副本与顾问端 `app.js` 零改动 → `consultant_md5_lock`、sku 指纹、V5.0.27 四戳、资产闸 ≤1,850,000B、CRLF 纯（bareLF=0）、6/4 副本字节等价、`sep01_live_proof` 均无需刷新。【推断／规格：基于「零改动」前提的推演，待 §7 门禁盘点并入后确认】

---

## §4 逐项实施规格（改码点坐标 / 精确行为 / 幂等键 / 明确不做什么）

> 本节全部为**待实现 / 规格**。

### D2（按订单独立 12 次码自动派发）

**现缺陷【代码实证】**：`src/consultant/app.js:7719-7722` `consVisitRedeem` 载荷 `{uid, code:CONS_VISIT_PRODUCT_CODE, kind:'phone', ref:'visit:'+v.visit_id}`，无 order/phone；`server.js:317-320` `_prov=['order','phone','code','kind'].filter(提供)` 实际仅 `['code','kind']`，`_rows.find` 命中固定全局码；`uid`（`:315`）只用于 nouid 与 `:341-343` 日志 key/uid_hash，不参与匹配、无 `bound_uid` 归属校验；`:337` `used_count++` 全局累加 → 额度串户 + 越权核销。【复核：`app.js:7718` `function consVisitRedeem(v){`、`:7722` `var payload={uid:consOwnerIdOf(c), code:code, kind:'phone', ref:'visit:'+v.visit_id};`（无 order/phone）；`server.js:317` `_prov`、`:320` `_rows.find`、`:315` `var uid = b.uid || ''`、`:316` nouid、`:341-343` `_rk`/`_uh`/`_log`、`:337` `_m.used_count = _used + 1`；全篇 redeem 无 `bound_uid` 引用】

**改码点坐标（待实现）**：
- `server.js:292-310` —— 把现有 `POST /api/productcode` 内联发码逻辑抽成 `issueCode(row)` 内部函数（不改既有语义）。【代码实证：现为 `:292 if (url === '/api/productcode')` 至 `:310 send(...)`，`:295-309` 为 `prow` 构造】
- `server.js:337-346` —— redeem 成功分支（`matched===true`，`:337` 之后、`:346` `send` 之前）插入派发调用。

**精确行为（待实现）**：redeem 成功分支按购买判据触发（判据待裁决：`product_id==='P7'` 或发码时写 `dispatch_visit12:true`；**不得对全部 redeem 一刀切**，4 个客户端入口语义不同：通用激活 / P7 长辈安康 / 月度简报 / consult 额度码）。生成按订单独立码：`code`=16 位无歧义随机、`order=b.order`、`phone=b.phone`、`kind='phone'`、`max_uses=12`、`used_count=0`、`status='active'`、`valid_from=Date.now()`、`valid_until=+365*86400000`、`bound_uid=uid`、`product_name='12次巡访'`、`advisor=_m.advisor||''`。【规格；购买判据见 §9 待裁决】

**幂等键（待实现，三保险）**：
1. `refs['dispatch:visit12:'+order+':'+phone]`（长度 <128，符合 `server.js:314` 的 `b.ref.length <= 128` 约束）；【代码实证：`server.js:314`】
2. 派发前复用 `server.js:228-229` 过滤查 `DB.productcodes` 是否已有同 `order+kind='phone'` 行，有则跳过并回 `dispatched:false, idempotent:true`；【代码实证：`server.js:228` 按 `order/phone/code/advisor` 过滤、`:229` 按 `kind` 过滤】
3. 客户端 `apiPostRetry(...,3)`（`fhes-workspace.html:10259-10265`）重试不重复发码。【代码实证：`:10259` `function apiPostRetry(path,obj,times){`、`:10263`/`:10265` 重试分支】

**触发点约束（规格）**：必须判 `matched===true` 之后；`used`/`expired`/`revoked`/`notyet` 分支零派发。【代码实证：对应 `server.js:333-336` 四个拒绝分支】

**文档口径收口（待实现）**：`FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` L312/L324 Q3「阶段四『12次巡访』即 max_uses=12 产品码」→ **派发标的是独立 12 次码/额度，不是自动建 12 条 visit**；L322 Q1 频段 = 每月 1 次（12 次/年），可调 UI 待 P1-02/P0-02。表述用「额度是码、排期才是 visit」。【文档原文：`FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md:312`「阶段四「12 次巡访」即 `max_uses=12` 产品码，核销即记录、防复用」、`:324` 同义、`:322`「巡访频次 12 次/年（每月 1 次）… 频段可调 UI 与自动派发待 P1-02」】`fhes_visits` 是「一条=一次」平铺模型（`app.js:7662-7682` visitCreate，无父计划表/次数字段），自动建 12 条降为**可选项**，若做须 plan_at 每月 1 条、visit_id 保唯一、先只读核验 RLS。【代码实证：`app.js:7662` `function visitCreate(opt){`】

**明确不做什么（规格）**：不改 `CONS_VISIT_PRODUCT_CODE` 常量以外的顾问端逻辑、不动客户端 6 副本、不新增 `cons_visit_create` 事件码（PRD L282 规划但代码无此码，新增会触碰 `p1_03_mutation_guard` / `p2_02_attr_inject`）、不写 `fhes_visits`（除非裁决）。【文档原文：`FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md:282`「巡访创建 | `cons_visit_create` | 新建巡访计划」；`contract_points.json:123` `p2_02_attr_inject`】

**风险标注**：relay 与 `fhes_visits` 同云同 key（`server.js:15-16` vs `app.js:10494-10496`）属源码实证【代码实证：`server.js:15` `CLOUD_ENDPOINT = … 'https://xunyibao-advisor-workbench.app.workbuddy.host'`、`:16` `CLOUD_KEY = … 'wbpk_lrDReX…'`；`app.js:10494` `endpoint:'https://xunyibao-advisor-workbench.app.workbuddy.host'`、`:10496` `publishableKey:'wbpk_lrDReX…'`，两端字面一致】，但「relay 可直写」仍【推断】；清单 §6 L112 记 `fhes_visits` 仅 lrDReX 内可见、RLS `USING(true)` 全放开（A2 收紧 pending），依赖该技术债有合规隐患且未来收紧会破坏路径，落地前须一次真实 REST 只读往返验证。【文档原文：`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:112`「顾问端 `fhes_visits` 表仅 lrDReX 内可见」、`:113`「RLS 当前为 `USING(true)` 全放开」】

### C2（dry-run 通知抽象 + 历史转正能力）

**现缺陷【代码实证】**：`fhes-workspace.html:23484 / 23537` 的 `notify(uid,'inapp',{type:'annualReportReady'/'doctorSummaryReady'})` 是**悬空钩子**（全文无定义，typeof 恒 false，年报/摘要就绪零触达）；`app.js:8220-8227` `bookingNotifySms` POST `/api/sms` → `server.js:418` 兜底 404 → `app.js:8200` 写 `pending_sms`，此后仅 `fhes-workspace.html:17299` 渲染消费，无补偿/重试/转正，是死状态；`POST /api/notification`（`server.js:282-291`）、`GET /api/notifications`（`:197-204`）、`POST /api/notification/read`（`:351-358`）无鉴权、CORS `*`（`:127-132`）、无去重/限额/频控；全真源零 SMS 凭证/签名/模板/环境变量（relay 环境变量仅 PORT / RELAY_CLOUD_* / LLM_*）。唯一完整闭环是 P1-04 站内通知（顾问端 `app.js:10655 / 10687-10723` 发 → `fhes-workspace.html:17130-17189` 收件箱 + 60s 轮询 + 已读回写）。【复核：`fhes-workspace.html:23484`/`:23537` `if(typeof notify==='function'){try{notify(uid,'inapp',{type:'annualReportReady'/'doctorSummaryReady'}…)}catch(e){}}`；`app.js:8220` `function bookingNotifySms`、`:8223` `apiPost('/api/sms',…)`；`server.js:418` `send(res, 404, { err: 'no route' })`（无 /api/sms 路由）；`app.js:8200` `b.notifyMethod=ok?'sms':'pending_sms'`；`fhes-workspace.html:17299` `else if(b.notifyMethod==='pending_sms')ntf='短信通道未就绪 · 待通知';`；`server.js:127-132` CORS `'Access-Control-Allow-Origin': '*'`；环境变量仅 `server.js:10/15/16/19/397-400`；`app.js:10655`/`:10687-10723`(`:10717` `apiPost('/api/notification',…)`)；`fhes-workspace.html:17130-17189`（`:17136`/`:17158` `apiGet('/api/notifications?owner=…')`、`:17184` `apiPost('/api/notification/read',…)`）】

**必须写入的验收口径修正（规格）**：《改善升级计划 V1.0》§3.2 C2 行 L234 验收标准原文「短信通道接通后**历史 pending_sms 自动转正发送**」【文档原文：`FHES_改善升级计划_V1.0.docx` §3.2 C2 行，docx 提取段 :234「短信通道接通后历史 pending_sms 自动转正发送」；C2 关键动作段 :233「notify_send(channel,payload) 抽象，先 inapp 实装，sms 通道就绪后把 pending_sms 转正」；C2 依赖 D3 见 :112】。故规格**必须包含**「历史 `pending_sms` 自动转正 / 补偿发送」能力；本轮在 **dry-run** 下实现并验证转正逻辑（零真实发送、零外部 HTTP 调用、零读取 `SMS_*`/`WECOM_*` 环境变量），真实发送延后到「主理人授权 + 通道 D3 就绪」的独立实施轮。因 `POST /api/notification` 无幂等键【代码实证：`server.js:282-291` 无 dedup 字段、`:285` `nid = owner_id + '::' + Date.now() + '::' + Math.random()…`】，**转正路径必须带幂等/去重，不得裸重发**。【规格】

**抽象（待实现）**：`notify_send(channel,payload)` + 通道注册表；`inapp` 走现有 `POST /api/notification`；`sms` 走 dry-run provider（只落库/记日志，返回模拟回执）。通知行扩展 `channel / dedup_key / status(pending,sending,sent,failed) / limit_bucket`；除 `inapp` 外不写 `notifiedAt`（就绪度文档 D1:134「sms 须网关回执后才写 notifiedAt」）。【规格；【文档原文：`FHES_后续方案上线就绪度评估与落地设计_V1.0.md:134`「状态契约：仅 `inapp` 可写 `notifiedAt`；`sms` 须网关回执后才写 `notifiedAt`」、`FHES_改善升级计划_V1.0.docx` 提取段 :176「双端 pending_sms='短信通道未就绪·待通知'；仅 inapp 站内已接通」】】

给 `/api/notification*` 补最小入向鉴权/来源校验（接真实通道的安全前置）。【规格】

**不要新建客户端收件箱**（PRD索引 L38 stale，真源已建）。仍成立的是「自动推送未建」：N-01~N-04（`增量设计索引` §4.3 L72-79）可直接作为「待定稿事项」清单。【文档原文：`FHES_PRD阶段二至五_增量PRD索引_V1.0.md:38`；`FHES_PRD阶段二至五_增量设计索引_V1.0.md:72-79`（`:76` N-01 简报推送渠道与频次 / `:77` N-02 会议纪要送达 / `:78` N-03 长辈周报自动发送 / `:79` N-04 就医摘要/年报送达）】

`/api/notifications` HTTP 200 = 通知存储在线，**不等于短信通道就绪**。【代码实证：`server.js:197-204` 仅返回 `DB.notifications` 列表】

**C2 前置三维度并存（规格）**：依赖外部通道 D3 + 当前未授权 + 不在 Q-0x 决策表内。【文档原文：`FHES_改善升级计划_V1.0.docx` §3.2 C2 行「D3（短信通道）」「未授权」；`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:102-106` Q-01~Q-05 五项无 C2 通道入口】

### C5（档 A，零客户端改动）

**现状【代码实证】**：P2-02 MVP 全链路 = `fhes-workspace.html:22331` ev 注入 boundCode+channel → `:22333` PUSH `/api/events` → `server.js:266-281` 入 DB.events → `:182-187` `/api/acq` 调 `aggregateAcq`（`:98-125`）→ `app.js:10528-10553` 看板 6 指标；契约点 `contract_points.json:123 p2_02_attr_inject` / `:131 p2_02_acq_relay` + `_verify_p2_02_attr.js` / `_verify_p2_02_acq_relay.js` 齐备。【复核：`fhes-workspace.html:22331` `payload.boundCode=_ac.boundCode; if(!payload.channel)payload.channel='advisor_invite';`、`:22333` `apiPost('/api/events',{events:_attr})`；`server.js:266-281`、`:182-187`、`:98-125`（`:100` 按 `payload.boundCode === code` 过滤）；`app.js:10528` `function renderAdvisorAcqBoard(){`；`contract_points.json:123`/`:131`】

**规格（待实现）**：`aggregateAcq` 增按 `e.payload.channel` 分组的 `byChannel{}`，缺失 channel 的历史行归「(未分类)」；可选 `/api/acq?channel=` 过滤；`renderAdvisorAcqBoard` 增渠道分布卡；新增 1 个 required 契约点并扩展 `_verify_p2_02_acq_relay.js` 变异断言（证非假绿）。

**诚实局限（规格）**：现有 `payload.channel` 恒 `'advisor_invite'`（`fhes-workspace.html:22331` / `:15989`），relay `server.js` 对 channel 0 命中；档 A 只产出单值渠道报表，属结构先行、数据价值为零；真实多渠道需档 B（改 `fhes-workspace.html:22331` 读 `?ch=`/utm，**必动 6 副本 + 重生 family.html + 三处部署授权**），本轮不做。历史 DB.events 无真实渠道字段，**无法回填**，只能按「缺失即未分类」。【代码实证：`fhes-workspace.html:15989` `try{ ev('bind_consultant',{boundCode:code,channel:'advisor_invite'}); }catch(e){}`；`server.js:98-125` `aggregateAcq` 仅按 `boundCode` 分组、无 channel 处理】

**待裁决范围（规格）**：`/api/acq`、`/api/events` 入向零鉴权、无去重/幂等/时间窗、`code` 不校验合法性；`sharecode` 只在客户端拼接（`fhes-workspace.html:18391-18392`）、relay 服务端不校验。是否在 C5 范围顺带补入向校验，列为待裁决范围。【代码实证：`server.js:266-281`（`/api/events` 无鉴权）、`:182-187`（`/api/acq` 无鉴权）；`fhes-workspace.html:18392` `function _relayUrl(path){… +'sharecode='+RELAY_SHARECODE …}`】

### C1（只读聚合视图，零新增端点）

**现状【代码实证】**：独立运营后台完全不存在；仅顾问端内嵌「运营与交付」10 面板（`app.js:612`：acts/paidsvc/comp/prodcode/prodops/users/tags/rulesalgo/datamgr/fbinbank）；relay `freshDB()`（`server.js:22`）集合无 orders/packages/config/pricing；`page-orders`（`app.js:1671`）是本地客户工单；`PAY:16` 订单是内存 Map 重启即丢；角色权限全在顾问端本地（`canAccess` `app.js:894`、`ROLE_LEVEL` `:888`），非服务端权威。【复核：`app.js:612` 10 个 ids、`:1671` `$('page-orders').innerHTML=html`、`:894` `function canAccess(page){…}`、`:888` `var ROLE_LEVEL={consultant:0,senior:1,admin:2};`；`server.js:22` `return { users:{}, submits:{}, books:{}, assess:[], overrides:[], overrideHist:[], events:[], notifications:{}, productcodes:{} };`（无 orders/packages/config/pricing）】

**已有下发/热更三套（更正此前「无热更新」误判）【代码实证 + 文档原文】**：`FHES_ALGO_CFG`（`fhes-workspace.html:18526` 经 `GET /api/all` 约 2.5s 生效 + `app.js:10052`「无需发版」）、`/api/override`（`server.js:359-387`，带 version/operator/rollback + overrideHist 审计，覆盖 12 数据模块）、`fhes_product_master`（`app.js:699-711`，整数 ver 仲裁，map 含可编辑 price/validDays）。`FHES_PRODUCT_OVERRIDE`（`fhes-workspace.html:6578-6603`）`fhesSkuView` `price:o.price||b.price` 已支持改价不发版。【复核：`fhes-workspace.html:18526` `try{if(db&&db.submits){var _ac=db.submits[ALGO_CKEY]&&db.submits[ALGO_CKEY].cfg;…}`；`app.js:10052` note「配置写入云端后，客户端约 2.5 秒同步一轮自动生效，无需发版；读取走 GET /api/all 的 submits.FHES_ALGO_CFG…」；`server.js:359-387`；`app.js:695` `pmLoad` / `:711` `apiPost('/api/submit/fhes_product_master',{…ver:nextVer…})`；`fhes-workspace.html:6578` `var FHES_PRODUCT_OVERRIDE={};`、`:6581` `function fhesSkuView(id){ … price:o.price||b.price … }`】**但运营级配置中心仍未实现**：无 `/api/config`、无统一 config schema（设计规划 4 个 `FHES_<DOMAIN>_CFG`，代码只落地 1 个）、无灰度/开关、无独立后台；RULE_LOG / `ruleCfgSummary` / `ALGO_DEF` 只是算法参数差异摘要与留痕，属治理雏形。【代码实证：`server.js` 全文无 `/api/config` 路由；`FHES_P0-02_配置中心方案裁决与规则_V20261103.md:90`「统一前缀 `FHES_<DOMAIN>_CFG`：`FHES_ALGO_CFG`（算法/权重）、`FHES_PUSH_CFG`（推送）、`FHES_PRICE_CFG`（价格）、`FHES_REPORT_CFG`（报告文案）」【文档原文】；`app.js:10010` `RULE_LOG`、`:9665` `ruleCfgSummary`、`:9573` `ALGO_DEF`】

**规格（待实现）**：复用 `POST /api/submit/<key>` + `GET /api/all` + 顾问端既有面板，做**只读聚合视图**（发码统计、工单只读、配置留痕），零新增端点 / 页面壳 / 集合；参照 P1-03 埋点报表「独立于缺失基座先行」先例。底稿须明确声明「这不等于 P1-02 建成」。【规格；`server.js:252-253` `POST /api/submit/<key>`、`:181` `GET /api/all`【代码实证】】

**不做（规格）**：独立后台、订单/套餐/配置台 UI（无数据面必成空壳）、服务端 admin 鉴权体系。

---

## §5 明确不做清单（规格）

D1 折扣热更（PRD-002 裁定有效）、独立运营后台、真实短信发送、客户端 6 副本任何改动、C5 档 B UTM 采集、自动建 12 条 visit（降为可选）、新增 `cons_visit_create` 事件码。【文档原文：主理人裁定；【文档原文：`FHES_PRD-002_索引16项主理人修订项_闭合台账_V1.0.md:114`「S2-3 | 转化钩子折扣力度与时效 | **本轮不设折扣、不设时效**…（M-1 方案 A）」】】

---

## §6 验收与变异（逐条列，要求「真红、零假绿」；均为待实现 / 规格）

- D2 正向：命中巡访套餐的 redeem(matched=true) → GET /api/productcode?order=&kind=phone 恰好 1 行，max_uses=12/used_count=0/active/valid_until-valid_from≈365d/order,phone 与购买一致。
- D2 幂等：同 order 重复 redeem 3 次仍 1 行，第 2/3 次 `idempotent:true`；两个不同 order → 2 张独立码，used_count 互不挤占。
- D2 不误发：非巡访套餐码 redeem → 0 张新码；`used`/`expired`/`revoked` 分支 → 0 张新码。
- D2 消费闭环：用 consVisitRedeem 载荷扣 12 次 → used_count 1..12；第 13 次 `reason='used'`；同 ref 重放 `idempotent:true` 且不增次。
- D2 变异真红：M1 删「同 order 已发」查询→重复发码；M2 删 refs[ref] 写入→重放重复；M3 max_uses 改 0→第 13 次仍 matched；M4 新码不写 order/phone（退回全局码）→隔离断言转红；M5 去掉触发判据→不误发断言转红；M6（若建 visit）删 12 条 upsert 或 visit_id 去重→计划数断言转红。
- C2 dry-run：断言零外部 HTTP、零凭证读取、`pending_sms` 不被误判为已送达、inapp 链路无回归、历史转正带幂等键不重复发送。
- 零生产副作用：隔离临时目录 + `RELAY_CLOUD_ENABLED=false`（参照 `_verify_p1_04_notification.js` / `_verify_p2_02_acq_relay.js`），结束 DELETE 清理测试行，**禁止真实触碰现有 VISIT12-20261109-001 码**。【代码实证：`app.js:7481` `var CONS_VISIT_PRODUCT_CODE='VISIT12-20261109-001';`；`server.js:19` `(process.env.RELAY_CLOUD_ENABLED !== 'false')`】

---

## §7 门禁影响面 —— 占位

> **待「门禁就绪度盘点」结果并入，不得先填结论。**（本占位在两路补充并入并升 V1.1 前保持空白。）

已知必跑：`fhes_release_gate.js`、`p2_02_acq_relay`、`relay_cloud_store`、`p1_04_notification_store`；已知不动：`consultant_md5_lock`、sku 指纹、V5.0.27 四戳、资产闸、CRLF、6/4 副本等价、`sep01_live_proof`、`p1_03_mutation_guard`、`p2_02_attr_inject`（前提是客户端 HTML 与顾问端 app.js 零改动）。【文档原文：主理人给定清单；结论待并入】

---

## §8 C1/D1 设计规格侧判据 —— 占位

> **待 P0-02 设计规格侧补证结果并入。**（本占位在两路补充并入并升 V1.1 前保持空白。）

已知可用材料：`FHES_P0-02_配置中心方案裁决与规则_V20261103.md:19`「方案 B：不新增 /api/cfg，沿用 /api/submit/<key> + GET /api/all」、`:90` 规划 4 个 `FHES_<DOMAIN>_CFG` 键族、`:99-101` ver/回滚/RULE_LOG；`FHES_PRD-002_索引16项主理人修订项_闭合台账_V1.0.md:114` S2-3 裁定。【文档原文：`:19` 已逐字复核「本轮（P0-02 硬前置范围）不新增独立 `/api/cfg` 端点，采用「方案 B：复用 submit 通道 + 修正读取侧为 `GET /api/all`」」；`:90`「统一前缀 `FHES_<DOMAIN>_CFG`…」；`:99-101` 本稿未逐行复核，标 **未取证**；`:114` S2-3 裁定已逐字复核】

---

## §9 待主理人裁决（6 项）

①「阶段二」采用哪套编号；②VISIT12 全局码额度串户/越权核销是否单列**现行线上 hotfix**；③是否接受依赖 RLS `USING(true)` 全放开做 relay 直写 `fhes_visits`、A2 收紧是否同轮；④P0-02 验收口径取「算法参数规则热更」还是「运营级配置中心」；⑤是否解封 PRD-002 S2-3「本轮不设折扣」；⑥C2 通道选型 / 是否允许真实发送 / 日限额口径（现 Q-01~Q-05 无入口）。【文档原文：主理人给定；`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:102-106` Q-01~Q-05 五项清单【代码实证（文档行）】】

并注明：已失效 Q-01（B1 闭环）/ Q-02（B2/B3 闭环）；仍开放 Q-03 分包架构 / Q-04 预付卡合规 / Q-05 A17 取证；C2 验收冲突已由计划 §3.2 L234 裁定收口；D2「绕过 C1」已由主理人选方案 B 批准，底稿须显式记录该口径偏离并列出需刷新的文档（清单 §4 L87 / 改善升级计划 §3.2 / B2 底稿 §8.4 L159）。【文档原文：`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:87`「D2 | P1-02 频段可调 UI + 礼盒自动派发 | … 运营后台就绪后接「礼盒购买成功 → 自动派发巡访计划」事件」；`FHES_改善升级计划_V1.0.docx` §3.2 D2 行「运营后台就绪后接「礼盒购买成功 → 自动派发巡访计划」事件…（依赖 C1）」；`FHES_B2_ruleCfgSummary可读性增强_实施对账底稿_V1.0_2026-11-10.md:159`「无本轮遗留。长期挂起项（非本轮范围）… P1-02 发码自动触发…」】

---

## §10 授权边界

改善升级计划 §3.2 表中 5 项授权状态**全部「未授权」**【文档原文：`FHES_改善升级计划_V1.0.docx` §3.2 表 C1/C2/C5/D1/D2 五行末列均为「未授权」，docx 提取段 :231/:236/:241/:246/:251 附近】；方案 B 仅批准实施范围。管线：权威对账底稿 → 工程师实现 → QA 变异验证 → 主理人**另轮当轮显式授权部署** → 线上取证（带 `?sharecode=VKBTMFSNEY`）。【文档原文 + 规格】

部署铁律 7 条（逐条写入，均为后续实施轮须遵守的规格）：
1. 授权闸：主理人另轮当轮显式授权方可部署。
2. 资产闸 1,850,000B。
3. 四戳版本互锁禁 -refactor。
4. 6+3 副本字节全等 CRLF 纯。
5. 禁改 fhes-data.*.js 与 `color:#94A3B8`。
6. 每次改造刷新 4 处门禁常量。
7. 真实 Chromium 探针须 page.route 拦截 fhes_visits 与 redeem 写请求本地 fulfill、零真实写云库零产品码消耗。

声明：本稿在 §7/§8 两路补充并入并升 V1.1 前，**不构成工程师实现的授权依据**。【文档原文：主理人给定】
