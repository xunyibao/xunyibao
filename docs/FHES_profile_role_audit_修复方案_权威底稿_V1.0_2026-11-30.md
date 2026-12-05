# FHES `profile_role_audit` 修复方案·权威底稿 V1.0

- 日期：2026-11-30
- 范围：新云 `7JURFAAY5E` / `wbapp_VTpCS5dkUaWmo6a6m2t7S9` 的 `public.profile_role_audit`
- 性质：**只读取证 + 方案定稿**。本底稿不含任何 DDL、线上写、部署或 git commit。
- 定位：R2 底稿已明确「`fhes_visits` / `profile_role_audit` 为空壳表 / 零策略，独立缺陷，与 R2 无关，另案」；本底稿即该另案的定稿。

---

## 一、只读取证结果（本轮实采）

| 维度 | 实测值 | 判读 |
|---|---|---|
| 表结构 | `id text PK`, `uid text`, `from_role text`, `to_role text`, `actor_uid text`, `reason text`, `created_at timestamptz DEFAULT now()`（7 列） | 与 `_rls_p2_escalate.sql` DDL 完全一致 |
| RLS 开关 | `relrowsecurity=true`，`relforcerowsecurity=false` | 已启用，未 FORCE（与 E 项 RLS 双保险口径一致） |
| `pg_policies` | **0 条** | 默认拒绝，非策略丢失 |
| GRANT | owner `cloudbase_postgres_postgres_n00gww1u` 全 7 项（可转授）；`service_role` 全 7 项（不可转授）；**anon / authenticated / PUBLIC 均无** | 与 escalate 脚本 `REVOKE ALL ... FROM PUBLIC, anon, authenticated` 吻合 |
| 有效权限 | `anon SELECT/INSERT=false`；`authenticated SELECT/INSERT=false`；`service_role INSERT=true` | 应用侧不可读写；`service_role` 为平台内部角色，relay 无此凭据 |
| 数据行数 | **0** | 从未产生审计记录 |
| 生产代码引用 | `src/consultant/app.js`、`_publish_relay_newcloud/server.js`、`fhes-relay-svc/server.js`、三份 `publish-personal/*.html` 均 **0 命中** | 无运行时调用方 |

### 文本引用面（全仓 4 个文件，经限定 glob 复核）

1. `docs/FHES_R2_身份注入_权威底稿_V1.0_2026-11-30.md:36` — 声明另案，不并入 R2。
2. `_rls_p2_escalate.sql:51-63` — 建表 + `ENABLE RLS` + `REVOKE ALL`；人工升级 UPDATE/INSERT 为注释模板，**不自动执行**。
3. `_rls_p2_rollback.sql:47` — `DROP TABLE IF EXISTS public.profile_role_audit;`（P2 回滚一并回退）。
4. `_verify_p2_self_service.js:172-175` — A8 静态断言，校验 escalate 脚本文本含建表 / RLS / REVOKE 三要素。

### 跨云状态

- 旧云 `wbapp_lrDReXkYidh0zgWetbmYVG` 本轮查询返回 `401 ACCESS_TOKEN_INVALID`，**不可达**。
- 因此不对旧云该表状态作任何结论；新旧一致性本轮无法取证，不写进判据。

---

## 二、设计意图回溯：零策略是设计态，不是缺陷

`_rls_p2_escalate.sql` 头部原文（第 32-36 行）：

> 审计表不给 anon / authenticated / PUBLIC 任何 GRANT（含 SELECT/INSERT/UPDATE/DELETE）；
> 再叠加 ENABLE ROW LEVEL SECURITY 且故意不建任何 policy → 默认拒绝，
> 双保险确保即使误加 GRANT，非 migrate 会话仍无法读写审计表。
> migrate（管理员）绕过 RLS，是该表唯一合法写入方。

