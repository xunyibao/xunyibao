# FHES 顾问端「人员管理」云端账号体系 权威改造设计 V1.0

- 文档日期：2026-12-01
- 架构师：account-arch（只读取证 + 设计；**本轮零源码改动、零部署、零线上写**）
- 适用范围：顾问端（新云 `7JURFAAY5E` / `xunyibao-test`，appId `wbapp_VTpCS5dkUaWmo6a6m2t7S9`）
- 用户真实需求：在顾问端「人员管理」下**能维护新增用户**；维护好后**用户名 / 云端 / 页面三处同步**；**能用手机号登录**；**在该页面通过云端认证换手机号**。
- 已拍板三项决策（本设计严格遵循）：
  1. 建号凭据：**两者都要**（手机号 OTP + 用户名密码双通道）。
  2. 换号语义：**管理员改指定用户**——管理员编辑某用户手机号时，向新号发 OTP 验证归属，验证通过才写入。
  3. 换号落地：**业务层改 + 标注限制**——经管理员 SQL 通道改 `public.users.phone` 与业务数据；**平台 auth 侧手机号暂不同步**，页面明确标注为已知限制，**绝不假绿**。
- 设计铁律：不破坏现有门禁与系统稳定性；不假绿；归属隔离（`b3CallerOwns` / `canWriteUser` 不得放宽）；最小改动面；真码优先；所有线上写须主理人**另轮显式授权**。

---

## 0. 权威事实基线（只读取证，已核实，作为设计前提）

> 以下为已完成的只读取证结论，本设计不重新质疑，仅补充坐标级事实。行号对应真源 `src/consultant/app.js`（965889 B，12726 行）与权威 relay `_publish_relay_newcloud/server.js`。

### 0.1 页面层（纯本地假数据）
| 事实 | 坐标 / 值 |
|---|---|
| 人员管理存储键 | `USER_KEY='wb_fhes_cons_users'` :6934 |
| 代码种子 | `DEFAULT_USERS` 仅 admin 1 行 :6935（`U001`/admin/`<PASSWORD_REDACTED> `00000000000`） |
| 增删读写入口 | `loadUsers` :6937 / `saveUsers` :6938 / `renderUsers` :6996 / `showUserForm` :7015 / `saveUser` :7032 / `toggleUser` :7049 —— **全部只读写 localStorage，`saveUser` 手机号零校验** |
| 顶部同步指示器 | `syncStatusUI2` :7181 —— 同步的是客户业务数据 `/api/all`（`syncAll` :7746 等），**与账号无关** |
| 截图中的 U002/U003 | 浏览器历史人工数据，非代码种子，非云端数据 |

### 0.2 角色与门禁（不可破坏）
| 事实 | 坐标 / 值 |
|---|---|
| 页面权限 | `PAGE_PERM` :1047，`users:2`（仅超管可访问人员管理） |
| 门禁判定 | `canAccess` :1065；优先当前选中角色 `state.role`，回退 `session.roles` 最高级（`_consSessionLevel` :1053 附近，`ROLE_LEVEL` :1042） |
| 角色权威 | `consAfterLogin` :11453-11522 读云端 `user_roles` 的 `status='active'` 行，默认取最高 `admin>senior>consultant`，写入 `state.role` / `currentUser.role` / `session.roles`；读失败 **fail-closed**（保留缓存，绝不静默降级 consultant） |
| profiles.role | 恒为 consultant（D5 规则），已整行删除 legacy `profiles.upsert` 反向污染点，绝不可恢复 |

### 0.3 登录两路
| 路 | 链路 |
|---|---|
| ① 账密 | `doLogin` :6941-6976 → relay `POST /api/auth/login`（权威 relay :1328）→ `t02ProxySignin` :790 代理平台 `/.cloud/auth/v1/signin`；用户名→邮箱映射 `t02UserEmail` :779（仅 admin 内置 `admin→xunyibao@agent.qq.com`，env `RELAY_T02_USER_MAP` 可覆盖）；失败回退本地假账密 `_localFallback`。成功时注入 SDK session + `session.access_token` 并调 `consAfterLogin` |
| ② OTP | `consAcctSend` :11427 / `consAcctVerify` :11443 → SDK `sendOtp` / `verifyOtp` → `consAfterLogin` |

### 0.4 SDK 认证原语（`workbuddy-cloud-sdk.js`）
- 路径常量：`signUp:/v1/signup`、`signIn:/v1/signin`、`verification:/v1/verification`、`verificationVerify:/v1/verification/verify`、`userMe:/v1/user/me`、`userPassword:/v1/user/password`、`sudo:/v1/user/sudo`。
- **硬约束**：`signUp(e)` 无 `verificationToken` 直接报错——源码原文 `signUp requires a verificationToken; run sendOtp + verifyOtp first (the provider rejects username+password-only signup)`。`kind==='phone'` 写 `phone_number`，`kind==='email'` 写 `email`；`password` 为**可选**，传入则写入平台账号密码。
- **`verifyOtp(e)` 内部已封装完整建号 / 登录分支（SDK 源码核实，71891 B 压缩文件）**，原文语义：
  ```
  if(!i) return h(p("provider returned no verification_token"));
  if(e.isExistingUser) return this.postForSession(signIn,{username:t.data.username,verification_token:i}); // 已存在用户→直接登录
  let o = t.data.kind==="phone"
    ? {phone:t.data.value,password:e.password}
    : {email:t.data.value,password:e.password};
  return this.signUp({...o, verificationToken:i}); // 新用户→自动 signUp 建号
  ```
  （`i` = provider 返回的 `verification_token`。）
  - `isExistingUser:false` → SDK **自动 signUp**（phone/email + 可选 password + verificationToken），**无需单独拼 signUp 调用**。
  - `isExistingUser:true` → SDK 直接 `signIn`（OTP 登录），不建号。
- 由此可得三条推论：①手机号 OTP 建号 = `sendOtp` → `verifyOtp({...,isExistingUser:false,password?})` 一次调用即建号；②已存在用户 OTP 登录 = `verifyOtp({...,isExistingUser:true})`；③`signUp` 单独调用仍强制 token，故**"纯用户名密码即可建号"不成立**——"用户名密码"只是凭证形态，建号动作仍依赖一次性 OTP 验证。`password` 在建号时是否传入，直接决定后续能否用密码登录。
- **不存在**通用 `updateUser` 改手机号、**不存在** `/v1/user/phone`、**不存在**换绑端点。SDK 中名为 `updateUser` 的闭包只是 `resetPasswordForEmail` 流程内部的密码重置回调，与改手机号无关。
- 身份归一化 `B()`：email / phone **二选一**（`!!email == !!phone` 报错）；phone 归一为 `+86 1xxxxxxxxxx`。

### 0.5 relay 能力边界（权威 `_publish_relay_newcloud/server.js`）
- **无 service_role、无服务端令牌**；所有平台认证走 publishableKey 网关代理。
- `/api/user/:id`（:1334 附近）写的是 **relay 本地 `DB.users`（data.json）**，不是云端 `public.users`；带 `canWriteUser` 归属校验 + 手机号归一查重合并。
- `/api/w3/enroll`（:1941）写的是云端 **`profiles`**，不是 `users` / `user_roles`。
- 归属原语：`canWriteUser(caller,target)` :861 = 本人 或 `DB.users[target].bound_advisor_id===caller`；`b3CallerOwns(caller,owner)` :505 = 本人 或 `DB.advisor_of[owner].advisor===caller`。
- **当前没有任何 admin 角色判定**（仅有 `ADVISOR_UID_ALLOWLIST` :47/:52 用于顾问白名单）。→ 新增管理端点必须自建 fail-closed 的 `adminGate`（见 §8）。
- 安全前车之鉴：曾发生 book 端点匿名裸写事故（#953），**新端点一律禁止匿名写**。

### 0.6 云端三表（`_t01_three_tables/T01_01_schema.sql` / `T01_02_rls_grant.sql`）
- `public.users`：`id` PK、`username` UNIQUE NOT NULL、`password_hash` NOT NULL、`password_algo`、`phone`、`status`、`default_role`、审计列。
- `public.user_roles`：`user_id` FK、`role IN(consultant,senior,admin)`、`status`、`UNIQUE(user_id,role)`。
- 列级权限：`users` 的 `password_hash` / `password_algo` / `phone` **未 GRANT** 给 anon/authenticated；三表**无 INSERT/UPDATE 策略**；`user_roles` 仅 authenticated SELECT active 行。→ **前端写不了三表，只有管理员 `db_exec_sql mode=write/migrate` 能写**。
- R2 缺口：database REST 通道未注入 JWT `sub` → GUC，`auth.uid()` 失效，不能靠 RLS 策略放行写。

### 0.7 线上现状（2026-12-01 只读取证）
- `public.users` 仅 1 行：admin `<UID_REDACTED>`。
- `user_roles` 仅 3 行，全属 admin（consultant/senior/admin，active）。
- `profiles` 2 行：`<UID_REDACTED>`(code212602) 与 `<UID_REDACTED>`(code212675)，phone 均 `<PHONE_REDACTED>`。
- 备份目录：`_bak_userroles_zzq_20261201_115727/`。

### 0.8 构建与副本
- 真源：`src/consultant/app.js` → 重建脚本 `_rebuild_cons_p202.js` → `publish-consultant/fhes-consultant-platform.html`。
- 4 个活跃副本 md5 `<TOKEN_REDACTED>` / `1027782 B`：`fhes-relay-svc/public/index.html`、`publish-advisor/index.html`、`publish-consultant/fhes-consultant-platform.html`、`_publish_relay_newcloud/public/index.html`。
- relay API 必带 `?sharecode=7JURFAAY5E`（前端 `_relayUrl` :7125 自动附加）。

---

## 1. 总体架构（四层职责 + 数据流 + 能力边界）

### 1.1 四层职责
| 层 | 载体 | 职责 | 谁能写 |
|---|---|---|---|
| **页面层** | `src/consultant/app.js`（人员管理 :6996-7055） | 账号展示、表单、OTP 换号交互、**限制标注**；localStorage 作离线兜底/镜像 | 前端（仅本地 + 经 relay 的受控端点） |
| **relay 层** | `_publish_relay_newcloud/server.js` | ①平台认证网关代理（signin / verification / signup）；②业务数据 `DB.users` 读写；③归属/审计；④adminGate | 服务端（有 publishableKey，无 service_role） |
| **云端三表层** | `public.users` / `public.user_roles` / `profiles` | 账号注册表（username/phone/hash）、角色授权、业务档案 | **仅管理员 SQL 通道**（前端无写策略） |
| **管理通道层** | `mcp__genie-baas__workbuddy_cloudservice_db_exec_sql mode=write/migrate`（主理人持有） | 三表 INSERT/UPDATE、换号落地、建号授权 | **主理人，另轮显式授权** |

### 1.2 数据流（谁触发、写到哪、读回哪）

```mermaid
flowchart LR
  subgraph P[页面层 app.js]
    UI[人员管理 renderUsers/showUserForm/saveUser]
    LS[(localStorage<br/>wb_fhes_cons_users)]
    SESS[state.role / session.roles / canAccess]
  end
  subgraph R[relay 层 server.js]
    AUTH[/api/auth/login · otp/send · otp/verify · account/create/]
    USERS[(DB.users data.json)]
    GATE[adminGate + canWriteUser/b3CallerOwns + 审计]
  end
  subgraph C[云端三表 7JURFAAY5E]
    U[(public.users<br/>username/phone/hash)]
    UR[(public.user_roles<br/>active 角色)]
    PR[(profiles)]
  end
  subgraph M[管理通道 主理人 SQL]
    SQL[db_exec_sql write/migrate]
  end
  PLAT[(平台 auth 用户池<br/>uid + phone/email 凭据)]

  UI -->|表单/OTP| AUTH
  AUTH -->|网关代理| PLAT
  PLAT -->|uid + verification_token| AUTH
  AUTH -->|业务数据| USERS
  GATE -.守护.-> AUTH
  SQL -->|INSERT/UPDATE| U
  SQL -->|INSERT/UPDATE| UR
  SQL -->|建号授权| U
  UI -->|读角色 active| UR
  UR -->|consAfterLogin| SESS
  USERS -->|/api/all 业务镜像| UI
  U -.权威.-> UI
  UI <-->|离线兜底/镜像| LS
  PLAT -.手机号轴不可同步.-> U
