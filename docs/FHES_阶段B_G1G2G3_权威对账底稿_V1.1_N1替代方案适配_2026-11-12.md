# FHES 阶段 B「G1/G2/G3 fid 云端归户 + 完整 RLS 闭环」权威对账底稿 V1.1（N1 替代方案适配版）

> **文档编号**：XYG-FW-STGB-03 / **V1.1**　**日期**：2026-11-12　**状态**：✅ 适配定稿（叠加于 V1.0，取代其「N1 S4 全/放宽收紧」「档2 JWT 化」两节旧口径）
> **上位文档**：`docs/FHES_阶段B_G1G2G3_权威对账底稿_V1.0_2026-11-11.md`（本件仅取代其 N1 S4 / 档2 旧口径；V1.0 的 §1.1 档1 核验、§1.2 N1 放宽版现状、§2 G1 PRD 边界仍有效）
> **取证性质**：全程只读（磁盘 Read + Grep + 线上 RLS 列表 db_list_rls + 云库只读 SELECT）；本件**不改任何代码 / 门禁 / 云库 / 部署件**
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 文档性质与铁律

- 本件是 V1.0 的**适配续作**，是 Phase 2（= 原 N1 S4：RLS 收紧 + 客户端直写 auth.uid）在 **N1 替代方案（relay SQLite 主源）已上线**之后的唯一权威重新定稿。
- ⛔ **工程师动码前置**：本件定稿 **+** 主理人当轮显式部署授权，二者齐备方可动码。本件落盘 ≠ 授权。
- ⛔ **零裸 DDL 铁律**：任何 `REVOKE anon` / `CREATE POLICY` / `GRANT` 须先满足 §4 三前置，否则一律禁止（会打断 ② 档2 fid 归户 / T94 巡访 / P2-02 归因 / email_queue）。
- 探针零真实写云库；⛔ 绝不触发 OTP 短信 / Agent Mail 真实外发 / 产品码核销；禁整跑 `fhes_release_gate.js`；禁跑 `_sync_all92.js`；禁改 `fhes-data.*.js`。

---

## 1. 本轮诊断结论（2026-11-12，只读取证）

### 1.1 N1 替代方案已上线（核心死结解除）

- relay `v1.1.1` 已部署 lrDReX（sandboxId `<TOKEN_REDACTED>`、`verified=true`）：本地 **SQLite 主源**（`relay-data.db`），腾讯云仅作**可选、可禁用**备份镜像（`RELAY_BACKUP_CLOUD` 默认 on，可 `=false` 关闭）。
- relay 零腾讯服务令牌依赖；`verifyUserSession()` 已能校验客户端 JWT（用于 `/api/code/transfer/appeal/resolve`）。
- 凭据清理：随包 `relay_secret.key.txt` 已删除，线上 `GET /relay_secret.key.txt` → **404**。

### 1.2 lrDReX 云表 RLS 真实状态（db_list_rls，applicationId `wbapp_lrDReXkYidh0zgWetbmYVG`）

| 表 | 策略 | 现状 |
|---|---|---|
| `fhes_relay_store` | `store_all` **ALL / using=true / withCheck=true** | **anon 全 DML** ← ② 档2 fid_* + relay 云备份镜像都经此 anon 写 |
| `fhes_relay_events` | `events_all` **ALL / using=true / withCheck=true** | **anon 全 DML** ← relay 云备份镜像 anon 写 |
| `fhes_relay_probe2` | `probe2_all` ALL/true | anon 全 DML |
| `profiles` / `quick_life_results` | `*_all` ALL/true | anon 全 DML（出 scope，未动） |
| `fhes_visits` | `fhes_visits_service_all` + `family_read` + `advisor_owner` | 三策略混合 |

### 1.3 Phase 2（原 N1 S4：REVOKE anon + owner=auth.uid()）不可安全执行 —— 死结实证