即：**RLS on + 0 策略 + 零应用角色 GRANT 正是预期的「双保险默认拒绝」形态**。本轮实测与之逐项吻合。因此该表不存在越权读写的开放面，也不存在「策略漏建导致业务读空」的断链——因为它本就没有业务调用方。

---

## 三、为什么原用途已失效

| 原设计前提（P2/W4，11-26） | 当前事实 |
|---|---|
| 角色唯一真值在 `profiles.role`，人工升级靠 `UPDATE profiles SET role='senior'|'admin'` 并写审计 | T01 三表已上线：角色真值在 `user_roles(active)`，`profiles.role` 按 D5 恒为 `consultant`；该 UPDATE 路径已废弃 |
| 主理人 Console 经 migrate 人工升级 | D4 角色升级由超管审批；D6 自助升级仅限个人用户→顾问且暂不打通；两条路径均不写本表 |
| 管理员 Console 可直接读审计行复核 | 运行时零引用，无任何页面/端点读取 |

结论：该表是**换云时随 P2 脚本组一并继承的遗留空壳**，其业务语义已被 T01 三表取代。

---

## 四、修复方案对比

| 方案 | 具体动作 | 线上写 | 收益 | 风险 / 代价 | 结论 |
|---|---|---|---|---|---|
| **A 归档封存 + 只读防回退门禁**（推荐） | 零 DDL。在底稿中把「零策略」正名为设计态；新增只读门禁脚本固化 RLS on / 0 策略 / 无 anon-authenticated GRANT / 0 行，并配变异测试证明能抓到误加策略或误授 GRANT | **零** | 消除误判、防止未来误改；历史脚本与 A8 断言全部保持有效；零爆炸半径 | 表体保留（7 列、0 行，存储可忽略） | **推荐** |
| **B 彻底下线（DROP TABLE）** | migrate 执行 `DROP TABLE public.profile_role_audit;`，并同步处置 `_rls_p2_escalate.sql` / `_verify_p2_self_service.js` A8 的冻结口径 | 一次 DDL | 清除死表面 | 不可逆；旧云本轮不可达，无法先做跨云一致性；破坏 P2 冻结基线与 A8 静态断言；需重刷门禁文本 | 备选，需单独授权 |
| **C 改造为 T01 角色变更审计** | 复用表结构记录 `user_roles` 变更 | 需 DDL + 写通道 | 补齐角色审计能力 | 被 R2 卡死：database REST 通道 `auth.uid()` 失效；relay 无 `service_role`；若用 `USING(true)` 放行 authenticated 写，任何人可伪造审计行，审计失去意义 | **暂缓，待平台 GUC 修复后另案** |

---

## 五、推荐方案 A 的执行边界（待授权，本轮不执行）

1. 落盘本底稿（已完成）。
2. 新增只读门禁：例如 `_verify_profile_role_audit_guard.js`，离线固化本轮 8 项判据，联网部分只用只读取证快照 JSON，不每次连云端。
3. 变异测试：至少 2 组真红——① 快照里塞入一条 policy；② 快照里给 anon 授 SELECT/INSERT；断言门禁必须 FAIL，恢复后复绿。
4. 项目记忆与决策表登记为「遗留空壳·已封存·非缺陷」。

**明确不含**：任何 DDL、任何线上写、任何部署、任何 `contract_points.json` 自指锁改动、任何 git commit。

---

## 六、禁令与护栏

- 严禁因「零策略」表象而给它补 `USING(true)` 策略——这会把默认拒绝改成默认放行。
- 严禁把它当作 R2 的一部分处理；R2 收紧禁令（`prof_read_auth` 不得收紧为 `id=auth.uid()`）继续有效。
- 不触碰 `profiles` / `user_roles` / `role_permissions` / `fhes_visits`。
- 不运行 `_verify_relay_cloud.js`（整表 DELETE 抹归因史）；不注入 `RELAY_NOTIFY_SECRET`。
- 旧云 401 未解除前，不写任何跨云一致性结论。
- 除非主理人当轮显式授权，不产生 git commit。
