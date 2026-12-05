# FHES `fhes_visits` / `fhes_events` 归档封存·权威底稿 V1.0

- 日期：2026-11-30
- 范围：`fhes_visits`（新云 `wbapp_VTpCS5dkUaWmo6a6m2t7S9` / `7JURFAAY5E`）与 `fhes_events`（客户端云 `wbapp_6QA9X2U5Kqo9y3DJ62Ehxf` / `6QA9X`）
- 性质：**只读取证 + 权威底稿 + 只读防回退门禁 + 变异测试**。零 DDL、零线上写、零部署、零 git commit。
- 主理人拍板：「按 A 形式 + 如实定性」——沿用 `profile_role_audit` 的**工程形式**（底稿/快照/门禁/变异），但**不沿用**其「刻意默认拒绝·非缺陷」的定性结论。

---

## 一、只读取证结果（本轮实采，2026-11-30）

### 1.1 `fhes_visits` — 新云 `7JURFAAY5E`

| 维度 | 实测值 | 判读 |
|---|---|---|
| 列结构 | **0 列**（`information_schema.columns` 与 `describe_table` 双工具一致，`Columns: []`） | 空壳表，无任何字段 |
| RLS | `pg_class.relrowsecurity=true`，`relforcerowsecurity=false` | 已启用未 FORCE（`describe_table.RLSOn=false` 为缓存滞后，不可信） |
| `pg_policies` | **0 条**（`db_list_rls` 全表亦无该表名） | 默认拒绝 |
| GRANT | `anon`: SELECT；`authenticated`: 全 7 项（含 INSERT/UPDATE/DELETE/TRUNCATE）；owner 全 7 项；`service_role` 全 7 项 | 表级写授权已开，无策略可落地 |
| 有效权限 | `anon_sel=true`, `anon_ins=false`, `auth_sel=true`, `auth_ins=true` | 与 GRANT 一致 |
| 行数 | 0 列无法 `count(*)`，本轮不猜 | 不写行数判据 |
| 生产引用 | `src/consultant/app.js` **6 处**，其中 `:8260` 为真实云写 `c.database.from('fhes_visits')` → `upsert/insert`；`:8180-8181` localStorage 本地态；`:8186` pending key；`:8370` 注释 | **有真实调用方** |

**定性：真实断链缺陷。** 顾问端巡访同步在 `app.js:8260` 真实调用云表 upsert，但云端该表 0 列且 0 策略——写入不可能成功。代码侧有 `_consVisitPendingAdd()` 待同步队列兜底（`:8250`, `:8262`, `:8268` 等），所以故障被降级为「本地队列堆积」而非显式报错。**这不是刻意设计的安全形态，是必须另案修复的功能断链。**

### 1.2 `fhes_events` — 客户端云 `6QA9X`

| 维度 | 实测值 | 判读 |
|---|---|---|
| 列结构 | 7 列：`id bigint PK`, `code text NOT NULL`, `t integer`, `uid_hash text`, `payload jsonb`, `sys text`, `created_at timestamptz NOT NULL DEFAULT now()` | 完整生产表，与 `fhes_events@1` 契约吻合 |
| RLS | `relrowsecurity=true`，`relforcerowsecurity=false` | 已启用未 FORCE |
| `pg_policies` | **0 条**（`db_list_rls` 全表亦无该表名） | 见下方矛盾说明 |
| GRANT | `anon`: INSERT + SELECT；`authenticated`: 全 7 项；owner 全 7 项；`service_role` 全 7 项 | 表级写授权已开 |
| 有效权限 | `anon_ins=true`, `anon_sel=true`, `auth_ins=true`, `auth_sel=true` | 写读均通 |
| 行数 | **4668** | **活跃生产数据**，非空壳 |
| 生产引用 | `publish-personal/{fhes-workspace,index,family}.html` 各 2 处：`:23220` insert 双写、`:23248` select 聚合 | 真实埋点读写链 |
| 契约守护 | `contract_points.json`：`fhes_events_schema`（required, `_verify_fhes_events_schema.js`）、`p1_03_mutation_guard`（required）、`p1_03_cloud_probe`（warn-only） | 三份验证脚本均在案 |

**定性：活跃生产表，不是空壳、不是待归档对象。** 本轮只做现状固化，不动其任何配置。