- **依赖 anon 的 LIVE 链路**：② 档2 fid_* 端点（Route C anon-open，**已上线**）+ relay 云备份镜像（anon publishableKey）都写 `fhes_relay_store` / `fhes_relay_events`。
- 若裸 `REVOKE anon` + `owner=auth.uid()` → 直接打断 ② 档2 fid 归户、T94 巡访、P2-02 归因、email_queue（印证工作记忆红线「不可裸改 DDL」）。
- **更深层表结构约束**：`fhes_relay_store` 是**多集合 KV 总表**（users/submits/books/assess/overrides/**fid_*** 混装），RLS 为**表级**而非集合级，无法只对 `fid_*` 收紧而不影响其他集合。
- **fid 归户强制依赖云端 anon 写**：fid 数据当前只落云端（relay SQLite 主源不向客户端/顾问端共享 fid），fid 归户闭环强制依赖云端 anon 写通道。

### 1.4 结论

原 N1 S4（裸 REVOKE anon）**不可安全执行**，非「再推一步」可解。N1 替代方案已解除 relay 核心对云令牌依赖，但「RLS 收紧 + 客户端直写 auth.uid」本质是 **G1/G2/G3 fid 归户阶段工作**，须先出权威对账底稿（relay 改 client-JWT 代理写 + fid_* 独立成表 + 云表 RLS 分层）才能动码。

---

## 2. Phase 2 / G1-G3 重新定稿（三设计决策）

### 2.1 决策 A：fid_* 独立成表（破 KV 总表约束）

- 将 `fhes_relay_store` 中的 `fid_*` 集合**迁移为独立表**：`fhes_fid_registry` / `fhes_fid_member` / `fhes_fid_acl` / `fhes_fid_share` / `fhes_fid_visit_link` / `fhes_fid_audit`，每表带 `owner_uid` / `family_id` 锚列。
- **理由**：`fhes_relay_store` KV 总表的表级 RLS 无法只对 fid_* 收紧；独立成表后 RLS 可精确 `USING(auth.uid()=owner_uid)` + `WITH CHECK`，不影响 users/submits 等运营集合。
- relay `server.js` 的 `pUpsert('fid_*')` 改为写新表（含本地 SQLite + 可选云镜像）。

### 2.2 决策 B：relay 改 client-JWT 代理写（破 anon 依赖）

- ② 档2 fid_* 端点改为：relay 先 `verifyUserSession(req)` 校验客户端 JWT → 通过后用该 JWT 作 `Authorization: Bearer <client_jwt>` 转发云写 → RLS `auth.uid()` = 真实客户端 uid → `owner=auth.uid()` 生效。
- 这是「客户端直写 auth.uid」的正确实现形态：客户端不经 relay 直连云端（两云隔离 + relay 是唯一写通道），而是**经 relay 代理、携带自身 JWT**，由 relay 代为以用户身份写云。
- relay 自身运营数据（非 fid 集合、events）仍走 SQLite 主源；云备份镜像（`RELAY_BACKUP_CLOUD`）默认 on 时仍 anon 写 `fhes_relay_store` / `fhes_relay_events`（这两张表 RLS 维持 anon 写，因是 relay 自有运营数据，非用户归户数据）。

### 2.3 决策 C：云表 RLS 分层（运营 vs 用户归户）

- **运营层**（relay 自有，anon 写保留）：`fhes_relay_store`(非 fid 集合) / `fhes_relay_events` / `fhes_relay_probe2` → 维持现状 anon 全 DML（relay 备份镜像依赖）。
- **用户归户层**（fid_* 独立表）→ `USING(auth.uid()=owner_uid)` + `WITH CHECK(auth.uid()=owner_uid)` + `REVOKE anon`（仅 authenticated/service 可写）；顾问端读经 `advisor_id` / `family_id` claim 子查询。
- 此分层使「收紧」只作用于 fid 归户数据，不波及其他 9 表，避免打断 T94 / P2-02 / email_queue。

---

## 3. 实现总方案（串行，零裸 DDL）

- **选型**：relay 代理中转 + client-JWT 代理写 + fid_* 独立表 + RLS 分层。
- **阶段**：
  - **P2-S0** 本底稿定稿 →
  - **P2-S1** relay `server.js`：② 档2 fid_* 端点改 client-JWT 代理写 + 写新 `fhes_fid_*` 独立表（本地 SQLite 同步）+ 可选云镜像（仍 anon，因是 relay 运营镜像）。**零 DDL**（新表在 S2 建）。
  - **P2-S2** 云 `CREATE TABLE fhes_fid_*` + RLS 分层策略（运营层保留 anon / 用户层 REVOKE anon + owner=auth.uid()）。**此步须单独 DDL 授权轮**，且须先满足 §4 三前置。
  - **P2-S3** 顾问端 `app.js` `family_id` 注入 + JWT claim（档2 既有规划）+ 3 副本 + 6 锁。
  - **P2-S4** 客户端 6 副本（`saveToFid` 去桩，D-5 递延）另轮。
  - **P2-S5** 探针 + 线上取证（零真实写、零核销）。

---

## 4. 裸 DDL 前置闸门（三前置，齐备方可 REVOKE anon / CREATE POLICY）

1. **fid_* 已独立成表**（决策 A 落地，S1 代码 + S2 建表完成）—— 否则 RLS 无法只对 fid_* 收紧。
2. **② 档2 已改 client-JWT 代理写**（决策 B 落地）—— 否则 REVOKE anon 后 fid 写全部 42501。
3. **relay 云备份镜像与 fid 写入解耦**（fid 走 client-JWT 写用户层表，运营镜像仍 anon 写运营层表）—— 否则 REVOKE anon 打断备份镜像。

> 任一前置未满足 → 禁止任何 `REVOKE anon` / `CREATE POLICY` / `GRANT` 改动。

---

## 5. 分阶段与回滚点

- 每阶段可回滚到「anon 写 + 本地不丢」实证态；不回退到 `USING(true)`。
- 关键回滚：S2 DDL 前全量只读导出快照（`db_exec_sql` read 导出全表）；S1 改码前副本备份 `server.js`。

---

## 6. 红线（不可逾越）

- 探针零真实写云库；⛔ 绝不触发 OTP 短信 / Agent Mail 真实外发 / 产品码核销。
- 禁整跑 `fhes_release_gate.js`；禁跑 `_sync_all92.js`；禁改 `fhes-data.*.js`。
- 部署须主理人当轮显式授权；本底稿落盘 ≠ 授权。
- ⛔ **零裸 DDL**：任何云表策略变更须先满足 §4 三前置 + 主理人显式 DDL 授权轮。

---

## 7. 关联文档索引

- `docs/FHES_阶段B_G1G2G3_权威对账底稿_V1.0_2026-11-11.md`（档1 核验 / N1 放宽版 / G1 PRD 边界，仍有效）
- `docs/FHES_阶段B_G1G2G3_增量架构设计_V1.0_2026-11-11.md`（§21.1 档1 / §11 fid 设计，须按本件决策 A/B/C 修订）
- `docs/FHES_N1_relay凭证迁移设计_V1.0_2026-11-11.md`（旧 S2/S4 路径，已被 N1 替代方案取代，仅作历史）
- `docs/FHES_N1_平台能力申请_服务端令牌交换_V1.0.md`（平台能力缺口，非工程缺口）
- 本轮日志 `C:/Users/24826/WorkBuddy/2026-10-07-23-14-36/.workbuddy/memory/2026-11-12.md`（诊断实证）

---

## 8. 下一步

1. 本底稿定稿 → 呈主理人。
2. **工程师进入 P2-S1（relay 改 client-JWT 代理写 + fid_* 独立表代码）须主理人另轮显式授权**（零 DDL）。
3. **P2-S2 云 DDL（建 fid_* 表 + RLS 分层）须单独 DDL 授权轮**，且须先满足 §4 三前置。
4. 档1 同步部署（V1.0 §4）仍为零代码改动最高杠杆项，可独立推进。
