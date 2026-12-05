# FHES 阶段二 · 方案 B 薄切片 — 实施权威对账底稿 V1.1

> 日期：2026-11-10　|　角色：架构师　|　状态：**规格（待实现）· §7/§8 已定稿 · 工程师实现的唯一规格依据**
> 真源根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（Git Bash 下 `/e/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/` 同义，已确认可达）
> 写入边界：本稿为**本轮唯一新建/定稿文件**；未修改任何既有文件（含 V1.0 `docs/FHES_阶段二B方案_实施权威对账底稿_V1.0_2026-11-10.md`、客户端 6 副本、`publish-client-v412/fhes-workspace.html`、`src/consultant/app.js`、顾问端 3 副本、`fhes-relay-svc/server.js`、`contract_points.json`、`fhes_release_gate.js`、`fhes_sku_fingerprint.json`、`fhes-data.*.js` 冻结 md5 `bd0d5f9e…`、任何门禁/验证脚本、任何 docs 现有文档），未运行任何构建/同步/门禁/部署脚本，未写云库、未发任何真实写请求、真实短信或产品码核销，未触碰 `_bak_swap_p202/` 游离副本。

## 前置说明：升版、文档性质、标注图例与坐标简写

- **升版说明**：本 V1.1 由 V1.0 升版，按 team-lead 6 条补正 + 最终定稿指令一次定稿；**§7「门禁影响面」/ §8「C1/D1 设计规格侧判据」不再是占位**。V1.0 **保留不覆盖**，降为过程存档；**本 V1.1 定稿后即为后续工程师实现的唯一规格依据**。主理人已选定**方案 B**（§2/§10 体现）；部署仍须主理人另轮当轮显式授权。§9 为 **6 项**（「门禁运行方式」按铁律裁定为「本轮不整跑发布闸」，从待裁决降为技术纪律，列 §7/§10）。其余原任务书结论、坐标、铁律、章节结构不变。
- 本稿是**规格**，不是实施报告：凡本轮方案 B 的实施项，一律用「待实现 / 规格」表述；**禁止写「已完成」**。§1 基线、§2 裁定表所述为线上既有事实 / 主理人裁定结论，非本轮完成项，按要求逐字保留。
- **双出处引用规则（订正）**：C2 验收、D2 定义、阶段二出口判据等，**双出处并存等价** —— `docs/FHES_改善升级计划_V1.0.docx` §3.2（阶段二权威定义，20,961B，确为 `.docx` 非 `.md`）**与** `docs/FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` L55 / L178（触发语义）并存引用；**底稿不含任何「建议引用 PRD 而非该书」类优先级表述**。
- 标注图例：【代码实证】= 已对真源代码坐标逐条复核；【文档原文】= 逐字引自文档或主理人给定结论 / 补正 / 只读取证素材；【推断】= 由代码事实推演、尚待实证；「未取证」= 本地目录无对应产物或无法逐字核对，按给定原文录入、不臆造。
- 坐标简写（精确到 `文件:行号`）：`server.js`/`R:` = `fhes-relay-svc/server.js`（26,799B / `9cc530ae…`）；`app.js`/`S:` = `src/consultant/app.js`（886,590B / `cb667b12…`）；`fhes-workspace.html`/`C:` = `publish-client-v412/fhes-workspace.html`（1,784,069B / `a29a3333…`）；`G:` = 根 `fhes_release_gate.js`；`contract_points.json` = 根同名文件；其余 `_verify_*.js` / `_pw_p1_03_events_mutation.js` 均在真源根，`pay/pay-server.js` 在 `pay/`。

---

## §1 基线（逐字写入）

- 客户端 6QA9X 线上：`<TOKEN_REDACTED>` / 1,784,069B / V5.0.27（B1 fid + B3 云端核销），CDN MATCH=YES，发布闸 18/18 GREEN。【文档原文：主理人给定基线；本地源码 1,784,069B / `a29a3333…` 复核一致【代码实证】；线上部署件 md5、CDN MATCH 为线上产物，**未取证**。**补正 6 加注**：历史口径「发布闸 18/18 GREEN」是在**含真实云写副作用**前提下取得的（详见 §7/§10），不得把「整跑」当作无副作用的常规验证手段；本轮盘点未运行、PASS/FAIL/WARN/GATE 一律标「未取证」。】
- 顾问端 lrDReX 线上：`<TOKEN_REDACTED>` / 947,494B（T94 + B2 `ruleCfgSummary`），CDN 三入口 MATCH=YES；`consultant_md5_lock`=`7bf80f03…`；`src/consultant/app.js` 886,590B / `<TOKEN_REDACTED>`。【文档原文：主理人给定基线；本地 `app.js` + `publish-consultant/fhes-consultant-platform.html`（947,494B / `7bf80f03…`）复核一致【代码实证】，与 `contract_points.json:54` `expectMd5` 相符；CDN 三入口 MATCH **未取证**】
- `docs/FHES_遗留问题与待处理清单_V1.0_2026-11-10.md` 与《FHES_改善升级计划_V1.0.docx》均为 11-09/11-10 快照：客户端/顾问端指纹、B1/B2/B3 状态、Q-01/Q-02 全部 stale；底稿须列 stale 对照表（原文 vs 当前事实）。【文档原文】
- 两套「阶段二」编号并存：改善升级计划 §3.2「业务闭环 5 项」vs `增量PRD索引` §一「家庭月度简报」。本方案采用**前者**，但须注明最终采用哪套仍待主理人裁决。【文档原文：`FHES_改善升级计划_V1.0.docx` §3.2 标题，docx 提取段 :220；`FHES_PRD阶段二至五_增量PRD索引_V1.0.md:15`】
- stale 补充：`docs/FHES_PRD阶段二至五_增量PRD索引_V1.0.md` L38「客户端收件箱未建」不成立（真源已建，见 §4 C2）；该文档 L42 自带「以代码为准」裁决规则。【文档原文：`:38` / `:42`；真源收件箱 `fhes-workspace.html:17130-17189`【代码实证】】

### §1.1 stale 对照表（原文 vs 当前事实）

| 维度 | 计划/清单 11-09/11-10 快照「原文」 | 当前事实 | 标注 |
|---|---|---|---|
| 客户端指纹 | 快照旧值（本稿未逐字取证，**未取证**） | `<TOKEN_REDACTED>` / 1,784,069B / V5.0.27（B1 fid + B3 云端核销） | 【文档原文】vs【代码实证】 |
| 顾问端指纹 | 快照旧值（本稿未逐字取证，**未取证**） | `7bf80f03…` / 947,494B（T94 + B2 `ruleCfgSummary`）；`app.js` `cb667b12…`/886,590B | 【文档原文】vs【代码实证】 |
| B1 状态 | 未归户 / 未闭环（快照） | 已闭环：V5.0.27（B1 fid） | 【文档原文】 |
| B2 状态 | 未落地 / 未闭环（快照） | 已闭环：B2 `ruleCfgSummary`（`app.js:9665` / `:9573` / `:10010`） | 【文档原文】vs【代码实证】 |
| B3 状态 | 「V2.0「只记账不实装」已闭环文档；Q-01/Q-02 增量设计已定稿，实现轮未授权完成」（docx 提取段 :172） | 已闭环：B3 云端核销随 V5.0.27 上线；`POST /api/productcode/redeem` 在 `server.js:312-350` | 【文档原文】vs【代码实证】 |
| Q-01 | 「P0-01 实现轮是否启动？」（`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:102`） | 已失效（B1 闭环） | 【文档原文】 |
| Q-02 | 「P0-02 / P0-03(Q-01/Q-02) 实现轮授权？」（同文档 `:103`） | 已失效（B2/B3 闭环） | 【文档原文】 |

### §1.2 阶段二权威定义与双出处（订正新增）

以下逐字取自 `FHES_改善升级计划_V1.0.docx` §3.2（20,961B，dup 出处一；本稿只读取证，docx 提取段行号），与 `FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` L55 / L178（出处二）**并存等价**：

