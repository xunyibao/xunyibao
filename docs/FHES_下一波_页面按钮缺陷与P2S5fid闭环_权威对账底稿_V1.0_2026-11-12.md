# FHES · 下一波「页面按钮两项缺陷 + P2-S5 fid 闭环」权威对账底稿 V1.0（2026-11-12）

> **文档编号**：XYG-FW-NEXTWAVE-RECON-01　**日期 / 时点**：2026-11-12 23:5x（GMT+8）　**版本**：V1.0（含两线勘误回函合并）
> **性质**：⛔ **纯只读取证 + 立项对账**。零代码 / 零门禁 / 零云写 / 零核销 / 零 OTP / 零邮件 / 零部署 / 零 6 锁 / 零副本重建 / 零 JWT 索取或打印
> **真根（唯一权威）**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> **上位**：`docs/FHES_WaveC_G9_AI链路正式放行归档_V1.0_2026-11-12.md`（G9 正式放行裁定书）、`_work_ai_e2e/AI_E2E_取证报告_V1.0_2026-11-12.md` §8/§9、`docs/FHES_P2_S5_端到端取证_对账与回滚_V1.0_2026-11-12.md`、`docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md` §8、`docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md` §11
> **铁律**：代码为权威源；指纹一律二进制 `md5sum` + `wc -c`，禁文本 `len(s)`；历史行不重写，旧值标 stale 而非删除；所有部署须主理人当轮显式授权
> **取证来源**：两条并行只读取证线（`btn-defect-map` / `fid-s5-map`）+ **两线各一份勘误回函**（三条消费链口径收窄 / A–E 勘误补强 V1.1）+ team-lead 真盘抽样复核。⚠️ 四份 worker 报告**均以消息交付、未落盘**，本件是其唯一综合落盘件
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 结论先行：用 / 不用

| # | 项 | 结论 | 一句话理由 |
|---|---|---|---|
| 1 | **顾问端字段名兼容（D1）** | ✅ **用** | `sess.accessToken||sess.access_token` 一处改动，同时救 **G9-A AI 草稿位 + 申诉裁决** 两个长期 401 的功能；不触客户端四戳/6 副本 |
| 2 | **申诉裁决并入同一工单** | ✅ **用** | 同根因、同 `apiPost()`、同一次 6 锁刷新，边际成本近零 |
| 3 | **P2-S5 阶段 0 零写库取证** | ✅ **用** | 9 条断言可完全不写生产数据，实证 foreign/anon 42501 + 服务端守卫解锁 + JWT claim；零副作用 |
| 4 | **链①②共用一次 Console 会话（两条不同消费路径）** | ✅ **用** | 二者共用同一枚 lrDReX JWT，但链①**直连 REST**、链②**经 relay `/user/me`**，不可写成同一条链路；链③用 6QA9X JWT **完全不共用**（§1.2） |
| 5 | **客户端 G9-B 按钮本波修复** | ❌ **不用** | 字段名只是第一层；跨云 audience 无轻量解，且 CORS preflight 是**又一层独立阻断**（仅链③）；须先重裁决两云信任 |
| 6 | **改 `workbuddy-cloud-sdk.js` / 带 hash 资产** | ⛔ **不用** | SDK 8 槽位 md5 全 `c52b7ce1…`/71,891B，属不可变资产；兼容层只能落在业务 HTML/app.js 读取表达式 |
| 7 | **`_sync_all92.js`** | ⛔ **不用** | 旧 13 副本 PAIRS + `fs.writeFileSync` 会覆盖现有 6/3 副本并破 CRLF 与字节同源 |
| 8 | **fid 主取证经 relay `/api/fid/*`** | ❌ **不用** | `cloudReq` 不带 `Origin`（疑点未实证）＋会连带写 `fhes_fid_audit` 与 relay 本地 SQLite；改走浏览器**同域直连 REST** |
| 9 | **P2-S5 阶段 1 真实写库** | ⏸ **未授权不执行** | own 写 201 必然真实落一行；不授权则明确判 `PARTIAL`，**绝不假绿** |
| 10 | **用「手动注入 JWT 200」冒充按钮验收** | ⛔ **不用** | G9 裁定书 §4 已定性为「绕过页面代码」，只证明 relay 链路，不证明页面功能 |

### 0.1 一句话综合

**这两项既不是两个独立工单、也不是同一个工单**：fid 闭环与顾问端字段名修复共用同一枚 lrDReX 真实会话 JWT，但分属「直连 REST」与「经 relay `/user/me`」**两条不同消费路径**；客户端 G9-B 用 6QA9X JWT **完全不共用**。而 `server.js:829`（申诉裁决）同时受「服务端 `Origin` 守卫」与「顾问端字段名」**两层阻断**，构成因果交汇点（详见 §6）。

---

## 1. 范围、消费链与当前状态

### 1.1 两项定义（已由任务 #216 / #217 标题印证）

| 线 | 定义 | 不是什么 |
|---|---|---|
| 页面按钮两项缺陷 | ① **SDK StoredSession 字段名缺陷**：真实 `accessToken`，项目取 `sess.access_token` ⇒ `x-fhes-user-token` 恒空（**影响顾问端 + 客户端**）；② **G9-B 客户端跨云 audience**：`fhesAuth()` 绑 6QA9X，relay 只校验 lrDReX `/user/me`（**只影响客户端 G9-B**） | 不是「两个按钮实体」；缺陷②**不影响顾问端**（`fhesAuthCons()`/`fhesCloudCons()` 绑 lrDReX，与 relay `server.js:16` 同主机同 key，`app.js:10563-10570`） |
| P2-S5 fid 闭环 | 真实 JWT「own 通 / foreign 42501」的**真云端到端**实证（P2 fid 归户全链路 S1–S5 已闭环，仅此一项列「非阻塞·待联调」） | 不是重新实现 fid 归户 |

