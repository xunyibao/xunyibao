# FHES 8 点温度 · temp8Algo 多算法版本并存 · 部署上线取证回执（2026-12-20）

> 主理人已放行两次部署（第①次 model、第②次 ADV+relay+CLI 一并放行）。D6 分两次依次执行，三端全部 `verified:true`、链接/appId/沙箱全复用。
> 权威以「部署源指纹 + 线上当前态 + 回退点」三者一致为准。

## 一、部署执行（两次，三端全部成功）

| 次 | 端 | 目录/形态 | 部署前(③态) → 线上(temp8Algo态) | 验证 |
|---|---|---|---|---|
| ① | model | `fhes-model-svc` / node 独立 | `311c1ea2` → `98cf2882` / 32,356B | `verified:true`，沙箱 `pshisnok…` 复用，`deployedAs=http-service` |
| ② | ADV+relay | `_publish_relay_newcloud` / 整目录 node | relay `8360aeae`→`a3f829a0`/399,629B；新配置 `b5c1763b`/37B；ADV `158a84a4`→`8f1ae2a8`/1,853,831B | `verified:true`，沙箱 `d4946504…` 复用 |
| ② | CLI | `_publish_relay_oldcloud_export` / static | `8c8b0e24` → `bb316a29` / 2,418,203B | `verified:true`，沙箱 `bf417f7e…` 复用 |

- 部署前对账：部署源五文件指纹 = 闸口回执，回退点 `.temp8_algo_baseline_20261220/` ③态齐备，线上仍③态未污染。
- 行尾保真：CLI 裸LF60/裸CR76/CRLF5733，model/relay/ADV 全 CRLF，逐字节未污染。

## 二、上线铁证（服务端）

| 铁证 | ③态 | temp8Algo 态（实测） |
|---|---|---|
| model `/v1/model/version` | `temp8Algo:'TEMP8/1.0'`，无 `temp8Algos` | **`temp8Algos:['TEMP8/1.0']`** |
| relay `/api/model/gray` | `temp8:{mode,ratio,algo,hits,misses}` | **`temp8:{...,algo:'TEMP8/1.0',algoRoutes:[],hits,misses}`** |
| 未知版本头 evaluate | 无版本闸 | **`400 UNKNOWN_TEMP8_ALGO`**（`unknown temp8 algo: TEMP8/9.9`） |
| CLI/ADV 角标代码 | 0 | 各 **1**（`s.cloudAlgo||s.algo`） |

- relay health `fhes-sync-bridge ok (cloud=on)`，HTTP200。
- 鉴权闸全不退化：evaluate 无token `401`、history 无token `401`、model GET 无key `403`。

## 三、线上真机验收

- **①②回归** `_only12_live_verify.js` **16/0**：同意链 temp8 项、customer_key 透传、cloudHist 走 `/api/temp8/history`、③灰度标记前端全0（③/temp8Algo 前端零改符合设计）、零新增 JS 异常。
- **temp8Algo 角标** `_temp8_algo_live_verify.js` **11/0**：两端线上角标代码就位、v1 `cloud · TEMP8/1.0`、v2(algo回退) `cloud · TEMP8/2.0-test`、本地会话无版本角标、cloudHist 云端会话带 `algo:TEMP8/1.0`（版本链路通）、零新增 JS 异常。
  - 验收脚本曾因复刻表达式漏写三元判断出现 2 处 FAIL，修正后 11/0——**反证断言非假绿**（能精确捕获错误）。

## 四、零回归与零改底线

- 本地全量沿袭：服务端 25/0、变异 4/4 捕获/0 漏、前端 9/0、①②③回归 31/0、①②契约 29/0。
- 零改底线六项指纹全匹配：kernel `5ae90138` / surveys `be30377f` / prompts `23f91c92` / manifest `42f1e150` / temp8-core `50918d37`（v1 内核逐字不动）/ gray `609d2b06`。
- 34 项/六系统/题库/提示词/manifest/DB/凭证零改；灰度配置 ratio=100 未变。
- 会话库 `temp8-sessions.jsonl` 仍 **0B**（真机桩拦截，未污染云端）。

## 五、回退点

- 本次部署前基线：`.temp8_algo_baseline_20261220/`（③态五文件：model `311c1ea2` / relay `8360aeae` / CLI `8c8b0e24` / ADV `158a84a4` / gray `609d2b06`，全 cmp YES）。
- ③态线上回退（历史）：`.temp8_only3_live_predeploy_20261219/relay/server.js` + `.temp8_m2r3_deploy_only12_20261219/`（②态四文件）。
- 回退方式：model 单独回退用 baseline model；ADV+relay+CLI 回退用 baseline relay/adv/cli（gray 配置未变无需回退）。

## 六、当前线上态（最终）

**M1 + M2 + ①同意链 + ②跨端云历史 + ③灰度框架 + temp8Algo 多算法版本并存 = 温度上云全部能力上线。**

| 端 | 线上指纹 |
|---|---|
| CLI | `bb316a29` / 2,418,203B |
| ADV | `8f1ae2a8` / 1,853,831B |
| relay | `a3f829a0` / 399,629B（含新配置 `b5c1763b`） |
| model | `98cf2882` / 32,356B |

- 初值 `routes:[]`：当前行为与③态完全等价（单版本 v1），多版本分流框架已就位，后续新增算法只需在 model 注册表加版本 + relay 配置加路由，无需再改内核。
- 分享链接均未变：
  - CLI：https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY
  - 顾问端：https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E
  - 模型云：https://fhes-model-svc.app.workbuddy.host/?sharecode=M4RPGIZME6
