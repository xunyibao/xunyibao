# FHES P1 续：双端经 relay 调用模型云 · 实施规格（2026-12-18）

## 一、授权与边界
- 主理人授权：「按 P1 续走双端经 relay 调用」。
- 本轮范围：接通 CLI/ADV → relay → 独立模型云的服务端代理管道；加影子双跑能力；加模型版本角标与明确降级态；**保留本地内核兜底**。
- 灰度开关 `fhes_model_read_mode` **默认 `local`**：评分权威仍在本地内核，线上行为零变化、零功能回归。切流（whitelist→5%→50%→100%）属 P2，需另行授权，本轮不切。
- 铁律：内核零改、双端 DOM 零交集、侧栏/场景/登录等已修功能一律不动、不向浏览器暴露模型云内网 key。

## 二、取证结论（只读，已验证）
| 项 | 结论 |
|---|---|
| 两端云调用 | CLI 与 ADV 的 `API_BASE` 均指向 relay 新云 `https://xunyibao-test.app.workbuddy.host`，`RELAY_SHARECODE=7JURFAAY5E`；两端本就经 relay 走数据，无需新增域名配置 |
| relay 权威源 | **线上权威 = `_publish_relay_newcloud/server.js`（`723e24ec`/359060B）**；`fhes-relay-svc/server.js`（137751B）是历史开发副本，两者已分化，禁止改后者 |
| relay 部署 | 整目录 node，genie `wbapp_VTpCS5dkUaWmo6a6m2t7S9`（询易宝测试云），health `fhes-sync-bridge ok (cloud=on)` |
| relay 出网先例 | server.js 已 `fetch` 外部域名（api.openai.com），服务端出网可行，正是绕开浏览器 Origin 限制的既定做法 |
| 内核 API | CLI `window.__sixSysApi={diag,card,refresh,tierOf,systems,algo}`、ADV `window.__advSixSysApi={diag,algo,systems,tierOf}`，均同步返回 |
| 模型云 API | `POST /v1/diagnose`、`/v1/report/compose`、`/v1/interpret`、`/v1/six/evaluate`；需头 `x-fhes-model-key`，URL 需 `?sharecode=M4RPGIZME6`；`GET /v1/model/version` 可读状态 |
| 模型云凭证 | 域名 `https://fhes-model-svc.app.workbuddy.host`、sharecode `M4RPGIZME6`、内网 key（`mkey_`，仅存 relay 部署目录文件，不明文入文档） |

## 三、relay 新增代理端点（服务端持有内网 key）
新增以下端点，均走 relay 既有鉴权惯例（沿用 `x-fhes-user-token` / `verifyUserSession`，与 `/api/ai` 一致），密钥只从部署目录文件读、不回显：

| 端点 | 行为 |
|---|---|
| `POST /api/model/diagnose` | 收 `{system,answers,mid,model}`，服务端带内网 key + sharecode 转发模型云 `/v1/diagnose`；成功原样返回 `{ok,version,traceId,data}`；失败返回 `{ok:false,degraded:true,reason}`（HTTP200，绝不静默给错分） |
| `POST /api/model/interpret` | 收 `{system,answers,mid,model,role,audience}`，转发模型云 `/v1/interpret`；失败降级字段明确 |
| `GET /api/model/version` | 转发模型云 `/v1/model/version`，供前端显示版本角标；失败返回本地未知态 |
| 超时 | 15s AbortController；失败不重试洪泛 |

- 凭证文件：`fhes_model_key` / `fhes_model_url` / `fhes_model_sharecode`，放 relay 部署目录（与 `relay_llm_key` 同范式）。文件缺失→端点返回 `degraded:true`，不影响 relay 其他功能。

## 四、双端改造（最小侵入，内核零改）
两端各追加一个独立 IIFE 块（末尾 `rfind('</body>')` 注入、幂等标记、CRLF 保真）：

1. **影子双跑**：调用 `window.__sixSysApi.diag(system,mid,model)`（本地，权威）得本地结果；同时异步经 relay `/api/model/diagnose` 取云端结果，逐字段比对（total/rows/source），差异记入 `window.__FHES_MODEL_DIFF`（数组，上限 50）并 `console.warn`，供验收取证。**绝不改动本地 diag 返回值、不覆盖任何 UI 渲染**。
2. **版本角标**：异步取 `/api/model/version`，在报告卡容器（CLI `#sixSystemCard`、ADV `#detailBody` 内的三体系卡）以一个小角标显示 `内核 v1 · 云 M4RPGIZME6`，用 `MutationObserver`（带 `if(host&&!badge)` 守卫）避免自触发；纯新增 DOM，不动现有卡片结构。
3. **降级态**：云端不可用时角标显示「云离线·本地计算」，文案明确；评分始终来自本地内核，不受影响。
4. **灰度开关**：读 `localStorage['fhes_model_read_mode']`，默认 `local`；仅当显式设为 `cloud` 且云端返回有效结果时，影子结果才写入 `window.__FHES_MODEL_SHADOW` 供未来切流使用——本轮不接渲染，故线上行为不变。

## 五、验收标准（零假绿）
| 项 | 标准 |
|---|---|
| relay 代理 | 本地起服务：带 token 调 `/api/model/diagnose` 成功返回且与模型云逐值一致；移除凭证文件→返回 `degraded:true`；无 token→401；语法编译过 |
| 变异测试 | 故意破坏代理转发（改错 URL）→断言精确 FAIL；破坏降级字段→精确 FAIL；恢复全绿 |
| 双端静态 | 追加块锚点、幂等标记、CRLF、编译 BAD=0；内核 `diag` 函数体逐字节未改 |
| 双端真机 | CDP 坐标点击：报告中心/三体系卡正常显示（功能零变化）；`window.__FHES_MODEL_DIFF` 为空（云端与本地逐值一致）；角标出现；断网模拟→角标降级文案、评分仍在 |
| 历史回归 | 断线12 + 专属12 + 六房间15 + 引导17 + 场景12 + 三场景20 + 侧栏16 全过 |
| 线上取证 | 三端逐字节/指纹一致；relay 代理端点线上成功；双端线上影子双跑零差异；health cloud=on |

## 六、回滚
- relay：恢复 `_bak_p1x_20261218/relay_server.js`（`723e24ec`）整目录重部署。
- CLI：恢复 `_bak_p1x_20261218/cli_index.html`（`775031e2`）静态槽位重部署。
- ADV：恢复 `_bak_p1x_20261218/adv_index.html`（`7e970b9b`）整目录 node 重部署。
- 灰度开关：任何端清 `localStorage['fhes_model_read_mode']` 即回本地权威。

## 七、部署次序（同一授权下）
1. relay 新云整目录 node（含代理端点 + 凭证文件）→ 先上线，确认代理可用。
2. CLI 静态槽位 → 上线影子双跑（此时 relay 已就绪）。
3. ADV 整目录 node → 上线影子双跑。
4. 线上逐端取证 + 历史回归 + 回执记忆。

## 八、下一步（P2，另行授权）
灰度切流：白名单→5%→50%→100%，每档 24h 观察，差异计数为零方可推进；稳定后 P3 删本地内核瘦身。本轮一律未切流。
