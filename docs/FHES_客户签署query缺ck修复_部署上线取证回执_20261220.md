# FHES 客户签署 query 缺 ck 修复 · 部署上线取证回执

日期：2026-12-20
授权：主理人「放行部署，只做 CLI static 那步」
范围：**仅 CLI static 一次部署**；ADV / relay / model / db / 配置零改不部署。

---

## 1. 部署对象与参数

| 项 | 值 |
|---|---|
| 部署目录 | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export` |
| 目标槽位 | CLI static（老云客户端正式入口） |
| 访问链接 | `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY` |
| appId | `wbapp_lrDReXkYidh0zgWetbmYVG` |
| 沙箱 | `bf417f7ee2164cf497578ccdce7d7255`（复用，未新建） |
| 部署方式 | `language=static` / `entryHtml=index.html` |
| verified | `true` |
| deployedAs | `web-page` |

## 2. 部署前后指纹

| 时点 | md5(8) | 字节 | 说明 |
|---|---|---|---|
| 部署前线上 | `bfaecba1` | 2,418,255 | 修复前态，未污染 |
| 部署源 | `bea4240c` | 2,418,365 | 方案 A 注入后（+110B） |
| 部署后线上 | `bea4240c` | 2,418,365 | 与部署源逐字节全等 |
| 回退点 | `bfaecba1` | 2,418,255 | `.consent_query_fix_baseline_20261220/cli/index.html` |

- 行尾保真：裸 LF 60 / 裸 CR 76 / CRLF 5733，与修复前完全一致。
- 结构锚点（线上实测）：`consent?customer_key=...` ×1、`revoke?customer_key=...` ×1、旧写法 `return post('/api/fhes/consent',body);` ×0。

## 3. HTTP 层铁证

```
HTTP 200  size 2418365
线上 md5 = bea4240c
线上 vs 部署源 cmp => BYTE_IDENTICAL
```

## 4. 线上真机取证（`_consent_sign_rootcause_live.js`）

线上 CLI 真页 + 真坐标点「签署授权」（`Input.dispatchMouseEvent`，非 JS `.click()`），桩 token/fetch 只观察请求、不发真数据、不写真库：

| 项 | 结果 |
|---|---|
| READY | true |
| CLICK | ok:true，真坐标 (1087.8, 683.5) |
| 请求 URL | `https://xunyibao-test.app.workbuddy.host/api/fhes/consent?customer_key=2126021601588674560&sharecode=7JURFAAY5E` |
| body | `{"customer_key":"2126021601588674560","grant_to":"212602","scope":[5项],"explicit":true,...}` |
| URL_HAS_CUSTOMER_KEY | **true**（修复前探针为 false） |
| 页面提示 | 签署成功 · 版本 1 |
| 新增 JS 异常 | `[]` |

**结论**：顾客填工号 `212602` 签署，前端请求 URL 已带上 customer_key，服务端能解析并签成功；「签署失败」根因已消除。

## 5. 本地验收回顾（部署前已全绿）

- 真机 URL 断言 8/0；变异测试 2/2 全捕获（`SOURCE_UNTOUCHED=true`）；服务端真 HTTP 4/0。
- 零回归 8 套：temp8 31/0、algo 25/0、子tab 13/0、工号 15/0、身份v2 12/0、only12 13/0、H码 9/9、角色4项 5/0。
- 零改底线七项全匹配（relay / ADV / model / gray / algo / db / json 均未动）。

## 6. 回退

如需回退，将回退点 `.consent_query_fix_baseline_20261220/cli/index.html`（`bfaecba1`）按 CLI static 同参数重新部署一次即可，其余端不受影响。

## 7. 当前线上权威态

CLI `bea4240c`（本次修复版） / ADV `5964be4c` / relay `0b8cdf39` / db `8dd4efdf` / data.json `8bb2b8bc` / model `98cf2882`（后五项本次零改）。