| 口径 | 出处一（docx §3.2） | 出处二（巡访 PRD） |
|---|---|---|
| D2 定义 / 依赖 / 授权 | `:247`「D2 巡访自动派发」、`:248`「运营后台就绪后接「礼盒购买成功 → 自动派发巡访计划」事件」、`:249`「礼盒购买成功触发巡访计划自动派发（12 次码已派发，仅需自动触发 UI）」、`:250`「C1」（＝P1-02 运营后台）、`:251`「未授权」——即**「依赖 C1（P1-02 运营后台）｜未授权」** | `:55`「触发条件｜阶段四礼盒购买成功派发巡访计划（事件，待 P1-02 运营后台）；或顾问手动新建」；`:178`「明确 Out-of-Scope：…订阅续费引擎（P0-03 之上，未部署）；…运营后台巡访派发服务端（P1-02，待建，过渡顾问端手工排期）」 |
| §6 备注 3 | `:330`「3. T94 派码提前于 P1-02：12 次码已派发、D-1 严格口径已上线；D2 自动派发 UI 仅缺运营后台触发点，**不阻塞当前使用**。」 | 同义：`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:114`「D2 自动派发 UI 仅缺运营后台触发点，不阻塞当前使用」 |
| 阶段二出口判据 | `:252`「阶段二出口判据：**运营后台可用、触达双通道、归因看板上线、折扣热更生效 → 进入阶段三**。」 | `FHES_改善升级计划_V1.0.docx` §3.2 表 C1/C2/C5/D1/D2 五行「授权状态」末列均为「未授权」 |
| C2 验收口径 | `:234`「短信通道接通后历史 pending_sms 自动转正发送」、`:233`「notify_send(channel,payload) 抽象，先 inapp 实装，sms 通道就绪后把 pending_sms 转正」 | `FHES_后续方案上线就绪度评估与落地设计_V1.0.md:134`（状态契约） |

【文档原文；docx 20,961B 与提取段已本稿只读取证【代码实证（取证动作）】】

---

## §2 五项裁定表（逐字保留结论，不得改写）

> 主理人已选定**方案 B**（实施方向）；本表结论逐字引用自主理人对账裁定【文档原文】；代码依据见 §4【代码实证】。

| 项 | 真源实际 | 硬前置（重裁） | 本轮用/不用 |
| C1 | 独立运营后台完全不存在（无 admin 产物）；仅顾问端内嵌「运营与交付」10 面板（app.js:612）；relay `freshDB()` server.js:22 集合无 orders/packages/config/pricing；page-orders(app.js:1671) 是本地工单、PAY:16 订单是内存 Map | 文档写 B2+B3，已闭环→前置解除；真前置是服务端数据面 + admin 鉴权 | 不用独立后台（订单/套餐/配置台 UI 必成空壳）；可用只读聚合视图 |
| C2 | 三缺：无通道/无触发层/无状态机；`notify()` 悬空零触达、/api/sms 404、pending_sms 死状态；零凭证、零频控、端点无鉴权 | 外部短信通道 D3，非代码基座 | 不用真实短信；可用 dry-run 抽象骨架 |
| C5 | P2-02 MVP 已全链路落地；缺的是设计文档写明「本期不含」的 UTM 多维 | 无硬前置（P1-03 已上线） | 用档 A（服务端 byChannel）；不用档 B（动 6 副本、历史数据无渠道可回填） |
| D1 | 折扣/券/时效计算 0 命中；PRD-002 裁定「本轮不设折扣、不设时效」有效；订阅层是本地 fm.group.expires；server.js:333-336 不校验价格 → 前端算折扣有资损风险 | 需解封 PRD-002 + FHES_PRICE_CFG 键族 + 订阅层云端化 + 服务端定价复核 | 不用（口径变更，非功能缺失） |
| D2 | 断点属实；但固定全局码 used_count 全局共享、uid 不参与匹配 → 串户 + 越权核销；relay 单点可接线 | 代码层面零前置；规划依赖 C1，最新底稿列「长期挂起/非本轮范围」 | 可用且方案 B 已批准落地（须记录口径偏离）；额度串户是否单列 hotfix 待裁决 |

### §2.1 配置中心二义性拆行（补正 3 · 必须写进 §2）

「配置中心」在设计（11-03）与清单（11-10）里指**两种东西**【文档原文：补正 3；证据 §8】：
- **(a) 算法参数下发通道**：`submit` + `globalSync`，设计称 V4.6 已通；B2 恰好只对应其 `RULE_LOG` 待落地项（`FHES_P0-02_配置中心与规则热更新设计方案_V1.0.md:191`）。
- **(b) 运营级配置中心**：`PRICE`/`PUSH`/`REPORT` 键族 + 折扣/时效 + 订阅层 + 管理后台，C1/D1 所需；设计明确「归 P1-02 / 本轮不做」（同文档 `:69`「配置项全量管理后台 ❌ 不做（归 P1-02）」）。

**B2 闭环 ≠ C1/D1 配置基座就绪**【文档原文：补正 3】。

### §2.2 自我更正（口径修订 · 须在 §2/§4 两处体现）【文档原文：team-lead 最终定稿指令】

1. **此前「无服务端热更新」是误判**：真源已有三套已落地热更通道（`/api/override` `R:359-387`、`fhes_product_master` `S:699-711` / `C:6581`、算法参数 `FHES_ALGO_CFG` 2.5s 下发 `C:18526`）。详见 §4 C1 / §4.6。
2. **「定价纯硬编码」修正为「基座硬编码但已有价格覆盖层」**：`fhesSkuView` `price:o.price||b.price`（`C:6581`）已支持**改价不发版**；真正缺的是**折扣 / 券 / 时效 + 订阅层**，且**运营级配置中心缺的是统一键族 + 独立后台 / 灰度 / 开关 + 订阅层，不是「全无版本化能力」**（`fhes_product_master` 整数 ver 仲裁、`/api/override` version/rollback/overrideHist 均为版本化能力）。D1 行「折扣/券/时效计算 0 命中」「订阅层是本地 fm.group.expires」「server.js:333-336 不校验价格」按此修订口径成立【代码实证：§4.6】。

---

## §3 架构决策

共享服务端事件触发基座 = relay `fhes-relay-svc/server.js` 的 `POST /api/productcode/redeem` 成功分支（`:337` `_m.used_count=_used+1` 之后、`:346` `send` 之前，`matched===true`）。D2 自动派发、C2 业务通知、C5 购买事件共用此唯一可信信号。【代码实证：`server.js:312-350`、`:337`、`:346`、`:338-345`】

禁止把触发放客户端：4 个购买入口 `fhes-workspace.html:10618 / 22644 / 22948 / 23023` 成功分支只写 `localStorage['fhes_act_'+_pk]` + UI「购买完成」，可篡改、无回执、无 notify/无 /api/notification/无 ev。【代码实证：`:10618` `function activateVerify(){`、`:22644` **`function fhesFilialGiftBuy(){`（孝心礼盒购买，坐标订正）**、`:22948` `function fhesBriefConvertBuy(){`、`:23023` `function fhesMeetingConsumeQuota(code, uid){`；写 `:10658`/`:22673`/`:22968` `localStorage.setItem('fhes_act_'+…)`，UI「购买完成」`:10660`/`:22675`；redeem 调用 `:10645`/`:22614`/`:23033`】`ev()`（`:22331`）仅本地缓冲 `u_<uid>_ev_buf` 上限 200（`if(buf.length>200)buf=buf.slice(buf.length-200)`）；`_trackFlush`（`:22332-22333`）fire-and-forget、失败重放可能重复、无回执；`FHES_EVENT_CODES`（`:22324-22330`，16 码）无购买/核销/通知类事件码。【代码实证】
- **同一调用链补注（坐标订正保留）**【代码实证】：`ev()` 在 `:22331` 行末调用 `_trackFlush(uid)`，`:22332-22333` 内直写云端 `quick_life_results` / `fhes_events` 并 `apiPost('/api/events',{events:_attr})`；二者为同一调用链，均无回执处理。不改变主理人分述结论。

