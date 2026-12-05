# FHES · 下一波 L0–L3 主理人裁决与实施授权 V1.0（2026-11-13 00:25）

> **性质**：权威裁决落盘 + 实施规格。上位＝`docs/FHES_下一波_页面按钮缺陷与P2S5fid闭环_权威对账底稿_V1.0_2026-11-12.md`（下称「对账底稿」）
> **真根**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> **铁律**：所有部署须主理人当轮显式授权（本件 L1 已含）；指纹二进制 `md5sum`+`wc -c`；代码为权威源
> **SLOGAN**：询健康之道，祐生命之光

## 0. 主理人裁决原文（逐字）

> **L0**：确认本底稿、确认 B 方法为唯一合法取 token 方式、授权阶段 0；并选 Console 自包含零写探针（推荐）还是先重建脚本。**回复：确认**
> **L1**：授权顾问端 D1 + 6 锁刷新 + 3 副本重建 + 门禁 + 部署；AI_LLM_ON 是否翻回 false。**回复：AI_LLM_ON 无需翻回 false**
> **L2**：阶段 1 真实写库是否授权（不授权即 PARTIAL）；主取证走直连 REST。**回复：授权**
> **L3**：是否推翻 `P2_S5:73`、允许 relay 信任第二朵云 JWT（链③真通的唯一路径）。**回复：推翻，允许 relay 信任第二朵云 JWT**

### 0.1 两处解读（如有误请主理人纠正，不阻塞执行）

| 项 | 解读 |
|---|---|
| L0 的「确认」 | 视为**全取推荐**：① 确认对账底稿为权威；② 确认 B 方法（token 不出浏览器/不进对话/不落盘、Console 自包含）为唯一合法取 token 方式；③ 授权阶段 0；④ 二选一取**推荐项＝Console 自包含零写探针**，**不重建 `p2s5_live_jwt.js` / `_fhes_n1_probe/`**（该目录与脚本经真盘复核不在盘） |
| L3 的「推翻，允许」 | 视为**架构裁决已生效**（`P2_S5:73` 作废、允许 relay 校验 6QA9X JWT），并**本轮启动 relay 单文件实施**（并入 L1 已授权的同一次部署）。但链③ 真通的**残余依赖**见 §4.3，不擅自扩大到客户端 6 副本（L1 明确 AI_LLM_ON 不翻回 false、未授权动客户端） |

## 1. L0 裁定与交付

| 裁定项 | 结论 |
|---|---|
| 对账底稿 | ✅ 确认为下一波权威对账依据 |
| B 方法 | ✅ 唯一合法取 token 方式；⛔ 否决 `jwt.txt` / `P2S5_JWT` env 注入法等任何落盘/带出浏览器的方式 |
| 阶段 0 | ✅ 授权执行（O0–O8，零写库/零核销/零落盘） |
| 探针形态 | ✅ **Console 自包含零写探针**（推荐项）；⛔ 不重建脚本 |

**交付物**：`_work_nextwave/console_phase0_zero_write.js`（阶段 0 零写）、`_work_nextwave/console_phase1_own_write.js`（L2 阶段 1 真实写库）。两份均为**落盘命令文本、不含 token**；由主理人在 lrDReX 顾问端页面 `?sharecode=VKBTMFSNEY` 的 DevTools Console 粘贴执行，token 全程只在 Promise 闭包内。

## 2. L1 授权范围（顾问端）

| 项 | 授权 |
|---|---|
| 顾问端 D1 字段名兼容 | ✅ `src/consultant/app.js:11096` `consAcctBoot()` 与 `:10724` `consAfterLogin()` 改取 `sess.accessToken||sess.access_token`；`:6515` `apiPost()` 读全局，不改 |
| 6 锁刷新 | ✅ 按「改内容 → 算指纹 → 回写锁」自指闭环顺序（`:54` / `:23` / `:79-82`，`:82` 锁 cp.json 自身） |
| 3 副本重建 | ✅ 保持纯 CRLF、md5 全等；须先只读取证既有重建管线，⛔ 禁跑 `_sync_all92.js` |
| 门禁 | ✅ `_preflight_consultant_src.js` / `_verify_advisor_slot.js` / `_preflight_local133.js`；⛔ 禁整跑 `fhes_release_gate.js` |
| 部署 | ✅ **当轮显式授权已给出**；由 team-lead 在独立 QA PASS 后统一执行 |
| `AI_LLM_ON` | ✅ **不翻回 false**，客户端 6 副本 / 四戳 / 资产闸本轮**全部不动** |

