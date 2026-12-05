# FHES · 阶段 B · Wave C 增量架构设计 V1.0（2026-11-12）

> **上位**：`docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md` §5 组 3（G9/G10）、§7 阶段 D；`docs/FHES_WaveB_现状对账与范围裁决_V1.0_2026-11-12.md` §6 裁决 #3「先补 QA 底稿，再启 Wave C 设计」；`docs/FHES_WaveA_设计底稿_V1.0_2026-11-12.md` §0 波次命名；`docs/FHES_P2-01_拆分包重构规划_V1.0_2026-11-10.md`；`docs/FHES_P0-02_配置中心与规则热更新设计方案_V1.0.md`；`docs/FHES_P0-02_配置中心方案裁决与规则_V20261103.md`；team-lead 本轮任务书。
> **本轮性质**：**只读取证 + 增量架构设计**。⛔ 零代码改动、零门禁改动、零云库写、零部署、零 DDL、零真源/副本字节改写。
> **交付声明（三重隔离）**：**设计落盘 ≠ 实现授权 ≠ 部署授权**。本文档只产出「现状测绘 + 方案 + 用/不用建议 + 阶段与授权点 + 影响面矩阵 + 风险回滚」；任何动码、刷锁、重建副本、部署均须主理人**另轮独立显式授权**。
> **铁律**：**代码为权威源**；一切以当前磁盘真值（`md5sum` + `wc -c` 二进制 Buffer）为准，worker 自报与历史文档均须复核；⛔ 禁用 Python 文本模式 `len(s)` 取指纹。
> **真根**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（下文相对路径均以此为根）。
> **本轮范围**：G4（运营级配置中心）、G9（AI `genCandidateExplanation` 业务接入）、G10（P2-01 拆分包 阶段 0/1）。
> **上位引用约定（⛔ 活文档不互锁指纹 · 见 C.7）**：PRD 与本设计稿均为**仍在演进的活文档**，互相锁定 md5/字节/行数会制造循环 stale。故本稿**只引「路径 + 版本 + 结论摘要 + 章节名」，不锁死对方指纹**；指纹仅作为「本轮取证时点快照」留在附录 A，不构成引用契约，若后续订正一律以真盘 `md5sum` + `wc -c` 为准。
> **Wave C PRD**：`docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md`（**V1.0**，含订正与证据补强；`wavec-pm` 已交付）。**本稿已与之完成口径对账**：三项「用/不用」结论完全一致（G4 不用 / G9 用·顾问端草稿位 / G10 用 0·1 不用 2·3）；PRD 另提出两项本稿初版未覆盖的硬事实，经本轮**独立复现坐实**后已补订为 **附录 C**（G10 构建输入漂移 328,096B（V1.0 实测 324,098B）、G9 两个 P0 硬前置）。PRD 历次订正仅动「冲突 3 QA 前置已闭环」与证据补强，三项结论与其余口径不变；其变更记录以 PRD 文末表为准。
> **阶段 C 相位 3 独立 QA 报告**：`docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`（V1.0，结论 **PASS**）⇒ V2.0 §7 裁决 #3「先补 QA 底稿再启 Wave C 设计」的前置**已满足**，无需豁免。⚠️ 但该 PASS 仅为**只读取证 + 本地隔离（vm 沙箱）级**，报告 §5 自列残留（未做真实线上/浏览器 E2E、真实云写类门禁按禁令未跑、③-P2-3 relay 端点服务端行为未实跑）⇒ **不等于线上放行 / 部署授权**。报告 §3.4.2 的门禁排除项与「以部署真源为逐字节基准」另为附录 C.2 提供第二份独立背书（见 C.6.3）。本设计不代 PRD 立口径；冲突见 §0.3 与附录 C。

---

## 0. 结论先行

### 0.1 三项设计结论速览

| 项 | 真码现状（一句话） | **「用 / 不用」建议** | 核心理由 | 本轮动作 |
|---|---|---|---|---|
| **G4** 运营级配置中心 | `/api/config` 三端 **0 命中**、`CFG` 硬编码，但**算法参数热更链路（含全局/分群/个体三级覆盖、版本回滚、RULE_LOG 留痕）已完整闭环** | **不用（不重新立项）** —— 仅出「现状对账 + 缺口边界 + 裁决冲突」 | ① D-3（2026-11-11）已裁决「视为闭环 → G4 销项、不再排期」，N7 一并销项；② 真实缺口只剩「运营级统一 schema + 单一控制台」，而 C1 独立运营后台已被裁决「不做（无数据面必成空壳）」；③ 按「避免重复立项」任务要求，重立项须先**显式撤销 D-3** | 零改动；把「是否撤销 D-3」作为**另轮单独决策项**呈主理人 |
| **G9** AI `genCandidateExplanation` | relay `server.js:908-929` `/api/ai` 通用 chat 端点**已具备**；`genCandidateExplanation`（顾问端）与 `fhesAiRequest`（客户端）**已实现并上线（relay v1.1.6）**；`advisor_note` 已有 AI 草稿位写入路径 | **用（已双端落地并部署）** —— 采用「**顾问端草稿位 + 客户端跨云代理**」双端改动面（V1.1 订正） | 通用端点已具备，业务接入是真空白；但接入端存在口径差，且**双云隔离构成结构性障碍**（§2.2.2），成本**非轻量**（如实标注） | 出设计 + 备选对比 + 成本清单；**已授权部署轮完成双端落地（见 §5.5 V1.1 订正）** |
| **G10** P2-01 拆分包 阶段 0/1 | Q-03（架构走向）已拍板「拆分包」+ §5.3 三项全采纳；P2-01 §4 定义阶段 0 基线固化 / 阶段 1 构建链+影子对照；V2.0 §5 G10 建议「采用阶段 0/1，阶段 2/3 暂不启动」 | **用（阶段 0/1）** —— 严格限定「零线上改动」；⚠️ **附前提**：阶段 1「逐字节等价」目标当前**前提不成立**（构建输入已漂移，见附录 C） | 阶段 0/1 产物只落 `docs/` 与**隔离工作目录**，可完全不触碰真源/6 副本/3 副本/6 锁/四戳/云库；影子对照全绿才具备「将来」放行资格 | 设计「影子对照 6 维断言 + 隔离目录 + 只读门禁子集」；**先刷新 stale 基线快照**（§2.3.4）＋**先裁决漂移处置**（附录 C / 决策项 D-I） |

> **串行建议**：G10（零改动、零部署）→ G4（裁决请求，零改动）→ G9（唯一可能触码项，须三段独立授权）。三者**不并行实现**；本轮一律不实现。

### 0.2 本轮实测基线（权威指纹，2026-11-12，`md5sum` + `wc -c` 二进制 Buffer）

| 对象 | md5 | 字节 | 换行 / 备注 |
|---|---|---|---|
| 客户端 6 副本（**全等**） | `<TOKEN_REDACTED>` | **1,795,816** | 纯 CRLF：CR/LF 对齐全 / **bareLF=0**；`cmp` 五对逐字节全等；G9-B 客户端翻转（四戳仍 V5.0.29） |
| 顾问端 `src/consultant/app.js` | `<TOKEN_REDACTED>` | 899,543 | 纯 CRLF；G9-A 新增 `genCandidateExplanation()` + 草稿渲染 |
| 顾问端 3 副本（**全等**） | `<TOKEN_REDACTED>` | 960,447 | `publish-consultant/` + `fhes-relay-svc/public/` + `publish-advisor/` |
| `contract_points.json` | `<TOKEN_REDACTED>` | 9,834 | ZERO_REG 自指闭环闭合（G9-A 刷新） |
| relay `fhes-relay-svc/server.js` | `<TOKEN_REDACTED>` | 76,435 | `RELAY_VERSION='1.1.6'`（:13，G9-B 新增 `/api/client-ai`）；纯 CRLF |
| `fhes-data.28a5157fbb2c.js` | `bd0d5f9e…` | 353,088 | ⛔ 冻结，禁改 |
| `fhes-rx-shelf.7c4e1a9b3f2d.js` | `36d86c1f…` | 85,188 | 带 hash + `?v=36d86c1f`；N9「折扣」文案在 :346-347 |

**四戳（V5.0.29，全部同号）**：`publish-client-v412/fhes-workspace.html` `:292`（页脚 `FHES 客户端 V5.0.29`）/ `:488`（`version:'V5.0.29'`）/ `:500`（`FHES_CHANGELOG='V5.0.29 …'`）/ `:7443`（`REPORT_BASELINE.version:'V5.0.29'`）。
**资产闸**：`ASSET_CAP=1,850,000B`，当前 1,795,816B ⇒ **余量 54,184B**（V1.1 G9-B 后实测）。⚠️ G9-B 客户端翻转**未升 V5.0.30**（四戳仍 V5.0.29 同号，属已授权部署轮的特例），任何后续客户端改动仍须在此余量内。
**6 锁（绿灯态，实测与 WaveB 底稿 §2.1 完全一致）**：

| # | 位置 | 当前值 |
|---|---|---|
| 1 | `contract_points.json:54` `expectMd5` | `<TOKEN_REDACTED>` |
| 2 | `_preflight_consultant_src.js:23` `ONLINE_MD5` | `<TOKEN_REDACTED>` |
| 3 | `_verify_advisor_slot.js:79` ZERO_REG ① | `src/consultant/app.js 899543 f5cd89fe…` |
| 4 | `_verify_advisor_slot.js:80` ZERO_REG ② | `publish-consultant/… 960447 24993339…` |
| 5 | `_verify_advisor_slot.js:81` ZERO_REG ③ | `fhes-relay-svc/public/index.html 960447 24993339…` |
| 6 | `_verify_advisor_slot.js:82` ZERO_REG ④ | `contract_points.json 9834 384fe9ed…`（**自指闭环**） |

⛔ 注释 stale 不可采信：`_preflight:7`「md5 39c084c8」、`:22`「2026-11-08 刷新」、`_verify:77`「app.js 878539B」、`cp.json:56`「2026-11-08 重建」。

### 0.3 三处必须先呈主理人 / PM 对齐的口径冲突（本设计**不自选口径**）

| # | 冲突 | A 口径 | B 口径 | 本稿处置 |
|---|---|---|---|---|
| **C-1** | **G4 是否已销项** | V2.0 §5:148 / §6:182 D-3 / §6.1:187 / §7:225：**「视为闭环 → G4 销项、不再排期」**，N7 一并销项；WaveB §6 裁决 #3 亦以「先补 QA 底稿，再启 Wave C 设计（G4/G9/G10）」表述 | team-lead 本轮任务书把「**G4 运营级配置中心**」列为 Wave C 三项之一，要求「查清现状数据流与真实缺口边界，**避免重复立项**」 | 按 WaveB:110 铁律「所有冲突先呈主理人、不自选口径」：本稿**不判定 G4 该不该重立项**，只给「已闭环 / 未闭环」事实边界 + 撤销 D-3 后的最小实现面；**裁决权交主理人**（§5.3 决策项 D-A）。已同步 `wavec-pm` |
| **C-2** | **G9 接入端 / 派单措辞差**（补订后精确化） | 权威文档（V2.0:159、就绪度评估 §4.4.2/4.4.3、V1.1:74）+ **Wave C PRD V1.0**（§2.2 尾注、R-G9-3/4）：「**只写 `advisor_note` 草稿位**」＝**顾问端**（`src/consultant/app.js:10401/10511-10524`），「G9 若落地只改顾问端，不碰客户端 6 副本」 | **两版派单措辞不同**：本稿收到的 team-lead 任务书写「**会触客户端 6 副本 + 四戳 + 资产闸**」；`wavec-pm` 收到的派单原文为「影响面与红线：客户端 6 副本 + 四戳 + 资产闸 ≤1,850,000B + 纯 CRLF；**若改顾问端须刷 6 锁 + 重建 3 副本**」＝**全波通用红线清单**，下一句即顾问端分支，**并非断言 G9 会触客户端** | 两者触动的铁律完全不同（顾问端→6 锁+3 副本；客户端→6 副本+四戳+资产闸）。⚠️ **按「不自选口径」纪律，本稿如实并陈两版措辞、不代为消解**：主方案取**顾问端**（权威文档与 PRD 一致，且双云隔离下唯一不新增跨云通道），客户端报告层列为**备选 B**并坐实结构性障碍（§2.2.2）；**接入端仍须主理人明示**（D-B）。若 team-lead 明示原意确为客户端接入，`wavec-pm` 将出 PRD V1.1（成本与授权链随之改变） |
| **C-3** | **Q-03 编号复用** | `V1.1 §5` / `V2.0:94`：**Q-03 =「P2-01 架构走向？①维持单文件 ②拆分包」→ 已拍板走拆分包**（team-lead 所指） | `P0-03 PRD/设计`：**Q-03 =「已购收费服务是否改读核销记录」→ 裁决不改代码**（PRD:241/324、设计:52/267） | 二者**编号相同、语义无关**。本稿 G10 仅指前者；⚠️ 后续文档引用 Q-03 必须带出处前缀，避免误引「不改代码」结论 |
| **C-4**（补订） | **G10 阶段 1「逐字节等价」前提是否成立** | P2-01 §4:210 / §5.3 假定「`src/client` 是构建输入 → 保形拼接可还原真源」 | 本轮独立复现：`assemble('src/client',household)` 与部署真源**差 328,096B（V1.0 实测 324,098B）**，`src/client` 是 11-03 陈旧分叉 ⇒ **前提不成立** | 不判「构建链不达标」，改判「**基线漂移已登记**」；影子门禁以**部署真源**为唯一基准；新增 S0′/S11/S12 + 决策项 **D-I**。详见附录 C |

---

## 1. 现状测绘（真码坐标 / 行号 / 数据流，以真实代码为准）

### 1.1 取证方法与证据强度

- **只读取证命令**：`md5sum` + `wc -c`（二进制 Buffer）取指纹；`tr -cd '\r'`/`tr -cd '\n'` 统计 CRLF（CR=LF ⇒ bareLF=0）；`grep -En` 定位真码行号；`sed -n` 读锁常量；`Read` 读上游文档。
- **排除项**：所有 `.bak*`、`_bak_*`、`_TRASH*`、`_work_assetsplit/_mut/*` 命中均**不计入真码**。例：`FHES_ALGO_CFG` 在 `publish-client-v412/fhes-workspace.html.bak_phase2*` 的命中（:1698/:14958 等）是历史快照，**真源行号为 :718/:18540**。
- **三端 0 命中复核**（分目录 grep，避开真根下 Windows 保留名 `nul` 设备）：

| 检索 | publish-client-v412 | src/consultant | fhes-relay-svc | publish-consultant | publish-personal | fhes-relay-svc/public |
|---|---|---|---|---|---|---|
| `/api/config` | 0 | 0 | 0 | 0 | 0 | — |
| 前端调用 `/api/ai`（`apiPost`/`apiGet`/`fetch`） | 0 | 0 | — | — | — | 0 |
| `genCandidateExplanation` | 0 | 0 | 0 | 0 | — | — |

> ⇒ 任务书「`/api/config` 0 命中」「前端 0 调用」「`genCandidateExplanation` 0 命中」三项**实证成立**；`CFG` 硬编码亦命中（`:21970`），但性质是**兜底默认**而非「通道缺失」（§1.3）。

### 1.2 全局基线：双云、部署源、隔离边界

| 维度 | 真值（实测） |
|---|---|
| 客户端云 | `fhesCloud()` 在真源 `:15785-15791`，按 hostname 自适应：`if(_h.indexOf('xunyibao-family-health')<0)return null;` ⇒ 仅绑 **6QA9X**（`endpoint:'https://xunyibao-family-health.app.workbuddy.host'`，`publishableKey:'wbpk_6QA9X2U5Kqo9y3DJ62Ehxf_…'`）；`family-health` 域 → 6QA9X，其余域不回落（VAhX 已离线） |
| 顾问端云 | `fhesCloudCons()` 在 `src/consultant/app.js:10532-10539`，**固定绑 lrDReX**（`endpoint:'https://xunyibao-advisor-workbench.app.workbuddy.host'`，`publishableKey:'wbpk_lrDReXkYidh0zgWetbmYVG_…'` = anon publishableKey）；`API_BASE` :6493 同域 |
| relay | `server.js:16` `CLOUD_ENDPOINT` 默认 lrDReX；`:19-24` `loadCloudKey()` 缺省硬编码 anon publishableKey；`:31` `CLOUD_HEADER='x-wb-webapp-access-key'`；`:33` `CLOUD_ENABLED=(RELAY_CLOUD_ENABLED!=='false') && …`；`:3` / `:43-45` **本地 SQLite 为主源**（`relay-data.db`），腾讯云仅「可选、可禁用备份镜像」 |
| 部署源 | 客户端 `publish-personal/` → **6QA9X**；relay/顾问 `fhes-relay-svc/` → **lrDReX**（http-service，`server.js:144 PUBLIC_DIR=public`，`/ → /index.html`），访问须 `?sharecode=VKBTMFSNEY` |
| ⛔ 绝不可作部署源 | `web-client/`（stub）、`publish-advisor/`（纯静态） |
| 两云隔离 | **不可直读**；relay 是**唯一写通道**（经 `x-wb-webapp-access-key` 网关识别，anon 直写 `fhes_relay_store`） |
| relay CORS | `server.js:401-402` `'Access-Control-Allow-Origin':'*'`；`:453` OPTIONS 204 |
| relay 鉴权面 | `checkNotifyAuth`（:260，用于 `:478/:525/:592/:835` 的 email_queue 等 server-to-server 端点）、`verifyUserSession`（:273，用于 `:802-803` 的 `/appeal/resolve` 与 `:933+` `/api/fid/*`）；**`/api/ai`（:908）不在任何鉴权分支内**（§2.2.2 风险 R-AI-3） |

### 1.3 G4 现状数据流：**算法参数热更链路已闭环**（含三级覆盖）

**写入 → 存储 → 读取 → 生效 → 版本/回滚 全链真码坐标**

