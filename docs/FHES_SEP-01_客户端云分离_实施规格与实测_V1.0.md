# FHES SEP-01 客户端与顾问端云分离 · 实施规格与实测报告 V1.0

> 状态：✅ **已部署上线**（2026-11-05，主理人当轮显式授权）· 线上取证 21/21 GREEN · 分享链接 https://xunyibao-family-health.app.workbuddy.host/
> 真源根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 主理人诉求（原话）：「以前的客户端和顾问端是分离的，很好用，现在急需分离开，否则云端数据不够用就没法弄了。」

---

## 0. 术语统一（先行声明，避免历史错标继续扩散）

历史上 V4.14 设计文档、`.genie`、P1-03 文档、云端注册名对两朵云的称呼互相矛盾。本文及后续规格**按应用身份 + 部署域名**统一，不再沿用任何一方的旧标签：

| 代号 | applicationId | 部署域名 | 云端注册名（历史错标） | `.genie` localDir | 角色定位 |
|---|---|---|---|---|---|
| **6QA9X** | `wbapp_6QA9X2U5Kqo9y3DJ62Ehxf` | `xunyibao-family-health.app.workbuddy.host` | 「询易宝顾问端」❌ | `web-client`（`index.html`） | **客户端／家庭端云**（本期目标） |
| **VAhX** | `wbapp_VAhXk7Nuqz6prLX5suS0Vq` | `xunyibao-consultant-99353.app.workbuddy.host` | 「询易宝（个人版）」❌ | `publish-personal`（`index.html`） | **顾问端云**（本期不动） |

云端注册名与 `.genie` 名正好相反，属历史错标；`publishableKey` 按 applicationId 绑定，与显示名无关，故**不影响工程判断**。P1-03 文档 §文档状态中「健康顾问端云库 6QA9X」一句应读作「健康客户端云库 6QA9X」，已在 §7 勘误。

---

## 1. 根因：为什么「分离」能解决云端数据不够用

| 项 | 实测结论 | 证据 |
|---|---|---|
| 两朵云计费状态 | VAhX `credits_exhausted`（额度耗尽）；6QA9X `normal` | `workbuddy_cloud_service inspect` |
| VAhX MCP 管理通道 | 全部 `401 ACCESS_TOKEN_INVALID` | `list_tables` / `exec_sql` 多次复现 |
| VAhX 前端 SDK 通道 | `DATABASE_RESOURCE_ISOLATED` | `_probe_crosscloud.js` T4 |
| 现状代码 | 客户端 `fhesCloud()`（真源 @16297）与顾问端 `fhesCloudCons()`（app.js @9807）**都绑 VAhX key** | 真源读取 |
| 现状部署 | 客户端真身 `publish-personal/family.html` 与顾问端 `index.html` **同域共槽**；`web-client/index.html` 仅 473B 跳转壳，跳回 VAhX 域 | 目录盘点 |
| 历史设计 | V4.14 曾设计双云独立，但因 `publishableKey` 的 **exact Origin 约束**做了「同源化」妥协，双端业务全堆在 VAhX 单域名 | `publish-client-v412/index.html:28` 注释原文：「同源化：家庭端页面已并入顾问端应用域名，避免云端凭证 Origin 跨域拦截」 |

**结论**：客户端所有写操作（`quick_life_results` / `profiles` / `fhes_events` / 题库覆盖）都打进已耗尽的 VAhX，故「数据写不进去」。把客户端迁到配额正常的 6QA9X 即可根治；顾问端本期按主理人决策不动。

---

## 2. 决定性实测：五组真实网络探针

新建 `E:/…/数据包/_probe_crosscloud.js`（vm 加载包根 `workbuddy-cloud-sdk.js`，注入 `Origin`/`Referer` 模拟浏览器，真实走网络，只读 SELECT，30s 看门狗）。

| 探针 | Origin | endpoint + key | 结果 |
|---|---|---|---|
| T1 目标域原生 | `family-health` | 6QA9X + 6QA9X | ✅ SELECT 成功 |
| T2 顾问域跨云 | `consultant-99353` | 6QA9X + 6QA9X | ❌ `access_denied: the request origin is not allowed for this client` |
| T3 无 Origin 对照 | 无（Node 直连） | 6QA9X + 6QA9X | ✅ 成功 → 证明网关**只在浏览器带 Origin 时**校验 |
| T4 VAhX 原生 | `consultant-99353` | VAhX + VAhX | ❌ `DATABASE_RESOURCE_ISOLATED` |
| T5 VAhX 存量读取 | — | — | 因 T4 失败跳过 |

