# FHES 8 点温度 · temp8Algo 多算法版本并存 · 本地验收回执（2026-12-20）

> 主理人「D1–D7 按推荐口径直接定，授权后接着实施」→ 本地实施 + 全量验收完成。**本轮未部署**，按 D6 逐项进闸口待放行。
> 前置线上态：M1 + M2 + ①同意链 + ②跨端云历史 + ③灰度框架（CLI `8c8b0e24` / ADV `158a84a4` / relay `8360aeae` / model `311c1ea2`）。

## 一、拍板口径（D1–D7 全部按推荐）

| 编号 | 定案口径 |
|---|---|
| D1 | 未知版本头 → `400 UNKNOWN_TEMP8_ALGO`，绝不静默降级 |
| D2 | 独立配置 `fhes_temp8_algo.json`（default + routes），与放量 ratio 解耦 |
| D3 | 会话记录匿名 `algo`，旧记录 GET 按 default 解释 |
| D4 | 只搭框架，v2 算法本体另案（本次不造 v2 公式） |
| D5 | 前端轻量版本角标（复用既有 `☁云端` 角标位，零新算法） |
| D6 | 分两次部署：model → ADV+relay（含 CLI/ADV 角标） |
| D7 | 已存历史按记录版本解释，不重算 |

## 二、实施落点（逐字节）

| 端 | 文件 | 改动 | 指纹（改前→改后） | 行尾 |
|---|---|---|---|---|
| model | `fhes-model-svc/server.js` | 版本注册表 + evaluate 按头选版本 + 出参 algo + session 写/读 algo + version 增 temp8Algos | `311c1ea2`→`98cf2882` / 31,510→32,356B | 全 CRLF（548） |
| relay | `_publish_relay_newcloud/server.js` | 独立配置读取 + t8SelectAlgo 分流 + 注入真实版本 + 审计/gray/出参 algo | `8360aeae`→`a3f829a0` / 398,423→399,629B | 全 CRLF（3372） |
| relay | `fhes_temp8_algo.json`（新增） | `{default:'TEMP8/1.0',routes:[]}`（初值空=与现状等价） | 新 `b5c1763b` / 37B | CRLF |
| CLI | `_publish_relay_oldcloud_export/index.html` | 历史角标追加版本号 | `8c8b0e24`→`bb316a29` / 2,416,146→2,418,203B | 裸LF60/裸CR76/CRLF5733 保真 |
| ADV | `_publish_relay_newcloud/public/index.html` | 历史角标追加版本号 | `158a84a4`→`8f1ae2a8` / 1,853,774→1,853,831B | 全 CRLF（17849） |

- `temp8-core.js`（v1 内核）逐字不动，仍 `50918d37`，作为注册表 `TEMP8/1.0` 实现。
- 标记分布：`__FHES_TEMP8_ALGO_V1__` 命中 model+relay，`TEMP8_ALGOS`/`UNKNOWN_TEMP8_ALGO`/`t8SelectAlgo` 各在预期端，`s.cloudAlgo||s.algo` 命中两端 HTML 角标。
- 实施脚本：`FHES_temp8Algo_服务端注入.py`、`FHES_temp8Algo_前端角标注入.py`（bytes 层替换，不 normalize 行尾）。

## 三、本地验收（全绿）

| 验收 | 脚本 | 结果 |
|---|---|---|
| temp8Algo 服务端（真 HTTP + 临时副本） | `_temp8_algo_multiver_verify.js` | **25 PASS / 0 FAIL** |
| 变异测试（防假绿） | `_temp8_algo_mutant.js` | **4/4 精确捕获 / 0 漏** |
| D5 前端角标（真 CDP） | `_temp8_algo_frontend_verify.js` | **9 PASS / 0 FAIL** |
| ①②③ 全量回归（当前 E 盘真源） | `_temp8_m2r3_verify.js` | **31 PASS / 0 FAIL** |

**25 项服务端验收覆盖**：
- 单版本零回归：默认 routes=[] 全走 v1，version 回 `temp8Algo:'TEMP8/1.0'` + `temp8Algos:['TEMP8/1.0']`，evaluate 出参 `algo:'TEMP8/1.0'`，gray 端点 `algo:'TEMP8/1.0'` + `algoRoutes:[]`，relay evaluate 顶层 algo 与 data.algo 一致 + grayHit。
- D1 未知版本：evaluate/session 带 `TEMP8/9.9` 均 `400 UNKNOWN_TEMP8_ALGO`，且不返回任何分数（防静默降级假绿）。
- 历史可追溯：session 写入带 algo，GET 回带 algo；手写旧格式记录（无 algo）GET 按 default 补 `TEMP8/1.0`。
- 鉴权闸不退化：evaluate 无 key 403、relay 无 token 401、model GET 无 key 403。
- 版本分流（临时副本注册 `TEMP8/2.0-test` + 不同分数）：routes ratio=100 → 目标/实际均测试版本且分数不同（92 vs 99）；ratio=0 → 回 default；ckWhitelist 定点命中。

**4 项变异（证明断言非假绿）**：M1 注掉未知拒绝 → 不再 400/无错误码被捕获；M2 强制 `_algo=default`（路由失效）→ data.algo 回 v1 被捕获；M3 注掉 relay 版本头注入 → data.algo 回 v1 被捕获；M4 注掉会话 algo 写入 → 副本 jsonl 记录无 algo 被捕获。

**9 项前端角标**：两端零新增 JS 异常（排除 file:// `_qbank` 既有 artifact）、角标代码就位、v1/v2 角标文案正确、本地会话无角标。

**31 项全量回归**：①同意链、②跨端云历史、③灰度 ratio 在 temp8Algo 叠加后全部不回归；gray 端点兼容回带 `algo`/`algoRoutes` 新字段。

## 四、零改底线（全部守住）

`kernel.js` `5ae90138` / `surveys.json` `be30377f` / `prompts.js` `23f91c92` / `model-manifest.json` `42f1e150` / `temp8-core.js` `50918d37` / `fhes_model_gray.json` `609d2b06` —— 六项指纹全匹配。34 项/六系统/题库/提示词/manifest/DB（users7/events9）/凭证均未触碰；真源会话库 `temp8-sessions.jsonl` 仍 0B（测试全在临时副本，未污染）。

## 五、回退点

- 实施前基线：`.temp8_algo_baseline_20261220/`（model `311c1ea2` / relay `8360aeae` + gray `609d2b06` / CLI `8c8b0e24` / ADV `158a84a4`，全 `cp -p` + cmp YES）。
- 本轮为本地实施末态，部署闸口将按 D6 分端再建部署前快照。

## 六、待办

1. model 部署闸口对账（待放行部署 model server.js）。
2. ADV+relay 部署闸口对账（待放行部署 relay server.js + 新配置 + CLI/ADV 角标）。
3. 部署后线上取证 + 真机验收（gray 端点 algo 字段、version temp8Algos、未知版本 400、角标可见、①②③不回归、零改底线）。