落在 relay 单点的收益：客户端 6 副本与顾问端 `app.js` 零改动 → `consultant_md5_lock`、sku 指纹、V5.0.27 四戳、资产闸 ≤1,850,000B、CRLF 纯（bareLF=0）、6/4 副本字节等价、`sep01_live_proof` 断言面均无需刷新。【推断／规格；`sep01_live_proof` 的**脚本仍会被执行并发真实云写**，见 §7.9 语义澄清】

**D2 触发语义双出处**【文档原文：§1.2】：docx §3.2 D2 行 `:248`「礼盒购买成功 → 自动派发巡访计划」与 `FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md:55`「阶段四礼盒购买成功派发巡访计划（事件，待 P1-02 运营后台）」并存等价，不存在「建议引用其一而非其二」的优先级。

---

## §4 逐项实施规格（改码点坐标 / 精确行为 / 幂等键 / 明确不做什么）

> 本节全部为**待实现 / 规格**。

### §4.0 共用触发位与幂等锚（补正 2 · C2 + D2 已共识）

**幂等锚上移到共用触发位统一做（待实现）**【文档原文：补正 2】：触发位（`server.js:337-346`，redeem `matched===true`）先按 `event_id = 'redeem:'+code+'::'+order+'::'+usedCount`（或复用 ref 语义）判定「本次 redeem 是否已分发」；**未分发才广播到订阅者**（通知写入 / 巡访派发 / 未来 sms provider），每个订阅者携带**同一 event_id** 做写入侧二次去重。触发判据（哪些 redeem 算礼盒/年度服务购买、是否分发）也在触发位**统一判定一次**。【规格；`server.js:337-346`【代码实证】】

**原「`refs[ref]` + 同 order 已发查询」保留，但重新定位**为「巡访派发订阅者侧」二次幂等，**不再是唯一全局幂等锚**【文档原文：补正 2】。

**`notify_send(channel,payload)` 定位**为 **C2 + D2 共用的服务端事件触发/分发位**，不是单纯短信通道适配器【文档原文：补正 2】。规格须区分两类触发源并**共用同一写入端点**：①人工触发＝现有 `consSendNotify`（`app.js:10717` → `POST /api/notification` `server.js:282-291`）【代码实证：`app.js:10717` `var r=apiPost('/api/notification',{owner_id:ownerId,title:title,body:body,fromAdvisor:…});`】；②自动事件触发＝新建 relay 触发位（`server.js:337-346`）。**不要 C2、D2 各接一根线**。`POST /api/notification` 无去重无幂等键【代码实证：`server.js:282-291` 无 dedup 字段、`:285` `nid = owner_id + '::' + Date.now() + '::' + Math.random()…`】，多订阅者共用会**放大重复**，故幂等必须在触发位统一做【文档原文：补正 2】。

### D2（按订单独立 12 次码自动派发）

**现缺陷【代码实证 · 坐标订正】**：`src/consultant/app.js:7718-7722` `consVisitRedeem` 载荷 `{uid, code:CONS_VISIT_PRODUCT_CODE, kind:'phone', ref:'visit:'+v.visit_id}`，无 order/phone（**`:7718` 为 `function consVisitRedeem(v){`、`:7722` 为 payload 语句 `var payload={uid:consOwnerIdOf(c), code:code, kind:'phone', ref:'visit:'+v.visit_id};`，`:7719-7721` 为取 code / client 准备**）；`server.js:317-320` `_prov=['order','phone','code','kind'].filter(提供)` 实际仅 `['code','kind']`，`_rows.find` 命中固定全局码；`uid`（`:315`）只用于 nouid 与 `:341-343` 日志 key/uid_hash，不参与匹配、无 `bound_uid` 归属校验；`:337` `used_count++` 全局累加 → 额度串户 + 越权核销。【复核：`server.js:317` `_prov`、`:320` `_rows.find`、`:315` `var uid = b.uid || ''`、`:316` nouid、`:341-343` `_rk`/`_uh`/`_log`、`:337`；全篇 redeem 无 `bound_uid` 引用】

**改码点坐标（待实现）**：
- `server.js:292-310` —— 把现有 `POST /api/productcode` 内联发码逻辑抽成 `issueCode(row)` 内部函数（不改既有语义）。【代码实证 · 坐标订正：**该块 `:292-310` 共 19 行，其中 `:295-309` 为 `prow` 构造 15 行**；`:292 if (url === '/api/productcode')`、`:310 send(...)`】
- `server.js:337-346` —— redeem 成功分支（`matched===true`）插入派发调用，并在此处**统一做 §4.0 的 event_id 幂等判定与触发判据判定**。【规格 + 补正 2】

**精确行为（待实现）**：redeem 成功分支按购买判据触发（判据待裁决：`product_id==='P7'` 或发码时写 `dispatch_visit12:true`；**不得对全部 redeem 一刀切**，4 个客户端入口语义不同：通用激活 / P7 长辈安康 / 月度简报 / consult 额度码；`:22644` 实际函数名为 `fhesFilialGiftBuy`（孝心礼盒购买），见 §3 坐标订正）。生成按订单独立码：`code`=16 位无歧义随机、`order=b.order`、`phone=b.phone`、`kind='phone'`、`max_uses=12`、`used_count=0`、`status='active'`、`valid_from=Date.now()`、`valid_until=+365*86400000`、`bound_uid=uid`、`product_name='12次巡访'`、`advisor=_m.advisor||''`。【规格；购买判据见 §9】

**幂等键（待实现，三保险 · 按补正 2 重新定位为「巡访派发订阅者侧二次幂等」）**【文档原文：补正 2】：
1. `refs['dispatch:visit12:'+order+':'+phone]`（规格建议长度 `<128`，标注为**更严格安全余量**；代码 `server.js:314` 为 `b.ref.length <= 128`，即 **`≤128`**）【代码实证 · 坐标订正：`server.js:314`】；
2. 派发前复用 `server.js:228-229` 过滤查 `DB.productcodes` 是否已有同 `order+kind='phone'` 行，有则跳过并回 `dispatched:false, idempotent:true`【代码实证：`:228` 按 `order/phone/code/advisor` 过滤、`:229` 按 `kind` 过滤】；
3. 客户端 `apiPostRetry(...,3)`（`fhes-workspace.html:10259-10265`）重试不重复发码【代码实证：`:10259`、`:10263`/`:10265`】。
- 以上 3 条**不再是唯一全局幂等锚**；全局幂等由 §4.0 触发位 `event_id` 统一承担，订阅者携带同一 `event_id` 做写入侧二次去重。【文档原文：补正 2】

**触发点约束（规格）**：必须判 `matched===true` 之后；`used`/`expired`/`revoked`/`notyet` 分支零派发。【代码实证：`server.js:333-336` 四个拒绝分支】

**文档口径收口（待实现）**：`FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` L312/L324 Q3「阶段四『12次巡访』即 max_uses=12 产品码」→ **派发标的是独立 12 次码/额度，不是自动建 12 条 visit**；L322 Q1 频段 = 每月 1 次（12 次/年），可调 UI 待 P1-02/P0-02。表述用「额度是码、排期才是 visit」。【文档原文：`:312`、`:324`、`:322`】`fhes_visits` 是「一条=一次」平铺模型（`app.js:7662-7682` visitCreate，无父计划表/次数字段），自动建 12 条降为**可选项**，若做须 plan_at 每月 1 条、visit_id 保唯一、先只读核验 RLS。【代码实证：`app.js:7662`】

**明确不做什么（规格）**：不改 `CONS_VISIT_PRODUCT_CODE` 常量以外的顾问端逻辑、不动客户端 6 副本、不新增 `cons_visit_create` 事件码（PRD L282 规划但代码无此码，新增会触碰 `p1_03_mutation_guard` / `p2_02_attr_inject`）、不写 `fhes_visits`（除非裁决）。【文档原文：`FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md:282`；`contract_points.json:123`】