### 1.2 ⚠️ 三条消费链（经 `fid-s5-map` 勘误收窄，不得笼统写「两线共用一枚 JWT」）

| 链 | 对象 | JWT 来源 | 消费路径 |
|---|---|---|---|
| **①** | **P2-S5 fid 归户真云闭环** | lrDReX **自身域**真实浏览器会话 JWT | **直连 lrDReX PostgREST REST**，`Authorization: Bearer <JWT>` 写 `fhes_fid_registry`（P2-S5 底稿 `:75`） |
| **②** | **顾问端 G9-A AI / 申诉裁决**（缺陷①字段名修复） | **同一枚** lrDReX 会话 JWT，`fhesAuthCons()` 取 `r.data.accessToken` | **经 relay `/api/ai` 的 `x-fhes-user-token` 头**，relay 拿去 lrDReX `/user/me` 校验（`server.js:302/:304-306`） |
| **③** | **客户端 G9-B 按钮**（缺陷②） | **6QA9X JWT，不共用** | 6QA9X 页面**跨源**打 lrDReX relay `/api/client-ai`；`aud=6QA9X` 过不了 lrDReX `/user/me`（`P2_S5:73`）⇒ **结构性恒 401，手握 lrDReX JWT 也救不了** |

⇒ **链①② 共用同一枚 JWT、同一 Console，但是两条不同消费路径**（一个直连 REST、一个经 relay `/user/me`），二者同受 `P2_S5:75` 不可自动化约束。
⇒ **链③ 完全不共用**，属独立跨云 audience 架构决策，**本波不做**。要真通只能改 relay 增 6QA9X `/user/me` 校验通道（需 6QA9X publishableKey + 网关头 + §2.4 CORS 改动），且须**推翻 `P2_S5:73` 裁决、主理人重新拍板**。

**共用前置（仅链①②）**：

| 项 | 值 |
|---|---|
| 会话 | lrDReX 顾问端工作台真实浏览器登录态（`?sharecode=VKBTMFSNEY`） |
| 取 token | `fhesAuthCons().getSession().then(r=>r.data.accessToken)`（**驼峰**，无 `session` 包装层、无 `access_token`） |
| 网关 | `/api/*` 带 `?sharecode=VKBTMFSNEY`；PostgREST REST **去 sharecode** 且必带 `x-wb-webapp-access-key` |
| 边界 | token 不出浏览器 / 不进对话 / 不落盘 / 不放宽鉴权 / 不部署 |

**并行结论**：本波可与「顾问端字段名修复」并行（共用同一 lrDReX 会话 JWT 前置，须统一调度 Console 避免重复取 token）；客户端 G9-B 不与两者共用，建议 `AI_LLM_ON`（客户端 `:5692`，当前 `true`）评估翻回 `false`。

### 1.3 本波已完成的动作（零动码）

- 落盘本权威对账底稿（唯一综合落盘件）；
- 真盘抽样复核两条线关键断言（§2.4 / §3.1 / §5.5 / §7）；
- **订正 2 处 stale 引用**：G9 裁定书 §4、`MEMORY.md` §6 第 2 条中「可用同一会话跑 `_fhes_n1_probe/p2s5_live_jwt.js`」——真盘复核该目录与脚本**均不在盘**，已改为「Console 自包含 B 方法」；
- **合并两线勘误回函**：三条消费链口径、CORS 作用域收窄、脚本不在盘的措辞区分、零写探针纳入验收手段。

---

## 2. 页面按钮两项缺陷：完整影响面

### 2.1 缺陷机理【代码事实】

`fhes-relay-svc/public/workbuddy-cloud-sdk.js`（`<TOKEN_REDACTED>` / 71,891B，与顶层及 8 个发布槽位**全部一致**）：`parseSession` 返回 `{accessToken, refreshToken, expiresAt, user}`；`getSession()` = `S(await this.sessions.ensure())`，`S` 包装为 `{data, error}`；`access_token` **仅**作为 HTTP 响应体解析字段出现。

项目统一范式 `var d=r.data||{}; var sess=d.session||d; sess.access_token` ⇒ `sess` 落到 StoredSession，只有驼峰 `accessToken` ⇒ **token 恒空**。

### 2.2 ①类：真实受损（token 恒空导致长期 401）

| 坐标 | 函数 | 后果 |
|---|---|---|
| `src/consultant/app.js:11096`（3 副本 `:11685`） | `consAcctBoot()` | `session.access_token=sess.access_token||''` —— **根** |
| `src/consultant/app.js:10724`（3 副本 `:11313`） | `consAfterLogin()` | `if(_s&&_s.access_token)` 条件永不成立 |
| `src/consultant/app.js:6515`（3 副本 `:7104`） | `apiPost()` | 有 token 才设 `x-fhes-user-token` ⇒ 请求头永不携带 |
| `src/consultant/app.js:10536` | G9-A 顾问端 AI 草稿位 | `apiPost('/api/ai')` → relay `:939` 401 |
| `src/consultant/app.js:10686` | 申诉裁决 `consAppealResolve` | `apiPost('/api/code/transfer/appeal/resolve')` → relay `:829` 401 |
| 客户端 6 副本 `:18409`（注入源 `_g9b_apply.js:34-35`） | `fhesAiUserToken()` / `fhesAiRequest()` | `if(!tok)` **不发请求即降级**「会话已失效，请重新登录后再试」，或发空 token → relay `:971` 401 |
| `fhes-relay-svc/server.js:302/314/938/970/1006` | 服务端守门 | 缺 token 硬 401 |

