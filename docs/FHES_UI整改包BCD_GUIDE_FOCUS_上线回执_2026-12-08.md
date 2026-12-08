# FHES UI 整改 包 BCD `GUIDE+FOCUS` 上线回执

- 日期：2026-12-08 11:23 GMT+8
- 授权：主理人当轮明确「授权好了，上新链」
- 范围：仅新链静态站；老链与顾问端未碰，未推 GitHub
- 基线：包 A 上线指纹 `431205ab9b66a3936049c21a4ff24daf` / 1,913,487 B
- 动码回执：`FHES_UI整改包BCD_GUIDE_FOCUS_动码回执_20261208.md`

## 一、部署目标与 genie 核验

| 项 | 值 | 结论 |
| --- | --- | --- |
| genie 文件 | `.wbapp_lrDReXkYidh0zgWetbmYVG.genie` | appId `wbapp_lrDReXkYidh0zgWetbmYVG` |
| localDir | `E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export` | 与部署 directory 一致 |
| 部署参数 | `language=static` / `entryHtml=index.html` / `domainPrefix=xunyibao-advisor-workbench` / `userAskedToPublish=true` | 未传 appId，目录决定目标 |
| 返回 | `verified: true` / `deployedAs: web-page` / sandbox `bf417f7ee2164cf497578ccdce7d7255` | 部署成功 |
| 分享链接 | `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY` | 未变 |

## 二、部署前 / 后本地与线上指纹

| 对象 | 部署前 | 部署后（本地 = 线上） |
| --- | --- | --- |
| 线上 index | `431205ab9b66a3936049c21a4ff24daf` / 1,913,487 B | `6035f5bc924d61881f2f3c74d6462d76` / 1,911,350 B |
| 线上 family | `431205ab9b66a3936049c21a4ff24daf` / 1,913,487 B | `6035f5bc924d61881f2f3c74d6462d76` / 1,911,350 B |
| 本地 relay index/family | `6035f5bc…` / 1,911,350 B | 与线上逐字节全等，两页全等，CRLF 纯 |
| 本地 personal index/family | `d19ef66bbb75e57ef37c1aef12a0ee02` / 1,911,302 B | 与动码回执一致（本轮不部署 personal） |

- 线上 index/family 均 HTTP 200，`SIZE=1,911,350`，md5 全等，较包 A 净减 2,137 B。
- 部署前线上确为包 A `431205ab`，与回执基线吻合，无中途他人改动迹象。

## 三、线上 DOM 标记核验（10/10 PASS）

| 检查项 | 结果 |
| --- | --- |
| BCD 标记 `data-bcd` 在线 | PASS |
| 弹窗新标题「从一处感受开始看看」 | PASS |
| 主按钮「开始看看」 | PASS |
| 10 题入口文案（「去做 10 题自测」/「看看之前的自测」） | PASS |
| `g1AnsweredN` 单一进度源在线 | PASS |
| 包 A 导航修复 `data-l3-hidden` 仍在 | PASS |
| 包 A CSS `display:none!important` 仍在 | PASS |
| `__g1` / `__g2` / `__l3` 三层 API | PASS / PASS / PASS |

说明：线上取证只证明字节全等、DOM 标记存在与 API 在线，不构成视觉验收。

## 四、旁链隔离核验

| 对象 | 线上指纹 | 判定 |
| --- | --- | --- |
| 顾问端 `xunyibao-test` | `4d693cfab7d8095cf133ffc503b7acd6` / 1,078,966 B | 与本地 `public/index.html` 全等，与包 A 上线回执观察值一致；`/api/health` = `fhes-sync-bridge ok (cloud=on)` / HTTP 200 |
| 老链 `xunyibao-family-health` | `66ab456572646c674da8c3d829ed1ce3` / 1,849,724 B | 与包 A 上线回执观察值一致；genie `TirD7x` 绑定另一目录，本次物理未触碰 |

**观察项（沿用包 A 回执，非本轮归因）**：老链与顾问端线上指纹与长期记忆中的旧值不同、老链本地与线上不一致，均为本会话之前既存的漂移。本轮不追认、不回滚、不修正，仅记录。

## 五、未执行事项

- 未推 GitHub（本轮无授权）。
- 未做 375 / 768 / 1024 / 1440 真机或浏览器视觉复核；线上取证不等于视觉验收。
- 未处理上述旁链既存漂移。

## 六、当前状态

两包整改（A `FIX-NAV`、BCD `GUIDE+FOCUS`）均已上线并取证通过。新链基线更新为 `6035f5bc924d61881f2f3c74d6462d76` / 1,911,350 B。后续如需推 GitHub 版本存档或做视觉复核，另行授权。

---

*回执截止：2026-12-08 11:23 GMT+8。*
