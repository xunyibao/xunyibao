# FHES N1 · lrDReX relay 凭证迁移设计（V1.0 · 2026-11-11）

> **文档编号**：XYG-FW-N1-CRED-01 / **V1.0**　**日期**：2026-11-11　**状态**：✅ 设计定稿 · **待主理人评审**
> **上位文档**：`docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`（§5 N1/N5/N6、§6 D-2、§7 阶段 D）、`docs/FHES_lrDReX_fhes_visits_RLS收紧_对账与回滚_V1.0_2026-11-10.sql`
> **主理人裁决（D-2）**：「先做 relay 凭证迁移设计（不落 DDL）」→ 本件为 N1 独立设计课题产物，与阶段 B（G1/G2/G3）并行但不重叠。
> **取证性质**：全程只读（磁盘 Read/Grep + 云库 `mode=read` SELECT / `db_list_tables` / `db_list_rls` 目录内省）。**零云库写入、零 DDL、零 GRANT、零 POLICY、零代码改动、零部署、零 Agent Mail 自动化禁用或触发。**
> **唯一权威真根**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> **SLOGAN**：询健康之道，祐生命之光

> **【V1.1 修订】2026-11-11 续轮 · 设计 pivot**：原 V1.0 推荐「路径 A = relay 独占 service_role key（rolbypassrls 写枢纽表）」**经核查不可行**——WorkBuddy 云服务的 `service_role` 凭证**不向用户或部署应用暴露**（仅返回 `publishableKey`/anon；provider 密钥「留在服务端、永不返回」，技能 SKILL.md L310–311/L496）。主理人裁决改走 **路径 A′ = 合成服务账号 JWT**：relay 以一个合成用户（email+password）登录取 JWT，RLS 改放行 `auth.uid()='<svc_uid>'` 并 `REVOKE anon`。详见 §3.1′ / §3.7′ / §4.3 S2′ / §6-1′。安全态势更优（无 RLS 绕过）。

---

## 0. 一句话结论与边界声明

**结论**：把 relay 的云库写入凭证从「前端可见的 `publishableKey`(anon) + `x-wb-webapp-access-key` 头」切换为「**仅 relay 服务端持有的 `service_role` key**」后，才有条件对 `fhes_relay_store`/`fhes_relay_events` 两张枢纽表 `REVOKE anon` 并收敛策略，而不打断 T94 / P2-02 / email_queue 三条活跃链路；顾问端直连表（`profiles`/`quick_life_results`/`fhes_fbin_deep_bank`/`fhes_visits`）的 `anon` 收紧必须与阶段 B 的 G3「顾问端 JWT 化」协同，不在本轮单独执行。

> ⛔ **本设计不含执行**。文中所有 `REVOKE`/`GRANT`/`CREATE POLICY`/`DROP POLICY`/`DELETE`/`UPDATE` 语句**一律为示例**，仅用于说明目标态、验证探针与回滚手法，**严禁在本轮或任何未经主理人当轮显式授权的环节执行**。授权清单见 §6。

