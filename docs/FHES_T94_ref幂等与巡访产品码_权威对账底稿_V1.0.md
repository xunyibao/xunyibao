# FHES T94 · #2 ref 幂等 + D-1 严格化 + #5 巡访产品码派发 · 权威对账底稿 V1.0

> ⚠️ **历史口径横幅 · V5.0.41 追认（2026-11-17）**：本文件记录 2026-11-09 当时状态，保留作历史留档。现行口径以 `docs/FHES_产品码与角色码模块_文档升版追认声明_V5.0.41_V1.0.md` 为准。注：**ref 幂等三不变量（挂码行内 / 不进匹配白名单 / 命中优先于状态检查）与 D-1 严格化仍为现行有效约束**；仅 V8 门禁版本戳（V5.0.27）与「固定巡访码派发」口径已被 D-4（2026-11-17 维持 A 单路径、砍固定码、一客户一码）取代。

| 项 | 内容 |
|---|---|
| 编号 | XYG-FW-T94-SPEC V1.0 |
| 日期 / 归属 | 2026-11-09 · 深圳市询祐阁管理顾问有限公司 |
| 授权 | 主理人 2026-11-09 当轮选择「#2 + #5 一并推进」（选项已明示：会真实写云库、提前于 S4-2「待 P1-02」裁定、属口径变更、走完整发布链） |
| 真根 | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（下称 PKG），下列路径均相对 PKG |
| 证据基准 | 顾问端真源 `src/consultant/app.js`（T93 `cfbae32e` / 884,790B）、relay `fhes-relay-svc/server.js`、客户端真源 `publish-client-v412/fhes-workspace.html`（`3bbd2563` / 1,782,624B）、lrDReX 云端 `db_list_rls` / `fhes_visits` 只读计数 |
| 性质 | **权威对账底稿**。工程师须等本文件落盘后开工；本文件不授权任何额外范围外改动 |

---

## 一、五项就绪度矩阵（本轮只推进 #2 / #5）

| # | 后续项 | 只读取证结论 | 本轮 |
|---|---|---|---|
| 1 | `visitWriteBackToFamily` fid 回写 | `app.js:7977-7981` 为占位空实现（仅 `if(!v.family_id) return;` + 注释），全库零调用点；`visitCreate` `:7668` 恒写 `family_id:''`；四阶段 fid 适配器仍 `fid_not_ready` no-op 桩 | ❌ 挂起（P0-01 fid 硬阻塞） |
| 2 | P0-03 补 `ref` 幂等 → D-1 切严格 | `server.js:312-339` redeem **确无 ref 幂等**：日志键 `_rk = code::Date.now()::uid`（`:331`），每次请求都 `used_count++`；`consVisitFinish` `app.js:7734-7754` 无论核销成败一律 `done(...)`＝D-1 过渡期务实口径 | ✅ 本轮闭环 |
| 3 | RLS 按 `advisor_id`/`family_id` 收紧 | 云端 `db_list_rls`：`fhes_visits_all` = `USING(true) WITH CHECK(true)`，且**全库 10 张表全为全开放策略**；`fhes_visits` 当前 0 行；`advisor_id` 有来源（`CONS_ACCT.uid`, `:7669`）但 `family_id` 恒空；SDK 用 `publishableKey`（`wbpk_…`, `:10465`）而非 JWT | ❌ 挂起（family_id 恒空 + 无 JWT，收紧必 42501；单表收紧收益有限） |
| 4 | P0-02 + 订阅层 → S2-3 折扣热更 | 客户端 `FHES_BRIEF_SKU='N04'`（`:22768`）、`conversionHook` 仅 `sku/name/price/visible`（`:22815`），折扣 / 时效 / 配置中心全库 0 命中；顾问端 `RULE_LOG`（`:9979-10010`）仅 localStorage 留痕 + 只读展示 | ❌ 挂起（P0-02 未建、订阅层无会员校验） |
| 5 | 派发 `max_uses=12` 产品码 | 发码中心 UI 已具备 `pcValidDays`/`pcMaxUses`（`app.js:10836-10837`、`:10886-10890`），**技术上现在即可发码**；缺的是 `CONS_VISIT_PRODUCT_CODE=''`（`:7481`）绑值 → 改真源 → 三副本重建 → 4 处门禁刷新 → 独立发布 | ✅ 本轮闭环（口径变更已授权） |