| 环节 | 文件 : 行 | 真码 / 语义 |
|---|---|---|
| ① 顾问端写入（全局） | `src/consultant/app.js:9626` / `:9725` / `:9738` | `var ALGO_KEY='FHES_ALGO_CFG'`；`function algoSave()` → `apiPost('/api/submit/'+ALGO_KEY,{id:ALGO_KEY,kind:'algocfg',cfg:ALGO_CS,ver:…,at:…})` |
| ② 留痕（RULE_LOG） | `app.js:9706-9708` / `:9745` | `function ruleCfgSummary(cfg)`（**B2 可读性增强已落地**，见 `docs/FHES_B2_ruleCfgSummary可读性增强_实施对账底稿_V1.0_2026-11-10.md`：已闭环 35/35 PASS + 12/12 回归 + 线上 MATCH=YES）；`writeRuleLog({who,at,key,from:ruleCfgSummary(_ruleFrom),to:ruleCfgSummary(ALGO_CS)})` |
| ③ 三级覆盖另存 | `app.js:9780` / `:9794` / `:9807` / `:9820`；注释 `:9753` | `algoSaveTo(key,cfg,msg,fromTxt)`；`algoSaveAs(target)` → 全局 `FHES_ALGO_CFG` / 个体 `FHES_ALGO_MEM`（按 mid）/ 分群 `FHES_ALGO_SEG`（按模板 id）；优先级「个体 > 分群 > 全局」 |
| ④ 读写约定（已固化注释） | `app.js:9614-9615` | 「写入：`POST /api/submit/FHES_ALGO_CFG` 整条落库；读取：`GET /api/all` 的 `submits.FHES_ALGO_CFG.cfg`；⛔ 绝不能从 `GET /api/submit/FHES_ALGO_CFG` 读（只回固定五字段投影，读不回 cfg）」 |
| ⑤ relay 落库 | `server.js`（`POST /api/submit/<id>` 通用哑 KV）；`app.js:5464` 自述 | 「relay 为哑 KV 存储（仅 merge + persist，零业务规则）」；N1 替代方案后本地 SQLite 主源 + 可选云镜像 |
| ⑥ 客户端轮询读取 | `publish-client-v412/fhes-workspace.html:18533` / **:18540** | `p.push(apiGet('/api/all').then(function(db){` → `var _ac=db.submits[ALGO_CKEY]&&db.submits[ALGO_CKEY].cfg; if(_ac){algoApply(_ac);algoSetGlobal(_ac)} var _st=db.submits[ALGO_SEG_CKEY],_mt=db.submits[ALGO_MEM_CKEY]; if(_st\|\|_mt)algoSetTables(...);algoEnsure()` |
| ⑦ 客户端常量/优先级 | `fhes-workspace.html:718` / `:740` / `:720` / `:752` / `:754` / `:818-822` | `ALGO_CKEY='FHES_ALGO_CFG'`；`ALGO_SEG_CKEY='FHES_ALGO_SEG', ALGO_MEM_CKEY='FHES_ALGO_MEM'`；`algoApply(cfg)`；`algoSetGlobal`；`algoSetTables(segCfg,memCfg)`；`if(seg&&seg.ov)algoApply(seg.ov); if(mem&&mem.ov)algoApply(mem.ov)` |
| ⑧ 兜底默认 | `fhes-workspace.html:21970` | `var CFG={tempW:0.25};` —— **「云端 cfg 优先、本地 CFG 仅作兜底默认」**（P0-02 裁决 Q7 已明确），不是缺陷 |
| ⑨ 版本 / 回滚 / 历史 | `app.js:5113-5127`；`server.js:469-470` / `:871-898` | 顾问端 `dataOvList/Upsert/Hist/Rollback/Reset` → `GET/POST /api/override`、`GET /api/override/hist`；relay `DB.overrides.push({module,content,version,operator,updated_at,_pushHist})`，`action=upsert/rollback/reset` 均带 `version` 自增与 hist |
| ⑩ 主数据版本仲裁 | `app.js:711` | `POST /api/submit/fhes_product_master` 带 `ver:nextVer`；客户端 `:6606` `apiGet('/api/all')→applyProductMaster(d)` |
| ⑪ 归档 | `app.js:101` | `ARCHIVE_SUBMIT_IDS` 含 `FHES_ALGO_CFG` |
| ⑫ 其他 `/api/all` 读取点 | `fhes-workspace.html:6606 / 10157 / 10452 / 10566 / 13442 / 18652`；`fhes-workspace.html:15811` `/api/override` | 均为已存在的可用读取点（P0-02 裁决 §2.3 引用 C-L7047 等旧行号，本轮已刷新为当前真源行号） |

**实测数据流图**：

```
顾问端「算法配置」页 (app.js:9725 algoSave)
   │ POST /api/submit/FHES_ALGO_CFG  {id,kind:'algocfg',cfg,ver,at}   ┐
   ├─ 三级另存 :9780/:9794 → FHES_ALGO_SEG / FHES_ALGO_MEM              │
   ├─ writeRuleLog :9745 (ruleCfgSummary from→to)  → RULE_LOG 留痕     │
   └─ /api/override :5113-5127 (version/rollback/reset/hist)           │
                                                                        ▼
relay server.js  哑 KV merge+persist（本地 SQLite 主源 + 可选云镜像）
   │ GET /api/all  → db.submits.FHES_ALGO_CFG.cfg（整条记录，含 cfg）
   ▼
客户端 globalSync ~2.5s (fhes-workspace.html:18533 → :18540)
   ├─ algoApply(_ac) + algoSetGlobal(_ac)      全局
   ├─ algoSetTables(seg,mem) + :818-822 覆写    分群 / 个体（优先级高）
   └─ 读不到 / 通道失败 → 回落 CFG.tempW=0.25 (:21970)，逻辑始终可用
```

**`/api/config` 0 命中的真实含义**：P0-02 方案 B（`docs/FHES_P0-02_配置中心与规则热更新设计方案_V1.0.md:14-16`、裁决稿 `:19-21/:43-46`）已实证并裁决——「配置通道缺失」是**误判**，根因是「读取端点选错」（`/api/submit/<id>` 只回固定五字段投影 `{opinion,status,publishedAt,report,reportToken}`，不含 `cfg`），故**不新增独立 `/api/cfg` / `/api/config` 端点**。⇒ `/api/config` 0 命中是**设计结果，不是缺口**。

**真实缺口边界（未闭环部分，V2.0:109 定性）**：

| 未闭环项 | 证据 | 归属 |
|---|---|---|
| 统一 schema 只覆盖算法域 | `FHES_PUSH_CFG` / `FHES_PRICE_CFG` / `FHES_REPORT_CFG` 仅见 P0-02 设计方案 §3.2 规划表，**真码三端 0 命中** | P0-02 规划、未实现 |
| 无「单一控制台」 | 能力分散在「算法配置」页（`app.js:9614+`）、「数据覆盖」页（`app.js:5113+`）、「产品主数据」页（`app.js:711`） | 设计 §3.2 明确归 **P1-02 本轮不做** |
| 独立运营后台 | 阶段二 B 底稿 §2 C1 裁定「独立后台无数据面必成空壳」 | **已裁决不做**（V2.0:110/:170） |
| admin 权限标签 / 机构级（白标）覆盖 | P0-02 裁决 Q5 / Q4 均标「长期 / 本轮不引入」 | 待定，未排期 |
| 独立 `/api/config` 端点 | P0-02 方案 A 被否（「解决的是不存在的问题」+ 挤占资产闸） | **明确不新增** |

### 1.4 G9 现状：relay 通用端点已具备，业务接入 0

| 对象 | 文件 : 行 | 真码 / 语义 |
|---|---|---|
| relay `/api/ai` | `fhes-relay-svc/server.js:908-929` | `const KEY=process.env.LLM_KEY\|\|''; if(!KEY){send(200,{unavailable:true,text:'AI 服务暂未配置'});return;}`；`LLM_URL` 默认 `https://api.openai.com/v1/chat/completions`；`LLM_MODEL` 默认 `gpt-4o-mini`；`history.slice(-12)` + `push({role:'user',content:String(body.text\|\|'')})`；`fetch(...,{Authorization:'Bearer '+KEY, temperature:0.7, max_tokens:600, signal:AbortController(20000ms)})`；成功 `send(200,{text})`，空/异常 `send(200,{unavailable:true,text:'AI 返回为空' / 'AI 调用失败'})` |
| 端点鉴权 | `server.js:908` 上下文 | **无** `checkNotifyAuth` / **无** `verifyUserSession`；配合 `:401-402` CORS `*` ⇒ 任意来源可 POST（风险 R-AI-3） |
| 端点性质 | — | **通用 chat**（输入自由文本 + history，输出自由文本），**不是**结构化 `genCandidateExplanation`；无 `candidateScore` / `evidence[]` / `sensitive` / 合规标签能力 |
| `genCandidateExplanation` | 三端 | **0 命中**（仅 `docs/FHES_后续方案上线就绪度评估与落地设计_V1.0.md:159` 等文档描述接口契约） |
| 前端 `/api/ai` 调用 | 6 副本 / 3 副本 / `app.js` | **0 处**（本轮分目录复核） |
| `advisor_note` 人工链路 | `src/consultant/app.js:10401` / `:10514` / `:10522` | `:10401` 展示（`escHtml(c.advisor_note)`，空则「暂无主理人注解」）；`:10514` `<textarea id="advNoteTa">`；`:10522` `if(ta)c.advisor_note=(ta.value\|\|'')` —— **纯人工，无 AI 参与** |
| 接口契约（权威定义） | `docs/FHES_后续方案上线就绪度评估与落地设计_V1.0.md:153-161` | `genCandidateExplanation(metricResult, evidence[]) → {candidateText, candidateScore, evidence[], sensitive:bool}`；MVP「输出**只写入 `advisor_note` 草稿位**，顾问审核/改写后定稿」；合规「AI 输出须附命中证据；高敏感项最终解释权留顾问；**严禁 AI 直接定级/诊断**」；存储「与人工定稿同字段，来源标记 `src:'ai'\|'human'`」；`sensitive` 为真强制「参考解读」标签 |
| 差距清单 | 就绪度评估 §4.4.1 :147-151 | ① 无 LLM 调用通道 ② 无语料库 schema ③ 无候选解释生成服务 ④ 高敏感项后端标注缺失 |
| 上位裁决 | V2.0 §5 :159 / §7 :231；V1.1 :74 | G9「**建议采用**：只写 `advisor_note` 草稿位，不新增模型依赖，优先级低」；§7 阶段 D「G9 C3：AI 候选解释业务接入（只写 `advisor_note` 草稿位）」 |

### 1.5 G10 现状：决策已定、实施未启动、基线快照已 stale

| 维度 | 真值 |
|---|---|
| 决策链 | V1.1 §5 Q-03「P2-01 架构走向？①维持单文件 ②拆分包」→ V2.0 §3.3 :94「✅ **拆分包**；§5.3 三项全采纳（**单文件部署 / Rollup 保形拼接 / 客户端先行+顾问端后置**）」；§4 :113「决策已定 / 实施未启动；执行前置『等 P0-01 落定』**已满足**」 |
| 规划文档 | `docs/FHES_P2-01_拆分包重构规划_V1.0_2026-11-10.md` §0（决策摘要）、§2（目标架构：源码模块化 → 保形拼接 → **等价单文件输出**，部署层完全不变）、§4（四阶段）、§5.3（三大决策请求） |
| 阶段定义 | **阶段 0**（§4:203-205）「基线固化（前置，不写代码）」：锁定真源 md5 / 6 副本 md5 表 / 顾问端三副本与 ZERO_REG / ASSET_CAP / 四戳，确立「影子对照门禁」6 项断言；**阶段 1**（§4:207-211）「建构建链 + 影子产物对照（**零线上改动**）」：先拆 `t87/` 四过渡块，实现保形插件，跑影子对照目标「逐字节等价（md5 全等）」，顾问端同源模块化跑 `_preflight_consultant_src.js` 双断言保持绿；**阶段 2**（切部署源）/ **阶段 3**（退役 `_sync_all92.js`）**本轮不启动** |
| 放行闸门 | §4:214「仅当阶段 1 影子对照**全绿（含 6 副本等价 + consultant_md5_lock 基线一致）**后，才把新构建链设为默认 `_build.js` 替代」；V2.0 §5:160 / §7:230「**建议采用阶段 0/1**（零线上改动、影子门禁全绿才放行）；**阶段 2/3 暂不启动**」 |
| 前车之鉴（硬约束来源） | `_work_assetsplit/FINAL_REPORT.out`（2026-11-08 阶段 B **STOP**）：① terser 即便 `compress:false/mangle:false` 仍重排 token，CRLF 23,260→481，preflight 49/65、v506 58 锚点红；② 数据外置被 `[B1] sku_fingerprint_md5` 契约点 + `[B2] _verify_webclient_slot.js ⑥` 槽位白名单**双门禁结构性卡死**（可落地 = 0B）；③ `DIS_LIB_RAW`/`GATE_Q` 顶层即时引用外置产生真实 pageerror ⇒ **拆分包只能是「源码模块化 + 等价单文件输出」，不是部署态多文件拆分** |
| ⚠️ **基线快照 stale（关键）** | P2-01 附录 B :272-278 记 `1,784,069B / V5.0.27 / app.js 886,590B / 3 副本 947,494B / ONLINE_MD5=ebb9ae88… / ZERO_REG 含 1f24b844…`，并自标「待阶段0填充」。**V1.1 实测真值（G9 双端部署后）**：`1,795,816B / V5.0.29 / app.js 899,543B / 3 副本 960,447B / 24993339… / f5cd89fe… / cp.json 384fe9ed…` ⇒ **阶段 0 若照抄附录 B 必拿死值，影子对照全红** |
| 🔴 **构建输入与部署真源漂移（本轮独立复现，最关键）** | 以 `_build.js` 纯函数 `assemble()`（`require` 调用，`:251 if(require.main===module)runBuild()` 保证零写盘）实测：`assemble('src/client',household)` = **1,467,720B / `<TOKEN_REDACTED>`**、`personal` = 1,441,439B / `a6051f87…`、`assemble('src/consultant')` = **935,044B / `d82c4671…`**；对照部署真源 1,795,816B / `63cee143…`（差 **328,096B**；V1.0 实测 1,791,818B/`2935af18…` 差 324,098B）、3 副本 960,447B（差 25,403B；V1.0 实测 957,640B 差 22,596B，G9 改 app.js 后 assemble('src/consultant') 待重跑）。构建产物 `V5.0.29` 与 `FHES_TRACK_CHANNEL` **均 0 命中**，而真源分别命中 45 / 1。`src/client/{index.html,styles.css,app.js}` 三份 mtime 均 2026-11-03、`V5.0.` 命中 0、`src/client/modules/` 与 `src/consultant/modules/` **均不存在** ⇒ **`src/client` 三段不是当前部署件的构建输入**，是多轮真源二进制编辑后遗留的陈旧分叉。**P2-01 §4 阶段 1「新构建链输出与现状逐字节等价」前提不成立**——不是保形拼接做不到，而是输入已漂移。详见附录 C |

### 1.6 门禁 / 闸口 / 构建链 / 云库红线坐标表（实测存在性）

| 类别 | 脚本 | 字节 | 本轮定位 |
|---|---|---|---|
| 顾问端 6 锁 | `_preflight_consultant_src.js` / `_verify_advisor_slot.js` | 4,243 / 15,645 | 只读核验；⛔ 本轮不改 |
| 客户端门禁 | `_preflight_local133.js` / `_verify_online_v506.js` / `_verify_webclient_slot.js` / `_verify_cloud_sep.js` | 18,363 / 58,989 / 7,940 / 12,276 | 只读子集（G10 影子对照基准） |
| relay 门禁（最小必跑） | `_verify_p2_02_acq_relay.js` / `_verify_p1_04_notification.js` / `_verify_relay_cloud.js` | 10,400 / 8,031 / 5,665 | 改 `server.js` 时：**8799** / **8801+8802** / **受限**（§4.3） |
| ⛔ 禁整跑 | `fhes_release_gate.js` | 3,984 | 实测 `:14` `require('child_process').execSync`、`:20` `execSync('node fhes_sku_export.js --check …')`、`:58` `execSync(p.cmd)` **无条件**；`contract_points.json` 实测 **18 个契约点**（`grep -c '"type"'`=18）；`:70-85 main()` 遍历 `cp.points` 逐点调 `DISPATCH`。task 铁律另指 `:76-81` 含**真实云写 + `DELETE fhes_relay_events` 整表删抹 P2-02 归因史** ⇒ **禁整跑**（历史 B2 底稿 :89/:152 曾记 18/18 GREEN 属改闸前口径，本轮以铁律为准） |
| 构建链 | `_build.js` / `_variant_tokens.js` / `_inject_fbin_all.js` / `_recover_consultant_src.js` / `_rebuild_cons_p202.js` | 17,429 / 6,479 / 6,035 / 8,015 / 1,613 | `_build.js` = 单一事实源 assemble 管线，纯字符串拼接（`@@STYLE@@`/`@@SCRIPT@@`），`DEFAULT_MAX_BYTES=1,850,000`，FAMILY-ONLY/PERSONAL-ONLY 变体裁剪 |
| ⛔ 禁跑 | `_sync_all92.js` | 3,405 | 会覆写 487B stub → 门禁红；阶段 3 才考虑退役，**本轮绝不运行** |
| 冻结外部资产 | `fhes-data.28a5157fbb2c.js`（353,088B `bd0d5f9e…`）/ `fhes-rs-framework.e997d3503072.js`（24,644B）/ `fhes-rx-shelf.7c4e1a9b3f2d.js`（85,188B，带 `?v=36d86c1f`）/ `workbuddy-cloud-sdk.js`（71,891B） | — | 4 个外部 script 顺序固定（真源 `:475-478`）；带 hash 内容不可变，改须换文件名或改 `?v=` + 全套门禁 |
| 云库红线 | `fhes_relay_store` 多集合 KV 总表 | — | ⛔ 不得裸 `REVOKE anon` / 裸改 DDL（表级 RLS 无法只收 `fid_*`；fid_*/云备份/T94/P2-02/email_queue 全依赖 anon 写，裸改断链并可能触发 **ACTIVE 的 Agent Mail 真实外发**） |
| N9 冻结资产文案 | `fhes-rx-shelf.7c4e1a9b3f2d.js:346-347` | — | M2「轻干预折扣」/ M3「专项折扣」仍在；功能代码 0 命中，属文案层；**须另轮单独决策** |

---

## 2. 三项设计方案（每项含「用 / 不用」建议 + 备选方案对比）

### 2.1 G4 · 运营级配置中心

#### 2.1.1 真实缺口边界（避免重复立项的判定依据）

**已闭环（勿重做）**：算法参数 `FHES_ALGO_CFG` 写→存→读→生效全链（§1.3 ①–⑧）；全局/分群/个体三级覆盖（`:740/:754/:820-822`）；`ruleCfgSummary` 可读留痕（B2 已闭环）；`/api/override` 版本/回滚/历史；`fhes_product_master` ver 仲裁；通道失败回落 `CFG.tempW=0.25`；P0-02 方案 B 已裁决「不新增 `/api/config` 端点」。
**未闭环（真缺口）**：仅「**运营级统一 schema + 单一控制台**」——缺 `FHES_PUSH_CFG`/`FHES_PRICE_CFG`/`FHES_REPORT_CFG` 三个规划域的落地、缺跨页聚合视图、缺 admin 权限管控与机构级覆盖；但 **C1 独立运营后台已裁决不做**，P0-02 设计 §3.2 明确把该缺口归 P1-02 本轮不做。