⛔ 不改 SDK / 任何带 hash 资产、不改 `fhesCloudCons()`/`fhesAuthCons()`、不改客户端任何文件。

## 3. L2 裁定与交付

| 项 | 结论 |
|---|---|
| 阶段 1 真实写库 | ✅ **授权**（不再判 `PARTIAL`）。范围严格限定：`fhes_fid_registry` **一张表一行**，`fid='F_PROBE_S5_'+时间戳+随机`，`ownerUid=JWT.sub`；POST→201 / GET→恰好 1 行 / **`DELETE ?fid=eq.<该fid>` 必须带过滤** / 清理后 0 行 / 前后 count 相等 |
| 主取证路径 | ✅ **浏览器同域直连 lrDReX PostgREST REST**（去 sharecode + `x-wb-webapp-access-key`）；⛔ 不经 relay `/api/fid/*`（`cloudReq` 不带 `Origin` 疑点未实证，且会连带写 `fhes_fid_audit` 与 relay 本地 SQLite） |
| 回滚兜底 | `docs/FHES_P2-S2_fhes_fid_建表与RLS分层_DDL_V1.0_2026-11-12.sql:261-277`；探针级清理＝带 `fid=eq.` 的 DELETE + count 对账 |

⚠️ 主理人虽已授权，但**真实 JWT 只能由主理人在浏览器内取得**，故本波只交付 Console 脚本、不由 team-lead 代跑；`console_phase1_own_write.js` 内设 `RUN_PHASE_B` 开关（默认 `false`），须主理人显式置 `true` 才执行真实写库。

## 4. L3 裁定（重大架构变更）

### 4.1 裁决生效

- **`docs/FHES_P2_S5_端到端取证_对账与回滚_V1.0_2026-11-12.md:73`「两云隔离、6QA9X JWT 过不了 lrDReX `/user/me`、6QA9X 旁路为死路」的「旁路不可行」结论对 relay 主动校验通道作废**。
- 允许 relay 在 `verifyUserSession()` 中**同时校验 6QA9X 与 lrDReX 两朵云的 JWT**。
- 该结论同步使对账底稿 §4 路径①、§7 中「须重新拍板」的状态转为**已裁定**；`P2_S5:73` 作为历史留痕保留原文不重写。

### 4.2 实施规格（relay 单文件，与 L1 同批部署）

| # | 改动 | 约束 |
|---|---|---|
| 1 | `server.js` 新增 6QA9X `endpoint` + `publishableKey` 常量（值取自客户端真源 `publish-client-v412/fhes-workspace.html:15791`） | 沿用 `CLOUD_HEADER='x-wb-webapp-access-key'` |
| 2 | `verifyUserSession(req)` 改双通道：先 lrDReX（现有含 `Origin` 逻辑），失败再 6QA9X（`Origin: <6QA9X 域>` + 6QA9X publishableKey）；任一 `r.ok` 放行 | ⛔ 不放宽鉴权：仍走 `/user/me`、仍要求 token；**只扩 `/api/client-ai`**，`/api/ai`、`/api/fid/*`、申诉裁决仍只走 lrDReX |
| 3 | `server.js:430` `Access-Control-Allow-Headers` 增加 `x-fhes-user-token` | 链③ 6QA9X→lrDReX 跨源 preflight 的必要修复（对账底稿 §2.4） |
| 4 | 版本戳：`server.js:13` 升 `1.1.7`，`package.json` 同步 `1.1.7` | 消除既有 1.1.5≠1.1.6 漂移 |
| 5 | 保持纯 CRLF、`node --check` OK；改前备份 | ⛔ 不触 6 锁 / 3 副本 / 客户端任何文件 |

