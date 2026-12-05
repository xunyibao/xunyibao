# FHES 注册新用户「获取验证码」报 ResourceExhausted · 故障处置报告 V1.0

> 日期：2026-11-05　状态：✅ 根因已定位、可用路径已验证；**主理人已拍板：只换链接（不改代码、不部署）、顾问端暂缓**
> 真源根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 用户反馈：注册新用户点「获取验证码」出现大段红色报错（附手机截图）

---

## 1. 症状（截图逐字转录）

页面地址栏：`...nsultant-99353.app.workbuddy.host`（**旧顾问端域**）
页面标题：`询祐阁 · FHES 家庭健康赋能...`（= 客户端 `family.html`）
表单：短信登录 / 密码登录、手机号、短信验证码、姓名（选填）、「登录 / 注册」

红色错误文本：

```
rpc error: code = ResourceExhausted desc = get auth config error rpc error:
code = ResourceExhausted desc = get pg database url for project wb-
261008125946-9509-d1aa47c0acc: rpc error: code = ResourceExhausted
desc = PG环境 wb-261008125946-9509-d1aa47c0acc 当前状态为
res_stopped，无法处理请求，请检查是否资源用尽，套餐过期或者账号欠费
```

---

## 2. 定性：**不是前端代码 bug，是云端资源停摆**

| 事实 | 证据 |
|---|---|
| 报错来自 auth 服务端，不是 JS 抛错 | `get auth config error` / `get pg database url` 是服务端 RPC 文案；客户端 `authSmsSend()` 只是把 `r.error.message` 原样显示（`fhes-workspace.html:16439`） |
| 触发点 = 按 publishableKey 反查应用 → 取 PG 连接串 | 错误链明确写出 project id `wb-261008125946-9509-d1aa47c0acc` 状态 `res_stopped` |
| 根因 = VAhX 应用资源耗尽 | `workbuddy_cloud_service inspect`：`wbapp_VAhXk7Nuqz6prLX5suS0Vq` billingStatus=`credits_exhausted`；MCP 通道 `401 ACCESS_TOKEN_INVALID`；数据库 REST `402 DATABASE_RESOURCE_ISOLATED` |
| 与 SEP-01 的关系 | 上一轮已把客户端迁到独立的 6QA9X 云，但**旧链接仍指向 VAhX 域**，旧域上的 `family.html` 仍是旧字节 `8a4ae694`（只含 VAhX key、无 hostname 自适应分支）→ 必然踩停摆通道 |

**代码链路**（`publish-client-v412/fhes-workspace.html`）：
```
authSmsSend()  :16435  →  fhesAuth()  :16338  →  fhesCloud().auth
                        →  a.sendOtp({phone})  :16439
                        →  SDK POST {endpoint}/.cloud/auth/v1/verification
                        →  服务端 get auth config → get pg database url → res_stopped
```
SDK 端点常量：`R.auth = "/.cloud/auth"`、`b.verification = "/v1/verification"`；
`AuthModule.baseUrl = endpoint + R.auth` —— **auth 请求打的是应用自己的域名，两朵云的验证码通道彼此独立**。
SDK 把 `1xxxxxxxxxx` 规范化为 `+86 1xxxxxxxxxx`（`normalizePhone`），服务端正则 `^\+[1-9][0-9]{0,3}\s[0-9]{4,20}$`。

---

## 3. 决定性实测（`_probe_otp_channels.js` v2）

探测方式：向 `/.cloud/auth/v1/verification` 发送**合法 E.164 格式 + 国内不存在的 100 号段**
`+86 <PHONE_REDACTED>` —— 能完整穿过格式校验、真实走到 auth config 与短信网关，
且**不会送达任何真人、不打扰用户**。