```

### 1.3 能力边界矩阵（诚实标注，绝不假绿）

| 操作 | 前端能否完成 | 落点 / 说明 |
|---|---|---|
| 真账密登录 | ✅ 能（经 relay 代理） | 平台 signin，需 username→平台标识映射 |
| 手机号 OTP 登录 | ✅ 能 | SDK `sendOtp`/`verifyOtp`，现成 `consAcctSend/Verify` |
| 建平台账号（uid） | ✅ 能（经 relay 代理 verifyOtp） | **一次 `verifyOtp({isExistingUser:false,password?})` 即自动 signUp**；纯账密建号被平台拒绝；password 可选决定后续密码登录能力 |
| 普通顾问默认 consultant 基础权限 | ✅ 自动（零人工 SQL） | `consAfterLogin` 查 `user_roles` active，空集走 `_applyRoleFail`：有缓存保留缓存角色、无缓存回落到 `_role`（默认 consultant），consultant 可见全部 PAGE_PERM=0 页面（dash/orders/family/clients/reports/workqueue 等），**不会无菜单** |
| senior/admin 晋升授权 | ❌ 只能管理通道 SQL | **只有晋升 senior/admin 才需 INSERT `user_roles` active 行**，否则权限停在 consultant 基础菜单；保留"禁恢复 legacy `profiles.upsert`"约束 |
| 写 `public.users`（username/phone/hash） | ❌ 不能 | **必须管理通道 SQL** |
| 写 relay 业务数据（name/phone/归属） | ✅ 能（token + 归属校验） | `/api/user/:id` |
| 改平台 auth 侧手机号 | ❌ **平台无此能力** | 无 updateUser-phone / 换绑端点 → 列为已知限制，页面标注 |
| 顶部"同步中…"指示器 | — | 同步的是客户业务数据，**不代表账号已同步** |

**结论**：所谓"三处同步"并非一个自动实时机制能全覆盖——**云端是权威、页面是读穿镜像、平台手机号轴明确不同步**。任何声称"手机号三处已同步"的 UI 都是假绿，禁止。

---

## 2. 新增用户双通道（两者都要）

### 2.1 共同前置：建号动作统一由 `verifyOtp` 完成（非手工拼 signUp）
平台拒绝纯账密注册（`signUp` 无 token 直接报错）。SDK 已把建号封装进 `verifyOtp`：**一次 `verifyOtp({isExistingUser:false, password?})` 即自动 signUp**，开发者**不需要**（也不应）手工串联 `verification/verify → signUp`。两条通道共用的规范动作是：

```
sendOtp({phone|email})                         // 发码，返回 verificationId / isExistingUser
  → verifyOtp({phone|email, verificationId, token:验证码, isExistingUser:false, password?})
      // SDK 内部：verification/verify 得 verification_token → 自动 signUp(kind, password?, verificationToken)
      // 返回平台 uid + session
