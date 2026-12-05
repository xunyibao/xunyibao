# FHES 下一波 · 客户端 G9-B 字段名修复 权威对账底稿 V1.0

> 落盘：2026-11-13（续轮）｜状态：**立项底稿（只读取证）· 主理人已裁决，归档待命（见 §15）**｜口径上位：`docs/FHES_下一波_L0至L3主理人裁决与实施授权_V1.0_2026-11-13.md` V1.1
> 真根唯一：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（下称 `ROOT`，本文路径均相对此）

---

## 0. 本件定位、边界与合规声明

### 0.1 定位

本件是 Task #224「下一波立项：客户端 G9-B 字段名权威对账底稿」的唯一交付物。主理人在上一轮工具选择中拍板「**立项下一波（推荐）**」＝**先只读取证出权威对账底稿，再谈动码**。本件把两条并行只读取证线（`nextwave-client-map` #222 / `nextwave-chain3-map` #223）与两线的校正、勘误合并为**一份自洽规格**，供实现轮派发使用。

### 0.2 本波硬边界（⛔ 全部不得越界）

| 项 | 本波状态 |
|---|---|
| 客户端 6 副本 / 真源 | **零改动** |
| 四戳 / changelog / 资产闸 | **零改动** |
| 顾问端 `src/consultant/app.js` / 3 副本 / 6 锁 | **零改动**（L1 已交付，禁止顺带改） |
| relay `server.js` / `package.json` | **零改动**（L3 1.1.7 已部署，禁止顺带改） |
| 门禁 | **零整跑**；仅允许隔离子集 / 只读复核 |
| 云库 / 核销 / OTP / 邮件 / LLM 计费 | **零真实写、零触发** |
| 部署 | **零部署**；6QA9X 客户端重部署须**另轮主理人显式授权** |
| 真实 JWT | **零索取、零打印、零落盘**（B 方法铁律） |

### 0.3 取证方法与证据等级

- 两条 worker 均为**纯只读**：Read / Grep / Glob / Bash 只读（`md5sum` / `wc -c` / `grep -o` / `sed -n` / node `fs.readFileSync` 统计 CRLF）；零改文件、零写盘脚本、零部署、零云写、零网络请求、零真实 JWT。
- team-lead 于本件落盘前**逐项真盘复核**（§2 全部指纹为 2026-11-13 当场 `md5sum` + `wc -c` 二进制实测，⛔ 一律不用 Python 文本 `len(s)`）。
- 两线曾有一处实质冲突（R11「6 副本 `AI_LLM_ON` 不一致」）与一处坐标错误（SDK 伪行号），均已由双线互校 + team-lead 真盘判定闭环，详见 §5.3。
- 禁跑清单的证据等级见 §9.2（区分「一手逐行只读」与「契约点描述级」）。

### 0.4 上位文档链

| 文档 | 作用 |
|---|---|
| `docs/FHES_下一波_页面按钮缺陷与P2S5fid闭环_权威对账底稿_V1.0_2026-11-12.md` | 上一波权威底稿；§0 #5 / §1.2 / §2.4 / §4 中关于链③ 的口径**已被 L3 收窄**（本件 §5 标 stale） |
| `docs/FHES_下一波_L0至L3主理人裁决与实施授权_V1.0_2026-11-13.md` V1.1 | L0–L3 四项裁决与实施授权；L3「推翻，允许 relay 信任第二朵云 JWT」是本件前提 |
| `docs/FHES_WaveC_G9_AI链路正式放行归档_V1.0_2026-11-12.md` | G9 AI 链路 `RELEASED`；§4 明确「放行的是 relay AI 链路，不是端到端页面功能」 |
| `docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md:40` | **G9-B 客户端翻转未升 V5.0.30 的历史先例**（本件 §6 D1 决定性依据） |
| `_work_ai_e2e/AI_E2E_取证报告_V1.0_2026-11-12.md` §8 | 11-12 线上 PASS（lrDReX JWT / v1.1.6 单通道），**不可外推为链③ PASS** |

---

## 1. 一句话结论

> **L3 1.1.7 上线后，链③（客户端 G9-B AI 按钮）的三层架构阻断（audience / CORS preflight / 第二云校验通道）已全部解除，页面侧只剩 `publish-client-v412/fhes-workspace.html:18409` 一处 SDK 会话字段名缺陷：`sess.access_token`（蛇形）取不到 SDK 实为 `accessToken`（驼峰）的 token，导致 `fhesAiRequest()` 在 `if(!tok)` 处直接降级为「会话已失效，请重新登录后再试」，网络层 0 次 fetch。**
> 修复只需把该表达式改为 `sess.accessToken||sess.access_token`（照抄 L1 顾问端 `app.js:10724/:11096` 写法）并同步 6 副本；但**「是否联动升 V5.0.30」直接决定改动面是 1 处 + 6 副本，还是 6 类文件 + 1 把自指锁，须主理人拍板**（§6 D1）。真实浏览器端到端未实证，不得把本件或 L3 放行外推为「按钮可用」。

### 1.1 三条消费链现状（本件只处理链③）

| 链 | 路径 | 状态 | 本波 |
|---|---|---|---|
| ① P2-S5 fid | 顾问端页面 → lrDReX PostgREST REST（直连） | 阶段 0/1 Console 探针已交付、待主理人执行 | 不动 |
| ② 顾问端 G9-A / 申诉裁决 | 顾问端 → relay `/api/ai` → lrDReX `/user/me` | L1 已修字段名、已部署；线上正向真出文待复验 | 不动 |
| ③ **客户端 G9-B** | 6QA9X 页面 → 跨源 lrDReX relay `/api/client-ai` → 6QA9X JWT | relay 双通道已就位，**页面侧字段名断** | **本件立项** |

---

## 2. 权威基线台账（2026-11-13 当场二进制复验）

### 2.1 客户端 6 副本（全等 / 纯 CRLF）

| 副本 | md5 | 字节 | CRLF / bareLF |
|---|---|---|---|
| `fhes-workspace.html`（包根，preflight 读此份） | `<TOKEN_REDACTED>` | 1,795,816 | 23620 / 0 |
| `publish-client-v412/fhes-workspace.html`（**真源**） | 同上 | 1,795,816 | 23620 / 0 |
| `publish-client/fhes-workspace.html` | 同上 | 1,795,816 | 23620 / 0 |
| `publish-personal/family.html` | 同上 | 1,795,816 | 23620 / 0 |
| `publish-personal/index.html`（**部署件**） | 同上 | 1,795,816 | 23620 / 0 |
| `web-client/family.html` | 同上 | 1,795,816 | 23620 / 0 |

权威口径 = `_g9b_apply.js:5-12` 的 `FILES` 常量（**仅作为清单依据，脚本本身禁跑**）。

### 2.2 真源关键坐标 / 四戳