---

## 二、权威取证：与既有假设不同的三处（必须按本节实现）

1. **relay 没有独立的 `productcodes` 表**。`server.js:21-23` `freshDB()` 的 `productcodes` 来自 `fhes_relay_store` 表中 `collection='productcodes'` 的行（`rebuildFrom` `:49-60`），`data` 为 JSON 列；`pUpsert('productcodes', code, prow)` → `cloudUpsert` → `POST /fhes_relay_store?on_conflict=collection,key`（`:36-39`）。**发码必须走 `POST /api/productcode` 端点**（`:292-310`），不得直接 SQL INSERT 一张不存在的表。
2. **`pUpsert('redeems', …)` 写的集合不会被服务重启加载**。`rebuildFrom` 只处理 `users/submits/books/assess/overrides/override_hist/notifications/productcodes` 八类，`events` 来自 `fhes_relay_events`。⇒ **ref 去重状态不得放 `redeems` 集合**，否则 relay 重启后幂等失效。
3. **客户端有三处 redeem 调用，且都用 `apiPostRetry(..., 3)`**：`activateVerify` `:10640-10641`（`order/phone/code/kind/uid`）、`fhesFilialGiftRedeem` `:22609-22610`、`fhesMeetingConsumeQuota` `:23028`（`kind:'consult'`）。⇒ **`ref` 必须可选**；不传 ref 时行为须与改前逐字节等价，客户端 6 副本零改动、零回归。

---

## 三、#2 实现规格

### 3.1 relay `server.js`（`POST /api/productcode/redeem`, `:312-339`）

- **`ref` 可选**（`b.ref`，须为非空字符串且长度 ≤ 128，否则忽略而非报错）。`ref` **不进入** `_prov` 匹配键数组（`['order','phone','code','kind']` 保持原样），因此不影响既有匹配语义与 `badreq` 判据。
- **去重状态挂在产品码行内**：`_m.refs = _m.refs || {}`，随既有 `pUpsert('productcodes', _m.code, _m)` 一起持久化。理由：`productcodes` 是 `rebuildFrom` 已加载的集合，重启后幂等状态天然保留；无需改 `freshDB()` / `rebuildFrom()`；`resolved` 是显式字段白名单（`:337-338`），不会把 `refs` 泄露给客户端。
- **幂等检查位置**：在 `if (!_m) … notfound` 之后、**所有状态 / 有效期 / 次数检查之前**。命中即直接返回 `{ok:1, matched:true, reason:'ok', usedCount:_saved, idempotent:true, resolved:{…}}`，其中 `usedCount` 取首次成功时记录的值。理由：重放不应被「码后续过期 / 已用尽 / 被收回」二次拒绝。
- **首次成功时**：`_m.refs[_ref] = _nu`（`_nu = _used + 1`），与 `_m.used_count = _nu` 同一次 `pUpsert` 落库；`redeems` 日志追加 `ref: _ref`（用 `:314` 已校验值，避免非字符串 / 超长 ref 污染日志）便于审计。
- **不带 ref**：完全沿用原路径（状态检查 → `used` 封顶 → `used_count++` → 日志 → `pUpsert` → 响应），响应字段不得新增必填项；`idempotent` 字段仅在重放分支返回。

### 3.2 顾问端 `src/consultant/app.js`

- `CONS_VISIT_PRODUCT_CODE`（`:7481`）：由 `''` 改为本轮派发的正式码值（见 §四）。
- `consVisitRedeem(v)`（`:7718-7732`）：payload 增加 `ref: 'visit:' + v.visit_id`；**`kind` 固定为 `'phone'`**（不再按 `v.kind` 动态取值）。
  - 裁定理由：redeem 的 `_prov` 会把请求里所有非空键都当匹配条件，一张码只有一个 `kind`；本轮产品码表达的是「12 次额度」而非「巡访方式」，`onsite` 类型仍完整保存在 `v.kind` 与 `redeem_note` 中。选 `'phone'` 是沿用现有默认值，零语义扩展、风险最低。
  - 若保留动态 kind，`onsite` 巡访将永远 `notfound` ⇒ D-1 严格化后无法完成，属必改缺陷。