```
- `password?` 在建号时**可选传入**：传 → 写入平台账号密码（后续可密码登录）；不传 → 该账号只有 OTP 登录能力（除非事后经 `resetPasswordForEmail` 补设）。
- `isExistingUser` 决定分支：`false`=建号（自动 signUp），`true`=登录（直接 signIn）。**该标志必须由 `sendOtp` 返回值如实传入，禁止硬编码**——否则新号被当老号（signIn 失败）、老号被当新号（误建号）。**字段来源钉死（SDK@16700/@17250 取证）**：`isExistingUser` 取自 **`sendOtp` 响应的 `is_user` 字段**，不是 verify 响应字段；`verification_token` 才是 `verification/verify` 响应的顶层字段。故 relay 若把流程拆成 `otp/send` 与 `otp/verify` 两步代理，**必须在 send 步取到 `is_user` 并跨步保留到 verify 步**，才能复刻 SDK 的分支判断；只代理 verify 而丢掉 `is_user` 会导致分支误判。
- "用户名密码"是**凭证形态**，不是建号豁免：无论哪条通道，**建号动作仍依赖一次性 OTP 验证**。本设计不承诺"纯用户名密码即可建号"。

### 2.2 通道 A：手机号 OTP 建号（推荐主通道）
| 步 | 动作 | 写哪里 | 失败回退 |
|---|---|---|---|
| A1 | 管理员在人员管理「新增人员」填姓名/角色/手机号 | 页面表单（不落库） | — |
| A2 | relay `POST /api/admin/otp/send {phone}` → 平台 `verification`（`phone_number`,`target:"ANY"`），返回 `verificationId` / `isExistingUser` | 平台发码，**不建号** | 发码失败 → 提示重试，本地不留记录 |
| A3 | 用户输入验证码；relay `POST /api/admin/otp/verify {phone,verificationId,code,isExistingUser:false,password?}` → **relay 代理 SDK 等价的 verifyOtp 语义**：`verification/verify` 得 token → 自动 `signUp(kind:'phone',phone,password?,token)` | **平台 auth 用户池新建 uid** | 验证码错/token 无效 → 不建号，可重发；`isExistingUser` 误传 → 按 §2.1 分支约束处理 |
| A4 | 页面/relay 从建号结果取平台 uid（JWT `sub` / session.user.id） | 暂存 | signUp 失败 → 全链回滚，不写任何库 |
| A5 | **默认零人工 SQL**：普通顾问账号落到平台账号 + relay 顾问账号集合（`DB.consultant_accounts`）后即具备 consultant 基础权限，由 fail-closed 自然保留，**不写 `user_roles`**；**仅当角色选 senior/admin 时**才由管理通道 `INSERT public.user_roles(user_id=uid,role,status='active')` | 普通顾问不写三表；晋升时写 `user_roles` | **真红点改为：晋升 senior/admin 时漏写 `user_roles` → 权限停在 consultant 基础菜单**（普通顾问漏写不算错） |
| A6 | relay `POST /api/user/{uid}` 写业务数据（name/phone/bound_advisor_id） | `DB.users` | 写失败 → 云端账号已在，业务展示缺失，提示重同步 |
| A7 | 用户即可用**手机号 OTP 登录**（`isExistingUser:true` → signIn）；`consAfterLogin` 读 `user_roles` → 菜单可见 | `state.role`/`session.roles` | 角色读空 → fail-closed 保留缓存 + 报错提示 |
| A8 | 若 A3 传入了 `password`，该用户后续也可用密码登录（需 §2.4 映射）；未传则仅 OTP | 平台账号凭据 | 未设密码又需密码登录 → 走 `resetPasswordForEmail`（依赖邮箱投递，见 UNCLEAR-1） |

> 说明：API 形态上可由页面 SDK `fhesAuthCons().verifyOtp(...)` 直接建号，也可由 relay `/api/auth/signup` 端点代理；二者**底层都走 §2.1 的 verifyOtp 语义**。管理员代建场景推荐 relay 代理，避免用管理员当前会话去 signUp 造成会话切换；无论哪种，建号完成后管理员仍需重登恢复自身会话。

### 2.3 通道 B：用户名密码建号（凭证形态；建号仍依赖 OTP）
> 关键认知一："用户名"不是平台身份。平台 `signin` 的 `username` 字段实际填的是 email（或归一化 phone）。业务用户名（如 `zhangqian`）必须经 `t02UserEmail` 映射到平台标识才能密码登录。
> 关键认知二：**不存在"纯用户名密码建号"**。按 §2.1，建号必须先 OTP 验证拿 `verification_token`，再由 SDK 自动 signUp；`password` 在建号时传入才写入平台密码。故"用户名密码"只描述**登录凭证形态**，建号动作仍是一次性 OTP。

**前提决策（需主理人确认 / 线上探活）**：平台是否可用邮箱 OTP 发码（取决于邮箱投递能力，见 §9 UNCLEAR-1）。据此两条子路径：

- **B1（首选，若邮箱 OTP 可用）**：
  1. 管理员填业务用户名 + 邮箱 + 密码 → `sendOtp({email})`（`usage:"email"`）→ `verifyOtp({email,token,isExistingUser:false,password})` → **SDK 内部自动 signUp(kind:'email')** → 平台 uid（**不手工拼 signUp**）。
  2. 建立 **业务用户名→平台标识映射**（见 §2.4），使 `t02UserEmail(username)` 返回该 email；密码已在建号时写入平台账号。
  3. 同 A5/A6/A7 完成三表授权与业务数据写入。
  4. 登录：`doLogin` → `/api/auth/login` → `t02ProxySignin(email,password)` → 平台 signin 成功 → `consAfterLogin`。

- **B2（降级，不依赖邮箱投递）**：
  1. 先用通道 A 的手机号 OTP 建号，**并在 `verifyOtp({phone,...,isExistingUser:false,password})` 时传入 password**，使平台账号写入密码（SDK `signInWithPassword` 的 `B()` 允许 phone 作为 username）。
  2. 扩展 `t02ProxySignin`：**业务用户名映射到该平台 phone 标识**（而非仅限 email），使密码登录可用。
  3. 同样完成三表授权与业务数据写入。

| 步 | 写哪里 | 失败回退 |
|---|---|---|
| 平台建号（B1/B2） | 平台 auth 用户池 | signUp 失败全链回滚 |
| 用户名→平台标识映射 | relay 映射表 / env（见 §2.4） | 映射缺失 → 密码登录失败（OTP 仍可用），提示管理员补映射 |
| 三表授权 | 云端 `users` + `user_roles` | 普通顾问无需写；晋升 senior/admin 漏写 → 停在 consultant 基础菜单 |
| 业务数据 | `DB.users` | 缺失 → 提示重同步 |

### 2.4 用户名→平台标识映射（不能只有 admin）
现状 `t02UserEmail` 内置 `admin→xunyibao@agent.qq.com` + env 覆盖，**无法支撑多用户**。改造方案（按优先级）：
1. **推荐**：relay 新增**映射表**（落 `DB.user_login_map` / data.json，键=业务用户名，值=平台 email 或 phone），`t02UserEmail` 改为**查表优先、内置/env 兜底**；映射由管理端点 `POST /api/admin/account-map` 写入（adminGate 守护，见 §8）。新增/改用户名时同步维护。**注意：`DB.user_login_map` 是全新建的映射集合，当前线上并不存在**（实测 `_publish_relay_newcloud/data.json` 无此键），由 `/api/admin/account-map` 首次写入时创建，创建前 `t02UserEmail` 走内置/admin+env 兜底。
2. **零改码兜底**：继续用 env `RELAY_T02_USER_MAP=zhangqian=xxx@x.y,...`，但需改部署配置，**不满足"页面可维护"**，仅作应急。
3. 映射唯一性：`public.users.username` UNIQUE 已经是业务唯一锚；映射表须与之一致，冲突时**以 `public.users.username` 为准**（管理通道权威）。

> 注意：`t02ProxySignin` 现为同步调用 `t02UserEmail`；若改为查表（异步 I/O），需同步把它改为 `async`（它本身已是 `async function`，改内部 `await` 即可，改动面可控）。

---

## 3. 三处同步的准确定义

### 3.1 三处各自的权威源
| "处" | 内容 | 权威源 | 角色定位 |
|---|---|---|---|
| **用户名** | 业务账号名（如 admin/zhangqian） | `public.users.username`（UNIQUE） | 业务身份锚；login 映射须与之对齐 |
| **云端** | `public.users`（username/phone/hash）、`public.user_roles`（角色）、`profiles`、`relay DB.users`（业务数据） | `public.users` + `user_roles` 为账号/角色权威；`DB.users` 为业务数据权威 | 权威层；写仅管理通道（三表）/ relay（DB.users） |
| **页面** | `localStorage.wb_fhes_cons_users`、`state.role`/`session.roles`/`canAccess` | localStorage **仅离线兜底/镜像**，不是账号源；角色来自云端 `user_roles` 读回 | 展示层；登录后从云端读穿刷新 |

### 3.2 同步方向与冲突裁决
```
平台 auth(uid+凭据)  ──登录签发──▶  relayed uid
云端 public.users + user_roles  ──管理通道写──▶  账号/角色权威
云端 user_roles ──consAfterLogin(active 读)──▶ state.role/session.roles/canAccess（自动实时）
relay DB.users ──/api/user/:id(token+归属)──▶ 业务数据（自动实时）
relay DB.users /api/all ──syncAll→syncStatusUI2──▶ 页面业务展示（自动实时，但与账号无关）
localStorage.wb_fhes_cons_users ──读穿镜像──▶ 人员管理列表（需新代码，现状无）
平台 auth 侧手机号 ╳ 不可写 ╳ ──▶ 与 public.users.phone 不同轴（已知限制）
```
**冲突裁决**：
- 账号/角色/业务手机号的**唯一权威 = 云端 `public.users` + `user_roles` + `relay DB.users`**；localStorage 冲突时**以云端为准**覆盖镜像。
- 平台 auth 侧手机号是**独立轴**，不可被业务层改写；冲突时**业务展示以 `public.users.phone` 为准**，并标注"平台登录手机号可能不同步"（见 §6）。
- 业务用户名冲突以 `public.users.username` UNIQUE 为准；login 映射表跟随。

### 3.3 哪些自动实时、哪些只能管理员 SQL 补（诚实）
| 能力 | 自动实时？ | 说明 |
|---|---|---|
| 普通顾问默认 consultant 基础权限 | ✅ 自动（零人工 SQL） | `consAfterLogin` 读 `user_roles` active，空集走 `_applyRoleFail`（有缓存保留缓存角色、无缓存回落 `_role`=consultant）；consultant 可见全部 PAGE_PERM=0 页面，**不会无菜单**；fail-closed 语义=保留缓存+报错提示，不是降为无权限 |
| 角色 → 菜单可见 | ✅ 自动 | `consAfterLogin` 读 `user_roles` active → `canAccess` |
| 业务数据（name/phone 展示、归属） | ✅ 自动 | relay `/api/user/:id`、`/api/all` |
| 人员管理列表镜像 | ⚠️ 需新代码 | 现状纯 localStorage，**必须新增"登录后拉云端列表刷新镜像"逻辑**，且源必须是 `DB.consultant_accounts` / 账号侧，**不得取 `DB.users`（客户数据）** |
| `public.users` 的 username/phone/hash 变更 | ❌ 只能管理员 SQL | 前端无写策略；R2 缺口不可绕过 |
| senior/admin 晋升写 `user_roles` | ❌ 只能管理员 SQL | **仅晋升 senior/admin 才需**；普通顾问默认 consultant 无需写；同上 R2 缺口 |
| 平台 auth 手机号 | ❌ **平台无能力** | 不可补；页面标注限制 |

---

## 4. 手机号登录闭环（默认 consultant 自动生效）

### 4.1 默认角色语义（非死锁点）
普通新用户无 `user_roles` active 行 → `consAfterLogin` 读空 → `_applyRoleFail` → 有缓存保留缓存角色、无缓存回落到 `_role`（默认 `consultant`）→ **基础菜单可见、不会无菜单**（consultant 可见全部 PAGE_PERM=0 页面）。**但 senior/admin 岗位用户若漏写 `user_roles` 会停在 consultant 基础菜单**（人员管理 `users` 需 level 2）→ 只有**晋升场景**才需要建号与授权原子化。

### 4.2 可行机制：普通顾问建号即基础权限；晋升才追加授权（按需提权）
平台建号（前端/relay，可自动）默认落到 `consultant` 基础权限、**零人工 SQL**；只有 senior/admin 晋升授权（管理通道，人工）需追加。可行机制是把晋升授权固化为一个**按需提权清单**：

1. 通道 A/B 建出平台账号拿到 uid 后，普通顾问**到此即完成**（`DB.consultant_accounts` 登记业务侧，基础权限由 fail-closed 自动生效），无需 SQL；
2. **仅当角色选 senior/admin 时**，页面**立即生成一段预置晋升 SQL**（uid/username/phone/role 参数化，值来自本轮真实签发，禁止编造）并提示管理员执行：`INSERT public.user_roles(user_id,role,'active') ON CONFLICT(user_id,role) DO NOTHING`（如仍需 `public.users` 补 phone/username/hash，另附 `INSERT ... ON CONFLICT(id) DO UPDATE`）；
3. 用户（重新）以手机号 OTP 登录 → `consAfterLogin` 读到 active 角色 → 晋升菜单可见；普通顾问不写 `user_roles` 也可见基础菜单；
4. **验收真红点**：晋升 senior/admin 时故意漏 `user_roles` INSERT → 登录后 `canAccess('users')===false`（普通顾问漏写不算错，见 §10 T4）。

> uid 铁律：`user_roles.user_id` 必须是平台**本轮真实签发的数字 uid**（`session.user.id` / JWT `sub`），禁止用本地 `U00x`、旧云 uid 或编造值。

---

## 5. 管理员改指定用户手机号 + OTP 验证归属（决策 2 + 3）

### 5.1 核心陷阱（必须先讲清）
按 §0.4 源码核实的 `verifyOtp` 分支：`isExistingUser:false` → 自动 `signUp` 建号；`isExistingUser:true` → `signIn`。换号场景的**新手机号未注册平台账号**：
- 若传 `isExistingUser:false` → `verifyOtp` 会**凭空建一个新平台账号**（严重错误）；
- 若传 `isExistingUser:true` → 平台无该号账号，`signIn` 失败。

两条 SDK 分支都不满足"给已存在用户换联系手机号 + 仅验证新号归属"的语义。**绝不能复用 `consAcctVerify` / `verifyOtp` 做归属验证**，必须走 §5.2 的裸验证原语。

### 5.2 正确原语：OTP 只验证、不建号
用 relay 代理平台的**裸验证端点** `/.cloud/auth/v1/verification` + `/.cloud/auth/v1/verification/verify`（路径来自 SDK 常量 `verification` / `verificationVerify`），拿 `verification_token` 即止，**不调用 signUp/signIn**。该路径由 relay 用 publishableKey 代理（与 `t02ProxySignin` 同构），**须上线前只读取证/探活确认**（见 §9 UNCLEAR-2）。

### 5.3 完整流程
| 步 | 动作 | 鉴权 / 归属 | 写哪里 |
|---|---|---|---|
| C1 | 超管在人员管理点某用户「编辑」，改手机号字段为**新号** | `canAccess('users')===true`（前端）+ relay `adminGate` | 仅表单 |
| C2 | relay `POST /api/admin/otp/send {uid,phone:newPhone}` → 平台 verification（`phone_number`,`target:"ANY"`） | `adminGate` + target uid 存在 | 平台发码，**不建号、不改号** |
| C3 | 用户输入新号收到的验证码；relay `POST /api/admin/otp/verify {uid,phone,verificationId,code}` → verification/verify 得 token | `adminGate` + OTP 正确 → 证明"管理员持有新号" | **不写库** |
| C4 | relay `POST /api/admin/phone {uid,phone,otpToken,audit}`：校验 OTP token 有效 + adminGate + `canAdminWriteUser(admin,target)` + 写审计 | fail-closed；**匿名必 403** | `DB.users[uid].phone`（业务数据）+ 审计 `advisor_write_audit` |
| C5 | **管理通道**执行 `UPDATE public.users SET phone=?,updated_at=now() WHERE id=?` | 主理人另轮显式授权 | 云端 `public.users.phone`（业务权威） |
| C6 | 页面刷新人员管理镜像；展示"业务手机号已改 / 平台登录手机号未同步"双状态 | — | localStorage 镜像 + 限制标注 |

### 5.4 归属隔离（不得放宽）
- `canWriteUser` / `b3CallerOwns` **原样保留**，普通用户写仍仅限本人 / 绑定顾问。
- 新增 **`canAdminWriteUser(callerUid,targetUid)`** = `adminGate(caller)===true && target 存在`，仅用于管理端点；**全程写 `advisor_write_audit`**（sub / target / endpoint / at），与 `/api/user/:id` 现有审计同构。
- `adminGate` fail-closed：任一环节失败（无 token / 验签失败 / 角色读失败 / 空集）→ 403，**绝不放行匿名**（防 book 事故重演）。

### 5.5 "平台 auth 侧手机号不同步"如何在页面呈现
见 §6。页面**不得**把业务手机号改成功当作"登录手机号已改"，必须并列展示两个状态。

---

## 6. 换号限制标注（页面文案 + 文档口径）

### 6.1 页面提示文案（建议直接采用）
- 编辑弹窗手机号字段下方常驻灰字：
  > 说明：此处修改的是**业务联系手机号**（用于顾问联系与记录归属）。受当前平台能力限制，**登录所用的平台手机号暂不支持同步修改**；如需用新号登录，请使用「获取验证码」的手机号 OTP 方式，或联系管理员处理。
- 提交成功后的结果提示（**不假绿**）：
  > ✅ 业务手机号已更新；⚠️ 平台登录手机号未同步（已知限制）。当前账号仍可用原手机号/用户名登录，也可用已验证的新号通过验证码登录业务功能。
- 人员管理列表手机号列：业务手机号旁加一枚小标 `业务号`；若该用户 `public.users.phone` 与平台登录号不一致，追加灰色角标 `平台号未同步`（数据来自管理通道对账，缺失时**不显示"已同步"**）。

### 6.2 文档口径
- 所有设计/验收/上线文档统一表述：**"业务层手机号已改 + 平台 auth 手机号不同步（已知限制）"**。
- 禁止出现"手机号三处同步完成""换号已全量生效"等表述；验收判据以"业务库对 + 页面标注在 + 审计在"为准。

---

## 7. 前端改造坐标（精确到函数 / 行号）

| 函数（坐标） | 改造 | 是否改 async | 防破坏要点 |
|---|---|---|---|
| `renderUsers` :6996 | 列表增加账号状态、`业务号/平台号未同步`角标、OTP 换号入口；**登录后拉取云端列表刷新 localStorage 镜像** | 是（读云端 + 映射） | 保留 `users:2` 门禁；不触碰 `currentUser.id` 自编辑禁项 |
| `showUserForm` :7015 | 增加建号通道选择（手机号 OTP / 用户名密码）、邮箱或平台标识字段、限制标注文案 | 否（仅渲染） | 保留 `uf-*` 字段 id 兼容门禁脚本 |
| `saveUser` :7032 | **分流**：新增→调 account/create；编辑普通字段→`/api/user/:id`；改手机号→走 §5 OTP 流程（**禁止直接写 phone**）；手机号格式校验 `^1\d{10}$`（对齐 `consAcctSend`） | 是 | 不得直接 `saveUsers` 后宣称云端已同步；本地写仅作镜像 |
| `toggleUser` :7049 | 明确语义：本地 `status` 禁用 vs 云端 `user_roles.status`；禁用超管需二次确认 | 是 | 不得绕过 `users:2`；不得禁用自己 |
| `doLogin` :6941 | 账密优先链保持；密码登录因映射扩展可能需提示；保留本地兜底但标注"离线态" | 否（已是异步链） | 保留 fail-closed 与 `consAfterLogin` 调用 |
| `consAcctSend` :11427 / `consAcctVerify` :11443 | **抽出通用 OTP helper** 供换号复用；但换号**走 §5.2 裸验证端点**，不复用 `verifyOtp` 的 signUp 分支 | 已是异步 | 不改 `_consOtp` 既有登录语义 |
| `consAfterLogin` :11453 | **不改核心**；确认新角色喂给 `state.role`/`session.roles`/`canAccess`（现状已满足） | 否 | 保留 fail-closed，禁恢复 legacy `profiles.upsert` |
| `canAccess` :1065 / `PAGE_PERM` :1047 | **不改**；`users:2` 保持 | 否 | 门禁脚本依赖 `PAGE_PERM` 字面顺序 |
| `syncStatusUI2` :7181 | **不改语义**（客户业务数据）；人员管理另设独立账号同步状态，禁止复用它显示"账号已同步" | 否 | — |

### 新增 helper（建议）
- `consAdminApi(path, body)`：带 `x-fhes-user-token` 调 relay 管理端点，统一错误/鉴权 401 处理（对齐 W45/R5 token 加固口径）。
- `normPhone(p)`：`p.replace(/[\s\-()]/g,'')`，与 relay :1338 归一一致。
- `consFetchUsers()`：拉云端账号列表刷新 localStorage 镜像。**顾问账号权威 = relay 全新建的独立顾问账号集合 `DB.consultant_accounts`（仅顾问、不含客户；当前不存在，由建号端点首次写入时创建）+ `public.users` 可见列 + `user_login_map` 映射**，`user_roles` active 仅用于角色叠加。**严禁把 `DB.users` 当作顾问账号列表来源**——实测 `DB.users` 7 行全是客户业务数据（字段 `id/selfData/phone/name/gender/age/ph/registeredAt/bound_advisor_id`，如 <EXAMPLE_UID> 张之千、QATEST001、<UID_REDACTED> 等），顾问业务账号 U001/U002/U003 从不在其中。
- `renderPhoneChangeModal(uid)`：OTP 换号弹窗（新号 + 验证码 + 限制标注）。
- `verifyPhoneOwnership(uid, phone, code)`：调 `/api/admin/otp/verify`，只验不建号。

### 构建同步
改真源后：`node _rebuild_cons_p202.js` → 同步 4 副本（md5 基线 `<TOKEN_REDACTED>`/`1027782B`）→ 刷门禁锁（contract_points / ZERO_REG / ONLINE_MD5）→ 门禁复跑。**本轮不做**。

---

## 8. relay 端点清单（新增 + 复用；fail-closed + 归属校验）

### 8.1 新增端点（均在 `server.js` POST 分支，统一 `adminGate` + 审计，禁匿名）
| 端点 | 方法 | 鉴权 | 写哪里 | 备注 |
|---|---|---|---|---|
| `/api/admin/otp/send` | POST | `adminGate` + target uid 存在 | 平台 verification（发码，不落库） | 打新手机号；限频防滥用 |
| `/api/admin/otp/verify` | POST | `adminGate` + OTP 正确 | 平台 verification/verify（**只验不建号**） | 返回 otpToken；失败 403/400 |
| `/api/auth/signup` | POST | 公开（验证 token 由平台校验）+ 限频 | 平台 signup → 返回 uid | 供通道 A/B 建号；`kind` 区分 phone/email |
| `/api/admin/account/create` | POST | `adminGate` | `DB.consultant_accounts` + `user_login_map` | 建号后业务侧登记（仅顾问账号，不含客户）；普通顾问默认 consultant 无需 SQL，晋升 senior/admin 才走管理通道写 `user_roles` |
| `/api/admin/account-map` | POST | `adminGate` | `DB.user_login_map` | 维护用户名→平台标识映射 |
| `/api/admin/phone` | POST | `adminGate` + `canAdminWriteUser` + OTP token 有效 | `DB.users[uid].phone` + `advisor_write_audit` | 业务换号；**不碰平台 auth** |

### 8.2 `adminGate` 设计（当前 relay 缺失，必须新建，fail-closed）
```
adminGate(req):
  1. tok = clientJwtFromReq(req); 无 → 403
  2. verifyUserSession(req,true); 失败 → 403
  3. sub = decodeJwtSub(tok); 失败 → 403
  4. 带 sub 的 JWT 读云端 user_roles?user_id=eq.<sub>&role=eq.admin&status=eq.active
     （复用 consAfterLogin 的同构读；RLS 策略仅校验 status，GRANT 给 authenticated）
  5. 命中 ≥1 行 → 放行；空集/异常/读失败 → 一律 403
  可选：叠加 ADMIN_UID_ALLOWLIST env 纵深防御（空白名单不跳过，与顾问白名单口径一致）