**前置实证闸口**：实施前须用 Node 做一次**只读 GET** 到 6QA9X `/.cloud/auth/v1/user/me`（带 `Origin` + 6QA9X publishableKey + 明显伪造的短串 Bearer），确认返回 `401 invalid_grant` 类而非网关 404/拒绝 ⇒ 证明校验通道可达。**未通过则停止改码并如实报告**，不硬改。⛔ 全程不发真实 JWT、不发 OTP、不写云库。

#### 4.2.1 前置实证回执（team-lead 实跑 · 2026-11-13 续轮）

| 项 | 值 |
|---|---|
| 探针 | `_work_nextwave/_probe_6qa9x_user_me.js`（`<TOKEN_REDACTED>` / 3,230 B） |
| 形态 | Node 只读 GET ×2（6QA9X + lrDReX **对照组**）；Bearer 恒为伪造串 `FAKE_PROBE_TOKEN_NOT_A_JWT`；零真实 JWT / 零 OTP / 零云写 / 零核销 |
| 6QA9X 结果 | `HTTP 401` · `{"error":"invalid_grant","error_description":"the session is invalid, expired or issued for another client"}` · 508ms · `content-type: application/json` |
| lrDReX 对照 | `HTTP 401` · 同 `invalid_grant` · 411ms · `content-type: application/json` |
| 判定 | `sixQa9xReachable=true` / `lrDReXControlReachable=true` / `distinguishable=true` ⇒ **`GATE_PASS_PROCEED_RELAY_IMPL`** |

**结论**：两朵云的 `/user/me` 均返回 **gotrue 层**的 `invalid_grant`（而非网关 403/404/502），证明带 `Origin` + 对应 publishableKey 的请求**在网关层可达**、relay 出网第二朵云**不存在白名单阻断**。对照组同时证明该 401 是「通道通、伪造 token 被拒」的**预期真红**，与「网关层阻断」红集合可区分 ⇒ 非零假绿。**闸口通过，L3 改码允许启动。**

⚠️ 本实证只证明「校验通道可达 + 伪造 token 会被拒」，**未证明**「6QA9X 真实浏览器会话 JWT 能被 relay 接受」（须真实 JWT，见 §4.3 #2）。

### 4.3 ⚠️ 残余依赖（必须如实告知，链③ 本轮仍不通）

| # | 依赖 | 状态 |
|---|---|---|
| 1 | 客户端 6 副本 `:18409` `fhesAiUserToken()` 仍取 `sess.access_token` ⇒ token 恒空，`fhesAiRequest()` `if(!tok)` 不发请求即降级 | ⛔ **未修**：修则触客户端 6 副本 + 四戳 + 资产闸，L1 未授权、且 `AI_LLM_ON` 保持 `true` |
| 2 | 无 6QA9X 真实浏览器会话 JWT，无法端到端验证「6QA9X token → relay 双通道 → 200 真出文」 | 【未实证】须主理人日后在 6QA9X 侧取 token 复验 |
| 3 | 6QA9X `/user/me` 通道可达性 | ✅ **已实证 PASS**（§4.2.1：gotrue 层 `401 invalid_grant`，非网关阻断） |
| 4 | 平台是否允许 relay 出网访问第二朵云（`:298` 注释暗示需扩白名单） | ✅ **已实证放行**（§4.2.1 同一探针一并观察，无 403/404/502 白名单阻断） |

⇒ **L3 本轮交付的是「裁决生效 + relay 侧信任通道打通（待实证）」，不是「客户端 AI 按钮可用」**。不得把 L3 外推为链③ 验收通过。

## 5. 实施编排

| 线 | 执行者 | 改动面 | 依赖 |
|---|---|---|---|
| L1 顾问端 | `l1-cons-eng`（工程师） | `src/consultant/app.js` + 3 副本 + 6 锁 | 先备份 → 查重建管线 → 改码 → 刷锁 → 三支门禁 |
| L3 relay | `l3-relay-eng`（工程师） | `fhes-relay-svc/server.js` + `package.json` | 先通道实证 → 改码 → 最小验证 |
| 验证 | 独立 QA（fresh eyes） | 只读 | 两线完成后统一验证，不橡皮图章 |
| **部署** | **team-lead** | `fhes-relay-svc/` → lrDReX | **QA PASS 后执行**（L1 已授权）；顾问端静态页 `fhes-relay-svc/public/index.html` 与 `server.js` 同在该部署源，一次发布 |
| L0/L2 脚本 | team-lead 落盘，主理人 Console 执行 | 无源码改动 | 不依赖 L1/L3 |

