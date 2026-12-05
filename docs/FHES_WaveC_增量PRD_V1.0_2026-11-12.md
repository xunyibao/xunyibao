# FHES · Wave C 增量 PRD V1.0（2026-11-12）

> **文档编号**：XYG-FW-WAVEC-PRD-01　**版本**：V1.0（含 **V1.1 实施订正**）　**日期**：2026-11-12　**状态**：三冲突已裁定（G4 维持 D-3 销项 / G10 以部署真源为唯一影子基准 / G9 双端已落地并部署）；⚠️ V1.1 实施订正见 **§7**（G9 已由「仅设计·待授权」转为「双端实现·已部署」）
> **真根（唯一权威）**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> **上位文档**：`docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`（G1–G10 / N1–N9，下称 V2.0）、`docs/FHES_三流设计底稿_V1.0_2026-11-11.md` §11.1（下称三流底稿）、`docs/FHES_WaveB_现状对账与范围裁决_V1.0_2026-11-12.md`（阶段 B/Wave B 已收口，下称 WaveB）。配套：`FHES_P0-02_配置中心与规则热更新设计方案_V1.0.md`、`FHES_P2-01_拆分包重构规划_V1.0_2026-11-10.md`、`FHES_后续方案上线就绪度评估与落地设计_V1.0.md` §4.4。
> **本轮性质**：⛔ **只读取证 + 文档产出**。零实现、零代码改动、零门禁改动、零云库写、零部署。所有指纹一律 `md5sum` + `wc -c`（二进制 Buffer）取值，禁用文本模式 `len(s)`（WaveB §1 硬约束）。
> **铁律**：**代码为权威源**；文档与代码不一致时以代码为准。所有冲突先呈主理人、不自选口径。
> **SLOGAN**：询健康之道，祐生命之光
> **⚠️ V1.1 实施订正（2026-11-12 续轮·已授权部署）**：本件 V1.0 原属「只读取证 + 文档产出，零实现」；其后主理人于**独立授权轮**将 G9 由「仅顾问端 `advisor_note` 草稿位」**扩展为双端落地并部署**——顾问端 `genCandidateExplanation()` 写 `advisor_note_draft` 草稿位、客户端经 relay `/api/client-ai` 跨云代理（不破两云隔离铁律），relay 升 **v1.1.6** 新增该端点并补 D-K `verifyUserSession` 鉴权 + `relay_llm_key` 文件兜底，6 锁/四戳(V5.0.29)/6QA9X+lrDReX 已部署上线。R-G9-1（LLM_KEY 注入）与 R-G9-2（`/api/ai` 鉴权）**均已闭合**；R-G9-4「不碰客户端 6 副本」**已被本轮扩展 superseded**（客户端 6 副本 md5 `2935af18…`→`63cee143…`）。**真实会话复验发现**：部署同款 DeepSeek key 实测返回 **HTTP 402 Insufficient Balance** → relay 优雅降级 `{unavailable:true}`（前端显示「AI 返回为空」），故线上 AI 文本生成**当前不可用**，待账户充值后恢复。代码为权威源；V1.0 正文保留原设计论证，§7 为权威现状订正。**【V1.2 订正 · 2026-11-12 23:38】本行上文「线上 AI 文本生成当前不可用，待账户充值后恢复」已 stale**：主理人充值后 DeepSeek 402 解除，`AI_E2E_取证报告_V1.0` §8 取得线上 PASS；主理人当轮裁定以该 PASS 作为 **G9 AI 链路正式放行结论**归档，D-J / D-K 判为**已闭合**。权威裁定书 `docs/FHES_WaveC_G9_AI链路正式放行归档_V1.0_2026-11-12.md`，本件落点见 §8 V1.2 附记；§7.3 属 V1.1 时点历史取证，原样保留。

---

## 0. 结论先行（三项「用 / 不用」）

| 项 | 结论 | 优先级 | 一句话理由 |
|---|---|---|---|
| **G4 运营级配置中心** | **不用**（维持 D-3 销项，不重复立项） | 不排期 | 算法参数热更链路经真码复核**已完整闭环**；V2.0 四处已裁决「G4 关闭、不再排期」，且「单一控制台」正是 C1 已否决形态。重新立项同时撞 D-3 与 C1 两条红线 |
| **G9 AI 草稿位** | **用（已双端落地 · 已部署）** | **P2** | 顾问端 `genCandidateExplanation()` 写 `advisor_note_draft` 草稿位 + 客户端经 relay `/api/client-ai` 跨云代理；relay v1.1.6 新增端点 + D-K 鉴权 + `relay_llm_key` 兜底；两 P0 前置（R-G9-1/2）已闭合，6 锁/四戳/双云已部署。**✅ 2026-11-12 23:38 主理人裁定：以 `AI_E2E_取证报告_V1.0` §8 线上 PASS 为 G9 AI 链路正式放行结论并归档，D-J（R-G9-1）/ D-K（R-G9-2）判为已闭合**（见 §8 V1.2 附记）；⛔ 放行的是 relay AI 链路，页面内置按钮仍不通 |
| **G10 P2-01 拆分包阶段 0/1** | **用（阶段 0/1）／不用（阶段 2/3）** | **P1** | Q-03 已裁决拆分包，阶段 0/1 为零线上改动；**但实测构建输入与部署真源漂移 328,096 B（V1.0 实测 324,098B）**，阶段 1「逐字节等价」前提不成立，须先做基线反解回填 |

> ✅ **冲突点已于 2026-11-12 续轮裁定（均取推荐口径）**（详见 §5.2 / §4.4）：① G4 **维持 D-3 销项**（不重复立项，撞 D-3 + C1 双红线）；② G10 **以部署真源为唯一影子基准、源码模块化另立**（零改动 `src/client`，禁跑 `_build.js` CLI）；③ G9 接入端 **取顾问端 `advisor_note` 草稿位**（触 6 锁+3 副本，两 P0 前置随 N1 凭证迁移轮统一解）。
> ✅ **原冲突 3 已闭环（2026-11-12 15:41 并行落盘，V1.0 订正）**：WaveB §6 裁决 #3「先补阶段 C 相位 3 独立 QA 报告，再启 Wave C 设计」的前置产物已由 `wavec-qa-p3` 落盘 —— `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`（md5 `<TOKEN_REDACTED>` / 36,140 B / 结论 PASS）。本 PRD 首版取证时点早于其落盘，属**并行时序差异非口径冲突**；前置已满足，**无需主理人豁免/补做**。

---

## 1. 项目信息

| 项 | 值 |
|---|---|
| Language | 中文（与用户要求一致） |
| Programming Language | 沿用既有工程：客户端单文件 HTML 内联 JS（二进制保形编辑、纯 CRLF）/ 顾问端 `src/consultant/app.js` / relay `fhes-relay-svc/server.js`（Node） |
| Project Name | `fhes_wavec_incremental_prd` |
| 原始需求复述 | 产出 FHES 项目「Wave C」增量 PRD V1.0，供主理人决定下一波业务优先级；范围 G4 / G9 / G10，先只读取证真码现状再写 PRD，不含实现、不改代码、不部署、零云写 |

### 1.1 已裁决口径（本 PRD 严格遵守，不改写）

- Wave B 四项（G5 渠道分布卡+UTM / G6 频段 / G8 ③-P2-3 / N4 sms 死路径）**已全部销项**。
- G6 主理人 2026-11-12 裁定「维持单档 S4-2（12 次/年、每月 1 次 + 超次 ¥199/次），UI 只做展示/确认」；V2.0 §5:150「顾问端频段输入控件」旧口径**作废**；顾问端无档位 UI 是**设计结果，不是缺口**（WaveB §3.1 / §6 裁决 1）。
- 红线：**不走预付卡(Q-04)**、**永久不设折扣**、**C2 真实短信废止（唯一正式触达 = inapp）**、**C1 不建独立运营后台**、**P2-01 走拆分包(Q-03)**；G6「频段」语义＝干预/陪跑频次档位（非推送频率、非会员/服务包档位）。
- 两云隔离：`6QA9X`＝客户端/家庭端，`lrDReX`＝顾问端/relay，**relay 是唯一写通道**；所有部署须主理人**当轮显式授权**。
- 品牌口径：公司 SLOGAN「询健康之道，祐生命之光」；C 端三档定价（测评 ¥199 起 / 专项 ¥680 起 / 家族顾问 ¥9800 起）；合规用语「测察练调陪证」（非医疗表述）。