```
> R2 提示：`auth.uid()` 在 database REST 通道失效，但此处 RLS 策略 `user_roles_auth_read` 只用 `status='active'`，且用调用者 JWT 读自己的角色，**不依赖 GUC**，故可行；仍需上线前只读取证确认（§9 UNCLEAR-3）。

### 8.3 复用端点（不重写）
- `/api/auth/login` :1328 —— 账密登录（`t02ProxySignin`）。
- `/api/user/:id` :1334 —— 业务数据写（`canWriteUser` + 查重合并 + 审计）。
- `/api/w3/enroll` :1941 —— profiles 写（consultant 默认角色）。
- `/api/all` —— 业务数据镜像（syncStatusUI2）。

### 8.4 安全红线
- **任何新端点不得匿名写**（book 事故）；所有写端点 `adminGate` 或 `verifyUserSession` 前置。
- `canWriteUser` / `b3CallerOwns` **不放宽**；管理写单列 `canAdminWriteUser` 并全程审计。
- 手机号一律归一（`replace(/[\s\-()]/g,'')`）后查重/写入，防止重复账号。

### 8.5 【实施硬约束】新集合必须同步 relay 三处持久化白名单（N-07 历史坑）
> 来源：主理人独立复核 `server.js`；本项目 `fid_*` 六集合曾因漏同步白名单导致 relay 重启丢数据（N-07）。凡新增内存桶集合，**必须同时改三处，缺一即重启丢数据**。
本设计新建的两个集合 **`DB.consultant_accounts`（独立顾问账号集合）** 与 **`DB.user_login_map`（用户名→平台标识映射）**，落地时三处必须同步：
1. **`freshDB()`（server.js:191-193）**：当前 22 桶对象字面量，加入 `consultant_accounts:{}` / `user_login_map:{}`。
2. **`rebuildFrom()`（server.js:272-296）**：在 `else if (r.collection === '...') DB.xxx[r.key] = r.data;` 分支链中，各加一条 `else if (r.collection === 'consultant_accounts') DB.consultant_accounts[r.key] = r.data;` 与 `else if (r.collection === 'user_login_map') DB.user_login_map[r.key] = r.data;`（对齐现有 `advisor_of` / `cid_uid_map` 写法）。
3. **兼容加载（server.js:2205 附近，旧版 `['advisor_of','cid_uid_map']` 兼容数组）**：追加两个新集合名，保持一致——`['advisor_of','cid_uid_map','consultant_accounts','user_login_map'].forEach(...)`，避免旧 data.json / SQLite 回载时新桶为 `undefined`。

**门禁**：T2 relay 冒烟须增加"写入两新集合 → 重启 relay → 回载后两集合非空且键值一致"的用例；变异点 M5 = 故意漏改 `rebuildFrom()` 分支 → 重启后集合丢失必须真红。

> §8 口径补充（T1 只读取证闭合）：`server.js` 全文**无任何 `verification` / `verification/verify` 代理端点**（仅 `/.cloud/auth/v1/signin` :776、`user/me` :258/:832/:839），故 §8.1 的 `/api/admin/otp/send`、`/api/admin/otp/verify` **确为全新增端点，非改造已有端点**；其可用性/返回结构仍按 UNCLEAR-2 在 T1 只读取证确认。

---

## 9. 风险与不可行项（平台能力缺口 + 降级）

| # | 缺口 / 风险 | 影响 | 降级路径 |
|---|---|---|---|
| R1 | **平台无改手机号能力**（无 updateUser-phone / 换绑端点） | 换号只能改业务库，登录号不同轴 | 业务库改 + 页面双状态标注（§6）；新号登录走 OTP |
| R2 | 前端无法写三表（列级权限 + 无写策略 + `auth.uid()` GUC 失效） | 建号授权/换号/改角色须人工 | 管理通道 SQL + 参数化模板；禁止尝试 RLS 放行 |
| R3 | relay 无 service_role / 无服务端令牌 | 不能服务端签发或改平台账号 | 全部平台动作走 publishableKey 网关代理；授权走管理通道 |
| R4 | signUp 拒绝纯账密（无 token 直接报错） | "纯用户名密码建号"不可行 | 建号统一走 `verifyOtp({isExistingUser:false,password?})`（内部自动 signUp）；通道 B 按 §2.3 B1/B2，建号仍依赖一次性 OTP |
| R5 | `verifyOtp` 对新号会 signUp | 换号归属验证会误建号 | §5.2 裸 verification/verify 端点，只验不建号 |
| R6 | 晋升 senior/admin 时漏插 `user_roles` → 权限停在 consultant 基础菜单 | 普通顾问默认态不受影响，仅晋升者权限不足 | 晋升场景参数化 SQL + 变异真红点（T4，口径改为"晋升漏写停在 consultant"） |
| R7 | 本地假账密兜底仍在 | 与云端权威冲突、离线态误认在线 | 兜底保留但 UI 标注"离线态"；联网后云端覆盖镜像 |
| R8 | `syncStatusUI2` 是业务数据 | 误当账号同步 → 假绿 | 人员管理独立账号同步状态，不复用该指示器 |
| R9 | 人员管理列表现状无云端读 | "三处同步"名不副实 | `consFetchUsers()` 登录后读穿刷新镜像 |
| R10 | 邮箱 OTP 投递能力未知（UNCLEAR-1） | 通道 B1 可能不可用 | B2 降级：手机 OTP 建号 + 扩展 login 映射到 phone |
| R11 | 平台 verification/verify 裸端点代理可用性未知（UNCLEAR-2） | §5.2 换号验证受阻 | 上线前只读取证；若不可用，退回"OTP 登录到新号后由后端记 uid→新号归属"的间接证明（同样需管理通道写） |

### UNCLEAR 与假设
- **UNCLEAR-1**：平台邮箱 OTP 是否可正常投递到任意管理员配置邮箱 → 决定通道 B1/B2 取舍。**实施前必须只读取证**。
- **UNCLEAR-2**：relay 用 publishableKey 代理 `/.cloud/auth/v1/verification/verify` 是否可用、返回结构（`verification_token` 字段名）→ 决定 §5.2。**实施前必须只读取证**。
- **UNCLEAR-3**：relay 带调用者 JWT 读 `user_roles` 判定 admin 是否稳定（与 `consAfterLogin` 同构，但服务端通道需实测）→ 决定 `adminGate`。**实施前必须只读取证**。
- **假设**：用户所述"手机号登录"= 手机号 OTP 登录（现成 `consAcctSend/Verify`），与平台 auth 手机号是否为登录标识无关；平台侧手机号不同步不影响 OTP 登录链路。

---

## 10. 实施切片 T1–T5（每片可独立验收，含改动面 / 门禁 / 变异真红点）

> 全部切片为**后续工作**；本轮只输出本设计文档，零源码改动零部署。所有线上写须主理人另轮显式授权。

### T1：前置只读取证 + 权威底稿锁定
- **改动面**：仅文档 + 只读取证脚本（不改生产码）。核实 UNCLEAR-1/2/3。
- **门禁**：只读探针脚本跑通并记录平台返回结构；不得产生任何写。
- **变异真红点**：把探针改成"跳过 verify 直接 signUp"应被判为违规（证明团队理解 signUp 需 token）；另验证 `verifyOtp` 的 `isExistingUser` 分支语义（false=自动建号 / true=登录）在目标环境成立。

### T2：relay 管理端点与 adminGate（relay-only，本地）
- **改动面**：`server.js` 新增 §8.1 六端点 + `adminGate` + `canAdminWriteUser` + login 映射表 + 审计；`t02UserEmail`/`t02ProxySignin` 改异步查表；`/api/auth/signup` 按 §2.1 的 **verifyOtp 语义**（verification/verify → 自动 signUp，`isExistingUser` 由 sendOtp 返回值驱动，password 可选透传）实现，禁止手工三段拼装。
- **门禁**：relay-only 冒烟（无 token → 401/403；非 admin → 403；admin + 正确 OTP → 200）；`canWriteUser`/`b3CallerOwns` 未改；建号端点传 `isExistingUser:true` 对未注册新号必须失败、`false` 对已存在号必须被识别为错误路径。
- **变异真红点**：
  - M1 去掉 `adminGate` → 匿名调用 `/api/admin/phone` 必须失败（防 book 事故）。
  - M2 跳过 OTP verify → `/api/admin/phone` 必须拒绝写。
  - M3 把换号 OTP 验证误接成 `verifyOtp({isExistingUser:false})` → 必须被验收判为"对未注册新号误建号"真红（§5.1 陷阱）。
  - M4 建号端点硬编码 `isExistingUser` 而忽略 sendOtp 返回值、或跨步丢失 sendOtp 的 `is_user` → 必须真红（§2.1 分支约束）。
  - M5 新增集合 `consultant_accounts` / `user_login_map` 漏改 `freshDB()` 或 `rebuildFrom()` 白名单 → 写入后重启 relay 必须丢数据、真红（§8.5 N-07 硬约束）。

### T3：前端人员管理页改造（async + 换号 UI + 限制标注）
- **改动面**：`app.js` §7 各函数 + 新增 helper；改真源 → 重建 → 4 副本 → 刷锁。
- **门禁**：静态契约点（函数/字段/limit 文案）+ `PAGE_PERM users:2` 未变 + CDP 真浏览器（超管可见、非超管 403）。
- **变异真红点**：
  - M1 去掉手机号格式校验 → `saveUser` 必须拒存。
  - M2 把"业务号已改"文案改成"三处已同步" → 文案门禁必须真红（防假绿）。
  - M3 让 `toggleUser` 绕过 `canAccess` → 门禁脚本真红。

### T4：云端三表授权与管理通道执行（**需显式授权**）
- **改动面**：参数化 SQL 模板（建号 users+user_roles、换号 `UPDATE public.users.phone`、login 映射对账）；由主理人执行。
- **门禁**：SQL 干跑校验（uid 必须为真实签发、UNIQUE 冲突处理、ON CONFLICT）；写前后对账快照。
- **变异真红点**：晋升 senior/admin 场景故意漏写 `user_roles` INSERT → 该 uid 登录后 `canAccess('users')===false`（证明晋升授权必需）；普通顾问不写 `user_roles` 为正确态，不测。

### T5：端到端闭环 + 门禁全绿 + 部署授权 + 线上取证
- **改动面**：全量门禁复跑、4 副本 md5 一致、CRLF、契约锁、CDP 旅程（建号→授权→OTP 登录→菜单可见→换号→双状态标注）。
- **门禁**：release gate 全绿；部署前硬核验；线上逐字节取证。
- **变异真红点**：破坏 login 映射（B 通道用户名→平台标识）→ 密码登录必须真红而 OTP 仍绿（证明双通道独立）。

### 依赖图
```mermaid
graph TD
  T1[T1 只读取证/UNCLEAR 闭合] --> T2[T2 relay 管理端点+adminGate]
  T1 --> T3[T3 前端人员管理改造]
  T2 --> T3
  T2 --> T4[T4 三表授权/换号 SQL 需授权]
  T3 --> T5[T5 E2E/门禁/部署授权/线上取证]
  T4 --> T5