#### 2.1.2 裁决冲突（C-1）

D-3（V2.0 §6:182，2026-11-11 主理人采纳建议①）「**① 视为闭环**」⇒ §6.1:187「**G4 从 §5 未完成清单销项**（记为『已裁决闭环』），阶段 C 不再排 G4；Q-02 的授权与执行口径差 N7 一并销项」；§5:148 与 §7:225 均已划掉/复述。⇒ **本轮把 G4 重新列为 Wave C 项，与 D-3 直接冲突**。

#### 2.1.3 推荐方案 A：**不用（不重新立项）**

- **本轮动作**：零代码、零门禁、零云写、零部署。仅由本稿固化「已闭环 / 未闭环」边界，并把「是否撤销 D-3、重立运营级配置中心实现轮」列为 §5.3 决策项 **D-A** 呈主理人。
- **理由**：① 任务书明确「**算法参数热更链路已闭环……避免重复立项**」；② D-3 未撤销前重立项违反既有裁决（WaveB:118「后续任何人不得以旧口径为由……须作为新需求重走 SOP」同源纪律）；③ 方案 A 成本 = 文档一份，收益 = 消除口径分歧；④ 真缺口的三项（统一 schema / 单一控制台 / admin 权限）**全部是新产品需求**，无一是「修 bug」。

#### 2.1.4 备选方案对比（≥1 组，实为 3 方案）

| 维度 | **方案 A（推荐）维持现状 + 裁决请求** | 方案 B 补齐「运营级统一 schema + 独立端点 + 单一控制台」 | 方案 C（折中）只补「配置总览只读视图」 |
|---|---|---|---|
| 范围 | 零改动 | 新增 `/api/config`(GET/PUT) + `FHES_PUSH/PRICE/REPORT_CFG` 三域 + 聚合控制台 + admin 标签 + 机构级维度 | 顾问端既有面板加一页「配置总览」，只读 `GET /api/all` 聚合 `submits.FHES_*_CFG` + `/api/override` 版本态；**不新增端点、不写新域、不碰客户端** |
| 改动文件 | 仅 `docs/` | relay `server.js` + `app.js` + 客户端真源 + 6 副本 + 3 副本 + 4 处锁脚本 + `cp.json` + 门禁锚点 | `src/consultant/app.js` → 6 锁刷新 + 3 副本重建 |
| 触发铁律 | 无 | 6 副本 + 四戳升 V5.0.30 + 资产闸（余量仅 58,182B）+ 6 锁 + 双云 + 部署授权 | **6 锁 + 3 副本**（不触客户端 6 副本/四戳/资产闸） |
| 云写 / 部署 | 零 / 零 | 云库配置集合写入（anon 通道）+ 双端部署，须另轮授权 | 零云写（只读 `GET /api/all`）；顾问端须另轮部署授权 |
| 与既有裁决 | ✅ 兼容 D-3 | ❌ **须先显式撤销 D-3**；且 P0-02 §2.1 已否掉独立 `/api/cfg`（「解决的是不存在的问题」+ 挤占资产闸） | ⚠️ 仍等于「新需求」，须撤销 D-3 或由主理人认定属「文档化视图」而非实现轮 |
| 成本 / 风险 | **最低 / 零** | 最高：双端 + relay + 门禁全套 + 资产闸 + 部署；与「不抬闸」约束冲突；重引入已裁决不做的独立后台语义 | 中：改 `app.js` 即触 6 锁 ZERO_REG 自指闭环（先改 cp.json → 算新 md5 → 回写 `_verify_advisor_slot.js:82`），漏一项 A23 必红 |
| 结论 | **采用** | 否决（除非主理人撤销 D-3 并批准新需求 SOP） | 备选，仅在主理人明确「要总览视图但不要新端点」时 |

#### 2.1.5 若主理人撤销 D-3 的最小实现面（**仅供评审，非本轮授权**）

按 P0-02 治理规则（`FHES_<DOMAIN>_CFG` / `{id,kind:'config',cfg,ver,at,who}` / 写 `POST /api/submit/<KEY>` / 读 `GET /api/all` / 回落内置默认 / `RULE_LOG` 留痕 / 配置不进 `fid_` 键族、不进埋点）：
1. 顾问端「算法配置」页旁新增 3 个域页签，复用 `algoSaveTo(key,cfg,msg,fromTxt)` 范式（`app.js:9780`）写 `FHES_PUSH_CFG`/`FHES_PRICE_CFG`/`FHES_REPORT_CFG`；
2. 客户端在 `globalSync`（`:18533-18540`）扩展读取键族（**不新增端点**），各自回落内置默认；
3. `RULE_LOG` 沿用 `writeRuleLog`，`ver` 沿用 `/api/override` 版本态；
4. ⛔ 仍需 `app.js` → 6 锁 + 3 副本；客户端真源 → 6 副本 + 四戳 V5.0.30 + 资产闸；双端部署须**另轮各自授权**。

---

### 2.2 G9 · AI `genCandidateExplanation` 业务接入

#### 2.2.1 接入端口径差（C-2）

| 接入端 | 落点 | 触发铁律 | 权威依据 |
|---|---|---|---|
| **顾问端**（草稿位） | `app.js:10401/10514/10522` `advNoteTa` | **6 锁 + 3 副本** + 顾问端 lrDReX 部署授权 | V2.0:159 / §7:231、就绪度评估 §4.4.2/4.4.3、V1.1:74 |
| **客户端**（报告层） | 客户端真源报告渲染区 | **6 副本 + 四戳升 V5.0.30 + 资产闸** + 6QA9X 部署授权 | team-lead 任务书「会触客户端 6 副本 + 四戳 + 资产闸 + 另轮部署授权，非轻量」 |

#### 2.2.2 双云隔离的**结构性障碍**（客户端方案必读）

relay `/api/ai` 部署在 **lrDReX**（`xunyibao-advisor-workbench.app.workbuddy.host`），而客户端 `fhesCloud()` **仅绑 6QA9X**（`:15790-15791`，非 `xunyibao-family-health` 域直接 `return null`）。铁律「**两云隔离不可直读；relay 是唯一写通道**」。⇒ 若把 `genCandidateExplanation` 放进客户端：
1. 客户端直 `fetch('https://xunyibao-advisor-workbench…/api/ai')` 属**跨云直读**，违反隔离模型，且 `fhesCloud()` 无法提供该域凭据；
2. 必须另建「6QA9X → relay 代理」通道（新增端点 / 网关转发），等于**新增跨云写通道**，与 N1 凭证迁移、`fhes_relay_store` anon 写链耦合；
3. relay `/api/ai` 目前 **CORS `*` + 零鉴权**（`:401-402`、`:908`），若公开到客户端域等于把 `LLM_KEY` 代理能力暴露给任意来源（风险 R-AI-3）；
4. 客户端真源余量仅 **58,182B**，新增 prompt 组装 + 证据挂载 + sensitive 状态机 + UI 极易逼近资产闸。

> ⇒ **从架构最简与铁律合规角度，顾问端草稿位是唯一不引入跨云新通道的接入点**；客户端方案须主理人显式批准「新增跨云代理通道」这一额外架构变更（已超出 G9 原范围）。⚠️ **V1.1 订正**：主理人于部署轮显式批准了客户端跨云代理通道——但实现为「客户端经 `_relayUrl(sharecode=VKBTMFSNEY)` 调 relay `/api/client-ai`」（relay 是唯一写通道，不破两云隔离铁律），relay v1.1.6 新增该端点并补 D-K `verifyUserSession` 鉴权；故「跨云代理」由 relay 承载而非新增独立网关，合规约束仍满足。

#### 2.2.3 推荐方案 A：顾问端「草稿位」最小改动面（**V1.1：已双端实现并部署**）

契约对齐就绪度评估 §4.4.3：`genCandidateExplanation(metricResult, evidence[]) → {candidateText, candidateScore, evidence[], sensitive:bool}`；`src:'ai'|'human'`；`sensitive` 强制「参考解读」标签；**AI 不直接定级/诊断**；输出**只入草稿位**，顾问审核改写后定稿。

**最小改动面（逐文件规格，供将来实现轮引用）**：

| # | 文件 | 改动 | 约束 |
|---|---|---|---|
| 1 | `src/consultant/app.js`（新增纯函数 + 1 个按钮 + 1 个只读渲染） | ① 新增 `genCandidateExplanation(metricResult, evidence[])`：把指标结果 + 证据数组**本地**组装为 prompt 文本（不引入模型依赖）→ `apiPost('/api/ai',{text:prompt})` → 解析 `{text}` / `{unavailable}` → 包成契约结构；② 在 `advNoteTa`（`:10514`）旁加「生成候选解释」按钮，结果先落**草稿预览区**（不直接写 `c.advisor_note`）；③ 「采用为草稿」才把 `candidateText` 写入 `advisor_note` 并标 `src:'ai'`；④ `sensitive` 为真渲染「参考解读，最终解释权留顾问」 | 纯 CRLF(bareLF=0)；⛔ 禁 `color:#94A3B8`（用 `var(--color-text-subtle)`）；不新增 `<script src>`、不触碰 4 个冻结外部资产；不新增模型依赖；**不直接改 `c.advisor_note` 定稿**（合规红线） |
| 2 | 6 锁（`cp.json:54`、`_preflight:23`、`_verify:79-82`） | 按锁协议刷新 | **顺序硬约束**：先改 `cp.json` → 实时算新 md5/字节 → 再回写 `_verify_advisor_slot.js:82` ZERO_REG 第 4 行；全部 6 常量一次收敛，旧值零残留，否则 A23 必红 |
| 3 | 顾问端 3 副本 | `publish-consultant/`、`fhes-relay-svc/public/`、`publish-advisor/` 重建，**逐字节全等** | 用 `_rebuild_cons_p202.js` 链路（`assembleConsultant`→`injectFbin`→CRLF 归一）；⛔ 不用 `publish-advisor/` / `web-client/` 作部署源 |
| 4 | relay `server.js`（**条件项**） | 若主理人要求「端点鉴权 / 限流 / 结构化输出 / prompt 白名单」，才改 `:908-929` | 改则最小必跑 3 门禁（§4.3）；**本设计建议不改 relay**，先把「零鉴权 + CORS `*`」作为风险登记 + 另轮决策项 D-C |

**明确不做（方案 A 原路径）**：不新增 `/api/ai/explain` 端点、不新增 `LLM_*` 之外的模型依赖、不写语料库 schema、不训练、不让 AI 直接定级/诊断。⚠️ **V1.1 订正**：实际落地扩展为双端——客户端 6 副本已翻转（`AI_LLM_ON=true`+`fhesAiRequest`+「AI 智能解读」按钮）、四戳仍 V5.0.29 未动号、资产闸 1,795,816B（余量 54,184B）；故「不改客户端 6 副本/四戳/资产闸」仅方案 A 单端口径，已被双端扩展 superseded。
**⛔ 亦不复活陈旧调用**：`src/client/app.js:3768` 存 `return fetch(API_BASE+'/api/ai',{` （`:3763` 注释「V3.9.20 二期：真 AI，默认关」）、`:1943` 注释「LLM 同源注入载荷」——这是 **11-03 陈旧分叉源码**里的历史调用，部署真源 `/api/ai` 命中 **0**。工程师绝不可把它当作「前端已有接入」而直接启用（Wave C PRD R-G9-4 同口径）。

#### 2.2.3-bis 两个 **P0 硬前置**（补订 · 与 PRD R-G9-1/2 对齐）

| 前置 | 真码缺口 | 既有可复用范式 | 未闭合后果 |
|---|---|---|---|
| **P0-① `LLM_KEY` 注入通道** ✅ **已闭合（V1.1）** | `server.js:909` 原仅 `process.env.LLM_KEY`；现已加 `loadLlmKey()`（`:263-269`）读 `relay_llm_key` / `.relay_llm_key` 文件兜底（仿 `loadNotifySecret()` 范式），`fhes-relay-svc/relay_llm_key` 实测 35B、`relay_llm_url`=`https://api.deepseek.com/v1/chat/completions`、`relay_llm_model`=`deepseek-chat` | `server.js:252-260` `loadNotifySecret()` 同源范式 | ✅ 凭证已可读；⚠️ 实测 DeepSeek 账户 **402 Insufficient Balance** → relay 优雅降级 `{unavailable:true, text:'AI 返回为空'}`，非配置缺失（待充值） |
| **P0-② `/api/ai` 鉴权** ✅ **已闭合（V1.1）** | `/api/ai`（`:935-962`）与新增 `/api/client-ai`（`:967-994`）均含 `clientJwtFromReq` + `verifyUserSession`（D-K 守卫）→ 无 token/非法会话均 401（实测两端点无 token 均 401） | 三流底稿 §11.6 R5 同源 | ✅ 已闭合；⛔ 密钥不进纯前端顾问端 HTML |

⇒ 这两个前置**已于部署轮闭合**（R-G9-1/2 已解），G9 双端实现已落地（见 §5.5 V1.1 订正）。⚠️ 残留仅 DeepSeek 账户 402 余额（外部计费，非代码缺口）；决策项 D-C/D-J 已随实现轮一并闭合。

#### 2.2.4 备选方案对比（3 方案）

| 维度 | **方案 A（推荐）顾问端草稿位 · 不改 relay** | 方案 B 客户端报告层接入 | 方案 C relay 新增结构化端点 + 双端 |
|---|---|---|---|
| 接入点 | `app.js:10514` 旁 | 客户端真源报告渲染区 | `server.js` 新增 `/api/ai/explain` + 双端调用 |
| 跨云 | ✅ 同源 lrDReX，零新增通道 | ❌ **须新增 6QA9X→lrDReX 代理通道**（架构级变更，超出 G9 范围） | ⚠️ 双端各走各云，仍需代理 |
| 触 6 副本 / 四戳 / 资产闸 | ❌ 不触 | ✅ 全触（升 V5.0.30，余量 58,182B） | ✅ 全触 |
| 触 6 锁 / 3 副本 | ✅ 触 | ❌ 不触 | ✅ 触 |
| 改 relay | ❌ 不改（`server.js` 指纹不动，免 3 门禁） | ⚠️ 大概率要改（鉴权/代理） | ✅ 必改 |
| 契约完整度 | 中：`candidateScore`/`evidence[]`/`sensitive` 由前端本地派生（LLM 只回自由文本，需前端解析约定） | 中：同左 | 高：服务端可结构化返回 + 强制 sensitive 标签 |
| 安全 | ⚠️ `/api/ai` 零鉴权 + CORS `*` 风险保留（登记 R-AI-3） | ❌ 风险放大到公网客户端域 | ✅ 可加 `checkNotifyAuth` / `verifyUserSession` + 限流 |
| 成本 | **中**（1 文件 + 6 锁 + 3 副本 + 顾问端部署授权） | **高**（客户端全套 + 跨云代理 + 双端部署） | **最高**（relay + 双端 + 全部门禁 + 双部署） |
| 与既有裁决 | ✅ 完全对齐 V2.0:159「只写 `advisor_note` 草稿位，不新增模型依赖」 | ❌ 与 team-lead「非轻量」提醒一致地重，且与权威文档口径不符 | ⚠️ 违反「不新增模型依赖/端点」的最小范围建议 |
| 结论 | **采用（仅设计）** | 备选，须主理人显式批准跨云通道 | 备选，须另轮立项 |

#### 2.2.5 成本如实标注（**非轻量**）

即使采用最轻的方案 A，也**不是「改一行」**：改 `app.js` ⇒ 必然触发 **6 锁刷新（含 ZERO_REG 自指闭环）+ 3 副本逐字节重建 + 顾问端 lrDReX 另轮部署授权 + CDN 穿透逐字节取证**；若再要求端点鉴权/结构化输出，则叠加 **relay `server.js` 改动 + 3 个门禁脚本（其中 `_verify_relay_cloud.js` 受限）+ 零云写隔离 + A/B 零退化**。且 `LLM_KEY` 未配置时端点恒返回 `unavailable`，**线上可用性依赖部署环境变量**，须在部署授权轮单独确认。⇒ 任务书「非轻量、须如实标注成本」成立。

---

### 2.3 G10 · P2-01 拆分包 阶段 0/1（零线上改动）

#### 2.3.1 编号辨析（C-3）

本项 Q-03 = V1.1 §5 / V2.0:94「**P2-01 架构走向？①维持单文件 ②拆分包 → 已拍板拆分包**」，与 P0-03「已购服务改读核销记录（裁决不改代码）」**无关**。后续引用须带出处。

#### 2.3.2 「零线上改动」的精确边界

| 允许写 | 禁止写（⛔） |
|---|---|
| `docs/` 下的基线固化文档、影子对照报告、本设计稿 | 客户端真源 `publish-client-v412/fhes-workspace.html` 及 **6 副本** 任一字节 |
| **隔离工作目录**（建议 `_work_wavec_shadow/`，独立于真源与任何发布目录）：模块片段副本、保形拼接脚本、影子产物、影子门禁脚本、临时 `relay-data.db` | 顾问端 `src/consultant/app.js` 及 **3 副本** 任一字节 |
| — | **4 处锁脚本 / `contract_points.json`**（不刷 6 锁）、四戳（不升 V5.0.30）、`fhes-data.*.js`（冻结） |
| — | 云库（零 DDL / 零 GRANT / 零 REVOKE / 零写入）、Agent Mail 旁路（不触发真实外发） |
| — | 部署：`publish-personal/`→6QA9X、`fhes-relay-svc/`→lrDReX 一律不动 |
| — | ⛔ 禁跑 `_sync_all92.js`、⛔ 禁整跑 `fhes_release_gate.js` |

> 判定标准：**「线上改动」= 任何会进入部署源 / 副本 / 门禁常量 / 云库的写**。隔离目录与 `docs/` 的写不进入任何发布链，故阶段 0/1 满足「零线上改动」。

#### 2.3.3 如何在零线上改动前提下验证（核心设计）