| 坐标 | 现值 |
|---|---|
| `:5692` | `var AI_LLM_ON=true;`（G9-B 已翻转，6 副本全 true） |
| `:5853` | 首页按钮由 `AI_LLM_ON?('<div …onclick="fhesAiModalOpen()"…>')` 渲染 ⇒ 当前**可见可点** |
| `:18404-18406` | `API_BASE='https://xunyibao-advisor-workbench.app.workbuddy.host'`；`RELAY_SHARECODE='VKBTMFSNEY'`；`_relayUrl(path)` 拼 `?sharecode=` |
| `:18409` | 超长行（3407 字符）：`apiGet` + `fhesAiUserToken()` + `fhesAiRequest()` + `fhesAiModalOpen()` + `fhesAiSubmit()` 全部 G9-B 函数 |
| 四戳 `:292` / `:488` / `:500` / `:7443` | 均 **V5.0.29**（`FHES 客户端 V5.0.29` / `version: 'V5.0.29',` / `FHES_CHANGELOG='V5.0.29 …'` / `version:'V5.0.29',`） |

真源标识符计数：`access_token` **1** 次（就是缺陷行）、`accessToken` **0** 次、`session||d` 2 次、`getSession` 3 次。⇒ 客户端**完全未兼容** SDK 驼峰。

### 2.3 SDK 权威证据（⛔ 禁改；⛔ 禁沿用行号）

`publish-client-v412/workbuddy-cloud-sdk.js` = `<TOKEN_REDACTED>` / **71,891 B** / **物理仅 6 行**（minified 超长行，`grep -n` 只会给 `:1`）。8 槽位 md5 全对齐。以下一律用**标识符 + 上下文片段**取证：

| 标识符 | 原文片段 | 结论 |
|---|---|---|
| `parseSession` | `…return{accessToken:s,refreshToken:n,expiresAt:e+i*1e3,user:Dt(t)}}a(Se,"parseSession");` | 输出**驼峰** `{accessToken,refreshToken,expiresAt,user}`，无 `session` 包装层、会话对象上无 `access_token` |
| `isStoredSession` | `typeof e.accessToken=="string"&&e.accessToken!==""…}a(qt,"isStoredSession")` | 校验 `accessToken` |
| `getSession` | `async getSession(){try{return S(await this.sessions.ensure())}catch(e){return h(...)}}` | 返回 `{data,error}`，`data` 即 StoredSession 本身（无 `data.session` 层） |

计数：`accessToken` 6 / `refreshToken` 7 / `expiresAt` 7 / `getSession` 2 / `access_token` **3** / `expires_at` 0。SDK 内 3 处 `access_token` 属 `parseSession` 对**服务端 OAuth 响应体**的读取（`t.access_token`），是 SDK 自身 REST 交互逻辑，⛔ 禁改。

旁证：真源 `:16011-16012` `qtAcctBoot()` 用 `var d=r.data||{};var sess=d.session||d;var u=sess&&sess.user;` 能取到 `sess.user`，佐证 `d` 即 session；该处只取 user，字段名无关，**不受缺陷影响**。

### 2.4 顾问侧 / relay 侧（L1 + L3 部署后现值，本波不动）

| 文件 | md5 | 字节 |
|---|---|---|
| `src/consultant/app.js` | `<TOKEN_REDACTED>` | 899,595 |
| 顾问端 3 副本（`publish-consultant/fhes-consultant-platform.html` / `publish-advisor/index.html` / `fhes-relay-svc/public/index.html`） | `<TOKEN_REDACTED>` | 960,499 |
| `fhes-relay-svc/server.js` | `<TOKEN_REDACTED>` | 77,517 |
| `fhes-relay-svc/package.json` | `<TOKEN_REDACTED>` | 243 |
| `contract_points.json` | `<TOKEN_REDACTED>` | 9,834 |
| `_preflight_consultant_src.js` | `<TOKEN_REDACTED>` | 4,243 |
| `_verify_advisor_slot.js` | `<TOKEN_REDACTED>` | 15,645 |
| `_work_nextwave/online/index.html`（部署后下载副本） | `<TOKEN_REDACTED>` | 960,499 |

relay **v1.1.7** 关键坐标：`server.js:13` `RELAY_VERSION='1.1.7'`、`:28-29` `CLOUD_ENDPOINT_2`/`CLOUD_KEY_2`（6QA9X）、`:307` `verifyUserSession(req, allowSecondCloud=false)`、`:316` `if(allowSecondCloud!==true)return false;`、`:443` `Access-Control-Allow-Headers:'Content-Type, x-fhes-user-token'`、`:984` **全仓唯一** `verifyUserSession(req,true)`（`/api/client-ai`）；`:842/:952/:1020` 三处仍单通道。

顾问端 L1 兼容写法（照抄模板）：`:10724` `if(_s&&(_s.accessToken||_s.access_token)){session.access_token=_s.accessToken||_s.access_token;}`、`:11096` `session.access_token=sess.accessToken||sess.access_token||'';`、`:6515` `apiPost()` 未改。

顾问侧 `ZERO_REG` 现值（`_verify_advisor_slot.js:78-82`）四项：`f0f0e7f4…`/`a5893806…`/`a5893806…`/`620a2140…`，自指闭环收敛（team-lead 当场复验 cp.json md5 = 锁值）。

### 2.5 本轮已交付的探针脚本（本波不重复造）

| 脚本 | md5 | 字节 | 用途 |
|---|---|---|---|
| `_work_nextwave/_probe_6qa9x_user_me.js` | `<TOKEN_REDACTED>` | 3,230 | L3 前置只读通道实证（已跑，`GATE_PASS_PROCEED_RELAY_IMPL`） |
| `_work_nextwave/console_phase0_zero_write.js` | `<TOKEN_REDACTED>` | 12,087 | L0 阶段 0 O0–O8 零写断言（待主理人 Console 执行） |
| `_work_nextwave/console_phase1_own_write.js` | `<TOKEN_REDACTED>` | 9,209 | L2 阶段 1 own 写，`RUN_PHASE_B=false` 默认 DRY-RUN |

---

## 3. 缺陷精确定位与验真

### 3.1 主缺陷（唯一阻断）

`ROOT/publish-client-v412/fhes-workspace.html:18409`：

```js
function fhesAiUserToken(){try{var a=(typeof fhesAuth==='function')?fhesAuth():null;
  if(!a||!a.getSession)return Promise.resolve('');
  return a.getSession().then(function(r){var d=(r&&r.data)||{};var sess=d.session||d;
    var tok=(sess&&sess.access_token)||'';return tok||'';});}catch(e){...}}
```

- SDK 实为 `d.accessToken`（§2.3），`sess.access_token` ⇒ **恒 `''`**。
- `fhesAiRequest(context)` 紧接着 `if(!tok){resolve({unavailable:true,text:'会话已失效，请重新登录后再试'});return;}` ⇒ **0 次 fetch、直接降级**。
- 目标请求本应是 `fetch(_relayUrl('/api/client-ai'),{method:'POST',headers:{'Content-Type':'application/json','x-fhes-user-token':tok},…})`。
- **修复表达式**：`var tok=(sess&&(sess.accessToken||sess.access_token))||'';`（照抄 L1 双字段兼容口径）。
- 独立 QA（#221）vm 沙箱实证：仅把 `sess.access_token` 改成 `sess.accessToken||sess.access_token`，链③ fetch 次数 **0 → 1**；退化回旧表达式立刻转红（真红 / 零假绿）。