**风险标注 · 坐标订正**：relay 与 `fhes_visits` 同云同 key（`server.js:15-16` vs `app.js:10494-10496`）属源码实证【代码实证：两端 endpoint `https://xunyibao-advisor-workbench.app.workbuddy.host` 与 key `wbpk_lrDReX…` 字面一致】，但「relay 可直写」仍【推断】；清单 `FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:112` 记「`fhes_visits` 仅 lrDReX 内可见」，**`:113` 记「RLS 当前为 `USING(true)` 全放开」（A2 收紧 pending）** —— 依赖该技术债有合规隐患且未来收紧会破坏路径，落地前须一次真实 REST 只读往返验证。【文档原文 · 坐标订正：RLS 全放开改标 `:113`，`:112` 为「仅 lrDReX 内可见」】

### C2（dry-run 通知抽象 + 历史转正能力）

**现缺陷【代码实证】**：`fhes-workspace.html:23484 / 23537` 的 `notify(uid,'inapp',{type:'annualReportReady'/'doctorSummaryReady'})` 是**悬空钩子**（全文无定义，typeof 恒 false）；`app.js:8220-8227` `bookingNotifySms` POST `/api/sms` → `server.js:418` 兜底 404 → `app.js:8200` 写 `pending_sms`，此后仅 `fhes-workspace.html:17299` 渲染消费，是死状态；`POST /api/notification`（`server.js:282-291`）、`GET /api/notifications`（`:197-204`）、`POST /api/notification/read`（`:351-358`）无鉴权、CORS `*`（`:127-132`）、无去重/限额/频控；全真源零 SMS 凭证/签名/模板/环境变量（relay 环境变量仅 PORT / RELAY_CLOUD_* / LLM_*）。唯一完整闭环是 P1-04 站内通知（顾问端 `app.js:10655 / 10687-10723` 发 → `fhes-workspace.html:17130-17189` 收件箱 + 已读回写）。【复核：`:23484`/`:23537` `if(typeof notify==='function'){…}`；`app.js:8220`/`:8223` `apiPost('/api/sms',…)`；`server.js:418` 404 兜底（无 /api/sms 路由）；`app.js:8200` `b.notifyMethod=ok?'sms':'pending_sms'`；`fhes-workspace.html:17299`「短信通道未就绪 · 待通知」；`server.js:127-132` CORS `*`；`app.js:10717`；`fhes-workspace.html:17136`/`:17158`/`:17184`】

**必须写入的验收口径修正（规格 · 双出处）**：《改善升级计划 V1.0》§3.2 C2 行 L234 验收标准原文「短信通道接通后**历史 pending_sms 自动转正发送**」【文档原文：`FHES_改善升级计划_V1.0.docx` §3.2 C2 行，docx 提取段 :234；关键动作 :233「notify_send(channel,payload) 抽象…」；依赖 D3 :112；**与 `FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` L55/L178 触发语义并存等价，见 §1.2**】。故规格**必须包含**「历史 `pending_sms` 自动转正 / 补偿发送」能力；本轮在 **dry-run** 下实现并验证转正逻辑（零真实发送、零外部 HTTP 调用、零读取 `SMS_*`/`WECOM_*` 环境变量），真实发送延后到「主理人授权 + 通道 D3 就绪」的独立实施轮。因 `POST /api/notification` 无幂等键【代码实证：`server.js:282-291`、`:285`】，**转正路径必须带幂等/去重，不得裸重发**；且按补正 2，多订阅者共用同一写入端点会放大重复，**幂等须在 §4.0 触发位统一做**。【规格 + 文档原文：补正 2】

**抽象（待实现）**：`notify_send(channel,payload)`（定位见 §4.0：C2+D2 共用服务端事件触发/分发位）+ 通道注册表；`inapp` 走现有 `POST /api/notification`；`sms` 走 dry-run provider（只落库/记日志，返回模拟回执）。通知行扩展 `channel / dedup_key / status(pending,sending,sent,failed) / limit_bucket`；除 `inapp` 外不写 `notifiedAt`（就绪度文档 D1:134「sms 须网关回执后才写 notifiedAt」）。【规格；【文档原文：`FHES_后续方案上线就绪度评估与落地设计_V1.0.md:134`、docx 提取段 :176】】

给 `/api/notification*` 补最小入向鉴权/来源校验（接真实通道的安全前置）。【规格】

**不要新建客户端收件箱**（PRD索引 L38 stale，真源已建）。仍成立的是「自动推送未建」：N-01~N-04（`增量设计索引` §4.3 L72-79）可直接作为「待定稿事项」清单。【文档原文：`FHES_PRD阶段二至五_增量PRD索引_V1.0.md:38`；`FHES_PRD阶段二至五_增量设计索引_V1.0.md:72-79`】

`/api/notifications` HTTP 200 = 通知存储在线，**不等于短信通道就绪**。【代码实证：`server.js:197-204`】

**C2 前置三维度并存（规格）**：依赖外部通道 D3 + 当前未授权 + 不在 Q-0x 决策表内。【文档原文：docx §3.2 C2 行「D3」「未授权」；`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:102-106`】

### C5（档 A，零客户端改动）

**现状【代码实证】**：P2-02 MVP 全链路 = `fhes-workspace.html:22331` ev 注入 boundCode+channel → `:22333` PUSH `/api/events` → `server.js:266-281` 入 DB.events → `:182-187` `/api/acq` 调 `aggregateAcq`（`:98-125`）→ `app.js:10528-10553` 看板 6 指标；契约点 `contract_points.json:123 p2_02_attr_inject` / `:131 p2_02_acq_relay` + `_verify_p2_02_attr.js` / `_verify_p2_02_acq_relay.js` 齐备。【复核：`:22331` `payload.boundCode=_ac.boundCode; if(!payload.channel)payload.channel='advisor_invite';`、`:22333` `apiPost('/api/events',{events:_attr})`；`server.js:266-281`/`:182-187`/`:98-125`；`app.js:10528`；`contract_points.json:123`/`:131`】

**规格（待实现）**：`aggregateAcq` 增按 `e.payload.channel` 分组的 `byChannel{}`，缺失 channel 的历史行归「(未分类)」；可选 `/api/acq?channel=` 过滤；`renderAdvisorAcqBoard` 增渠道分布卡；新增 1 个 required 契约点并扩展 `_verify_p2_02_acq_relay.js` 变异断言（证非假绿）。

**诚实局限（规格）**：现有 `payload.channel` 恒 `'advisor_invite'`（`fhes-workspace.html:22331` / `:15989`），relay `server.js` 对 channel 0 命中；档 A 只产出单值渠道报表，属结构先行、数据价值为零；真实多渠道需档 B（改 `:22331` 读 `?ch=`/utm，**必动 6 副本 + 重生 family.html + 三处部署授权**），本轮不做。历史 DB.events 无真实渠道字段，**无法回填**，只能按「缺失即未分类」。【代码实证：`fhes-workspace.html:15989`；`server.js:98-125`】

**风险【推断·待只读核验】**：历史多次「发布闸 18/18 GREEN」若均为整跑，可能已清空过 `fhes_relay_events`（`_verify_relay_cloud.js:96-102` 整表 DELETE）；**C5 档 A 的历史数据价值需重新核验**。【文档原文：补正 1；【代码实证：`_verify_relay_cloud.js:102`】】

**未来扩展注意事项（档 B 重建顾问端，本轮不做）**：见 §7.9（须刷新 `contract_points.json:54` `expectMd5` 并保持两副本字节全等）。

**待裁决范围（规格）**：`/api/acq`、`/api/events` 入向零鉴权、无去重/幂等/时间窗、`code` 不校验合法性；`sharecode` 只在客户端拼接（`fhes-workspace.html:18391-18392`）、relay 服务端不校验。是否在 C5 范围顺带补入向校验，列为待裁决范围。【代码实证：`server.js:266-281`/`:182-187`；`fhes-workspace.html:18392`】

### C1（只读聚合视图，零新增端点）

