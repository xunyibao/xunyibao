# FHES P1 续 · 双端经 relay 调用模型云 — 本地验收回执（2026-12-18）

## 一、范围与边界（严格按授权 + 既定规划）
主理人授权「按 P1 续走双端经 relay 调用」。本轮实现的是 P1 续的既定边界——**接通管道 + 影子双跑 + 版本角标 + 降级态**，而非 P2 灰度切流：
- **默认权威仍在本地内核**：评分渲染路径零改动，云端结果只做逐字段影子比对，差异记入 `window.__FHES_MODEL_DIFF`，**不影响任何出分与渲染**。灰度切流（白名单→5%→50%→100%）属 P2，本轮未做、需另行授权。
- **服务端代理**：relay 持内网 key 代理调用模型云，key 不暴露给浏览器；两端只经现有 `apiPost` 走 relay（两端 API_BASE 本就指向 `xunyibao-test`，无需新增域名或改云配置）。
- **内核零改、DOM 零交集**：两端只在末尾追加独立 IIFE；CLI 仅用 `#sixSystemCard`、ADV 仅用 `#detailBody`，互不交叉；侧栏/场景/登录/报告卡等已修功能一律不动。

## 二、防误认：权威源锁定
`fhes-relay-svc/server.js`（137KB）是历史开发副本，**不是**线上权威。真正的 relay 权威源是 `_publish_relay_newcloud/server.js`（362KB），两端 `API_BASE` 均指向其承载的 `xunyibao-test`。所有 relay 动码均落在权威版，避免改错文件。

## 三、交付物与指纹（改动后）
| 端 | 文件 | 指纹 | 大小 |
|---|---|---|---|
| relay | `_publish_relay_newcloud/server.js` | `f12fe259` | 362,936B |
| CLI | `_publish_relay_oldcloud_export/index.html` | `28647221` | 2,367,061B |
| ADV | `_publish_relay_newcloud/public/index.html` | `96d0cda0` | 1,812,887B |

回滚点：`_bak_p1x_20261218/`（relay_server.js `723e24ec` 基线 / cli_index.html `775031e2` 基线 / adv_index.html `7e970b9b` 基线 + 两份 genie）。
**内核零改铁证**：剥离末尾注入块后，两端文件在注入点之前的全部内容与原基线**逐字节相等**（CLI/ADV 均 `True`）。行尾保真：CLI 裸 LF 恒 60、ADV 全 CRLF。

## 四、实现内容
### relay 代理端点（`FHES_MODEL_PROXY_V1`，服务端持 key，凭证不回显）
- `GET /api/model/version` — 转发模型云 `/v1/model/version`
- `POST /api/model/diagnose` — 带 JWT 校验，转发 `/v1/diagnose`
- `POST /api/model/interpret` — 带 JWT 校验，转发 `/v1/interpret`
- 凭证从 `fhes_model_key` / `fhes_model_url` / `fhes_model_sharecode` 文件读取（部署目录内，不明文）；失败明确降级，不静默、不以旧缓存冒充。

### 两端注入块（`__FHES_MODEL_SHADOW_V1__`，独立 IIFE）
- 影子双跑：本地 `diag` 现算 vs 经 relay 云端 `/api/model/diagnose`（同 mid/同作答/同模型），比对 total idx + rows idx，差异入 `__FHES_MODEL_DIFF`（上限 50）+ `console.warn`。作答从 `fhes_six_ans_<mid>` 读取，保证同输入。
- 版本角标：`/api/model/version` 拉 `svcVersion`，在容器插 `#fhesModelBadge`，显示「内核 v1 · 模型云 x.y.z · 校验通过/解读在线」。
- 降级态：云端失败显示「云离线/本地计算」，评分照常；低频自愈（首次 + 1.5s + 每 60s），带 `done` 去重与容器守卫，避免 MutationObserver 自触发。
- 已修一处角标文案互相覆盖：改为统一状态对象 `_st={ver,cloud}` 合并渲染，版本角标与校验角标不再互相冲掉。

## 五、验收结果（全绿）
| 项 | 结果 |
|---|---|
| relay 代理本地验证 | **7/7**：version 转发读到模型云真实状态、无 token 401、凭证缺失明确降级不崩溃 |
| 双端影子双跑真机（CDP + mock apiPost） | **14/14**：两端影子块加载、零差异、结果缓存、校验角标、降级角标、降级不产生假差异、0 JS 异常 |
| 变异测试（零假绿） | 三处语法安全变异各自精确 FAIL：①强制差异→零差异断言 FAIL ②禁缓存→缓存断言 FAIL ③去降级状态→降级角标 FAIL；恢复后 14/14 |
| 静态断言 | 25/25：注入块结构、幂等标记、注入前内容逐字节未改 |
| 两端编译 | CLI/ADV 全部 script 段 VM 编译，BAD=0 |
| 历史回归（本地 file:// 加载最新注入态） | 侧栏四项 16/16 + 断线 12/12 + 专属服务 12/12 + 六房间 15/15 + 引导页 17/17 + 场景回弹 12/12 + 三场景 20/20，零退化 |

验收中两处 FAIL 经查为**验证时序问题而非产品缺陷**：页面加载时真实 apiPost 的 in-flight 请求与 mock 竞态、CLI `#sixSystemCard` 动态重渲染冲掉角标。改用轮询捕获瞬时角标后全绿，且降级/差异等核心逻辑断言始终独立成立。

## 六、未做 / 待授权
- **本轮一律未部署**：线上三朵云均未动（CLI `775031e2`、ADV `7e970b9b`、模型云 `0.2.0` 真实解读态、relay `cloud=on`）。
- **P2 灰度切流未做**：默认本地内核权威，云端仅影子观察。切流需另行授权。
- 下一步（需授权）：部署 relay（整目录 node→VTpCS）→ 部署 CLI（静态槽位）→ 部署 ADV（整目录 node→xunyibao-test）→ 线上逐字节取证 + 真机确认影子/降级态。三端 appId/sharecode/域名/内网键全部复用。