| # | 域 + 凭据 | HTTP | 结果 |
|---|---|---|---|
| A | 旧顾问域 `consultant-99353` + VAhX key（截图所用） | **429** | `RESOURCE_EXHAUSTED` → `PG环境 wb-261008125946-9509-d1aa47c0acc 状态 res_stopped`，**与截图逐字同款** |
| B | 新客户端域 `family-health` + 6QA9X key | **200** | 返回 `verification_id` + `expires_in:300` —— **验证码通道完全正常** |
| C | 新域 + VAhX key（错配对照） | 403 | `access_denied: the request origin is not allowed for this client` |
| D | 旧域 + 6QA9X key（错配对照） | 403 | 同上（exact Origin 约束，符合预期） |

**结论**：`A 死 / B 活` —— 用户改用新域即可正常注册，且已实证到「拿到 verification_id」这一层。

### 3.1 探测方法学修正（重要，防止以后误判）

v1 曾用**空 body** 做判别，发现服务端校验顺序是
`① phone_number 格式(正则) → ② get auth config / PG → ③ 手机号或邮箱必填`：

- 带**格式非法**号码 → 两侧都在 ① 被拦，同返回 400 正则错误，**无法区分**通道死活；
- 空 body 虽能区分，但不等价于真实 `sendOtp` 请求。

v2 改用合法格式虚拟号，才得到可信结论。此坑已写入脚本头部注释，避免后人复用错误判别式。

### 3.2 边界（如实声明，不夸大）

- 已验证：auth config 可取、PG 可用、能生成 `verification_id`。
- **未验证**：真实短信是否送达用户手机（用真实手机号发码会打扰真人，本轮不做；需用户用新链接自行试一次）。
- 未执行 `verifyOtp`（需真实验证码），但 verify 与 send 共用同一套 auth config，通道已证实可用。

---

## 4. 线上页面现状（curl 直连取证）

| 域 / 路径 | md5 | 绑定 | 说明 |
|---|---|---|---|
| `consultant-99353/family.html` | `8a4ae694` / 1,728,581 B | 仅 VAhX key、`location.hostname` 自适应 = **0 处** | 旧字节，未随 SEP-01 重新部署 → **必然报错** |
| `consultant-99353/`（index.html） | `971955be` / 866,272 B | 顾问端工作台，仍 VAhX | **顾问端登录同样会报此错** |
| `family-health/family.html` | `e9b93dac` / 1,734,950 B | 6QA9X + hostname 自适应 | 登录框渲染正常（短信登录 ×2、获取验证码 ×8） |
| `family-health/`（index.html） | 487 B 同源跳转 `./family.html` | — | SEP-01 已部署 |

> **认知更正**：上一轮汇报把 VAhX 耗尽的影响写为「顾问端写入可能静默失败」，
> 实际更严重 —— 顾问端 `fhesAuthCons()`（`src/consultant/app.js:9822`）绑同一 VAhX key，
> `consAfterLogin` 前的 `sendOtp`（`:9850`）会**直接被 429 拒绝，顾问端无法登录**。

---

## 5. 解法与决策点

### 5.1 立即可用（零改动、零风险）

**用户改用 SEP-01 已上线的独立客户端域名注册：**

```
https://xunyibao-family-health.app.workbuddy.host/
```

该域绑定健康的 6QA9X 云，已实测 `sendOtp` 返回 200 + `verification_id`。

### 5.2 仍存在的问题（需主理人决策 / 平台侧动作）

| # | 问题 | 可否由代码修复 | 说明 |
|---|---|---|---|
| P1 | **旧链接仍在传播**（微信收藏、历史分享、二维码）指向 `consultant-99353/family.html`，任何从旧链接进来的新用户都会看到报错 | 可，但需**重新部署 VAhX 槽位** `publish-personal/family.html` 为跨域跳转页（导向新域）。涉及改动四副本基准与槽位门禁，且部署须主理人当轮显式授权 | 见 §5.3 |
| P2 | **顾问端登录无法使用** | ❌ 纯代码不可修 | 必须平台侧恢复 VAhX 额度（充值/续费/提工单）；或把顾问端整体迁到 6QA9X，但违背「分离」决策且 VAhX 存量数据当前取不回 |
| P3 | 顾问端登录恢复后，「我的客户/共享码查阅/家道六维」仍读不到客户端新数据 | 二期 | SEP-01 §6 已记录的 R3 降级，三选一：同源 iframe / 改读 relay / 共享码导出导入 |