### 3.2 次要缺陷（非阻断，D3 决策点）

同 `:18409` 的 `fhesAiRequest()` 用 `res?res.json():null` 且 **不检查 `res.status`**（真源 `:18409` 内 `res.status` 出现 **0** 次）：

```js
fetch(url,{...}).then(function(res){return res?res.json():null;})
  .then(function(d){resolve(d||{unavailable:true,text:'服务暂时无响应，请稍后重试'});})
```

若真发请求且收到 401 JSON `{ok:0,err:'…'}`，`fhesAiSubmit` 会走 else 分支显示「参考解读（暂无内容）」而非报错 ⇒ 误导但不阻断。建议随 R1 一并评估（须纳入 6 副本同步）。

### 3.3 链③ 与云库 / RLS 零依赖

`server.js:980-1008` `/api/client-ai` handler 与 `/api/ai:948-976` 同构，**不调用 `decodeJwtSub`、不写 DB / REST、不触 `fhes_fid_*`**（唯一 `decodeJwtSub` 调用点在 `:1022` `/api/fid/*`）。⇒ 链③ 只出文不写云库；`verifyUserSession` 仅两次只读 `GET /user/me`。

---

## 4. 链③ 逐跳通断表（14 跳，代码级取证）

| 跳 | 状态 | 证据 | 剩余条件 |
|---|---|---|---|
| 1 页面按钮渲染（`:5692 true` / `:5853` / `fhesAiModalOpen`） | 通 | 代码 | — |
| 2 `fhesAiSubmit`→`fhesAiRequest`→`fhesAiUserToken` | 通（调用链完整） | 代码 | — |
| 3 取 `sess.access_token` | **断：恒空** | 代码 + SDK 标识符取证 | **须改 1 处表达式（R1）** |
| 4 `if(!tok)` 直接降级、0 次 fetch | **断：结构性** | 代码 + QA vm | 依赖 #3 |
| 5 `_relayUrl('/api/client-ai')` 拼 lrDReX + 硬编码 sharecode | 通 | `:18404-18406` | 6QA9X 页面须可达（403 前提） |
| 6 跨源 POST + `x-fhes-user-token` | 未实证（因 #4 从不执行） | 代码推断 | 依赖 #3/#4 修复 + 页面可达 |
| 7 网关 `?sharecode=VKBTMFSNEY` | 通 | 线上 401 可回已实证 | — |
| 8 CORS preflight（`:441-446/:493`，允许头 `:443`） | 通 | 线上 preflight 已实证 | 浏览器侧实际 POST(200) 响应头未实证（R6） |
| 9 relay 守卫 `clientJwtFromReq`（`:982-983`） | 通 | 线上 401 missing 已实证 | — |
| 10 第一通道 lrDReX `/user/me`（`:311-315`） | 通道通、6QA9X JWT 预期 401 | 伪造 token 实证 + audience 推断 | 真 JWT 实际响应码未实证 |
| 11 第二通道 6QA9X `/user/me`（`:316-321`） | **未实证（核心缺口 R7）** | 代码 + 伪造 token 实证 | 须 6QA9X 真实会话 JWT；`Origin`/key 语义未实证 |
| 12 LLM 调用（`:986-1004`） | 通（11-12 lrDReX JWT 真出文实证） | 历史 | 11-13 当前余额未重新实证（R9） |
| 13 响应 `{text}` 回传（`:1002`） | 通 | 代码 | — |
| 14 `fhesAiSubmit` 渲染 | 有缺陷（不检查 status） | 代码 | 非阻断，随 R1 评估 |

> ⚠️ #12 的 200 是 **lrDReX JWT 打 v1.1.6 单通道**的历史实证，**不能算链③ PASS**；#10/#11 的 audience 语义不可用 N1 令牌交换端点结论外推（N1 结论针对 `token?grant_type=password` / OTP 末步，不是 `/user/me` 校验端点）。

---

## 5. 旧口径 stale 清单与两线冲突闭环

### 5.1 须标 stale 的旧表述（L3 1.1.7 生效后）

| 出处 | 旧表述 | 现状 |
|---|---|---|
| 上一波底稿 `:21` §0 #5 | 「客户端 G9-B 按钮本波修复＝❌ 不用；字段名只是第一层；须先重裁决两云」 | L3 已裁决推翻，收窄为**仅剩页面侧字段名** |
| 上一波底稿 `:49-52` §1.2 | 「`aud=6QA9X` 过不了 lrDReX `/user/me`（`P2_S5:73`）⇒ 结构性恒 401」「链③ 本波不做」「须推翻并重新拍板」 | 裁决 `:13` 推翻、`:60-62` 判 `P2_S5:73` 作废；relay 已增第二云通道 |
| 上一波底稿 `:109` §2.4 | CORS preflight 是「又一层独立阻断」 | `:443` 已放行 `x-fhes-user-token`，线上 preflight 实证 |
| 上一波底稿 `:173/:179/:300` | 「须另轮重新拍板」「链③ 真通的唯一路径待裁决」 | 已裁决并实施；仅页面侧 R1 待改 |
| 上一波底稿 `:268` | 「`P2_S5:73` 第 3 条仍是链③ 的有效约束」 | 作废（历史留痕保留原文不重写） |
| 上一波底稿 §9.1 `:311-316` 指纹台账 | relay `ef45726a…`/76,461B、`app.js f5cd89fe…`/899,543B、3 副本 `24993339…`/960,447B、cp.json `384fe9ed…` | **全 stale**；现值见本件 §2.4。该底稿 `:328` 自身要求「指纹一律当场 md5sum 复验、不从文档转抄」，本件已遵守 |
| WaveC PRD `:208` / 架构稿 `:275/:314/:433/:855` | 「资产闸余量 58,182B」（＝1,850,000−1,791,818 老基线） | **stale**；实算 **54,184B**（1,850,000−1,795,816） |

处置：**不重写历史文档**，只在本件登记 stale，后续引用以本件 §2 为准。

### 5.2 口径一致性（两线 A–D 结论已收敛）

三层架构阻断被 L3 1.1.7 收窄 → 字段名是页面侧唯一剩余阻断 → `AI_LLM_ON` 不动 → 顾问端 L1 兼容写法别顺带改 → 真实浏览器端到端未实证 → 本波只立项零动码。

### 5.3 两处冲突 / 勘误闭环（team-lead 真盘判定）

| # | 问题 | 判定 |
|---|---|---|
| C1 | chain3-map 初版 R11「6 副本 `AI_LLM_ON` 不一致（`publish-client/index.html` 仍 false）」 | **不成立**。取样口径错误（把目录内所有 `.html` 混入统计）。真盘：权威 6 副本全 `63cee143…`/1,795,816B/`true` 逐字节全等。另有 **5 个非 6 副本**须排除（§5.4）。chain3-map 已发勘误，client-map 已确认双线校准闭环 |
| C2 | chain3-map 初版 SDK「`:5421 parseSession` / `:9662 isStoredSession` / `:22397 getSession`」 | 是 Python `re.finditer().start()` 的**字符偏移**，误作行号。SDK 物理仅 6 行。已全部撤回，改用**标识符 + 上下文片段**（本件 §2.3）。**结论正确且保留** |