- `consVisitFinish(vid)`（`:7734-7754`）：**切 D-1 严格口径** —— 仅当 `r.matched === true` 时调用 `done(...)`；否则 `v.status` 保持 `'doing'`，写 `redeem_note` 记录失败原因、调 `consVisitPersist()` + `consVisitCloudUpsert(v)` 留痕，并 `showToast` 明确提示「核销未成功，巡访保持执行中，请重试」。
  - `reason==='used'` 时提示须含业务口径：「巡访额度已用尽（12 次/年），请发新码补购 ¥199/次」。
  - `no-code` / `neterr` / `sync-null` 等分支同样不置 `done`。
  - 顾问可再次点击「完成巡访」重试（状态机守卫只允许 `doing → done`，重试合法）；因 `ref` 恒为同一 `visit_id`，重试不会重复扣次——**这是 ref 幂等与 D-1 严格化的配套闭环，缺一不可**。
- 零回归：`consStartConsult` / `consQuotaTotal/Used/Remain` / `consAdvisoryQueueHtml` / `consFlagLevel` / `consVisitCloudUpsert` / `consVisitSyncPending` / `_consVisitEnqueue` 一律不动。

### 3.3 客户端

**零改动**。`3bbd2563` / 1,782,624B 6 副本保持字节全等。客户端三处 `apiPostRetry(…,3)` 的重复计数属既有遗留缺陷，本轮**不修**（改客户端需另起 6 副本 + 资产闸 + 独立发布链），登记为后续专项。

---

## 四、#5 产品码规格与派发

| 字段 | 值 |
|---|---|
| `code` | `VISIT12-20261109-001`（大写、无空格；本轮固定值，便于回滚定位） |
| `kind` | `phone`（与 §3.2 顾问端固定值一致） |
| `order` / `phone` | `''`（顾问端不传这两个键，故 `_prov` 恰为 `code` + `kind` 两项，满足 `>=2`） |
| `max_uses` | **12** |
| `used_count` | 0 |
| `valid_from` / `valid_until` | 派发时刻 / `+365 × 86400000`（有效期 365 天） |
| `status` | `active` |
| `product` / `product_id` / `product_name` | `P7 长辈安康陪伴` / `P7` / `长辈安康陪伴（12 次巡访）` |
| `role` / `bound_uid` / `advisor` | `''` |

- 派发方式：`POST https://xunyibao-advisor-workbench.app.workbuddy.host/api/productcode?sharecode=VKBTMFSNEY`，`Content-Type: application/json`。`server.js:168` 用 `req.url.split('?')[0]` 取 pathname，带 query 不影响路由匹配；不带 sharecode 会被平台网关 403 gate 页拦下（**含 `/api/*`**）。
- 派发后**只读复核**：`GET /api/productcode?select=*` 或 `GET /api/productcode/verify?code=VISIT12-20261109-001&kind=phone`（`verify` 不消耗次数），确认 12 / 365 天 / active。
- **线上零消耗取证铁律**：正式 12 次码**不得**用于 redeem 幂等实证（会真实扣次）。ref 幂等线上验证须用一次性 QA 影子码（如 `VISIT12-QA-20261109`，验证后删除该行），或在本地 relay 实例复现；正式码只做存在性 / 字段只读校验。
- **回滚预案**：删除 `fhes_relay_store` 中 `collection='productcodes' AND key='VISIT12-20261109-001'` 的行；同时把 `CONS_VISIT_PRODUCT_CODE` 复原为 `''`、`consVisitFinish` 复原为 D-1 务实口径，重建三副本并回滚门禁常量。回滚包 `_bak_t94_predeploy/`。

---

## 五、重建与门禁刷新点（沿用 `f21ea0ac` 锁的正确语义）

1. `_rebuild_cons_p202.js`：`RECOVER.assembleConsultant()` 读 `src/consultant/{styles.css,app.js,index.html}` → `INJECT.injectFbin(seed)` → CRLF 归一 → 写 `publish-consultant/fhes-consultant-platform.html`，输出 `NEW_MD5`。
2. 字节复制到 `publish-advisor/index.html` 与 `fhes-relay-svc/public/index.html`，三副本逐字节全等、纯 CRLF（`bareLF=0`）。
3. 一次性刷新 4 处门禁常量：`contract_points.json:54` `expectMd5` + 该 JSON 自身 md5/字节数（ZERO_REG **自指闭环**，须先改 JSON → 算新 md5 → 再写回 ZERO_REG）、`_preflight_consultant_src.js:23` `ONLINE_MD5`、`_verify_advisor_slot.js` ZERO_REG 四行（含 `src/consultant/app.js`、三副本、`contract_points.json`）。
4. 纪律：`src/consultant/app.js`、三份 HTML 与 `fhes-relay-svc/server.js` 均为**纯 CRLF**（server.js 改前实测 436 CRLF / bareLF=0，勿误当 LF 文件做全文件换行归一）；`contract_points.json` / 门禁脚本 / 文档纯 LF。`⛔ 禁跑 _sync_all92.js`。