**两条硬约束（直接改变方案）**：
1. **跨应用直读不可行**（T2）。故原先设想的「顾问端留 VAhX、跨云只读 6QA9X」在浏览器里被 exact Origin 拒绝 → 主理人改选「本期顾问端读取降级、二期同源 iframe 读代理」。
2. **VAhX 双通道全断**（T4 + MCP 401）。故「把 VAhX 存量数据迁到 6QA9X」**当前不可能**，任何通道都取不回 → 如实列为遗留风险，不伪造迁移成功。

> 补充机制发现：网关按 `publishableKey` 判定应用身份，`endpoint` 只是反向代理域名（T3 与变异 M1 共同印证）。因此配置必须 **endpoint + key 成对**，`_verify_fhes_events_schema.js` 已补配对断言。

### 2.1 relay 第三通道（已排除「零改动复用」）

`API_BASE = https://<TOKEN_REDACTED>.app.workbuddy.link` 实测存活（`GET /api/all` 200，约 561KB，4 种 Origin 全放行），但：
- 顾问端「我的客户快测／共享码查阅／家道六维」三条路径**绑死 `cl.database.from()`**，完全不读 relay；
- relay `submits` 缺 `consultant_id` / `customer_key` / `test_id` 等维度，无法直接投影。

故本期不能靠 relay 消除降级。但 relay 给二期提供了一条**比 iframe 更轻**的候选路径（改顾问端读 relay + 客户端双写 relay），已记入 §6 备查。

---

## 3. 主理人决策（AskUserQuestion 两项，均选推荐）

| 决策项 | 选择 |
|---|---|
| 分离架构 | **① 客户端独立 6QA9X**：改绑 + 真身部署到 family-health 域 + 6QA9X 建齐缺失表；顾问端暂留 VAhX；「我的客户／共享码」读取本期降级，二期同源 iframe 读代理恢复 |
| VAhX 配额 | **先不动 VAhX**：恢复额度属平台计费动作，由主理人侧处理；本期专注让客户端可用，顾问端写入可能失败明确记入风险 |

**被实测推翻的原第 3 项决策**：「顾问端跨云只读 + 迁存量」——两项均不可行（见 §2），已回报主理人并重新拍板。

---

## 4. 落地实现

### 4.1 云端：6QA9X 建齐客户端依赖表

改绑前 6QA9X 仅有 `public.fhes_events` 一张表。按真实写入 `rec` 与设计文档 DDL 反推，用 `migrate` 单句逐条建 5 张表 + 两道门（GRANT → RLS）：

| 表 | 列 | 用途 |
|---|---|---|
| `quick_life_results` | `id,test_id,test_name,score,tier,owner_id,customer_key,customer_name,consultant_id,ans,flags,sys,action,created_at` | 快测/趋势/周自查/行为埋点写入与自读 |
| `profiles` | `id,role,phone,consultant_code,bound_consultant_id,created_at,updated_at` | 云端账户、客户绑定顾问 |
| `fhes_data_overrides` | `module,content,version,updated_at,operator` | 题库覆盖层（客户端只读） |
| `fhes_data_override_history` | `id,module,content,version,action,operator,updated_at` | 覆盖层留痕 |
| `fhes_fbin_deep_bank` | `id,kind,map,ver,bank_version,at,created_at` | 深度创业题库；**`bank_version`/`ver` 双列兼容**（真源 `order('bank_version')` 与设计文档 `ver` 冲突） |
| `fhes_events`（已存在） | `id,code,t,uid_hash,payload,sys,created_at` | P1-03 埋点双写 |

**RLS 关键决策**：客户端写入的 `owner_id` 是登录 uid **或** `'share_'+共享码`，且 `qtAcctBind()` 需按 `consultant_code` **查别人的 profile**。故不能用 `owner_id = auth.uid()` 严格策略，一律沿用既有 `fhes_events` 的宽松范式（`USING(true)` / `WITH CHECK(true)`，GRANT 到 `authenticated, anon`），否则绑定顾问与共享码写入会静默失效。共 10 条策略。

**端到端实证** `_probe_6qa9x_roundtrip.js`（目标域 Origin + 真 SDK）：