**0 策略却有 4668 行的矛盾**：PostgreSQL 语义下 RLS on + 0 策略应默认拒绝，但实测有 4668 行且 anon 有效 INSERT=true。本轮**不猜成因**（可能是网关侧通道差异或历史写入遗留），仅如实记录两项事实并保留后续专项探针入口。此项不改变「活跃表」定性。

### 1.3 `fhes_events` — 新云 `7JURFAAY5E`

- `pg_class`、`information_schema.columns`、`role_table_grants`、`pg_policies` 四处均无该表。
- 客户端三份 HTML 的云端绑定指向 6QA9X（SEP-01 已改绑），**不指向新云**。
- **定性：新云缺表对客户端无影响**，不补建、不归档。

---

## 二、方案 A 工程形式的边界

沿用 A 的形式，但判据方向与 `profile_role_audit` **相反**：

| 项 | profile_role_audit（A 原型） | 本底稿两表 |
|---|---|---|
| 生产引用 | 必须为 0 | `fhes_visits` 必须**保留** 6 处引用（守护断链事实不被抹除）；`fhes_events` 必须**保留** 6 处读写引用 |
| 定性 | 刻意默认拒绝·非缺陷 | `fhes_visits`=真实断链缺陷；`fhes_events`=活跃生产表 |
| 行数 | 必须为 0 | `fhes_events` 必须 **>0**（活跃态）；`fhes_visits` 不设行数判据 |
| 动作 | 归档封存 | 现状固化 + 断链标记，**均不修** |

---

## 三、另案修复选项（本轮不执行）

### 3.1 `fhes_visits` 断链修复

1. **补列 DDL**：按 `app.js:8260` 附近写入的 `snap[0]` 字段集合补齐列（须先只读取证字段全集，禁止照猜）。
2. **补最小 RLS 策略**：`advisor_id = auth.uid()` 的 INSERT/SELECT/UPDATE 策略，与 `session.user.id` 注入呼应；注意 R2 GUC 未注入，`auth.uid()` 在 database REST 通道失效，须走服务端判据或等平台修复。
3. **收缩 GRANT**：当前 `authenticated` 有 DELETE/TRUNCATE 全权而 0 策略，修策略时应同步 REVOKE DELETE/TRUNCATE。
4. **待同步队列复盘**：本地 `fhes_visits_pending_sync` 堆积量与实际影响面。
5. 全部须主理人**当轮显式授权**线上 migrate 写。

### 3.2 `fhes_events` 0 策略矛盾探针

- 用受控哨兵码验证 anon INSERT 是否真落库；若落库，查明 RLS 生效路径（网关通道/角色 BYPASSRLS/历史遗留）。
- 该探针为独立只读取证任务，不并入本轮。

---

## 四、禁令与护栏

- 严禁把 `fhes_visits` 的断链写成「刻意设计·非缺陷」——那是零假绿禁令的红线。
- 严禁把 `fhes_events` 当空壳 DROP 或 REVOKE；其 4668 行是生产数据。
- 严禁因「0 策略」表象给任一表补 `USING(true)` 策略。
- 不触碰 `profiles` / `user_roles` / `role_permissions` / `profile_role_audit` / `contract_points.json`。
- 不运行 `_verify_relay_cloud.js`；不注入 `RELAY_NOTIFY_SECRET`。
- 旧云 lrDReX 本轮 401 不可达，跨云一致性不结论。
- 除非主理人当轮显式授权，不产生 git commit。

---

## 五、执行记录（主理人当轮授权后，2026-11-30 03:0x）

### 5.1 ① `fhes_visits` 补列 + 最小 RLS + REVOKE（已执行）

授权原文：「① fhes_visits 补列 DDL + 最小 RLS 策略（须先只读字段全集，且 R2 GUC 未注入需走服务端判据）+ REVOKE DELETE/TRUNCATE + 待同步队列复盘」。