⇒ **同一根因长期打挂 3 个功能**：顾问端 G9-A AI、申诉裁决、客户端 G9-B AI。其中**申诉裁决是非 AI 的管理功能**，为本次新识别。⚠️ 上述 401 为代码推断、未逐一线上实证 ⇒ 验收手段见 §5.2 O5/O6 零写探针。

### 2.3 ②类：不受影响（仅取 `user` 或走其它鉴权）

| 功能 | 判定 | 依据 |
|---|---|---|
| 登录显示 / 绑定态 / `advisor_id` | ❌ 不受影响 | 仅 `sess.user.id`（顾问端 `:5138/:7634/:11095`、客户端 `:16011-16013/:16019`、`:8043`） |
| 巡访 upsert | ❌ 不受影响 | `app.js:7593` 经 SDK 直连顾问云 `fhes_visits`；`advisor_id` 取 `session.user.id` |
| 巡访回写家庭 | ❌ 不受影响 | `visitWriteBackToFamily()` 走 `apiGet('/api/all')` + `apiPost('/api/user/<id>')`，不校验 token |
| 通知 | ❌ 不受影响 | relay `:505/:619/:862/:873/:890` 全走 `checkNotifyAuth`（`:287`，静态共享密钥） |
| 角色码核销 | ❌ 不受影响 | relay `:653` `/api/productcode/redeem` 等均无 `verifyUserSession` |
| P2-S1 `/api/fid/*` | ⚠️ 端点已实现但**页面无活跃调用方** | 顾问端 `app.js`、客户端 6 副本全仓 `/api/fid/` **0 命中**；故当前不产生 401 现象 |

relay 全仓 `verifyUserSession(req)` 调用点**仅 4 处**：`:829`（申诉裁决）、`:939`（`/api/ai`）、`:971`（`/api/client-ai`）、`:1007`（`/api/fid/*`）。`:299` 注释明确「仅用户态管理动作启用；server-to-server 端点沿用 `checkNotifyAuth`」。

### 2.4 第三层疑点：CORS preflight（本波新发现，已真盘复核 · 作用域已收窄）

`fhes-relay-svc/server.js:428-433`：`Access-Control-Allow-Origin: '*'`、`Access-Control-Allow-Headers: **'Content-Type'**`、`Allow-Methods: GET,POST,OPTIONS`；`:480` OPTIONS 预检直接 204 回该 CORS。

⇒ 客户端页面在 **6QA9X** 域、relay 在 **lrDReX** 域（`API_BASE`），**跨源**；带自定义头 `x-fhes-user-token` 会触发 preflight，而预检响应**不含该头**。按 CORS 规范浏览器应拒绝实际请求【推断·高置信；浏览器端真实行为**未实证**】。这是 audience 之外**又一层独立阻断**，进一步强化「客户端 G9-B 本波不做」。

⚠️ **作用域收窄（两线勘误一致）**：同源请求不触发 CORS 预检，平台网关 REST（`/.cloud/database/rest/*`）的 CORS 由网关而非 relay 常量管。⇒ 该风险**仅作用于链③**（6QA9X 页面跨源 → lrDReX relay `/api/*` 且带 `x-fhes-user-token`）；**不影响** lrDReX 同源 Console 打 `/api/*`，也**不影响**直连网关 REST ⇒ **不影响本波 B 方法，不计入本波 PASS 判据**（见 §5.4 G11 留痕）。

⚠️ **对路径①的影响**：即使将来解决跨云 audience，`relay 增 6QA9X 校验通道` 还**必须同时改 `:430` 允许头**，否则浏览器侧先被 preflight 拦掉。即路径①不是「只改 server.js 一处」。

### 2.5 既有版本戳漂移（本波新发现，已真盘复核）

| 对象 | 值 |
|---|---|
| `fhes-relay-svc/package.json` | `version = 1.1.5`，`start = node server.js` |
| `fhes-relay-svc/server.js:13` | `RELAY_VERSION = '1.1.6'`，注释自称「**与 package.json 同步**」 |

⇒ 注释与事实不符。若本波或未来任何改动落在 relay，须一并 housekeeping；本波不改 relay，故仅登记。

---

## 3. 改码联动清单（**若**获授权实施，本波未执行）

### 3.1 精确坐标（全部经真盘抽样复核）