| 表 | 验证内容 | 结果 |
|---|---|---|
| `quick_life_results` | 复刻 `cloudRecSync` 完整 rec → insert → select，`score/ans/flags` 往返 | ✅ |
| `profiles` | 顾问/客户 upsert → 绑定 update → **按 consultant_code 跨用户查** → 读回绑定 | ✅ |
| `fhes_data_overrides` | insert → `select('module,content')` | ✅ |
| `fhes_events` | insert → `select('code,payload')` | ✅ |
| `fhes_fbin_deep_bank` | 灌入 136 题 seed → `select('*').order('bank_version')` 读回 | ✅ 136 题 |

**5/5 全绿**。探针行已全部清理，仅保留 136 题真实种子（`quick_life_results/profiles/fhes_data_overrides/fhes_events` 均 count=0，`fhes_fbin_deep_bank` count=1）。

### 4.2 本地：按域名自适应改绑（而非硬改 key）

**为什么不用硬改**：铁律要求「改真源必即同步四副本 + 重生 min 部署件」，而 `publish-personal/family.html` 当前线上跑在 VAhX 域。若硬改成 6QA9X key，exact Origin 会立刻拒绝（T2）→ 部署授权尚未拿到，线上先静默炸掉。

**实现**（`_apply_cloud_sep.py`，二进制改写保 CRLF；真源 `fhesCloud()` @16297）：

```
FHES_CLOUD_SEP_V1：
  hostname 含 xunyibao-family-health → 6QA9X（目标态，配额正常）
  其余域（含当前线上 VAhX 域、本地 file://）→ VAhX（现状，零回归）
```

- 不新增**顶层全局 var**（避免 vm smoke 按函数名抽取时 ReferenceError），仅函数内 `_h/_sep/_cfg`；
- 顾问端 `src/consultant/app.js` 的 `fhesCloudCons()` **本期完全不动**；
- 版本戳保持 `V5.0.25`（纯配置改绑，不触发发版；四戳纯版本串互锁不被破坏）；
- 真源备份 `publish-client-v412/fhes-workspace.html.bak_pre_cloudsep`。

**四副本同步结果**（二进制 `copy2` + `_minify_css_only.js` 重生）：

| 文件 | 字节 | md5 | CRLF |
|---|---|---|---|
| `publish-client-v412/fhes-workspace.html`（真源） | 1,752,537 | `e3132e1a` | 纯（pure_LF=0） |
| 包根 `fhes-workspace.html` | 1,752,537 | `e3132e1a` | 纯 |
| `publish-client/fhes-workspace.html` | 1,752,537 | `e3132e1a` | 纯 |
| `publish-personal/family.html`（min 部署件） | 1,734,950 | `e9b93dac` | 纯 |

资产闸 1,750,000B → **余量 15,050B** ✅

---

## 5. 门禁与变异验证（防「改绿」）

| 门禁 | 结果 |
|---|---|
| `_verify_cloud_sep.js`（新增，29 条强断言） | **29/29 PASS** |
| `_verify_cloud_sep_mutation.py`（6 组变异） | **MUTATION_OK**，全捕获 |
| `_preflight_local133.js V5.0.25` | **65/65 ALL PASS** |
| `_verify_online_v506.js` LOCAL | **402/402 PASS** |
| `_verify_wypool_equiv.js` | **11/11 PASS** |
| `_pw_r9_rolenav.js` | **29/29 ALL PASS** |
| `fhes_release_gate.js` | **GREEN：10 PASS / 0 FAIL / 0 WARN** |

`_verify_cloud_sep.js` 不靠「字符串存在即通过」：vm 真实抽取并调用 `fhesCloud()`，桩掉 `createWorkBuddyCloud` 捕获实参，两种 hostname 各跑一次，断言 endpoint/key 走向与配对、真 SDK 可构造、四副本等价、CRLF、资产闸、顾问端未被动。

**变异明细**：

| 变异 | 抓红数 | 关键命中 |
|---|---|---|
| M1 抹掉 6QA9X key | 4 | ③⑬ 目标云 key、副本等价 |
| M2 破坏分支条件（恒 false） | 6 | ⑥⑫⑬⑯ 目标域走向与分离性 |
| M3 两分支同值 | 5 | ⑯ 证明分离非装饰 |
| M4 顾问端改绑 6QA9X | 1 | ㉗ 顾问端本期不动 |
| M5 部署件退回旧版 | 1 | ㉕ 部署件含目标云配置 |
| M6 真源注入纯 LF | 3 | ㉒ CRLF 铁律 |

### 5.1 P1-03 契约点转正（意外正向联动）

