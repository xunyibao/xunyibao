# FHES 顾问工号授权与验证码按钮修复 · relay 部署上线取证回执（2026-12-20）

> 主理人「三端一起授权，先部署 relay」。relay（整目录 node，含同源 ADV 前端）一次部署完成，`verified:true`。CLI 本轮不动、model 零改。

## 一、部署结果

| 项 | 值 |
|---|---|
| 部署目录 | `_publish_relay_newcloud` / 整目录 node |
| appId / 链接 | `wbapp_VTpCS5dkUaWmo6a6m2t7S9` / `https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E` |
| sandbox | `d494650417ac4790bdcaee3b3b25da8a`（复用） |
| `verified` | **true** |
| `deployedAs` | `http-service` |

- 一次部署同时更新 relay `server.js` + ADV `public/index.html`（同目录），正好覆盖工号方案服务端 + ADV 两处改动。

## 二、HTTP 层铁证

### 线上文件指纹（HTTP 拉回逐字节）

| 文件 | 线上 md5 | 字节 | 与部署源 cmp |
|---|---|---|---|
| ADV `public/index.html` | `05bc54ec` | 1,853,932 | **全等**（ADV_CMP_IDENTICAL） |
| relay `server.js` | — | — | 后端文件不可 HTTP 拉回，见下证据链 |

### 服务端新逻辑生效证据链

- 部署 `verified:true` + 沙箱复用，整目录上传成功 → server.js 与 ADV HTML 同批落盘；ADV HTML 线上逐字节 = 部署源，证明该目录内容已整体生效。
- 本地真 HTTP 验收 `_advisor_staff_verify.js` **15/0**（工号签署→UID 落库→顾问读命中→工号查命中→审计；UID 兼容；坏码/多码/非白名单；撤销闭环；鉴权闸）。
- 变异 `_advisor_staff_mutant.js` **4/4 全捕获、零假绿**。
- 与历史 temp8Algo relay 部署同一取证口径（后端逻辑以 verified + 逐字节目录证据 + 本地真 HTTP 为准，不在线上真库造授权数据）。

### 健康与鉴权闸（线上，只读）

- health：`fhes-sync-bridge ok (cloud=on)`。
- bootinfo：`{"source":"sqlite","users":7,"events":9,"sqlite":true,"cloud":true,"version":"1.1.11"}`（不退化）。
- 鉴权闸：`/api/fhes/consent` 无 token **401**、假 token **401**；`/api/health` 无 sharecode **403**（既有访问策略，不退化）。

## 三、线上真机验收（CDP，桩 sendOtp，不发真实短信、不写库）

`_advisor_staff_live_verify.js` **9/0 全绿**：

1. 云端 SDK 就绪。
2. 短信入口 `<details class="otp-more">` 存在且 **`open=true` 默认展开**。
3. summary 文案 =「手机验证码登录（顾问请勿用账密）」。
4. 验证码按钮默认展开态下可命中：`elementFromPoint(按钮中心)` 命中 `consSendBtn` 自身（284×44）。
5. 真鼠标坐标点击 → 桩 `sendOtp` 被调用 `otpCalls=[{phone:"13800138000"}]`，调用链完整触发。
6. 按钮进入「重发验证码」倒计时态、提示「验证码已发送」。
7. 工号渲染函数 `consAcctPaint` 在位。
8. 零新增 JS 异常。

> 说明：工号文案在 `consAcctPaint()` 登录后分支渲染，未登录真机 DOM 中不出现；以「线上 HTML 逐字节 = 部署源」+ 本地源码断言 9/0 佐证。工号签署闭环因涉及写线上授权库，按零越界纪律未在线上真库执行，以本地真 HTTP 15/0 + 变异 4/4 为准。真实短信 OTP 通道联调另行安排。

## 四、零回归与零改底线

- 零回归（本地）：①②③ 31/0、temp8Algo 25/0、子tab去重 13/0、only12 前端 13/0 全绿。
- 零改底线六项指纹全匹配：kernel `5ae90138`、surveys `be30377f`、prompts `23f91c92`、manifest `42f1e150`、temp8-core `50918d37`、gray `609d2b06`。
- 会话库 `relay-data.db-wal` = 0B（未被测试污染）。
- 配置 `fhes_temp8_algo.json` = `b5c1763b`、`fhes_model_gray.json` = `609d2b06` 均未变。

## 五、未动项（本轮范围外）

- CLI 线上仍 `3ede7719`/2,418,133B（子tab去重态），与回退点 CLI 基线逐字节全等——待下一步独立部署 static。
- model 零改不动。
- 分享链接/appId/沙箱全部不变。

## 六、回退点

`.advisor_staff_baseline_20261220/`：`relay/server.js`（`a3f829a0`）、`adv/index.html`（`8f1ae2a8`）、`cli/index.html`（`3ede7719`）三文件逐字节 cmp 全等。relay 回退只需覆盖 `server.js` + `public/index.html` 两文件后重新部署 `_publish_relay_newcloud`。

## 七、状态

**relay 部署上线完成，`verified:true`，线上取证全绿。** 下一步待放行 CLI 独立部署（static，`_publish_relay_oldcloud_export`，授权弹窗工号文案）。
