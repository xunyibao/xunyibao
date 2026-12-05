# FHES · R2 平台能力申请：database REST 通道 JWT 身份注入（GUC claim 映射）

> 用途：提交 WorkBuddy 平台工单，请求为应用 `wbapp_VTpCS5dkUaWmo6a6m2t7S9` 修复 **database REST 通道未把 JWT 身份注入 Postgres RLS 上下文**的问题，使 `auth.uid()` / `auth.jwt()` 在该通道能正确解析为请求 JWT 的 `sub` / claims。
> 状态：待主理人提交平台。所有结论均经只读取证 + 幂等受控探针实证（探针 PATCH `role=admin` 到本人行，两种结果都不会真改数据，A0/A1 逐字节一致已证）。
> 关联：R1（读链）已绕过；R2 是写链 42501 的根因。本工单求根治；产品侧绕行见配套底稿《FHES_R2_身份注入_权威底稿_V1.0_2026-11-30.md》。

---

## 一、应用标识（请平台据此定位）

| 项 | 值 |
| --- | --- |
| 应用 ID | `wbapp_VTpCS5dkUaWmo6a6m2t7S9` |
| 应用域名 | `xunyibao-test.app.workbuddy.host` |
| 访问网关头 | `x-wb-webapp-access-key: wbpk_VTpCS5dkUaWmo6a6m2t7S9_CMOusTvNZWL7C5IB2yJ4i2omoHs4os1v`（anon publishableKey，网关识别用） |
| 鉴权基址 | `{endpoint}/.cloud/auth/v1` |
| Database REST 基址 | `{endpoint}/.cloud/database/rest` |
| 分享码 | `7JURFAAY5E`（网关层强制校验并剥离，Node 层不可见） |
| 受影响用户（示例） | 新 admin `<UID_REDACTED>`（邮箱 `xunyibao@agent.qq.com`，平台签发的 JWT sub） |

---

## 二、诉求（一句话）

**当 database REST 请求携带合法 `Authorization: Bearer <平台签发的用户 JWT>` 时，网关应把该 JWT 的 `sub` 与完整 claims 注入到本次 SQL 会话的 GUC，使 `auth.uid()` 返回 `sub`、`auth.jwt()` 返回 claims JSON**，与 auth 通道（`/user/me` 能正确识别同一枚 JWT）行为一致。

期望映射（Supabase/PostgREST 通用语义）：

| 平台函数 | 期望读取的 GUC | 期望值 |
| --- | --- | --- |
| `auth.uid()` | `request.jwt.claim.sub`（或 `request.jwt.claims`→sub） | JWT `sub`，本例 `<UID_REDACTED>`（text） |
| `auth.jwt()` | `request.jwt.claims` | 完整 claims JSON（`sub`/`aud`/`iss`/`azp`/`jti`/`iat`/`exp`） |

---

## 三、已实证根因（逐层，附证据）

### 3.1 现象：同一枚 JWT，auth 通道全通、database 通道身份丢失

| # | 路径 | 携带 | 结果 |
| - | - | - | - |
| 1 | `POST /.cloud/auth/v1/signin` `{username:email,password}` | 邮箱+密码 | **200**，返回合法 JWT；解码 `sub=<UID_REDACTED>`、`aud=wbapp_VTpCS5dkUaWmo6a6m2t7S9`、`iss=genie-baas`，claims 完整正确 |
| 2 | `GET /.cloud/auth/v1/user/me` | `Authorization: Bearer <上述 JWT>` | **200**，正确识别身份（证明 JWT 本身有效、网关 auth 通道认得） |
| 3 | `GET /.cloud/database/rest/profiles` | `Authorization: Bearer <上述 JWT>` | 命中 authenticated 角色，但带身份的 SELECT 策略读不到预期行（R1 现象，已用 `USING(true)` 绕过） |
| 4 | `GET /.cloud/database/rest/profiles` | 不带 Bearer（anon） | 命中 anon 的 `prof_read_only USING(true)`，读到全部行 |

### 3.2 决定性证据：受控探针证明 `auth.uid()` ≠ 请求 JWT 的 sub

表 `profiles` 现有策略（pg_policies catalog 只读取证）：

```
prof_self_update  FOR UPDATE TO authenticated
  USING      (id = auth.uid())
  WITH CHECK ((id = auth.uid()) AND (role = 'consultant'))
```

构造**幂等探针**：以新 admin 真 JWT，对本人行发
`PATCH /.cloud/database/rest/profiles?id=eq.<UID_REDACTED>`，body `{"role":"admin"}`，`Prefer: return=minimal`。

判据逻辑：

- 若 `auth.uid()` = `<UID_REDACTED>` → `USING(id=auth.uid())` 命中 → 尝试 UPDATE → `WITH CHECK(role='consultant')` 因 role=admin 拒绝 → **HTTP 42501**；
- 若 `auth.uid()` ≠ sub 或为 NULL → `USING` 不命中 → 0 行更新 → **HTTP 204**，WithCheck 根本不触发。

对照组（6 组）：