| 类 | 坐标 / 值 |
|---|---|
| **6 锁 ①** | `contract_points.json:54` `"expectMd5": "<TOKEN_REDACTED>"`（`consultant_md5_lock`） |
| **6 锁 ②** | `_preflight_consultant_src.js:23` `ONLINE_MD5 = '<TOKEN_REDACTED>'`（`:62` B3 断言消费；`_preflight_local133.js:205` 间接引用 ⇒ 主门禁也吃此锁） |
| **6 锁 ③–⑥** | `_verify_advisor_slot.js:79-82` ZERO_REG：`['src/consultant/app.js', 899543, 'f5cd89fe…']` / `['publish-consultant/…html', 960447, '24993339…']` / `['fhes-relay-svc/public/index.html', 960447, '24993339…']` / **`['contract_points.json', 9834, '384fe9ed…']`（自指）** |
| **顾问端 3 副本** | `publish-consultant/fhes-consultant-platform.html`、`fhes-relay-svc/public/index.html`、`publish-advisor/index.html` —— 三者 md5 全 `<TOKEN_REDACTED>` / 960,447B / CRLF=12447 bareLF=0；真源 `src/consultant/app.js` = 899,543B / `f5cd89fe…` / CRLF=11855 bareLF=0 |
| **客户端 6 副本** | 真源 `fhes-workspace.html` + `publish-client-v412/`、`publish-client/`、`publish-personal/{family,index}.html`、`web-client/family.html` —— 六者 md5 全 `<TOKEN_REDACTED>` / 1,795,816B / CRLF=23620 bareLF=0 |
| **四戳** | `fhes-workspace.html:292`（页脚）/`:488`（`FHES_ARCH.version`）/`:500`（`FHES_CHANGELOG`）/`:7443`（`REPORT_BASELINE.version`），实测均 **V5.0.29** |
| **资产闸** | 阈值 **1,850,000B**（`contract_points.json:29`、`_verify_advisor_slot.js:59` 等）；当前 `publish-personal/family.html` = **1,795,816B** ⇒ **余量 54,184B（约 2.9%）** |
| **带 hash 不可变资产** | `fhes-data.28a5157fbb2c.js`(353,088B)、`fhes-rs-framework.e997d3503072.js`、`fhes-rx-shelf.7c4e1a9b3f2d.js`、`workbuddy-cloud-sdk.js`(71,891B / 8 槽位全一致) |

### 3.2 刷新顺序（不可颠倒，本稿复述）

因 `_verify_advisor_slot.js:82` 锁的是 `contract_points.json` **自身** md5/字节，形成自指闭环：

1. 先改 `cp.json`（`:54` expectMd5 / 新增契约点）；
2. cp.json 内容一变 ⇒ 重算其新 md5 / 字节；
3. 回写 `_verify_advisor_slot.js:82`（否则 A23 零回归 `:279-289` 转红）；
4. 顾问端 `app.js` + 3 副本重建后 ⇒ 重算各自 md5/字节 ⇒ 依次回写 `:79/:80/:81` + `contract_points.json:54` + `_preflight_consultant_src.js:23`；
5. 若第 4 步又改了 cp.json ⇒ **回头再算一次并再刷 `:82`**。

### 3.3 铁律红线

- ⛔ 禁跑 `_sync_all92.js`（旧 13 副本 PAIRS + `writeFileSync` 覆盖现有 6/3 副本、破 CRLF）；
- ✅ 纯 CRLF（bareLF=0）须保持，否则 `contract_points.json:34/41` crlfPure、`_preflight_consultant_src.js:50/56`、`_verify_advisor_slot.js:259` A20 转红；
- ⛔ **兼容层绝不能落在 SDK 文件**（破 8 槽位对齐 + 全部指纹门禁）；
- ⛔ 带 hash 资产内容不可变；改须换名 / `?v=` + 全套门禁；
- ⛔ 注释旧值一律 stale，只认常量字面量。

### 3.4 关键结论：**完全不动 6 锁 / 四戳 / 副本的方案不存在**

任何业务代码改动都会改变文件字节：改顾问端必触 6 锁（ZERO_REG 锁 app.js + 3 副本 + cp.json），改客户端必触四戳 + 6 副本同步。**唯一「相对轻」的是只改顾问端**（D1），但仍须联动顾问侧 6 锁刷新 + 3 副本重建 + CRLF 归一。

---

## 4. 跨云 audience 三条路径裁决表

| 路径 | 改动面 | 铁律影响 | 触锁/戳 | 必要附加改动 | 判定 |
|---|---|---|---|---|---|
| **① relay 增 6QA9X `/user/me` 校验通道** | `server.js` 新增第二组 endpoint/publishableKey/网关头，`verifyUserSession` 按 token 来源分流；`/api/client-ai` 用新校验 | 需 6QA9X `wbpk_6QA9X…` 作 `x-wb-webapp-access-key`（`:22` 现为 lrDReX key）；**「relay 同时接受两朵云 JWT」属信任边界扩张**，与 `P2_S5:73`「6QA9X 旁路死路」裁决需重新拍板 | **不触** 6 锁/四戳 | ⚠️ **必须同时改 `:430` CORS 允许头**（§2.4）；连带 `:13` 版本戳与 `package.json` | 改动面最小但触既有裁决，**本波不用** |
| **② 顾问端代理出文** | 顾问端 `app.js` + 客户端 6 副本 | 客户端在 6QA9X 域无 lrDReX 会话，两云会话不共享；让顾问端身份代客户端出文破 `server.js:997-998` 的「RLS `auth.uid()`=真实用户」模型 | **触** 6 锁 + 四戳 + 6 副本 | — | **基本不可行（身份冒用）** |
| **③ 客户端改走自身云 LLM** | 客户端 6 副本 + 云侧 LLM 配置 | `relay_llm_key` 文件兜底在服务端（`server.js:260-269`，`:261`「绝不泄露空密钥」）⇒ key 不下发前端；6QA9X 免密钥 LLM 能力真码**未见接入【未实证】** | **触** 四戳 + 6 副本（不触顾问侧 6 锁） | — | **高风险（密钥暴露 / 新能力未验证）** |

⚠️ **补强（`btn-defect-map` 勘误 3）**：`cloudReq`（`:109-139`）不带 `Origin` 的疑点**不直接踩路径①**（AI 出文不写云）；但若未来扩展 relay **代理写**通道（`/api/fid/*` 类），这是**共同前置，须先实证**（见 §5.5）。

