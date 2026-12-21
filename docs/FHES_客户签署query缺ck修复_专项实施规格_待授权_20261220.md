# FHES 客户签署 query 缺 ck 修复 · 专项实施规格（待授权）

- 日期：2026-12-20
- 状态：本地实施前规格；部署需主理人另行显式授权
- 专家：星衡

## 1. 问题与根因（已真机坐实）

主理人截图：CLI「数据授权管理（客户本人）」填工号 212602、5 项 scope 全勾、显式同意，点签署报「签署失败，请稍后重试」。

真机只读探针 `_consent_sign_rootcause_live.js`（线上 CLI 真页 + 桩 token/fetch 不写真库 + `Input.dispatchMouseEvent` 真坐标点击）捕获前端实际请求：

| 项 | 值 |
|---|---|
| URL | `/api/fhes/consent?sharecode=7JURFAAY5E`（**query 无 customer_key**） |
| body | `{"customer_key":"2126021601588674560","grant_to":"212602",scope[5],explicit:true,...}` |

服务端 `__p3Route`（relay `server.js:1512`）：`var ck=(query&&query.customer_key)||''`；入口 `_q3` 仅从 `req.url` query 解析（1809–1811）。ck 空 → `400 {err:'customer_key required'}`（1516–1517）→ `apiPost` 见 `!r.ok` throw → `post()` catch 返回 null → 前端 5157 统一显示「签署失败」。

**结论**：前端 `grant()`/`revoke()` 把 customer_key 放 body，服务端只在 query 找。工号解析、scope、显式同意、白名单全部正常，卡在入口第一道门。与工号白名单无关——任何工号/UID 都签不了。

**为何历史绿灯未发现**：本地 `_advisor_staff_verify.js` 的 `sign()` 与真机 `_only12_live_verify.js` 均在 query 直接带 `?customer_key=`，从未走前端 UI 的 `grant()` 路径；ADV 无客户签署入口（仅 CLI 一处）。

## 2. 修复方案（主理人已选 A）

**A（采纳）**：CLI `grant()`/`revoke()` 把 customer_key 拼进 URL query，与同文件 `status()`（`get('/api/fhes/consent?customer_key='+encodeURIComponent(ck)+...)`）口径一致。服务端零改、鉴权链零改。

- 备选 B（不采纳）：relay POST 分支从 body 回填 ck——改服务端、动鉴权链，面更大。

`_relayUrl(path)` 已支持 path 自带 query：`u+(u.indexOf("?")>=0?"&":"?")+"sharecode="+RELAY_SHARECODE`，故拼入后形如 `/api/fhes/consent?customer_key=<enc>&sharecode=7JURFAAY5E`，服务端 `_q3` 可正确解析。

## 3. 改动清单（仅 CLI 一个文件）

文件：`_publish_relay_oldcloud_export/index.html`（当前 `bfaecba1` / 2,418,255B / 行尾 裸LF60·裸CR76·CRLF5733）

| 锚点 | 改前 | 改后 |
|---|---|---|
| A1 grant（唯一 1 处） | `return post('/api/fhes/consent',body);` | `return post('/api/fhes/consent?customer_key='+encodeURIComponent(body.customer_key),body);` |
| A2 revoke（唯一 1 处） | `return post('/api/fhes/consent/revoke',Object.assign({},opt||{},{customer_key:(opt&&opt.customer_key)||uid()}));` | `var b=Object.assign({},opt||{},{customer_key:(opt&&opt.customer_key)||uid()}); return post('/api/fhes/consent/revoke?customer_key='+encodeURIComponent(b.customer_key),b);` |

- bytes 层替换，不 normalize 行尾；中文字符串一律 UTF-8 编码后拼接，避免 ascii 编解码报错。
- body 内 customer_key 保留（服务端忽略 body 里的 ck，但保留兼容历史与审计）。
- 服务端 relay `0b8cdf39`、ADV `5964be4c`、model `98cf2882`、db `8dd4efdf`、json `8bb2b8bc`、gray `609d2b06`、algo `b5c1763b` 全部零改。

## 4. 回退点

`.consent_query_fix_baseline_20261220/cli/index.html`（`bfaecba1` / 2,418,255B，cmp 全等）。

## 5. 验收口径

1. **本地真机 CDP**（`_consent_query_fix_verify.js`）：加载改动后 CLI 副本，桩 token/fetch，真坐标点签署与撤销，捕获请求 URL——断言 query 含 `customer_key=` 且值 = `2126021601588674560`；body 仍含 ck。撤销同断言。零新增 JS 异常。
2. **变异测试**（`_consent_query_fix_mutant.js`）：回退两处锚点到改前，断言「query 含 ck」失败（M1 仅回退 grant、M2 仅回退 revoke），证明断言非假绿；真源全程未动（`SOURCE_UNTOUCHED=true`）。
3. **服务端真 HTTP**（本地 relay 副本，mock 鉴权）：`POST /api/fhes/consent?customer_key=C`（query 带 ck）→ 200 ok；不带 query ck → 400 customer_key required（不退化）；工号 212602 经 `__p3ResolveAdvisorCode` 解析成 UID 落库；撤销闭环。
4. **零回归**：temp8 31/0、algo 25/0、子tab 13/0、only12 13/0、身份v2 12/0、工号 15/0、H码 9/9、角色4项 5/0。
5. **零改底线**：relay/ADV/model/db/json/gray/algo 六项指纹全匹配；会话库 0B。
6. **线上真机取证（部署后另做）**：真坐标点签署，用桩 fetch 观察 URL 含 ck（不发真数据、不写真库）；签名闭环真写库按零越界不在真库做，以本地真 HTTP + 变异为准。

## 6. 部署（需另行授权）

仅 CLI static 一次（`_publish_relay_oldcloud_export`，appId `wbapp_lrDReXkYidh0zgWetbmYVG` / `VKBTMFSNEY`，沙箱 `bf417f7e…` 复用）；ADV/relay/model 零改不部署。部署后 health 与逐字节 md5 取证、真机 URL 断言。
