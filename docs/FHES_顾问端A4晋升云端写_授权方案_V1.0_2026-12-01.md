# FHES 顾问端 A4 晋升云端写 · 授权方案 V1.0

- 日期：2026-12-01
- 触发指令：主理人「接着做 A4 晋升云端写，先出授权方案」
- 文档性质：**授权方案（只出方案，未实施、未线上写、未部署、未提权）**
- 权威依据：`docs/FHES_人员管理云端账号体系_权威设计_V1.0_2026-12-01.md`（`908ec0c7`/50444B）§7/§8/§10 T4

---

## 0. 结论摘要（先说重点）

1. **A4 目标**：管理员在顾问端人员管理页把某账号晋升为 `senior`/`admin` 时，真正写云端 `public.user_roles` 的 `status='active'` 行，消除当前"弹一段人工 SQL 让管理员去管理通道手执行"的断点（R6 真红点）。
2. **当前缺口已定位**：晋升 UI 和业务写链都已在（角色下拉 `uf-role`、`saveUser` 走 `/api/admin/account/create`），但全链路**从不写 `user_roles`**，只弹 `consPromotionHint` 手工 SQL 提示。relay 有 `t02PromotionSql()` 生成参数化 SQL，也**只生成不执行**。
3. **硬闸在云端，不在 relay 代码**（这是本轮最重要的发现）：
   - `public.user_roles` 只有 `SELECT` 策略（`user_roles_auth_read FOR SELECT TO authenticated USING(status='active')`），**无 INSERT/UPDATE 策略、无写 GRANT**；`anon`/`authenticated` 两路都写不了。
   - relay 只持有 **anon publishableKey**（`CLOUD_KEY`/`W3_CLOUD_KEY` 均为 `x-wb-webapp-access-key` 网关识别头），**无 service_role 服务端令牌**，注释明确"relay 不持有服务端令牌（N1 替代方案）"。
   - R2：database REST 通道未注入 JWT `sub`→GUC，`auth.uid()` 失效，无法用调用者身份做 RLS 写判据。
4. **因此必须如实告知**：**"全自动服务端写云端 `user_roles`"在当前平台能力下不可行**，除非先授权云端放宽写策略（且 R2 下缺少安全判据）。这与主理人此前拍板的"全自动+按需提权"存在技术冲突，需重新拍板。
5. **推荐**：**方案 C（管理通道半自动）**——relay 做身份校验 + 禁区守卫 + 审计 + 生成**确定性 SQL**，主理人执行 `db_exec_sql mode=write`，回读确认。此路不破坏现有安全边界、不残留提权后门，代价是晋升仍需主理人手动执行一步 SQL。

---

## 1. 背景与范围

### 1.1 需求语境
主理人真实诉求（见账号体系设计）：在人员管理页维护账号后，能同步云端、手机号登录、云端认证换号；普通顾问 fail-closed 默认 `consultant` 零人工 SQL；**仅晋升 `senior`/`admin` 才需写 `user_roles`**。A4 是这条链上最后一个未闭合的写点。

### 1.2 本轮边界（铁律）
- 本轮**只出方案**：不实施、不线上写、不部署、不提权、不刷锁、不改任何代码文件。
- 任何写云端 `user_roles`、放宽 RLS、部署新云的动作，**必须主理人当轮显式授权**。
- 数字 uid 必须平台签发验签，禁编造、禁本地串冒充；客户 uid `<UID_REDACTED>` 禁授 `senior`/`admin`。

