# FHES N1 relay 凭证迁移 · 执行计划 V1.0（带闸口）

> 上位文档：`docs/FHES_N1_relay凭证迁移设计_V1.0_2026-11-11.md`（设计·零执行）、`docs/FHES_阶段B_G1G2G3_权威对账底稿_V1.0_2026-11-11.md`（D-2 另轮授权）。
> 本文档 = 将设计转为**可逐步落地的执行规格**，每步真实落云前设 go/no-go 闸口（主理人显式授权）。
> **状态**：S1 已完成（只读）；S2–S5 待主理人逐项授权执行。

## 0. 执行总原则（红线）

- 推荐凭证模型（**V1.1 修订**）：**relay 以合成服务账号（email+password）登录取 JWT 写枢纽表（RLS 放行 `auth.uid()='<svc_uid>'` + `REVOKE anon`），前端仅持 anon `publishableKey` 且不再直写/直读云表**；收紧枢纽表 RLS 时 relay 因命中 `auth.uid()='<svc_uid>'` 策略不断链。⚠️ 原「service_role key」方案因平台不暴露 service_role 废弃（见设计 V1.1 顶部修订）。
- ⛔ **最高风险**：在 relay 凭证未切到 `service_role` 之前就 `REVOKE anon`，会瞬时打断 T94 巡访 / P2-02 归因 / email_queue 三条活跃链路，并可能触发 ACTIVE 的 Agent Mail **真实外发**。→ 严格执行 S2 先于 S3/S4。
- ⛔ 任何 `email_queue` 改动不得构造 `status=pending` 真实收件人；禁禁用/触发 Agent Mail 旁路自动化（`6ff69362-…`，HOURLY）。
- 每步前后对比 6 项快照（行数 / anon GRANT / 策略数），零污染；失败即回滚到上一步实证态。

## 1. S1 影子验证（✅ 已完成·只读）

2026-11-11 实测（lrDReX `wbapp_lrDReXkYidh0zgWetbmYVG`）：

| 表 | 当前策略 | anon GRANT | 行数 | 分级 |
|---|---|---|---|---|
| `profiles` | `prof_all` ALL true/true | 全 DML | 0 | 🔴 顾问端直连读 |
| `quick_life_results` | `qlr_all` ALL true/true | 全 DML | 0 | 🔴 顾问端直连读 |
| `fhes_fbin_deep_bank` | `fbin_all` ALL true/true | 全 DML | 1 | 🔴 顾问端直连读 |
| `fhes_relay_store` | `store_all` ALL true/true | 全 DML | 13 | 🔴 枢纽·活跃 |
| `fhes_relay_events` | `events_all` ALL true/true | 全 DML | 0 | 🔴 枢纽·归因 |
| `fhes_data_overrides` | `fdov_all` ALL true/true | 全 DML | 0 | 🟢 空表 |
| `fhes_data_override_history` | `fdovh_all` ALL true/true | 全 DML | 0 | 🟢 空表 |
| `fhes_events` | `fev_all` ALL true/true | 全 DML | 0 | 🟢 空表/无写入 |
| `fhes_relay_probe2` | `probe2_all` ALL true/true | 全 DML | 1 | 🟢 探针表 |
| `fhes_visits` | `service_all`+`family_read`+`advisor_owner` | **无**（已 REVOKE） | 0 | 🟡 已收敛空窗 |

**⚠️ 范围外新发现（已裁决：纳入本轮收紧）**：`v_wec_records`（视图）具 `anon SELECT` + `authenticated` 全权限 + `service_role` 全权限，**不在设计 10 表清单内**。主理人裁决：纳入本轮 N1 收紧（`DROP` 视图策略(若有) + `REVOKE anon` 含 SELECT）。先只读确认其底层表与数据敏感性，再执行。

## 2. S2 relay 切服务账号 JWT（闸口 1 · 需主理人创建服务账号 + 重部署授权）

目标：relay `fhes-relay-svc/server.js` 内置 `@tencent-ai/workbuddy-cloud-sdk`，以**合成服务账号**（凭据存于部署目录 `relay_secret.key`）`signInWithPassword` 登录取 JWT，使 `cloudUpsert`/`cloudAppendEvent` 经 `auth.uid()='<SVC_UID>'` 策略写枢纽表，与枢纽表 RLS 收紧解耦。

- 改动点（本地 `server.js`，不部署）：
  - 引入 SDK：`const { createWorkBuddyCloud } = require('@tencent-ai/workbuddy-cloud-sdk')`；`const cloud = createWorkBuddyCloud({ endpoint: CLOUD_ENDPOINT, publishableKey: CLOUD_KEY })`（`CLOUD_KEY` 仍为公开 publishableKey，保留 `x-wb-webapp-access-key` 头）。
  - `boot` 期 `await cloud.auth.signInWithPassword({ email, password })`（凭据来自 `relay_secret.key`/`.relay_secret`/`relay_secret.key.txt`）。
  - `:38` `cloudReq` 在既有 `x-wb-webapp-access-key: CLOUD_KEY` 之外，追加 `Authorization: 'Bearer ' + (await cloud.auth.getSession()).data.accessToken`；401/42501 时重登并重试一次。
  - `relay_secret.key` 内容改为 `email|password`（或 JSON），**不再是 service_role key**（平台不暴露 service_role）。