### 5.4 非 6 副本的 5 个文件（⛔ 禁误同步 / 禁误部署）

| 文件 | md5 | 字节 | `AI_LLM_ON` |
|---|---|---|---|
| `publish-client-v412/fhes-workspace.min.html` | `<TOKEN_REDACTED>` | 1,463,542 | `false` |
| `publish-client/index.html` | `<TOKEN_REDACTED>` | 1,474,869 | `false` |
| `publish-client-v412/index.html` | `<TOKEN_REDACTED>` | 1,944 | 无变量（壳） |
| `web-client/index.html` | `<TOKEN_REDACTED>` | 487 | 无变量（壳） |
| `src/client/index.html` | `<TOKEN_REDACTED>` | 26,981 | 无变量（源码壳） |

`web-client/index.html` 487B 无该变量是 `_verify_webclient_slot.js:87-93` **明确预期**（须为 `./family.html` 同源跳转壳、无顾问域残留），**不得「修正」**。⛔ 误跑 `_sync_all92.js:24-28` 会用 1,795,816B 全量 app 覆盖 487B 跳转壳，直接破坏该门禁。

---

## 6. ★ 决策点（须主理人拍板；本件不擅自定）

### D1（核心）本波实现轮是否联动升 `V5.0.29 → V5.0.30`

| 口径 | 依据 | 改动面 | 风险 |
|---|---|---|---|
| **A. 不升版**（沿用 G9-B 特例） | `docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md:40` 原文「⚠️ G9-B 客户端翻转**未升 V5.0.30**（四戳仍 V5.0.29 同号，属已授权部署轮的特例）」；PRD `:255/:562` 同样记录「四戳 V5.0.29 未动号（客户端 +3,998B → 1,795,816B）」。即**同一类「客户端 6 副本改码」已有未升版且已部署的既成事实**；`_preflight_local133.js:60-70` 的 `cmpVer(CLI_VER,ver)<=0` 设计允许「客户端合法停留自身版本」 | **仅 `:18409` 一处表达式 + 6 副本同步**；不触任何锁、不改 SKU 指纹 / cp.json / `_verify_cloud_sep.js`；`:108` 的 V5.0.29 断言仍满足 | 属「把原本为顾问端轮设计的跳过路径用于客户端改码轮」的**口径扩张**；工作记忆 §1 铁律记「客户端 V5.0.(y+1) 四戳互锁」⇒ **须显式拍板** |
| **B. 升版** | 历史铁律：每次客户端改码发布按 `V5.0.(y+1)` 四戳互锁（B6/B7/L4 底稿惯例） | **6 类文件 + 1 把自指锁**（§7）：真源四戳 + changelog、6 副本、`fhes_sku_fingerprint.json:2`、`contract_points.json:62`、`_verify_cloud_sep.js:108`，且改 cp.json 必刷 `_verify_advisor_slot.js:82` ZERO_REG | 联动面大、任一漏改即红；改 cp.json 触顾问侧自指锁；且 **6QA9X 403 未恢复 / 客户端部署未授权 ⇒ 升版当前无验收出口，纯成本** |

**team-lead 建议：取 A（不升版）** —— 有同类既成先例、改动面最小、零锁刷新、契合 Wave B「零改动收口 / 重复动码必回归」原则；但**不擅自定，列为主理人拍板第一项**。⛔ 无论取哪条，四戳必须写**纯版本串**，禁 `-refactor` 后缀。

### D2 `_g9b_apply.js:34` 是否同步改

`ROOT/_g9b_apply.js` 是历史注入源：`:5-12` `FILES` 正好 6 副本、`:34` 含**同一缺陷串** `var tok=(sess&&sess.access_token)||'';`、`:51` `fs.writeFileSync(p,buf)` 是**写盘脚本**、`:26` `FLIP_OLD='var AI_LLM_ON=false;'` 锚点在当前已 true 的文件上必 `ANCHOR NOT FOUND`。不被任何门禁 / 锁引用。
- **建议：不改（推荐）** —— 保留历史注入源原貌，本件登记为「禁跑 + 已知残留」；改它属源码级洁癖，无运行时收益。
- 备选：同步改 `:34` 保持源码级一致（不影响门禁）。

### D3 `fhesAiRequest()` 不检查 `res.status` 是否随 R1 一并修

- **建议：不改（推荐）** —— 非阻断、不误判为鉴权成功（零假绿判据在探针侧独立成立），且改它须纳入 6 副本同步、扩大改动面。
- 备选：随 R1 加一处 `if(!res.ok) throw…` 提升可诊断性（列为可选技术债）。

### D4 门禁 stale 文案「≤1,750,000 B」是否顺带修

5 处：`_preflight_local133.js:72`、`_verify_cloud_sep.js:175`、`_verify_advisor_slot.js:276`、`_verify_webclient_slot.js:26`（注释）、`contract_points.json:96`（note）。实判断一律 `<=1850000`（`:72` 已复核）。
- **建议：不改（推荐）** —— 值正确、上一波底稿 `:270` 已裁决「登记不改」；改 `contract_points.json` 会动其 md5 ⇒ 触 ZERO_REG 自指锁，为纯文案付一次锁刷新不划算。

### D5 真实 6QA9X JWT 端到端取证时机

- **建议：本波不做，排实现轮部署后另轮显式授权**（§11 探针为设计稿，不落盘、不执行）。正向会触发**一次 DeepSeek LLM 计费**，须主理人当场知悉同意；且须 6QA9X 页面可达。

### D6 6QA9X 403 / sharecode 口径不一致

- 文档层两值并存：PRD `:257` 客户端部署 shareLink `?sharecode=KZGFZR2XWI`（实测 200）；架构稿 `:458/:474` 客户端取证 URL 用 `?sharecode=VKBTMFSNEY`；真源 `:18405` relay API 硬编码 `VKBTMFSNEY`。工作记忆 §3 记「新 sharecode `KZGFZR2XWI`，主理人裁定接受 sharecode 为客户端正式入口」。
- **本件不擅自调和**：探针按「6QA9X 页面入口用 `KZGFZR2XWI` / relay `/api/client-ai` 带 `VKBTMFSNEY`」分用；403 网关成因定位与分享链接恢复列**另轮显式授权**。

### D7 客户端 6QA9X 重部署授权

- **本波不授权、不部署**。按铁律所有部署须主理人当轮显式授权；且 403 未恢复前重部署无意义。

---

## 7. 升版 / 不升版 实施规格对照（供实现轮派发）