`fhes_events_schema` 契约点从真源**动态抽取**云端配置。改绑后目标云变 6QA9X，而 P1-03 的 `fhes_events` 表本就建在 6QA9X → 契约点由 `DATABASE_RESOURCE_ISOLATED` 的 **WARN 转 PASS**，埋点双写的目标表与客户端目标云终于对齐。已升 `required:true`，并补 `_verify_events_schema_mutation.py`。

首轮变异 **M1 漏检**（只把 endpoint 改回 VAhX 域、key 仍是 6QA9X → 仍 PASS）。诊断结论：网关按 key 判应用、endpoint 只是代理域名，而 `grabConfig()` 用两条独立正则、不做配对校验。**修的是断言不是删变异**：补 `EXPECTED_ENDPOINT` + `EXPECTED_PK_PREFIX` 配对断言；并新增 M5（配置全对、只把查询列改成不存在的列）证明脚本真查云端。重跑 **MUTATION_OK**，M5 拿到云端 `DATABASE_42703 column fhes_events.__sep_mutant_col__ does not exist`。

---

## 6. 遗留风险与二期路线（不隐瞒）

| # | 风险／欠账 | 影响 | 建议 |
|---|---|---|---|
| R1 | **VAhX `credits_exhausted` 未处理** | 顾问端登录 OTP、`profiles` upsert、配置下发仍写 VAhX → 静默失败 | 主理人侧恢复计费额度（平台动作，agent 不代劳） |
| R2 | **存量数据不可迁** | VAhX 双通道全断，历史 `quick_life_results` / `profiles` 取不回，6QA9X 是干净新库 | 额度恢复后再迁；或接受从零开始。禁止伪造迁移成功 |
| R3 | **顾问端读取本期降级** | 「我的客户快测／共享码查阅／家道六维」看不到客户端新数据 | 二期三选一：① 同源 iframe 读代理（6QA9X 放只读页 + postMessage）；② 改顾问端读 relay（比 iframe 更轻，已实测 relay 存活）；③ 共享码导出/导入兜底 |
| R4 | **换域后 localStorage 不跟随**（browser 按 origin 隔离 localStorage，跨域不共享） | 旧域（consultant-99353）本地数据留在原处，新域（family-health）读不到 | **已量化受影响键**：`fhes_qt_share_v1`（共享码，新域会生成新码 → 旧共享码查不到历史）、`wb_fhes_cloud_pending`（待发队列，队列中的记录随旧域留存）、`wb_fhes_cloud_hist`、`wb_fhes_sync_state`、`u_<uid>_ev_buf`（埋点缓冲）、`wb_fhes_pain_*`、`fhes_sku_gate`、`fhes_product_master`、`fhes_track_off`。**登录态 `FHES_ACCT` 存于 `window` 对象（内存）而非 localStorage**，刷新即失 → 老客户需重新登录（新域新账号体系，OTP 走同一 `oauthRelayBaseUrl`，不影响）。建议部署时给一次「老共享码沿用」引导或明确告知重新登录 |
| R5 | **`profiles` 双云断裂** | 顾问身份写 VAhX、客户在 6QA9X 按 `consultant_code` 查 → 绑定顾问失效 | 二期在 6QA9X 侧平台 SQL 预置顾问码表，或顾问端身份双写 |
| R6 | ~~`web-client/` 缺同源资产~~ | **已闭环（2026-11-05）**：5 个同源资产 + 真身 + 同源入口全部就位，并有槽位门禁（26 条）+ 8 组变异守护 | 见 §7.1／§7.3 |
| R7 | 云端注册名 / `.genie` / P1-03 文档历史错标 | 易误判云归属 | 已按 §0 统一；建议后续平台侧改名（非必需） |
| R8 | 旧 `_verify_online125/126/127.js` 断言「客户端线上根 = 本地 `web-client/index.html` md5 一致」 | 入口语义已变（根=同源壳，真身在 `/family.html`），这三个脚本若用于取证会误报 | **不在现行门禁链**（总闸只引用 4 个 scriptPass 契约点）；部署后若要用它们取证，须先更新断言口径 |

---

## 7. 部署完成 + 线上取证（2026-11-05 经主理人当轮显式授权执行）

铁律：所有部署必须经主理人当轮授权、不跨轮。**本节部署已获主理人当轮授权并已执行完毕。**

### 7.1 槽位准备状态（纯本地，先于部署完成）

`web-client/`（6QA9X = 客户端云槽位）已从「473B 跨域跳转壳」改造为**可部署真身**：