⛔ 两条实施线**并行但文件不重叠**：L1 只改 app.js/3 HTML/3 锁文件；L3 只改 server.js/package.json。双方均禁止触碰对方文件。

## 6. 边界与变更记录

| 项 | 说明 |
|---|---|
| 本件动作 | 纯裁决落盘 + 规格；零代码 / 零门禁 / 零云写 / 零部署 / 零 6 锁 / 零副本改动 |
| 已授权但未执行 | 部署（待 QA PASS）、阶段 1 真实写库（待主理人置 `RUN_PHASE_B=true` 并在 Console 执行） |
| 未授权 | 客户端 6 副本 / 四戳 / 资产闸任何改动；`_sync_all92.js`；整跑 `fhes_release_gate.js`；`fhes-data.*.js` |
| 变更记录 | **V1.0**（2026-11-13 00:25）：落 L0–L3 四项主理人裁决、两处解读、L1/L3 实施规格、L3 残余依赖、实施编排；**V1.1**（2026-11-13 续轮）：补 §4.2.1 前置实证回执（`GATE_PASS_PROCEED_RELAY_IMPL`）、§4.3 #3/#4 转「已实证」、新增 §7 L0/L2 交付物台账 |

## 7. L0 / L2 交付物台账（team-lead 落盘，主理人 Console 执行）

| 文件 | md5 / 字节 | 用途 | 副作用 |
|---|---|---|---|
| `_work_nextwave/console_phase0_zero_write.js` | `<TOKEN_REDACTED>` / 12,087 B | 阶段 0：O0–O8 零写库断言（anon/foreign/空归属 42501、O5 404、O6 400、O7 负向对照、O8 JWT 元信息 + 前后 count 对账） | **零写库**（O1 为 RLS 前置闸口，不通即跳过 O2/O3；O8 count 不等时只给带 `fid=eq.` 过滤的人工清理指引，**不自动 DELETE**） |
| `_work_nextwave/console_phase1_own_write.js` | `<TOKEN_REDACTED>` / 9,209 B | 阶段 1（L2 已授权）：`fhes_fid_registry` 一张表一行 own 写；POST 201/200 → GET 恰好 1 行且 `ownerUid===sub` → `DELETE ?fid=eq.<fid>` → 清理后 0 行 → 前后 count 相等 | **真实写一行**；`RUN_PHASE_B` **默认 `false`**，须主理人显式置 `true`；`finally` 幂等兜底清理 |
| `_work_nextwave/_probe_6qa9x_user_me.js` | `<TOKEN_REDACTED>` / 3,230 B | L3 前置实证闸口（只读、伪造 token、含 lrDReX 对照） | 零副作用 |

**B 方法合规静态扫描（真盘实跑）**：三份脚本 `node --check` 全 OK；全仓 `eyJ…` / 长 Bearer 字面量 **0 命中**（无真实 token 落盘）；`RUN_PHASE_B` 默认 `false`；唯一 `DELETE` 带 `?fid=eq.` 过滤；`jwtMeta` 只输出 `sub`(脱敏)/`aud`/`iss`/`expired`/`hasFamilyClaim`。

**执行前提**：主理人在 lrDReX 顾问端工作台页（`?sharecode=VKBTMFSNEY`）登录**云端账号**（非「用户名/密码」本地账号），DevTools Console 粘贴；token 仅存在于 `fhesAuthCons().getSession()` 的 Promise 闭包内，⛔ 不出浏览器 / 不进对话 / 不落盘。Chrome 若弹防自我 XSS 提示，先输 `allow pasting` 解锁。

> ⛔ 本件落盘 ≠ 已部署；部署以 QA PASS 后 team-lead 的实际发布回执为准。
