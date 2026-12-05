# FHES 阶段 B「G1/G2/G3 fid 云端归户 + 完整 RLS 闭环」权威对账底稿 V1.0

> 文档编号：XYG-FW-STGB-03 / V1.0　日期：2026-11-11　状态：✅ 权威对账底稿定稿（工程师实现轮的唯一规格依据）

## 0. 文档性质与铁律

- 本件是阶段 B 实现轮的**唯一权威规格**。四路底稿（增量 PRD / 增量架构设计 / N1 凭证迁移设计 / N3 取证）为输入，本件为裁决收敛后的可执行规格。
- ⛔ **工程师动码前置**：本件定稿 **+** 主理人当轮显式部署授权，二者齐备方可动码。本件落盘 ≠ 授权部署。
- 本轮（档 1）零云库 DDL/DML/GRANT/POLICY、零 relay `server.js` 改动、零客户端 6 副本重建；仅顾问端 `src/consultant/app.js` 4 处编辑 → 触发 3 副本重建 + 6 处门禁锁刷新。
- 探针零真实写云库；⛔ 绝不触发 OTP 短信 / Agent Mail 真实外发 / 产品码核销；禁整跑 `fhes_release_gate.js`；禁跑 `_sync_all92.js`；禁改 `fhes-data.*.js`。

## 1. 裁决汇总（D-1 ~ D-10）

| 编号 | 裁决项 | 结论 |
|---|---|---|
| D-1 | 启动完整实施轮 | ✅ 是；但须先有本底稿，部署另轮授权 |
| D-2 | N1 凭证迁移 | 先做设计（零 DDL）；已交付 N1 设计 V1.0 |
| D-3 | P0-02 配置中心 | 视为闭环（运营级统一配置中心不做，归 P1-02） |
| D-4 | fid 落点口径 | 采用代码实证：fid 经 relay 落 lrDReX，非 6QA9X；「两云不互通」不推翻 |
| D-5 | S3 客户端去桩 | 不启动；归户全放 relay 侧 |
| D-6 | family_id claim | C→A：档 1 过渡（服务端映射 + 客户端判定/留痕），档 2 成员关系表 + RLS 子查询 |
| D-7 | G3 闭环范围 | 仅限 `fhes_visits` 一张表；其余 9 表归 N1 |
| D-8 | relay `server.js` 可改 | 可改，但部署另轮授权；档 1 下实际零改动 |
| D-9 | 探针 JWT 来源 | 复用既有已登录会话，⛔ 绝不触发 OTP |
| **D-10** | **实现档位** | **档 1 本轮 + 档 2 中期（推荐）** |

## 2. 事实基线（已实证，代码为权威源）

- **N-01/N-02**：fid 键族经 `POST /api/user/:id` → relay `server.js:363` `pUpsert('users')` → lrDReX `fhes_relay_store`；客户端 `fhes-workspace.html:18944-18960`、顾问端 `app.js:6493` 的 `API_BASE` 同为 advisor-workbench 域。`saveToFid` 桩（`:23366-23370`）注释是未实现意图。「两云不互通」不推翻——跨云实质是「顾问端 lrDReX JWT 无法读写 6QA9X 结构化表」。
- **N-03~N-05**：SDK `createCloudFetch` 恒设 `x-wb-webapp-access-key`，仅无 `Authorization` 时注入 `Bearer <JWT>`；`getAccessToken()=(await sessions.ensure())?.accessToken`。JWT 化**不改** `fhesCloudCons()` 配置；当前 42501 根因 = 无会话 → anon。
- **N-06**：SDK 无 `claims`/`setSession`/自定义 token hook（0 命中），前端无法注入 `family_id` claim。
- **N-07**：`rebuildFrom()` 只加载既有 collection，新增 `fid_*` 须扩展白名单（T94 `redeems` 已踩此坑）。
- **N-09**：`fhes_visits` 14 列无 `test_id`，探针用 `visit_id` 前缀 `fid_probe_*`。
- **N-10**：relay 代理通道已在线（顾问端 `app.js:6543-6545`/`7114-7118`/`6748-6753`/`6772-6776`/`6986-6992`）。`server.js:268` `/api/all` **全量 DB 裸返（零过滤）**；`:22/:52` `users` 已在 `rebuildFrom` 白名单 ⇒ 档 1 天然规避 N-07。

## 3. 实现总方案

- **选型**：relay 代理中转（同云权威归户）。A1/G2 回写经 relay `/api/*`，绝不假设两云直连、绝不顾问端直写 6QA9X、绝不把 service_role 投影到 6QA9X；`fhes_visits` 的 JWT 直连写仍是 G3 验收对象，不得改成 relay 代理。
- **档位裁定（D-10）**：
  - **档 1 本轮**：复用 `DB.users[uid].selfData` 的 `wb_fhes_fid_<fid>_visit_<visit_id>` 兄弟键（键名天然幂等），零新增端点、零 relay 改动、仅顾问端 `app.js` 4 处 → 3 副本 + 6 锁。
  - **档 2 中期**：新增 `/api/fid/*` + 6 个 `fid_*` 权威集合 + `rebuildFrom` 白名单，使 D-6 服务端强制过滤同轮兑现；与 N1 S2 凭证切换强耦合，另轮授权。

## 4. 按数据域安全边界裁定（防误读，fid-arch §23.8 口径）