```

---

## 附录 A：类图（数据模型 + 服务）

```mermaid
classDiagram
  class PageUsersUI {
    +renderUsers() void
    +showUserForm(uid) void
    +saveUser(uid) async
    +toggleUser(uid) async
    +consFetchUsers() async
    +renderPhoneChangeModal(uid) void
    +verifyPhoneOwnership(uid,phone,code) async
  }
  class LocalUserCache {
    +wb_fhes_cons_users: LocalUser[]
    +loadUsers() LocalUser[]
    +saveUsers(u) void
  }
  class RelayServer {
    +t02ProxySignin(user,password) async
    +t02UserEmail(name) string
    +canWriteUser(caller,target) bool
    +b3CallerOwns(caller,owner) bool
    +adminGate(req) async~bool~
    +canAdminWriteUser(caller,target) bool
    +otpSend(uid,phone) async
    +otpVerify(uid,phone,code) async~token~
    +adminPhone(uid,phone,token) async
  }
  class CloudSDK {
    +signUp(args) async
    +signInWithPassword(args) async
    +sendOtp(args) async
    +verifyOtp(args) async
    +getSession() async
  }
  class AdminSQLChannel {
    +insertUsers(uid,username,phone) void
    +grantRole(uid,role) void
    +updatePhone(uid,phone) void
  }
  class public_users {
    +id: text PK
    +username: text UNIQUE
    +password_hash: text
    +phone: text
    +status: text
  }
  class user_roles {
    +user_id: text FK
    +role: enum
    +status: text
  }
  class DB_users {
    +uid: key
    +name: text
    +phone: text
    +bound_advisor_id: text
  }
  PageUsersUI --> LocalUserCache : 镜像/离线兜底
  PageUsersUI --> RelayServer : 管理端点
  PageUsersUI --> CloudSDK : OTP/signUp
  RelayServer --> CloudSDK : 网关代理
  RelayServer --> DB_users : 读写
  AdminSQLChannel --> public_users : INSERT/UPDATE
  AdminSQLChannel --> user_roles : INSERT/UPDATE
  public_users <.. user_roles : user_id FK
  PageUsersUI ..> user_roles : consAfterLogin 读 active