**D1 轻量方案（推荐，但只救顾问端）**：`sess.accessToken||sess.access_token||''` —— 顾问端 `fhesAuthCons()`/`fhesCloudCons()` 绑 lrDReX（`app.js:10563-10570`）与 relay `server.js:16` 同主机同 key，**无 audience 问题**；修后 `/api/ai`（`:939`）与申诉裁决（`:829`）**同云可通**【推断，需真实 JWT 线上复验】。客户端 token `aud=6QA9X`，送 lrDReX `/user/me` **仍 401**（`P2_S5:73`）⇒ **救顾问端，救不了客户端按钮**。⇒ 印证「缺陷②只影响客户端 G9-B」。

客户端前端降级提示**已存在**（`_g9b_apply.js:35` / 6 副本 `:18409` `unavailable:'会话已失效，请重新登录后再试'`），仅 UX 缓和；当前 `AI_LLM_ON=true`（`:5692`）却不可用，属**用户可见坏体验**，建议主理人评估翻回 `false`。

---

## 5. P2-S5 fid 闭环

### 5.1 旧「非阻塞·待联调」裁决的两条前提已被 23:16 的 `Origin` 修复推翻

| 旧前提 | 现状 |
|---|---|
| 缺真实 JWT | ✅ 解除：B 方法在 Console 取 `r.data.accessToken`，token 不出浏览器；AI_E2E `:94-101` 实证 JWT 389 字符 / `aud=wbapp_lrDReX…` / `expired=false` |
| 有 JWT 也过不了服务端校验 | ✅ 解除：`server.js:306` 加 `'Origin': CLOUD_ENDPOINT` 后，线上 `/api/ai`、`/api/client-ai` 均 200 真出文（本地 A/B `FIX_PROVED_TRUE_GREEN`） |
| 云库 RLS / GRANT 前置 | ✅ 已就绪：`fhes_fid_*` 六表 + RLS 分层 live（memory `:414-428` 内省实证）；anon → `42501` 已实证（P2-S5 `:23-29`） |

⇒ **真正剩余＝实证缺口 + 写库授权**，不再是技术阻断。注意 `P2_S5:71-85` 属历史结案留痕，按「历史不重写」保留原文，本稿登记其前提已被推翻。⚠️ **文档本体在盘、取证脚本不在盘**，二者须区分（见 §7 / §8.1 第 4 项）。

### 5.2 阶段 0：零写库 / 零核销 / 零落盘（本波可设计、可直接跑）

**前提**：浏览器位于 lrDReX 顾问端页（`?sharecode=VKBTMFSNEY`），对同域 `/.cloud/database/rest/*` 与 `/api/*` 的 fetch **同源、自动带 `Origin`/`Referer`**，天然规避 relay Node fetch 缺陷；且同源不触发 CORS 预检、网关 REST 的 CORS 由平台网关管 ⇒ **对 §2.4 CORS 疑点免疫**。token 只在 Promise 闭包内使用，不赋全局变量、不写 storage、不发第三方域；只输出 `{status, body摘要, jwtMeta}`，`jwtMeta` 仅 `sub/aud/iss/expired/hasFamilyClaim`。

| # | 请求 | 期望 | 零副作用理由 |
|---|---|---|---|
| O0 | `POST /api/client-ai` 无 token / 伪造 token | 401 | 被拒 |
| O1 | anon `POST REST` | 401 `DATABASE_42501` | 被 RLS 拒（已实证） |
| O2 | **foreign**：own 头 + `ownerUid≠sub` | 42501 | `WITH CHECK(auth.uid()="ownerUid")` 恒 false |
| O3 | **空归属**：`ownerUid:''` | 42501 | 同上 |
| O4 | own 只读 `GET REST?select=fid,ownerUid` | 200，仅 own 行 | 纯读；⚠️ 0 行须显式标注「静默空≠假绿」 |
| O5 | 申诉裁决 `POST …/appeal/resolve` 带真 token、`transfer_id:'__NO_SUCH__'` | **404**（而非 401） | `server.js:828-833` 鉴权通过后、任何写之前即返回（**已真盘复核**） |
| O6 | P2-S1 `POST /api/fid/member` 带真 token、`fid:'__NO_SUCH_FID__'` | **400 `unknown fid`**（而非 401） | `server.js:1024-1027` 检查在 `pUpsert`/`fidCloudProxy` 之前（**已真盘复核**） |
| O7 | O5/O6 去掉 token 的负向对照 | 401 | 真红基线 |
| O8 | JWT 元信息 + 前后 `GET count` 对账 | `sub` 非空、`aud` 含 lrDReX、`expired=false`、count 相等 | 纯读 |

⇒ 阶段 0 可在**完全不写任何生产数据**的前提下实证：anon/foreign/空归属 42501、守卫负向、**申诉裁决与 P2-S1 端点鉴权已解锁**、JWT claim 现状（含 `hasFamilyClaim`，补 `family_id` 无注入点的空白）。**O5/O6 同时作为 §2.2「申诉裁决同根因」与 §4 D1 实施轮 L1 的验收手段**（`btn-defect-map` 勘误 4）——零云写证明守卫已放行，与页面功能是否可用分开判定。

### 5.3 阶段 1：own 写（⏸ 须主理人另轮显式授权，默认不执行）