- **G1 归户 blob**（`DB.users[uid].selfData` 的 fid 键族）：档 1 下跨家庭隔离**退到客户端** `fidConsentGate()` UI 判定 + `fid_audit` 留痕，服务端无隔离判定点（`server.js:268` 已实证）。属「隔离目标降级而非达成」，须显式登记过渡期例外，关闭条件 = 档 2 / N1。
- **G3 `fhes_visits` 三策略 RLS**：在 PostgREST 层仍成立、不打折（own 通 / foreign 42501）。
- 底稿既不得写「档 1 = 无服务端安全边界」，也不得写「档 1 = 安全目标全保住」，须表述为「**归户键族 blob 降级 + 结构化表 RLS 不动**」。

## 5. 精确改动清单（本轮 = 档 1）

### 5.1 顾问端 `src/consultant/app.js`（4 处，触发 3 副本重建 + 6 锁刷新）

1. `consAcctBoot`（~`:10947`）会话缓存：写入前确认 `sessions.ensure()` 有效，拿 `user.id` 作 `advisor_id` 来源。
2. `consVisitCloudUpsert`（`:7568-7600`）会话门 + snap 注入：在 `:7563` 之后、`:7585` `db[op](snap)` 之前，强制 `snap[0].advisor_id = session.user.id`（不取本地 `window.CONS_ACCT.uid`，防伪造/空）；会话缺失则落 `fhes_visits_pending_sync` 队列，不 42501 裸奔。
3. `visitCreate`（`:7662`）`family_id`：本轮**不**注入真实 fid（P0-01 未归户），保持 `''`；真实注入随 fid 归户（档 2 / P0-01 闭环）另轮。
4. `visitWriteBackToFamily`（`:7988`）+ `consVisitFinish`（`:7734`）补调用点：把 `fhes_visits` 经 relay 代理回写家庭成员（档 1 落 selfData 兄弟键），失败留痕不静默。

- `fhesCloudCons`（`:10489-10496`）**不改**（N-03~N-05 已证 JWT 化无需改配置）。

### 5.2 relay `fhes-relay-svc/server.js`：本轮零改动

档 1 复用既有 `/api/user/:id` + `users` 白名单，不新增 `/api/fid/*`、不扩展 `rebuildFrom`。

### 5.3 客户端 6 副本：本轮不启动 S3

`saveToFid` 去桩顺延（D-5）；归户能力由 relay 侧承接。客户端 6 副本 / `consultant_md5_lock` 不刷新。

### 5.4 门禁/锁触发面

仅顾问端 3 副本（以 `_verify_advisor_slot.js` ZERO_REG 为准）+ 6 处锁：`contract_points.json:54`、`_preflight_consultant_src.js:23`、`_verify_advisor_slot.js:78-82`、`三副本字节数`。

## 6. 分阶段与回滚点

- **S0** 本底稿定稿 → **S1** relay 侧（档 1 零改动，跳过）→ **S2** 顾问端 `app.js` 4 处 + 3 副本 + 6 锁 → **S3** 客户端（不启动）→ **S4** 云端策略层（档 2，单独 DDL 授权轮）→ **S5** 探针 + 线上取证。
- 每阶段可回滚到「anon 42501 + 本地不丢」实证态；不回退到 `USING(true)`。

## 7. 验收闸门

- **产品验收**：PRD V1.1（33 条 AC，Tier-1 措辞）— 引用 AC-G1-01~16 / AC-G2-01~06 / AC-G3-01~05 / AC-NF-01~06。
- **架构探针**：P0 own-write 201 / P1 own-read / P1b family-read 静默空≠假绿 / P2 foreign-write 42501 / P2b 空归属 42501 / P3 foreign-read / P4 anon 42501 / P5 CRUD；变异真红 + 零残留自清理。
- **判据（真红零假绿）**：基线全绿 + 每组精确变红 + 红集合两两不同 + RESTORED 复绿 + 禁「删变异/改断言」消红 + 零污染（6 项前后快照相等：/api/health、/api/acq byChannel、email_queue pending、正式码 used_count、fhes_visits count、events/notifications 行数）。

## 8. 红线（不可逾越）

- 探针零真实写云库；⛔ 绝不触发 OTP 短信 / Agent Mail 真实外发 / 产品码核销。
- 禁整跑 `fhes_release_gate.js`；禁跑 `_sync_all92.js`；禁改 `fhes-data.*.js`。
- 部署须主理人当轮显式授权；本底稿落盘 ≠ 授权。

## 9. 关联文档索引

- `docs/FHES_阶段B_G1G2G3_增量PRD_V1.1_2026-11-11.md`（验收源，Tier-1 定稿中）
- `docs/FHES_阶段B_G1G2G3_增量架构设计_V1.0_2026-11-11.md`（坐标源，§21.1 档 1）
- `docs/FHES_N1_relay凭证迁移设计_V1.0_2026-11-11.md`（9 表收紧，零 DDL）
- `_work_audit/n3_cloud_forensics_2026-11-11.md`（云表异常结案）
- `docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`（状态口径）

## 10. 下一步

1. `fid-pm` 按 D-10 收口 PRD V1.1（Tier-1 措辞）。
2. 本底稿定稿后呈主理人；**工程师进入实现须主理人另轮显式部署授权**。
3. 档 2 / N1 / 客户端 S3 均另轮，不在本轮。
