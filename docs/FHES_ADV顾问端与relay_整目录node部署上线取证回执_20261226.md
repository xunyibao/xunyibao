# FHES ADV 顾问端与 relay 整目录 node 部署上线取证回执（2026-12-26）

## 一、授权与部署目标
- 主理人显式授权：「ADV 和 relay 也按同样方式部署上线」（2026-12-26 16:21）。
- 部署方式：ADV + relay 同槽位整目录 node 部署，目录 `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud`。
- 链接：`https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E`
- appId `wbapp_VTpCS5dkUaWmo6a6m2t7S9` / 沙箱 `d494650417ac4790bdcaee3b3b25da8a` 复用；`verified=true`，`deployedAs=http-service`。
- 部署次序：ADV 前端（`public/index.html`）与 relay（`server.js`）同目录一并上线，不存在「只改其一」的次序问题。

## 二、部署前三方对账（全等，故本次为幂等重部署）
| 来源 | ADV `public/index.html` | relay `server.js` |
|---|---|---|
| 本地真源 | `5768866e` / 1,889,539B | `047806b1` / 431,561B（v1.1.15） |
| 线上当前态（部署前） | `5768866e` / 1,889,539B | `/api/bootinfo` version `1.1.15` |

部署前线上 health `fhes-sync-bridge ok (cloud=on)`，HTML `cmp` 本地 = YES（逐字节全等）。

## 三、线上两轮逐字节取证（均 200）
| 轮次 | http | 指纹 | 字节 | 与本地 |
|---|---|---|---|---|
| Round1 | 200 | `5768866eca2e8f92a46a2bb37c3bb56c` | 1,889,539 | EXACT（cmp 全等） |
| Round2 | 200 | `5768866eca2e8f92a46a2bb37c3bb56c` | 1,889,539 | EXACT（cmp 全等） |

线上行尾：CRLF 18178 / bareLF 0 / bareCR 0（全 CRLF 保真）；免责尾句 7 处，零漂移。

## 四、relay 线上状态取证（带 `__wb_rsc` Cookie）
- `/api/health` → `fhes-sync-bridge ok (cloud=on)`（HTTP200）
- `/api/bootinfo` → `{"source":"sqlite","users":8,"events":9,"sqlite":true,"cloud":true,"version":"1.1.15"}`（HTTP200）
- 外链 `workbuddy-cloud-sdk.js`：裸请求 403（sharecode 闸），凭 `__wb_rsc` Cookie HTTP200 / 71,891B，与本地 `cmp` = EXACT。

## 五、线上真机 DOM 冒烟（Chrome CDP，直打线上 URL）
`node _verify_adv_deploy_live_dom.js` → **TOTAL PASS=6 FAIL=0**，零 JS 异常：
- 线上 URL 带 `sharecode=7JURFAAY5E`
- 页面主体已渲染（bodyLen=191,960）
- 免责尾句在位
- 顾问端主档 DOM `#detailBody` 在位
- 标题 `FHES顾问统一管理平台` 正确
- 零 JS 异常

说明：ADV 页面运行时重写 DOM 会移除 `<script src>` 节点（既有行为，部署前后线上 HTML 逐字节同为 `5768866e`），外链 SDK 加载机制已由上述 curl Cookie 核对单独证明。

## 六、边界与口径
- 本次 ADV/relay 本地真源与线上本就逐字节一致，属幂等重部署，无代码变更、无链接/沙箱漂移；ADV 权威 `5768866e`、relay `047806b1`/1.1.15 保持不变。
- 模型云为独立实例，本轮未部署、未触碰（`server 265771a0` / `xyzmap.js 1497b4f6` 等近轮零改）。
- 手机端可能缓存旧版需清缓存；真实付费账号 + 安卓/iOS 真机专人复测仍为质量边界。

## 七、17:24 复验（CLI 532474f7 上线后同方式重部署）
- 主理人再次授权「ADV 和 relay 也按同样方式部署上线」，整目录 node 重部署 `_publish_relay_newcloud`，`verified=true`、沙箱 `d4946504` 与链接不变。
- 部署前本地与线上仍逐字节一致（ADV `5768866e`/1,889,539B、relay `047806b1`/v1.1.15），继续为幂等重部署、无代码变更。
- 线上两轮逐字节 EXACT `5768866e`、行尾全 CRLF(18178/0/0)、免责 7 零漂移；`/api/health` `fhes-sync-bridge ok (cloud=on)`、`/api/bootinfo` users8/events9/version1.1.15；外链 SDK 裸 403 / Cookie 200 EXACT；线上真机 DOM 冒烟 6/0 零 JS 异常（bodyLen=171946、`#detailBody` 在位）。
- 结论不变：ADV `5768866e`、relay `047806b1`(1.1.15) 保持；模型云未触碰。
