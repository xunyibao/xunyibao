# FHES 顾问工号授权与验证码按钮修复 · relay 部署闸口对账回执（2026-12-20）

> 主理人「三端一起授权，先部署 relay」。本回执为 relay（整目录 node）部署前闸口对账。授权成立（`userAskedToPublish`）。

## 一、部署范围（第一步，relay 整目录 node）

| 端 | 目录/形态 | appId / 链接 | 部署源指纹 | 线上当前态 | 动作 |
|---|---|---|---|---|---|
| relay | `_publish_relay_newcloud` / 整目录 node | `wbapp_VTpCS5dkUaWmo6a6m2t7S9` / `…7JURFAAY5E` | server `99e0fd47`/401,982B | `a3f829a0`/399,629B | 换新 server.js（工号→UID 解析） |
| ADV（同源目录） | 同目录 `public/index.html` | 同 appId | `05bc54ec`/1,853,932B | `8f1ae2a8`/1,853,831B | 换 ADV HTML（工号文案 + 短信入口默认展开） |

- **关键**：relay 与 ADV 同在 `_publish_relay_newcloud`，整目录部署会一次覆盖 server.js + public/index.html，正好覆盖工号方案的服务端 + ADV 两处改动（符合历史「ADV+relay 一起部署」模式）。
- CLI 在独立目录 `_publish_relay_oldcloud_export`，随后单独部署（static）。model 零改不动。
- 沙箱 `d4946504…` 复用，预期 `verified:true`；链接/appId 不变。

## 二、部署源取证

| 文件 | 指纹 | 字节 | 行尾 | 校验 |
|---|---|---|---|---|
| relay server.js | `99e0fd47` | 401,982 | 全 CRLF | node --check 通过；+2,353B（工号解析注入） |
| ADV public/index.html | `05bc54ec` | 1,853,932 | 全 CRLF | 30 script 块编译 BAD=0；+101B |

- relay 新增 `__FHES_ADVISOR_STAFF_V1__` 的 `__p3ResolveAdvisorCode(to, ck)`：复用 `/api/advisor/bind` 查码口径 + `ADVISOR_UID_ALLOWLIST` 白名单 + 审计；consent POST/revoke/GET 三处入参解析后走既有 key 匹配；`__p3ConsentOK` 授权校验链逐字未动。
- 非 6 位（UID/self/me）原样兼容；坏码 400、多码 409、非白名单 403。
- ADV：「邀请码」→「工号」文案；`<details class="otp-more">` 加 `open` 默认展开、summary 改「手机验证码登录（顾问请勿用账密）」。

## 三、线上当前态（仍旧态，未污染）

- health：`fhes-sync-bridge ok (cloud=on)`。
- bootinfo：`{"source":"sqlite","users":7,"events":9,"sqlite":true,"cloud":true,"version":"1.1.11"}`。
- 线上 relay `a3f829a0` / ADV `8f1ae2a8`（temp8Algo + 子tab去重态），与部署源存在明确差异，放行后可观测替换。

## 四、验收回顾（本地全绿）

- 服务端 `_advisor_staff_verify.js` **15/0**（真 HTTP + mock 鉴权/profiles：工号签署→UID 落库→顾问 UID 读命中→工号查命中→审计；UID 兼容；坏码/多码/非白名单；撤销闭环；鉴权闸）。
- 变异 `_advisor_staff_mutant.js` **4/4 全捕获、零假绿、SOURCE_UNTOUCHED=true**。
- 前端 CDP `_advisor_staff_frontend_verify.js` **9/0**。
- 零回归：①②③ 31/0、temp8Algo 25/0、子tab 13/0、only12 前端 13/0。
- 零改底线六项指纹全匹配（kernel `5ae90138`/surveys `be30377f`/prompts `23f91c92`/manifest `42f1e150`/temp8-core `50918d37`/gray `609d2b06`）；会话库 0B。

## 五、回退点

`.advisor_staff_baseline_20261220/`：`relay/server.js`（`a3f829a0`）、`cli/index.html`（`3ede7719`）、`adv/index.html`（`8f1ae2a8`）三文件逐字节 cmp 全等。relay 回退只需覆盖 `server.js` + `public/index.html` 两文件。

## 六、放行后线上验收清单

1. `verified:true`、沙箱 `d4946504…` 复用、链接/appId 不变。
2. 线上 relay md5 = `99e0fd47`、ADV md5 = `05bc54ec`，逐字节 = 部署源。
3. health `cloud=on`、bootinfo `version 1.1.11`/users7/events9 不退化；鉴权闸（无/假 token 401、model 无 key 403）不退化。
4. 工号闭环线上真机：工号签署→UID 落库→顾问读命中；坏码/多码/非白名单返回对应错误。
5. ADV 短信入口默认展开、文案为工号；桩 sendOtp 真坐标点击验调用链触发（不发真实短信）。
6. ①②③ + temp8Algo + 子tab去重零回归；零改底线六项指纹复核；CLI 仍 `3ede7719` 未动（待独立部署）。

## 七、状态

**闸口就绪，执行部署。** 授权成立，relay（含同源 ADV）整目录 node 部署。