**现状【代码实证】**：独立运营后台完全不存在；仅顾问端内嵌「运营与交付」10 面板（`app.js:612`）；relay `freshDB()`（`server.js:22`）集合无 orders/packages/config/pricing；`page-orders`（`app.js:1671`）是本地客户工单；`PAY:16` 订单是内存 Map 重启即丢；角色权限全在顾问端本地（`canAccess` `app.js:894`、`ROLE_LEVEL` `:888`），非服务端权威。【复核：`app.js:612` 10 ids、`:1671`、`:894`、`:888`；`server.js:22` 集合清单】

**已有下发/热更三套（更正此前「无热更新」误判 · 自我更正 ①）【代码实证 + 文档原文】**：`FHES_ALGO_CFG`（`fhes-workspace.html:18526` 经 `GET /api/all` 约 2.5s 生效 + `app.js:10052`「无需发版」）、`/api/override`（`server.js:359-387`，带 version/operator/rollback + overrideHist 审计，覆盖 12 数据模块 `fhes-workspace.html:15781`）、`fhes_product_master`（`app.js:699-711`，整数 ver 仲裁，map 含可编辑 price/validDays）。`FHES_PRODUCT_OVERRIDE`（`fhes-workspace.html:6578-6603`）`fhesSkuView` `price:o.price||b.price` 已支持改价不发版。【复核：`fhes-workspace.html:18526`、`:6578`、`:6581`、`:15781`；`app.js:10052`、`:695`、`:711`；`server.js:359-387`】**但运营级配置中心仍未实现**：无 `/api/config`、无统一 config schema（设计规划 4 个 `FHES_<DOMAIN>_CFG`，代码只落地 1 个）、无灰度/开关、无独立后台；RULE_LOG / `ruleCfgSummary` / `ALGO_DEF` 只是算法参数差异摘要与留痕，属治理雏形。【代码实证：`server.js` 无 `/api/config` 路由；`FHES_P0-02_配置中心方案裁决与规则_V20261103.md:90` 4 键族【文档原文】；`app.js:10010`/`:9665`/`:9573`】**重要口径（补正 3）**：「无 `/api/config`」**不是差距，恰是设计所要求**（方案 B 明确否决独立配置端点），**不得当作 C1/D1 阻塞理由**【文档原文：补正 3】；**自我更正 ②**：运营级配置中心缺的是「统一键族 + 独立后台/灰度/开关 + 订阅层」，**不是「全无版本化能力」**（见 §2.2）。

**规格（待实现）**：复用 `POST /api/submit/<key>` + `GET /api/all` + 顾问端既有面板，做**只读聚合视图**（发码统计、工单只读、配置留痕），零新增端点 / 页面壳 / 集合；参照 P1-03 埋点报表「独立于缺失基座先行」先例。底稿须明确声明「这不等于 P1-02 建成」。【规格；`server.js:252-253`、`:181`【代码实证】】

**不做（规格）**：独立后台、订单/套餐/配置台 UI（无数据面必成空壳）、服务端 admin 鉴权体系。

### §4.6 代码侧补充事实与依赖簇（补正 4）

- **仅 `FHES_ALGO_CFG` 落地**【代码实证：`C:718` `var ALGO_CKEY='FHES_ALGO_CFG';`、`C:720` `algoApply`、`C:18526`、`S:9571`「写入：POST /api/submit/FHES_ALGO_CFG 整条落库；读取：GET /api/all 的 submits.FHES_ALGO_CFG.cfg」、`S:10052`、`S:9830` `function renderAlgo(){`】；`FHES_PRICE_CFG` / `FHES_PUSH_CFG` / `FHES_REPORT_CFG` / `kind:'config'` / config schema / 灰度 / 开关在**代码 0 命中**，仅设计文档规划【代码实证：两主源 Grep 均 0 命中；`app.js:9695` 实际写入 `kind:'algocfg'`，非设计 schema 的 `kind:'config'`（本稿补注，不改结论）】。
- 三套已落地热更通道【代码实证】：`/api/override`（`R:359-387`，upsert/rollback/reset + version/operator/updated_at，覆盖 12 个 `DATA_MODULES` `C:15781`）、`fhes_product_master`（`S:699-711`，整数 ver 仲裁，`C:6581 price:o.price||b.price` 支持**改价不发版**）、算法参数 2.5s 下发（`C:18526`）。→ **自我更正 ①「此前无服务端热更新是误判」、②「定价纯硬编码」修正为「基座硬编码但已有价格覆盖层」**（见 §2.2）：真正缺的是折扣/券/时效 + 订阅层；运营级配置中心缺的是统一键族 + 独立后台/灰度/开关 + 订阅层，不是「全无版本化能力」【文档原文：team-lead 最终定稿指令】。
- **订阅层代码实证「未上线」**【代码实证】：`pay/pay-server.js:3`「微信支付后端脚手架（P0-03）」、`:5`「实现骨架」、`:16`「订单存储：当前为内存 Map（进程重启即丢）」；`C:6340`「⛔ 本函数不引入任何支付/订单逻辑；真实收款边界仍归 P0-03（未上线），本期只留契约点。」；会员到期为本地 `fm.group.expires`（`C:6329`/`:6338`/`:6344`）。
- **D1**【代码实证】：`conversionHook`（`C:22820`）仅 4 字段（`sku/name/price/visible`）、`C:22873` 只渲染「升级 '+sku.name+' '+sku.price'」；折扣/券/时效计算全真源 0 命中；`R:333-336` **不校验价格/折扣** → 前端算折扣有资损 + 合规风险。PRD-002 权威裁定 `FHES_PRD-002_索引16项主理人修订项_闭合台账_V1.0.md:114`。
- **C1/D1/D2 是同一依赖簇**【文档原文：补正 4】：共同硬阻塞＝P1-02 运营后台 / P0-02 价格键族 + config schema / P0-03 订阅层，三者代码侧均未落地。
- **设计侧结论**【文档原文：补正 4】：C1、D1 **均不具备开工条件**；D1 三重落空（无配置载体、无订阅层、无折扣需求），定性为「配置中心热更能力的预研 / 键族预留」而非可排期功能。

---

## §5 明确不做清单（规格）

D1 折扣热更（PRD-002 裁定有效）、独立运营后台、真实短信发送、客户端 6 副本任何改动、C5 档 B UTM 采集、自动建 12 条 visit（降为可选）、新增 `cons_visit_create` 事件码。【文档原文：主理人裁定；`FHES_PRD-002_索引16项主理人修订项_闭合台账_V1.0.md:114`「本轮不设折扣、不设时效」】

---

## §6 验收与变异（逐条列，要求「真红、零假绿」；均为待实现 / 规格）

- D2 正向：命中巡访套餐的 redeem(matched=true) → GET /api/productcode?order=&kind=phone 恰好 1 行，max_uses=12/used_count=0/active/valid_until-valid_from≈365d/order,phone 与购买一致。
- D2 幂等：同 order 重复 redeem 3 次仍 1 行，第 2/3 次 `idempotent:true`；两个不同 order → 2 张独立码，used_count 互不挤占。
- D2 不误发：非巡访套餐码 redeem → 0 张新码；`used`/`expired`/`revoked` 分支 → 0 张新码。
- D2 消费闭环：用 consVisitRedeem 载荷扣 12 次 → used_count 1..12；第 13 次 `reason='used'`；同 ref 重放 `idempotent:true` 且不增次。
- D2 变异真红：M1 删「同 order 已发」查询→重复发码；M2 删 refs[ref] 写入→重放重复；M3 max_uses 改 0→第 13 次仍 matched；M4 新码不写 order/phone（退回全局码）→隔离断言转红；M5 去掉触发判据→不误发断言转红；M6（若建 visit）删 12 条 upsert 或 visit_id 去重→计划数断言转红。
- C2 dry-run：断言零外部 HTTP、零凭证读取、`pending_sms` 不被误判为已送达、inapp 链路无回归、历史转正带幂等键不重复发送。
- 零生产副作用：隔离临时目录 + `RELAY_CLOUD_ENABLED=false`（参照 `_verify_p1_04_notification.js` / `_verify_p2_02_acq_relay.js`），结束 DELETE 清理测试行，**禁止真实触碰现有 VISIT12-20261109-001 码**。【代码实证：`app.js:7481` `var CONS_VISIT_PRODUCT_CODE='VISIT12-20261109-001';`；`server.js:19`】

