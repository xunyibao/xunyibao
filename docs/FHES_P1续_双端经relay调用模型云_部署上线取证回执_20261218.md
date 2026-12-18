# FHES P1 续 · 双端经 relay 调用模型云 — 部署上线取证回执（2026-12-18）

## 一、部署结论
主理人授权「授权部署三端」后，按 relay → CLI → ADV 顺序覆盖部署，三端 appId/sharecode/域名/内网键全部复用，非新建应用。

| 端 | 槽位 | 覆盖前 → 后 | 结果 |
|---|---|---|---|
| relay | `_publish_relay_newcloud`（整目录 node → xunyibao-test） | 线上 server 无 `/api/model/*` → `f12fe259` | `verified=true`/http-service，sandbox `d4946504...` 不变 |
| ADV | 同上目录 `public/index.html`（随 relay 整目录一并上传） | `7e970b9b` → **`96d0cda0`** / 1,812,887B | 逐字节一致、CHANGED_OK |
| CLI | `_publish_relay_oldcloud_export`（static → advisor-workbench） | `775031e2` → **`28647221`** / 2,367,061B | `verified=true`/web-page，sandbox `bf417f7e...` 不变 |

分享链接（均复用）：
- CLI：https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY
- ADV / relay：https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E

**前往「设置—数据管理—应用」中管理已发布的应用。**

## 二、上线前取证与回退点
- 上线前线上基线：CLI `775031e2`/2,363,008B、ADV `7e970b9b`/1,808,996B、relay `fhes-sync-bridge ok (cloud=on)`、`GET /api/model/version` 404（新端点未部署）。
- 回退点：`_bak_p1x_live_20261218/`（cli_index_before `775031e2`、adv_index_before `7e970b9b`、两份 genie、relay_server_injected_backup `f12fe259`）+ 代码级 `_bak_p1x_20261218/`（relay `723e24ec`、CLI `775031e2`、ADV `7e970b9b`）。

## 三、线上逐字节取证（全绿）
- CLI：线上 `28647221`/2,367,061B 与部署源 `cmp` 全等，与上一版 CHANGED_OK，注入块标记在线（3 处）。
- ADV：线上 `96d0cda0`/1,812,887B 与部署源 `cmp` 全等，与上一版 CHANGED_OK，注入块标记在线（3 处）。
- 内核零改：本地已证剥离注入块后两端注入点前与原基线逐字节相等；本轮只追加末尾独立 IIFE。

## 四、线上功能取证（全绿）
| 项 | 结果 |
|---|---|
| relay health | `fhes-sync-bridge ok (cloud=on)` HTTP200 |
| relay `GET /api/model/version` | HTTP200 `source=relay`，成功转发模型云真实状态 `0.2.0`/`llmConfigured=true`/`deepseek-chat`；**响应无 key，凭证不回显** |
| relay `POST /api/model/diagnose` 无 token | HTTP401（JWT 闸生效） |
| 线上影子双跑真机 | **14/14**：两端影子块加载、零差异、结果缓存、校验/降级角标、降级不产生假差异、0 JS 异常（CDP + mock apiPost） |
| 真实链路零漂移 | 模型云直连 diagnose（内网 key）total **57** / rows **[50,60,83,25,null,50]** 与本地 kernel 逐值一致 |
| 模型云解读态 | `svcVersion=0.2.0`/`llmConfigured=true`，未受本轮影响 |
| 线上历史回归 | 侧栏四项 16/16 + 断线 12/12 + 专属服务 12/12 + 六房间 15/15 + 引导页 17/17 + 场景回弹 12/12 + 三场景 20/20，零退化 |

## 五、边界与遗留
- **默认本地内核权威**：本轮为 P1 续（接管道+影子双跑+版本角标+降级态），未做 P2 灰度切流；线上用户出分仍走本地内核，云端仅影子观察，差异入 `__FHES_MODEL_DIFF` 不影响渲染。切流须另行授权。
- 线上影子验证用 mock apiPost（合成登录态无法过 relay JWT），真实云端链路一致性由 relay 代理转发 + 模型云直连逐值比对独立证明（见上表）。合成账号下报告内容空态属预期，真实账号随报告出现的影子比对与版本角标需人工走查。
- 回退：CLI/ADV 覆盖回 `_bak_p1x_live_20261218/` 对应 before 文件并重新部署；relay 用 `relay_server_injected_backup.js` 或代码级 `723e24ec` 基线重部署。

## 六、文档
- 本回执 + `FHES_P1续_双端经relay调用模型云_本地验收回执_20261218.md` + `FHES_P1续_双端经relay调用模型云_实施规格_20261218.md`。
- 记忆：daily log `2026-12-18.md` 与长期笔记 `MEMORY.md` 当前态已同步。
