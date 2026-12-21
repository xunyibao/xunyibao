# FHES 8 点温度 · temp8Algo 多算法版本并存 · 部署闸口对账回执（2026-12-20）

> 主理人已授权实施（D1–D7 按推荐口径）。本地实施 + 全量验收完成（见本地验收回执）。**本回执只做闸口对账，未部署**，按 D6 分两次待逐项放行。
> 权威以「部署源指纹 + 线上当前态 + 回退点」三者一致为准。

## 一、部署范围（D6 分两次）

| 次 | 端 | 目录 | 形态 | appId / 链接 | 部署源指纹 | 线上当前态 | 动作 |
|---|---|---|---|---|---|---|---|
| ① | model | `fhes-model-svc` | node 独立应用 | `tAnCM5F402F3Ri2f2fqsZG` / `…M4RPGIZME6` | `98cf2882` / 32,356B | `311c1ea2`（③态） | 换 model server.js |
| ② | ADV+relay | `_publish_relay_newcloud` | 整目录 node | `wbapp_VTpCS5dkUaWmo6a6m2t7S9` / `…7JURFAAY5E` | relay `a3f829a0`/399,629B；配置 `b5c1763b`/37B；ADV `8f1ae2a8`/1,853,831B | relay `8360aeae` / ADV `158a84a4`（③态） | 换 relay server.js + 新配置 + ADV HTML |
| ② | CLI | `_publish_relay_oldcloud_export` | static + entryHtml | `wbapp_lrDReXkYidh0zgWetbmYVG` / `…VKBTMFSNEY` | `bb316a29` / 2,418,203B | `8c8b0e24`（③态） | 换 CLI HTML（角标） |

- **为何 model 单独一次**：model 是独立应用，版本注册表/路由/会话字段全在 model server.js；relay 版本选择器依赖 model 已支持版本头，故 model 先行。
- **为何 CLI/ADV 随 relay 一次**：D5 角标是纯展示改动，与 relay 出参 algo 同源；整目录 node 部署 ADV+relay 时一并覆盖 CLI static。

## 二、部署源取证（E 盘真源 = temp8Algo 末态）

| 文件 | 指纹 | 字节 | 行尾 | temp8Algo 标记 |
|---|---|---|---|---|
| model server.js | `98cf2882` | 32,356 | 全 CRLF（548） | `TEMP8_ALGOS`/`UNKNOWN_TEMP8_ALGO`/`t8AlgoOf`/`temp8Algos` |
| relay server.js | `a3f829a0` | 399,629 | 全 CRLF（3372） | `t8SelectAlgo`/`fhesTemp8AlgoConf`/algo 审计 |
| fhes_temp8_algo.json（新） | `b5c1763b` | 37 | CRLF | `{default:'TEMP8/1.0',routes:[]}` |
| CLI index.html | `bb316a29` | 2,418,203 | 裸LF60/裸CR76/CRLF5733 | `s.cloudAlgo||s.algo` 角标 |
| ADV index.html | `8f1ae2a8` | 1,853,831 | 全 CRLF（17849） | `s.cloudAlgo||s.algo` 角标 |

- 行尾与基线完全一致（CLI 混合行尾、ADV/relay/model 全 CRLF），bytes 层替换未污染。
- v1 内核 `temp8-core.js` `50918d37` 逐字不动。

## 三、线上当前态（仍③态，未被本次改动污染）

| 检查项 | 结果 |
|---|---|
| 线上 CLI md5 | `8c8b0e24`（③态），角标标记 `s.cloudAlgo||s.algo` = 0 |
| 线上 ADV md5 | `158a84a4`（③态），角标标记 = 0 |
| 线上 model version | `temp8Algo:'TEMP8/1.0'`，**无 `temp8Algos` 字段**（③态铁证） |
| 线上 gray 端点 | `temp8:{mode,ratio,algo:'TEMP8/1.0',hits,misses}`，**无 `algoRoutes` 字段**（③态） |

→ 部署源与线上存在明确差异，放行后应可观测到 temp8Algo 上线铁证。

## 四、验收回顾（本地全绿，部署源即验收态）

- 服务端 `_temp8_algo_multiver_verify.js` **25/0**；变异 `_temp8_algo_mutant.js` **4/4 捕获/0 漏**。
- 前端角标 `_temp8_algo_frontend_verify.js` **9/0**；①②③全量 `_temp8_m2r3_verify.js` **31/0**。
- 零改底线六项指纹全匹配；真源会话库 0B 未污染。

## 五、零改底线（闸口复核）

`kernel` `5ae90138` / `surveys` `be30377f` / `prompts` `23f91c92` / `manifest` `42f1e150` / `temp8-core` `50918d37` / `gray` `609d2b06` —— 六项全匹配；34 项/六系统/题库/提示词/manifest/DB/凭证零改。

## 六、回退点

- 实施前基线：`.temp8_algo_baseline_20261220/`（③态五文件，全 cmp YES）。
- ③态线上回退（历史）：`.temp8_only3_live_predeploy_20261219/relay/server.js` + `.temp8_m2r3_deploy_only12_20261219/`（②态四文件）。
- 放行部署时按次另建"部署前快照"目录，逐次可回退。

## 七、放行后线上验收清单

1. model version 回带 `temp8Algos:['TEMP8/1.0']`（③态无此字段 → temp8Algo 铁证）。
2. gray 端点 `temp8.algoRoutes:[]`（③态无 → 铁证）。
3. 未知版本头 `TEMP8/9.9` 打 evaluate → `400 UNKNOWN_TEMP8_ALGO`（线上不放行真评分，仅探错误码）。
4. CLI/ADV 角标代码上线可见（HTML 标记各1），线上真机零新增 JS 异常。
5. ①②③线上真机 `_only12_live_verify.js` 16/0 不回归、鉴权闸不退化（无/假token 401、无key 403）。
6. ①②④⑤零改底线六项指纹复核、会话库 0B 未污染。

## 八、状态

**闸口就绪，未部署。** 等主理人对第①次（model）放行；model 上线后第②次（ADV+relay+CLI 角标）再单独放行。两次均需 `verified:true`、链接/appId/沙箱复用。