### 0.1 交付物回报口径（供 team-lead 汇总）
| 项 | 值 |
|---|---|
| 文件绝对路径 | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/docs/FHES_N1_relay凭证迁移设计_V1.0_2026-11-11.md` |
| 推荐凭证模型（一句话） | **relay 以合成服务账号（email+password）登录取 JWT 写枢纽表（RLS 放行 `auth.uid()='<svc_uid>'` + `REVOKE anon`），前端仅持 anon `publishableKey` 且不再直写云表、统一走 `/api/*` 代理；用户 JWT 作为 G3 阶段按身份隔离的后续目标，本设计不依赖它。** 注：原「service_role key」方案因平台不暴露 service_role 而废弃（见顶部 V1.1 修订）。 |
| 最小迁移步数 | **5 步**（S1 影子验证 → S2 relay 切 service 灰度 → S3 低风险空表组收紧演练 → S4 relay 枢纽组收紧 → S5 全量收口验证）；顾问端直连表作为「G3 协同闸门」不并入这 5 步。 |
| 最高风险项 | **在 relay 凭证未切到 `service_role` 之前就 `REVOKE anon`/收紧 `fhes_relay_store` 策略，会瞬时打断 T94 巡访、P2-02 归因、email_queue 三条活跃链路；且 email_queue 与 ACTIVE/每小时的 Agent Mail 旁路自动化耦合，任何误用 `status=pending` 真实收件人的探针都会造成不可撤回的真实邮件外发。** |

---

## 1. 设计输入与现状基准

### 1.1 权威来源清单（真根坐标）
| 来源 | 坐标 / 用途 |
|---|---|
| `fhes-relay-svc/server.js` | `:16` `CLOUD_KEY`（默认 `wbpk_lrDReX…`，publishableKey/anon）、`:17` `CLOUD_HEADER='x-wb-webapp-access-key'`、`:18` `REST`、`:28` `cloudReq` 注入头、`:36-47` `cloudUpsert`/`cloudAppendEvent`/`cloudLoad`、`:268` `/api/all`、`:269-279` `/api/acq`、`:336-343` `/api/email_queue`、`:360-495` POST 路由（`/api/submit/*`、`/api/events`、`/api/productcode/redeem`、`/api/email_queue/sent` 等）、`:668-683` boot 云端加载 |
| `src/consultant/app.js` | `:10489-10496` `fhesCloudCons()`（publishableKey/anon 建客户端）、`:10584` `profiles.upsert`、`:10594/:10632/:11588` `quick_life_results` 读、`:5111-5128` 覆盖层**经 relay `/api/override` 代理**、`:5251` `fhes_fbin_deep_bank` 读、`:5430` 题库**经 relay `/api/submit` 代理**、`:7560-7585` `consVisitCloudUpsert`（直连 `fhes_visits`）、`:10528-10546` 归因看板（经 `/api/acq`） |
| 对账文档 V2.0 | §5 N1（须先解 relay 凭证，否则打断 T94/P2-02/email_queue）、N5（自动化副作用）、N6（禁整跑门禁）；§6 D-2 裁决；§7 阶段 D |
| `fhes_visits` RLS 对账 SQL | 已落三策略 + `REVOKE ALL … FROM anon` 的**先例格式**与回滚脚本 |
| `_work_audit/audit-cloud-report.md` | §3.2 10 表清单/策略/行数、§4 REST 探测判据、§5 自动化状态 |
| 本轮云库只读盘点 | `db_list_tables` / `db_list_rls` / `db_exec_sql mode=read`（行数 + `information_schema.role_table_grants`），结果见 §1.3、§2 |

### 1.2 已实证现状约束（勿推翻 · 直接沿用）
1. **10 表 `relrowsecurity=true`**；仅 `fhes_visits` 已收敛（三策略 + `REVOKE ALL … FROM anon`），其余 **9 表策略清一色 `ALL USING(true) WITH CHECK(true)`**，零隔离。
2. **anon 在 9 表上均持 `DELETE,INSERT,SELECT,UPDATE` 全 DML GRANT**（`fhes_visits` 例外，已无 anon GRANT）。`authenticated`/`service_role` 在 10 表上均为全权限。
3. **relay 与顾问端都只用 `publishableKey`(anon) 直连、不携带用户 JWT**：relay 用 `x-wb-webapp-access-key` 头（`server.js:17/28`）；顾问端用 `fhesCloudCons()`（`app.js:10493-10496`）。→ 在当前凭证下**裸改 GRANT/POLICY 必然打断 T94 巡访、P2-02 归因、email_queue 三条活跃链路**，并扩大顾问端 `fhes_visits` 已有的 42501 空窗。
4. **`service_role` 的 `rolbypassrls=true`**；`db_exec_sql` 的 `migrate` 模式走管理员角色、绕 RLS（改 GRANT/POLICY 的执行通道，本设计不调用）。
5. **REST 探测须去掉 `?sharecode=VKBTMFSNEY`**（否则被 PostgREST 当列过滤器 → `DATABASE_PGRST100`）；但 **`/api/*` 线上取证必须带 `sharecode`**。干净变体命中 `DATABASE_42501 permission denied` 才是权限判定。
6. **Agent Mail 旁路自动化 `6ff69362-dc4b-439b-b873-1bf83594e649` ACTIVE / `FREQ=HOURLY;INTERVAL=1`**，每小时读 `/api/email_queue?status=pending` 并**真实外发**（成功后 POST 回写 `/api/email_queue/sent`）。任何 email_queue 改动须计入影响面；**本设计禁止禁用或触发该自动化**。
7. **`fhes_visits` 已落三策略**：`advisor_owner`（authenticated，`advisor_id=auth.uid()`）、`family_read`（`family_id=coalesce(auth.jwt()->>'family_id','')`）、`service_all`（service_role true）。**`auth.uid()` 在该库返回 `text`**，故归属列须为 text 且 WITH CHECK 两侧类型一致。
8. **跨云不可直读**：客户端云 6QA9X 与顾问/relay 云 lrDReX 不互通，**客户端不直连 lrDReX 任何表**，一切经 relay `/api/*` 间接写入。

### 1.3 本轮只读盘点补证（2026-11-11，`mode=read`，零写入）
对 `wbapp_lrDReXkYidh0zgWetbmYVG` 执行 `db_list_tables`（10 表 RLSOn=true）、`db_list_rls`（12 条策略）、一条 `UNION ALL SELECT count(*)`、一条 `information_schema.role_table_grants` 聚合查询。结果：

| 表 | 策略（`db_list_rls`） | anon GRANT | 精确行数 |
|---|---|---|---|
| profiles | `prof_all` ALL true/true | 全 DML | 0 |
| quick_life_results | `qlr_all` ALL true/true | 全 DML | 0 |
| fhes_events | `fev_all` ALL true/true | 全 DML | 0 |
| fhes_fbin_deep_bank | `fbin_all` ALL true/true | 全 DML | 1 |
| fhes_data_overrides | `fdov_all` ALL true/true | 全 DML | 0 |
| fhes_data_override_history | `fdovh_all` ALL true/true | 全 DML | 0 |
| fhes_relay_store | `store_all` ALL true/true | 全 DML | **13** |
| fhes_relay_events | `events_all` ALL true/true | 全 DML | 0 |
| fhes_relay_probe2 | `probe2_all` ALL true/true | 全 DML | 1 |
| fhes_visits | `service_all`+`family_read`+`advisor_owner` | **无**（已 REVOKE） | 0 |

> 表注释（`db_list_tables`）：`fhes_relay_store` = 「键值型集合快照（users/submits/books/assess/overrides/override_hist），替代本地 data.json」；`fhes_relay_events` = 「P2-02 获客归因行为事件（追加写，按 payload.boundCode 聚合）」；`fhes_visits` = 「巡访任务与状态流转记录，fid 归户后回写 family_id」。

---

## 2. 10 表逐表清单（当前策略 / GRANT / 真实写入方 / 行数 / 业务关键性分级）

### 2.1 写入方图谱（先厘清「谁真的写」，这是不中断设计的前提）
| 通道 | 凭证 | 直连/代理 | 触达的表 |
|---|---|---|---|
| **relay 服务端** | `publishableKey`(anon) + `x-wb-webapp-access-key` | **直连云库 REST** | **仅 `fhes_relay_store`（`cloudUpsert` 所有 collection）与 `fhes_relay_events`（`cloudAppendEvent`）两张表** |
| **顾问端（直连）** | `fhesCloudCons()` anon | **直连云库** | `profiles`（写 upsert）、`fhes_visits`（写 upsert，现被 42501 挡）、`quick_life_results`（读）、`fhes_fbin_deep_bank`（读） |
| **顾问端（代理）** | HTTP `/api/*` | **经 relay** | 覆盖层 `/api/override`、题库 `/api/submit/fhes_fbin_deep_bank`、通知 `/api/notification`、归因看板 `/api/acq`、登录 OTP 等 → 全部落到 `fhes_relay_store` / `fhes_relay_events` |
| **客户端** | 不直连 lrDReX | **经 relay `/api/*`** | `ev()` 归因事件→`/api/events`→`fhes_relay_events`；激活→`/api/productcode/redeem`→`fhes_relay_store` |
| **Agent Mail 旁路自动化** | HTTP `/api/*` + Agent Mail | **经 relay** | 读 `/api/email_queue?status=pending`、回写 `/api/email_queue/sent` → `fhes_relay_store`(collection=email_queue) |

> ⚠️ **关键澄清**：`fhes_data_overrides` / `fhes_data_override_history` / `fhes_fbin_deep_bank`(写) 这三张 lrDReX 独立表**并非**顾问端覆盖层/题库功能的落库点——顾问端相关写入走 relay `/api/override`、`/api/submit`，落到 `fhes_relay_store` 的 `overrides`/`override_hist`/`submits` collection。这三张表是云分离时复制 schema 遗留的**空表/近空表**（0/0/1 行），不构成活跃写入面。

### 2.2 逐表清单（业务关键性分级：🔴 高危活跃 / 🟡 已部分处理 / 🟢 低危空表或探针）

| # | 表 | 当前策略 | 当前 GRANT(anon) | 真实写入方 | 行数 | 分级 | 活跃链路 |
|---|---|---|---|---|---|---|---|
| 1 | `fhes_relay_store` | `store_all` ALL true/true | 全 DML | **relay**（`cloudUpsert`：users/submits/books/assess/overrides/override_hist/notifications/productcodes/rolecodes/email_queue/transfers/redeems）；顾问端+客户端经代理间接写 | **13** | 🔴 | **T94 巡访产品码/redeem/派发、P2-02 归因读、email_queue(+Agent Mail)、覆盖层、题库、通知** —— 全链路枢纽 |
| 2 | `fhes_relay_events` | `events_all` ALL true/true | 全 DML | **relay**（`cloudAppendEvent` ← `/api/events` ← 客户端 `ev()`）；`/api/acq` 读 | 0 | 🔴 | **P2-02 渠道归因**（实时追加写，按 `payload.boundCode` 聚合） |
| 3 | `profiles` | `prof_all` ALL true/true | 全 DML | **顾问端直连**（`app.js:10584` 登录 upsert `id/role/consultant_code/phone`） | 0 | 🔴 | 顾问端云端登录/邀请码 |
| 4 | `quick_life_results` | `qlr_all` ALL true/true | 全 DML | **顾问端直连读**（`app.js:10594/10632/11588` 我的客户/家庭档案） | 0 | 🔴 | 顾问端「我的客户」「客户档案钻取」 |
| 5 | `fhes_fbin_deep_bank` | `fbin_all` ALL true/true | 全 DML | **顾问端直连读**（`app.js:5251` latest bank）；写经 relay `/api/submit` | 1 | 🔴 | 顾问端 L3 深度题库视图 |
| 6 | `fhes_visits` | `service_all`+`family_read`+`advisor_owner` | **无**（已 REVOKE） | 顾问端直连（`consVisitCloudUpsert`，现 42501）；目标按 `advisor_id`/`family_id` 放行 | 0 | 🟡 | T94 巡访云端写入（**当前空窗，骨架≠闭环**） |
| 7 | `fhes_events` | `fev_all` ALL true/true | 全 DML | **无活跃写入**（schema 复制残留） | 0 | 🟢 | 无（6QA9X 侧同名表才承载 4669 行归因） |
| 8 | `fhes_data_overrides` | `fdov_all` ALL true/true | 全 DML | **无活跃写入**（覆盖层已走 relay `fhes_relay_store`） | 0 | 🟢 | 无 |
| 9 | `fhes_data_override_history` | `fdovh_all` ALL true/true | 全 DML | **无活跃写入**（同上） | 0 | 🟢 | 无 |
| 10 | `fhes_relay_probe2` | `probe2_all` ALL true/true | 全 DML | **QA 探针表**（无业务写入） | 1 | 🟢 | 无 |

> **分级依据**：🔴 = 当前由 `anon` 凭证直连读/写且承载线上活跃链路，`REVOKE anon` 或收紧策略会立即断链；🟡 = 已收敛但顾问端未 JWT 化，处于「默认拒绝」空窗；🟢 = 空表或探针表，收紧零业务影响，可作演练组。

---

## 3. 目标凭证模型：三条路径比较与推荐

### 3.1′ 路径 A′ · 合成服务账号 JWT（**推荐 · 替代原 service_role 方案**）
> 平台约束事实：WorkBuddy 云服务的 `service_role` 凭证**不向用户或部署应用暴露**（SKILL.md L310–311「provider 密钥留在服务端、永不返回」、L496「不要臆造 service_role 凭证」）。已部署的 relay（独立 Node 应用）只能拿 `publishableKey`(anon) 通信，无法取得 service_role。故原「路径 A service_role」不可行，改用本路径。
- relay（`fhes-relay-svc/server.js`）内置 `@tencent-ai/workbuddy-cloud-sdk`，以**合成服务账号**（email+password，存于部署目录内 `relay_secret.key`）调 `cloud.auth.signInWithPassword` 登录，取该账号 JWT；`cloudReq`（唯一云端出口）在既有 `x-wb-webapp-access-key: <publishableKey>` 头之外，追加 `Authorization: Bearer <svc_jwt>`。
- 枢纽表 RLS 改为 `FOR ALL USING (auth.uid() = '<SVC_UID>') WITH CHECK (auth.uid() = '<SVC_UID>')` 并 `REVOKE anon`：`SVC_UID` 是会话常量，对该账号**全表为真**（relay 仍能读写全部行），anon 与其他用户均被挡。安全态势优于 service_role 绕过 RLS。
- 前端（顾问端 `app.js`、客户端 HTML）**永远只持 `publishableKey`(anon)**，且不再直写云表（见 §3.6）。

### 3.2 路径 B · 平台网关 access key（现状，不推荐作为终态）
- 即现有 `x-wb-webapp-access-key` + `publishableKey`(anon)（`server.js:16-17/28`）。
- 优点：零改动、当前三条链路在跑。
- 缺点：`publishableKey` 明文硬编码在 `server.js:16` 与 `app.js:10496`（前端 bundle 可见）；`anon` 全 DML GRANT + `ALL(true)` 策略 = **任何拿到该 key 的人可全库读/写/删**。这正是 N1 要消除的根因。**收紧 RLS 必然打断 relay**（relay 亦用 anon）。→ 只能作为迁移期「双活」的一条腿，不能作为目标态。

### 3.3 路径 C · 用户 JWT（`authenticated`）
- 前端登录后取 JWT，PostgREST 带 `Authorization: Bearer <user_jwt>`，命中 `authenticated` + 按 `advisor_id`/`owner_id`/`family_id` 的策略（`fhes_visits` 三策略即此模型）。
- 优点：真正按身份隔离，是 G3 阶段目标态。
- 缺点：需顾问端 JWT 化（`fhesCloudCons` 携带用户 JWT）、snap 注入归属列、fid 归户注入 `family_id` claim —— 均属阶段 B/G3 实现轮前置，**不在 N1 范围**；且 relay 是服务端进程无「登录用户」概念，不适合用用户 JWT 写枢纽表。
- 结论：作为「顾问端/客户端直连表」的长期目标，但 **N1 的 relay 写入不能用它**。

### 3.4 三路径比较矩阵
| 维度 | A service_role(relay 独占) | B 网关 access key(现状 anon) | C 用户 JWT(authenticated) |
|---|---|---|---|
| 能否绕 RLS 写枢纽表 | ✅ `rolbypassrls=true` | ❌ 受策略约束 | ❌ 受策略约束 |
| 收紧 9 表 RLS 时是否断 relay 链路 | ✅ 不断 | ❌ 必断 | ❌ 必断（且 relay 无 JWT） |
| 密钥是否进前端 | ❌ 绝不 | ✅ 已明文 | ✅ JWT 在前端（但按身份限权） |
| 按身份隔离能力 | ➖ 服务端进程无身份 | ❌ 零隔离 | ✅ 最强 |
| 改动面 | relay 凭证 + 云库 GRANT/POLICY | 零（维持现状） | 顾问端 JWT 化 + snap/claim 注入（G3） |
| 适用角色 | **N1 写入枢纽** | 仅迁移期双活腿 | G3 顾问端直连表 |

### 3.5 推荐结论（分层混合，一句话见 §0.1）
**relay 侧采纳路径 A**（服务端独占 service_role）；**前端路径 B 降级为「只读 + 代理」**（anon 仅保留必要的窄读，写统一走 `/api/*`）；**路径 C 作为 G3 后续目标**，本设计不依赖。三者不是互斥单选，而是按「写入方」分层共存。

### 3.6 安全边界（前端绝不接触 service key）
1. `service_role` key **只出现在 relay 服务端运行时内存/环境变量**，绝不进入：`app.js` / 客户端 HTML / `data.json` / 日志 / git / 任何前端 bundle / `server.js` 的默认值常量。
2. `server.js:16` 现有 `CLOUD_KEY` 默认值是 publishableKey（公开件，无机密性）；**新增的服务端密钥不设源码默认值**，缺失时 `CLOUD_ENABLED` 不得静默降级为「本地 data.json 主源」（否则会造成云端数据停写而不自知）——应显式报错并保持告警。
3. 建议在执行轮加一条**静态泄漏扫描**（门禁/预检）：扫描 6 副本 + 顾问端 + relay 源码中是否出现 service key 前缀/`service_role` 字样，命中即阻断。
4. 前端 `fhesCloudCons()` 的 `publishableKey` 保持 anon **原值不变**；任何把 `service_role` key 写进 `app.js:10496` 的改法一律视为致命违规。
5. `service_role` key 与 `publishableKey` **分环境变量存放、分别轮转**，避免误把 service key 当公开件分发。

### 3.7′ 服务账号凭据存放与轮转方案
| 项 | 方案 |
|---|---|
| 凭据形态 | 合成服务账号 = 一个云用户（email+password），由 `workbuddy_cloud_service` Auth 在 lrDReX 创建；**非 service_role key**（平台不暴露）。relay 用其 JWT 写枢纽表。 |
| 存放 | 部署目录内 `relay_secret.key`（主理人已建，现为空）写入 `email:password`（单行 `email|password` 或 JSON `{"email":"...","password":"..."}`），无 trailing 换行；可同步 gitignore。密钥不进聊天、不进 `server.js` 源码、不写 `data.json`、不打日志、不进版本库。 |
| 读取 | `server.js` 引导期 `loadSvcCred()` 从 `relay_secret.key`/`.relay_secret`/`relay_secret.key.txt` 读取；缺失时显式报错并保持告警（不静默降级本地 data.json 主源）。 |
| 登录 | boot 期 `cloud.auth.signInWithPassword({email, password})`；`getSession()` 临近过期自动刷新；`cloudReq` 取 `session.accessToken` 注入 `Authorization: Bearer`。401/42501 时重登并重试一次。 |
| 轮转 | 改 `relay_secret.key` 凭据 → 重启 relay → 观测 §5 探针全绿；回退 = 切回 anon `publishableKey`（秒级）。 |
| 待实施轮验证点（**不臆断**） | ⚠️ SDK 服务端 `signInWithPassword` 是否返回可用 JWT、CDN/npm `@tencent-ai/workbuddy-cloud-sdk@dev` 在 relay 部署态是否就绪 —— **须实施轮以最小探针实测为准**。 |

### 3.8 目标态分层模型（示意，非执行）
```
relay 服务端 ──[service_role key, rolbypassrls]──▶ fhes_relay_store / fhes_relay_events
                                                    （anon 已 REVOKE，策略仅 service_all/收敛）
顾问端 / 客户端 ──[publishableKey anon]──▶ /api/* 代理 ──▶ 同上
顾问端直连(待 G3) ──[用户 JWT → authenticated]──▶ profiles / quick_life_results / fhes_visits …
```

---

## 4. 不中断迁移路径（双写 / 灰度 / 回退 / 逐表顺序 / 验证探针 / 回滚示例）

### 4.1 迁移总原则
1. **先切凭证，后收紧**：任何 `REVOKE`/`DROP POLICY` 之前，relay 必须已稳定运行在 service_role 凭证上（§1.2-3 是硬约束）。
2. **「双写」= 凭证层双活，不是数据层双写**：迁移期 relay 同时具备 anon 旧凭证与 service 新凭证（`RELAY_CLOUD_AUTH_MODE` 开关），**数据仍写同一批表、不复制、不双份落库**，避免 `fhes_relay_store` 出现重复 `(collection,key)` 或事件重复。
3. **灰度**：先影子验证 → 单实例切 service → 观测窗口（至少覆盖 1 个 Agent Mail 小时周期）→ 再逐表收紧。
4. **秒级回退**：凭证层回退 = 环境变量切回 `anon`；RLS 层回退 = 每条收紧都配一条「恢复 anon GRANT + 恢复 `ALL(true)` 策略」的回滚语句（格式沿用 `fhes_visits` 对账 SQL 的回滚脚本）。
5. **逐表顺序**：按「🟢 空表/探针演练 → 🔴 relay 枢纽 → 🟡/🔴 顾问端直连表（G3 闸门）」推进，风险由低到高。
6. **探针零污染**：所有写探针用**唯一可识别的 probe 标识**，且**自清理**；email_queue 探针**绝不构造 `status=pending` 的真实收件人**（§5.3）。
7. ⛔ **禁整跑 `fhes_release_gate.js`**（N6：会真实云写 + `DELETE fhes_relay_events` 整表删）；只做隔离子集变异 + Preflight + A/B 零退化 + CDN 取证。

### 4.2 最小迁移步数 = **5 步**（顾问端直连表为 G3 协同闸门，不并入）

| 步 | 名称 | 云库改动 | 可回退性 |
|---|---|---|---|
| **S1** | service key 影子验证（凭证就位） | **零**（纯只读 + 一条自清理写探针） | 无需回退 |
| **S2** | relay 切 service_role 灰度（双活切换） | **零** GRANT/POLICY 改动 | 秒级（切回 anon） |
| **S3** | 🟢 低风险空表组收紧演练 | 4 表 `REVOKE`+`DROP`+`CREATE` | 单表回滚脚本 |
| **S4** | 🔴 relay 枢纽组收紧 | 2 表 `REVOKE`+`DROP`+`CREATE` | 单表回滚脚本 |
| **S5** | 全量收口验证 + 回滚预案就位确认 | **零** | — |

> **G3 协同闸门（不计入 5 步）**：`profiles` / `quick_life_results` / `fhes_fbin_deep_bank`（顾问端 anon 直连读/写）与 `fhes_visits`（已骨架）的最终 `anon` 收紧，须待阶段 B 的 G3「顾问端 JWT 化 + snap 注入 `advisor_id` + fid 注入 `family_id` claim」完成后另轮授权，否则会扩大 `fhes_visits` 已有的 42501 空窗并打断顾问端登录/我的客户/题库。两种目标态见 §4.5。

### 4.3 每步动作 · 验证探针 · 回滚示例

> ⛔ 下列所有 SQL **一律为【示例 · 禁止执行】**；执行须 §6 主理人当轮显式授权，且逐条以 `migrate`（管理员、绕 RLS）通道执行。

#### S1 · service key 影子验证
- **动作**：relay 具备 `RELAY_CLOUD_AUTH_MODE=service` 能力但默认仍 `anon`；用 service 凭证对两张枢纽表做只读 + 一条自清理写探针。
- **验证探针**（均带 `?sharecode` 走 `/api/*`；REST 目录探测须去掉 sharecode）：
  - `GET /api/health` → `cloud=on`
  - `GET /api/all` → 200，`fhes_relay_store` 的 13 条快照可见
  - `GET /api/productcode?code=VISIT12-20261109-001` → 200，`used_count=0`/`status=active`
  - `GET /api/acq?code=VISIT12-20261109-001` → 200，`byChannel` 字段存在
  - `GET /api/email_queue?status=pending` → 200 `{"email_queue":[]}`
  - 写探针（示例 · 禁止执行，仅说明自清理语义）：
```sql
-- 【示例 · 禁止执行】用唯一 probe 标识写一条，确认 service_role 可写后即删
-- INSERT INTO public.fhes_relay_store(collection,key,data,updated_at)
--   VALUES ('__cred_probe__','s1_probe','{"probe":true}', now());
-- DELETE FROM public.fhes_relay_store
--   WHERE collection='__cred_probe__' AND key='s1_probe';
```
- **回滚**：无（零 GRANT/POLICY 改动）。

#### S2′ · relay 切服务账号 JWT（双活切换）
- **动作**：relay 内置 SDK，`boot` 期以 `relay_secret.key` 中的服务账号登录取 JWT；`cloudReq` 追加 `Authorization: Bearer <svc_jwt>`，保留 `x-wb-webapp-access-key: <publishableKey>`。观测窗口 ≥ 1 个 Agent Mail 小时周期。此时 **anon GRANT 仍在**（双保险），relay 写走服务账号（命中 `auth.uid()='<svc_uid>'` 策略）。
- **验证探针**（三条活跃链路端到端，零核销、零真实外发）：
  - **T94**：`GET /api/productcode/verify?code=…&phone=…`（服务端强校验，不消耗 `used_count`）；或用 `notfound` 参数触发 redeem 影子分支（**不得用真实可核销码**，避免消耗 `used_count`/触发 `dispatch_visit12` 派发）。
  - **P2-02**：`POST /api/events` 一条带唯一 `payload.boundCode='__cred_probe__'` 的事件 → `GET /api/acq?code=__cred_probe__` 应 `total≥1`；随后自清理该 probe 事件（示例 DELETE，禁止执行）。
  - **email_queue**：仅 `GET /api/email_queue?status=pending` 结构校验，**绝不 POST 入队**。
  - `GET /api/notifications`、`GET /api/all` 结构校验。
  - 观测 relay 日志无新增 `[cloud] upsert`/`[cloud] append event` 错误。
- **回滚**：`relay_secret.key` 清空/置无效 + 重启 relay（秒级回退到 anon `publishableKey`）；此时 anon GRANT 未动，链路立即恢复原状。

#### S3 · 🟢 低风险空表组收紧演练（4 表：`fhes_events`/`fhes_data_overrides`/`fhes_data_override_history`/`fhes_relay_probe2`）
- **目的**：在零业务影响的表上验证「`REVOKE anon` → `DROP *_all` → `CREATE service_all`」手法与回滚脚本可用，再推进枢纽组。
- **逐表顺序**：`fhes_relay_probe2` → `fhes_events` → `fhes_data_overrides` → `fhes_data_override_history`（全空/探针表，任意顺序均无业务影响）。
- **收紧示例**（以 `fhes_events` 为例 · 禁止执行）：
```sql
-- 【示例 · 禁止执行】单表收紧（migrate 管理员角色，逐条执行）
-- REVOKE ALL ON public.fhes_events FROM anon;
-- DROP POLICY IF EXISTS fev_all ON public.fhes_events;
-- CREATE POLICY fev_service_all ON public.fhes_events
--   FOR ALL TO service_role USING (true) WITH CHECK (true);
```
- **验证探针**：`db_list_rls` 复核该表仅剩 `*_service_all`；`information_schema.role_table_grants` 复核 `anon` 已无权限；`GET /api/all`、`/api/acq` 等仍 200（这些表无活跃写入，应无感）。
- **回滚示例**（禁止执行，格式沿用 `fhes_visits` 对账 SQL）：
```sql
-- 【示例 · 禁止执行】单表回滚
-- DROP POLICY IF EXISTS fev_service_all ON public.fhes_events;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON public.fhes_events TO anon;
-- CREATE POLICY fev_all ON public.fhes_events FOR ALL USING (true) WITH CHECK (true);
```

#### S4 · 🔴 relay 枢纽组收紧（2 表：`fhes_relay_store` / `fhes_relay_events`）
- **前置闸门**：S2 已稳定、三条链路探针全绿、S3 演练回滚脚本已验证可用。
- **逐表顺序**：先 `fhes_relay_events`（0 行、纯追加写、最易验证）→ 后 `fhes_relay_store`（13 行、全链路枢纽、最后动）。
- **收紧示例**（禁止执行）：
```sql
-- 【示例 · 禁止执行】fhes_relay_events
-- REVOKE ALL ON public.fhes_relay_events FROM anon;
-- DROP POLICY IF EXISTS events_all ON public.fhes_relay_events;
-- CREATE POLICY events_service_all ON public.fhes_relay_events
--   FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 【示例 · 禁止执行】fhes_relay_store（最后一张动）
-- REVOKE ALL ON public.fhes_relay_store FROM anon;
-- DROP POLICY IF EXISTS store_all ON public.fhes_relay_store;
-- CREATE POLICY store_service_all ON public.fhes_relay_store
--   FOR ALL TO service_role USING (true) WITH CHECK (true);
```
  > 说明：`service_role` 因 `rolbypassrls=true` 本就不看 POLICY，`*_service_all` 仅为与 `fhes_visits_service_all` 口径一致、并为将来可能的非 bypass 通道留显式策略；`authenticated`/表所有者 GRANT 保持原状不动。
- **验证探针**（收紧后立刻跑，逐条对照 §5.2 基线）：
  - `GET /api/all` 200 且 13 条快照可读（证明 relay service 写入/读取正常）
  - `POST /api/events` 一条 `__cred_probe__` → `/api/acq?code=__cred_probe__` `total≥1`（证明 `fhes_relay_events` 写未断）→ 自清理
  - `GET /api/productcode?code=VISIT12-20261109-001` 200、`used_count` 不变（证明 `fhes_relay_store` 未断、零核销）
  - `GET /api/email_queue?status=pending` 200、`{"email_queue":[]}`
  - `GET /api/notifications` 200
  - `db_list_rls` + `role_table_grants` 复核 anon 在两表已无权限
- **回滚示例**（禁止执行）：同 S3 格式，对两表分别 `DROP *_service_all` → `GRANT … TO anon` → `CREATE *_all ALL(true)`；或**一步式整体回退** = `RELAY_CLOUD_AUTH_MODE=anon` + 恢复两表 anon GRANT/POLICY（回到 S1 前状态）。

#### S5 · 全量收口验证
- `db_list_tables` 10 表 RLSOn=true；`db_list_rls` 策略数与逐表目标态一致；`role_table_grants` 逐表 anon 权限符合 §4.4 目标态矩阵。
- §5.2 全部观测指标回到基线；三条活跃链路端到端探针全绿；Agent Mail 自动化状态 ACTIVE、pending 队列长度=0、最近一次运行无 error。
- 回滚脚本逐条归档到独立 `.sql`（**本设计仅在文档中给出示例，不落盘执行件**）。

### 4.4 逐表目标态 GRANT / POLICY 设计矩阵（9 表）

| 表 | 本轮目标 anon GRANT | 本轮目标策略 | 执行步 | 备注 |
|---|---|---|---|---|
| `fhes_relay_probe2` | REVOKE 全 DML | 锁死（无策略=默认拒绝） | S3 | 探针表 |
| `fhes_events` | REVOKE 全 DML | 锁死（无策略=默认拒绝） | S3 | 空表残留 |
| `fhes_data_overrides` | REVOKE 全 DML | 锁死（无策略=默认拒绝） | S3 | 空表残留 |
| `fhes_data_override_history` | REVOKE 全 DML | 锁死（无策略=默认拒绝） | S3 | 空表残留 |
| `fhes_relay_events` | REVOKE 全 DML | `events_svc`(`auth.uid()='<SVC_UID>'`) | S4 | 枢纽，relay 服务账号写 |
| `fhes_relay_store` | REVOKE 全 DML | `store_svc`(`auth.uid()='<SVC_UID>'`) | S4 | 枢纽，最后动 |
| `profiles` | **暂保留**（G3 闸门） | 暂保留 `prof_all`，待 G3 收窄为 `id=auth.uid()` | 随 G3 | 顾问端直连写 |
| `quick_life_results` | **暂保留**（G3 闸门） | 暂保留 `qlr_all`；**不得**简单套单列 `=auth.uid()`（见 §8.2 双列语义），目标复合策略须据只读取证结果另设计 | 随 G3 | 顾问端直连读；归属列语义不统一，收紧前须先完成 O-11 只读取证 |
| `fhes_fbin_deep_bank` | **暂保留**（G3 闸门） | 暂保留 `fbin_all`（公开题库读）或改只读代理 | 随 G3 | 顾问端直连读 |
| `fhes_visits` | 已 REVOKE（骨架） | 三策略已落，待 G3 注入归属列后生效 | 随 G3 | 已收敛，不再动 |

> `fhes_visits` 已收敛，本轮**不重复改动**；上表把它列出是为了 10 表全景完整（任务要求 10 表逐表清单）。

### 4.5 G3 协同闸门：顾问端直连表的两种可选目标态（仅设计，不执行）
- **方案 B-1（代理化）**：顾问端 `profiles`/`quick_life_results`/`fhes_fbin_deep_bank` 的读写改走新增 relay `/api/*` 只读端点，前端不再直连云表 → 可 `REVOKE anon` 并保持隔离。优点：与 N1 凭证模型一致、不依赖 JWT；缺点：需新增端点 + 改顾问端 + 刷 `consultant_md5_lock` 六处。
- **方案 B-2（JWT 化，G3 主选）**：顾问端 `fhesCloudCons()` 携带用户 JWT，命中 `authenticated` + 按身份策略（`fhes_visits` 三策略即此模型）。优点：真正按身份隔离；缺点：依赖 G3 全部前置（snap 注入 `advisor_id`、fid 注入 `family_id` claim、真实 JWT 探针 own 通/foreign 42501 变异真红）。
- **共同闸门**：真实 JWT 探针 PASS 之前，不得对这 4 表 `REVOKE anon`；否则复现 `fhes_visits` 当前「默认拒绝」空窗（对账文档 §8-1、§5 N2）。

### 4.6 探针 REST 判据附录（沿用 audit §4）
| 场景 | URL/头 | 期望 |
|---|---|---|
| PostgREST 目录/权限探测 | **去掉** `?sharecode`，`x-wb-webapp-access-key`(anon) | 收紧后 `401 DATABASE_42501 permission denied`；带 sharecode 会 `400 DATABASE_PGRST100`（列过滤器误判） |
| `/api/*` 线上取证 | **必须带** `?sharecode=VKBTMFSNEY` | 200 + 结构字段 |
| service_role 写入验证 | 仅 relay 服务端内部 | 200/201，anon 侧应被 42501 挡 |

---

## 5. 影响矩阵与观测指标

### 5.1 四条活跃链路 + 顾问端读链路影响矩阵
| 链路 | 依赖表 | 当前凭证 | 写入方 | 收紧时断链判据 | 观测探针（如何判断未断） | 回退 |
|---|---|---|---|---|---|---|
| **T94 巡访产品码/redeem/派发** | `fhes_relay_store`(productcodes/redeems/transfers/notifications) | relay anon → 目标 service | relay（客户端/顾问端经 `/api/*`） | `/api/productcode` 非 200；`used_count` 异常自增；`dispatch_visit12` 误派发 | `GET /api/productcode?code=VISIT12-20261109-001` 200、`used_count=0`、`status=active`；verify 影子探针（零核销） | 切回 anon 凭证 / 恢复 GRANT |
| **P2-02 渠道归因** | `fhes_relay_events`(写) / `fhes_relay_store`(间读) | relay anon → 目标 service | relay + 客户端 `ev()` 经 `/api/events` | `/api/events` 写后 `/api/acq?code=` 读不到；`byChannel` 缺失 | `POST /api/events` 唯一 `__cred_probe__` → `GET /api/acq?code=__cred_probe__` `total≥1`；`byChannel` 字段存在；自清理 | 切回 anon / 恢复 GRANT |
| **email_queue + Agent Mail 旁路自动化** | `fhes_relay_store`(collection=email_queue) | relay anon → 目标 service；自动化经 `/api/*` | relay 入队 / 自动化 GET pending + POST sent | `/api/email_queue?status=pending` 结构异常；自动化运行报错；**误探针致真实外发** | `GET /api/email_queue?status=pending` 200 `{"email_queue":[]}`；自动化 `6ff69362…` 状态 ACTIVE/每小时、最近运行无 error | 切回 anon / 恢复 GRANT；⛔ **禁禁用或触发自动化** |
| **顾问端登录/我的客户/覆盖层/题库/巡访** | `profiles`/`quick_life_results`/`fhes_fbin_deep_bank`/`fhes_visits` | 顾问端 `fhesCloudCons()` anon | 顾问端直连 + 部分经 relay 代理 | 页面「云端未就绪」/42501/白屏（参见在办 #75 线上登录根因取证） | 顾问端关键交互无「云端未就绪」；REST own 读通 / foreign 42501（G3 探针） | 保留 anon GRANT 直至 G3 |

> **交叉结论**：S3/S4 的 6 张表收紧**只影响 relay 写入面**（前端不直连这 6 表），因此只要 S2 已切 service，四条链路中前三条均不依赖 anon，可安全收紧；**第 4 条顾问端链路因仍用 anon 直连，被刻意挡在 G3 闸门后**——这正是「不中断」的边界。

### 5.2 观测指标与探针清单（基线取自 audit-cloud-report.md §2/§5）
| 指标 | 基线值 | 采点 | 断链阈值 |
|---|---|---|---|
| `/api/health` | 200 `cloud=on` | 每步前后 | 非 200 / `cloud=off` |
| `/api/all` | 200，`fhes_relay_store` 13 快照 | S1/S2/S4/S5 | 非 200 / 快照缺失 |
| `/api/productcode?code=VISIT12-20261109-001` | 200，`used_count=0`/`status=active`/`max_uses=12` | 每步 | 非 200 / `used_count` 变化（核销污染） |
| `/api/acq?code=…` | 200，`byChannel` 存在 | S1/S2/S4/S5 | 非 200 / `byChannel` 缺失 |
| `/api/email_queue?status=pending` | 200 `{"email_queue":[]}` | 每步 | 非 200 / 出现非预期 pending |
| `/api/notifications` | 200，4 条（含探针） | S2/S4 | 非 200 |
| Agent Mail 自动化 `6ff69362…` | ACTIVE / `FREQ=HOURLY;INTERVAL=1` / 当前空闲 | 观测窗口 ≥1 小时 | 状态非 ACTIVE / 运行 error / 意外外发 |
| relay 日志 `[cloud] upsert`/`append event` | 无新增错误 | 全程 | 出现新错误 |
| `db_list_rls` / `role_table_grants` | 逐表符合 §4.4 目标态 | S3/S4/S5 | anon 权限未清 / 策略残留 `ALL(true)` |
| 顾问端关键页 | 无「云端未就绪」 | G3 闸门前后 | 42501/白屏（当前 `fhes_visits` 已有空窗，属已知、非本轮新增） |

### 5.3 Agent Mail 旁路自动化特别约束（N5）
1. **本设计零触发、零禁用**：不改 `6ff69362-…` 的状态/RRULE/prompt，不 POST `/api/email_queue` 入队，不调用 `/api/email_queue/sent`。
2. **探针红线**：验证 email_queue 链路时**只允许 `GET /api/email_queue?status=pending`（或 `status=sent`）做结构校验**；**绝不构造任何 `status=pending` 且 `to` 为真实收件人的队列行**——一旦入队，ACTIVE/每小时的自动化会真实外发，不可撤回。
3. 若执行轮确需验证「入队→回写」闭环，须 **主理人知情并单独当轮授权 + 受控触发**（对账文档 §7 阶段 0「N5 自动化首跑观察」），且用隔离的假收件人 + 自清理，不计入本 5 步。
4. 观测窗口必须**至少跨越 1 个完整小时周期**，确认自动化在收紧后仍能正常读取队列（即便队列为空）。

---

## 6. 本设计不含执行 · 执行前须主理人另行当轮授权清单

> **本件严格只写设计**：零 DDL / 零 GRANT / 零 POLICY / 零云库写入 / 零代码改动 / 零部署 / 零 Agent Mail 自动化禁用或触发。文中 SQL 全部为【示例 · 禁止执行】。

| # | 待授权事项 | 类型 | 依赖 / 说明 |
|---|---|---|---|
| 1 | **创建 lrDReX 合成服务账号（email+password）取其 `uid`**，实测 SDK `signInWithPassword` 取 JWT + `cloudReq` 注入 `Authorization: Bearer`（§3.7′ 待验证点） | 平台凭据 | 主理人授权后方可创建；`uid` 一经确定即钉入 RLS 策略 |
| 2 | 修改 `fhes-relay-svc/server.js`：引入 `RELAY_CLOUD_SERVICE_KEY` + `RELAY_CLOUD_AUTH_MODE` 双活开关、去掉源码内 service key 默认值 | **代码改动** | 须权威对账底稿落盘后动码（铁律）；刷 relay 相关契约点 |
| 3 | relay 重新部署 / 环境变量注入 / `AUTH_MODE` 灰度切换（S2） | **部署** | 须当轮显式授权部署 |
| 4 | 执行 6 表 `REVOKE anon` + `DROP/CREATE POLICY`（S3 四表 + S4 两表），逐表按 §4.2 顺序 | **DDL/GRANT/POLICY** | 须当轮显式授权；`migrate` 管理员通道；每表配回滚脚本 |
| 5 | 顾问端 4 表（`profiles`/`quick_life_results`/`fhes_fbin_deep_bank`/`fhes_visits`）最终收紧 | **DDL + 顾问端改造** | 须与 G3（JWT 化 / snap 注入 / fid claim）协同，另轮授权；若改 `app.js` 须刷 `consultant_md5_lock` 六处 |
| 6 | email_queue「入队→回写」闭环受控触发（若执行轮确需） | **真实外发副作用** | 须主理人知情 + 单独授权（N5）；⛔ 不并入 5 步 |
| 7 | 探针数据自清理（`DELETE` probe 行） | 云库写入 | 须授权；用唯一 probe 标识，零污染；⛔ 禁整跑 `fhes_release_gate.js`（N6 会整表删 `fhes_relay_events`） |
| 8 | 门禁/契约点刷新、线上取证脚本执行（带 `sharecode`） | 验证 | 随对应实现轮；线上取证一律带 `?sharecode=VKBTMFSNEY` |
| 9 | 回滚脚本落盘为独立 `.sql` 执行件 | 文档→执行件 | 本设计仅在文内给示例，不落盘；执行轮另立文件 |
| 10 | G3 阶段 `quick_life_results` 归属列语义 + 两云数据源定性只读取证（O-11，§8.2） | 只读取证（零写入） | 须在顾问端 4 表最终收紧前完成并复核；由 fid-arch 承接并已报 team-lead；纯 `mode=read` SELECT / 目录内省 |

**执行顺序总闸门**：`§6-1 凭据就位 → §6-2 底稿+代码 → §6-3 部署/灰度 → S1→S2 探针全绿 → §6-4 逐表收紧(S3→S4) → S5 收口`；`§6-5` 恒在 G3 之后。任一探针不达标**立即回退**（S2 切回 anon / 单表回滚脚本），不带病推进。

---

## 7. 风险登记
| # | 风险 | 等级 | 缓解 |
|---|---|---|---|
| R1 | **凭证未切先收紧** → T94/P2-02/email_queue 三链瞬断 + email_queue 误触发真实外发 | 🔴 最高 | S1→S2 硬前置；探针红线 §5.3；秒级回退 |
| R2 | `service_role` key 泄漏进前端/源码/git | 🔴 | §3.6 边界 + 静态泄漏扫描（建议） |
| R3 | `service_role` 鉴权头平台实测与假设不符，relay 静默降级本地 `data.json` 致云端停写 | 🟠 | §3.7 待验证点；明确「缺失时显式报错、不静默降级」 |
| R4 | 顾问端 anon 直连表提前 `REVOKE` → 扩大 `fhes_visits` 42501 空窗 / 顾问端登录白屏 | 🟠 | §4.5 G3 闸门；与阶段 B 串行协同 |
| R5 | 「双写」被误解为数据双份 → `fhes_relay_store` 重复 `(collection,key)` / 事件重复 | 🟡 | §4.1-2 明确「凭证双活、数据零双写」 |
| R6 | 误跑 `fhes_release_gate.js` 整表删 `fhes_relay_events`（N6） | 🟠 | §4.1-7 铁律；只做隔离子集变异 |
| R7 | 收紧后 `authenticated`/表所有者 GRANT 被误删，影响 G3 后续 | 🟡 | §4.3 仅 `REVOKE … FROM anon`，其余 GRANT 原状不动 |
| R8 | `auth.uid()` 返回 `text`，新策略归属列类型不一致致 WITH CHECK 恒 false | 🟡 | 沿用 `fhes_visits` 三策略口径，归属列保持 text |
| R9 | `quick_life_results` 归属列语义不统一（`owner_id` 含 `'share_'` 非 uid 形态、`consultant_id` 大量缺列、顾问端读口径分裂），G3 单列套 `auth.uid()` 会致 `share_` 行恒 false / 未绑定行漏读 → 顾问端「我的客户」断裂 | 🟠 | §8.2 硬前置只读取证（填充率 / 空值率 / `share_` 占比 + 两云数据源定性）；据结果设计复合策略，禁止单列套用 |

---

## 附录 A · 真源坐标索引（复核用）
- `fhes-relay-svc/server.js:16-18/26-47`（凭证与云读写助手）、`:268-343`（GET 路由）、`:360-495`（POST 路由含 redeem）、`:581-589`（email_queue/sent）、`:668-683`（boot）
- `src/consultant/app.js:10489-10496`（fhesCloudCons）、`:10584`（profiles upsert）、`:10594/10632/11588`（quick_life_results 读）、`:5111-5128`（覆盖层走 relay 代理）、`:5251/5430`（题库读/写走 relay）、`:7560-7585`（fhes_visits upsert）
- `docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md` §5 N1/N5/N6、§6 D-2、§7 阶段 D
- `docs/FHES_lrDReX_fhes_visits_RLS收紧_对账与回滚_V1.0_2026-11-10.sql`（三策略 + 回滚脚本格式）
- `_work_audit/audit-cloud-report.md` §3.2（10 表/策略/行数）、§4（REST 判据）、§5（自动化状态）

## 附录 B · 本轮只读盘点语句（已执行，仅 SELECT / 目录内省，留痕）
```sql
-- 已执行（mode=read，零写入）：10 表行数
-- SELECT 'profiles' AS t, count(*) FROM public.profiles UNION ALL ... UNION ALL SELECT 'fhes_visits', count(*) FROM public.fhes_visits;
-- 已执行（mode=read，零写入）：GRANT 现状
-- SELECT table_name, grantee, string_agg(privilege_type, ',' ORDER BY privilege_type)
--   FROM information_schema.role_table_grants
--  WHERE table_schema='public' AND grantee IN ('anon','authenticated','service_role') ...
```
> 除上述 `mode=read` SELECT 与 `db_list_tables`/`db_list_rls` 目录内省外，本轮**未调用任何 `write`/`migrate` 模式，未执行任何 DDL/DML/GRANT/POLICY**。

---

## 8. 评审反馈补录（fid-arch 接口对齐 · 2026-11-11）

> 来源：阶段 B 增量架构设计（fid-arch，`docs/FHES_阶段B_G1G2G3_增量架构设计_V1.0_2026-11-11.md` §22）的接口对齐回执。**保持 V1.0 版本号、不重写上文正文**；本节为对已交付设计的评审补充，**推荐凭证模型 / 最小 5 步 / 最高风险 / 5 步路径均不变**。严格「仅设计、不执行」，零 DDL / 零 GRANT / 零 POLICY / 零云写 / 零代码改动 / 零部署。

### 8.1 三点边界确认无冲突（双向采纳）
- **G3 闸门**：fid-arch §22.2 明确本轮不 `REVOKE` / 不 `DROP POLICY` / 不把 4 张顾问端直连表收紧写进执行范围，并把 G3 完成（own 通 / foreign 42501 变异真红 + 零残留）定为「4 表最终收紧」的前置闸门、另轮授权；目标态**主选本文 §4.5 的 B-2（JWT 化）**（B-1 代理化仅作 `quick_life_results` / `fhes_fbin_deep_bank` 两张只读表的备选、成本更高不推荐），理由是 `fhes_visits` 的 JWT 直连写本身是 G3 验收对象，改走 relay 代理会让真实 JWT 探针失去意义。本文 R4 已被其 §22.2 引用。
- **枢纽 2 表零重叠**：fid-arch 不规划 `fhes_relay_store` / `fhes_relay_events` 的 RLS，与本文 S3/S4 完全解耦。
- **写入方图谱**：采纳，并由 fid-arch 补一手证据 —— `src/consultant/app.js:6543-6545` 注释明写「客户端成员…随 selfData 上云：`DB.users[uid].selfData.data[...]`」「P0-01 顾问端 fid 主索引…`wb_fhes_fid_<fid>_*`（随 selfData 上云）」、`:7114-7118` `pickSelfFidData(u.selfData)→up.fidData`、`:6751-6753/:6774-6776/:6986-6992` 顾问端已在用「GET `/api/all` → 只改目标键 → POST `/api/user/:id`」回写 → **顾问端 fid 快照 100% 来自 relay `users` 集合，从未直读 6QA9X**，进一步佐证本文 §2.1「客户端不直连 lrDReX 任何表、全部经 relay `/api/*` 间接写」。

### 8.2 纳入 G3 收紧前的硬前置（fid-arch O-11，本文新增）
`quick_life_results` **归属列语义不统一**，是 G3 收窄策略前必须先做只读取证的对象：
- `owner_id` 恒有值，但含 `'share_'+共享码` 的**非 uid 形态**（`fhes-workspace.html:6049-6050 / 8333-8334 / 16599-16600 / 21777-21778`）；`consultant_id` 仅当绑定顾问时条件追加，**大量历史行缺列**。
- 顾问端读取口径分裂：`app.js:10594 / :11588` 按 `consultant_id`、`:10632` 按 `owner_id`。
- 风险：单列套 `owner_id=auth.uid()` → `share_` 行恒 false 且「我的客户」按顾问绑定关系断裂；单列套 `consultant_id=auth.uid()` → 漏掉大量未绑定（缺列）历史行。故**不得简单套任一单列**，须据取证结果设计复合策略（属 G3 设计范围，本文不预设）。
- **硬前置只读取证清单**（执行前须完成，O-11 由 fid-arch 承接并已报 team-lead）：① `owner_id` 填充率 / `'share_'` 前缀占比 / 形态分布；② `consultant_id` 空值率 / 填充率；③ **两云同名表数据源定性** —— 6QA9X `quick_life_results` 已按 `qlr_owner_all`（`owner_id=auth.uid()`）收口、4698 行；lrDReX 同名表仍 `qlr_all ALL(true)`、本文实测 **0 行** → **勿假定两云同源**。该取证为纯只读 SELECT / 目录内省，零写入。
- 本文 §4.4 已就地修正 `quick_life_results` 目标态措辞（删除「收窄为 `owner_id/consultant_id=auth.uid()`」的暗示），以本条为准。

### 8.3 新增协同约束（阶段 B 档 2 collection 排序）
fid-arch 阶段 B「档 2（中期）」拟在 `fhes_relay_store` 新增 `fid_*` collection（与本文枢纽表同表）。约束：**任何在 `fhes_relay_store` 新增 collection 的写入，必须排在本文 S2「relay 切 service_role」之后** —— 因 S4 收紧后 `anon` 已无权写该表，先加 collection 会落空。其「档 1」复用既有 `users` 集合的 `selfData` 兄弟键、零 relay 代码改动、零新增 collection，与本文 5 步完全解耦。此约束并入本文 §4.1「先切凭证、后收紧」总原则。

### 8.4 本文据此新增的登记项
- **§6 授权清单新增第 10 项**：G3 阶段 `quick_life_results` 归属列语义 + 两云数据源定性只读取证（对应 O-11），须在 4 表最终收紧前完成并复核；类型 = 只读取证（零写入），依赖 = G3 实现轮前置。
- **§7 风险登记新增 R9**：`quick_life_results` 单列套 `auth.uid()` 致 `share_` 行恒 false / 未绑定 `consultant_id` 行漏读 → 顾问端「我的客户」断裂；等级 🟠；缓解 = §8.2 硬前置取证 + 复合策略，禁止单列套用。

### 8.5 待裁决条件分支 · O-10「档 2 是否同轮」对 N1 排期的影响（fid-arch 提醒，本文不裁定）

> 背景来自 fid-arch 只读取证：D-4~D-7 裁决已回收、阶段 B PRD V1.1 已落盘（00:42）、任务 #160 in_progress；**V1.1 内部档位自相矛盾** —— D-5 `AC-G1-02`（写入 `fid_*` 集合后可读回 / 集合无行 → FAIL）与 D-6 `AC-G3-03`（relay 按 uid→fid 权威映射强制过滤 / 方案 C 与阶段 B 同轮）**隐含档 2**（独立 `fid_*` collection + `POST /api/fid/*` 端点），而 V1.1 §12 O-1/O-5/§10 与 fid-arch §21.1 写「档 1 本轮 · 零新增端点 · 零 relay 改动」。O-10 已升级 P0 必裁、新增 O-12 报 team-lead。**本文不裁定档位，仅登记条件分支对 N1 排期的影响；待 O-10 裁决回收后与 fid-arch 再对齐一次顺序。**

> ⛔ **状态护栏（2026-11-11 · 覆盖上文时间判断）**：据 fid-pm 转达的 team-lead **紧急暂停指令**，`docs/FHES_阶段B_G1G2G3_增量PRD_V1.1_2026-11-11.md` 已由 fid-pm **冻结为「非定稿草稿 / 待 O-10 作废重回写」**，V1.0 未动；D-4~D-7 四项裁决本身不变，但 `AC-G1-02 / AC-G2-01 / AC-G3-03 / §6.1` 落点表述须等 O-10 裁决后再写。故上文对 V1.1「已落盘（00:42）」及 D-5 / D-6 AC 的引用**降格为取证快照，不构成背书、不构成定稿依据**（与 fid-arch 设计文档 §23 顶部护栏同口径）。**本设计不据该冻结稿调整任何 N1 结论**：§8.5 条件分支结论（无论裁 A / B，推荐凭证模型 / 最小 5 步 / 最高风险 / 5 步路径 / 文件绝对路径均不变；档 2 不新增 N1 步）与 V1.1 状态无关，继续有效。O-10 已由 team-lead 立案为待裁项，回收后再与 fid-arch 对齐顺序；在此之前保持「仅设计、不执行」、N1 正文不动。

| 分支 | relay 改动面 | 对 N1 5 步的影响 |
|---|---|---|
| **路径 B · 维持档 1** | 零改动、零新增端点、零新增 collection（复用 `users` 集合 `selfData` 兄弟键） | **完全解耦**：S1–S5 的步数 / 顺序 / 验证探针 / 回滚均不变（§8.3 已覆盖） |
| **路径 A · 本轮上档 2** | 新增 `POST /api/fid/*` 端点 + `rebuildFrom()` / `freshDB()` 白名单扩展（N-07 坑，T94 `redeems` 前车之鉴）；relay 指纹 `39f4e189` / 43,287 B 改变 | **不新增 N1 步**，但落在 §6-2（底稿+代码）/ §6-3（部署）前置，且须满足下列 4 条排序与回归约束 |

**路径 A 下的 4 条约束（本文从凭证迁移视角的增量辨析）**：
1. **§4.1 排序语义精确化**：§4.1「先切凭证、后收紧」约束的是**收紧动作（`REVOKE` / `DROP` / `CREATE POLICY`）**必须在凭证切换之后；对「新增写入端点」真正的硬约束是 **端点生效时 relay 必须已持 `service_role` 凭证** —— 若档 2 端点在 S4 收紧后仍以 anon 写 `fid_*` collection，会命中 42501。故档 2 的**部署生效不得早于 S2 凭证切换生效**；若与 S2 合并为同一次上线则天然满足。
2. **代码改动合并**：S2 本身即需 relay 代码改动（§6-2 引入 `RELAY_CLOUD_SERVICE_KEY` + `RELAY_CLOUD_AUTH_MODE` 双活开关）。档 2 与 S2 分两次 = 两次权威底稿 + 两次部署授权；建议**合并为「一次底稿、一次部署」**，但底稿须把两套改动面（凭证 + `fid_*` 端点 + `rebuildFrom`/`freshDB` 白名单）列全，避免 T94 `redeems` 白名单遗漏重演。
3. **指纹 / 门禁**：relay 指纹变化触发 §6-8 门禁与契约点刷新 + CDN 取证（属 fid-arch O-5 授权项）；须与 S5「全量收口验证」的指纹基线同步，**不可沿用旧 `39f4e189` / 43,287 B**。
4. **回退覆盖新增面**：§4.1「秒级回退 = 环境变量切回 `anon`」在档 2 已上线后，会把 `fid_*` collection 的写入一并打回 42501（该表 anon 已无 GRANT）→ **回退演练必须覆盖档 2 新端点**，并把「档 2 端点在回退后仍可用 / 或按预期降级」列为回退验收判据之一。

> **边界稳定性**：无论 O-10 裁 A 或 B，**推荐凭证模型 / 最小 5 步 / 最高风险 / 5 步路径 / 文件绝对路径均不变**；本条仅为排期条件分支登记，不构成对裁决的预判，也不改动上文正文。

### 8.6 过渡期安全边界例外登记 · `/api/all` 全量裸返（fid-pm 补交 / fid-arch 复核，归 N1 过渡期例外）

> **来源与实证**：`fhes-relay-svc/server.js:268` `if (method === 'GET' && url === '/api/all') { send(res, 200, DB); return; }`；`:255-266` 之前仅 `/api/health`、`/api/assess/clear`、`OPTIONS` 短路，**无鉴权中间件、无 uid/fid 参数解析、无过滤** ⇒ relay 对 `/api/all` 是**全量 DB 裸返**；`src/consultant/app.js:6748-6753` 由前端自行按 `accountId` 挑 uid、再只改兄弟键回写。（fid-pm 补交、fid-arch 独立只读取证复核属实，已写入其设计文档 §23.8。）

**定性（按 fid-pm / fid-arch 一致归属，本文照录不裁定）**
- **既有线上行为、非本轮引入的回归**；归「**过渡期安全边界例外登记 + 归 N1**」。
- **非本轮红线违约、非本轮要修项**。⛔ 若误读为「本轮须改 `/api/all`」会直接撞 **AC-G3-05 零回归红灯**。
- ⇒ **本设计不为它新增任何端点鉴权动作，不在 §8.5 条件分支里追加任何动作**，仅作已知现状登记。
- ⚠️ **推论级、未实证**：网关层是否另有鉴权裁剪响应**未实证**，与 C-01 适用边界同规格标注；本文不臆断「网关有 / 无裁剪」。

**设计边界辨析（本文增量 · 解释为何「登记而不修」）**
- **RLS 收紧与端点鉴权是正交两层**：N1 的 `service_role` 迁移解决的是「relay 以何凭证写云库、从而可安全 `REVOKE anon`」；`/api/all` 裸返是「relay 对外 HTTP 端点无身份判定」。relay 走 `service_role`（`rolbypassrls=true`）读到的即**全量**，故 **RLS 收紧不会自动保护该端点** —— 这是迁移完成后仍然存在的**残留风险**，登记不修。
- 与 §3.6 互补：§3.6 管「`service_role` key 不进前端」，本节管「即便 key 只在服务端，服务端无鉴权端点仍可能把全量数据吐给未鉴权调用方」。二者共同构成完整边界，但后者属既有行为、**不属 N1 修复范围**。
- 未来若收口：会改变 relay 行为 → 触发指纹变更、门禁 / 契约点刷新、CDN 取证与部署授权，且须避开 AC-G3-05 零回归红灯 ⇒ **须另轮主理人当轮显式授权**，不在 N1 5 步内。

**不影响声明**：不影响 §4.1 / §8.3 凭证顺序结论；**推荐凭证模型 / 最小 5 步 / 最高风险 / 5 步路径 / 文件绝对路径均不变**。V1.1 仍冻结为「非定稿草稿 / 待 O-10 作废重回写」、O-10 待裁，本条不改变任何结论、不构成对裁决的预判。

---

> **本件状态**：✅ 设计定稿（V1.0 · 2026-11-11，含 §8 评审补录）。**待主理人评审 + 执行前另行当轮授权**（§6 + §8.4 第 10 项）。本件与阶段 B（G1/G2/G3）并行但零重叠（边界见 §8.1/§8.3）；评审通过前，lrDReX 9 表维持现状（9 表 `ALL(true)` + anon 全 DML GRANT，`fhes_visits` 维持已收敛骨架），三条活跃链路与 Agent Mail 自动化保持原状不受影响。