| 文件（相对 ROOT） | A. 不升版 | B. 升版 | 说明 |
|---|---|---|---|
| `publish-client-v412/fhes-workspace.html:18409` | ✅ 改 1 处表达式 | ✅ 同左 | 二进制 Buffer 改、保纯 CRLF |
| 真源四戳 `:292/:488/:500/:7443` | ❌ 保持 V5.0.29 | ✅ 全部升 V5.0.30 + `:500` 追加 changelog 条目 | 版本串 `V5.0.29→V5.0.30` **7→7 字符等长＝0B**（非各 +1B）；真实增量在 changelog 约 +60~250B |
| 5 副本（包根 / publish-client / publish-personal×2 / web-client） | ✅ `cp -p` 逐字节等价 | ✅ 同左 | 漏一份即对应门禁红 |
| `fhes_sku_fingerprint.json:2` | ❌ 不动 | ✅ `version→V5.0.30` | `:3` 的 md5 `bf561b9e…` **两条口径都不改**（`fhes_sku_export.js:104-105` md5 基于 FHES_SKU 规范化对象，不含版本戳） |
| `contract_points.json:62`（+`:64` note） | ❌ 不动 | ✅ `cmd→V5.0.30` | 否则 `_preflight_local133.js:67` `cmpVer(V5.0.30,V5.0.29)=1` ⇒ FAIL |
| `_verify_cloud_sep.js:108` | ❌ 不动（V5.0.29 断言仍满足） | ✅ 断言串→`version:'V5.0.30'` | **全根 `*.js` 唯一硬编码 V5.0.29 断言**（匹配 `:7443` 无空格版） |
| `_verify_advisor_slot.js:82` | ❌ 不动 | ✅ 刷新 cp.json 的 ZERO_REG md5 | **自指闭环**：改 cp.json 必刷；其余 3 项 ZERO_REG 保持 `f0f0e7f4…`/`a5893806…`/`a5893806…` 不变（实施时当场复核，禁从文档转抄） |
| `_preflight_local133.js` | 不改脚本，参数 `V5.0.29` | 不改脚本，参数 `V5.0.30` | `:60-71` 版本断言 / `:72` 资产闸 / `:225` 读包根 |
| 带 hash 4 资产 + `workbuddy-cloud-sdk.js` | **零改动** | **零改动** | §10 |
| `_g9b_apply.js` | 禁跑（D2） | 禁跑（D2） | — |

**联动依赖链（B 口径）**：真源 version ↔ `fhes_sku_fingerprint.json.version` ↔ `fhes_release_gate.js:28-34` versionMatch ↔ `contract_points.json:62` cmd ↔ `_preflight_local133.js:67` cmpVer ↔ `_verify_cloud_sep.js:108` **五处同号，任一漏改即红**；`contract_points.json` 被 `:82` 锁 md5（自指，该锁脚本自身不在 ZERO_REG，闭环终止）。

**资产闸**：`ASSET_CAP=1,850,000B`，当前 1,795,816B，**余量 54,184B**。A 口径字段名 +18~22B/份（×6 副本）；B 口径再加 changelog +60~250B/份，合计单文件 <300B ⇒ <0.6% 余量，**充足**。

**6 副本等价门禁缺口**：`_verify_cloud_sep.js:169/:188` 只锁 3 副本 + 部署入口 `index.html`≡真源；`_verify_webclient_slot.js:76` 锁 `family≡publish-personal/family`；**无单一门禁兜全 6 份** ⇒ 实施轮必须当场 `md5sum` + `wc -c` 人工复验 6 份全等 + 纯 CRLF（bareLF=0）。

---

## 8. 用 / 不用 判定表（两线合并，实现轮遵循）

| # | 项 | 结论 | 理由 / 坐标 |
|---|---|---|---|
| 1 | `:18409` `sess.access_token` → `sess.accessToken||sess.access_token` | ✅ **用** | QA vm 实证链③唯一阻断点；照抄 L1 `app.js:10724/:11096` |
| 2 | 6 副本同步（纯 CRLF、md5 全等） | ✅ **用** | preflight 读包根、cloud_sep 读真源+3 副本、webclient_slot 读 family，漏一处即红 |
| 3 | 升四戳 V5.0.30 | ⏸ **取决于 D1** | 取 B 则必做（6 类联动）；取 A 则不做 |
| 4 | 改 `workbuddy-cloud-sdk.js` / 任何带 hash 资产 | ⛔ **不用** | 破 8 槽位对齐 + 全套指纹门禁；兼容层只落业务 HTML |
| 5 | 顺带修全仓其它 `sess.access_token` | ⛔ **不用** | 顾问端 `:10724/:11096` 是 L1 已交付双字段兼容写法，改则触 6 锁/3 副本；SDK 内 3 处属自身 REST 逻辑 |
| 6 | 动 `AI_LLM_ON`（当前 true） | ⛔ **不用** | 6 副本全 true；裁决 L1「无需翻回 false」；翻回会隐藏按钮、与验收相悖 |
| 7 | 顺带改顾问端 / relay | ⛔ **不用** | L1/L3 已交付并部署；重复动码必回归 |
| 8 | 刷 SKU 指纹 md5 / 跑 `fhes_sku_export.js` 非 `--check` | ⛔ **不用** | md5 不含版本戳；非 `--check` 会写盘；只允许 `--check` |
| 9 | 跑 `_sync_all92.js` / `fhes_release_gate.js` / `_verify_relay_cloud.js` / `_verify_online_sep01.js` / `_g9b_apply.js` | ⛔ **不用** | §9 禁跑清单 |
| 10 | 顺带修「≤1,750,000B」stale 文案（5 处） | ⛔ **不用（D4）** | 值正确、已裁决登记不改、改 cp.json 触锁 |
| 11 | 修 `fhesAiRequest` 不检查 `res.status` | ⏸ **可选（D3，建议不用）** | 非阻断；改则须纳入 6 副本同步 |
| 12 | 同步改 `_g9b_apply.js:34` | ⏸ **待裁决（D2，建议不用）** | 一次性历史脚本、禁跑、不被任何锁 |
| 13 | 本波做真实 JWT 端到端取证 | ⛔ **不用（D5）** | 须真实 6QA9X 会话 + 一次 LLM 计费；排实现轮部署后另轮授权 |
| 14 | 6QA9X 403 并入本波 / 重部署客户端 | ⛔ **不用（D6/D7）** | 网关成因未查、部署须另轮显式授权 |
| 15 | 复用旧 `ai_e2e_smoke.js` | ⛔ **不用** | token 来自 env/`jwt.txt`（出浏览器、可落盘，违反 B 方法）；针对 v1.1.6 单通道 lrDReX JWT |
| 16 | 三组负向对照（无 token / 缺头 / 伪造） | ✅ **用** | 零副作用；线上已实证红集合；作为 Console 探针内自证，确保零假绿 |
| 17 | 门禁复跑限「只读 / 隔离子集」 | ✅ **用** | `_preflight_local133.js` / `_verify_cloud_sep.js` / `_verify_webclient_slot.js` / `_verify_wypool_equiv.js` / `fhes_sku_export.js --check`；gate 内置断言手工逐项复核 |
| 18 | 指纹一律当场 `md5sum` + `wc -c` 二进制 | ✅ **用** | ⛔ 禁 Python 文本 `len(s)`；禁从文档转抄 |

---

## 9. 禁跑清单与证据等级

### 9.1 实现轮禁跑（⛔ 硬约束）

