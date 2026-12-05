# FHES · N1 平台能力申请：开放服务端令牌交换（password grant / service identity）

> 用途：提交 WorkBuddy 平台工单，请求为应用 `wbapp_lrDReXkYidh0zgWetbmYVG` 开通**服务端可用的令牌交换能力**，以支撑 relay 服务账号身份闭环。  
> 状态：待主理人提交平台。所有结论均经本地零云业务库写探针实证（仅 auth 态，无业务数据写入）。

---

## 一、应用标识（请平台据此定位）

| 项      | 值                                                                                                                 |
| ------ | ----------------------------------------------------------------------------------------------------------------- |
| 应用 ID  | `wbapp_lrDReXkYidh0zgWetbmYVG`                                                                                    |
| 应用域名   | `xunyibao-advisor-workbench.app.workbuddy.host`                                                                   |
| 访问网关头  | `x-wb-webapp-access-key: wbpk_lrDReXkYidh0zgWetbmYVG_e043KRaQ9iuHZ3R6cMfo1vZeRgnrZQ7r`（anon publishableKey，网关识别用） |
| 鉴权基址   | `{endpoint}/.cloud/auth/v1`                                                                                       |
| 既有终端用户 | `719237056@qq.com`、`xunyibao@agent.qq.com`（均为浏览器 OTP 登录创建，confirmed）                                              |

---

## 二、诉求（满足任一即可解 N1）

**能力 A（推荐）**：为该应用开启 **`password` 授权类型**（grant_type=password），允许以 anon publishableKey 作为 client 发起密码令牌交换。

**能力 B（等价替代）**：为该应用签发 **长期 `client_credentials` / service identity / service_role 密钥**，使 relay 可走服务到服务令牌交换（无需人类密码、无需 OTP）。

> 背景：relay（`fhes-relay-svc/server.js`，部署于该应用）需要一个**稳定、服务端、非交互**的身份 JWT，用于以固定 uid 写入枢纽表 `fhes_relay_store`，随后收紧 RLS（仅放行该 uid + REVOKE anon）。当前以 anon 写入作临时方案（Route C，已上线可用），但无法达成「归户数据仅服务账号可读写」的治理目标。

---

## 三、已实证根因（逐层，附原文）

relay 仅持有 anon publishableKey（无 service_role / client_secret）。对其令牌端点发起的**所有服务端令牌交换**均被拒绝，错误一致为 `invalid_grant`「another client」。

| # | 测试                                                                                  | 端点 / 方式                                                                           | 结果                                                                                                                                     |
| - | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | password grant（仅网关头）                                                                | `POST /.cloud/auth/v1/token?grant_type=password`（body `{email,password}`）         | **401** `{"error":"invalid_grant","error_description":"the session is invalid, expired or issued for another client"}`                 |
| 2 | password grant（补 `apikey` 头）                                                        | 同上 + `apikey: <anonKey>`                                                          | **401** 同错                                                                                                                             |
| 3 | password grant（补 `Authorization: Bearer` + `client_id` + `client_secret` = anonKey） | 同上                                                                                | **401** 同错                                                                                                                             |
| 4 | SDK `auth.signInWithPassword({email,password})`                                     | 走 `POST /v1/signin`                                                               | **401** 同错                                                                                                                             |
| 5 | OTP 发码                                                                              | `POST /.cloud/auth/v1/verification` `{email,usage:'email'}`                       | **200**，返回 `verification_id` ✓                                                                                                         |
| 6 | OTP 验码换 token                                                                       | `POST /.cloud/auth/v1/verification/verify` `{verification_id, verification_code}` | **200**，返回 `verification_token` ✓                                                                                                      |
| 7 | OTP 末步会话交换（**不加** client_id）                                                        | `POST /.cloud/auth/v1/signin` `{username, verification_token}`                    | **401** `invalid_grant`「another client」✗                                                                                               |
| 8 | OTP 末步会话交换（**加** `client_id=wbapp_lrDReXkYidh0zgWetbmYVG`）                          | 同上 + `client_id`                                                                  | **401** `invalid_grant`「another client」✗（同错，证非 client_id 缺失）                                                                           |
| 9 | SDK `auth.signInWithOtp(...).verify({token})` 闭包（同进程，用**最新**真码）                     | 末步 `POST /v1/signin`                                                              | **401** `{"kind":"unauthenticated","code":"invalid_grant","message":"the session is invalid, expired or issued for another client"}` ✗ |

**关键判读**：

- 第 5–6 步证明 OTP 发码/验码链路本身通畅；第 7–9 步证明**唯独「会话令牌交换（signin）」这一步被拒**，且与是否带 `client_id`、OTP 码是否正确无关。
- 错误 `the session is invalid, expired or issued for another client` 是 CloudBase/WeChat OAuth 语义：**verification_token 与做令牌交换的 client 不属于同一 OAuth client**。
- 既有 2 个终端用户均为**浏览器 OTP 登录**所建 → 浏览器（第一方 OAuth client）的令牌交换被接受；而 relay 以 anon publishableKey 发起的服务端请求被当作「another client」整体拒绝。
- `refresh_token` 路径同源必阻（连会话都取不到，无 refresh_token 可续期），未单独验证但结构上不可行。

**结论**：该应用的 gotrue 令牌交换端点**仅对第一方（浏览器）OAuth client 签发会话**，服务端 relay（仅持 anon publishableKey）无法取得任何用户/服务会话 JWT。此为**平台能力缺口，非工程/代码/账号缺失可解**。

---

## 四、期望的平台变更（精确）

满足其一：

- **A**：在应用 `wbapp_lrDReXkYidh0zgWetbmYVG` 的认证配置中**启用 `password` grant**，允许以 anon publishableKey 为 client 完成 `grant_type=password` 令牌交换。
- **B**：为该应用签发 **`client_credentials` grant** 或 **长期 service identity / service_role 密钥**（独立 client_id + client_secret，或 service token），供 relay 服务端换取 JWT。

获批后，relay 的 `acquireSvcJwt()` 即可取得稳定服务账号 JWT（注：我们已经实测证明，139 邮箱 `ridviuu@139.com` 的 IMAP/POP3/SMTP 已开通、授权码有效，可让 relay **自动从邮箱读 OTP → 完成 OTP 登录 → 拿 JWT**，零人工介入；该「最后一里」已就绪，只差 token 交换这一道平台闸）。

---

## 五、验收方案（平台改动后可自检）

1. `POST /.cloud/auth/v1/token?grant_type=password`（或 `grant_type=client_credentials`）携带对应凭据 → 返回 `200` + `access_token`（非 401）。
2. relay 以该 JWT 作为 `Authorization: Bearer` 写入 `fhes_relay_store` 测试集合成功；anon REST 写该表在 REVOKE anon 后返回 42501（闭环 RLS 收紧）。
3. 全程零人工填码（若走 OTP 路径，由 relay 经 IMAP 自动读码完成）。

---

## 六、当前临时方案（不阻塞业务）

- **Route C（anon 写 `fid_*`）已上线**（`fhes-relay-svc/server.js` ② 档2 归户端点族，部署于 lrDReX，sharecode VKBTMFSNEY）。归户写入链路可用，业务价值已解锁。
- S2（服务账号 JWT）/ S4（REVOKE anon + RLS 收紧至 svc uid）**待本平台能力获批后另轮实施**。