严格证明「own 可写」必然真实落一行。最小范围：仅 `fhes_fid_registry` **一张表一行**，`fid='F_PROBE_S5_'+Date.now()+'_'+rand`、`ownerUid=P.sub`；断言 POST→201、GET→恰好 1 行且 `ownerUid===P.sub`、`DELETE REST?fid=eq.<该fid>`（**必须带过滤**，⛔ 不得用 `s5_jwt_rls_template.cjs:70` 的无过滤 DELETE）、清理后 0 行、前后 count 相等。

⛔ 风险：真实写生产云表；若改走 relay `/api/fid/family` 还会连带 `fidAuditPush`→`fhes_fid_audit` + relay 本地 SQLite `DB.fidFamily`（`:1019-1021`、`:207-213`）。⇒ **阶段 1 一律浏览器直连 REST，不经 relay**。回滚兜底 `docs/FHES_P2-S2_fhes_fid_建表与RLS分层_DDL_V1.0_2026-11-12.sql:261-277`。

### 5.4 闭环判定表 G1–G11

| # | 绿灯项 | 状态 |
|---|---|---|
| G1 | 六表存在 + `pg_class.relrowsecurity=true` + 6 条 `pg_policies` + anon REVOKE + authenticated CRUD GRANT（`db_describe_table.RLSOn` **不可靠**） | 【文档实证】建议另轮只读复核 |
| G2 | 真实 JWT 有效（`aud`/`expired`/`sub`，Console 取 `r.data.accessToken`） | 【实证·已有】 |
| G3 | 网关口径（`/api/*` 带 sharecode；REST 去 sharecode + 网关头；同域自动带 Origin） | 【实证·已有】 |
| G4 | 守卫负向 / anon 42501 | 【实证·已有】 |
| G5 | **foreign / 空归属 → 42501 且零落库** | 【未实证】待 O2/O3 |
| G6 | **own 写 201 / 读回 1 行 / DELETE / 清理后 0 行 / count 相等** | 【未实证】待阶段 1（须授权） |
| G7 | relay 端点解锁：`:829`、`:1007` 带真 JWT 不再 401（零写变体 404/400） | 【未实证】待 O5/O6 |
| G8 | 零副作用（零核销/OTP/邮件/门禁/部署/6 锁/副本/版本戳；前后 count 相等） | 设计保证 |
| G9 | 零假绿（foreign 与 anon 红集合可区分、own 空行显式标注） | 设计保证 |
| G10 | `cloudReq`（`:109`）不带 Origin 的代理写是否被网关接受 | 【未实证】直连 REST 可绕开 |
| **G11（留痕）** | 客户端侧 CORS preflight 风险（§2.4） | 【未实证】**仅作用于链③，不计入本波 B 方法 PASS 判据** |

**PASS 判定**：G1–G5、G7–G9 全绿且 G6 获授权并全绿 ⇒ `PASS`；G6 未授权 ⇒ 明确判 **`PARTIAL`（云 RLS 隔离侧 PASS，own 写侧待授权）**，绝不假绿。G10 仅影响「经 relay 代理写」路径；G11 仅留痕。

### 5.5 `cloudReq` 无 `Origin` 疑点（已真盘复核）

`server.js:109-139` headers 仅 `[CLOUD_HEADER]: CLOUD_KEY` + 条件 `Authorization: Bearer <clientJwt>`（`:111`）+ Content-Type/Prefer；URL = `REST + '/' + p`（`:114`，无 sharecode），**不带 `Origin`**。`Origin` 修复只落在 `verifyUserSession` 的 gotrue `/user/me`（`:306`），**PostgREST REST 端点是否也要求 `Origin` 才把 Bearer JWT 识别为 `authenticated` 未实证**。

⇒ **「鉴权闸口解锁」≠「经 relay 代理写能真落云」**。浏览器同域直连 REST 自动带 Origin，可绕开此疑点 ⇒ 支持 §0 第 8 条「不用 relay 作主取证路径」。

### 5.6 云库前置要点

`fhes_fid_*` 六表（`fhes_fid_registry` / `member` / `acl` / `share` / `visit_link` / `audit`）策略统一用 `auth.uid()`，owner 锚列 `ownerUid`/`uid`/`assignedUid` 均 **TEXT**（勿转 bigint）；DDL `:107-112` ENABLE RLS、`:182-211` REVOKE anon + GRANT authenticated/service_role。六表策略**不依赖 `family_id` claim**；`auth.jwt()->>'family_id'` 在仓库内无注入点（三流底稿 `:31` F2），故 `fhes_visits_family_read` 分支当前恒不命中，不属 fid 六表 PASS 判据。⚠️ DDL 文件 `:2` 仍标 DRAFT、`:8`「须 DDL 授权后方可执行」与 memory `:414-428`「已执行并内省实证」不一致 ⇒ 以真码/内省为准，文档标 stale。

---

## 6. 两线交叉点（本稿综合，最高价值）