- **前置依赖（已决·2026-11-11 续轮）**：经核查 `workbuddy_cloud_service` 技能，**平台不向用户/部署应用暴露 service_role key**（provider 密钥留服务端、永不返回），故原 service_role 方案废弃，改走服务账号 JWT（设计 V1.1 §3.1′）。`relay_secret.key` 由主理人写入服务账号 email+password。
- **验证（S2 后、S3 前）**：relay 以服务账号 JWT 写 `fhes_relay_store` 一条测试 collection（如 `n1_probe_s2`）成功、`pUpsert` 落库即删；anon REST 写 `fhes_relay_store` 仍 42501（默认拒绝）。

## 3. S3 低风险空表组收紧演练（闸口 2）

对象：`fhes_events`、`fhes_data_overrides`、`fhes_data_override_history`、`fhes_relay_probe2`（0/1 行、无业务写入、relay 改走 service_role 后零影响）。

逐表（示例 `fhes_events`，其余替换表名/策略名）：
```sql
-- 执行（mode=migrate，单条）：空表组 = 锁死（无策略=默认拒绝）
DROP POLICY IF EXISTS fev_all ON fhes_events;
REVOKE ALL ON fhes_events FROM anon;
-- 不新建策略：relrowsecurity=true 且无策略 ⇒ 全角色默认拒绝（含 anon/authenticated/service账号）
-- service_role 仍持 GRANT+BYPASSRLS（migrate 通道不受影响）
```
回滚：
```sql
CREATE POLICY fev_all ON fhes_events FOR ALL USING (true) WITH CHECK (true);
GRANT ALL ON fhes_events TO anon;
```
策略名映射：`fdov_all`(fhes_data_overrides)、`fdovh_all`(fhes_data_override_history)、`probe2_all`(fhes_relay_probe2)。

## 4. S4 枢纽组收紧（闸口 3 · 最高风险，须 S2 完成且读路径已决策）

对象：`fhes_relay_store`(13 行🔴)、`fhes_relay_events`(0 行🔴)。

```sql
-- 枢纽组：relay 仍须写，故放行服务账号 uid（会话常量，对全表为真）
DROP POLICY IF EXISTS store_all ON fhes_relay_store;
REVOKE ALL ON fhes_relay_store FROM anon;
CREATE POLICY store_svc ON fhes_relay_store
  FOR ALL USING (auth.uid() = '<SVC_UID>') WITH CHECK (auth.uid() = '<SVC_UID>');
DROP POLICY IF EXISTS events_all ON fhes_relay_events;
REVOKE ALL ON fhes_relay_events FROM anon;
CREATE POLICY events_svc ON fhes_relay_events
  FOR ALL USING (auth.uid() = '<SVC_UID>') WITH CHECK (auth.uid() = '<SVC_UID>');
-- 保留 authenticated/service_role 既有 GRANT；仅 REVOKE anon
```
回滚同 S3 形态（`store_all`/`events_all`，先 DROP `store_svc`/`events_svc`）。

**✅ 读路径裁决（主理人选定 B）**：顾问端 `app.js` 直连读 `quick_life_results`(:10594/10632/11588)、`fhes_fbin_deep_bank`(:5251)、`profiles` 改走 relay `/api/*` 代理读回，随后对这 3 张表也全 `REVOKE anon`（含 SELECT）→ 彻底消除 anon 可读面。

**S4-B 读代理化子轮（独立代码闸口，须 S2 完成后实施）**：
- relay 新增只读代理端点族（service_role 查云表、按白名单返回，不暴露写）：`/api/read/quick_life_results`、`/api/read/fhes_fbin_deep_bank`、`/api/read/profiles`（或通用 `/api/read/<table>` + 表名白名单，禁 `fhes_relay_store`/`email_queue`/`notifications`/`productcodes`/`transfers`）；鉴权沿用 `?sharecode=` + body `ref`（A-5 不引入自定义头）。
- 顾问端 `app.js` 三处直连读改为 `apiGet('/api/read/...')`：`quick_life_results`(:10594/10632/11588)、`fhes_fbin_deep_bank`(:5251)、`profiles`(:10584 upsert 前读)。`fhesCloudCons()` 配置不改（仍 anon 建客户端，但不再直读云表）。
- 触发顾问端 3 副本重建 + 6 处门禁锁刷新（同档1 闸口）；部署另轮授权。
- 顺序：S2（relay 切 service_role）→ S3（空表组）→ **S4-B 读代理代码轮（relay 端点 + 顾问端改 + 3 副本）** → S4 枢纽组 REVOKE → S5 验证。即读代理代码须在 S4 REVOKE 之前上线，否则顾问端读先断。

## 5. S5 全量收口验证（闸口 4）

- `db_list_rls`：9 表原 `ALL(true)` 策略已 DROP，`fhes_visits` 三策略不变。
- `db_exec_sql mode=read` 复核 `role_table_grants`：9 表 anon 无 GRANT；`service_role` 全权限保留。
- 端点冒烟：`/api/health`、`/api/acq`、`/api/productcode/redeem`、`/api/email_queue`（GET）全 200；T94 巡访产品码 redeem 链路零中断；Agent Mail 自动化未触发异常外发（pending=0）。
- 回滚预案常驻：若 S4 后出现链路中断，按 §3/§4 回滚 SQL 逐表复位至 S1 态。

## 6. 与档 2 / S3 的依赖

- 档 2（`/api/fid/*` + 6 `fid_*` 集合 + `rebuildFrom` 白名单）须在 **S2 之后**实施：relay 用服务账号 JWT 才能安全写新集合而不被收紧打断；档 2 代码作为本地改动起草，部署另轮授权。
- 客户端 S3 去桩（`saveToFid` 桩）须在 **档 2 relay 端点就绪**后实施，且触发客户端 6 副本重建 + 资产闸 + 四戳（独立授权面）。
