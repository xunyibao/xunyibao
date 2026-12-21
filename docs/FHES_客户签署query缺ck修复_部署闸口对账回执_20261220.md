# FHES 客户签署 query 缺 ck 修复 · 部署闸口对账回执

- 日期：2026-12-20
- 状态：**本地全部完成，闸口就绪，未部署，等主理人显式放行**
- 方案：A（CLI `grant()`/`revoke()` 把 customer_key 拼进 URL query）

## 1. 部署源指纹（只读核验）

| 项 | 值 |
|---|---|
| CLI 部署源 | `_publish_relay_oldcloud_export/index.html` = `bea4240c` / 2,418,365B |
| 行尾 | 裸LF 60 / 裸CR 76 / CRLF 5733（与改前 `bfaecba1` 完全一致，字节级保真） |
| 锚点 | A1 grant、A2 revoke 各命中 1 处，无重复无遗漏 |
| script 编译 | 85 块 `node --check` OK |
| 回退点 | `.consent_query_fix_baseline_20261220/cli/index.html` = `bfaecba1` / 2,418,255B |
| 源 vs 回退点 | cmp DIFF @ byte 2374685 / line 5183（= 预期改动点，证明改动落源且可回滚） |
| 线上当前态 | CLI HTTP200 / `bfaecba1` / 2,418,255B（仍为改前态，未污染） |

## 2. 零改底线（七项全匹配）

| 文件 | md5 | 结果 |
|---|---|---|
| relay server.js | `0b8cdf39` | 匹配 |
| ADV public/index.html | `5964be4c` | 匹配 |
| model server.js | `98cf2882` | 匹配 |
| gray 配置 | `609d2b06` | 匹配 |
| algo 配置 | `b5c1763b` | 匹配 |
| relay-data.db | `8dd4efdf` | 匹配 |
| data.json | `8bb2b8bc` | 匹配 |

## 3. 本地验收汇总（全绿）

| 项 | 结果 |
|---|---|
| `_consent_query_fix_verify.js` 真机 URL 断言（签署+撤销 query 带 ck、body 保留 ck、零异常） | 8/0 |
| `_consent_query_fix_mutant.js` 变异（M1 grant / M2 revoke 回退） | 2/2 全捕获，`SOURCE_UNTOUCHED=true` |
| `_consent_query_fix_srv_verify.js` 服务端真 HTTP（无 ck→400、带 ck+212602→200 落库 UID、撤销闭环） | 4/0 |
| 零回归 temp8 / algo / 子tab / 工号 / 身份v2 | 31/0 · 25/0 · 13/0 · 15/0 · 12/0 |
| 零回归 only12前端 / H码 / 角色4项前端 | 13/0 · 9/9 · 5/0 |
| `_consent_sign_rootcause_live.js` 根因探针（线上真页，只读） | 已坐实 query 缺 ck |

## 4. 部署计划（放行后）

- 仅 **CLI static 一次**：`_publish_relay_oldcloud_export`，appId `wbapp_lrDReXkYidh0zgWetbmYVG`，sharecode `VKBTMFSNEY`，沙箱 `bf417f7e…` 复用，链接不变。
- ADV / relay / model / db / 配置全部零改不部署。
- 部署后取证：线上 md5 `bea4240c` + 逐字节 cmp 部署源；真机真坐标点签署/撤销，用桩 fetch 观察 URL 含 `customer_key=`（不发真数据、不写真库）；鉴权闸与零改底线不退化。

## 5. 待授权确认

主理人放行后按第 4 节执行；未放行前线上保持 `bfaecba1`，CLI 授权签署仍报「签署失败」。