### §6.1 变异模板引用修正（补正 1，规格）

- `_verify_p1_04_notification.js` 是完整「`mkdtemp` 隔离 + `RELAY_CLOUD_ENABLED=false` + 突变 server 复跑令集成失败」范式，**作新脚本模板**【文档原文：补正 1 / stage2-acq #140】：`fs.mkdtempSync(os.tmpdir()/p104-relay-)`（`:53`）+ `copyFileSync(server.js)`（`_verify_p2_02_acq_relay.js:92` 同款）+ `spawn(..., {RELAY_CLOUD_ENABLED:'false'})`（`:55`）+ 突变 `DB.notifications[nid] = nrow;` → `null`（`:112`，含 `:115` 正则 fallback `/* mutant: skip store */`）+ 复跑要求断言失败（`:120`/`:122`）+ `child.kill('SIGKILL')` / `fs.rmSync(tmp,{recursive:true,force:true})` / `unlinkSync(mutServer)`（`:121`）清理【代码实证：`:53`/`:55`/`:109`(8801)/`:110-122`/`:120`(8802)/`:121`】。证非假绿 = 真实闭环通过 ∧ 突变版失败 → GATE GREEN（`:125`）。
- `_verify_p2_02_acq_relay.js` 只是 vm 纯函数变异 + 静态路由比对，**不是** server 级突变【文档原文：补正 1；【代码实证：`:62` `vm.runInContext(extractFn(SRC,'aggregateAcq'))`、`:73-79` 退化变异去掉 boundCode 过滤令 total 5→6 断言失败、`:82-84` 路由静态字符串、`:91-94` `mkdtemp`+`copyFileSync`+`spawn`(PORT 8799, `RELAY_CLOUD_ENABLED=false`) 做隔离 HTTP 集成、`:107-110` 固定计数；变异靶为 vm 纯函数，非对 server.js 突变后复跑——本稿补注，不改补正结论】。
- `_verify_p1_03_mutation*.js` 真源根 **0 命中**（本稿 Glob 复核：无此文件）；真实脚本名 `_pw_p1_03_events_mutation.js`（`contract_points.json:110` `p1_03_mutation_guard` 的 `cmd`）。【代码实证：Glob + `contract_points.json:107-112`】

---

## §7 门禁影响面（补正 1 · 定稿）

> 本章由 team-lead 6 条补正 + 最终定稿指令 + stage2-acq #140 只读取证素材并入定稿；结论均经本稿只读取证复核。**本轮未运行任何门禁脚本**：`node fhes_release_gate.js` 实际输出**未取证**，PASS / FAIL / WARN / GATE 一律标「未取证」，**不填 GATE=GREEN/RED、不填 PASS/FAIL/WARN 计数，不得写 18/18 GREEN**。`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md` §2.1 L40 自记「GATE=GREEN」为**历史记录非当前实测**【文档原文：stage2-acq #140 硬边界 + 补正 1】。

### §7.1 `fhes_release_gate.js` 不是只读断言脚本【代码实证】

- `G:56-64` `function scriptPass(p)` = `execSync(p.cmd, { cwd: PKG, stdio: 'pipe' })`（`:58`），**真实执行子进程**（补正简写 `execSync(p.cmd)`，语义一致）。【代码实证】
- `G:76-81` 对 `contract_points.json` 全部 18 点**无条件分派执行**：`for (const pt of cp.points)` → `const fn = DISPATCH[pt.type]` → `res = fn(pt)`；**无跳过、无 dry-run、无环境变量开关**。【代码实证】
- `G:85` 状态判定 `PASS` / `FAIL`(required) / `WARN`(!required)。`contract_points.json` 共 **18 点**（`:5`-`:153`），`required:true` **17** 点、`required:false` **1** 点（`p1_03_cloud_probe` `:115-120`，warn-only 但仍被遍历）；6 个非 `scriptPass` 点（`skuFingerprintCurrent`/`versionMatch`/`fileSizeLE`/`crlfPure`×2/`fileMd5`）为纯静态断言。【代码实证：全文逐点复核】
- 门禁**不硬编码脚本名**：脚本名取自 `contract_points.json` 的 `cmd` 字段原样 `execSync`（`G:79-81` + 各点 `cmd`）；新增契约点沿用 `type=scriptPass + required=true + cmd` schema。【代码实证】

### §7.2 3 个会向生产云库发真实写请求的契约点【代码实证 + 文档原文：补正 1】

1. **`relay_cloud_store` → `_verify_relay_cloud.js`**（`contract_points.json:139-144`，`cmd` `:142`）：真实 POST `upsert`×6（`:50-55`）、`appendEvent`×3（`:57-59`）、`clearAssess`（`:77`/`:30`）；`:96-102`「清理」= `DELETE fhes_relay_store?collection=eq.{users,submits,books,assess,overrides,override_hist}`（6 条） + **`DELETE fhes_relay_events`（`:102` 整表删）**，会**抹掉 P2-02 归因事件历史**；`:92` 断言 `events.length === 3` 依赖云库存量（`:61-66` `loadAll()` 读全表）。**口径不一致（本稿复核发现）**：`contract_points.json:144` note 声称「脚本自带清理（DELETE 测试行），无残留污染」【文档原文】，实际为按 collection 整表删 + `fhes_relay_events` 整表删【代码实证】。
2. **`sep01_live_proof` → `_verify_online_sep01.js`**（`contract_points.json:99-104`，`cmd` `:102`）：`:10-12` 真实线上 Origin 下用线上真身 `fhesCloud()` 走真实云读写；`contract_points.json:104` note 明确「**真实线上 INSERT→SELECT→DELETE 走通 6QA9X**」。【代码实证 + 文档原文】
3. **`p1_03_cloud_probe`**（`required:false` 但仍被遍历）→ `_verify_p1_03_events_probe.js`（`contract_points.json:115-120`，`cmd` `:118`）：真实写 6QA9X `fhes_events`（note `:120`）。【代码实证】

### §7.3 本轮不整跑发布闸（技术纪律，已裁定 · 非待裁决）

**铁律下禁整跑**；整跑须**主理人当轮显式授权 + 先备份 `fhes_relay_events` / `fhes_relay_store` / `fhes_events` + 容忍归因历史被清空**。【文档原文：补正 1 / team-lead 最终定稿指令】主理人已按铁律裁定「**本轮不整跑发布闸**」，该项**从 §9 待裁决降为技术纪律**，列 §7 与 §10【文档原文：team-lead 最终定稿指令】。盘点 worker 依「measure twice」**未运行**，PASS/FAIL/WARN/GATE 一律标「**未取证**」，**不得写 18/18 GREEN**；历史日志中多次「18/18 GREEN」口径含真实云写副作用，须在 §10 如实注明，不得当无副作用常规验证手段。【文档原文：补正 1 / 补正 6】

### §7.4 静态只读等价复算（6 个非 scriptPass 点全 PASS）【代码实证：本稿本地复核】

> 以下为**纯只读静态复算结果**，非门禁实际运行输出，不构成 GATE/PASS 计数【文档原文：stage2-acq #140】。

| 项 | 值 | 坐标 / 证据 |
|---|---|---|
| sku 指纹 | `<TOKEN_REDACTED>` | `fhes_sku_fingerprint.json:3` |
| 版本 | `V5.0.27` | `fhes_sku_fingerprint.json:2` |
| 资产闸 | 1,784,069B ≤ 1,850,000B | `fhes-workspace.html` 字节；`contract_points.json:29` `maxBytes=1850000` |
| CRLF 两处 | lfOnly=0 | 实测 `fhes-workspace.html` 与 `publish-personal/family.html` 均 `lf=23606 cr=23606 bareLF=0` |
| `consultant_md5_lock` | current=expect=`<TOKEN_REDACTED>` / 947,494B | `contract_points.json:54` + 本稿 md5/字节复核 |