| 组 | 请求 | 结果 | 意义 |
| - | - | - | - |
| A0 | anon GET 目标行 | 200 / 1 行（id, role=consultant, code=212675, phone=<PHONE_REDACTED>） | 目标行确实存在 |
| **B1** | **token PATCH role=admin** | **204** | **`auth.uid()` ≠ sub（或 NULL）⇒ 漏洞坐实** |
| B2 | token PATCH 幽灵 id | 204 | 证明 USING 不命中一律 204 |
| B3 | anon PATCH role=admin | 401 `DATABASE_42501 permission denied` | 证明端点可达、RLS 生效、anon 无 UPDATE |
| B4 | token PATCH role=consultant | 204 | 证明带 token 具备 UPDATE 权限（对比 B3） |
| A1 | anon GET 目标行（复核） | 200 / 1 行，与 A0 **逐字节一致** | 证明探针未改动真实数据 |

**结论**：B1=204 且四组对照闭环可信 ⇒ `auth.uid()` 在该 database REST 请求中**未解析为 JWT sub**。网关未把 JWT `sub`/claims 注入 `request.jwt.claim.sub` / `request.jwt.claims`。

### 3.3 旁证：平台未暴露可用服务身份

- 该应用无 `service_role`、无 `client_credentials`、无注入服务身份；relay 仅持 anon publishableKey。
- 历史 N1 工单已实证：password grant / refresh / SDK signInWithPassword 服务端路径全部 401 `invalid_grant ... another client`（详见《FHES_N1_平台能力申请_服务端令牌交换_V1.0.md》）。
- 本工单与 N1 不同：N1 求"服务端拿 JWT"，本工单求"已有用户 JWT 在 database 通道被正确注入身份"。**本工单是 R2 的根治路径，且不依赖服务端密钥。**

---

## 四、期望的平台变更（精确）

满足其一即可：

- **A（推荐）**：database REST 网关在转发带合法 `Authorization: Bearer <JWT>` 的请求时，把 JWT `sub` 写入会话 GUC `request.jwt.claim.sub`（text），并把完整 claims 写入 `request.jwt.claims`（jsonb），使平台内置的 `auth.uid()` / `auth.jwt()` SQL 函数能取到值。
- **B（等价）**：若平台 `auth.uid()` 读取的是其他 GUC 名，请明确告知正确的 claim→GUC 注入映射与 header 要求，应用侧据此调整请求。

> 说明：同一枚 JWT 在 auth 通道（`/user/me`）已被正确识别，推断问题集中在 **database REST 网关未做 claim→GUC 注入**这一步，而非 JWT 无效或密钥错误。

---

## 五、验收方案（平台改动后可自检，零业务写）

1. 以 `POST /.cloud/auth/v1/signin {username:'xunyibao@agent.qq.com', password:...}` 取 JWT（测试账号密码由主理人提供，不写入本文）。
2. 重跑本文 §3.2 受控探针：`PATCH /profiles?id=eq.<UID_REDACTED>` body `{"role":"admin"}` `Prefer: return=minimal` → **期望从 204 变为 42501**（证明 `auth.uid()` 已能解析为 sub，USING 命中后 WithCheck 拒绝 role 越权）。
3. 只读复核：`SELECT auth.uid()` 经 database REST 以该 JWT 查询（若平台允许表达式查询）→ 期望返回 `<UID_REDACTED>`。
4. 幂等性：探针后 anon GET 目标行与基线逐字节一致（A0=A1 机制），零业务数据改动。

---

## 六、当前临时方案（不阻塞业务，平台修复后收敛）

- **读链（R1）**：已加 `prof_read_auth FOR SELECT TO authenticated USING(true)`，恢复 authenticated 读 profiles；代价是读放开（仅 2 行低敏数据）。**平台 GUC 修复后应收紧为 `USING(id=auth.uid())`**，与 `prof_read_only(anon)` 分层隔离。
- **写链（R2）**：新云写已收敛到 relay 服务端可信判据——`/api/w3/enroll` 以 `x-fhes-user-token → 新云 /user/me 验会话 + decodeJwtSub === body.uid` 做身份校验，绕开对 `auth.uid()` 的依赖；业务数据主源在 relay 本地 SQLite。
- **已知残点**：`profiles` 的 `prof_self_insert/update` 仍依赖 `auth.uid()`（R2 未根治前对"无 profile 行的新账号"仍 42501）；`fhes_visits` 空壳表、零策略属独立缺陷，另案处理。
- **收紧禁令**：平台 GUC 未修复前，**严禁**把 `prof_read_auth` 收紧为 `USING(id=auth.uid())`（会复现 R1 读空，authenticated 角色再次读不到 profiles）。

---

## 七、边界与责任

- 本文为申请文案，**未实际提交平台**、未做任何线上写/DDL/部署；探针为幂等只读语义（PATCH 不改真值）。
- token 全程不落盘、不打印；本文仅记录解码后的 `sub`/`aud`，不含完整 JWT。
- 主理人提交工单后，平台改动由平台侧执行；应用侧收紧（`prof_read_auth`→`USING(id=auth.uid())`）另轮授权实施。