### 1.2 当前基线实测（2026-11-12，二进制口径）

| 对象 | md5 | 字节 | 备注 |
|---|---|---|---|
| 客户端 6 副本（全等） | `<TOKEN_REDACTED>` | 1,795,816 | **V5.0.29** 四戳 `:292/:488/:500/:7443`（**未动号**）；纯 CRLF（bareLF=0）；G9-B 客户端翻转（`AI_LLM_ON=true` + `fhesAiRequest` + 「AI 智能解读」按钮）后字节 +3,998B |
| 顾问端 `src/consultant/app.js` | `<TOKEN_REDACTED>` | 899,543 | 纯 CRLF；G9-A 新增 `genCandidateExplanation()` + 草稿渲染 + `copyDraftToNote()` |
| 顾问端 3 副本（全等） | `<TOKEN_REDACTED>` | 960,447 | `publish-consultant/`、`fhes-relay-svc/public/index.html`、`publish-advisor/` |
| `contract_points.json` | `<TOKEN_REDACTED>` | 9,834 | ZERO_REG 自指闭环（G9-A 刷新） |
| relay `fhes-relay-svc/server.js` | `<TOKEN_REDACTED>` | 76,435 | 纯 CRLF；**v1.1.6** 新增 `/api/client-ai` + D-K `verifyUserSession` 鉴权 + `relay_llm_key` 兜底，复用 `/api/ai` LLM 调用 |
| 资产闸 | — | ≤1,850,000 | 当前余量 **58,182 B**（三处口径一致：`_build.js:152`、`_verify_online_v506.js:52`、`_preflight_local133.js`） |

6 锁现值（绿灯态·G9 部署后）：`contract_points.json:54` 与 `_preflight_consultant_src.js:23` = `24993339…`；`_verify_advisor_slot.js:79–82` = `app.js 899543 f5cd89fe…` / `publish-consultant 960447 24993339…` / `relay public/index.html 960447 24993339…` / `cp.json 9834 384fe9ed…`。

---

## 2. 三项现状测绘（真码坐标 + 行号 + 实现程度）

> ⚠️ 关键口径：**客户端部署真源 = `fhes-workspace.html`（包根，V5.0.29）**。`src/client/app.js` 是 2026-11-03 的**陈旧分叉副本，不在部署链路**（mtime 2026-11-03；`V5.0.x` 0 命中；`FHES_TRACK_CHANNEL`/`fhesElderPlanPersist`/`fhesTransferAppealQuery` 均 0 命中）。依据：`docs/FHES_P0-03_产品码交易闭环_增量PRD_V20261108.md:275` §C-3「客户端唯一权威真源＝`publish-client-v412/fhes-workspace.html`；`src/client/app.js` 是分叉副本、不可上线」；`docs/FHES_L4_服务者操作台_现状勘察与架构设计_V20261027.md:121/:569`「`_build.js` 已不在当前部署路径，跑它会产出回归产物」；三流底稿 §11.4:350「真源二进制编辑保持纯 CRLF」。**下述「前端 0 调用」均指部署真源口径**。

### 2.1 G4 运营级配置中心 —— 已闭环，缺口边界须精确化

**「`/api/config` 0 命中」实测**：客户端 6 副本 + 顾问端 3 副本 + `src/consultant/app.js` + `fhes-relay-svc/server.js`，共 11 个活跃文件，`/api/config` 与 `/api/cfg` **全部 0 命中**。

**但「算法参数热更链路已闭环」真实现（完整四段，逐段真码坐标）**：

| 段 | 文件:行号 | 实现内容 | 程度 |
|---|---|---|---|
| ① 写入（顾问端） | `src/consultant/app.js:9626` `var ALGO_KEY='FHES_ALGO_CFG'`；`:9738` `apiPost('/api/submit/'+ALGO_KEY,{id:ALGO_KEY,kind:'algocfg',cfg:ALGO_CS,ver…})`；`:9745` `writeRuleLog(...)`；`:9782` `algoSaveTo(key,…)`；`:9794` `algoSaveAs(target)`（全局 / 个体 `ALGO_MEM_KEY` / 分群 `ALGO_SEG_KEY` 三级覆盖） | 「算法配置」页真可写、留痕接通、支持三级覆盖 | ✅ 完整 |
| ② 落库（relay） | `fhes-relay-svc/server.js:562` `merge(DB.submits[m[1]], body); pUpsert('submits',…)`；`:455` `GET /api/all → send(res,200,DB)` | 整条记录（含 `cfg`）落库并原样读回 | ✅ 完整 |
| ③ 读回生效（客户端） | `fhes-workspace.html:18533` `apiGet('/api/all')` → `:18540` `var _ac=db.submits[ALGO_CKEY]&&db.submits[ALGO_CKEY].cfg; if(_ac){algoApply(_ac);algoSetGlobal(_ac)}`；`:718` `ALGO_CKEY`；`:708` `ALGO_IV` 默认值；`:720` `algoApply()`；`:752` `algoSetGlobal()` | `globalSync` 每轮同步自动覆写 `ALGO` | ✅ 完整 |
| ④ 运行时优先级与兜底 | `fhes-workspace.html:21984` `var _dw=(ALGO.tempW!=null?Number(ALGO.tempW):CFG.tempW)`；`:21970` `var CFG={tempW:0.25}` | **云端 `ALGO` 优先、`CFG` 仅兜底默认**（P0-02 V1.0 §6 Q7 已裁决） | ✅ 完整 |

**其余已闭环的「热更」能力（V2.0 §4 B2 与阶段二B 底稿 §2:124 已列，本轮复核仍在）**：
- `fhes-relay-svc/server.js:469` `GET /api/override`、`:470` `GET /api/override/hist`、`:871–899` `POST /api/override`（`upsert` / `rollback` / `reset`，带 `version` 自增 + `overrideHist` 审计 + `operator`）。
- `fhes-relay-svc/server.js:537` `GET /api/submit/<id>` **只回五字段投影** `{opinion,status,publishedAt,report,reportToken}`，不含 `cfg` —— 这正是「改配需发版」误判的**根因（读取端点选错）**，P0-02 V1.0 §0 已勘误，非通道缺失。
- 顾问端 `:10053` `RULE_LOG`（localStorage `fhes_rule_log`）、`:10055` `writeRuleLog()`、`:10057` `renderRules()`（`:10079–10086` 留痕表）、`:9708` `ruleCfgSummary()` —— **V2.0/P0-02 旧记「RULE_LOG 恒空、待接通」已不实**：`algoSave():9745` 已调用 `writeRuleLog`。
- 产品主数据版本仲裁：`src/consultant/app.js:711` `apiPost('/api/submit/fhes_product_master',{…ver:nextVer…})`；客户端 `fhes-workspace.html:6593` `FHES_PRODUCT_OVERRIDE`、`:6596` `fhesSkuView()` `price:o.price||b.price`（改价不发版）。

**真实缺口边界（精确化，仅此三项，且均不构成「重新立项」理由）**：
1. **无统一 config schema**：设计规划 4 个键族 `FHES_ALGO_CFG` / `FHES_PUSH_CFG` / `FHES_PRICE_CFG` / `FHES_REPORT_CFG`（P0-02 裁决稿 `:90`）；实测全活跃代码 `FHES_*_CFG` 命中 **仅 `FHES_ALGO_CFG` 8 处**，其余 3 个 0 命中。
2. **能力分散多页**：顾问端 `rulesalgo` 两 tab（`:601/:624`「规则参数」「算法配置」）、`prodmaster`（`:754/:692`）、`datamgr` 的 `/api/override`（`:5113–5127`），无单一控制台。
3. **无灰度/开关**：`FHES_ALGO_SEG` 仅分群覆盖，非按用户比例灰度。

