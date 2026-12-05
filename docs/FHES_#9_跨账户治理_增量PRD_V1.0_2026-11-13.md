# FHES #9 跨账户治理 · 增量 PRD V1.0（2026-11-13）

> **文档编号**：XYG-FW-PRD-09　**V1.0**　**日期**：2026-11-13　**状态**：✅ 六裁决已确认，待「开动」授权动码
> **上位文档**：`docs/FHES_#9_跨账户治理_权威对账底稿_V1.0_2026-11-13.md`（本件为其实施规格，代码坐标为唯一权威源）
> **本件性质**：#9 跨账户治理（G1 云端归户 / G2 回写 / G3 隔离闭环）的**增量 PRD**，定义「做什么、怎么验收、谁拍板」。实现方案由工程师据本件落地。
> **授权边界**：D-1 已授权「启动完整实施轮」，授权范围止于「出底稿/PRD/设计」；**动码须主理人另轮显式授权（「开动」）；部署（6QA9X + lrDReX）更须再一轮显式授权**。
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 文档定位与约束

- 本件在 D-1 授权「出规格」阶段内，仅文档产物；**不改任何代码 / 门禁 / 云库 / 部署件**。
- 所有改动坐标以 2026-11-13 真源为准（阶段B底稿引用的 `src/consultant/app.js` 已合并为 `fhes-relay-svc/public/index.html`，旧坐标作废）。
- 铁律（违反即失败）：禁跑 `_sync_all92.js`；禁改 `fhes-data.*.js`（`bd0d5f9e`/353,088B）；禁整跑 `fhes_release_gate.js`；禁裸改 DDL（`fhes_relay_store`/`fhes_relay_events` 禁裸 `REVOKE anon`）；客户端 6 副本须字节全等 + 纯 CRLF（bareLF=0）；资产闸 ≤ 1,850,000 B。

---

## 1. 背景与目标

主理人原始需求（阶段 B / #9）：「确保家庭数据容易治理和管理」——家庭级数据的结构、归属、可见性在代码里要有成体系规范，可被运维/顾问/审计地管理（归属清晰、边界清晰、变更可追溯、可对账），不是新增业务功能。

#9 跨账户治理 = G1 云端归户 + G2 回写 + G3 隔离闭环。经三路只读审计与上位阶段B底稿校准，**范围已大幅收窄**（见 §3）：G2/G3②/档1 部署均已落地，本轮真正需动码的是 **G1 归户接通 + G3③④ 闭环**。

---

## 2. 范围锁定（MVP = 最小归户闭环）

### 2.1 本轮做（增量）
- **G1**：客户端→relay `/api/fid/*` 归户接通（触发时机 = 家庭成员绑定动作）；`fhesFidElderBind` 空桩实装；`saveToFid` 按 D-5 **保留 no-op 桩**（双通道：本地 `fidMirror` 仍落本地，归户改走 relay）。
- **G3③**：`family_id` 注入点验证激活（数据驱动，待 G1 提供 fid）；relay 服务端**强制过滤 + `fid_audit` 留痕**替代平台 JWT `family_id` claim（claim 降级，O-2 备选）。
- **G3 云侧 backstop**：`server.js` `/api/fid/*` 端点扩展 consent 遮挡（WITHDRAWN 状态拦截），零 DDL。
- **G3④**：`fhes_visits` 真实 JWT 闭环取证（own 通 / foreign 42501 变异真红），零 DDL。
- **G2**：零代码改动，仅验证激活（family_id 非空后回写落点有归属）。
- **版本戳**：客户端 V5.0.34 → **V5.0.35**（四戳互锁 + 6 副本 + 门禁子集）。

### 2.2 本轮不做（挂起，另轮）
- G1 §4.2 FAMILY_TYPE 枚举 / §4.3 共享码→fid 映射 / §4.4 周表 fid 归属 / §4.5 顾问端家庭视图重建 —— 仅最小归户闭环，不全量补全。
- G3① `fhesCloudCons` JWT 化 —— 按 D-5/D-10 保持 anon（平台 OAuth Hook 能力未证实）。
- 其余 9 表 RLS 收紧 —— 按 D-7 归 N1（已放宽锁定），本轮零裸 DDL。
- 平台 JWT `family_id` claim 签发 —— 降级为 relay 服务端过滤（O-2）。

---

## 3. 现状校准（代码实测，2026-11-13）