**阶段 0 · 基线固化（只读取证，不写代码）**
1. 用 `md5sum` + `wc -c`（二进制 Buffer）重取 §0.2 全表；`tr -cd '\r'`/`'\n'` 断言 `CR=LF`（bareLF=0）；`cmp` 六副本五对、三副本三对逐字节全等。
2. **刷新 P2-01 附录 B 的 stale 快照**（§1.5）：把 `1,784,069B/V5.0.27/886,590B/947,494B/ebb9ae88…` 全部替换为 **当前真值（V1.1 部署后）** `1,795,816B/V5.0.29/899,543B/960,447B/24993339…/f5cd89fe…/384fe9ed…`（G9 双端部署后值；详见 §5.5.2），写入 `docs/FHES_WaveC_…` 基线章节（**不回改历史文档**，按 N8「不批量重写历史文档」纪律）。
3. 固化四戳当前值、`ASSET_CAP=1,850,000`、余量 58,182B、6 锁 6 常量、4 个外部脚本引用顺序（真源 `:475-478`）、`_build.js` 的 `DEFAULT_MAX_BYTES` 口径。

**阶段 1 · 影子产物对照（隔离目录内建链，零线上改动）**
1. 在 `_work_wavec_shadow/` 复制（**只读复制**）**部署真源** `publish-client-v412/fhes-workspace.html` 的 `t87/` 四过渡块（P2-01 §2.2 判定「剥离成本最低、风险最小」）→ 建 ESM 模块片段 → 写「保形拼接」脚本（按现状字节原样 concat，禁 minify/terser/注释剥离/引号改写/换行改写）。⛔ **输入基准是部署真源，不是 `src/client`**（漂移见 §1.5 / 附录 C）。
2. 产出 `shadow/fhes-workspace.shadow.html`（**只写隔离目录**）。
3. **影子对照门禁 6 维断言**（P2-01 §4:205 原样 + 本轮强化）：

| # | 断言 | 判据 | 只读命令 |
|---|---|---|---|
| S1 | 字节等价（**基准＝部署真源**） | `md5sum(shadow) === md5sum(publish-client-v412/fhes-workspace.html)` 且 `wc -c` 相等；⛔ 不以 `src/client` 为基准 | `md5sum` + `wc -c` + `cmp` |
| S2 | 6 副本等价 | 影子产物可被逐字节复制 6 份而不变（模拟，不写 6 目录） | `cmp` 6 次 |
| S3 | CRLF 纯 | `CR=23,620 / LF=23,620 / bareLF=0 / bareCR=0` | `tr -cd` + `wc -c` |
| S4 | 资产闸 | `bytes ≤ 1,850,000`（当前 1,795,816，V1.1 G9-B 后值，余量 54,184B） | `wc -c` |
| S5 | 四戳同号 | `FHES 客户端 V5.0.29` / `FHES_ARCH.version` / `REPORT_BASELINE.version` / `FHES_CHANGELOG` 四处同号、旧戳零残留 | 只读 `grep -n` |
| S6 | 6 锁基线一致 | `cp.json:54` / `_preflight:23` / `_verify:79-82` **保持当前已部署绿灯态 `24993339…` 不变**（V1.1：G9 已将该值固化；证明 G10 阶段 0/1 未再刷锁、未重建副本） | 只读 `sed -n` |

4. **补强断言（防「旧件挂新锁」与契约点击穿）**：
   - S7 `fhes_sku_export.js --check <shadow>` ⇒ `sku_fingerprint_md5` 契约点 PASS（P2-01 §5.1 R1：切分点不得落在 `var FHES_SKU = {` 内部）；
   - S8 只读跑 `_preflight_local133.js` / `_verify_online_v506.js` 的**静态子集**（不触发其线上探针 / 不整跑发布闸）⇒ 精确锚点 `indexOf` 字面量全在；
   - S9 顶层即时引用保序：`DIS_LIB_RAW` / `GATE_Q` 仍在**同一全局时序**（P2-01 §1.6 ③，防 ESM 化 TDZ/pageerror）；
   - S10 `node --check` 影子脚本语法 + vm 沙箱功能真值（仿 B2 底稿 §6.1「变异自检真红零假绿」：把拼接器退化为「换行转 LF」→ 断言 S3 必红）。
5. **顾问端**：同源模块化跑 `_preflight_consultant_src.js` **双断言只读模式**保持绿（P2-01 §4:211）；⛔ 不重建 3 副本、不刷 6 锁。
6. **放行闸门**：S1–S10 全绿 ⇒ 输出「影子对照全绿」报告落 `docs/`；**仍不切部署源**（阶段 2 须另轮授权）。

#### 2.3.4 stale 基线风险（本项最大坑）

P2-01 附录 B 自标「待阶段0填充」且值为 11-10 旧态。若阶段 0 图省事直接引用，S1/S5/S6 全红而被误判为「构建链不达标」。⇒ **阶段 0 第一动作必须是重取真值**（§2.3.3 步骤 1–2），并把「历史附录 B 已 stale」写入报告。

#### 2.3.5 备选方案对比（构建链选型，P2-01 §2.3 / §5.3 决策点②）

| 维度 | **方案 A（推荐）Rollup + 自定义保形拼接插件** | 方案 B 扩展 `_build.js` 纯字符串拼接范式 | 方案 C 多文件部署（CDN 分片） |
|---|---|---|---|
| 收益 | 得模块图 / 类型化 / tree-shaking 校验（禁启用改写输出的项） | 零新工具链风险，与现状字节纪律天然兼容 | 理论省 ~81KB |
| 风险 | 须严格禁用 treeshake 高风险项 / minify / 注释剥离 / 引号与 CRLF 改写；插件自身引入胶水代码风险 | 只是「物理拆文件」，无类型/模块图收益 | ❌ **已被 `_work_assetsplit` 实证 STOP**：`sku_fingerprint_md5` + `_verify_webclient_slot.js ⑥` 双门禁结构性卡死，可落地 = 0B；须放宽 5+ 门禁铁律 |
| 产物 | 逐字节等价单文件 | 逐字节等价单文件 | 多文件（违反部署形态裁决） |
| 与 §5.3 三项裁决 | ✅ 对齐「Rollup 保形拼接」 | ✅ 对齐「等价单文件」，但偏离已采纳的 Rollup | ❌ 违反「单文件部署」 |
| 结论 | **采用（阶段 1 影子验证）** | 备选/降级路径（若 Rollup 保形插件无法达 S1 等价则降级） | **否决**（除非主理人显式授权演化门禁，属另轮决策） |

> 阶段 1 的**验证目标**与选型解耦：无论 A/B，S1「md5 全等」是唯一硬闸门；未达等价前绝不动任何线上文件（P2-01 §4:210）。

#### 2.3.6 阶段 1 验收基准修正（**附录 C 补订，必须并入**）

⚠️ 因 `src/client` 构建输入已漂移 328,096B（V1.0 实测 324,098B；§1.5 / 附录 C），**§2.3.3 的 S1「影子产物与真源逐字节等价」须明确基准为「部署真源 `publish-client-v412/fhes-workspace.html`（1,795,816B / `63cee143…`，V1.1 G9-B 后值）」，⛔ 绝不以 `src/client` 三段为基准**。补三条硬约束：
- **S0′（新增前置断言）**：`assemble('src/client',household)` 产物与部署真源 `md5` 不等 ⇒ 显式记录漂移 328,096B（客户端；V1.0 实测 324,098B）/ 25,403B（顾问端；V1.0 实测 22,596B），**不判红灯、判「基线漂移已登记」**；影子门禁以部署真源为唯一比对基准。
- **S11（新增）**：⛔ **禁跑 `node _build.js` / `runBuild()` CLI**（`:236-249` 会用陈旧产物 `fs.writeFileSync` 覆盖 `fhes-workspace.html` / `fhes-personal.html` / `fhes-consultant-platform.html` 三个真源 → **真实回归**）；只允许 `require('./_build.js').assemble()` 纯函数只读对照（`:251` 保护已实测）。
- **S12（新增）**：阶段 0 须先由主理人裁决「漂移处置口径」——① 以部署真源为唯一影子基准、源码模块化另立（推荐，零改动）；或 ② 先反解回填 `src/client`（**会改本地源码文件**，虽零线上改动但超出本稿「只写 `docs/` + 隔离目录」边界，须单独授权）。未裁决前阶段 1 不启动（决策项 **D-I**）。

**影子对照全绿的定义随之修正**：S1–S12 全绿 = 「影子产物与**部署真源**逐字节等价 + 漂移已登记 + 未跑 `runBuild()` + 6 锁仍绿灯」；它证明的是「保形拼接链可用」，**不等于**「`src/client` 已与真源同源」——后者是阶段 2 之前的独立课题。

### 2.3.7 用 / 不用建议（补订后）

**用（阶段 0/1）**，理由：① 决策已定、前置已满足（V2.0:113）；② 产物只落 `docs/` + 隔离目录，可证明「零线上改动」；③ 影子对照全绿可为将来阶段 2 提供可信基线；④ 阶段 2/3 明确**不启动**（切部署源 / 退役 `_sync_all92.js` 风险高，V2.0:160）。
**附加前提**：阶段 0 必须先完成「漂移登记 + 基准裁决」（D-I），否则阶段 1 影子门禁必红。
**不用**：任何「顺手切部署源 / 顺手刷锁 / 顺手跑 `_sync_all92.js` / **顺手跑 `node _build.js`** / 顺手整跑发布闸」的动作。

---

## 3. 串行阶段划分与授权点（设计 → 实现 → QA → 部署 **各自独立授权**）

### 3.1 授权模型

```
S0 设计（本轮，已授权：只读取证 + 设计，零改动）
   ↓ 主理人评审本稿 → 裁决 §0.3 三冲突 + §5.3 决策项
S1 裁决（续轮已部分裁定）：✅ D-A 维持 D-3 / ✅ D-B 取顾问端（部署轮扩展为双端）/ ✅ D-I 部署真源基准 已裁定；D-C/D-J/D-K（relay 端点鉴权 + LLM 凭证 + `/api/ai` 鉴权）**已于部署轮随 G9 双端实现一并闭合**（见 §5.5）
   ↓ 仅当 S1 明确「授权实现」且指定项与端
S2 实现（另轮独立授权）：工程师按「权威对账底稿」动码；每项单独授权，禁止打包
   ↓ 实现自验 + 底稿落盘
S3 QA（另轮独立授权）：隔离子集变异 + 预检 + A/B 零退化 + 真红零假绿；零云写
   ↓ QA ALL_PASS 报告落盘
S4 部署（另轮当轮显式授权）：指定部署源 / 目标云 / 版本戳；一次授权一次部署
   ↓
S5 线上取证（随 S4 授权附带）：CDN 穿透逐字节 + /api/* 只读探针；零污染、自清理
```

> ⛔ **本稿落盘不产生 S1–S5 任何授权**。WaveA §0:13 / V2.0 §7:193 同源纪律：「工程师实现须等底稿落盘」「部署须当轮授权」。

### 3.2 串行阶段总表

| 阶段 | 名称 | 性质 | 授权点 | 允许的写 | 放行判据 |
|---|---|---|---|---|---|
| **S0** | Wave C 增量设计（本稿） | 只读取证 + 设计 | ✅ 已授权（本轮任务书） | `docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md` + 2 份 `.mermaid` | 主理人评审 |
| **S1** | 口径裁决 | 决策 | **另轮**：主理人裁定 D-A/D-B/D-C/D-D | 裁决记录（docs/日志） | 输出明确「用/不用 + 接入端 + 是否撤销 D-3」 |
| **S2-G10** | 阶段 0/1 影子实现 | **零线上改动**，仍需实现授权 | **另轮独立授权**（仅 G10） | `_work_wavec_shadow/` + `docs/` 影子报告 | S1–S10 全绿、6 锁仍 `24993339…` 绿灯（V1.1 G9 后值）、真源/副本 md5 未变 |
| **S2-G4** | （条件）运营级配置中心 | 双端 + relay 大改 | **另轮独立授权**，且须 S1 撤销 D-3 | 真源/副本/锁/门禁锚点 | 底稿落盘 + 四戳 V5.0.30 互锁 |
| **S2-G9** | 顾问端草稿位 + 客户端跨云代理（双端） | 双端 | ✅ **已授权并部署**（6QA9X+lrDReX，主理人当轮授权） | `app.js`+6 锁+3 副本 + 客户端 6 副本翻转 + relay v1.1.6（`/api/client-ai`+D-K 鉴权） | 6 锁 ZERO_REG 自指闭环收敛、3 副本 `cmp` 全等、4 门禁全绿；⚠️ 线上 AI 因 DeepSeek 402 降级 unavailable |
| **S3** | QA 独立验证 | 隔离子集、零云写 | **另轮独立授权** | 临时目录 + QA 报告 | 变异真红零假绿 + 预检全绿 + A/B 零退化 |
| **S4** | 部署 | 高危 | **另轮当轮显式授权**（每端每次单独） | 6QA9X / lrDReX | 部署源正确、版本戳、`node --check` |
| **S5** | 线上取证 | 只读 | 随 S4 附带 | 取证报告 | CDN 逐字节 MATCH=YES + `/api/*` 只读复核 |

### 3.3 每项独立授权点矩阵

| 项 | 设计 | 实现 | QA | 部署 | 备注 |
|---|---|---|---|---|---|
| G4 | ✅ 本稿 | ⛔ 未授权（且需先撤销 D-3） | ⛔ 未授权 | ⛔ 未授权 | 建议「不用」⇒ 三段均不启动 |
| G9 | ✅ 本稿 | ✅ **已授权并部署**（双端，主理人部署轮授权） | ✅ 隔离子集全绿（4 门禁） | ✅ 已部署（6QA9X+lrDReX） | 双端：方案 A 顾问端 lrDReX + 客户端经 relay `/api/client-ai` 跨云代理；✅ **23:38 主理人裁定正式放行 `RELEASED`**（以 AI_E2E 报告 §8 线上 PASS 为依据，D-J/D-K 已闭合，见 §11 V1.2 附记）；⛔ 页面内置按钮仍不通 |
| G10 阶段 0/1 | ✅ 本稿 | ⛔ 未授权（零线上改动但仍需授权） | ⛔ 未授权（影子对照由实现轮自验 + 独立 QA 复核） | **不适用**（阶段 2 才涉及，本轮不启动） | 唯一「无部署授权点」的项 |

---

## 4. 影响面矩阵

### 4.1 改动文件清单

| 类别 | 文件 | 本轮状态 |
|---|---|---|
| **本轮实际产出（仅 3 个）** | `docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md`、`docs/FHES_WaveC_class-diagram.mermaid`、`docs/FHES_WaveC_sequence-diagram.mermaid` | ✅ 新建（文档，非代码） |
| **G10 阶段 0/1 潜在写（隔离，非本轮）** | `_work_wavec_shadow/**`（模块片段、保形脚本、`fhes-workspace.shadow.html`、影子门禁脚本、临时 `relay-data.db`）、`docs/` 影子对照报告 | ⛔ 本轮不创建 |
| **G9 方案 A 潜在改动（条件，非本轮）** | `src/consultant/app.js`；`contract_points.json:54`；`_preflight_consultant_src.js:23`；`_verify_advisor_slot.js:79-82`；3 副本（`publish-consultant/`、`fhes-relay-svc/public/`、`publish-advisor/`）；条件性 `fhes-relay-svc/server.js:908-929` | ⛔ 本轮零改动 |
| **G9 方案 B 潜在改动（条件，非本轮）** | 客户端真源 + 6 副本 + 四戳 4 处 + `FHES_CHANGELOG` + 资产闸 + 跨云代理端点 + 6 锁/3 副本 | ⛔ 本轮零改动 |
| **G4 方案 B/C 潜在改动（条件，非本轮）** | 上述两类叠加 + 新配置域 + 门禁锚点 | ⛔ 本轮零改动 |
| ⛔ **绝不触碰** | `fhes-data.28a5157fbb2c.js`（`bd0d5f9e…`/353,088B）、`_sync_all92.js`（禁跑）、`fhes_release_gate.js`（禁整跑）、**`node _build.js` / `runBuild()` CLI（补订：会用陈旧产物覆盖 3 真源）**、`fhes-rx-shelf.*.js`（带 hash，N9 另轮）、`web-client/` 与 `publish-advisor/` 作部署源、云库 DDL/GRANT/REVOKE、Agent Mail ACTIVE 自动化 | ⛔ 铁律 |

### 4.2 铁律触发矩阵（按项 × 按端）

| 铁律 | G4 方案 A（推荐） | G4 方案 B/C | G9 方案 A（顾问端） | G9 方案 B（客户端） | G9 方案 C（relay+双端） | G10 阶段 0/1 |
|---|---|---|---|---|---|---|
| 客户端 **6 副本** 字节全等 + 纯 CRLF | ❌ 不触 | ✅ 触 | ❌ 不触 | ✅ 触 | ✅ 触 | ❌ 不触（只只读比对） |
| **四戳** V5.0.29→**V5.0.30** 互锁 | ❌ | ✅ | ❌ | ✅ | ✅ | ❌ |
| **资产闸** ≤1,850,000B（余量 58,182B） | ❌ | ✅ | ❌ | ✅ | ✅ | 只读断言 S4 |
| 顾问端 **3 副本** 逐字节全等 | ❌ | ✅（方案 C） | ✅ | ❌ | ✅ | ❌（只读 S6 保绿灯） |
| **6 锁** + ZERO_REG 自指闭环 | ❌ | ✅（方案 C） | ✅ | ❌ | ✅ | ❌（须保持当前 `24993339…` 绿灯态不变） |
| 改 `server.js` ⇒ 3 门禁最小必跑 | ❌ | ✅ | ❌（不改 relay） | ⚠️ 大概率 | ✅ | ❌ |
| 版本戳 `RELAY_VERSION` | ❌ | ✅ | ❌ | ⚠️ | ✅ | ❌ |
| 部署授权（6QA9X / lrDReX） | ❌ | 双端 | **lrDReX 一次** | 6QA9X + 跨云代理 | 双端 | ❌ 不适用 |
| 云库写 / DDL | ❌ | ⚠️ 配置集合 | ❌ | ⚠️ | ⚠️ | ❌ **零云写** |
| ⛔ 禁 `color:#94A3B8` / 禁改冻结资产 / 禁跑 `_sync_all92.js` / 禁整跑发布闸 | 全程遵守 | 全程遵守 | 全程遵守 | 全程遵守 | 全程遵守 | 全程遵守 |

### 4.3 门禁子集清单（验证纪律）