| 脚本 | 禁跑原因（精确坐标） | 证据等级 |
|---|---|---|
| `_verify_relay_cloud.js` | `:102` `await cloudReq('fhes_relay_events','DELETE')` **整表删**；`:50-59` 真实 upsert/append POST；`:96-101` 各集合 DELETE | 一手（完整 Read） |
| `fhes_release_gate.js` | `:56-63` `scriptPass(p){execSync(p.cmd,…)}` 连带执行**所有** scriptPass 契约点（含上述整表删、`_verify_online_sep01.js` 真实线上写、`_verify_p1_03_events_probe.js` 云写） | 一手（完整 Read） |
| `_verify_online_sep01.js` | `:189` 真实线上 INSERT→SELECT→DELETE 清理；部署前跑必红 | 一手（Grep 命中） |
| `_sync_all92.js` | `:51` `fs.writeFileSync(d,fs.readFileSync(s))`；`:21-37` 旧 13 副本 PAIRS，`:26-27` 把 `publish-client/index.html`、`web-client/index.html` 列为写入目标 ⇒ 会用 1,795,816B 全量 app 覆盖 487B 跳转壳 | 一手（完整 Read） |
| `_g9b_apply.js` | `:51` `fs.writeFileSync(p,buf)` 覆盖 6 副本；`:26` FLIP 锚点 `var AI_LLM_ON=false;` 已失效 | 一手（完整 Read） |
| `fhes_sku_export.js`（非 `--check`） | `:111-115` `--check` 仅 stdout 无副作用；`:117-130` 非 `--check` 会 `mkdirSync`+`writeFileSync` 写快照/指纹 | 一手（完整 Read） |
| `_verify_p1_03_events_probe.js` | 「真实云写 / warn-only 不拦截」 | ⚠️ **契约点描述级**（来源 `contract_points.json:115-120` note，`:118` cmd、`:119` `required:false`；**未逐行读脚本本身**，若需硬行号须另轮补读） |

### 9.2 实现轮必跑（隔离子集，零云写 / 零写盘）

| 门禁 | 校验 | 备注 |
|---|---|---|
| `_preflight_local133.js <VER>`（cp:62） | 页脚版本自洽 / 不新于目标 / 旧戳 / 资产闸 / redeem / WY_POOL / 顾问端源漂移 | ⚠️ `:225` 读**包根**副本，非真源 |
| `_verify_cloud_sep.js` | 6QA9X 绑定、3 副本+部署入口≡真源、CRLF、资产闸、`:108` 版本戳 | B 口径须**先改 `:108`** |
| `_verify_webclient_slot.js` | web-client 槽位、`family≡publish-personal`、index 同源跳转、5 资产 md5、fhes-data 禁改指纹 | — |
| `_verify_wypool_equiv.js` | WY_POOL 字典化等价 | 逻辑不受 `:18409` 影响 |
| `fhes_sku_export.js --check` | SKU md5 == 指纹登记值 | **仅 `--check`** |
| `_verify_advisor_slot.js` | 顾问侧 4 文件 md5 未漂移（A23 零回归） | **条件必跑**：仅当改了 cp.json（B 口径）才需先刷 `:82` 再跑 |
| gate 内置 `versionMatch / fileSizeLE / crlfPure` | 版本==指纹、资产闸、CRLF | 因整跑会连带禁跑项 ⇒ **手工逐项复核** |

---

## 10. 硬约束边界（带 hash 资产 / 6 锁 / 副本口径）

### 10.1 带 hash 不可变资产（本波零波及）

实测 8 槽位 md5 全对齐：`fhes-data.28a5157fbb2c.js` 353,088B/`bd0d5f9e…`；`workbuddy-cloud-sdk.js` 71,891B/`c52b7ce1…`；`fhes-rs-framework.e997d3503072.js` 24,644B/`055ca7cc…`；`fhes-rx-shelf.7c4e1a9b3f2d.js` 85,188B/`36d86c1f…`（带 `?v=36d86c1f`）。8 槽位＝包根 / `publish-client-v412` / `publish-client` / `publish-personal` / `web-client` / `publish-consultant` / `publish-advisor` / `fhes-relay-svc/public`。

改动只落在业务 HTML `:18409` 读取表达式（+ 可能的四戳），⛔ 不触碰任何 `.js` 外部资产。「兼容层只能落业务 HTML」五条理由：① 8 槽位 md5 硬约束（`_verify_webclient_slot.js:43/:125-127` FROZEN、`:46-52` 5 资产、`_verify_advisor_slot.js:56-58/:250-255` FORBIDDEN_ASSET）；② 带 hash 文件名＝缓存契约，改内容须换名 / 改 `?v=` + 全套门禁；③ 4 个外部 script 顺序固定（真源 `:475-478`）；④ SDK `getSession()` 返回结构是平台既定契约；⑤ 上一波底稿 `:22/:159/:312` 已裁决「⛔ 不用」。

### 10.2 顾问侧 6 锁边界

`_verify_advisor_slot.js:73-74` 明确「纯客户端文件（`publish-personal/*`、`web-client/*`、`publish-client-v412/*`）**已移出本门禁**，纳入会随客户端升版连带误判（#49 根因）」；当前 `ZERO_REG:78-82` 仅 4 项、**无任何客户端副本**；`contract_points.json:54` 与 `_preflight_consultant_src.js:23` 的 `ONLINE_MD5='a5893806…'` 均指向顾问端真品。

⇒ **A 口径（不升版）完全不触顾问侧 6 锁**；**B 口径（升版）因改 `contract_points.json:62` 会触其中 1 把锁（ZERO_REG 第 4 项），须按自指闭环刷新 `:82`**。

---

## 11. 链③ Console B 方法端到端探针（设计稿；⛔ 本波不落盘、不执行、不代跑）

### 11.1 执行前提与 B 方法铁律

主理人在 6QA9X 页面 `https://xunyibao-family-health.app.workbuddy.host/?sharecode=KZGFZR2XWI` 打开（403 前提下须该入口 200），登录**云端账号**，DevTools Console 粘贴（Chrome 自我 XSS 提示先输 `allow pasting`）。**token 只在 Promise 闭包内，绝不出浏览器 / 不进对话 / 不落盘**；console 只输出脱敏 `jwtMeta`，绝不打印 token 本体。

### 11.2 探针代码（仅设计稿文本）