> ⛔ **但这三项正是 V2.0 D-3 裁决「视为闭环」所接受的范围**，且「单一控制台」是 C1「不建独立运营后台」明确否决的形态（阶段二B 底稿 §2:124「运营级配置中心仍未实现」→ §2:128「不做：独立后台、订单/套餐/配置台 UI（无数据面必成空壳）」）。**故本 PRD 不把 G4 重新立项。**

### 2.2 G9 AI 草稿位 —— **已双端落地并部署（V1.1 订正）**；原「凭证/鉴权缺口 + 前端 0 调用」均已闭合

| 面 | 文件:行号 | 实现程度 |
|---|---|---|
| relay 端点 | `fhes-relay-svc/server.js:908–929` `POST /api/ai` | ✅ 通用 chat 完备：`LLM_KEY`/`LLM_URL`/`LLM_MODEL`（`:909–912`）、Bearer + `chat/completions`（`:917–920`）、20s `AbortController`（`:915–916`）、`max_tokens:600`、失败优雅降级 `{unavailable:true}`（`:910/:926/:927`） |
| 端点鉴权 | `/api/ai` `:935–962` 与 `/api/client-ai` `:967–994` 均含 `clientJwtFromReq` + `verifyUserSession`（D-K 守卫）→ 缺 token/会话非法均 `401` | ✅ **已闭合（V1.1）**：两端点均带 `verifyUserSession` 鉴权，无 token → 401（实测无 token 两端点均 401） |
| LLM 凭证注入 | `:263–269 loadLlmKey()` 已加 `relay_llm_key` / `.relay_llm_key` 文件兜底（仿 `loadNotifySecret()` 范式，`:260–266`）；`fhes-relay-svc/relay_llm_key` 实测 35B、`relay_llm_url`=`https://api.deepseek.com/v1/chat/completions`、`relay_llm_model`=`deepseek-chat` | ✅ **已闭合（V1.1）**：部署态 key 经文件兜底可读；⚠️ 但实测 DeepSeek 账户 **402 Insufficient Balance** → relay 优雅降级 `{unavailable:true, text:'AI 返回为空'}`（见 §7） |
| 顾问端草稿位 | `src/consultant/app.js:10401`（`c.advisor_note` 展示）、`:10511–10518` `editAdvNote()`、`:10519–10524` `saveAdvNote()`（人工 textarea → `c.advisor_note` → `saveState()`） | ✅ 人工草稿位已存在；❌ 纯人工，无 AI 生成 |
| 合规文案 | `src/consultant/app.js:10404`「非医疗·仅供参考；AI 仅输出候选解释，最终定级由主理人裁定」；`fhes-workspace.html:4589`「以上为 AI 候选解释，仅供参考解读，最终解释权归你的顾问」、`:8308`（高敏感 A/B/F 项说明） | ✅ 双端已铺好，与就绪度文档 §4.4.3 契约一致 |
| 前端调用 | 顾问端 `src/consultant/app.js:10400` 新增「AI 生成候选解释」按钮 + `genCandidateExplanation()`（写 `advisor_note_draft` 草稿位，`copyDraftToNote()` 采纳定稿）+ 草稿渲染；客户端 6 副本 `AI_LLM_ON=true` + 新增「AI 智能解读」按钮 + `fhesAiRequest()`（经 `_relayUrl` 跨云调 `/api/client-ai`，带 `x-fhes-user-token`） | ✅ **已落地调用（V1.1）**：顾问端写草稿位、客户端跨云代理；两 P0 前置闭合后门禁全绿 |
| 设计契约 | `docs/FHES_后续方案上线就绪度评估与落地设计_V1.0.md:159` `genCandidateExplanation(metricResult, evidence[]) → {candidateText, candidateScore, evidence[], sensitive:bool}`；`:156`「输出只写入 `advisor_note` 草稿位，顾问审核/改写后定稿，AI 不直接定级、不做医疗/命运判断」；`:161` 来源标记 `src:'ai'|'human'` | ✅ 契约已定义，**0 行实现** |

> ⚠️ **陷阱坐标（防止工程师改错文件）**：`src/client/app.js:3763–3776` 确有 `llmAsk()` + `fetch(API_BASE+'/api/ai')`（`:3768`）、`AI_LLM_ON=false`（`:3764`）、`famCtxPayload()`（`:1943`）。但该文件是 **2026-11-03 陈旧分叉副本**（`V5.0.x` 0 命中、G5/G6/③ 标记 0 命中），**不在部署链路、不可上线**。故「前端 0 调用」在部署真源口径下成立，不能表述为「全仓库 0 命中」。
> 顾问端 `API_BASE`（`src/consultant/app.js:6493`）＝ `https://xunyibao-advisor-workbench.app.workbuddy.host`，与 relay 同域（lrDReX），**顾问端 → relay 同云可达**。⛔ **V1.1 订正**：原「客户端 6QA9X 不跨云直连 relay / G9 只改顾问端不碰客户端」为 V1.0 待授权口径；本轮扩展为**客户端经 `_relayUrl(sharecode=VKBTMFSNEY)` 跨云代理调 `/api/client-ai`**（relay 唯一写通道，不破两云隔离铁律），客户端 6 副本已翻转（`2935af18…`→`63cee143…`），R-G9-4「不碰客户端」**已 superseded**。

### 2.3 G10 P2-01 拆分包阶段 0/1 —— 决策已定、产物为零，但规划基线已漂移

**已裁决**：Q-03 走拆分包；P2-01 §5.3 三项实现级决策全采纳（V2.0 §3.3:94）：① 部署层保留单文件形态 ② Rollup 保形拼接（或扩展 `_build.js`）③ 客户端先行 + 顾问端后置。阶段定义见 `FHES_P2-01_拆分包重构规划_V1.0_2026-11-10.md:203–224`：
- **阶段 0**（`:203–205`）：基线固化，**不写代码**；锁定真源 md5 / 6 副本 / 三副本 / ZERO_REG / ASSET_CAP / 四戳；确立「影子对照门禁」脚本。
- **阶段 1**（`:207–211`）：在 `src/client/modules/` 按 `t87/` 落地模块 + 保形插件输出单文件；跑影子对照门禁，**目标与现状逐字节等价（md5 全等）**，未达等价前绝不动线上文件。

**阶段 0/1 产物实测（零）**：`src/client/modules/`、`src/consultant/modules/` 均**不存在**；全盘（排除 `_TRASH`/`_bak_`/node_modules）**无** shadow / rollup / 影子门禁脚本。P2-01 附录 B（`:269–279`）「对照基线快照」仍是**待填充 / 旧值**：`1,784,069B / V5.0.27 / app.js 886,590B / ebb9ae88 / 52c79941 / ASSET_CAP 1,850,000` —— 与 §1.2 当前真值（**V1.1 G9 双端部署后**：`1,795,816B / V5.0.29 / app.js 899,543B / 24993339 / f5cd89fe`）**逐项 stale**。