---

## 六、验收判据（工程师自验 + 独立 QA 复核）

| # | 判据 |
|---|---|
| V1 | 同一 `ref` 连续两次 POST redeem：首次 `matched:true, usedCount=N`；第二次 `matched:true, usedCount=N, idempotent:true`，`used_count` **不再递增** |
| V2 | 不带 `ref` 的 POST（模拟客户端三处形态）行为与改前完全一致：每次 `used_count++`，响应字段无缺失 |
| V3 | `ref` 重放在码 `used` / `expired` / `revoked` 状态下仍返回首次成功结果（幂等优先于状态检查） |
| V4 | relay 重启后 `rebuildFrom` 从 `fhes_relay_store` 载回 `refs`，幂等仍成立 |
| V5 | D-1 严格化：核销 `matched:false`（`no-code/notfound/neterr/revoked/expired/used`）时 `v.status` 保持 `'doing'`、不写 `done`、`redeem_note` 留原因、给出重试提示 |
| V6 | 同一 `visit_id` 重试核销成功，且仅扣 1 次；状态机 `planned→doing→done` 合法、`planned→done` 仍被拒、终态不回流 |
| V7 | 客户端 6 副本 `3bbd2563` / 1,782,624B 零回归；relay `/api/health` / `verify` / `redeem`（无 ref）/ `/api/acq` 零回归；冻结资产 `fhes-data.*.js` `bd0d5f9e…` 不变 |
| V8 | 三副本字节全等 + 纯 CRLF；三门禁 `_preflight_local133.js V5.0.27` 68/68、`_verify_advisor_slot.js` 24/24、`_preflight_consultant_src.js` 5/5 全绿；**真红零假绿变异**：移除 ref 去重 → V1 真红；移除 D-1 严格分支 → V5 真红；改槽位/真品 → 门禁真红 |
| V9 | 线上取证：穿透 CDN 多入口（`/`、`/index.html?sharecode`）逐字节比对；`/api/health` 200；正式码只读校验 12 / 365 天 / active 且 `used_count` 未被取证消耗；客户端 `/` + `/family.html` 仍 `3bbd2563` |
| V10 | 线上真实 Chromium 点探微按 **T91 口径** `page.route` 拦截 `fhes_visits` 写请求并本地 fulfill（`forwardedVisitWrites=0`），0 pageerror / 0 console.error / 0 个 ≥400；符号齐、`fhesCloudCons()` bound、`renderVisits()` 实渲染 |

---

## 七、文档口径同步清单（#5 落地后必须执行）

索引 §四 S4-2 现写「当前 `CONS_VISIT_PRODUCT_CODE=''`、P1-02 未建，故现阶段不可调、不产生超次计费」，落地后过时。须同步：

- `docs/FHES_PRD阶段二至五_增量PRD索引_V1.0.md` §四 S4-2、§四附 M-2、头部裁定记录
- `docs/FHES_PRD阶段四_孝心礼盒_增量PRD_V1.0.md` §9
- `docs/FHES_PRD阶段四_孝心礼盒_增量设计_V1.0.md`
- `docs/FHES_PRD-002_索引16项主理人修订项_闭合台账_V1.0.md` §二 S4-2 / §四 S4-2 / R-6
- `docs/FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` Q1 / Q3 与 `…_增量设计_V1.0.md` Q1 / Q3
- `docs/FHES_顾问端巡访对谈工作台_增量设计_V1.0.md` §11.12 与独立 QA 报告新增章节（T94 归档）
- `.workbuddy/memory/MEMORY.md` + 当日日志

登记要点：主理人 2026-11-09 裁定**提前于 P1-02 派发**，属 S4-2 口径变更；D-1 由务实口径切回严格；#1/#3/#4 仍挂起且理由不变；客户端三处重试重复计数登记为后续专项。

---

**品牌口径**：询健康之道，祐生命之光。