| 交叉点 | 按钮线结论 | fid 线结论 | **综合判定** |
|---|---|---|---|
| **申诉裁决 `server.js:829`** | 因 `apiPost()` 字段名缺陷，token 恒空 ⇒ 长期 401 | 因共用 `verifyUserSession`，`Origin` 修复后守卫**应已解锁**；O5 可用 404 零写变体证明 | **两层阻断叠加**：O5 手动注入 token 得 404 只证明「服务端层已通」，**页面可用仍必须等字段名修复 + 6 锁刷新**。⇒ 因果交汇点，**建议并入同一工单**，并把 O5/O6 列为 L1 验收手段 |
| **P2-S1 `/api/fid/*` `:1007`** | 端点已实现，但顾问端 app.js 与客户端 6 副本全仓 `/api/fid/` **0 命中**（无活跃调用方） | 四端点之一，守卫应已解锁；O6 400 零写变体可证 | 当前**不产生页面 401 现象**（无调用方）；fid 闭环应走浏览器直连 REST，不经 relay ⇒ 两线在此**不冲突**，但都提示「端点可用 ≠ 功能接通」 |
| **共用 JWT / Console 调度** | 链②线上正向复验需真实 lrDReX JWT | 链①阶段 0 需同一枚 JWT | **链①② 共用同一枚 JWT、同一 Console，但两条不同消费路径**（直连 REST vs 经 relay `/user/me`）；建议同一 Console 会话**串行**跑两套断言避免重复取 token。**链③ 用 6QA9X JWT 完全不共用**、结构性恒 401。⚠️ 字段名修好前，链②只能做负向/服务端侧取证，正向验收须排在 L1 之后 |
| **两个「上下文头」疑点** | §2.4 CORS：`Allow-Headers` 不含 `x-fhes-user-token`，**仅链③**（6QA9X→lrDReX 跨源）可能被拦，浏览器实际行为【未实证】 | §5.5 `cloudReq` 不带 `Origin`，relay→云网关代理写可能降级 anon | 方向相反、互不替代；**阶段 0 从 lrDReX 页同域发请求，对两者都免疫** ⇒ 阶段 0 设计稳健。路径① 须额外改 CORS；`cloudReq` 疑点不直接踩路径①，但扩展代理写通道前须先证 |
| **轮次编排** | 修码触 6 锁/3 副本/门禁/部署 | 要求「零动码、零 6 锁、零副本」 | **可并行「取证设计与立项」，不宜同轮「执行」**：修码会直接破坏 fid 闭环的零动码边界 ⇒ 建议 **L0 底稿/阶段 0 → L1 顾问端实施（8a）→ L2 写库授权（8b）→ L3 两云信任重裁决** 串行 |

---

## 7. stale 口径逐处对账（逐处核对，非全局替换）

| 坐标 | 旧表述 | 处置 |
|---|---|---|
| `_fhes_n1_probe/` 与 `p2s5_live_jwt.js` | 「就绪脚本保留 / 可用同一会话跑」 | 真盘复核：`find -iname "*p2s5*"` **返回空**，`p2s5_live_jwt.js`/`p2s5_partc.js`/`_fhes_n1_probe/` **均不在盘**。G9 裁定书 §4、`MEMORY.md` §6 第 2 条 **已就地订正**（2 处）；`docs/FHES_P2_S5_…V1.0.md:33/:64/:75/:85` 共 4 处属历史留痕，**只登记不改**；`_work_ai_e2e/AI_E2E_取证报告…:37` 记的就是「0 命中 / 不在盘」，**正确**。⚠️ **文档本体在盘 ≠ 脚本在盘**，后续授权措辞须区分（`btn-defect-map` 勘误 1） |
| `docs/FHES_P2_S5_…:71/:73` | 「缺真实 JWT / 有 JWT 也过不了校验 / 6QA9X 旁路死路」 | 前两条前提已被 23:16 `Origin` 修复推翻；第 3 条仍是**链③**的有效约束（且是路径①须重新拍板的依据）。历史结案留痕保留，本稿 §5.1 登记前提变更 |
| `server.js:13` 注释 | 「与 package.json 同步」 | 实际 `package.json` 1.1.5 ≠ 1.1.6 ⇒ **登记 stale**，本波不改 relay |
| `_preflight_local133.js` / `contract_points.json:96` 文案 | 「≤1,750,000 B」 | 实际比较 `<=1850000`、阈值 1,850,000B ⇒ **文案 stale，值正确**，登记不改 |
| `docs/FHES_P2-S2_fhes_fid_建表与RLS分层_DDL…sql:2/:8` | 「DRAFT / 须 DDL 授权后方可执行」 | 实际已执行并内省实证 ⇒ **登记 stale**，以真码为准 |
| 资产闸 / 6 锁 / 副本指纹 | 历史中间态值 | 一律以当场 `md5sum`+`wc -c` 为准；本稿 §3.1 为 23:5x 真盘抽样复核值 |
| 「两线共用一枚 JWT」 | 本件初稿 §0/§1.2 过宽表述 | **已按两线勘误收窄为三条消费链**（§1.2），链③完全不共用 |
| CORS 风险作用域 | 初稿未限定 | **已收窄为仅链③、不计入本波 PASS 判据**（§2.4 / §5.4 G11） |

**分类统计**：就地订正 **2** 处（当前状态指针）、标 stale 保留历史 **8** 处、口径收窄/补强 **2** 类、新增综合/指针 **3** 类；零全局替换、零历史正文重写。

---

## 8. 决策点清单（须主理人拍板）

### 8.1 L0（本波，零动码）—— 已完成，仅需确认

1. 是否接受本底稿为下一波**权威对账底稿**；
2. 是否确认 **B 方法（token 不出浏览器 / 不进对话 / 不落盘、Console 自包含）为唯一合法取 token 方式**，并据此**否决**旧 `jwt.txt` / `P2S5_JWT` env 注入法；
3. 是否授权把 **P2-S5 阶段 0（O0–O8 零写库）** 作为下一轮可直接执行项；
4. ⚠️ **取证方式选择**（`btn-defect-map` 勘误 1）：`p2s5_live_jwt.js` / `_fhes_n1_probe/` **不在盘** ⇒ 选 **① 浏览器 Console 自包含零写探针（推荐，零落盘）**，还是 **② 先重建取证脚本（须另轮授权、且违反「不落盘」倾向）**。⛔ 勿据「脚本已就绪」授权。