```js
(async function(){
  var RELAY='https://xunyibao-advisor-workbench.app.workbuddy.host/api/client-ai?sharecode=VKBTMFSNEY';
  var FAKE='<EXAMPLE_JWT>';
  var PROMPT='用一句话说明什么是健康评估，不超过30字。';
  function meta(tok){try{
    var p=JSON.parse(atob(String(tok).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
    return {sub:p.sub?String(p.sub).slice(0,8)+'…':null, aud:p.aud||null, iss:p.iss||null,
            expired:p.exp?(p.exp*1000<Date.now()):null};
  }catch(e){return {sub:null,aud:null,iss:null,expired:null,parse:'not-a-jwt'};}}
  function post(tok,withHeader){
    var h={'Content-Type':'application/json'}; if(withHeader) h['x-fhes-user-token']=tok;
    return fetch(RELAY,{method:'POST',headers:h,body:JSON.stringify({text:PROMPT,history:[]})})
      .then(function(r){return r.text().then(function(t){var j=null;try{j=JSON.parse(t);}catch(e){}
        return {status:r.status,json:j,acao:r.headers.get('access-control-allow-origin')};});})
      .catch(function(e){return {status:0,json:null,net:String(e)};});
  }
  function realText(x){return x.status===200&&x.json&&!x.json.unavailable&&
    typeof x.json.text==='string'&&x.json.text.trim().length>0;}
  // 负向对照：守卫处 401 return，不进 LLM 分支，零计费
  var emptyTok=await post('',true);      // 无 token（空头）
  var noHeader=await post('',false);     // 缺 x-fhes-user-token 头
  var fakeTok =await post(FAKE,true);    // 伪造 token
  // 正向：真实 6QA9X 会话 JWT 仅在闭包内
  var a=(typeof fhesAuth==='function')?fhesAuth():null;
  if(!a||!a.getSession){console.log(JSON.stringify({error:'no fhesAuth().getSession()'}));return;}
  var r=await a.getSession(); var d=(r&&r.data)||{};
  var tok=(d.accessToken||(d.session&&d.session.accessToken)||'');
  if(!tok){console.log(JSON.stringify({error:'no accessToken in session'}));return;}
  var live=await post(tok,true);
  console.log(JSON.stringify({
    status:live.status, 是否真出文:realText(live), jwtMeta:meta(tok),
    负向对照:{无token:emptyTok.status,缺头:noHeader.status,伪造token:fakeTok.status},
    红集合可区分:(emptyTok.status===401&&noHeader.status===401&&fakeTok.status===401&&live.status===200),
    实际响应ACAO:live.acao
  },null,2));
})();
```

### 11.3 零假绿判据

- 真出文必须 `status===200 && !json.unavailable && typeof json.text==='string' && json.text.trim().length>0`（与 `_work_ai_e2e/ai_e2e_smoke.js:110-113` 同口径）。
- **三组负向全 401 + 正向 200 才判 PASS**；任一负向转 200、或正向 `!unavailable` 不成立 ⇒ FAIL / UNPROVEN，禁止假绿。
- 须核对 `jwtMeta.aud` 含 6QA9X、`expired===false`，**防止误用 lrDReX token 造成「假绿」**（11-12 L4 的 200 是 lrDReX JWT，不能算链③ PASS）。
- 若 DeepSeek 402 复发，正向会得到 `200 {unavailable:true,text:'AI 返回为空'}` ⇒ 按判据**不假绿**，但须与 401 红集合区分。

### 11.4 副作用清单

| 项 | 是否触发 | 判定 |
|---|---|---|
| LLM 计费 | 正向 **1 次**（单条 user message，max_tokens 600） | **唯一真实副作用**，须主理人当场知悉；三负向在守卫处 401 return、不进 LLM 分支 ⇒ 零计费 |
| 写云库 / 核销 / OTP / 邮件 / Agent Mail 自动化 | 否 | handler `:980-1008` 无 DB/REST 写；不触 redeem / OTP / email_queue |
| 门禁 / 部署 / 6 锁 / 副本 / 版本戳 | 否 | 纯 Console 脚本，零动码、零落盘 |
| token 出浏览器 / 落盘 / 进对话 | 否 | 闭包内 + 仅脱敏输出；裁决 `:27` 否决 `jwt.txt` / env 注入法 |
| `/user/me` 是否刷新会话 | 未实证 | 纯读 GET；SDK `sessions.ensure()` 前端可能刷新，属页面自身行为 |

⇒ **可做**：三组负向（零副作用）、带真实 token 的正向 1 次（一次 LLM 计费）、脱敏 `jwtMeta`、实际响应 ACAO 观察。
⇒ **须另轮显式授权**：客户端 6 副本改码 + 四戳 + 资产闸 + 6QA9X 重部署；真实 JWT 取证执行；任何写云库 / 核销 / OTP / 邮件；6QA9X 403 网关定位；把 token 带出浏览器或落盘（**永不授权**）。

---

## 12. 残余风险表（R1–R13）

| 风险 | 阻断 | 处置 | 另轮授权 |
|---|---|---|---|
| R1 字段名 `sess.access_token` 恒空 | **是（首要）** | 改 1 处为 `sess.accessToken||sess.access_token`（§8 #1） | 是（触 6 副本 + 部署） |
| R2 无 6QA9X 真实 JWT 端到端实证（裁决 `:95` §4.3 #2） | **是（验收）** | Console B 方法探针，须主理人执行（§11） | 是（含一次 LLM 计费） |
| R3 6QA9X 当前 403 | **是（前提）** | 按主理人裁定用 `?sharecode=KZGFZR2XWI` 正式入口；网关成因另轮定位（D6） | 是 |
| R4 `Allow-Origin:*` 与凭据冲突 | 否 | fetch 无 `credentials:'include'`，JWT 走自定义头，`*` 合法 | 否 |
| R5 无 `Access-Control-Expose-Headers` | 否 | 客户端只读 `res.json()` body | 否 |
| R6 网关覆盖 / 浏览器侧实际 POST 响应 CORS | 未知（低） | preflight 已实证；探针内观察实际 ACAO | 否（探针内观察） |
| R7 第二通道 `Origin` 是否足以被 6QA9X gotrue 接受 | **未知（核心未实证）** | 仅真实 JWT 探针可证；N1 令牌交换端点结论不可外推 | 是（并入 R2） |
| R8 `decodeJwtSub` / RLS / `fhes_fid_*` | 否 | `/api/client-ai` 不调用、不写云库 | 否 |
| R9 LLM 凭证 / DeepSeek 余额 | 否（影响「真出文」达成） | 402→`200 unavailable` 不假绿，须与 401 区分 | 否（计费另轮） |
| R10 `fhesAiRequest` 不检查 `res.status` | 否（次要 UI 缺陷） | 401 时误显「参考解读（暂无内容）」（D3） | 同 R1（可选） |
| R11 **（已修正）** 6 副本 `AI_LLM_ON` 全 true 且逐字节全等；另有 5 个**非 6 副本**历史/壳件须排除 | 否（联动面） | 按 `_g9b_apply.js:5-12` FILES 口径同步；⛔ 禁误跑 `_sync_all92.js`；`web-client/index.html` 无变量是门禁预期，不得「修正」 | 同 R1 |
| R12 门禁 stale 文案「≤1,750,000B」 | 否（纯文案） | 判据常量实为 1,850,000 全对；改文案触契约锁（D4） | 独立低风险项，另轮 |
| R13 第一通道每次链③ 多一次 lrDReX `/user/me` 出网 | 否 | 只读 GET、无副作用 | 否 |

---

## 13. 本波在零副作用前提下**无法证明**的事项（9 项，绝不外推）

