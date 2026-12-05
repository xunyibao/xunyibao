# FHES · R2 身份注入 权威底稿 V1.0（2026-11-30）

> 定性：**R2 是平台能力缺口，已由产品侧绕行规避，非产品缺陷、非未修 bug**。
> 根治路径：平台修复 database REST 通道的 JWT claim→GUC 注入（工单见《FHES_R2_平台能力申请_database通道JWT身份注入_V1.0_2026-11-30.md》）。
> 本底稿是 R2 的单一事实源；防回退门禁见 `_verify_r2_guc_guard.js`，变异证明见 `_verify_r2_guc_guard_mutation.js`。

---

## 1. 一句话结论

新云（`wbapp_VTpCS5dkUaWmo6a6m2t7S9` / `xunyibao-test`）的 **database REST 通道未把 JWT `sub`/claims 注入 Postgres RLS 会话 GUC**（`request.jwt.claim.sub` / `request.jwt.claims`），导致 `auth.uid()` 在该通道恒解析失败（≠sub 或 NULL）。**auth 通道（`/user/me`）识别同一枚 JWT 正常**——差异集中在 database REST 网关的 claim→GUC 注入这一步。

---

## 2. 根因与证据链

| 阶段 | 取证 | 结论 |
| --- | --- | --- |
| 现象 | 带真 JWT 读 profiles 得 `[]`；不带 token（anon）读到 2 行 | authenticated 身份开关生效，但身份上下文异常 |
| 定性 | 三路只读取证（dbgw-forensics / rls-grant-audit / appscope-audit） | 非 SDK bug、非网关鉴权 bug、非 GRANT 缺失、非 aud 路由错误 |
| 坐实 | 11-29 Task#886 受控探针：`PATCH role=admin` → **204**（预期 42501），B2/B3/B4/A0/A1 五组对照闭环，A0=A1 逐字节一致 | `auth.uid()` ≠ sub；USING 不命中 → 写 42501 根因坐实 |
| 复核 | 2026-11-30 本次只读取证（pg_policies catalog） | 策略逐字未变，根因仍在 |

10-19 历史佐证：同平台另应用已实测 `auth.jwt() = nullif(current_setting('request.jwt.claims',true),'')::jsonb`，缺失返 NULL 不报错——印证平台侧确有 claim→GUC 机制，只是 database REST 通道未为 authenticated 请求注入。

---

## 3. 爆炸面（本次收敛结论）

| 对象 | 判据 | R2 影响 | 处置 |
| --- | --- | --- | --- |
| `profiles` 读 | `prof_read_auth`/`prof_read_only` 均 `USING(true)` | 不受影响（R1 已绕行） | ✅ 保持，禁收紧 |
| `profiles` 写 | `prof_self_insert/update` 用 `id=auth.uid()` | ❌ 依赖注入，恒 42501 | 新云写收敛到 relay 服务端判据（`/api/w3/enroll`） |
| T01 三表读（`users`/`user_roles`/`role_permissions`） | `status='active'` / `true`，**不依赖 auth.uid()** | ✅ 不受影响 | 登录角色链安全 |
| `quick_life_results` | `qlr_owner_all` 用 `owner_id=auth.uid()` | ❌ 写失效 | 该表属**客户端云 6QA9X**（auth.uid() 正常，11-19 实证），新云侧不承载业务写 |
| `fhes_visits` / `profile_role_audit` | 空壳表 / 零策略 | 独立缺陷，与 R2 无关 | 另案，不并入 R2 |

**结论**：R2 的实际业务影响已收敛到"新云 profiles 写"，且该写已由 relay 服务端判据绕行，不阻断登录与角色归属。

---

## 4. 产品侧绕行机制（现状，已上线）

1. **读链**：`prof_read_auth FOR SELECT TO authenticated USING(true)`（R1 修复，11-29 落）；authenticated 读 profiles 恢复。
2. **写链**：`/api/w3/enroll`（新云 relay `7JURFAAY5E`）——
   - `x-fhes-user-token` → relay 服务端；
   - `w3VerifySession` 调新云 `/user/me` 验会话（**auth 通道，身份识别正常**）；
   - `decodeJwtSub(tok) === body.uid` 应用级判定本人（不依赖 `auth.uid()`）；
   - anon publishableKey 读 profiles 真值（authenticated 无 SELECT 策略的老问题已由 R1 补上，此处传 null 仍兼容）；
   - 仅在 role 非 consultant 且 uid 匹配时写；带 client-JWT 代理写。
3. **业务主源**：relay 本地 SQLite；云表为镜像/审计，非权威。

### 4.1 待验证疑点（不猜、不擅动）

`/api/w3/enroll` 的最终 INSERT 若走 `prof_self_insert` 的 WithCheck `id=auth.uid() AND role='consultant'`，在 R2 未根治前对"**尚无 profile 行的新 uid**"仍可能 42501。现网未暴露是因为已有 uid（新 admin `212675…`、zzq `212602…`）的 profile 行由**管理员通道种子**写入，enroll 命中"already enrolled / role preserved"短路，未触发 INSERT。此疑点需平台 GUC 修复后用新 uid 受控验证；**本轮不改、不测、不下结论**。

---

## 5. 收紧禁令（防回退铁律）

> ⚠️ **平台 GUC 未修复前，严禁把 `prof_read_auth` 收紧为 `USING(id=auth.uid())`。**
> 后果：authenticated 角色的 `auth.uid()` 解析失败 → 身份行读不到 → **复现 R1 读空**（`_real=''` → senior/admin 被降级成 consultant），且写坏 `CONS_PROFILE_ROLE` 缓存。这是"admin 登录显示顾问"的历史直接机制之一。

- `prof_read_auth` 合法现状只有一种：`FOR SELECT TO authenticated USING(true)`。
- 任何把它改成 `USING(id=auth.uid())` 或 `TO public`/删除的 DDL，均为回归，门禁必须报红。

---

## 6. 平台修复后的收敛步骤（另轮授权）

1. 按工单§5 验收：受控探针从 204 变 42501，证 `auth.uid()` 已解析。
2. `DROP POLICY prof_read_auth ON public.profiles;` → `CREATE POLICY prof_read_auth ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());`（migrate 模式绕过 RLS）。
3. 双重验证：pg_policies 确认 `qual=(id=auth.uid())`；REST 带 token 读 profiles 命中本人行、anon 仍命中 `prof_read_only`（2 行分层）。
4. 可选：`/api/w3/enroll` 的 INSERT 去掉对绕行的依赖，改回 `auth.uid()` 直写（需评估 client-JWT 代理写在新 GUC 下的行为）。
5. 全程另轮授权，零擅自线上写。

---

## 7. 边界

- 本底稿基于只读取证 + 历史受控探针；本轮零线上写、零 DDL、零部署、零 git commit。
- token 不落盘、不打印；仅记录解码后的 `sub`/`aud` 等非密声明。
- R2 不再作为"待修缺陷"挂账；挂账项转为：①平台工单（待提交）②平台修复后的收紧步骤（待授权）。