### 5.3 关于 P1 的技术约束（供决策）

- `publish-personal/family.html` 是**四副本中的 min 部署件**，也是 `_verify_webclient_slot.js`
  比对 `web-client/family.html` 的字节基准、以及 `_verify_cloud_sep.js`、契约点
  `asset_gate_family_html` / `crlf_pure_deploy` 的断言目标。
- 直接把它改成跳转页会**破坏四副本一致性与多个门禁**，须同步调整门禁基线并跑变异测试，
  属于一轮独立改造，不能在「修验证码」时顺手做。
- 另需注意：重新部署 `publish-personal`（VAhX 槽位）是**静态站点部署**，与 VAhX 的
  PG 停摆无关、技术上可行；但按铁律**须主理人当轮显式授权**，且上一轮决策为「先不动 VAhX」。

---

### 5.4 ✅ 主理人决策（2026-11-05 10:10，AskUserQuestion 两项）

| 决策项 | 选择 | 执行含义 |
|---|---|---|
| 旧链接怎么办 | **只换链接**（推荐项） | **不改任何代码、不重新部署 VAhX 槽位、不动四副本基准与门禁**。把 `https://xunyibao-family-health.app.workbuddy.host/` 作为唯一对外入口，由主理人更新微信分享／收藏夹／二维码／历史群消息 |
| 顾问端额度 | **暂缓，先保客户端** | 顾问端登录不可用**明确记为待办**，本期不处理；待平台侧恢复 VAhX 额度后，顾问端登录、配置下发、旧链接验证码会一并恢复 |

### 5.4.1 主理人需执行的动作（唯一待办，agent 无法代劳）

1. 把**所有对外入口**换新域：`https://xunyibao-family-health.app.workbuddy.host/`
   （微信分享卡片、公众号菜单、收藏夹、二维码、历史群消息、名片/物料上的旧链接
   `https://xunyibao-consultant-99353.app.workbuddy.host/family.html`）。
2. 新域入口已验证：`/` = 487 B 同源跳转 → `/family.html`（`e9b93dac`），登录框渲染正常，
   `sendOtp` 返回 200 + `verification_id`。
3. 旧链接**仍会报错**，在全部入口换完之前，如仍有用户从旧链接进来，需人工引导其改用新域。
4. 顾问端工作台（`https://xunyibao-consultant-99353.app.workbuddy.host/`）本期**保持不可登录**状态，
   待平台恢复 VAhX 额度后自然恢复，无需代码改动。

> ⚠️ 提醒：换域后老客户需**重新登录一次**（localStorage 按 origin 隔离，共享码会换新），
> 但 OTP 通道本身可用，重新注册/登录即可。

---

## 6. 本轮产物

| 类型 | 文件 |
|---|---|
| 诊断脚本 | `_probe_otp_channels.js`（v2，4 组判别；合法虚拟号，不发真人短信） |
| 文档 | 本文 |

**未改动**：任何真源 / 部署件 / 云端数据 / 部署工具。本轮为**只读诊断 + 结论固化**；
主理人已明确选择「只换链接」，故**未执行任何部署、未修改任何代码**。

---

## 7. 一句话结论

> 这不是代码坏了，是**旧链接背后的 VAhX 云 PG 环境 `res_stopped`（资源用尽/套餐过期/欠费）**。
> 客户端已迁到独立的、可正常发验证码的 `https://xunyibao-family-health.app.workbuddy.host/`，
> 主理人已拍板**只换链接**（不改代码、不部署）；顾问端登录本期**暂缓**，
> 待平台侧恢复 VAhX 额度后自然恢复，无需代码改动。
