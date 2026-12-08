# FHES UI 整改包 A `FIX-NAV` 上线回执

- 日期：2026-12-08 11:02–11:06 GMT+8
- 授权：主理人本轮明确授权「授权好了，包 A 上线取证继续」
- 范围：**仅新链**；老链、顾问端、GitHub 均未动
- 状态：**上线成功，线上取证通过**

---

## 一、部署前取证

| 项 | 取证值 | 判定 |
|---|---|---|
| 本地 relay 目录 `index.html` / `family.html` | `431205ab9b66a3936049c21a4ff24daf` / 1,913,487 B，两页全等，CRLF 纯 | 与包 A 动码回执一致 |
| 本地 personal 目录 `index.html` / `family.html` | `f0c079a2de98697a0d0d650627219c30` / 1,913,439 B，两页全等 | 与包 A 动码回执一致 |
| genie 绑定 | `.wbapp_lrDReXkYidh0zgWetbmYVG.genie`：`appId=wbapp_lrDReXkYidh0zgWetbmYVG`，`localDir=E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export`，`entryHtml=index.html` | 目标唯一，指向新链 |
| 线上部署前指纹 | `16f2e54e8dd60a846a440fb9e3fbf66a` / 1,913,316 B（index 与 family 同） | 与 L3 基线一致，未发生意外覆盖 |

## 二、部署结果

| 项 | 值 |
|---|---|
| 目标应用 | 新链客户端（静态站，`web-page`） |
| 分享链接 | `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY` |
| 部署沙箱 | `bf417f7ee2164cf497578ccdce7d7255` |
| 部署校验 | `verified: true` |
| 部署参数 | `directory=_publish_relay_oldcloud_export`，`language=static`，`entryHtml=index.html`，`domainPrefix=xunyibao-advisor-workbench`，`userAskedToPublish=true`；未传 `appId` |

说明：目标由 `directory ↔ genie.localDir` 唯一决定，未用 appId 改道；首次调用因缺 `domainPrefix` 被工具拒绝，补齐既有域名 slug 后一次成功，未换目录、未换应用。

## 三、线上取证（部署后）

| 检查 | 结果 |
|---|---|
| index HTTP / 字节 | 200 / 1,913,487 B |
| family HTTP / 字节 | 200 / 1,913,487 B |
| index 线上 md5 | `431205ab9b66a3936049c21a4ff24daf` |
| family 线上 md5 | `431205ab9b66a3936049c21a4ff24daf` |
| 与本地逐字节全等 | **是**（两页 md5 + 字节完全一致） |
| CSS 修复在线 | `[data-l3-hidden="1"]` + `display:none !important` 命中 |
| JS 修复在线 | `setAttribute('data-l3-hidden','1')` 命中 |
| 三层 API 在线 | `__g1` / `__g2` / `__l3` 均命中 |
| 旧 tab 节点保留 | `tab-btn` 命中（功能未删，仅视觉隐藏） |

**新链现行指纹：`431205ab` / 1,913,487 B（index 与 family 全等）**，作为包 BCD 的新基线。

## 四、旁链未受影响核验

| 线 | 线上指纹 | 交叉核验 | 判定 |
|---|---|---|---|
| 顾问端 `xunyibao-test` | `4d693cfab7d8095cf133ffc503b7acd6` / 1,078,966 B | 与本地 `_publish_relay_newcloud/public/index.html` 全等；`/api/health?sharecode=…` 返回 `fhes-sync-bridge ok (cloud=on)` / HTTP 200 | **未受影响，服务正常** |
| 老链 `xunyibao-family-health` | `66ab456572646c674da8c3d829ed1ce3` / 1,849,724 B | genie `TirD7x` 绑定 `C:\Users\24826\WorkBuddy\2026-10-07-23-14-36\publish-personal`，与本次部署目录完全不同 | **本次未触碰**（目录隔离） |

**观察项（非本轮归因）**：老链线上指纹 `66ab4565` / 1,849,724 B、顾问端线上 `4d693cfa` / 1,078,966 B 均与长期记忆中的旧值（老链 `9024f62f` / 1,849,834 B，顾问端 `38eaa8bb` / 1,073,404 B）不同；老链本地与线上亦不一致。这些差异在本次部署前既已存在，且三条线的 genie 目录彼此隔离，本次部署物理上只上传 `_publish_relay_oldcloud_export`，不可能改写另两条线。本轮不追认、不回滚、不修正这些漂移，仅如实记录。

## 五、未执行事项

- 未推 GitHub（本轮无授权）。
- 未启动包 BCD（首访弹窗 + 10 题迁移 + 个人线四屏）。
- 未做 375 / 768 / 1024 / 1440 真机或浏览器视觉复核；线上取证仅证明字节全等、DOM 标记存在与 API 在线，不冒充视觉验收。

## 六、下一步

以新链 `431205ab` / 1,913,487 B 为基线启动包 BCD；动码前重新逐文件复核指纹与锚点，部署仍需主理人当轮显式授权。

---

*回执截止：2026-12-08 11:06 GMT+8。*