### 1.3 只读取证基线（动手前实测，全程只读）
| 文件 | md5 | 字节 | 结论 |
|---|---|---|---|
| `src/consultant/app.js` | `<TOKEN_REDACTED>` | 997718 | 与线上权威基线一致 |
| `_publish_relay_newcloud/public/index.html` | `<TOKEN_REDACTED>` | 1059611 | 四副本一致 |
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` | 350981 | 与基线一致 |
| `_publish_relay_newcloud/data.json` | `<TOKEN_REDACTED>` | 1637060 | 与基线一致 |
| `contract_points.json` | `<TOKEN_REDACTED>` | 13100 | ZERO_REG 冻结，**不得触碰** |

---

## 2. 三路只读取证结论

| 角度 | 关键发现 | 证据行号 |
|---|---|---|
| 顾问端 UI | 角色下拉 `uf-role` 已含 senior/admin；`saveUser` 现有分支写本地镜像 + `/api/user/:id` + `account/create`，**不写 user_roles**，末尾 `alert(consPromotionHint(...))` 提示人工 SQL | app.js:7415-7417 / 7455-7464 |
| 顾问端 uid | `u.uid` 来自 `consFetchUsers` 水化的 `DB.consultant_accounts` 投影，服务端派生数字 uid，无手输入口；种子 admin `U001` 无数字 uid（天然 fail-closed） | app.js:7214-7216 / 7462；server.js:1205-1206 |
| 顾问端权限 | `users` 页 `PAGE_PERM.users=2` 仅 admin 可见；`canAccess` 真门禁；`permLevelCan` 仅只读展示不参与门禁 | app.js:1113/1118/1136-1141 |
| relay 鉴权 | `adminGate(req)` 五步 fail-closed（取 JWT→验会话→解 sub→可选白名单→带 JWT 只读 user_roles 判 admin）；`canAdminWriteUser` 只认 `DB.consultant_accounts` | server.js:901-920 / 922-926 |
| relay 写通道 | **无**写 `user_roles` 端点；`t02PromotionSql()` 只拼 SQL 字符串返回，从不执行；`cloudReq`/`w3CloudReq` 有 client-JWT 代理写能力但未用于 user_roles | server.js:1026-1034 / 1640 / 220-273 |
| 云端 RLS | `user_roles` RLS on；仅 `SELECT` 策略；`REVOKE ALL` from anon/authenticated；`GRANT SELECT` 四列；无 INSERT/UPDATE/DELETE 策略、无写 GRANT | T01_02_rls_grant.sql:31-41 |
| 云端列结构 | `user_id text FK users(id)`、`role CHECK(...)`、`status`、`granted_by`、`granted_at`、`revoked_by`、`reason`、`UNIQUE(user_id,role)` | T01_01_schema.sql:30-41 |
| N-07 | `consultant_accounts`/`user_login_map` 已在 freshDB/rebuildFrom/boot 三处同步；A4 只写云端 user_roles，不新增内存桶，不触发 N-07 | server.js:213 / 317-318 / 2566 |
| 客户 uid 禁区 | server.js **无** `<UID_REDACTED>` 显式黑名单；靠"不在 consultant_accounts → canAdminWriteUser false"间接防护；前端无硬编码 | server.js:922-926；app.js 全仓 grep 零命中 |

---

## 3. 硬闸分析（为什么全自动写当前不可行）

```
管理员点"晋升" 
  → 顾问端 consAdminApi 带 x-fhes-user-token 调 relay
  → relay adminGate 验调用者 admin ✓（读 user_roles 走 SELECT 策略，R2 不影响）
  → relay 目标 uid 校验 consultant_accounts ✓
  → relay 写云端 user_roles  ✗ ← 硬闸在这里