| 文件 | 状态 | 字节 / 指纹 |
|---|---|---|
| `web-client/index.html` | **改为同源跳转** `./family.html`（487 B，CRLF 纯） | 旧跨域壳备份于包根 `_bak_webclient_index_redirectshell_20261105.html`（**刻意放包根**，避免随部署上线） |
| `web-client/family.html` | 客户端真身 min 件（与 `publish-personal/family.html` **字节一致**） | `e9b93dac` / 1,734,950 B（资产闸余量 15,050 B） |
| `workbuddy-cloud-sdk.js` | 复制，md5 与 `publish-personal/` 对齐 | `c52b7ce1` / 71,891 B |
| `fhes-data.28a5157fbb2c.js` | 复制，**禁改资产指纹未漂移** | `bd0d5f9e` / 353,088 B |
| `fhes-rs-framework.e997d3503072.js` | 复制，md5 对齐 | `055ca7cc` / 24,644 B |
| `fhes-rx-shelf.7c4e1a9b3f2d.js` | 复制，md5 对齐 | `16885541` / 9,231 B |
| `fbin_deep_bank.seed.json` | 复制（136 题种子，取 `publish-personal/` 最新版） | `0b1918a8` / 27,531 B |

> **为什么入口保留薄跳转而不是直接把真身当 `index.html`**：客户端历史访问路径是 `/family.html`，且 `index.html` 作为槽位入口（`.genie` `entryHtml=index.html`）需要存在。改成**同源**跳转（`./family.html`）后，页面仍落在 family-health 域内 → 触发 `fhesCloud()` 的 6QA9X 分支；同时旧路径 `/family.html` 语义不变。

### 7.2 部署前预演（用「槽位里真正要上线的字节」真实跑通）

`_preview_6qa9x_deploy.js`：**7/7 PASS · PREVIEW=GREEN**

- 输入 = `web-client/family.html`（槽位实际字节，非真源）、`location.hostname = xunyibao-family-health.app.workbuddy.host`、真实 SDK + 真实网络（浏览器自动带 `Origin` 头，触发 exact Origin match）；
- 断言 `fhesCloud()` 抽出的**槽位真身**确实绑定 6QA9X（`wbpk_6QA9X…`），并完成真实 **INSERT → SELECT → DELETE** round-trip；
- 预演行已清理（`preview_left=0`），6QA9X 各表仅存预期内容（`fbin_total=1` = 136 题种子）。

> 意义：把「上线后才发现 Origin 拦截 / 42501 静默失败」的风险**前置到部署前**，结论是**槽位真身可真实绑定 6QA9X 并读写**。

### 7.3 ✅ 部署已执行（2026-11-05，主理人当轮授权）

| 项 | 值 |
|---|---|
| 目标应用 | **6QA9X** = `wbapp_6QA9X2U5Kqo9y3DJ62Ehxf`（客户端云） |
| 部署目录 | `web-client/`（`.genie` `localDir=web-client`，`entryHtml=index.html`，`language=static`） |
| `domainPrefix` | `xunyibao-family-health` —— **必须与保留域名一致**；改了 exact Origin 就对不上、客户端会静默失败 |
| shareLink | **https://xunyibao-family-health.app.workbuddy.host/** |
| 部署返回 | `verified: true`，`sandboxId=<TOKEN_REDACTED>` |
| **顾问端 VAhX 槽位** | **未动**（按主理人「先不动 VAhX」）—— 线上实测 `index.html` md5 `971955be` 与本地一致、`family.html` 仍是旧字节 `8a4ae694` → 零回归 |

### 7.4 ✅ 线上取证 21/21 · LIVE_PROOF=GREEN（`_verify_online_sep01.js`，已升契约点 `sep01_live_proof`）

不只信部署工具的 `verified` 标记，而是**直连生产环境复验**：

- 线上 `family.html` **200**，md5 `e9b93dac` == 槽位真身 == `publish-personal/family.html`（三方一致）；
- 线上入口 **200**、487 B、**同源** `./family.html`、**无顾问域残留**（不再跨域回落）；
- 线上真身含 `location.hostname` 自适应判定 + family-health 域判定 + **6QA9X key** + VAhX 兜底分支；
- 线上 **5 个同源资产全部 200 且 md5 对齐**（含禁改 `fhes-data` `bd0d5f9e`）；
- **真实线上 Origin（`https://xunyibao-family-health.app.workbuddy.host`）下 INSERT → SELECT → DELETE 走通 6QA9X** —— 这是 exact Origin 最严苛的验证点，此前跨域必被 `access_denied` 拒绝；
- 取证行自动清理（`probe_left=0`），6QA9X 库仅留 136 题种子。