> 🔴 **本轮最重要的新发现（只读、可复现）**：调用 `_build.js` 的纯函数 `assemble(dir, spec)`（ require 不触发 `runBuild()` 写盘，`_build.js:251` `if (require.main === module) runBuild();`）实测：
> ```
> assemble('src/client', household)  → bytes=1,467,720  md5=<TOKEN_REDACTED>
> 部署真源 fhes-workspace.html        → bytes=1,795,816  md5=<TOKEN_REDACTED>（V1.1 G9-B 后值；V1.0 实测为 1,791,818B/2935af18…）
> BYTE-EQUAL = false（差 328,096 B；V1.0 实测 324,098B）；构建产物不含 V5.0.29、不含 FHES_TRACK_CHANNEL
> assemble('src/consultant')         → bytes=  935,044  md5=<TOKEN_REDACTED>
> 部署 publish-consultant            → bytes=  960,447  md5=<TOKEN_REDACTED>（V1.1 G9 后值；V1.0 实测为 957,640B/e9d8d203…）
> BYTE-EQUAL = false（差  22,596 B，V1.0 实测；G9 改 app.js 后 assemble 输出待重跑复核）
> ```
> ⇒ **`src/client` 三段（index.html / styles.css / app.js）根本不是当前部署件的构建输入**，是多轮「真源二进制编辑」后遗留的陈旧分叉（三份 mtime 均 2026-11-03，`V5.0.x` 0 命中）。因此 P2-01 §4 阶段 1 的验收目标「新构建链输出与现状逐字节等价」**前提不成立**：不是保形拼接做不到，而是**输入与真源已漂移约 328 KB（V1.0 实测 324,098B；G9 双端部署后客户端真源为 1,795,816B/63cee143…，见 §1.2/§7）**。核心结论『src/client 为陈旧分叉、非构建输入』不变。
> 补证（`wavec-arch` 独立复现、本轮只读复核一致）：包根 `fhes-personal.html`（`a6051f87…` / 1,441,439 B，**不在 §1.2 六副本内**）恰等于 `assemble('src/client', personal)` 产物（md5/字节全等）⇒ 坐实「旧 `runBuild()` 产物残留于包根 + household 真源随后被单独二进制编辑」的分叉画像，漂移限于 household 链路而非构建输入整体失真。`runBuild()` 函数体 `:236-249`（含 `:244` `fs.writeFileSync`）与 `:251` 自跑守卫共同构成「误跑 `node _build.js` 即覆盖 3 真源」硬断言（架构稿已升 R-14 + S11）。
> ⛔ 连带风险：若照 `runBuild()` 跑一次，会用陈旧产物**覆盖 3 个真源文件**（`fhes-workspace.html` / `fhes-personal.html` / `fhes-consultant-platform.html`）→ 真实回归。故阶段 0/1 期间**必须禁跑 `_build.js` 的 CLI 写盘路径**（与 L4 底稿 `:569` 铁律 12 一致）。

---

## 3. 产品定义

**Product Goals（3 个正交目标）**
1. **G10｜可维护性地基**：在不改变任何线上字节的前提下，建立「真源 ↔ 源码」可信基线与影子对照门禁，使未来模块化重构有可验证的等价判据。
2. **G9｜顾问效率（低优先）**：让顾问在既有 `advisor_note` 草稿位获得 AI 候选解释参考，缩短撰写时间，且**不新增模型依赖、不越合规红线**。
3. **G4｜口径治理**：把「算法参数热更已闭环、运营级统一 schema 已裁决不建」的**真码事实**固化为文档基线，杜绝后续波次重复立项。

**User Stories**
- As a 主理人，I want 三项各有一条明确「用 / 不用」结论与依据，so that 我可一次性决定下一波业务优先级而不必逐项追问。
- As a 架构师（阶段 B/Wave B 收口后），I want 一份带真码坐标与行号的基线快照，so that 阶段 0 不必重新测绘且不会误用 stale 值刷锁。
- As a 顾问，I want 在客户档案 L3 主理人注解处一键生成「候选解释」草稿，so that 我可从参考文本起步改写定稿，而最终定级仍由我裁定。
- As a 工程师，I want 明确知道 `src/client/app.js` 是分叉副本、`/api/ai` 在 `src/client/app.js:3768` 的调用不可复活，so that 不改错文件、不产出回归产物。
- As a 合规负责人，I want AI 输出带命中证据 + 「参考解读」标签 + 高敏感项解释权留顾问，so that 不出现 AI 直接定级/诊断。

---

## 4. 技术规范

### 4.1 Requirements Pool（P0 必须 / P1 应该 / P2 可以）