| 场景 | 必跑 | 受限 / 条件 | ⛔ 禁跑 |
|---|---|---|---|
| **G10 阶段 0/1**（影子对照） | `_preflight_local133.js` 静态子集、`_verify_online_v506.js` 静态子集、`fhes_sku_export.js --check <shadow>`、`_preflight_consultant_src.js` 双断言（只读模式）、`_verify_advisor_slot.js`（只读核验 6 锁绿灯）、`node --check`；**`require('./_build.js').assemble()` 纯函数只读对照（补订 S0′）** | vm 沙箱变异自检（隔离目录） | ⛔ `fhes_release_gate.js` 整跑、⛔ `_sync_all92.js`、⛔ **`node _build.js` / `runBuild()` CLI（会写 3 真源）**、⛔ 任何线上探针 |
| **改 `server.js`**（G9 方案 C / 客户端代理） | `_verify_p2_02_acq_relay.js`（**8799**）、`_verify_p1_04_notification.js`（**8801/8802**） | `_verify_relay_cloud.js`（**受限**）⚠️ 本轮实测其头部自述「校验 relay 云存储助手：upsert / append / load / 聚合 / **clear** 全链路往返（**真实 lrDReX 云库**）」⇒ **含真实云写**，必须以 `RELAY_CLOUD_ENABLED=false` 隔离 + 禁止 clear 路径 + 主理人知情，或仅跑纯函数子集 | ⛔ 整跑发布闸、⛔ 任何 `DELETE fhes_relay_events` |
| **改 `app.js`**（G9 方案 A / G4 方案 C） | `_preflight_consultant_src.js`（5/5）、`_verify_advisor_slot.js`（24/24 A23 零回归）、B2 回归脚本 `docs/_work_b2_test_rulecfgs.js` / `_work_b2_test_rulelog.js`（防 G4 配置链路回归） | 3 副本 `cmp` 三对、`md5sum`+`wc -c` | ⛔ 按 stale 注释刷锁 |
| **改客户端真源**（G9 方案 B / G4 方案 B） | `_preflight_local133.js`、`_verify_online_v506.js`（四戳⑱ / 资产闸）、`_verify_webclient_slot.js`（⑥ 槽位白名单）、`_verify_cloud_sep.js`、`fhes_sku_export.js --check`、6 副本 `cmp` 五对 | — | ⛔ 整跑发布闸、⛔ `_sync_all92.js` |
| **通用放行替代链** | 「隔离子集变异 + 预检 + **A/B 零退化** + CDN 逐字节取证」 | `RELAY_CLOUD_ENABLED=false` 保零云写 | ⛔ `fhes_release_gate.js`（`:14/:20/:58` 无条件 `execSync`，18 契约点，含真实云写 + 整表删） |
| **⛔ 明确排除（补订，QA 报告 §3.4.2 同源）** | — | `_verify_deadcode.js` / `_check_dom_nesting.js` **不得纳入影子对照门禁子集**：本轮实测 `_verify_deadcode.js`（3,100B / `29c4b218…`）头部 `var CLI='src/client/app.js';` + `readFileSync('src/client/index.html')` ⇒ **面向 11-03 陈旧分叉**，非部署真源门禁；`docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md` §3.4.2 :156 已以「面向旧 `src/client/app.js` / 旧 tab 缺陷分析，非本轮真源门禁」为由排除。纳入会产生与漂移同源的**假红灯** | — |

### 4.4 CDN 逐字节取证方案（部署后，随 S4 授权）

| 目标 | 入口 | 期望 | 判据 |
|---|---|---|---|
| 顾问端 lrDReX | `GET https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY`；`/?sharecode=…&cb=<ts>`；`/index.html?sharecode=…&cb=<ts>` | 200 / 与本地 3 副本**逐字节全等**（md5 + `wc -c`） | MATCH=YES；`CRLF` 计数相等 / bareLF=0；功能命中串计数（如 `genCandidateExplanation` 定义+调用） |
| 客户端 6QA9X | `GET https://xunyibao-family-health.app.workbuddy.host/` + `/family.html` + `/index.html`（均带 `?sharecode=VKBTMFSNEY`） | 200 / 与本地 6 副本逐字节全等 | MATCH=YES；⚠️ **WaveB §4.2 实测当前 6QA9X 全入口 403「链接不完整」＝网关分享链接状态变化**，属另轮待办，本轮**不擅自重部署、不改域判断、不改 `.genie`**；取证前须先确认网关状态 |
| relay `/api/*` | `/api/health`、`/api/email_queue?status=failed`、`/api/productcode/redeem`（空 body 探测）等，**一律带 sharecode** | 200 / 路由在线 / 零核销零消耗 | 探针零真实写云库、零产品码消耗、零真源 `relay-data.db` 污染、自清理 |
| 指纹口径 | 一律 `md5sum` + `wc -c`（二进制 Buffer） | — | ⛔ 禁 Python 文本模式 `len(s)`（WaveB §1 :48 硬约束：CRLF 折叠 + 中文多字节可致 253,759B 级假红灯） |

### 4.5 零云写策略（本轮 + 将来实现轮共用）

1. **本轮**：全部命令为只读取证（`md5sum` / `wc -c` / `tr` / `grep` / `sed` / `Read` / `ls`），**零 HTTP 写、零云 SDK 调用、零 DDL**。
2. **隔离**：`RELAY_CLOUD_ENABLED=false`（`server.js:33` 开关）+ 临时目录独立 `relay-data.db`（仿 WaveA §3:123、§6:165）；`_verify_relay_cloud.js` 的 `clear` / 真实 lrDReX 往返路径禁用。
3. **云库红线**：⛔ 不裸 `REVOKE anon`、不裸改 DDL —— `fhes_relay_store` 是多集合 KV 总表，表级 RLS 无法只收 `fid_*`；`fid_*` / 云备份 / T94 / P2-02 / `email_queue` 全依赖 anon 写，裸改会断链并可能触发 **ACTIVE 的 Agent Mail（每小时 `FREQ=HOURLY;INTERVAL=1`）真实外发**（V2.0 §3.2 :86）。
4. **配置/AI 不新增云集合**：G4 方案 A 与 G9 方案 A 均复用既有 `submit` / `/api/ai` 通道，零新表、零新端点。
5. **探针自清理**：任何测试产生的本地残值（如 WaveA §7.3 的 inert 角色码）标注留痕，不写真源 db、不删生产数据。

### 4.6 部署源与双云映射（复核）

| 端 | 部署源 | 目标云 | 访问 |
|---|---|---|---|
| 客户端 | `publish-personal/` | **6QA9X**（`xunyibao-family-health.app.workbuddy.host`） | `?sharecode=VKBTMFSNEY` |
| relay / 顾问 | `fhes-relay-svc/`（http-service，`server.js` 服务 `public/index.html`） | **lrDReX**（`xunyibao-advisor-workbench.app.workbuddy.host`） | `?sharecode=VKBTMFSNEY` |
| ⛔ 禁 | `web-client/`（stub）、`publish-advisor/`（纯静态） | — | — |

---

## 5. 风险、回滚路径、另轮单独决策项

### 5.1 风险登记册

| ID | 风险 | 等级 | 证据 | 缓解 |
|---|---|---|---|---|
| **R-1** | **G4 重复立项 / 违反 D-3** | 高 | V2.0 §5:148 / §6:182 / §6.1:187 已销项；本轮又列 Wave C 项 | 本稿「不用」建议 + 呈主理人裁决 D-A；未撤销前零改动 |
| **R-2** | **G9 接入端口径差**导致按错误端实施（刷错锁 / 触错副本） | 高 | C-2；顾问端 6 锁+3 副本 vs 客户端 6 副本+四戳+资产闸 | S1 裁决 D-B 前禁止动码；本稿双方案成本对比 |
| **R-3** | **双云隔离**：客户端直调 lrDReX `/api/ai` 违反「两云不可直读」 | 高 | `fhesCloud()` :15790-15791 仅 6QA9X；relay :16 在 lrDReX | 方案 A 顾问端同源；客户端方案须显式批准新增跨云代理（架构级变更） |
| **R-AI-3** | relay `/api/ai` **零鉴权 + CORS `*`**（`:401-402`、`:908` 不在 `:478/:525/:592/:802/:835` 任一鉴权分支），`LLM_KEY` 代理能力暴露 | 高 | 本轮实测 | 方案 A 不改 relay ⇒ 登记为另轮决策 D-C；若上线须补 `checkNotifyAuth` / `verifyUserSession` + 限流 + prompt 白名单，并跑 3 门禁 |
| **R-AI-4** | `LLM_KEY` 未配置 ⇒ 端点恒 `{unavailable:true}`；**V1.1 实测 DeepSeek 账户 402 余额不足** ⇒ relay 仍优雅降级 `{unavailable:true, text:'AI 返回为空'}`，线上功能暂不可用 | 中 | `server.js:909-910` + `:954-959`/`:986-991` 实测；真实 DeepSeek 探针回执 402 | 部署授权轮单独确认 env/账户余额；前端必须对 `unavailable` 优雅降级（已验证：非崩溃、非空响应）；⚠️ 待充值后恢复，无需改码 |
| **R-AI-5** | 合规红线：AI 直接定级/诊断、无命中证据、高敏感项无「参考解读」标签 | 高 | 就绪度评估 §4.4.3 :159-161 | 契约强制 `sensitive` + `evidence[]` + `src:'ai'` 草稿态 + 顾问审核后才定稿；⛔ 不直接写 `c.advisor_note` 定稿 |
| **R-4** | **资产闸余量仅 54,184B**（V1.1 G9-B 后）；客户端新增 UI/状态机易越闸 | 中 | 实测 1,795,816 / 1,850,000 | 方案 A 不触客户端；若客户端方案，保形零胶水 + S4 断言 |
| **R-5** | **6 锁 ZERO_REG 自指闭环**漏刷新 ⇒ A23 必红 | 中 | `_verify_advisor_slot.js:79-82`；B2 底稿 §5 :79 | 严格「先改 cp.json → 算新 md5/字节 → 回写 :82」；旧值零残留检查 |
| **R-6** | **G10 阶段 0 照抄 stale 基线**（附录 B 为 11-10 旧值）⇒ 影子对照假红 | 高 | §1.5 实测对比 | 阶段 0 第一动作重取真值（§2.3.3） |
| **R-7** | 保形拼接击穿 `sku_fingerprint_md5` / 顶层即时引用 TDZ | 中 | P2-01 §5.1 R1/R2；`_work_assetsplit` STOP 实证 | S7 `fhes_sku_export.js --check` + S9 全局时序断言 + 切分点只取函数/块级边界（先 `t87/`） |
| **R-8** | 整跑 `fhes_release_gate.js` → 真实云写 + `DELETE fhes_relay_events` 抹 P2-02 归因史 | 高 | 实测 `:14/:20/:58` 无条件 `execSync` + 18 契约点；task 铁律 | ⛔ 禁整跑；用「隔离子集 + 预检 + A/B 零退化 + CDN 取证」替代 |
| **R-9** | 裸 `REVOKE anon` / 裸改 DDL 断链 + 触发 Agent Mail 真实外发 | 高 | V2.0 §3.2 :86；`fhes_relay_store` 多集合 KV | 零云写策略（§4.5）；云库收紧属 N1 独立课题，另轮 |
| **R-10** | 6QA9X 当前全入口 **403「链接不完整」** | 中 | WaveB §4.2 实测 | 另轮授权定位网关状态；本轮不重部署、不改域判断、不改 `.genie` |
| **R-11** | 历史文档 stale（P2-01 附录 B、B2 底稿基线、`_verify:77` 注释等） | 中 | 多处 | 按 N8「不批量重写历史文档」，只在本稿标注 + 阶段 0 重取真值 |
| **R-12** | Q-03 编号复用误引「不改代码」结论 | 低 | C-3 | 引用带出处前缀 |
| **R-13**（补订） | **G10 构建输入与部署真源漂移 328,096B**（V1.1 G9-B 后：1,795,816B − 1,467,720B）⇒ 阶段 1「逐字节等价」前提不成立、影子门禁必红 | **高** | 本轮独立复现 `assemble()`：1,467,720B/`80ffb62f…` vs 1,795,816B/`63cee143…`（V1.1 G9-B 后真源）；`src/client` mtime 全 11-03、V5.0 命中 0 | S0′ 登记漂移（不判红）+ 影子基准改为部署真源 + 决策项 D-I 先裁决 |
| **R-14**（补订） | **误跑 `node _build.js` / `runBuild()`** → `fs.writeFileSync` 用陈旧产物覆盖 3 个真源（`fhes-workspace.html` / `fhes-personal.html` / `fhes-consultant-platform.html`）＝真实回归 | **高** | `_build.js:236-249`（`TARGETS` :15-18 定义 3 个 out）；`:251` 仅保护 `require` 路径 | S11 ⛔ 禁跑 CLI，只允许 `require().assemble()` 纯函数；阶段 0/1 前后比对 3 真源 md5 |
| **R-15**（补订） | 误把 `src/client/app.js:3768` 陈旧 `fetch(API_BASE+'/api/ai')` 当作「前端已有接入」而复活 | 中 | 本轮实测：陈旧源码有、部署真源 0 命中 | §2.2.3「明确不做」+ PRD R-G9-4 |
| **R-16**（补订） | **G9 两个 P0 硬前置未闭合即动码**：`LLM_KEY` 无文件兜底（线上恒 unavailable）+ `/api/ai` 无鉴权 | **高** | `server.js:909` vs `:252-260 loadNotifySecret()` 范式；`:908` 不在任何鉴权分支 | §2.2.3-bis：未闭合前不得动码；随 N1 凭证迁移轮统一解决；凭证来源主理人拍板 |

### 5.2 回滚路径（按项）