### 8.2 L1（动码，须显式授权）

5. 是否授权 **顾问端 D1 字段名兼容 + 申诉裁决并入**；
6. 是否授权 **6 锁刷新 + 3 副本重建 + 三支门禁 + 部署**（按 §3.2 顺序）；
7. 是否授权用真实 lrDReX 浏览器会话 JWT 做 `/api/ai` 与申诉裁决的**线上正向取证**；**验收手段采纳 §5.2 O5/O6 零写探针**（404/400 证明守卫放行，与页面功能可用分开判定）；
8. 客户端 `AI_LLM_ON`（`:5692`）是否翻回 `false`（或保留并明确降级文案）—— 若翻，须触客户端 6 副本 + 四戳，建议单列小修轮。

### 8.3 L2 / L3（写库 / 重裁决）

9. 是否授权 **阶段 1 真实写库**（own POST 201 + 带 `fid=eq.` 过滤的 DELETE）；不授权即接受 `PARTIAL`；
10. 主取证路径确认：**浏览器直连 REST（推荐）** vs 经 relay `/api/fid/*`；
11. 客户端 G9-B 若未来要做：**是否推翻 `P2_S5:73` 裁决、授权 relay 增 6QA9X `/user/me` 校验通道**（链③真通的唯一路径，需 6QA9X publishableKey + 网关头 + §2.4 CORS 改动），或选 §4 路径②/③；
12. `server.js:13` / `package.json` 版本戳漂移是否顺带 housekeeping（仅当有 relay 改动时）。

---

## 9. 边界、变更记录与指纹台账

### 9.1 稳定物指纹（23:5x 真盘二进制复验，本波未动）

| 对象 | md5 / 字节 |
|---|---|
| `fhes-relay-svc/server.js` | `<TOKEN_REDACTED>` / 76,461 B（v1.1.6 + Origin，线上同值） |
| `workbuddy-cloud-sdk.js`（8 槽位一致） | `<TOKEN_REDACTED>` / 71,891 B |
| `src/consultant/app.js` | `<TOKEN_REDACTED>` / 899,543 B |
| 顾问端 3 副本 | `<TOKEN_REDACTED>` / 960,447 B |
| 客户端 6 副本 | `<TOKEN_REDACTED>` / 1,795,816 B |
| `contract_points.json` | `<TOKEN_REDACTED>` / 9,834 B |
| `_bak_origin_fix_20261112/server.js` | `<TOKEN_REDACTED>` / 76,435 B |

### 9.2 本波文档改动

| 文件 | 动作 |
|---|---|
| `docs/FHES_下一波_页面按钮缺陷与P2S5fid闭环_权威对账底稿_V1.0_2026-11-12.md`（本件） | 新建 + 两线勘误合并；⛔ 不锁定自身 md5（自指循环） |
| `docs/FHES_WaveC_G9_AI链路正式放行归档_V1.0_2026-11-12.md` | §4 探针 stale 引用就地订正 |
| `.workbuddy/memory/MEMORY.md` | §6 第 2 条探针 stale 引用订正 + 第 8 条本底稿索引（含三条消费链） |
| `.workbuddy/memory/2026-11-12.md` | append-only 新增本波小节（含勘误收窄留痕） |

> 四份 worker 报告均以消息交付、未落盘，已综合进本件。改后指纹一律**当场 `md5sum`+`wc -c` 复验**，见最终回报；按架构稿 `C.7.4`，需要指纹时不从文档转抄。

### 9.3 变更记录

| 版本 | 时点 | 变更 | 依据 |
|---|---|---|---|
| **V1.0（本件）** | 2026-11-12 23:5x | ① 综合两条并行只读取证线为一份权威底稿；② §0 给出 10 项「用/不用」结论；③ §2 全仓影响面（3 功能受损 / 6 类不受影响）+ CORS 第三层疑点 + 版本戳漂移；④ §3 6 锁/3 副本/6 副本/四戳/资产闸精确坐标与刷新顺序；⑤ §4 三条跨云路径裁决；⑥ §5 fid 闭环前提重判 + 阶段 0 零写 9 断言 + G1–G11 判定表；⑦ §6 两线交叉因果（申诉裁决双层阻断等 5 项）；⑧ §7 逐处 stale 对账；⑨ 订正 2 处探针 stale 引用；⑩ **合并两线勘误**：三条消费链收窄、CORS 仅链③、脚本不在盘措辞区分、O5/O6 纳入验收、G11 留痕、决策点 8a/8b 拆分 | 主理人本轮点题「页面按钮两项缺陷与 P2-S5 fid 闭环」+ 两条 worker 只读取证报告 + 两份勘误回函 + team-lead 真盘抽样复核 |

### 9.4 边界（再次确认）

本件为**纯只读取证 + 立项对账**：零代码 / 零门禁 / 零云写 / 零核销 / 零 OTP / 零邮件 / 零部署 / 零 6 锁 / 零 3 副本或 6 副本重建 / 零四戳改动 / 零版本戳 bump / 零 JWT 索取或打印。未动 `server.js`、SDK、任何副本、任何带 hash 资产。**本底稿落盘 ≠ 授权实现 / 部署 / 云写**；后续 L1/L2/L3 均须主理人当轮显式授权。

> ⛔ 本底稿落盘 ≠ 授权实现 / 部署。