```

## 附录 B：时序图（管理员换号 + OTP 归属验证）

```mermaid
sequenceDiagram
  participant A as 超管(页面)
  participant F as app.js saveUser
  participant R as relay adminGate 端点
  participant P as 平台 verification
  participant M as 管理通道(主理人SQL)
  participant C as 云端 public.users
  participant D as relay DB.users

  A->>F: 编辑用户 uid，填新手机号
  F->>F: normPhone + ^1\d{10}$ 校验 + canAccess('users')
  F->>R: /api/admin/otp/send {uid,phone}
  R->>R: adminGate + target 存在
  R->>P: verification(phone_number,target=ANY)
  P-->>R: verificationId
  R-->>F: verificationId
  A->>F: 输入新号收到的验证码
  F->>R: /api/admin/otp/verify {uid,phone,verificationId,code}
  R->>P: verification/verify(verification_id,verification_code)
  P-->>R: verification_token (成功)
  R-->>F: otpToken (只验不建号)
  F->>R: /api/admin/phone {uid,phone,otpToken}
  R->>R: adminGate + canAdminWriteUser + OTP 校验 + 审计
  R->>D: DB.users[uid].phone = phone
  R-->>F: ok + 审计记录
  F->>M: 提示主理人执行 UPDATE public.users.phone
  M->>C: UPDATE public.users SET phone=? WHERE id=?
  C-->>M: 成功
  F->>F: 刷新列表 + 展示"业务号已改 / 平台登录号未同步"