| 项 | 回滚对象 | 回滚动作 | 前置备份 |
|---|---|---|---|
| G4 方案 A | 无（零改动） | 无需回滚 | — |
| G9 方案 A | `app.js` + 6 锁 4 文件 + 3 副本 | ① 从 `_bak_wavec_g9_<ts>/` 还原 `app.js` 与 3 副本；② 按锁协议**反向**重算（`cp.json` 先还原 → 算 md5 → 回写 `_verify:82`）；③ 若已部署，lrDReX 用上一版 `fhes-relay-svc/` 快照覆盖 redeploy（须另轮授权），CDN 复证回当前好态 `24993339…`/960,447B（V1.1 双端） | 改动前 `md5sum`+`wc -c` 全表 + 文件级 `.bak`（仿 `_bak_b2_rulecfg_20261110/`） |
| G9 方案 B/C | 客户端真源 + 6 副本 + 四戳 + 资产闸 + 6 锁/3 副本 + `server.js` | 真源与 6 副本整体还原至 `63cee143…`/1,795,816B/V5.0.29；四戳回退同号；`server.js` 回 `c702b2e7…`/76,435B/**v1.1.6**；两云分别 redeploy 上一版 | 同上 + `.genie` 不动 |
| G9 条件性 relay 改动 | `server.js` 单文件 | 还原该文件 → `node --check` → 3 门禁复跑 → 零顾问端/客户端影响（WaveA §4:149 同构） | `git diff` / 备份副本 |
| G10 阶段 0/1 | 隔离目录 + docs 报告 | **直接删除 `_work_wavec_shadow/`**（不落真源、零污染）；影子报告保留作证据 | 真源/副本/锁 md5 前后对照（证明未变） |
| 通用 | 云库 | **零云写 ⇒ 无云回滚需求**；万一误写，`fhes_relay_events` 无整表恢复能力（故 R-8 严禁整跑发布闸） | ⛔ 不依赖「先删后补」 |

### 5.3 必须另轮单独决策项（呈主理人）

| ID | 决策项 | 选项 | 本稿建议 | 依据 |
|---|---|---|---|---|
| **D-A** | **是否撤销 D-3、重立 G4 运营级配置中心实现轮？** | ① 维持 D-3（G4 保持销项）② 撤销并重走新需求 SOP | **① 维持**（✅ 2026-11-12 续轮裁定：维持 D-3 销项，不重复立项）；若选②须同步修订 V2.0 §5/§6/§7 与 WaveB 底稿 | §0.3 C-1、§2.1.2 |
| **D-B** | **G9 接入端** | ① 顾问端 `advisor_note` 草稿位（6 锁+3 副本）② 客户端报告层（6 副本+四戳+资产闸+跨云代理）③ relay 结构化端点+双端 | **①+② 双端（✅ 部署轮扩展裁定：顾问端草稿位 + 客户端经 relay `/api/client-ai` 跨云代理；两 P0 前置已随 G9 实现轮闭合）** | §2.2.1–2.2.4 / §5.5 |
| **D-C** | **relay `/api/ai` 是否补鉴权/限流/结构化输出？** | ① 本轮不动（登记风险）② 随 G9 实现轮补 | **① 不动**（保持 `server.js` 指纹、免 3 门禁）；若选②则 `server.js` 改动 + 3 门禁 + 另轮授权 | R-AI-3 |
| **D-D** | **是否启动任何实现轮**（G10 阶段 0/1 / G9 / G4） | 逐项单独授权 | 本轮**一律不启动**；建议先 G10（零改动） | §3 授权模型 |
| **D-E** | **N9 带 hash 冻结资产「折扣」文案** | 换文件名 / 改 `?v=` + 全套门禁 / 保持 | **另轮单独决策，绝不并入本波**：`fhes-rx-shelf.7c4e1a9b3f2d.js:346-347`（M2「轻干预折扣」/M3「专项折扣」）带 hash 且已带 `?v=36d86c1f`，按缓存契约改内容必须换名或改查询串，并触发资产闸/四戳/6 副本全套门禁 | V2.0 §5:166/:172、WaveB §6:165；本轮实测 :346-347 确认仍在 |
| **D-F** | **6QA9X 403「链接不完整」恢复** | 另轮授权 → 穿透 CDN 多入口 + 缓存头 + sharecode 有效性只读取证 → 定位报告 → 再谈恢复 | 本轮不擅自重部署 | WaveB §6 裁决 #2 |
| **D-G** | **G10 阶段 2/3**（切部署源 / 退役 `_sync_all92.js`） | 暂不启动 | **暂不启动** | V2.0:160、P2-01 §4:213-222 |
| **D-H** | ~~Wave C PRD 口径对齐~~ | — | ✅ **已闭合**：PRD `docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md` 已落盘，三项结论与本稿一致；其两项新发现已复现并补订为附录 C | §0.3 / 附录 C |
| **D-I**（补订） | **G10 阶段 0 漂移处置口径** | ① **以部署真源为唯一影子基准、源码模块化另立**（推荐，零改动）② 先反解回填 `src/client`（会**改本地源码文件**，须单独授权） | **① 推荐**（✅ 2026-11-12 续轮裁定：以部署真源为唯一影子基准、零改动 `src/client`，禁跑 `_build.js` CLI）；裁定后阶段 1 可启动 | §1.5 / §2.3.6 / 附录 C |
| **D-J**（补订） | **G9 `LLM_KEY` 凭证来源** ✅ **已闭合（V1.1）** | ① 平台免密钥能力 ② `relay_llm_key` 文件兜底（仿 `loadNotifySecret()`）③ 暂不接入 | **② 已落地**：`loadLlmKey()` 读 `relay_llm_key`（deepseek-chat / `https://api.deepseek.com/v1/chat/completions`）；⚠️ 实测账户 402 余额不足致 AI 暂降级（待充值） | §2.2.3-bis / §5.5 |
| **D-K**（补订） | **`/api/ai*` 鉴权** ✅ **已闭合（V1.1）** | ① 随 N1 同轮 ② G9 轮单独补 ③ 登记风险不动 | **G9 轮已补**：`/api/ai` + 新增 `/api/client-ai` 均加 `verifyUserSession`（D-K 守卫），无 token → 401；⛔ 密钥不进纯前端。**✅ 23:38 升级为线上实证级闭合**：`server.js:306` 补 `Origin` 后同一真实 JWT 由 401 转 200（本地 A/B `FIX_PROVED_TRUE_GREEN` + 线上正向 200 / 负向 401 双证），见 §11 | §2.2.3-bis / §5.5 / §11 |

### 5.4 Anything UNCLEAR / 本稿所作假设

1. ~~**Wave C PRD 尚未落盘**~~ → ✅ **已闭合（补订）**：`docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md`（**V1.0**，⛔ 按 C.7 约定不锁指纹）已落盘并完成对账，三项「用/不用」结论与本稿一致；PRD 的两项新发现（构建输入漂移、G9 两硬前置）经本轮独立复现后补订为附录 C，D-H 销项。另 `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`（PASS，静态证据；同样只引路径与章节）亦已落盘 ⇒ V2.0 §7 裁决 #3「先补 QA 底稿再启 Wave C 设计」的前置**已满足、无需豁免**。⚠️ 但该 PASS 边界为「只读取证 + 本地隔离（vm 沙箱）」，报告 §5 自列三项残留（未做真实线上/浏览器 E2E、真实云写类门禁按禁令未跑、③-P2-3 relay 端点服务端行为未实跑）⇒ **不等于线上验证 / 放行 / 部署授权**；本稿 §3 各部署授权点不因此前置闭环而豁免。
2. **G9 的 `metricResult` / `evidence[]` 数据源未定义**：就绪度评估 §4.4.1 差距②「无语料库 schema」仍在；本稿假设 MVP 只挂载**既有结构化字段**（问卷/打卡/报告）作为证据源、不训练、不新建语料表。真实字段清单须在实现轮由 PM/Arch 出「权威对账底稿」补齐。
3. **`candidateScore` 的计算口径未定**：relay `/api/ai` 只回自由文本，`candidateScore` 由前端本地派生还是服务端结构化返回，取决于 D-B/D-C；本稿不臆定算法。
4. **`LLM_KEY` 线上是否已注入不可只读验证** → ✅ **V1.1 已验证**：`loadLlmKey()` 读 `relay_llm_key` 落地；真实 DeepSeek 探针实测 **402 Insufficient Balance**（key 有效、账户无额度）→ relay 优雅降级 `{unavailable:true, text:'AI 返回为空'}`，线上 AI 文本生成暂不可用，待账户充值恢复（非代码缺陷）。
5. **6QA9X 当前 403 的具体网关成因未查**（WaveB 已定性「非应用回归」）；本轮不擅自定位。
6. **P2-01 §5.3 决策点③「门禁刷新协议是否授权自动化」仍未闭合**；本稿阶段 0/1 不触及锁刷新，故不依赖该裁决。
7. ~~**阶段 0/1 的「影子对照」是否需独立 QA 报告**~~ → ✅ **前置已闭环（补订）**：V2.0 §7 裁决 #3 要求的「阶段 C 相位 3 独立 QA 底稿」已由 `wavec-qa-p3` 落盘（`docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`，PASS）。该报告 §3.4.2 明确把 `_verify_deadcode.js` / `_check_dom_nesting.js` **排除**出门禁子集（理由「面向旧 `src/client/app.js` 陈旧分叉分析，非本轮真源门禁」），并以**部署真源**为逐字节基准（6 副本 `cmp -s`）、未跑 `_build.js`/`runBuild()` ⇒ 与本稿附录 C.2 的漂移实证**同源互证**，为「影子门禁基准锁部署真源 + 排除面向 `src/client` 的门禁」提供**第二份独立底稿背书**（详见附录 C.6）。⚠️ 仍不改变「PASS 仅为本地隔离子集级」的限定。

---

## 5.5 V1.1 实施订正（G9 双端落地 · 已部署 · 2026-11-12 续轮）

> 本稿 V1.0 原为「只读取证 + 增量架构设计，零实现、零部署」。其后主理人于**独立授权部署轮**将 G9 由「仅顾问端 `advisor_note` 草稿位」**扩展为双端落地并部署**。本节能则见 PRD §7（权威现状订正）。核心事实（代码为权威源，二进制 `md5sum`+`wc -c` 实测）：

### 5.5.1 实现事实（上线态）

| 面 | 真码坐标 | 实现 | 状态 |
|---|---|---|---|
| 顾问端 AI 草稿位 | `src/consultant/app.js:10400`「AI 生成候选解释」+ `genCandidateExplanation()` + `copyDraftToNote()` + 草稿渲染 | 调 `POST /api/ai`，写 `c.advisor_note_draft` 草稿位，`src:'ai'`+「参考解读」标签；审核后采纳定稿 | ✅ 已上线（lrDReX） |
| 客户端跨云代理 | 6 副本 `AI_LLM_ON=true` + 「AI 智能解读」按钮 + `fhesAiRequest()`（带 `x-fhes-user-token`，经 `_relayUrl(sharecode=VKBTMFSNEY)`） | 调 relay `/api/client-ai`，**不破两云隔离铁律** | ✅ 已上线（6QA9X） |
| relay 端点 | v1.1.6：`/api/ai`（`:935–962`）+ **新增 `/api/client-ai`**（`:967–994`） | 同构 LLM 调用 + `clientJwtFromReq` + `verifyUserSession`（D-K 守卫） | ✅ 已上线（lrDReX） |
| LLM 凭证 | `loadLlmKey()`（`:263–269`）`relay_llm_key` 文件兜底（仿 `loadNotifySecret()`） | `relay_llm_key`=35B、`relay_llm_url`=`https://api.deepseek.com/v1/chat/completions`、`relay_llm_model`=`deepseek-chat` | ✅ R-G9-1 已闭合 |
| 鉴权 | 两 `/api/ai*` 均 `verifyUserSession` | 无 token/非法会话 → 401（实测无 token 均 401） | ✅ R-G9-2 已闭合 |

### 5.5.2 门禁 / 部署 / 指纹（全绿，V1.1）

- 6 锁 ZERO_REG 自指闭环：`contract_points.json:54`/`_preflight_consultant_src.js:23`=`24993339…`；`_verify_advisor_slot.js:79–82`=`app.js 899543 f5cd89fe…`/`publish-consultant 960447 24993339…`/`relay public/index.html 960447 24993339…`/`cp.json 9834 384fe9ed…`。
- 四戳 **V5.0.29 未动号**（客户端字节 +3,998B → 1,795,816B，资产闸余量 54,184B）；顾问端 3 副本 `24993339…`/960,447B 逐字节全等；客户端 6 副本 `63cee143…`/1,795,816B 逐字节全等。
- 四门禁全绿：preflight_consultant 5/5、verify_advisor_slot 24/24、preflight_local133 68/68、verify_webclient_slot 26/26。
- 部署：6QA9X（`publish-personal/`→`wbapp_6QA9X2U5Kqo9y3DJ62Ehxf`，`?sharecode=KZGFZR2XWI`，实测 200/1,795,816B 含 G9-B 标记）+ lrDReX（`fhes-relay-svc/`→`wbapp_lrDReXkYidh0zgWetbmYVG`，v1.1.6，`?sharecode=VKBTMFSNEY`，`/api/health` 200 cloud=on、两 `/api/ai*` 无 token 均 401）。

### 5.5.3 ⚠️ 真实会话复验：DeepSeek 402 余额不足（线上 AI 暂降级）

> ⛔ **本节为 V1.1 时点历史取证，结论已 stale**：主理人充值后 402 解除、`AI_E2E_取证报告_V1.0` §8 取得线上 PASS，23:38 裁定 G9 AI 链路**正式放行**、D-J / D-K **已闭合**（见 **§11 V1.2 附记**）。以下正文按「历史行不重写」原则**原样保留**。

- **复验方法**：用部署同款 `relay_llm_key` 经 `fetch` 直连 `https://api.deepseek.com/v1/chat/completions`（deepseek-chat）实测。
- **结果**：`HTTP 402 Insufficient Balance`（request_id 见探针回执）—— key 有效、账户无信用额度。
- **relay 行为（已核 `server.js:954–959`/`:986–991`）**：402 响应体 `{"error":...}` → `r.json()` 解析成功但 `j.choices` 空 → `txt` undefined → 发 `200 { unavailable:true, text:'AI 返回为空' }`。
- **用户可见**：点击「AI 生成候选解释」/「AI 智能解读」→ 显示 unavailable 降级文案（**非崩溃、非空响应**），与 R-AI-4 优雅降级一致。
- **结论**：G9 代码链路**端到端正确且已部署**；当前**唯一阻断是 DeepSeek 账户余额**（外部计费），非代码/鉴权/部署缺陷。充值后无需改码即可恢复文本生成。
- **行动项（另轮）**：① 主理人充值 DeepSeek 账户或于 `relay_llm_key`/`relay_llm_url` 切换可用 key；② 恢复后补一次真实会话冒烟（带合法 JWT 调 `/api/client-ai` 验证文本返回）。

### 5.5.4 口径订正汇总（V1.0 → V1.1）

| V1.0 口径（待授权） | V1.1 口径（已落地） |
|---|---|
| G9「仅顾问端草稿位，不碰客户端」 | 双端：顾问端写草稿位 + 客户端经 relay `/api/client-ai` 跨云代理 |
| R-G9-1/2「未闭合 P0 前置，不得动码」 | 均已闭合（文件兜底 + D-K 鉴权），G9 已部署 |
| R-G9-4「不碰客户端 6 副本 / 四戳 / 资产闸」 | superseded：客户端 6 副本已翻转（四戳仍 V5.0.29、资产闸余 54,184B） |
| 客户端 `2935af18…` / 顾问端 `708acc6c…`·`e9d8d203…` / relay `c10c4a46…`·v1.1.4 | 客户端 `63cee143…` / 顾问端 `f5cd89fe…`·`24993339…` / relay `c702b2e7…`·**v1.1.6** |
| D-B「取顾问端」/ D-J·D-K「待实现轮」 | D-B 扩展双端；D-J·D-K 随 G9 实现轮闭合 |

---

## 6. Architect 标准视图（附录，与主文档同一交付物）

### 6.1 实现思路（Implementation Approach）

- **核心技术难点**：① 单文件 1.79MB 客户端在「6 副本字节全等 + 纯 CRLF + 四戳互锁 + 资产闸 58KB 余量」下的**零回归改动**；② 两云隔离下唯一写通道（relay）与前端读路径的耦合；③ 6 锁 ZERO_REG 自指闭环的一次收敛；④ 历史文档 stale 与裁决冲突（D-3）导致的「重复立项」风险。
- **框架/库选型**：本项目为**既有原生单文件 HTML/JS + Node http-service**，⛔ **不引入任何新运行时依赖**。G10 阶段 1 若采用 Rollup，仅作**隔离目录内的构建期工具**（`generateBundle` 保形拼接，禁用 treeshake/minify/注释剥离/CRLF 改写），不进入部署产物；降级路径为扩展既有 `_build.js` 纯字符串拼接（零新工具链）。G9 不引入模型 SDK（复用 relay `fetch` + `LLM_*` env）。
- **架构模式**：分层「源码层（模块化，可维护）→ 保形构建层 → 等价单文件产物层 → 6/3 副本发布层 → 双云隔离层」；配置/AI 走「submit 式 KV 通道 + `GET /api/all` 轮询生效」的既有模式（方案 B），不新增端点族。
- **设计原则**：最简（方案 A 均取零/最小改动）、模块松耦合（影子产物与真源物理隔离）、可测试（每断言可 `md5sum`/`cmp` 独立复跑，变异真红零假绿）。

### 6.2 数据结构与接口（classDiagram，另存 `docs/FHES_WaveC_class-diagram.mermaid`）

```mermaid
classDiagram
    class AlgoConfigRecord {
        +string id
        +string kind
        +object cfg
        +number ver
        +number at
        +string who
    }
    class AlgoOverride {
        +string module
        +string content
        +number version
        +string operator
        +number updated_at
        +bool deleted
    }
    class ClientConfigRuntime {
        +string ALGO_CKEY
        +string ALGO_SEG_CKEY
        +string ALGO_MEM_CKEY
        +object ALGO_G
        +object CFG
        +algoApply(cfg) void
        +algoSetGlobal(cfg) object
        +algoSetTables(segCfg, memCfg) void
        +algoEnsure() void
        +globalSync() Promise
    }
    class AdvisorConfigService {
        +string ALGO_KEY
        +algoSave() bool
        +algoSaveTo(key, cfg, msg, fromTxt) bool
        +algoSaveAs(target) bool
        +ruleCfgSummary(cfg) string
        +writeRuleLog(entry) void
        +dataOvList() Promise
        +dataOvUpsert(m, content) Promise
        +dataOvRollback(m, hid) Promise
    }
    class RelayServer {
        +string RELAY_VERSION
        +bool CLOUD_ENABLED
        +handleSubmit(id, body) void
        +handleOverride(action, module) object
        +handleAi(text, history) object
        +verifyUserSession(req) Promise
        +checkNotifyAuth(req) bool
        +pUpsert(coll, key, row) void
    }
    class AiCandidateExplanation {
        +object metricResult
        +array evidence
        +string candidateText
        +number candidateScore
        +bool sensitive
        +string src
        +generate(metricResult, evidence) object
        +toDraft(advisorNote) void
    }
    class AdvisorNoteField {
        +string text
        +string src
        +render() string
        +saveFromTextarea(value) void
    }
    class ShadowBaseline {
        +string clientMd5
        +number clientBytes
        +string versionStamp
        +number assetCap
        +number assetMargin
        +string appJsMd5
        +string consMd5
        +string cpJsonMd5
        +capture() void
    }
    class ShadowBuild {
        +string srcDir
        +string outFile
        +concatPreservingBytes(parts) string
        +assertCRLF() bool
        +build() string
    }
    class ShadowGate {
        +S1_byteEqual() bool
        +S2_sixCopiesEqual() bool
        +S3_pureCRLF() bool
        +S4_assetCap() bool
        +S5_versionStamps() bool
        +S6_sixLocksGreen() bool
        +S7_skuFingerprint() bool
        +S8_anchorSubset() bool
        +S9_topLevelOrder() bool
        +S10_mutationRed() bool
        +runAll() bool
    }
    class LockRegistry {
        +string cpJson54
        +string preflight23
        +string verify79
        +string verify80
        +string verify81
        +string verify82
        +refreshAll(newAppJsMd5, newConsMd5) void
    }
    class DeployTarget {
        +string clientSource
        +string clientCloud
        +string relaySource
        +string relayCloud
        +string sharecode
        +cdnByteProof(url) bool
    }

    AlgoConfigRecord "1" --> "*" AlgoOverride : versioned by /api/override
    AdvisorConfigService ..> AlgoConfigRecord : POST /api/submit/FHES_ALGO_CFG
    AdvisorConfigService ..> AlgoOverride : GET/POST /api/override
    RelayServer ..> AlgoConfigRecord : merge + persist (SQLite primary)
    RelayServer ..> AlgoOverride : upsert/rollback/reset/hist
    ClientConfigRuntime ..> RelayServer : GET /api/all (poll ~2.5s)
    ClientConfigRuntime ..> AlgoConfigRecord : reads submits.*.cfg
    AiCandidateExplanation ..> RelayServer : POST /api/ai (generic chat)
    AiCandidateExplanation ..> AdvisorNoteField : writes DRAFT only (src=ai)
    AdvisorNoteField ..> AiCandidateExplanation : human review then finalize
    ShadowBuild ..> ShadowBaseline : reads current truth
    ShadowGate ..> ShadowBuild : validates S1-S10
    ShadowGate ..> LockRegistry : asserts green (no refresh)
    ShadowGate ..> DeployTarget : no write in phase 0/1
    LockRegistry ..> DeployTarget : 3 copies byte-equal on impl phase
```

### 6.3 程序调用流（sequenceDiagram，另存 `docs/FHES_WaveC_sequence-diagram.mermaid`）

```mermaid
sequenceDiagram
    autonumber
    actor OP as 顾问(Advisor)
    actor CLI as 客户端(6QA9X)
    actor ENG as 工程师(实现轮/另轮授权)
    participant APP as src/consultant/app.js
    participant RELAY as fhes-relay-svc/server.js
    participant DB as relay-data.db + 可选云镜像
    participant HTML as publish-client-v412/fhes-workspace.html
    participant LOCKS as 6锁(cp.json/preflight/verify)
    participant SHADOW as _work_wavec_shadow/(隔离)
    participant GATE as 影子对照门禁 S1-S10
    participant CDN as CDN 逐字节取证

    Note over OP,DB: G4 算法参数热更（现状已闭环，本轮零改动）
    OP->>APP: 算法配置页修改 tempW=0.30 / 选择另存目标
    APP->>APP: algoSave(): ruleCfgSummary(_ruleFrom) 快照
    APP->>RELAY: POST /api/submit/FHES_ALGO_CFG {id,kind,cfg,ver,at}
    RELAY->>DB: merge + pUpsert (哑 KV)
    APP->>APP: writeRuleLog({who,at,key,from→to})
    OP->>APP: 可选 另存分群/个体 (algoSaveAs)
    APP->>RELAY: POST /api/submit/FHES_ALGO_SEG | FHES_ALGO_MEM
    loop globalSync 每 ~2.5s
        CLI->>HTML: 触发 globalSync (:18533)
        HTML->>RELAY: GET /api/all
        RELAY-->>HTML: db.submits.FHES_ALGO_CFG.cfg (+SEG/MEM)
        HTML->>HTML: algoApply + algoSetGlobal + algoSetTables (:18540, :818-822)
    end
    Note over HTML: 通道失败 → 回落 CFG.tempW=0.25 (:21970)

    Note over OP,CDN: G9 AI 候选解释（方案A 设计，仅另轮授权后实现）
    OP->>APP: 点击「生成候选解释」(advNoteTa :10514 旁)
    APP->>APP: genCandidateExplanation(metricResult, evidence[]) 本地组 prompt
    APP->>RELAY: POST /api/ai {text, history}
    RELAY->>RELAY: LLM_KEY 缺失? → {unavailable:true}
    RELAY-->>APP: {text} | {unavailable}
    APP->>APP: 包成 {candidateText,candidateScore,evidence[],sensitive,src:'ai'}
    APP->>APP: 仅写入「草稿预览区」(sensitive→强制参考解读标签)
    OP->>APP: 审核/改写 → 采用为草稿
    APP->>APP: c.advisor_note = 草稿 (:10522)，顾问定稿
    Note over ENG,LOCKS: 改 app.js 必触 6 锁 + 3 副本（顺序硬约束）
    ENG->>APP: 实现轮改码 (另轮授权)
    ENG->>LOCKS: ① 先改 cp.json:54
    ENG->>LOCKS: ② 实时算新 md5/字节
    ENG->>LOCKS: ③ 回写 _verify_advisor_slot.js:82 ZERO_REG 第4行 + :79-81
    ENG->>CDN: 重建 3 副本逐字节全等 → 部署授权后 CDN MATCH=YES

    Note over ENG,GATE: G10 阶段 0/1（零线上改动，另轮授权实现）
    ENG->>HTML: 只读采集 md5/字节/CRLF/四戳/资产闸 (阶段0)
    ENG->>SHADOW: 写隔离目录：t87/ 模块片段 + 保形拼接脚本
    SHADOW->>SHADOW: build() → fhes-workspace.shadow.html
    ENG->>GATE: runAll() S1-S10
    GATE->>HTML: S1 cmp md5 全等 (只读)
    GATE->>LOCKS: S6 断言 6 锁仍 24993339 绿灯 (只读，不刷新)
    GATE-->>ENG: 全绿 → 影子对照报告落 docs/
    Note over CDN: 阶段 0/1 不调用 CDN、不部署、不写云、不刷锁
```

### 6.4 候选实现任务分解（≤5 任务，**非本轮授权，仅供 S1 裁决后另轮下发**）

> ⚠️ 下列任务**不构成实现授权**；按团队规范「第一个任务必须是项目基础设施、每任务≥3 文件、≤5 任务、配置集中」组织，待主理人 S1 授权 + 权威对账底稿落盘后方可启用。

| Task ID | 任务名 | Source Files | 依赖 | 优先级 |
|---|---|---|---|---|
| **T01** | 项目基础设施与基线固化（配置 + 入口 + 声明 + 影子对照脚本骨架） | `_work_wavec_shadow/package.json`（构建期工具声明，零运行时依赖）、`_work_wavec_shadow/shadow.config.js`（`ASSET_CAP`/四戳/6 锁基线/隔离路径常量）、`_work_wavec_shadow/index.js`（S1–S10 门禁入口）、`docs/FHES_WaveC_影子基线快照.md`（阶段 0 真值表） | — | P0 |
| **T02** | G10 数据/构建层（保形拼接 + 影子产物 + 契约点校验） | `_work_wavec_shadow/modules/t87/*`（4 过渡块片段）、`_work_wavec_shadow/concat.js`（byte-preserving concat，禁改写）、`_work_wavec_shadow/skuFingerprintCheck.js`（S7 `fhes_sku_export.js --check` 适配）、`_work_wavec_shadow/fhes-workspace.shadow.html`（产物） | T01 | P0 |
| **T03** | G9 顾问端业务接入（核心组件） | `src/consultant/app.js`（`genCandidateExplanation` + 草稿预览 UI + sensitive 标签）、`docs/FHES_WaveC_G9_实现对账底稿.md`（字段/契约/验收）、`docs/_work_wavec_test_ai_explain.js`（vm 沙箱变异自检，含 `unavailable` 降级与「不写定稿」断言） | T01（且须 D-B 裁决） | P1 |
| **T04** | 锁与副本同步（辅助组件 + 一致性） | `contract_points.json:54`、`_preflight_consultant_src.js:23`、`_verify_advisor_slot.js:79-82`（ZERO_REG）、`publish-consultant/fhes-consultant-platform.html` + `fhes-relay-svc/public/index.html` + `publish-advisor/index.html`（3 副本重建） | T03 | P1 |
| **T05** | 门禁集成与 QA/取证（路由 + 集成 + 最终核对） | `_verify_p2_02_acq_relay.js`(8799) / `_verify_p1_04_notification.js`(8801/8802) / `_verify_relay_cloud.js`(受限) 的隔离子集封装、`docs/FHES_WaveC_QA放行报告.md`、`docs/FHES_WaveC_CDN取证方案.md`（含 `?sharecode=VKBTMFSNEY` 多入口 + `md5sum`/`wc -c`） | T02, T04 | P1 |

> G4 方案 A **不产生实现任务**（零改动）；若 D-A 选②，须**另起一轮**重新分解，不并入上表。

### 6.5 共享知识（跨切面约定，Engineer 必读）

- 所有 relay 响应为裸 JSON（`{ok:1}` / `{text}` / `{unavailable:true}` / `{err}`），**无统一 `{code,data,message}` 包装**；勿臆造包装层。
- 配置读写约定：写 `POST /api/submit/<KEY>`（包体含顶层 `cfg`）；读 **一律 `GET /api/all` → `db.submits.<KEY>.cfg`**；⛔ 禁止从 `GET /api/submit/<id>` 读配置（固定五字段投影不含 `cfg`）；回落内置默认。
- 配置键命名 `FHES_<DOMAIN>_CFG`；**不进 `fid_` 业务键族、不进埋点**；记录结构 `{id,kind,cfg,ver,at,who}`。
- 所有时间戳用 `Date.now()`（毫秒）；`ver` 为自增数字；`/api/override` 的 `version` 同源。
- 指纹一律 `md5sum` + `wc -c`（二进制 Buffer）；⛔ 禁 Python 文本模式 `len(s)`。
- 产物换行纯 CRLF（bareLF=0 / bareCR=0）；⛔ 禁 `color:#94A3B8`，用 `var(--color-text-subtle)`。
- 6 锁刷新顺序：**先改 `cp.json` → 实时算新 md5/字节 → 再回写 `_verify_advisor_slot.js:82`**；`:79-82` 四行 + `cp.json:54` + `_preflight:23` 共 6 常量一次收敛，旧值零残留。
- 部署：客户端 `publish-personal/`→6QA9X、relay `fhes-relay-svc/`→lrDReX，访问带 `?sharecode=VKBTMFSNEY`；两云隔离不可直读，relay 是唯一写通道。
- ⛔ 禁跑 `_sync_all92.js`；⛔ 禁改 `fhes-data.*.js`；⛔ 禁整跑 `fhes_release_gate.js`；带 hash 外部资产内容不可变（改须换名或改 `?v=` + 全套门禁）。
- ⛔ 云库红线：不裸 `REVOKE anon` / 裸改 DDL；零云写用 `RELAY_CLOUD_ENABLED=false` + 隔离 `relay-data.db`。
- **所有部署须主理人当轮显式授权**；设计落盘 ≠ 实现授权 ≠ 部署授权。

### 6.6 任务依赖图

```mermaid
graph TD
    S0[ S0 设计·本稿 只读+零改动 ] --> S1{ S1 主理人裁决 D-A/D-B/D-C/D-D }
    S1 -->|维持 D-3| G4X[ G4 保持销项 · 零改动 ]
    S1 -->|撤销 D-3| G4N[ G4 另轮重新立项 SOP ]
    S1 -->|D-B=顾问端 + D-D 授权实现| T01[ T01 基础设施与基线固化 ]
    S1 -->|D-D 授权 G10 阶段0/1| T01
    T01 --> T02[ T02 G10 保形拼接 + 影子产物 ]
    T01 --> T03[ T03 G9 顾问端草稿位接入 ]
    T03 --> T04[ T04 6锁刷新 + 3副本重建 ]
    T02 --> T05[ T05 门禁子集 + QA + CDN取证方案 ]
    T04 --> T05
    T05 --> S3{ S3 QA ALL_PASS 另轮授权 }
    S3 --> S4{ S4 部署 另轮当轮显式授权 }
    S4 --> S5[ S5 CDN 逐字节取证 ]
    G4X -.->|无实现| S3
    style S0 fill:#e8f5e9
    style G4X fill:#e8f5e9
    style S1 fill:#fff3e0
    style S3 fill:#fff3e0
    style S4 fill:#ffebee
```

---

## 附录 A · 证据索引（可复核命令 / 文件坐标）

| 结论 | 证据 |
|---|---|
| 6 副本全等 / CRLF / 字节 | `md5sum` + `wc -c` + `tr -cd '\r'`/`'\n'`（本轮 Bash 输出） |
| 3 副本 / app.js / cp.json / server.js 指纹 | 同上 |
| 资产闸余量 58,182B | `1850000 - 1791818` |
| 四戳 V5.0.29 | `grep -n "V5\.0\.29"` → `:292/:488/:500/:7443` |
| 6 锁绿灯 | `sed -n '54p' contract_points.json`；`sed -n '23p' _preflight_consultant_src.js`；`sed -n '77,84p' _verify_advisor_slot.js` |
| `/api/config` 三端 0 命中 | 分目录 `grep -rl "/api/config" --include=*.html --include=*.js`（排除 `.bak`） |
| 前端 `/api/ai` 0 调用 / `genCandidateExplanation` 0 命中 | 分目录 `grep -rEn` + Grep 工具 |
| G4 热更链 | 真源 `:718/:740/:720/:752/:754/:818-822/:18533/:18540/:21970/:15811`；`app.js:9626/:9708/:9725/:9738/:9745/:9780/:9794/:9807/:9820/:5113-5127/:711/:101/:9614-9615/:5464`；`server.js:469-470/:871-898` |
| G9 relay 端点 | `server.js:908-929`（`LLM_KEY`/`LLM_URL`/`LLM_MODEL`/AbortController 20s/`temperature:0.7`/`max_tokens:600`）；`:401-402` CORS；`:260/:273/:478/:525/:592/:802/:835` 鉴权分布 |
| G9 契约 | `docs/FHES_后续方案上线就绪度评估与落地设计_V1.0.md:141-163` |
| G10 决策/阶段 | `V2.0:94/:113/:148/:160/:182/:187/:225/:230`；`P2-01:14-19/:203-222/:240-253/:269-278` |
| G10 stale 基线 | P2-01 附录 B :272-278 vs 本轮 §0.2 实测 |
| 发布闸禁整跑 | `fhes_release_gate.js:14/:20/:58/:70-85`；`grep -c '"type"' contract_points.json` = 18 |
| relay 3 门禁 | 三脚本头部注释（`_verify_relay_cloud.js` 自述真实云库 clear 全链路） |
| 云库红线 / N9 | `V2.0:86/:139/:163/:166/:172`；`fhes-rx-shelf.*.js:346-347` 实测 |
| B2 已闭环 | `docs/FHES_B2_ruleCfgSummary可读性增强_实施对账底稿_V1.0_2026-11-10.md` §6/§8 |
| PRD / QA 报告「取证时点快照」（⛔ **非引用契约**，见 C.7） | 本轮 `md5sum`+`wc -c`+`wc -l` 实测：PRD 曾观测 35,224B → 36,708B/265 行（`c00ca902…`）；QA 报告 36,140B/493 行（`7d11a6f2…`）。二者均为**并行编辑时点快照**，后续订正以真盘为准；本稿正文只引路径/版本/结论/章节名 |
| QA 前置闭环 + PASS 限定 | `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md` §3.4.2 :150-156 排除项、§5 :215-219 三项残留、:9/:11/:241-242 自标边界 |
| `_verify_deadcode.js` 面向陈旧分叉 | 实测 3,100B / `29c4b218…`；头部 `var CLI='src/client/app.js';` + `readFileSync('src/client/index.html')` |
| 构建输入漂移（独立复现） | `require('./_build.js').assemble()`：household 1,467,720B/`80ffb62f…` vs 真源 1,795,816B/`63cee143…`（差 328,096B；V1.0 实测 1,791,818B/2935af18… 差 324,098B）；consultant 935,044B/`d82c4671…`；`_build.js:236-252`（`TARGETS` :15-18 / `runBuild()` 写 3 真源 / `:251` 写盘保护 / `:252` 导出）；`fhes-personal.html` = `a6051f87…`/1,441,439B 恰等于 `assemble('src/client',personal)` |
| G9 两 P0 硬前置 / 陈旧调用 | `server.js:909` 仅 env、`:251-260 loadNotifySecret()` 文件兜底只服务 RELAY_NOTIFY_SECRET；`:908` 不在 `:260/:273` 鉴权分支；`src/client/app.js:3763-3768` `fetch(API_BASE+'/api/ai')`、`:1943` 注释；部署真源 `/api/ai` 命中 0 |
| G4 补充坐标（PRD 复核） | `fhes-workspace.html:740` 三级覆盖键、`:15811 /api/override`、`:10055 writeRuleLog` 已由 `:9745 algoSave` 调用（旧「RULE_LOG 恒空」stale）；`app.js:10404/:4589/:8308` 合规文案、`:10511-10524 editAdvNote/saveAdvNote` |

## 附录 B · 术语与编号辨析

| 术语 | 含义 |
|---|---|
| Wave A / B / C | 11-12 波次化命名：A=G7+G8(③-P2-4) relay 纯改；B=G5/G6/③-P2-3/N4（已由阶段 A/C 闭环，WaveB 底稿裁定销项）；**C = G4/G9/G10（本稿）** |
| Q-03（架构） | P2-01 架构走向 → **拆分包**（本稿 G10 依据） |
| Q-03（交易） | P0-03 已购服务改读核销记录 → **不改代码**（勿混） |
| D-3 | 2026-11-11 主理人裁决「P0-02 视为闭环」→ **G4 销项**（本稿 C-1 冲突源） |
| B3 | 11-11 裁决「维持单档 S4-2，UI 只做展示/确认」→ G6 销项（WaveB §3.1） |
| 6 锁 / ZERO_REG | `cp.json:54` + `_preflight:23` + `_verify:79-82` 四行（第 4 行自指 cp.json 自身 md5） |
| 四戳 | `FHES 客户端 Vx.y.z` / `FHES_ARCH.version` / `REPORT_BASELINE.version` / `FHES_CHANGELOG` |
| 影子对照 | 隔离目录产物与真源逐字节比对，S1–S10 断言，零线上改动 |
| 保形拼接 | byte-preserving concat：禁 minify/terser/注释剥离/引号改写/CRLF 改写 |

---

## 附录 C · V1.0 补订（2026-11-12 · Wave C PRD 对账后）

> **触发**：本稿初版落盘后，`wavec-pm` 交付 `docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md`（**V1.0**；其后经历订正与证据补强，按 **C.7 活文档不互锁指纹**约定，本附录不锁其 md5/字节/行数），其 §2.3 报告「构建输入与部署真源漂移 328,096B（V1.0 实测 324,098B）」、§4 R-G9-1/2 报告两个 P0 硬前置。按「**代码为权威源、worker 自报须复核**」铁律，本轮对两项均做了**独立复现**（非转述），坐实后补订本附录及正文相应章节。**版本号仍为 V1.0**（补订留痕，不升版、不改文件名）。
> **C.6 追加触发**：`wavec-pm` 随后完成 PRD V1.0 订正（冲突 3「QA 前置」改为已闭环）并同步 `wavec-qa-p3` 的独立 QA 报告；本轮已复核该报告的 §3.4.2 排除项与 §5 残留限定，补订见 C.6。
> **C.7 追加触发**：`wavec-pm` 指出两份活文档互锁指纹会制造循环 stale，并核实了并行编辑时序差；本轮采纳，补订见 C.7。

### C.1 三项结论对账（PRD × 本稿，全部一致）

| 项 | PRD 结论 | 本设计稿结论 | 一致性 |
|---|---|---|---|
| G4 | **不用**（维持 D-3 销项，不重复立项）；撞 D-3 + C1 两条红线 | **不用**（不重新立项）；呈 D-A 裁决 | ✅ |
| G9 | **用（有条件·P2）**；顾问端 `advisor_note` 草稿位、零新增模型依赖；**不碰客户端 6 副本 / 四戳 / 资产闸**；两个硬前置未闭合不得动码 | **用（仅设计）**；方案 A 顾问端草稿位；不改 relay 为推荐、客户端方案因双云隔离列结构性障碍 | ✅（本稿补订 P0 硬前置，见 C.3） |
| G10 | **用 0/1 · 不用 2/3（P1）**；但实测漂移 328,096B（V1.0 实测 324,098B），阶段 1 前提不成立，须先基线反解回填 | **用 0/1**（原稿未含漂移）→ **补订**：加前提 + S0′/S11/S12 + D-I | ✅（补订后） |

另：PRD 订正版 §5 列 **2 个**待拍板冲突（G4 销项矛盾、G10 基线漂移处置；原第 3 项「QA 前置」已闭环）；本稿 §0.3 列 4 个（C-1 G4 / C-2 G9 接入端 / C-3 Q-03 编号 / **C-4 漂移**）。差异原因：本稿额外辨析了 team-lead 任务书与权威文档的 G9 接入端口径差（C-2），并把 Q-03 编号复用列为易误引项（C-3）——**二者是设计侧风险登记，不与 PRD 冲突**；C-4 则与 PRD 的 G10 漂移冲突同源。本稿 §5.3 决策项多于 PRD 的 2 项，是因为本稿另列**授权点**（D-B/D-C/D-D/D-J/D-K 等）与**另轮单独决策项**（D-E N9 / D-F 6QA9X 403 / D-G 阶段 2/3），属架构侧放行闸口，非新增业务冲突。

### C.2 独立复现：构建输入漂移（**零写盘**）

复现方式：`require('./_build.js')` 调纯函数 `assemble(dir, spec)`；已先核验 `_build.js:251 if (require.main === module) runBuild();` 与 `:252 module.exports={assemble,runBuild,DEFAULT_MAX_BYTES,TARGETS}` ⇒ `require` 不触发 `runBuild()`、零写盘；复现后复核真源 mtime 未变。

| 对象 | bytes | md5 | 与部署真源差 |
|---|---|---|---|
| `assemble('src/client', household)` | **1,467,720** | `<TOKEN_REDACTED>` | **−328,096B（V1.0 实测 −324,098B）** |
| `assemble('src/client', personal)` | 1,441,439 | `<TOKEN_REDACTED>` | −350,379B |
| `assemble('src/consultant')` | **935,044** | `<TOKEN_REDACTED>` | 与 3 副本 960,447B 差 −25,403B（V1.0 实测 957,640B 差 −22,596B；G9 改 app.js 后 assemble 输出待重跑） |
| 部署真源 `publish-client-v412/fhes-workspace.html` | **1,795,816** | `<TOKEN_REDACTED>` | 基准（V1.1 G9-B 后值） |

**佐证（真码）**：构建产物 `V5.0.29` 命中 0 / `FHES_TRACK_CHANNEL` 命中 0；部署真源分别命中 **45 / 1**。`src/client/{index.html 26,981B / styles.css 84,749B / app.js 1,374,351B}` 三份 mtime 均 `2026-11-03 22:50:48`、`V5.0.` 命中 0；`src/client/modules/` 与 `src/consultant/modules/` **均不存在** ⇒ P2-01 §4 阶段 0/1 产物实测为零，`src/client` 是多轮真源二进制编辑后遗留的**陈旧分叉**。

**对本设计的修正**（已并入正文）：
1. §0.3 新增 **C-4**；§0.1 G10 结论加「前提不成立」标注。
2. §1.5 新增漂移行；§2.3.3 步骤 1 与 S1 断言的**基准明确为部署真源**（⛔ 不以 `src/client` 为基准）。
3. §2.3.6 新增 **S0′**（漂移登记，不判红）/ **S11**（⛔ 禁跑 `node _build.js`：`_build.js:236-249 runBuild()` 会 `fs.writeFileSync` 覆盖 `TARGETS` :15-18 定义的 `fhes-workspace.html` / `fhes-personal.html` / `fhes-consultant-platform.html` 三个真源）/ **S12**（漂移处置须先裁决）。
4. 「影子对照全绿」定义修正为「与**部署真源**逐字节等价 + 漂移已登记 + 未跑 `runBuild()` + 6 锁仍绿灯」；**不等于** `src/client` 已同源（后者是阶段 2 前的独立课题）。
5. §4.1 / §4.3 增补禁跑 `_build.js` CLI、只允许 `require().assemble()` 只读对照；§5.1 增 **R-13/R-14/R-15**；§5.3 增 **D-I**。

### C.3 独立复核：G9 两个 P0 硬前置（PRD R-G9-1/2）

| 前置 | 复核证据 | 结论 |
|---|---|---|
| `LLM_KEY` 无文件兜底 | `server.js:909` 仅 `process.env.LLM_KEY`；`:251` 注释自述「部署工具 `workbuddy_sites_deploy` 无法传 env，故兜底本地文件 `relay_notify_secret`」——但那是 `:252-260 loadNotifySecret()` 服务于 `RELAY_NOTIFY_SECRET`，**`/api/ai` 未复用该范式** | ✅ 成立：线上恒 `{unavailable:true}`，须主理人定凭证方案（D-J） |
| `/api/ai` 无鉴权 | `:908` 不在 `checkNotifyAuth`（`:260`，用于 `:478/525/592/835`）/`verifyUserSession`（`:273`，用于 `:802/933+`）任一分支；`:401-402` CORS `*` | ✅ 成立：任意来源可调（R-AI-3）；建议随 N1 凭证迁移轮（D-K） |
| 陈旧 `/api/ai` 调用 | `src/client/app.js:3763-3768` `return fetch(API_BASE+'/api/ai',{`（V3.9.20 二期注释「默认关」）、`:1943` 注释「LLM 同源注入载荷」；**部署真源 `/api/ai` 命中 0** | ✅ 属陈旧分叉，⛔ 不可复活（§2.2.3 / R-15） |

⇒ 二者会**改 `server.js`**，使 G9 实际成本高于「顾问端单端」估算（叠加 3 门禁 + `RELAY_VERSION` + lrDReX 另轮授权）；§2.2.3-bis 已补订为「**未闭合前不得动码**」。

### C.4 补订后的授权点增量

- **D-I**（G10 漂移处置口径） becomes 阶段 1 的**新硬前置**：未裁决前阶段 1 不启动。
- **D-J / D-K**（G9 凭证 + 鉴权）成为 G9 实现轮**新硬前置**：未闭合前不得动码，且大概率须并入 N1 凭证迁移轮（跨轮依赖，须主理人明确）。
- S2-G9 的实现授权范围随之可能从「顾问端 `app.js` 单端」扩展为「`app.js` + `server.js` + 6 锁 + 3 副本」，影响面矩阵 §4.2 须在实现轮按实际授权重算。

### C.6 二次补订：PRD 订正 / QA 前置闭环 / 第二份独立背书（2026-11-12 续）

> 触发：`wavec-pm` 三条同步消息（PRD 路径、G4/G9/Q-03 口径确认、PRD V1.0 订正新指纹）。按铁律逐条**独立复核**，不转述。

**C.6.1 上位引用：只引路径 + 版本 + 结论，⛔ 不锁活文档指纹**

| 文档 | 引用方式（本稿口径） | 结论要点 |
|---|---|---|
| `docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md` | 路径 + **V1.0**（含订正与证据补强）+ 三项「用/不用」摘要 + 章节名 | 三项结论与本稿一致；✅ 三项已于 2026-11-12 续轮裁定（G4 维持 D-3 / G10 部署真源基准 / G9 顾问端草稿位） |
| `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md` | 路径 + V1.0 + PASS + §3.4.2 / §5 章节名 | V2.0 §7 裁决 #3 前置**已闭环**；PASS 仅本地隔离子集级，≠ 线上放行 |

> ⛔ **不互锁理由与演进时序见 C.7**。指纹仅作「本轮取证时点快照」存于附录 A，不构成引用契约。

**C.6.2 G9 接入端：两版派单措辞如实并陈（C-2 精确化，不代主理人消解）**

| 来源 | 原文要点 | 性质 |
|---|---|---|
| 本稿收到的 team-lead 任务书 | 「**会触客户端 6 副本 + 四戳 + 资产闸** + 另轮部署授权，**非轻量**」 | 指向客户端 |
| `wavec-pm` 收到的派单原文 | 「影响面与红线：**客户端 6 副本 + 四戳 + 资产闸 ≤1,850,000B + 纯 CRLF；若改顾问端须刷 6 锁 + 重建 3 副本**；所有部署须主理人当轮显式授权」 | **全波通用红线清单**，下一句即顾问端分支，**并非断言 G9 会触客户端**（PM 判定） |
| 权威文档 + PRD V1.0 | V2.0:159 / §7:231 / 就绪度 §4.4.3 / PRD §2.2 尾注、R-G9-3/4：「**只写 `advisor_note` 草稿位**」「G9 若落地只改顾问端，不碰客户端 6 副本」 | 一致指向**顾问端** |

⇒ 本稿 §0.3 C-2 已精确化为「**派单措辞差 + 权威文档一致指向顾问端**」：**主方案 A＝顾问端草稿位**（双云隔离下唯一不新增跨云通道），**备选 B＝客户端报告层**（§2.2.2 结构性障碍），**接入端仍须主理人明示（D-B）**；若 team-lead 明示原意确为客户端接入，`wavec-pm` 出 PRD V1.1（成本与授权链随之改变）。本稿**不代为消解**。
补充坐标（PM 复核属实，本稿已采纳）：`advisor_note` 更精确为 `app.js:10401` 展示 / `:10511-10518 editAdvNote()` / `:10519-10524 saveAdvNote()`；合规文案 `:10404/:4589/:8308`；`fhes-workspace.html:740 ALGO_SEG_CKEY/ALGO_MEM_CKEY`、`:15811 /api/override`、`:10055 writeRuleLog` 已被 `:9745 algoSave` 调用（旧记「RULE_LOG 恒空待接通」**stale**）。

**C.6.3 QA 报告 §3.4.2 = 影子门禁基准的「第二份独立底稿背书」（已实测）**

- QA 报告 `:150-156`「明确排除、未运行的脚本」表：`_verify_deadcode.js` / `_check_dom_nesting.js` → 理由「**面向旧 `src/client/app.js` / 旧 tab 缺陷分析，非本轮真源门禁**」。
- 本轮独立复核：`_verify_deadcode.js` 实测 3,100B / `29c4b218…`，头部 `var CLI='src/client/app.js';` + `fs.readFileSync('src/client/index.html')` ⇒ **确面向 11-03 陈旧分叉**。
- QA 报告以**部署真源** `publish-client-v412/fhes-workspace.html` 为逐字节基准（6 副本 `cmp -s`），**未用 `src/client` 产物、未跑 `_build.js`/`runBuild()`**（`:35/:153-154/:177`）。
- ⇒ 与本稿附录 C.2 的 `assemble()` 漂移实证**同源互证**：「影子门禁基准锁部署真源 + 排除面向 `src/client` 的门禁」现有**两份独立底稿**支撑。已补入 §4.3 门禁子集「⛔ 明确排除」行、§5.4 第 7 条、S0′/S11。

**C.6.4 ⚠️ PASS 级别限定（防止前置闭环被误读为放行）**

QA 报告 §5 :215-219 自列三项残留：① **未做真实线上 / 浏览器 E2E**（历史 CDN 取证属既往证据，本轮未复验）；② **真实云写类门禁未运行**（`sep01_live_proof` / `relay_cloud_store` / `p1_03_cloud_probe` / `p2_02_acq_relay` / `p1_04_notification` 按禁令未跑）；③ **③-P2-3 relay 服务端行为未实跑**（仅源码层 + vm mock 验证调用面）。报告 :9/:11/:241-242 亦自标「只读取证 + 本地隔离（vm 沙箱）」「附残留风险与无法验证项，非只报绿灯」。
⇒ **该 PASS ≠ 线上验证 / 放行 / 部署授权**。本稿 §3 的 S3/S4/S5 各授权点**不因前置闭环而豁免**；「先补 QA 底稿再启 Wave C 设计」只是**设计轮**的准入条件，不是实现/部署轮准入。已在顶部、§5.4 第 1/7 条写明。

**C.6.5 本次二次补订未变更的内容**

三项「用/不用」结论、G4 销项口径（D-3 + C1 双红线）、G9 顾问端主方案 + 两个 P0 硬前置（D-J/D-K）、Q-03 编号辨析、影响面矩阵、G10 漂移发现与 S0′/S11/S12/D-I、零代码/零云写/零部署性质 —— **全部原样**。

### C.7 三次补订：活文档「不互锁指纹」治理（2026-11-12 续）

> 触发：`wavec-pm` 对账消息指出「两份活文档互锁指纹会制造新 stale」，并校准了两处观测值。按铁律**独立复核真盘**，全部采纳。

**C.7.1 问题**：本稿顶部、§5.4、附录 C 触发段、C.6.1、附录 A 曾锁定 PRD 的 md5/字节/行数；PRD 早期版本也曾引用本设计稿指纹。两份文档均在本轮持续补订 ⇒ 任一方的每次编辑都会使另一方的引用立即 stale，形成**循环失效**，且易被误判为「口径冲突」。

**C.7.2 治理约定（本稿已全面落地）**
1. **活文档之间**：只引「**路径 + 版本 + 结论摘要 + 章节名**」，⛔ 不锁 md5 / 字节 / 行数。适用于 PRD ↔ 本设计稿、以及任何仍在演进的底稿。
2. **静态证据 / 真码基线**：仍按铁律用 `md5sum` + `wc -c`（二进制 Buffer）取指纹并落证据索引（如 6 副本 `63cee143…`、cp.json `384fe9ed…`、`_verify_deadcode.js 29c4b218…`）——这些**不是活文档**，锁指纹是必需的。
3. **活文档的指纹**仅在附录 A 作为「**本轮取证时点快照**」留存，明确标注「非引用契约，后续订正以真盘为准」。
4. 本稿正文（顶部、§5.4 第 1 条、附录 C 触发段、C.6.1）已逐处改为不锁表述；PRD 侧 `wavec-pm` 亦已去掉对本稿指纹的引用 ⇒ **双向互锁解除**。

**C.7.3 演进时序与「观测值」定性（本轮独立复核真盘）**

| 时点 | PRD | 本设计稿 | 定性 |
|---|---|---|---|
| 首次交付 | 31,552B / `12f4b3d5…` | 81,535B / `6a3742fc…` | 初版 |
| 订正 / 一次补订 | 35,224B / `ce930cf2…` / 263 行 | 97,227B / `645c62a1…` | PRD 冲突 3 闭环；本稿附录 C |
| 证据补强 / 二次补订 | **36,708B / `<TOKEN_REDACTED>` / 265 行**（mtime 16:02:31） | 107,569B → 107,641B（该时点快照，此后仍有 C.7 补订） | 双方均在持续编辑 |
| 三次补订（C.7 本节） | 未再改动 | **本节写盘后再次变化** | 恰为「不互锁」必要性的自证；⛔ 本表**不声明任何当前值** |
| 中间态观测 | 34,267B（本稿初版误引） | 98,036B（PM 于 16:02:10 观测） | **并行编辑过程中的中间态快照**，非任何定稿版本；不是口径冲突，也不是文件损坏 |

⇒ 本表为**演进时序留痕，非当前值声明**；两份活文档的当前指纹一律以交付回报时当场 `md5sum` + `wc -c` 为准，正文不转抄。本稿初版引用的「34,267B」与 PM 观测的「98,036B」均属**时序差**，已从正文清除（仅在本节留痕说明）；§0.3 的 C-1（G4 裁决冲突）/ C-2（G9 派单措辞差）/ C-4（G10 阶段 1 前提不成立）三处实质冲突（C-3 为 Q-03 编号辨析，非冲突）与此类**指纹时序差性质不同，不可混为一谈**。

**C.7.4 对主理人 / 后续波次的引用建议**：引用 Wave C PRD 与本设计稿时，一律用「文件名 + V1.0 + 结论摘要」；需要指纹时**当场重取真盘**，不要从文档转抄。凡涉及放行判据的指纹（6 副本 / 6 锁 / 冻结资产 / 真源）仍按铁律当场 `md5sum` + `wc -c` 取值。

**C.7.5 本次补订未变更的内容**：三项「用/不用」结论、G4 双红线、G9 顾问端主方案 + 两个 P0 硬前置 + 两版派单措辞并陈、Q-03 辨析、G10 漂移与 S0′/S11/S12/D-I、影响面矩阵、门禁子集与排除项、风险与回滚、待裁决清单、零代码/零门禁/零云库/零部署/零写盘性质 —— **全部原样**。

### C.5 补订性质声明（编号沿用；C.6 / C.7 为二次、三次补订，按追加顺序列于本节之前，三者共同构成本附录）

- 补订**仅改 `docs/` 内本设计稿与两份 `.mermaid` 之外的文本**；未触碰任何真源 / 6 副本 / 3 副本 / 6 锁 / 门禁脚本 / 云库。
- `assemble()` 复现为 `require` 纯函数调用（`:251` 保护已核验），**零写盘**；复现后真源与 `src/client` mtime 复核未变。
- 补订后主报告 md5 / 字节数已变化，**最终指纹以 team-lead 收到的补订回报为准**。

---

— **状态**：**V1.0（含附录 C 补订）只读取证 + 增量架构设计完成；零代码 / 零门禁 / 零云库 / 零部署 / 零副本改写**。三项结论＝**G4 不用（维持 D-3 销项，撤销须另轮裁决）**、**G9 用但仅设计（顾问端草稿位为推荐最小面，非轻量；双云隔离 + 两个 P0 硬前置为硬约束）**、**G10 用阶段 0/1（零线上改动；先刷新 stale 基线，且须先裁决构建输入漂移 328,096B（V1.0 实测 324,098B）的处置口径）**。所有实现 / QA / 部署授权点**均未启动**，待主理人评审裁决。

> ⚠️ **本行为 V1.0 状态留痕**：除 G4 销项 / G10 阶段 0·1 口径外已全面 stale —— G9 已于 V1.1 双端实现并部署、两个 P0 硬前置已闭合、23:38 已获**正式放行**。**当前权威状态见 §11 V1.2 正式放行归档附记**。

---

## 11. V1.2 正式放行归档附记（2026-11-12 23:38 主理人裁定）

> 本节为**权威现状指针**；§2.2.3-bis / §5.5.3 / 附录 C.3 / C.4 等 V1.0–V1.1 论证与风险登记按「历史行不重写」原则**原样保留**，其中 402 / 待充值 / 两 P0 硬前置未闭合 等表述一律 **stale**，逐处坐标见裁定书 §5.2。

**主理人裁定原文**：「**用**：以报告 §8 的线上 PASS 作为 G9 AI 链路正式放行结论并归档，D-J（LLM 凭证兜底）/ D-K（会话鉴权）两项 P0 前置判为已闭合。」

| 裁定项 | 结论 | 依据 |
|---|---|---|
| **G9 AI 链路** | ✅ **正式放行 `RELEASED`** | `_work_ai_e2e/AI_E2E_取证报告_V1.0_2026-11-12.md` §8 L1–L5 线上实证（两端点带真实 JWT 均 200 真出文；守卫负向仍 401；静态页 `960,447B / 24993339…` 逐字节零回归） |
| **D-J**（`R-G9-1`） | ✅ **已闭合** | `loadLlmKey()` 文件兜底（实现轮）＋ 充值后 402 解除、线上真出文（线上实证级） |
| **D-K**（`R-G9-2`） | ✅ **已闭合** | 两 `/api/ai*` 均 `verifyUserSession`；`server.js:306` 补 `'Origin': CLOUD_ENDPOINT` 后同一真实 JWT 由 401 转 200（本地 A/B `FIX_PROVED_TRUE_GREEN` ＋ 线上正向/负向双证） |

**口径升级**：本稿 §2.2.3-bis / §5.5.4 / D-J·D-K 决策行的「已闭合（V1.1）」仅指**实现轮落地**；本次升级为**线上实证级闭合**。⇒ **R-16「G9 两个 P0 硬前置未闭合即动码」、附录 C.4「D-J/D-K 成为新硬前置，未闭合前不得动码」正式作废**；后续不得据此把 D-J / D-K 列为实现前置或挂起项。

**relay 当前真值**：`fhes-relay-svc/server.js` = `<TOKEN_REDACTED>` / 76,461 B / v1.1.6 + Origin（§5.5.2 基线快照 `c702b2e7…`/76,435B 为改前值，stale）。

⛔ **放行边界**：L4/L5 为**手动注入 token 绕过页面代码**完成，放行的是 relay AI 链路而非端到端页面功能。页面内置 AI 按钮（SDK `accessToken` 字段名缺陷）、G9-B 客户端跨云 audience（6QA9X JWT → lrDReX `/user/me`）、6QA9X 客户端验收、P2-S5 fid 真云闭环、其余 `verifyUserSession` 端点线上实证、任何新部署 —— 均不在放行范围，须另轮裁决 / 授权。

**权威裁定书**：`docs/FHES_WaveC_G9_AI链路正式放行归档_V1.0_2026-11-12.md`（§4 边界、§5 共 26 处 stale 逐处对账）。本附记为纯文档归档，零代码 / 零门禁 / 零云写 / 零部署，不构成新的实现 / 部署授权。