1. 6QA9X 真实浏览器会话 JWT 能否被 relay 第二通道接受（裁决 `:88/:95` 未实证）——必须真实 JWT + 主理人 Console 执行；代码取证 / N1 / 伪造 token 实证均不能替代。
2. 6QA9X 页面当前 403 是否已解除、`?sharecode=KZGFZR2XWI` 是否仍 200——本波禁发请求，仅文档取证。
3. 页面内置 AI 按钮「端到端可用」——**即使 Console 探针 200，也只是绕过页面代码（R1 未修）**，按 G9 归档 `:80` / E2E 报告 `:22` 不得外推为按钮可用。
4. DeepSeek 11-13 当前余额 / 凭证有效性——11-12 充值后 200 已实证（历史），当前未重新实证。
5. 第一通道收到 6QA9X 真 JWT 的实际响应码、第二通道 `Origin`+6QA9X key 是否「足以」让 gotrue 接受。
6. 浏览器侧带自定义头的实际 POST（200）响应 CORS 头是否被网关剥离 / 覆盖（仅 preflight 已实证）。
7. 其它浏览器策略（CSP `connect-src` / Private Network Access 等）是否拦截该跨源 POST。
8. 6 副本 / 四戳 / 门禁改动后的回归结果——本波零动码、未跑门禁；实现轮须另跑且限只读 / 隔离子集。
9. `getSession().data` 是否真为 `{accessToken,…}` **未线上直取实证**——SDK 字段名是代码取证 + 真源 `:16011-16012` 旁证（结论正确性高但不等于线上直取）；这也是 §11 探针 `d.accessToken` 写法的唯一未实证前提，探针本身可顺带证伪（取不到会输出 `error:'no accessToken in session'`，不会假绿）。

---

## 14. 交付物台账、变更记录与下一步

### 14.1 本波交付物

| 类别 | 内容 | 指纹 / 字节 |
|---|---|---|
| 权威对账底稿 | 本件 `docs/FHES_下一波_客户端G9B字段名修复_权威对账底稿_V1.0_2026-11-13.md` | 落盘后当场 `md5sum` + `wc -c`，回写工作记忆 |
| 只读取证线 #222 | `nextwave-client-map`：客户端联动面 A–E、四戳互锁、资产闸、门禁、带 hash 资产、6 锁边界、12 项用/不用表 | 消息回报（未落盘） |
| 只读取证线 #223 | `nextwave-chain3-map`：链③ 14 跳通断表、CORS / Origin 语义、Console B 方法探针、R1–R13、12 项用/不用表、9 项无法证明 | 消息回报（最终版全文重发，勘误已融入） |
| 校正 / 勘误 | client-map 2 条 + chain3-map 2 条，双线校准闭环 | 消息回报 |
| team-lead 真盘复核 | §2 全部指纹与坐标，2026-11-13 当场复验 | 本件 §2 |

**本波零新增代码文件、零改动任何产品文件、零门禁整跑、零云写、零部署。**

### 14.2 待主理人拍板（D1–D7，见 §6）

其中 **D1「是否升 V5.0.30」是唯一决定实现轮改动面规模的硬决策**；D2/D3/D4 为可选技术债；D5/D6/D7 为另轮授权事项。

### 14.3 下一步（须另轮显式授权，本波不启动）

1. 实现轮：按 D1 选定口径改 `:18409`（+ 可选 D2/D3）、6 副本同步、隔离子集门禁、当场 6 份 `md5sum` + `wc -c` 复验。
2. 部署轮：6QA9X 客户端重部署（**另轮授权**），先决条件是 R3 403 前提解除 / 正式 sharecode 入口可达。
3. 取证轮：主理人 Console 执行 §11 探针（一次 LLM 计费），三组负向 + 正向真出文 + 脱敏 jwtMeta，零假绿判据。
4. 独立 QA 放行：链③ 端到端 PASS 后，方可把「客户端 AI 按钮可用」写入归档；此前一律维持「L3 已打通 relay 通道、页面侧待修、端到端未实证」口径。

### 14.4 变更记录

| 版本 | 时间 | 内容 |
|---|---|---|
| **V1.0（本件）** | 2026-11-13 续轮 | 综合 #222 / #223 两线只读取证 + 2 份校正 + 2 份勘误，落一份权威对账底稿；§2 全部指纹由 team-lead 当场二进制复验；§5 登记旧口径 stale；§6 列 D1–D7 决策点（含 G9-B「未升 V5.0.30」历史先例）；§7 给升版/不升版两条实施规格；§11 给 Console B 方法探针设计与零假绿判据。零动码、零部署 |
| **V1.1** | 2026-11-13 续轮 | 追加 §15 主理人裁决回执（D1 不升版 / D2–D4 全部不改 / 仅归档待命，三项全取推荐），文首状态转「归档待命」。**零产品文件改动、零门禁整跑、零云写、零部署** |

---

## 15. 主理人裁决回执（2026-11-13 续轮 · V1.1）

主理人于 V1.0 落盘后对 §6 决策点一次性拍板，**三项全取推荐口径**：

| 决策 | 裁决 | 生效范围 |
|---|---|---|
| **D1 是否升 V5.0.30** | **不升 V5.0.30** | 实现轮仅改 `:18409` 一处表达式为 `sess.accessToken||sess.access_token` 并同步 6 副本；四戳保持 **V5.0.29 同号**；⛔ 不动 `fhes_sku_fingerprint.json:2` / `contract_points.json:62` / `_verify_cloud_sep.js:108` / `_verify_advisor_slot.js:82`。依据 §6 D1 口径 A + `docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md:40` 的 G9-B 未升版先例。属**主理人已明确批准**的口径扩张，不再列为待决项 |
| **D2 / D3 / D4** | **全部不改** | `_g9b_apply.js:34` 保留历史注入源原貌（继续禁跑）；`fhesAiRequest()` 不检查 `res.status` 留作技术债；门禁「≤1,750,000B」stale 文案按上一波底稿 `:270` 裁决登记不改。零锁刷新、零额外改动面 |
| **下一步** | **仅归档待命** | 本波到此收口。实现轮 / 部署轮 / 真实 JWT 取证轮 **均待另轮主理人显式授权**；本波零动码 / 零门禁整跑 / 零云写 / 零部署 |

**未裁决但保留登记**：D5（真实 6QA9X JWT 端到端取证，含一次 LLM 计费）、D6（6QA9X 403 网关成因 + sharecode `KZGFZR2XWI` vs `VKBTMFSNEY` 口径不一致）、D7（客户端 6QA9X 重部署授权）仍为**另轮事项**，本件不擅自处置。

**口径不变项**：§0.2 本波硬边界、§8 用/不用表、§9 禁跑清单、§10 硬约束、§11 探针「仅设计稿 / 零落盘」、§13 九项无法证明清单一律继续有效。⛔ 不得把本裁决外推为「客户端 AI 按钮可用」——链③ 页面侧字段名缺陷仍在盘、真实浏览器端到端仍未实证。

---

> **结语口径**：链③ 当前是「**页面侧 R1 字段名结构性断（0 次 fetch）+ relay 1.1.7 双通道已就位但 R2/R7 未实证 + 6QA9X 403 前提未除**」。本件只立项、零动码；不得把 L3 上线或 11-12 的 AI 链路放行，外推为链③ 端到端验收通过。