| 项 | 真源坐标 | 状态 |
|---|---|---|
| `saveToFid` no-op 桩 | `publish-client-v412/fhes-workspace.html:23493`（调用点 `:23668` 传 `fid=null`） | ⚠️ 保留，归户走 relay |
| `fhesFidElderBind` / `fhesFidMemberBind` | `:22869` 空桩 `return;` / `:22870` 仅 TODO | ⚠️ 本轮实装 |
| fid 键族（本地） | `:947–957` `fidMetaKey/fidMemberKey/...` | ✅ 已就绪 |
| `fidMirror(fm)` | `:959`（本地 + 上云） | ✅ 已实装 |
| relay `/api/fid/*` | `fhes-relay-svc/server.js:1012–1040` + `:348 fidCloudProxy`（client-JWT 代理写 + `:339 fidAccessibleBy` 防越权） | ✅ 已就绪（云端半边） |
| `visitWriteBackToFamily` | `fhes-relay-svc/public/index.html:8621–8644`（调用点 `:8374`；`family_id` 取 `v.family_id\|\|''` `:8624`） | ✅ 已落地（惰性，待 G1） |
| `visitCreate` family_id | `public/index.html:8293–8311`（`_ofid=pickSelfFid(client.selfData)` `:8296`） | ⚠️ 恒空，待 G1 |
| `fhesCloudCons` | `public/index.html:11152–11163`（仅 anon publishableKey） | ✅ 保持 anon（D-5） |
| snap `advisor_id` 注入 | `public/index.html:8192–8195` | ✅ 已落地 |
| `fhes_visits` RLS | lrDReX 三策略 + `REVOKE anon`（已落） | ✅ 骨架已落，待真实 JWT 闭环 |

---

## 4. 增量设计

### 4.1 G1 归户接通（客户端）
- **触发点**：家庭成员绑定 UI 动作（第 ② 项裁决 = A）调用新增 `bindFamilyMember(profile)`，内部：①本地 `fhesFidElderBind(profile)` 落本机 `fhes_elder_profile_*`；②经 relay `POST /api/fid/member`（client-JWT 代理）把成员明细写云端 `fhes_fid_member` 等表。
- **`fhesFidElderBind(:22869)` 实装**：替换空桩，复用 `:947–957` 键族构造 `fidMemberKey(fid, mid)`，本地落 `selfCloudData`；随后触发 relay 归户调用（失败降级：本地成功、云端 pending，不阻断主流程）。
- **双通道（D-5）**：`saveToFid(:23493)` 桩**不动**；归户唯一写通道 = relay `/api/fid/*`。避免与 D-5 冲突。

### 4.2 G3③ family_id 注入 + claim 降级
- 客户端 `visitCreate:8296` `_ofid=pickSelfFid(client.selfData)`：G1 落 fid 后 `selfData` 带 fid → 自然非空，无需改代码（验证为主）。
- JWT `family_id` claim 平台能力未证实 → **降级**：relay `server.js` 在 `/api/fid/*` 与 `visitWriteBackToFamily` 代理路径上，依据 `fidAccessibleBy` + `fid_audit` 留痕做服务端强制过滤，不依赖 JWT claim。

### 4.3 G3 云侧 backstop（consent 遮挡）
- `server.js` Grep `consent|WITHDRAWN|遮挡` 当前零命中 → 客户端 `fidConsentGate(:956)` 仅为本地遮挡。
- 本轮在 `/api/fid/*` 端点（`:1012` 区域）增加 WITHDRAWN 状态拦截：成员/家庭 consent 撤回后，relay 服务端拒绝该 fid 的读写代理（零 DDL，仅应用层逻辑）。

### 4.4 G3④ `fhes_visits` 真实 JWT 闭环（零 DDL）
- 已落三策略 + `REVOKE anon`。验证：经 relay `server.js` client-JWT 代理携带真实用户 JWT 写 `fhes_visits` → `advisor_id`/`family_id` 真实值过 `WITH CHECK`；真实 JWT 探针 `own` 通 / `foreign` 42501 变异真红。

---

## 5. 六裁决落地（主理人 2026-11-13 确认）

| # | 裁决 | 落地方式 |
|---|---|---|
| 1 | claim 降级 | 保持 anon + relay 代理 + 服务端过滤（不强行 JWT 化） |
| 2 | 归户触发时机 = A 家庭成员绑定 | `bindFamilyMember` 在成员绑定动作调用 |
| 3 | consent 云侧遮挡 = relay 中间件扩展 | `/api/fid/*` 加 WITHDRAWN 拦截（零 DDL） |
| 4 | 确认 D-7 仅 `fhes_visits` 闭环 | 其余 9 表归 N1，本轮零裸 DDL |
| 5 | §4.2–4.5 仅最小归户闭环 | 不全量补全枚举/映射/周表/顾问端视图 |
| 6 | 双部署另轮显式授权 | 6QA9X（`?sharecode=KZGFZR2XWI`）+ lrDReX（`?sharecode=VKBTMFSNEY`）均须「开动」后另轮授权 |