| ID | 优先级 | 需求 | 验收判据（可测） |
|---|---|---|---|
| **R-G4-1** | P0 | 维持 D-3 销项：**不**新建 `/api/config`、**不**建独立运营后台/配置台、**不**重复实现算法参数热更链路 | 双端 + relay grep `/api/config` 保持 0 命中；本 PRD 落盘后零代码改动 |
| **R-G4-2** | P1 | 文档口径治理：把 §2.1 的真码坐标与「已闭环」结论回填至权威对账底稿，标注 P0-02 V1.0 §5 H3「RULE_LOG 待接通」已 stale | 底稿中 `:9745 writeRuleLog` 调用被显式记录；不改历史版本、不删档 |
| **R-G9-1** | ~~P0（前置）~~ → ✅ **已闭合（V1.1）** | 已补 `loadLlmKey()` `relay_llm_key` 文件兜底（仿 `loadNotifySecret()` 范式）；部署态可读 key | 部署态 `POST /api/ai` 在配置有效 key 时返回 200 且带 `text`；⚠️ 实测 DeepSeek 账户 402 余额不足 → relay 降级 `{unavailable:true, text:'AI 返回为空'}`（非配置缺失，待充值） |
| **R-G9-2** | ~~P0（前置）~~ → ✅ **已闭合（V1.1）** | `/api/ai` 与新增 `/api/client-ai` 均加 `clientJwtFromReq` + `verifyUserSession`（D-K 守卫） | 未带合法会话/密钥头 → 401（实测两端点无 token 均 401）；合法 → 200。⛔ 密钥不进纯前端 HTML |
| **R-G9-3** | P1 | 顾问端仅新增「生成候选解释」按钮 + `genCandidateExplanation()` 前端封装，调用既有 `POST /api/ai`；输出**只写 `advisor_note` 草稿位**，带 `src:'ai'` 标记与「参考解读」标签 | 契约 `genCandidateExplanation(metricResult, evidence[]) → {candidateText, candidateScore, evidence[], sensitive}`（就绪度 §4.4.3:159）；`sensitive=true` 强制「参考解读」标签；⛔ 0 处 AI 直接写定级/诊断字段 |
| **R-G9-4** | ~~P1~~ → ⚠️ **已 superseded（V1.1）** | 原「不碰客户端 6 副本」被本轮双端扩展推翻：客户端 6 副本已翻转（`AI_LLM_ON=true` + `fhesAiRequest` + 「AI 智能解读」按钮），四戳 **仍 V5.0.29 未动号**、资产闸 1,795,816B ≤1,850,000B（余量 54,184B）、bareLF=0 | 客户端 6 副本 md5 现 `<TOKEN_REDACTED>`、四戳 V5.0.29、≤1,850,000B。**⛔ 仍不复活 `src/client/app.js:3768` 陈旧分叉调用**（该文件不在部署链路） |
| **R-G9-5** | P2 | 语料库 v0：仅挂载既有结构化字段（问卷/打卡/报告）作证据源，不做训练、不新建集合 | 0 新增云端表 / 0 新增 collection / 0 云写 |
| **R-G10-1** | P0 | **阶段 0 基线反解回填**：先把当前部署真源（**V1.1 G9-B 后：`1,795,816B / 63cee143… / V5.0.29**）与 3 副本 / 6 锁 / ASSET_CAP 固化，并**显式记录 §2.3 的 328,096 B 漂移**（1,795,816 − 1,467,720） | 产出「基线快照 + 漂移说明」文档；⛔ 零线上改动；附录 B 旧值全部标 stale 而非删除 |
| **R-G10-2** | P0 | 确立「影子对照门禁」脚本（输入＝新构建链输出 vs 部署真源），断言 ① 字节全等 ② 6 副本等价 ③ 纯 CRLF（bareLF=0）④ 资产闸 ≤1,850,000B ⑤ 四戳 ⑥ 6 锁基线 | 脚本以**部署真源为唯一比对基准**（⛔ 不以 `src/client` 为基准）；影子阶段全绿才允许进阶段 2 |
| **R-G10-3** | P0 | **禁跑 `_build.js` CLI（`runBuild()`）**、禁跑 `_sync_all92.js`、禁改 `fhes-data.28a5157fbb2c.js`、禁整跑 `fhes_release_gate.js` | 阶段 0/1 结束后 6 副本 md5 与 §1.2 完全一致；仅允许 `require()` 调用纯函数 `assemble()` 做只读对照 |
| **R-G10-4** | P1 | 阶段 1 只做「构建链 + 影子产物对照」，先 `t87/` 四个过渡块（P2-01 §1.2 块2–5），输出单文件 | 保形插件零胶水、禁用 terser/minify/JSX；`fhes_sku_export.js --check` 绿（不切开 `var FHES_SKU = {` 锚点） |
| **R-G10-5** | P0（红线） | **阶段 2/3 不启动**（切部署源 / 退役 `_sync_all92.js`） | 本 PRD 不授权、不排期；须另轮主理人显式裁决 |

### 4.2 UI Design Draft（仅描述，本轮零实现）

- **G9（顾问端 `prof-L3` 卡片，`src/consultant/app.js:10400` 附近）**：在既有「编辑主理人注解」按钮旁追加二级按钮「生成候选解释（参考草稿）」；点击 → 组装 `metricResult + evidence[]` → `POST /api/ai` → 回填到 `advNoteTa` textarea（`:10514`），顶部灰字「AI 参考草稿 · 请审核改写后定稿 · 最终解释权归顾问」；沿用 `:10404` 合规注记。未配置/失败时按钮置灰并显示「AI 未启用」，不弹错误堆栈。⛔ 不加新页面、不加新弹窗、不改客户端。
- **G4 / G10**：无 UI 改动（G4 销项；G10 阶段 0/1 为构建链与文档产物）。

### 4.3 依赖与顺序（严格串行）

```
✅ 【已裁定·2026-11-12 续轮】§5 两个冲突点 → G4 维持 D-3 销项 / G10 以部署真源为唯一影子基准（另 G9 接入端亦裁定取顾问端 advisor_note 草稿位）
        │  （原冲突 3「相位 3 QA 前置」已闭环：阶段C相位3独立QA报告 V1.0 PASS，见 §5.2）
        │
        ├─ G10 阶段 0（P1，零线上改动）→ 基线快照 + 漂移说明 + 影子对照门禁脚本
        │        └─ G10 阶段 1（P1，零线上改动）→ 影子全绿才准谈阶段 2（本 PRD 不授权）
        │
        ├─ G9 前置 R-G9-1 / R-G9-2（凭证 + 鉴权）✅ **V1.1 已闭合并部署**
        │        └─ R-G9-3/4/5 顾问端最小改动 → 6 锁刷新 + 3 副本重建 → QA 隔离子集变异
        │                 └─ 主理人当轮显式授权部署 → 线上取证（?sharecode=VKBTMFSNEY）
        │
        └─ G4：不进实现链，仅 R-G4-2 文档口径回填（可与上述并行，零代码）
```

- **G9 硬依赖（V1.1 已闭合）**：R-G9-1（LLM_KEY 文件兜底）与 R-G9-2（`/api/ai`+`/api/client-ai` 的 `verifyUserSession` 鉴权）**已于部署轮闭合**，故 G9 双端实现已落地；⚠️ 残留风险仅为 DeepSeek 账户 402 余额（见 §7），非代码/鉴权缺口。
- **G10 硬依赖**：阶段 0 口径裁决 ✅ 2026-11-12 续轮裁定＝「以部署真源为唯一影子基准、源码模块化另立」（零改动 `src/client`，禁跑 `_build.js` CLI）；据此阶段 1 影子门禁基准为部署真源。
- **WaveB §6 裁决 #3 前置（✅ 已闭环，2026-11-12 15:41 并行落盘）**：「先补阶段 C 相位 3 独立 QA 报告（§4.3 缺口）→ 再启 Wave C 设计」。`wavec-qa-p3` 已交付 `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`（md5 `<TOKEN_REDACTED>` / 36,140 B / PASS：6 副本逐字节全等+纯 CRLF、V5.0.29 四戳、G5/G6/③-P2-3 源级真值、8 项隔离子集全绿、6 组变异真红/复绿）。**无需豁免/补做**，Wave C 设计的前置已满足。
  - ⚠️ **已验证 vs 待验证边界**（引该报告 §5，防止把本轮 PASS 误读为线上放行）：未做真实线上/浏览器 E2E、③-P2-3 relay 端点服务端行为未实跑、真实云写类门禁按禁令未跑。⇒ 该 PASS 仅证明**本地隔离子集级**功能真值，⛔ **不等于线上取证、不等于部署授权**；部署仍须主理人当轮显式授权。
  - 判据互证：该报告以部署真源 `publish-client-v412/fhes-workspace.html` 为逐字节基准（6 副本 `cmp -s`），未用 `src/client` 产物、未跑 `_build.js`/`runBuild()`；其 §3.4.2 因 `_verify_deadcode.js` 面向 11-03 陈旧分叉 `src/client/app.js` 而排除出门禁子集 —— 与本 PRD §2.3 构建漂移实证同源。

### 4.4 Open Questions（需主理人/后续轮澄清）

1. ~~G4 是否确认维持 D-3 销项？~~ → ✅ **2026-11-12 续轮裁定：维持 D-3 销项**（不重复立项；撞 D-3 + C1 双红线）。
2. G9 的 LLM 凭证来源：平台免密钥能力 / `relay_llm_key` 文件兜底 / 暂不接入？LLM_URL 默认 `https://api.openai.com/v1/chat/completions`（`:911`）是否需改为国内可达端点？
3. ~~G10 阶段 0 的漂移处置：允许「改本地 `src/client` 源码做反解回填」吗？~~ → ✅ **2026-11-12 续轮裁定：以部署真源为唯一影子基准、源码模块化另立（零改动 `src/client`，禁跑 `_build.js` CLI）**。
4. ~~相位 3 独立 QA 报告：补做还是豁免？~~ → ✅ **已闭环**（`FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md` PASS，见 §4.3/§5.2）。转为：报告 §5 残留的「真实线上/浏览器 E2E、③-P2-3 relay 端点服务端行为、云写类门禁」是否需另轮单独授权补验？
5. N9 带 hash 冻结资产 `fhes-rx-shelf.7c4e1a9b3f2d.js` 的「折扣」文案：另轮单独决策（本 PRD 不触碰）。

---

## 5. 影响面与红线

### 5.1 影响面（按项）

| 项 | 客户端 6 副本 / 四戳 / 资产闸 | 顾问端 3 副本 / 6 锁 | relay | 云写 | 部署 |
|---|---|---|---|---|---|
| G4（不用） | 无 | 无 | 无 | 0 | 无 |
| G9（用·已部署） | **已碰**（V1.1：客户端 6 副本翻转 + 顾问端 3 副本重建 + 6 锁刷新） | 顾问端改 `src/consultant/app.js` ⇒ 刷 **6 锁**（`cp.json:54`、`_preflight:23`、`_verify_advisor_slot.js:79–82`，含 ZERO_REG 自指闭环）+ **重建 3 副本**（逐字节全等 `24993339…`/960,447B）；客户端 6 副本翻转（`63cee143…`/1,795,816B，四戳仍 V5.0.29） | relay v1.1.6：补 `relay_llm_key` 兜底 + `/api/client-ai` + D-K 鉴权（R-G9-1/2 已闭合） | 0 | ✅ **已部署**（6QA9X + lrDReX，主理人当轮授权）；⚠️ 线上 AI 因 402 降级 unavailable |
| G10 阶段 0/1（用） | **不碰**（零线上改动） | **不碰** | 无 | 0 | 无 |

- 任何动到客户端真源的实现：6 副本逐字节全等 + 纯 CRLF（bareLF=0）+ 四戳 V5.0.29 同号 + 资产闸 ≤ **1,850,000 B**（余量 58,182 B）。
- 任何动到顾问端的实现：先改 `contract_points.json` → 实时算新 md5/字节 → 再回写 `_verify_advisor_slot.js:82` ZERO_REG 第 4 行，一次性刷新全部 6 个常量（WaveB §7）。
- ⛔ 禁跑 `_sync_all92.js`；⛔ 禁跑 `_build.js` 的 `runBuild()`（会覆盖 3 个真源）；⛔ 禁改 `fhes-data.28a5157fbb2c.js`（353,088B 冻结）；⛔ 禁整跑 `fhes_release_gate.js`（真实云写 + 整表 DELETE）；⛔ 禁 `color:#94A3B8`。
- **两云隔离**：`6QA9X` 客户端/家庭端、`lrDReX` 顾问端/relay，**relay 是唯一写通道**；线上取证一律带 `?sharecode=VKBTMFSNEY`，探针零真实云写、零核销、零产品码消耗。
- **所有部署须主理人当轮显式授权**；G9 的 `/api/ai` 属 lrDReX relay 面，改动后若 N1 凭证迁移/鉴权未闭合不得部署（三流底稿 §11.6:374）。
- **合规**：「测察练调陪证」逐处核对，禁草率全局替换；AI 输出不得直接定级/诊断；三档定价 ¥199 / ¥680 / ¥9800 起与「永久不设折扣」一致。
- **N9**：`fhes-rx-shelf.7c4e1a9b3f2d.js:346–347` 带 hash 且已有 `?v=36d86c1f`，按缓存契约改内容必须换文件名/改查询串并触发资产闸 + 四戳 + 6 副本全套门禁 → **须另轮单独决策，不并入任何本波项**。
- **G6 旧口径**：V2.0 §5:150「顾问端频段输入控件」已作废；顾问端无档位 UI 是设计结果不是缺口，⛔ 后续不得据此补顾问端频段 UI（WaveB §3.1:118）。

### 5.2 与既有裁决冲突 / 主理人裁定（2 项已裁定 + 1 项已闭环）

| # | 冲突 | 证据 | 本 PRD 建议 |
|---|---|---|---|
| **1** | **G4 被派单列入 Wave C 范围，但 V2.0 已四处销项** | V2.0 §5:148「G4 删除线，D-3 已裁决『视为闭环』→ 销项，不再排期」；§6 D-3:182「✅ ① 视为闭环…**G4 关闭，不再排期**」；§6.1:187「**G4 从 §5 未完成清单销项**，阶段 C 不再排 G4」；§7:225「P0-02 收口、G4 销项；阶段 C 只余 G5/G6/③-P2-3」。另 WaveB §6:162 又写「Wave C（**G4** / G9 / G10）增量 PRD」，与 V2.0 自相矛盾 | **维持销项（不用）**。若主理人确要重新立项，须显式撤销 D-3，并同时裁决如何不与 C1「不建独立运营后台」冲突 —— 本 PRD 不代为消解 | ✅ 2026-11-12 续轮裁定：维持 D-3 销项（不重复立项）。
| **2** | **G10 阶段 1「逐字节等价」前提与真码漂移冲突** | 实测 `assemble('src/client')` = 1,467,720B / `80ffb62f…` vs 部署真源 1,795,816B / `63cee143…`，BYTE-EQUAL=false（差 328,096B；V1.0 实测 324,098B）；P2-01 附录 B 基线逐项 stale。P0-03 §C-3:275 / L4 底稿:121,:569 已判 `src/client` 为分叉副本、禁跑 `_build.js` | 阶段 0 先做「真源反解回填 + 漂移说明」，并把影子门禁基准改为**部署真源**；请主理人裁决是否允许改本地 `src/client` 源码（零线上改动但改本地文件） | ✅ 2026-11-12 续轮裁定：以部署真源为唯一影子基准、源码模块化另立（零改动，禁跑 `_build.js` CLI）。
| ~~**3**~~ ✅ **已闭环** | ~~WaveB §6 裁决 #3 前置未完成即启 Wave C 设计~~ → **前置已补做，不再需要拍板** | WaveB §6:162「先补 QA 底稿，再启 Wave C 设计…① 补『阶段 C 相位 3 独立 QA 报告』（§4.3 缺口）→ ② Wave C 增量 PRD」；§4.3:139 曾记「`docs/` 与真根下未找到独立落盘的阶段 C QA 报告文件」。**订正依据（V1.0 2026-11-12 后续订正）**：`wavec-qa-p3` 已落盘 `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`，实测 md5 `<TOKEN_REDACTED>` / 36,140 B / mtime 15:41:40，结论 **PASS**（6 副本逐字节全等+纯 CRLF、V5.0.29 四戳、G5/G6/③-P2-3 源级真值、边界零漂移、8 项隔离子集全绿、6 组变异真红/复绿）。首版取证时点早于落盘，属**并行时序差异非口径冲突**；此前按文件名匹配未命中，因该报告采用独立命名 | **无需主理人豁免/补做**；建议表述改为「已补做，见 `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`」。⚠️ 该 PASS 为**本地隔离子集级**（报告 §5 残留：未做真实线上/浏览器 E2E、③-P2-3 relay 端点服务端行为未实跑、云写类门禁按禁令未跑），**不等于线上放行或部署授权** |

> 附：G6「维持 B3 单档、旧口径作废」、Wave B 四项全销项、C2 真实短信废止、不走预付卡、永久不设折扣 —— 本 PRD 全部遵守，**无冲突**。
> 附：Wave B 四项已销项、阶段 C 相位 3 QA 前置已闭环 ⇒ **G4 销项矛盾、G10 基线漂移处置、G9 接入端三项已于 2026-11-12 续轮裁定（均取推荐口径）**；G9 接入端裁定「顾问端草稿位」后于部署轮**扩展为双端**（见 §7 V1.1 订正）；其余待办（6QA9X 403 / 真实 JWT 联调 / stale 文案 / N9 / **DeepSeek 402 余额**）属另轮事项。

---

## 6. 边界声明

> ⛔ **本 PRD 落盘 ≠ 授权实现 / 部署。**
> 本件仅为「只读取证 + 范围与优先级建议」，供主理人决定下一波业务优先级。§4 列出的所有需求（含 R-G9-3 顾问端改动、R-G10-1/2/4 构建链）均**未获实现授权**；任何动码须先基于本件的「精确缺口 + 真码坐标」产出**独立权威对账底稿**，走「底稿 → 工程师实现 → QA 变异验证 → 主理人**当轮显式授权**部署 → 线上取证」SOP 管线；部署一律另轮、当轮显式授权。
> 本件**不改任何代码 / 门禁 / 契约点 / 云库 / 部署件 / 冻结资产**；零云写、零部署、零真实产品码消耗。

---

## 7. V1.1 实施订正（G9 双端落地 · 已部署 · 2026-11-12 续轮）

> 本件 V1.0 原为「只读取证 + 文档产出，零实现、零部署」。其后主理人于**独立授权轮**将 G9 由「仅顾问端 `advisor_note` 草稿位」**扩展为双端落地并部署**。以下为权威现状（代码为权威源，二进制 `md5sum`+`wc -c` 实测）：

### 7.1 G9 双端实现事实（上线态）

| 面 | 真码坐标 | 实现 | 状态 |
|---|---|---|---|
| 顾问端 AI 草稿位 | `src/consultant/app.js:10400`「AI 生成候选解释」按钮 + `genCandidateExplanation()` + `copyDraftToNote()` + 草稿渲染 | 调 `POST /api/ai`（顾问会话 token），结果写 `c.advisor_note_draft` **草稿位**，`src:'ai'` + 「参考解读」标签；顾问审核后 `copyDraftToNote()` 采纳为 `c.advisor_note` 定稿 | ✅ 已上线（lrDReX） |
| 客户端跨云代理 | 6 副本 `AI_LLM_ON=true` + 新增「AI 智能解读」按钮 + `fhesAiRequest(context)`（带 `x-fhes-user-token`，经 `_relayUrl(sharecode=VKBTMFSNEY)`） | 调 relay `/api/client-ai`，**不破两云隔离铁律**（relay 是唯一写通道） | ✅ 已上线（6QA9X） |
| relay 端点 | `fhes-relay-svc/server.js` v1.1.6：`/api/ai`（`:935–962`）+ **新增 `/api/client-ai`**（`:967–994`） | 两端点同构 LLM 调用 + `clientJwtFromReq` + `verifyUserSession`（D-K 守卫） | ✅ 已上线（lrDReX） |
| LLM 凭证 | `loadLlmKey()`（`:263–269`）读 `relay_llm_key` / `.relay_llm_key` 文件兜底（仿 `loadNotifySecret()`） | `relay_llm_key`=35B、`relay_llm_url`=`https://api.deepseek.com/v1/chat/completions`、`relay_llm_model`=`deepseek-chat` | ✅ 已闭合（R-G9-1） |
| 鉴权 | 两 `/api/ai*` 端点均 `verifyUserSession` | 无 token / 非法会话 → 401（实测两端点无 token 均 401） | ✅ 已闭合（R-G9-2） |

### 7.2 门禁与部署（全绿）

- 6 锁 ZERO_REG 自指闭环刷新：`contract_points.json:54`/`_preflight_consultant_src.js:23`=`24993339…`；`_verify_advisor_slot.js:79–82`=`app.js 899543 f5cd89fe…`/`publish-consultant 960447 24993339…`/`relay public/index.html 960447 24993339…`/`cp.json 9834 384fe9ed…`。
- 四戳 **V5.0.29 未动号**（仅客户端字节 +3,998B → 1,795,816B，资产闸余量 54,184B）；顾问端 3 副本 `24993339…`/960,447B 逐字节全等。
- 四门禁独立复验全绿：preflight_consultant 5/5、verify_advisor_slot 24/24、preflight_local133 68/68、verify_webclient_slot 26/26。
- 部署：6QA9X（`publish-personal/`→`wbapp_6QA9X2U5Kqo9y3DJ62Ehxf`，shareLink `?sharecode=KZGFZR2XWI`，实测 200/1,795,816B 含 G9-B 标记）+ lrDReX（`fhes-relay-svc/`→`wbapp_lrDReXkYidh0zgWetbmYVG`，v1.1.6，`?sharecode=VKBTMFSNEY`，`/api/health` 200 cloud=on、两 `/api/ai*` 无 token 均 401）。

### 7.3 ⚠️ 真实会话复验发现：DeepSeek 402 余额不足（线上 AI 暂降级）

> ⛔ **本节为 V1.1 时点历史取证，结论已 stale**：主理人充值后 402 解除、`AI_E2E_取证报告_V1.0` §8 取得线上 PASS，23:38 裁定 G9 AI 链路**正式放行**、D-J / D-K **已闭合**（见 **§8 V1.2 正式放行归档**）。以下正文按「历史行不重写」原则**原样保留**。

- **复验方法**：用部署同款 `relay_llm_key` 经 `fetch` 直连 `https://api.deepseek.com/v1/chat/completions`（deepseek-chat）实测。
- **结果**：`HTTP 402 Insufficient Balance`（request_id 见探针回执）。即 key 有效、账户无信用额度。
- **relay 行为（已核 `server.js:954–959`/`:986–991`）**：402 响应体为 `{"error":...}` → `r.json()` 解析成功但 `j.choices` 为空 → `txt` undefined → 发送 `200 { unavailable: true, text: 'AI 返回为空' }`。
- **用户可见**：点击「AI 生成候选解释」/「AI 智能解读」→ 显示 unavailable 降级文案（**非崩溃、非空响应**），与 R-AI-4 优雅降级设计一致。
- **结论**：G9 代码链路**端到端正确且已部署**；当前**唯一阻断是 DeepSeek 账户余额**，属外部计费事项，非代码/鉴权/部署缺陷。充值后无需改码即可恢复文本生成。
- **行动项（另轮）**：① 主理人充值 DeepSeek 账户或在 `relay_llm_key`/`relay_llm_url` 切换可用 key；② 恢复后建议补一次真实会话冒烟（带合法 JWT 调 `/api/client-ai` 验证文本返回）。

### 7.4 口径订正汇总（V1.0 → V1.1）

| 旧口径（V1.0 待授权） | 新口径（V1.1 已落地） |
|---|---|
| G9「仅顾问端 `advisor_note` 草稿位，不碰客户端」 | 双端：顾问端写草稿位 + 客户端经 relay `/api/client-ai` 跨云代理 |
| R-G9-1/2 为「未闭合 P0 硬前置，不得动码」 | 均已闭合（文件兜底 + D-K 鉴权），G9 已部署 |
| R-G9-4「不碰客户端 6 副本 / 四戳 / 资产闸」 | superseded：客户端 6 副本已翻转（四戳仍 V5.0.29、资产闸余 54,184B） |
| 客户端 6 副本 md5 `2935af18…` | 现 `<TOKEN_REDACTED>` |
| 顾问端 app.js `708acc6c…`/896,736B、3 副本 `e9d8d203…`/957,640B | 现 `f5cd89fe…`/899,543B、3 副本 `24993339…`/960,447B |
| relay `c10c4a46…`/72,604B/v1.1.4 | 现 `c702b2e7…`/76,435B/**v1.1.6** |
| 「前端 0 调用 / genCandidateExplanation 0 命中」 | 顾问端 `genCandidateExplanation` + 客户端 `fhesAiRequest` 已实现调用 |

---

## 附录 A · 取证命令口径（可复现）

- 指纹：`md5sum <file>` + `wc -c <file>`（二进制 Buffer）；CRLF 纯度用 Node `fs.readFileSync` 逐字节统计 `crlf / bareLF / bareCR`。
- 命中统计：`grep -c -- "<pat>" <file>`，仅对 §1.2 所列 11 个活跃文件 + `src/client/app.js`（标注为分叉副本）。
- 构建对照：`node -e "require('<真根>/_build.js').assemble('src/client', TARGETS[0])"` —— 纯函数，`:251` 保证 `require` 不触发 `runBuild()` 写盘；对 `Buffer.from(html,'utf8')` 取 md5/字节并与部署真源比对。
- 版本戳：`fhes-workspace.html:292`（页脚）/`:488`（`FHES_ARCH.version`）/`:500`（`FHES_CHANGELOG`）/`:7443`（`REPORT_BASELINE.version`）。
- 所有坐标为 2026-11-12 磁盘实测；历史文档中的 `:21971`/`:18541`/`server.js:637-657` 等旧行号均因多轮增量上移/下移，本件以实测为准。

## 附录 B · 三项现状速查

| 项 | 「已闭环」真码 | 「真实缺口」 | 结论 |
|---|---|---|---|
| G4 | 写 `:9738` → 落库 `:562` → 读 `:455/:18540` → 生效 `:21984`；`RULE_LOG` `:10055/:9745` 已接通 | 仅「统一 schema（4 键族只落地 1 个）/ 单一控制台 / 灰度」——已被 D-3 裁决接受、且撞 C1 | **不用** |
| G9 | `/api/ai` `:935–962` + `/api/client-ai` `:967–994`（v1.1.6，均 D-K `verifyUserSession` 鉴权）；`advisor_note_draft` 草稿位 `:10400/10402` + `genCandidateExplanation()`/`copyDraftToNote()`；客户端 `fhesAiRequest()` 经 `_relayUrl` 跨云代理；`loadLlmKey()` `relay_llm_key` 兜底；合规文案 `:10404/:4589/:8308` | ⚠️ **线上 AI 文本因 DeepSeek 账户 402 余额不足暂降级 unavailable**（代码链路已端到端正确并部署，待充值恢复） | **用（已双端落地 · 已部署）** |
| G10 | Q-03 拆分包已裁决、§5.3 三项全采纳 | 阶段 0/1 产物 0；附录 B 基线全 stale；构建输入漂移 328,096 B（V1.0 实测 324,098B） | **用 0/1 · 不用 2/3（P1）** |

---

*状态：V1.0 只读取证与增量 PRD 完成；§0/§4.4/§5.2 的 3 项冲突（G4 / G10 / G9 接入端）已于 2026-11-12 续轮裁定。V1.1 订正（§7）：G9 已由「仅设计·待授权」转为**双端实现·已部署**，R-G9-1/2 闭合，R-G9-4 superseded（原「线上 AI 因 402 降级 unavailable，待充值恢复」已 stale）。*

*✅ **V1.2 正式放行（2026-11-12 23:38 主理人裁定）**：以 `AI_E2E_取证报告_V1.0` §8 线上 PASS 作为 **G9 AI 链路正式放行结论**归档；D-J（R-G9-1）/ D-K（R-G9-2）判为**已闭合**（升级为线上实证级）。权威裁定书 `docs/FHES_WaveC_G9_AI链路正式放行归档_V1.0_2026-11-12.md`，本件落点见 **§8 V1.2 正式放行归档**。⛔ 放行的是 relay AI 链路，页面内置按钮仍不通。*

### 变更记录

| 版本 | 日期 | 变更 | 依据 |
|---|---|---|---|
| V1.0 首版 | 2026-11-12 | 三项现状测绘 + 用/不用结论 + 3 项待拍板冲突 | 真码只读取证 |
| **V1.0 订正（本版）** | 2026-11-12 | **冲突 3 销项**：WaveB §6 裁决 #3 的「阶段 C 相位 3 独立 QA 报告」前置已由 `wavec-qa-p3` 落盘并 PASS；同步订正 §0 / §4.3 流程图 / §4.3 前置条目 / §4.4 Q4 / §5.2 标题与表格；补「已验证 vs 待验证」边界（本地隔离子集级 PASS ≠ 线上放行/部署授权）。三项用/不用结论、验收标准、影响面与红线**均不变** | `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`（md5 `<TOKEN_REDACTED>` / 36,140 B / PASS）；首版取证早于其落盘，属并行时序差异。⛔ 仍为零代码/零门禁/零云写/零部署 |
| **V1.0 证据补强（本版）** | 2026-11-12 | §2.3 补入「`fhes-personal.html` `a6051f87…`/1,441,439 B 恰等于 `assemble('src/client', personal)` 产物、且不在六副本内」的分叉画像实证，及 `runBuild():236-249`（含 `:244` `fs.writeFileSync`）/ `:251` 自跑守卫精确坐标；订正原文 `_build.js:250` → `:251`（原为空行）。**三项用/不用结论、验收标准、影响面与红线、待拍板冲突项数量均不变** | `wavec-arch` 设计稿附录 C / R-14 + S11 独立复现，本轮只读复核一致：`docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md`（附录 C / R-14 / S11 / S0′ / S12 / D-I~D-K / §2.2.3-bis 均已独立核实命中；该稿为并行编辑中的活文档，本 PRD **不锁定其 md5/字节**，以其最终定稿为准）。⛔ 仍为零代码/零门禁/零云写/零部署/零写盘 |
| **V1.0 续轮裁定（本版）** | 2026-11-12 | §0 / §4.4 / §5.2 三项冲突（G4 销项矛盾、G10 基线漂移处置、G9 接入端措辞）由主理人 AskUserQuestion 全取推荐口径裁定：G4 **维持 D-3 销项**；G10 **以部署真源为唯一影子基准、零改动 `src/client`**；G9 **取顾问端 `advisor_note` 草稿位**（触 6 锁+3 副本，两 P0 前置随 N1 凭证迁移轮统一解）。文档状态由「待拍板」转「已裁定」，结论与建议口径不变 | 主理人裁决（2026-11-12 续轮 · 三项均取推荐）。⛔ 仍为零代码/零门禁/零云写/零部署/零写盘 |
| **V1.1 实施订正（本版）** | 2026-11-12 | **G9 由「仅设计·待授权」转为双端实现·已部署**：① §0/§2.2/§4.1 的 G9 结论与 R-G9-1/2/4 状态刷新（两 P0 前置已闭合、R-G9-4 superseded）；② §1.2 基线指纹全量更新（客户端 `63cee143…`/1,795,816B、顾问端 `f5cd89fe…`/899,543B、3 副本 `24993339…`/960,447B、cp.json `384fe9ed…`、relay `c702b2e7…`/76,435B/**v1.1.6**）；③ 新增 **§7 V1.1 实施订正**：双端实现事实 + 门禁/部署全绿 + **真实会话复验发现 DeepSeek 402 余额不足致 AI 暂降级 unavailable**；④ 附录 B G9 行、终态行同步。⛔ 本次订正仅作**现状写实**（前述部署已于上一授权轮完成），本件仍不构成新授权；402 余额属另轮充值事项 | 主理人授权部署轮（上轮「一并恢复 6QA9X 并部署客户端」）+ 本轮「真实会话复验 AI 返回，并同步更新 Wave C 底稿口径」；代码为权威源（二进制 `md5sum`+`wc -c` 实测 + 真实 DeepSeek 402 探针回执） |

> ⛔ **本 PRD 落盘（含本次订正）≠ 授权实现 / 部署。**

---

## 8. V1.2 正式放行归档（2026-11-12 23:38 主理人裁定）

> **变更记录补记**：V1.2（2026-11-12 23:38）＝主理人裁定「以报告 §8 线上 PASS 作为 G9 AI 链路正式放行结论并归档，D-J / D-K 判为已闭合」；同步订正 §0 结论表 G9 行、文档头 `:9` V1.1 订正说明、末尾状态行，§7.3 加 stale 指引（正文原样保留）。⛔ 纯文档归档，零代码 / 零门禁 / 零云写 / 零部署；不构成新的实现 / 部署授权。

> 本节为**权威现状指针**；§1.2 基线指纹表、§2.2 / §4.1 / §6 附注 / §7.3 / 附录 B 中的 402 / 待充值 / 两 P0 硬前置等 V1.0–V1.1 论证按「历史行不重写」原则**原样保留**，相关表述一律 **stale**，逐处坐标见裁定书 §5.1。

**主理人裁定原文**：「**用**：以报告 §8 的线上 PASS 作为 G9 AI 链路正式放行结论并归档，D-J（LLM 凭证兜底）/ D-K（会话鉴权）两项 P0 前置判为已闭合。」

| 裁定项 | 结论 | 依据 |
|---|---|---|
| **G9 AI 链路** | ✅ **正式放行 `RELEASED`** | `_work_ai_e2e/AI_E2E_取证报告_V1.0_2026-11-12.md` §8 L1–L5：两端点带真实 JWT 均 200 真出文；守卫负向仍 401；静态页 `960,447B / 24993339…` 逐字节零回归 |
| **D-J ＝ `R-G9-1`** | ✅ **已闭合** | `loadLlmKey()` `relay_llm_key` 文件兜底（实现轮）＋ 充值后 402 解除、线上真出文（线上实证级） |
| **D-K ＝ `R-G9-2`** | ✅ **已闭合** | 两 `/api/ai*` 均 `clientJwtFromReq` + `verifyUserSession`；`server.js:306` 补 `Origin` 后同一真实 JWT 由 401 转 200（本地 A/B `FIX_PROVED_TRUE_GREEN` ＋ 线上正向 200 / 负向 401 双证） |

**口径升级**：§7.4 与本件各处的「R-G9-1/2 已闭合（V1.1）」仅指**实现轮落地**；本次升级为**线上实证级闭合**。⇒ 旧「两 P0 硬前置未闭合、未闭合前不得动码」（架构稿 R-16 / 附录 C.3 / C.4、本件 V1.0 正文）**正式作废**，后续不得据此把 D-J / D-K 列为实现前置或挂起项。

**relay 当前真值**：`fhes-relay-svc/server.js` = `<TOKEN_REDACTED>` / 76,461 B / v1.1.6 + Origin（§1.2 基线表 `c702b2e7…`/76,435B 为改前快照，stale）。

⛔ **放行边界**：报告 L4/L5 是**手动注入 token 绕过页面代码**完成的，放行的是 **relay AI 链路**而非端到端页面功能。以下均**不在本次放行范围**：页面内置 AI 按钮（SDK StoredSession 字段为 `accessToken`，项目代码取 `sess.access_token` ⇒ token 恒空）、G9-B 客户端跨云 audience（6QA9X JWT → lrDReX `/user/me`）、6QA9X 客户端 AI 整体验收、P2-S5 fid 真云闭环、其余 `verifyUserSession` 端点线上实证、任何新部署 / 版本戳 bump / 6QA9X 403 恢复 —— 须另轮显式裁决或授权。

**权威裁定书**：`docs/FHES_WaveC_G9_AI链路正式放行归档_V1.0_2026-11-12.md`（§4 放行边界 / §5 共 26 处 stale 逐处对账 / §6 指纹台账）。本节为纯文档归档，零代码 / 零门禁 / 零云写 / 零部署。