18 点中 `required:true` **17** / `required:false` **1**（`p1_03_cloud_probe`，warn-only）。【代码实证】

### §7.5 最小必跑集合与三档分类（规格）

只改 `fhes-relay-svc/server.js` 的最小必跑集合 = `_verify_p2_02_acq_relay.js`(8799) + `_verify_p1_04_notification.js`(8801/8802) + `_verify_relay_cloud.js`（受限见 §7.3），三者须 MUTATION_OK / GATE GREEN / 退出码 0【文档原文：补正 1；此处为**实施规格要求**，非本轮实测结果】。

按 stage2-acq #140 建议拆三档，**「已知必跑」不得无条件平铺**（否则规格会授权工程师做违规动作）【文档原文：stage2-acq #140】：

| 档 | 契约点 / 脚本 | 性质 |
|---|---|---|
| **A 可直接复跑（本地隔离，真·必跑）** | `p2_02_acq_relay` → `_verify_p2_02_acq_relay.js`（PORT 8799）、`p1_04_notification_store` → `_verify_p1_04_notification.js`（8801/8802） | `mkdtemp` 隔离临时目录 + `RELAY_CLOUD_ENABLED=false` 的纯本地 relay，零生产云写，**可直接跑**【代码实证：`:91-94` / `:53-55`】 |
| **B 需授权 + 备份方可跑** | `relay_cloud_store` → `_verify_relay_cloud.js` | 打真实 lrDReX 且 `:96-102` 整表 DELETE，**铁律下不可运行**；若要求其 PASS，须主理人显式授权 + 先备份三表【代码实证：§7.2】 |
| **C 本轮禁跑（门禁整跑，技术纪律）** | `fhes_release_gate.js` 整跑（`G:76-81` 无条件分派 18 点） | 会触发 A/B 档及 `sep01_live_proof` / `p1_03_cloud_probe` 的真实云写；**本轮不整跑**（§7.3 已裁定，非待裁决）【文档原文：team-lead 最终定稿指令】 |

### §7.6 变红风险精确定位（规格）【代码实证 + 文档原文：补正 1 / stage2-acq #140】

- `p2_02_acq_relay`：**不会**变红（前提：不破坏 server.js 语法、不删 `/api/events`·`/api/acq` 字符串、不改 `aggregateAcq` 函数体）。断言仅 `_verify_p2_02_acq_relay.js:62` vm 抽取 `aggregateAcq` 纯函数、`:82-84` 路由字符串存在性、`:107-110` HTTP 集成固定计数；脚本内 Grep `redeem|productcode|used_count` **0 命中**（本稿复核）。
- `p1_04_notification_store`：**不会**变红（同前提 + 不改写 `DB.notifications[nid] = nrow;`）。`:101-104` 路由字符串、`:110-122` 突变替换与 redeem 无关；0 命中（本稿复核）。
- `relay_cloud_store`：**最敏感**。`_verify_relay_cloud.js:86-88` B1 `url === '/api/productcode/redeem'`、B2 `used_count = _used + 1`、B3 `pUpsert('redeems'` 为 `indexOf` 存在性断言：仅在成功分支**追加**代码 → 不变红；若**重构/替换** `used_count = _used + 1` 或 `pUpsert('redeems'` 字面量 → B2/B3 转 false → **FAIL 变红**。另有 `:92 events.length===3` 依赖云库存量恰好 3 行。
- **三者共同变红风险**：新增代码引入语法错误 → 隔离脚本 `spawn` 的是**当前** `server.js`（`_verify_p1_04_notification.js:55` / `_verify_p2_02_acq_relay.js:94`），起不来即集成失败。
- 实施前门禁条件摘要【文档原文：stage2-acq #140】：① 门禁运行方式已裁定（本轮不整跑，§7.3）；② 最小必跑 = 两个隔离脚本 + `relay_cloud_store`（受限）；③ 客户端 6 副本与 `src/consultant/app.js` 零改动是硬前提，重建顾问端须刷锁（§7.9）；④ `aggregateAcq`(`server.js:98-125`)、`/api/events`(`:266-281`)、`/api/acq`(`:182-187`)、通知三路由不得被重构删除，新增代码不得引入语法错误；⑤ 部署须主理人当轮显式授权。

### §7.7 变异模板与脚本名（规格）

见 §6.1（模板引用修正）；新增契约点沿用 `contract_points.json` 现有 `type=scriptPass + required=true + cmd` schema、配变异脚本证非假绿；门禁按 `pt.cmd` 原样 `execSync`（`G:58`），**不要在 `fhes_release_gate.js` 里硬编码脚本名**。【文档原文：补正 1 / stage2-acq #140】

### §7.8 待核验风险【推断·待只读核验】

历史多次整跑可能已清空 `fhes_relay_events`；**C5 档 A 的历史数据价值需重新核验**。【文档原文：补正 1；已同步写入 §4 C5】

### §7.9 「已知不动」清单、语义澄清与顾问端重建新条件（补正 1 条目 10 + stage2-acq #140）

**「已知不动」完整 15 项**【文档原文：stage2-acq #140；`contract_points.json:4-154` 共 18 点，17 required / 1 warn-only】：
- 原 9 项：`consultant_md5_lock`、sku 指纹、V5.0.27 四戳、资产闸、CRLF、6/4 副本字节等价、`sep01_live_proof`、`p1_03_mutation_guard`、`p2_02_attr_inject`。
- 补 6 项遗漏（均「完全不动」）：`preflight_local133`、`wypool_equiv`、`cloud_separation`、`fhes_events_schema`、`webclient_slot_ready`、`p1_03_cloud_probe`（`required=false`，warn-only）。
- 前提均为**客户端 HTML 与顾问端 `app.js` 零改动**。

**语义澄清**【文档原文：stage2-acq #140】：`sep01_live_proof` 的**断言面**不受 server.js 改动影响，但门禁整跑时它**仍会被 `execSync` 执行并发真实云写**（§7.2）——「不动」指断言无需变更，**不是「脚本不会被执行」**。

**新条件（C5 补充 · 务必并入）**【文档原文：补正 1 条目 10 + stage2-acq #140；代码实证：本稿复核】：`consultant_md5_lock` 的「不动」以**顾问端零改动**为前提。实测 `publish-advisor/index.html` 与 `publish-consultant/fhes-consultant-platform.html` **字节全等**（同为 `<TOKEN_REDACTED>` / 947,494B；前者 `:6` `<title>FHES顾问统一管理平台</title>`）。若**将来**档 B 需重建顾问端（改 `src/consultant/app.js` → 重生 `publish-advisor/index.html`），除副本同步 / minify / 门禁复跑外，**必须同步刷新 `contract_points.json:54` 的 `consultant_md5_lock.expectMd5` 并保持两副本字节全等**，否则该 required 点立即转红。**本轮不做档 B**，此条列为未来扩展注意事项。

---

## §8 C1/D1 设计规格侧判据（补正 3 · 定稿）

> 权威定稿《FHES_P0-02_配置中心与规则热更新设计方案_V1.0.md》：15,025B / 219 行（本稿 `wc -c`=15025、`wc -l`=218、Read 末行 L219 有内容，因末行无换行符；按文本行计 219 行）【代码实证】。

### §8.1 设计侧结论【文档原文：补正 3 + 代码实证坐标】