```

三道客观约束叠加，导致 relay 代码层无论怎么写都过不去：

1. **RLS 默认拒绝写**：`user_roles` 无 INSERT 策略、无 INSERT GRANT。`anon` key 与调用者真 JWT 两条路都是 `42501`。
2. **无服务端令牌**：relay 只有 publishableKey（anon 网关识别头），没有能绕过 RLS 的 service_role key。
3. **R2 身份失效**：database REST 通道不注入 JWT `sub` 到 GUC，`auth.uid()` 不可用，无法写一个"只有管理员能插入"的安全 WITH CHECK。

> 关键论证：若为了"全自动"给 `authenticated` 加一条不依赖 `auth.uid()` 的 `INSERT` 策略（如 `WITH CHECK (role IN ('senior','admin'))`），则**任何登录用户拿 anon key 都能直接 POST `user_roles` 给自己插 admin 行完成自我提权**——这是灾难性后门，绝不可取。R2 未修复前，云端没有可信身份判据可用。

---

## 4. 三方案对比

| 方案 | 做法 | 能否全自动 | 安全风险 | 前置授权 | 结论 |
|---|---|---|---|---|---|
| **A** 云端 INSERT 策略 + GRANT | 加 `INSERT` 策略与列级 GRANT，`WITH CHECK` 尝试约束 | 是（relay 代理写） | **极高**：R2 下无身份判据，等价于开放任意登录用户自我提权；WITH CHECK 只能靠可伪造的列值 | 放宽 RLS + 写 GRANT（云端 DDL） | ❌ 不可采纳（除非先修 R2） |
| **B** SECURITY DEFINER 函数 | 云端建 definer 函数 + GRANT EXECUTE，函数内写 user_roles | 理论上是 | **高**：Postgres 侧无法在 R2 下验证调用者 JWT 签名，函数内拿不到可信身份；仍是后门 | 云端建函数 + 授权 | ❌ 当前不可行 |
| **C** 管理通道半自动 | relay 校验+禁区守卫+审计+生成确定性 SQL；主理人执行 `db_exec_sql mode=write`；回读确认 | 否（主理人执行一步） | **低**：沿用现有管理通道，不新增写策略、不留后门，权限提升全程人工把关 | relay 改码 + 主理人逐次执行 SQL | ✅ **推荐** |
| **D** 先修 R2 再上全自动 | 推动平台修复 database REST 通道 JWT→GUC 注入，再评估方案 A | 是 | 中（依赖平台） | 平台侧修复（不在本项目可控） | ⏸ 长期挂账 |

---

## 5. 推荐方案 C 详细设计

### 5.1 角色权限模型（沿用现有，不改）
- 只有 `admin`（level 2）可见 `users` 页并发起晋升；`senior`（level 1）进不了该页。
- 服务端 `adminGate` 二次把关，只认 `role='admin' AND status='active'` 且 `sub` 匹配。
- 前端 `canAccess` 可绕过，故服务端守卫不可省。
- 晋升方向：`senior → admin` 与 `consultant → senior/admin` 均允许（由 admin 发起）；不引入 senior 晋升他人。

### 5.2 relay 新端点契约（建议 `POST /api/admin/role/promote`）
位置：`server.js` `/api/admin/phone`（:1663）之后、`/api/user/:id`（:1695）之前。

**五步守卫（fail-closed，全部通过才生成 SQL）**：
1. `adminGate(req)` —— 调用者必须是 admin（已校验 JWT sub 读 user_roles）。
2. `canAdminWriteUser(_ag.sub, body.uid)` —— 目标 uid 必须在 `DB.consultant_accounts`。
3. **uid 数字校验** `/^\d+$/.test(String(body.uid))` —— 拒绝 `U001`/本地串/编造值。
4. **角色白名单** `role ∈ {senior, admin}` —— 不接受 `consultant` 或其它值。
5. ~~**禁区 uid 显式 deny**~~ —— **主理人拍板未采纳**（见 §12）：不加硬编码黑名单。客户 uid `<UID_REDACTED>` 不在 `DB.consultant_accounts`，由第 2 步 `canAdminWriteUser` 天然拦截，**变异 M2 真红证明**。守卫实为四步。

**产出**：
- 复用 `t02PromotionSql(uid, username, phone, role)`（:1026）生成**确定性参数化 SQL**（`INSERT user_roles ... ON CONFLICT(user_id,role) DO NOTHING` + `INSERT users ... ON CONFLICT DO UPDATE`）。
- `pUpsert('advisor_write_audit', ...)` 写审计：`{sub: 管理员sub, target: uid, endpoint, at, role, sqlHash}`。
- 响应 `{ok:1, promotionSql, uid, role, auditId, note}`，**不执行 SQL**。

**本地镜像一致性（可选但推荐）**：`pUpsert('consultant_accounts', uid, {...role:newRole})`，让 `/api/admin/accounts` 显示新角色；角色权威仍在云端 user_roles，不触发 N-07。

### 5.3 顾问端改动（最小侵入）
- `saveUser`（app.js:7455-7464）现有 senior/admin 分支：把"只 alert 手工 SQL"改为调新端点 `consAdminApi('/api/admin/role/promote', {uid, username, phone, role})`，展示服务端返回的 `promotionSql` 供管理员复制执行，并提示"请主理人在管理通道执行后重新登录"。
- `consAdminApi`（:7185-7201）**不改**，直接复用（注意它已解析一次 json，调用方不要 `.json()`）。
- 文案（:7422/:7464）从"需管理通道追加 SQL"改为"relay 已校验+审计并生成 SQL，请主理人执行"。
- 权限可见性、登录链、`consOwnerIdOf` 客户写链零触碰。

### 5.4 云端执行与回读
- 主理人用 `db_exec_sql mode=write` 执行 `promotionSql`（当轮授权）。
- 写前后对账快照：写前读 `user_roles` 该 uid 行；写后再读确认 `status='active'`。
- 目标账号重新登录 → `consAfterLogin` 读 active 角色 → `canAccess('users')` 转 true → 晋升菜单可见。
- ⚠️ `mode=write/migrate` 绕过 RLS，**不可用于验证策略正确性**，只用于执行已授权的确定性 SQL。

### 5.5 uid 验签与禁区（重申铁律）
- `user_roles.user_id` 必须是平台本轮真实签发数字 uid（`session.user.id` / JWT `sub`），禁本地 `U00x`、禁旧云 uid `2120857…`、禁客户 uid、禁编造。
- 晋升他人场景不适用 `decodeJwtSub(tok)===body.uid` 自写校验（他人 uid 非调用者 sub），改用 §5.2 五步守卫。

---

## 6. 权限提升边界（必须逐项授权）

| 动作 | 是否需授权 | 本轮状态 |
|---|---|---|
| relay 新增 `/api/admin/role/promote` 端点（只校验+生成 SQL，不写云端） | 需授权 | 未实施 |
| 顾问端 `saveUser` 改为调新端点 | 需授权 | 未实施 |
| 显式禁区 uid deny（新增硬编码黑名单） | 需授权 | 未实施 |
| 本地 `consultant_accounts[uid].role` 镜像同步 | 需授权 | 未实施 |
| **执行 `db_exec_sql mode=write` 写云端 `user_roles`** | **逐次显式授权** | 未执行 |
| **云端放宽 RLS / 加写 GRANT（方案 A/B）** | **需单独高风险评估授权** | 不推荐 |
| 部署新云 7JURFAAY5E / 刷双锁 / 重建四副本 | 需当轮授权 | 未执行 |
| 真发码→核销闭环验证 | 另轮受控授权 | 未执行 |

---

## 7. 客户 uid 禁区守卫

- **现状**：`<UID_REDACTED>` 是客户 uid（张之千客户业务数据），不在 `DB.consultant_accounts`，`canAdminWriteUser` 天然返回 false；这是**间接防护**，若有人手工塞进 consultant_accounts 或走管理通道 SQL 则无拦截。
- **主理人拍板（§12 D3）**：**不加显式 deny 常量**，维持现状白名单防护。前端亦不加硬编码（可绕过，非权威）。
- **验收补偿**：变异 **M2**（目标 uid=客户 uid）必须真红 403，用实测证明现有白名单防线确实挡住客户 uid 晋升；M2 若假绿则视为缺陷、必须回补显式 deny。

---

## 8. QA 变异真红点（fresh-eyes 控制组 + 变异）

| 编号 | 变异 | 期望真红 |
|---|---|---|
| M1 | 去掉 `adminGate`，匿名/普通顾问调 `/api/admin/role/promote` | 403 |
| M2 | 目标 uid = 客户 uid `<UID_REDACTED>` | 403 显式 deny |
| M3 | 目标 uid = 本地串 `U001` / 非数字 | 400 数字校验拒 |
| M4 | 目标 uid 不在 `consultant_accounts` | 403 |
| M5 | role 传 `consultant` 或非法值 | 400 白名单拒 |
| M6 | 晋升 senior/admin 但 SQL 漏 `user_roles` INSERT | 登录后 `canAccess('users')===false`（R6 真红点） |
| M7 | 普通顾问账号漏写 user_roles（正确态） | **不测**（不算缺陷） |
| M8 | 晋升端点无审计写 | 控制组红（审计必须） |
| M9 | 本地 role 镜像不同步 | `/api/admin/accounts` 显示旧角色（若采纳同步项） |
| M10 | 越权 senior 尝试晋升 admin | 403（页面+服务端双拒） |

---

## 9. 改动面清单（逐文件，均未实施）

**真源（顾问端）**
- `src/consultant/app.js`：`:7422` 文案；`:7455-7464` `saveUser` 晋升分支改调新端点 + 反馈 + `renderUsers` 刷新；可选保留 `:7247 consPromotionHint` 作降级。

**真源（relay）**
- `_publish_relay_newcloud/server.js`：新增 `POST /api/admin/role/promote`（`:1693` 前）；复用 `adminGate`/`canAdminWriteUser`/`t02PromotionSql`/`pUpsert`；新增 `PROMOTE_DENY_UIDS` 常量；可选 `pUpsert('consultant_accounts', ...role)`。

**不改**
- `adminGate` 内核、`canWriteUser`、`b3CallerOwns`、`READ_TOKEN_REQUIRED/EXEMPT`、`ADMIN_UID_ALLOWLIST`、云配置、`/api/w3/enroll`、`/api/auth/login`、`/api/user/:id`、`/api/fid/*`、发码/核销/通知端点、N-07 三处、`data.json`。
- `contract_points.json`（ZERO_REG 冻结 `3c4067d1`）——⚠️ 注意：a4-cons-map 曾建议"校正 :54 旧值 `2d11e6a5`"，**该建议错误**，该文件跨 P0/V1.1/P1/V1.3 均"未动"且全绿，A4 不得触碰。

---

## 10. 重建 / 部署 / 取证边界（仅在授权后执行）

1. 改 `app.js` 后 `node _rebuild_cons_p202.js` 重建 `publish-consultant/fhes-consultant-platform.html`，`cp -p` 同步四副本（当前 `51fcb974`/1059611B）。
2. 刷 6 锁：`_verify_advisor_slot.js` ZERO_REG 四处 + `_preflight_consultant_src.js` ONLINE_MD5（**contract_points.json 不动**）。
3. 部署新云 7JURFAAY5E（appId `wbapp_VTpCS5dkUaWmo6a6m2t7S9`，domainPrefix `xunyibao-test`），链接不变。
4. 线上只读取证 + 真浏览器验收（晋升闭环：admin 发起→SQL 生成→主理人执行→重登→菜单可见）。
5. 客户端 6QA9X 与老云 lrDReX 全程不触碰。

---

## 11. 主理人拍板结果（2026-12-01 当轮）

| # | 决策 | 拍板结果 |
|---|---|---|
| D1 | 写路径 | **方案 C 半自动** —— relay 校验+审计+生成确定性 SQL，主理人执行一步 `db_exec_sql`（逐次单独授权） |
| D2 | 晋升发起权限 | **仅 admin** —— 沿用 `PAGE_PERM.users=2` + `adminGate` |
| D3 | 客户 uid 禁区 | **只采纳"同步本地 role 镜像"，不采纳显式 deny 黑名单** —— 客户 uid 靠 `consultant_accounts` 白名单拦截，变异 M2 真红验收 |
| D4 | 本地 role 镜像 | **同步** `consultant_accounts[uid].role` |
| D5 | 本轮授权 | **授权全链含部署** —— 实施+QA+部署新云+线上取证+真浏览器验收；真正的提权写 `db_exec_sql mode=write` 仍逐次单独授权，本轮不执行 |

## 12. 实施约束（据拍板）

1. relay 守卫为**四步**：`adminGate` → `canAdminWriteUser` → 数字 uid → role 白名单。不加 `PROMOTE_DENY_UIDS` 显式黑名单。
2. 客户 uid 禁区靠白名单**间接防护**，由变异 M2 实测真红背书；若 M2 假绿必须回补显式 deny 并重新上报。
3. 晋升端点只生成 SQL、不执行；真正的云端写由主理人逐次单独授权执行 `db_exec_sql mode=write`，写前后对账。
4. 本地 `consultant_accounts[uid].role` 必须同步（`pUpsert`），不触发 N-07 三白名单。
5. 未获授权的写云端、放宽 RLS、提权动作一律不做。

> 本方案已获主理人全链实施授权（提权写除外）。实施须逐阶段取证，QA 控制组+变异真红零假绿后方可部署。