### 7.5 槽位门禁（已进契约点，required）

`_verify_webclient_slot.js`：**26/26 PASS**（契约点 `webclient_slot_ready`）
覆盖：真身与 `publish-personal/family.html` 字节一致 · 入口同源且无顾问域残留 · 真身含 hostname 自适应绑定且 6QA9X key 位于 family-health 判定之后（分支未错位）· 5 个同源资产 md5 对齐（含禁改资产指纹）· CRLF 纯 · 资产闸 · 槽位无多余文件（备份/临时文件不得随部署上线）。

变异测试 `_verify_webclient_slot_mutation.py`：**MUTATION_OK**（基线 26/26 + 8 组变异全捕获）
M1 入口回退跨域壳 → 3 红 · M2 删同源指向 → 2 红 · M3 真身字节漂移 → 2 红 · M4 篡改 6QA9X key → 1 红 · M5 删 seed 资产 → 1 红 · M6 塞入备份文件 → 1 红 · M7 CRLF 污染 → 2 红 · M8 禁改资产篡改 → 2 红。

### 7.6 后续可选项（不影响本次交付）

`publish-client-v412/index.html` / `publish-client/index.html` 两个跳转壳仍跳顾问域 —— **这两个目录不在任何 `.genie` 槽位内**，不参与部署，故保持原样即正确；若将来要作为备用发布位使用，需改指向 family-health 域。

> P1-03 文档勘误：其「云端阻断」段中「健康顾问端云库 6QA9X」应读作「健康**客户端**云库 6QA9X」；「推荐路径：恢复 VAhX 额度 → 在 VAhX 建 fhes_events 表」已被 SEP-01 取代——客户端改绑 6QA9X 后，既有双写直接端到端生效，无需再等 VAhX 恢复、也无需在 VAhX 重建表。契约点已由 warn-only 转 `required:true` 且 PASS。

---

## 8. 本轮产物清单

| 类型 | 文件 |
|---|---|
| 实测探针 | `_probe_crosscloud.js`、`_probe_6qa9x_roundtrip.js` |
| 实施脚本 | `_apply_cloud_sep.py` |
| 门禁 | `_verify_cloud_sep.js` + `_verify_cloud_sep_mutation.py`；`_verify_fhes_events_schema.js`（勘误+配对断言）+ `_verify_events_schema_mutation.py` |
| 槽位门禁 | `_verify_webclient_slot.js`（26 条）+ `_verify_webclient_slot_mutation.py`（8 组变异） |
| 部署前预演 | `_preview_6qa9x_deploy.js`（槽位真身 + family-health 域 + 真实 SDK/网络 round-trip） |
| 配置 | `contract_points.json`（`cloud_separation` / `fhes_events_schema` / `webclient_slot_ready` 均 required） |
| 代码 | `publish-client-v412/fhes-workspace.html` + 包根/`publish-client/` 三副本 + `publish-personal/family.html` min 件 |
| 部署槽位 | `web-client/`：`index.html`（同源跳转 487 B）+ `family.html`（`e9b93dac`/1,734,950 B）+ 5 个同源资产 |
| **线上取证** | `_verify_online_sep01.js`（21 条，直连生产环境复验读写，契约点 `sep01_live_proof` required） |
| 备份 | `publish-client-v412/fhes-workspace.html.bak_pre_cloudsep`；`_bak_webclient_index_redirectshell_20261105.html`（包根） |
| 文档 | 本文 |

**已部署**：6QA9X（`web-client/` 槽位）—— shareLink **https://xunyibao-family-health.app.workbuddy.host/**（`verified: true`），线上取证 21/21 GREEN。

**未动**：顾问端 `src/consultant/app.js` / `fhes-consultant-platform.html` / `publish-personal/index.html`（线上 md5 `971955be` 与本地一致）；`fhes-data.28a5157fbb2c.js` 内容；VAhX 任何数据；顾问端 VAhX 槽位未重新部署（其 `family.html` 仍是旧字节 `8a4ae694` → 走 VAhX 兜底分支，零回归）。

> 旧 `_verify_online125/126/127.js` 断言「客户端线上根 = 本地 `web-client/index.html` md5 一致」——入口语义已变为「根是同源壳、真身在 `/family.html`」。这三个脚本**不在现行门禁链**（`fhes_release_gate.js` 只引用 4 个 scriptPass 契约点），本轮不改；部署后若要用它们取证，须先更新该断言口径。