- **五域键（§3.1 L78-86）**：`FHES_ALGO_CFG.tempW`（`:80`）/ `weights`（`:81`）、`FHES_PUSH_CFG`（`:82`）、`FHES_PRICE_CFG`（`:83`，D1 折扣载体）、`FHES_REPORT_CFG`（`:84`，文案热更载体）；`:86` 要求 PRICE / REPORT 与 P0-03、P1-02 写入方对齐键族。
- **schema（§3.6 `:128`）**：`{id, kind:'config', cfg:{...}, ver, at, who}`；`ver` 自增、`last-write-wins`、`RULE_LOG` 记 who/at/key/from→to（`:96`）；复用 submit 表、**无独立配置表**（§4.3 `:163-174`，`:174`「无独立配置表」）。
- **方案 B 明确否决独立配置端点**：§3.2 `:90`「⛔ 不新增独立 `/api/cfg` 端点」、`:98`「服务端改动范围＝零」；裁决文档 `FHES_P0-02_配置中心方案裁决与规则_V20261103.md:19`「本轮（P0-02 硬前置范围）不新增独立 `/api/cfg` 端点，采用「方案 B：复用 submit 通道 + 修正读取侧为 `GET /api/all`」」；写 `POST /api/submit/FHES_<DOMAIN>_CFG`、读 `GET /api/all`，`globalSync` 约 2.5s 生效「改配不发布」（设计 §0 `:14`）。→ **「无 `/api/config`」不是差距，恰是设计所要求**，不得当作 C1/D1 阻塞理由【文档原文：补正 3】。
- **灰度 / 回滚（§3.5 `:121-123`）**：按用户比例 / 白名单、`FHES_ALGO_SEG` 分群键、一键回退上一 `ver`、已生成报告不追溯重算。
- **设计 §5 `:191` 自述**：方案 B 运行时逻辑 V4.6 已落地，`RULE_LOG` 是**唯一待落地项**（B2 恰好只补这一块，见 §2.1 (a)）。
- **订阅层在两份 P0-02 文档中 0 命中**，配置被定义为「与用户业务记录无关」（§3.6 `:127`），全库**无「订阅层就绪」判据定义**，是从未被定义 / 建模的裸依赖词【文档原文：补正 3】；**但代码侧实证「未上线」**：`pay/pay-server.js:3/5/16`（P0-03 脚手架、订单为内存 Map 重启即丢）、`C:6340`（明示 P0-03 未上线、只留契约点）、会员到期为本地 `fm.group.expires`（`C:6329`/`:6338`/`:6344`）【代码实证：本稿复核，详见 §4.6】。
- **C1 MVP 边界**（`FHES_后续方案上线就绪度评估与落地设计_V1.0.md` §4.1.2 `:76-78`）：配置中心控制台 + 订单/会员查看（只读）+ 基础数据看板（复用 P1-03 报表）；不含营销自动化 / 复杂权限矩阵；**服务端形态（独立端 / 内嵌）文档未指定，标未取证**【文档原文：补正 3】。
- **§2 二义性拆行**已并入 §2.1：(a) 算法参数下发通道 / (b) 运营级配置中心；**B2 闭环 ≠ C1/D1 配置基座就绪**。

### §8.2 C1/D1 开工条件判据【文档原文：补正 4 + 补正 3】

- 代码侧补充事实见 §4.6：仅 `FHES_ALGO_CFG` 落地；`FHES_PRICE_CFG/PUSH_CFG/REPORT_CFG`、`kind:'config'`、config schema、灰度/开关 0 命中；订阅层代码实证未上线；`R:333-336` 不校验价格/折扣；C1/D1/D2 同一依赖簇（共同硬阻塞＝P1-02 运营后台 / P0-02 价格键族+config schema / P0-03 订阅层，三者代码侧均未落地）。
- **设计侧结论**：C1、D1 **均不具备开工条件**；D1 三重落空（无配置载体、无订阅层、无折扣需求），定性为「配置中心热更能力的预研 / 键族预留」而非可排期功能【文档原文：补正 4】。

---

## §9 待主理人裁决（6 项）

> 「门禁运行方式」已按铁律裁定为「本轮不整跑发布闸」，**从待裁决降为技术纪律**，改列 §7.3 与 §10【文档原文：team-lead 最终定稿指令】。本节只保留 6 项。

①「阶段二」采用哪套编号；②VISIT12 全局码额度串户/越权核销是否单列**现行线上 hotfix**；③是否接受依赖 RLS `USING(true)` 全放开做 relay 直写 `fhes_visits`、A2 收紧是否同轮；④P0-02 验收口径取「算法参数规则热更」还是「运营级配置中心」（**设计侧 + 代码侧双证**；按 §2.1 / §8.1 的 (a)/(b) 二义性表述：(a) 算法参数下发通道（V4.6 已通、B2 只对应 RULE_LOG）vs (b) 运营级配置中心（PRICE/PUSH/REPORT 键族 + 折扣/时效 + 订阅层 + 管理后台，归 P1-02 / 本轮不做））；⑤是否解封 PRD-002 S2-3「本轮不设折扣」；⑥C2 通道选型 / 是否允许真实发送 / 日限额口径（现 Q-01~Q-05 无入口）。【文档原文：主理人给定 + 补正 3/5；`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:102-106`】

并注明：已失效 Q-01（B1 闭环）/ Q-02（B2/B3 闭环）；仍开放 Q-03 分包架构 / Q-04 预付卡合规 / Q-05 A17 取证；C2 验收冲突已由改善升级计划 §3.2 L234 裁定收口；D2「绕过 C1」已由主理人选方案 B 批准，**口径偏离与待刷新文档清单**：`FHES_遗留问题与待处理清单_V1.0_2026-11-10.md:87`「D2 | …运营后台就绪后接「礼盒购买成功 → 自动派发巡访计划」事件」、`FHES_改善升级计划_V1.0.docx` §3.2 D2 行（docx 提取段 :247-251「依赖 C1（P1-02 运营后台）｜未授权」）、`FHES_B2_ruleCfgSummary可读性增强_实施对账底稿_V1.0_2026-11-10.md:159`「长期挂起项（非本轮范围）…P1-02 发码自动触发」；另 docx §6 备注 3「不阻塞当前使用」（:330）与阶段二出口判据（:252）逐字见 §1.2【文档原文：双出处，docx + 巡访 PRD L55/L178 并存等价】。

---

## §10 授权边界

主理人已选定**方案 B**；改善升级计划 §3.2 表中 5 项授权状态**全部「未授权」**【文档原文：`FHES_改善升级计划_V1.0.docx` §3.2 表 C1/C2/C5/D1/D2 五行末列均为「未授权」；docx 提取段 :231/:236/:241/:246/:251 附近】；方案 B 仅批准实施范围。**本 V1.1 定稿后即为工程师实现的唯一规格依据**；管线：权威对账底稿 → 工程师实现 → QA 变异验证 → 主理人**另轮当轮显式授权部署** → 线上取证（带 `?sharecode=VKBTMFSNEY`）。【文档原文 + 规格】

**门禁运行方式技术纪律（从 §9 移入）**：**本轮不整跑发布闸**；若整跑须主理人当轮显式授权 + 先备份 `fhes_relay_events`/`fhes_relay_store`/`fhes_events` + 容忍归因历史被清空（详见 §7.3）。【文档原文：team-lead 最终定稿指令】

**历史口径如实注明**：「发布闸 18/18 GREEN」是在**含真实云写副作用**的前提下取得的（见 §7.1–§7.3），**不得把「整跑」当作无副作用的常规验证手段**。【文档原文：补正 6】

部署铁律 7 条（逐条写入，均为后续实施轮须遵守的规格）：
1. 授权闸：主理人另轮当轮显式授权方可部署。
2. 资产闸 1,850,000B。
3. 四戳版本互锁禁 -refactor。
4. 6+3 副本字节全等 CRLF 纯。
5. 禁改 fhes-data.*.js 与 `color:#94A3B8`。
6. 每次改造刷新 4 处门禁常量。
7. 真实 Chromium 探针须 page.route 拦截 fhes_visits 与 redeem 写请求本地 fulfill、零真实写云库零产品码消耗。

声明（原条件句逐字保留）：本稿在 §7/§8 两路补充并入并升 V1.1 前，**不构成工程师实现的授权依据**。【文档原文：主理人给定】**状态补注**：本 V1.1 已并入 §7/§8 两路补充、已升版，定稿后即为工程师实现的唯一规格依据；但 §3.2 表 5 项授权状态仍全部「未授权」，**部署须主理人另轮当轮显式授权**。【文档原文：team-lead 最终定稿指令】