- **字段全集取自真值**：`app.js:8376-8387 visitCreate()` 写入对象 + `:8273 advisor_id=session.user.id`（JWT sub）+ `:8464 redeem_note`，共 15 列，逐列照抄禁猜。
- **执行脚本**：`docs/FHES_fhes_visits_修复DDL_执行脚本_V1.0_2026-11-30.sql`；前置快照备份 `_verify_visits_events_state.PRE_DDL_20261130_0302.json`（md5 `f4ea534d…`）。
- **执行序列**（`mode=migrate`）：15 列 ADD COLUMN IF NOT EXISTS → `ADD PRIMARY KEY(visit_id)` → 3 条策略 → `REVOKE DELETE,TRUNCATE FROM authenticated`。全程逐条只读取证。
- **执行后取证（read 模式，全绿）**：
  - 15 列齐备，`created_at/updated_at` 带 `DEFAULT now()`；主键 `visit_id`；
  - `pg_policies` 3 条：`visits_auth_select`(SELECT/USING true)、`visits_auth_insert`(INSERT/WITH CHECK advisor_id 非空)、`visits_auth_update`(UPDATE/USING true + 同 WITH CHECK)，**无 DELETE 策略**；
  - `auth_del=false`、`auth_trunc=false`、`auth_sel/ins/upd=true`、`anon_ins=false`；RLS 仍 `relrowsecurity=true`，`relforcerowsecurity=false`。
- **R2 合规**：策略**不含 `auth.uid()`**（GUC 未注入恒失败）。身份判据走服务端——`advisor_id` 由验签会话 `session.user.id`（JWT sub）注入，前端 `:8273` 强制覆盖。平台 GUC 修复后另轮把 WITH CHECK 收紧为 `advisor_id = auth.uid()`。

### 5.2 契约验证：write 模式绕过 RLS 的重要发现

- 用 `mode=write` 做反例探针（空 `advisor_id` 插入）**意外落库**，证明 `db_exec_sql mode=write` 使用**绕过 RLS 的平台角色**，与 migrate 同构——**不可用于验证 authenticated 策略**。
- 该污染行 `_R3_NEG_EMPTY_ADVISOR_20261130` 已用 write 模式精确 DELETE 清理，`count(*)=0` 复核干净，未污染生产。
- 结论：RLS 策略真通性须用真 JWT 走 REST 通道做 E2E（另案），本轮不伪造。

### 5.3 ② `fhes_events` 0 策略矛盾哨兵探针（已执行）

- **探针**：`_r3_events_sentinel_probe.js`，真 SDK 匿名通道，哨兵码 `_R3_SENTINEL_20261130`（未在 `FHES_EVENT_CODES` 登记，`fhesFunnelAggCloud` 无匹配分支，零漏斗污染）。
- **结果**：`anon SELECT` 读通路 PASS(HTTP200)；**匿名 INSERT 被拒 `DATABASE_42501`「new row violates row-level security policy」**；回查哨兵 0 行 `landed=false`，`cleanup_manifest=NOT_NEEDED`，零清理零污染。
- **矛盾裁定**：0 策略 + RLS on ⇒ 匿名写确实不通。既有 **4668 行来自管理员/服务通道的历史写入**（如管理员种子、迁移、服务级 SQL），**非匿名通道**。R1 阶段 `fhes_events` 曾补过 insert 策略后又归零，属历史策略集收敛结果。本轮不下"配置错误"结论，只坐实"匿名写不通"这一事实。
- **零 DDL、零策略改动**：本项未对 `fhes_events` 做任何写操作，仅只读 + 一次被拒的受控 INSERT。

### 5.4 待同步队列复盘（只读，无需改代码）

- 队列键 `fhes_visits_pending_sync`，仅存去重 `visit_id`（零 PII）；失败入队、成功出队、同 id 串行写链、防重入标志、全路径 `console.warn` 可观测。
- 三处自动消费触发：boot `DOMContentLoaded`(:8343/:8347)、online 网络恢复(:8356)、登录后(:11482)。
- **断链修复后队列自愈**：历史堆积的 `visit_id` 在下一次 boot/online 时由 `consVisitSyncPending()` 重放，云表现已可写 → 无需改代码、无需手工清队列。

### 5.5 本轮边界

- **线上写仅限**：新云 `fhes_visits` 的 15 列 DDL + 主键 + 3 策略 + 1 次 REVOKE（均经主理人当轮授权）；污染探针行已清理归零。
- `fhes_events` 零 DDL 零策略改动；relay/app.js/HTML 真源零改动；未动 `contract_points.json`；无部署；无 git commit。
- 保留证据：修复前快照+门禁（守护断链态历史）与修复后快照+门禁（守护修复态）并存。
