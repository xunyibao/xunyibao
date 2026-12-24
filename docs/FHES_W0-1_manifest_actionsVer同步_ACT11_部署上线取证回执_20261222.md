# FHES W0-1：model-manifest.json `actionsVer` 同步 `ACT/1.1` — 部署上线取证回执

- 日期：2026-12-22（22:5x）
- 授权：主理人显式「先授权 W0-1，把 actionsVer 同步成 ACT/1.1」
- 性质：单文件单字段版本源对齐，零新功能、零算法改动

## 一、问题与目标
L1+L2+L3 上线时 `actions.js` 已升 `ACT/1.1`/`6bd12d82e2f6605d`/68 案例，但 `model-manifest.json` 的 `actionsVer` 仍 `ACT/1.0`。`server.js:modelPaths().actions.verKey='actionsVer'` ⇒ `currentVersionOf('actions')` 仍返回 `ACT/1.0`，与 `/v1/model/version.actionsVersion=ACT/1.1` 矛盾，违反 manifest 单一版本源，且会挡住阶段⑥归档的 admin `expectVersion` 前置校验。

## 二、唯一改点（字节安全）
- 文件：`fhes-model-svc/model-manifest.json`
- 改动：`"actionsVer": "ACT/1.0"` → `"actionsVer": "ACT/1.1"`（等长，仅 1 字节 `'0'→'1'`）
- 指纹：`1e8006e56b2f0a67aa526d0b7c2ed84f`/276B → **`14d7eafed52bf16707c5736ce829597c`/276B**
- 行尾：纯 LF11，改前改后逐项全等（CRLF0/LF11/CR0/裸LF11/裸CR0），零漂移
- 反向重放：从改后文件精确回退逐字节全等于基线
- 回退点：`.w01_manifest_baseline_20261222/model-manifest.json` = `1e8006e5`
- 其余 8 个 manifest 字段（schema/algoVer/surveyVer/promptVer/ragVer/reportTemplateVer/svcVer/updatedAt）逐字零变

## 三、本地契约校验 `verify_w01_local.js`：PASS 9 / FAIL 0
manifest.actionsVer = actions.VERSION = `ACT/1.1`；`modelPaths().actions.verKey=actionsVer`；`currentVersionOf('actions')=ACT/1.1`；阶段⑥归档 `expectVersion=ACT/1.1` 放行、旧 `ACT/1.0` 触发 `PRECONDITION_FAILED`；其余 8 字段零变。

## 四、线上取证（无损探针 + 版本端点）
无损探测法：POST `/v1/admin/model/apply`，合法 actions 源码 + 哨兵 `expectVersion='__W01_PROBE_SENTINEL__'` ⇒ 必返 409 `PRECONDITION_FAILED` 且回显 `current=<manifest真实值>`，在写文件前返回，零写入副作用。

| 阶段 | 探针 `currentVersionOf('actions')` | `/v1/model/version` actionsVersion | 写入 |
|---|---|---|---|
| 改前 | `ACT/1.0`（证实不一致） | `ACT/1.1` | 零写入 |
| 改后 | **`ACT/1.1`** | **`ACT/1.1`** | 零写入 |

改后 `/v1/actions/version`：`ACT/1.1`/`6bd12d82e2f6605d`/68/34/A7B19C42；`/v1/model/version`：`manifestVersion=FHES_MODEL_MANIFEST/1`、`promptVersion=IPT/1.2`、`ragVersion=RAG/1.0`、`actionsVersion=ACT/1.1`、`actionsDigest=6bd12d82e2f6605d`。三方（manifest.currentVersionOf / model.version / actions.version）一致。

## 五、全量回归（确认零波及）
- 模型云零改项 `verify_model_unchanged_live.js`：**PASS 25 / FAIL 0**（含无损探测后线上 actions 仍 `ACT/1.1`/`6bd12d82e2f6605d`/68）
- `actions.js ACT/1.1` `verify_actions_act11_live.js`：**PASS 10 / FAIL 0**
- 本地产物指纹：`actions.js` `d08af67a`、`server.js` `6f7736fc`、relay `047806b1`、ADV `6a54ac74`、CLI `c682d47f` 全部零改

## 六、结论
W0-1 完成，manifest 单一版本源自洽，阶段⑥归档 `expectVersion` 前置校验已对齐 `ACT/1.1`。仅部署模型云 1 次（`verified=true`），未触及 relay/ADV/CLI，未改线上其它文件。

- 部署工具返回：`verified=true`，链接/沙箱/appId 复用，genie `C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.wbapp_tAnCM5F402F3Ri2f2fqsZG.genie`
- 模型云：https://fhes-model-svc.app.workbuddy.host/?sharecode=M4RPGIZME6