```

---

## 附录 C：核心结论 5 条

1. **人员管理是纯本地假数据**，账号权威在云端三表：三表前端无写策略、relay 无 service_role，**所有账号/角色/换号写必须经管理通道 SQL**（另轮显式授权）。
2. **双通道建号都绕不开 OTP，且建号由 `verifyOtp` 一次完成**：源码证实 `verifyOtp` 内部已封装 signUp（`isExistingUser:false`→自动建号、`true`→登录），无需手工拼 signUp；`password` 可选决定后续密码登录能力。手机号 OTP 建号为主通道，"用户名密码"只是凭证形态、建号仍依赖一次性 OTP（纯账密建号被平台拒绝）；须扩展 **用户名→平台标识映射**（不能只有 admin）。
3. **"三处同步"必须重新定义**：云端 `public.users`+`user_roles`+`relay DB.users` 是权威，页面 localStorage 只是读穿镜像，角色经 `consAfterLogin` 自动实时刷新；**平台 auth 手机号轴明确不同步**。
4. **换号只能"业务层改 + 标注限制"**：用裸 `verification/verify` 验新号归属（**禁用 `verifyOtp`，否则误建号**），写 `DB.users.phone` + 管理通道 `UPDATE public.users.phone`，页面并列展示"业务号已改 / 平台登录号未同步"，**绝不假绿**。
5. **普通顾问默认 consultant 基础权限由 fail-closed 自动生效、零人工 SQL**：仅晋升 senior/admin 才需同步 INSERT `user_roles` active 行，否则停在基础菜单；以参数化晋升 SQL 清单固化，变异真红点=晋升漏写停在 consultant（`canAccess('users')===false`）。