---

## 6. 实施步骤（动码轮，须「开动」授权后执行）

1. **备份**：`_bak_#9_predeploy_20261113/`（客户端 6 副本 + `fhes-relay-svc/server.js` + `public/index.html`）。
2. **客户端真源改**（`publish-client-v412/fhes-workspace.html`）：
   - `:22869` `fhesFidElderBind` 实装（relay 归户调用 + 本地键族）。
   - 成员绑定 UI 处挂载 `bindFamilyMember`（新增触发）。
   - 四戳升 V5.0.35（`:293` 页脚 / `:489` ARCH / `:501` CHANGELOG / `:7445` REPORT_BASELINE）。
3. **relay 改**（`fhes-relay-svc/server.js`，裸 LF 保持）：`:1012` `/api/fid/*` 加 WITHDRAWN 拦截 + `fid_audit` 留痕。
4. **6 副本同步**（`cp -p`，禁 `_sync_all92.js`）：根 `fhes-workspace.html` / `publish-client/` / `publish-personal/{family,index}.html` / `web-client/family.html`，全 = 目标 md5 / 纯 CRLF。
5. **门禁子集**（禁整跑 `fhes_release_gate.js`）：`_verify_cloud_sep.js`（30 条，断言 `version:'V5.0.35'`）、`_verify_advisor_slot.js`（24 条，A23 零回归 + ZERO_REG 自指新 md5）、`_preflight_local133.js`（V5.0.35，约 68 条）、`_verify_webclient_slot.js`（26 条）。
6. **升版联动**：`fhes_sku_fingerprint.json:2` version=`V5.0.35`（md5 字段不动）；`contract_points.json:62` cmd=`_preflight_local133.js V5.0.35`，重算 md5 回写 `_verify_advisor_slot.js:82` ZERO_REG。

---

## 7. 验收判据（AC）

- **AC-1** 家庭成员绑定后，relay `/api/fid/member` 经 client-JWT 代理收到写请求，fid 归户落库（本地成功 + 云端 pending/成功）。
- **AC-2** `selfData` 带 fid → `pickSelfFid` 取到 → `visitCreate` `family_id` 非空 → `visitWriteBackToFamily` 激活（回写落点有归属）。
- **AC-3** consent WITHDRAWN 后，relay 服务端遮挡生效（云侧 backstop，非仅客户端）。
- **AC-4** `fhes_visits` 真实 JWT `own` 通 / `foreign` 42501 变异真红（B 方法探针，token 不出浏览器）。
- **AC-5** 6 副本字节全等 + 纯 CRLF（bareLF=0）+ 门禁子集全绿 + 资产闸 ≤ 1,850,000 B + 四戳 V5.0.35 互锁。

---

## 8. 部署与取证

- **部署闸口**：客户端 6QA9X（`?sharecode=KZGFZR2XWI`）+ 顾问端 lrDReX（`?sharecode=VKBTMFSNEY`）**均须主理人另轮显式授权**。
- **线上取证（B 方法）**：真实 JWT 正向步骤仅主理人 Console 执行；token 不出浏览器/不落盘；助手只备探针 + 判读。真出文判据 `status===200 && !json.unavailable && typeof json.text==='string' && json.text.trim().length>0`。
- **零真实副作用**：探针禁真实云写、禁触发 OTP/核销、禁 Agent Mail 外发。

---

## 9. 风险与红线

1. **坐标过时**：一律以本件 11-13 真源坐标为准，阶段B底稿 `src/consultant/app.js` 作废。
2. **`saveToFid` 不拔除（D-5）**：归户走 relay，双通道不冲突。
3. **`family_id` 恒空硬阻塞**：须 G1 先落 fid，否则 RLS 收紧必 42501 打断 T94。
4. **claim 降级**：平台能力未证实，走 relay 服务端过滤（O-2）。
5. **跨云不直读**：G2 回写经 relay 代理落 6QA9X，本地镜像仅过渡。
6. **9 表禁裸改**：`fhes_relay_store`/`fhes_relay_events` 裸 `REVOKE anon` 会断 T94/P2-02/email_queue（含 Agent Mail 每小时真实外发）。
7. **串行铁律 + 双闸**：动码等本件 + 「开动」授权；部署另轮授权；禁整跑 `_sync_all92.js`/`fhes_release_gate.js`；禁改 `fhes-data.*.js`。

---

> ⛔ 本件为只读规格产物。所有写操作须主理人显式「开动」授权后，由工程师据 §6 落地。
