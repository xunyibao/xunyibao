# FHES 线上部署态指纹清单与取证资产 GitHub 补推回执

- 日期：2026-12-26
- 专家：星衡
- 状态：**已补推**（主理人显式授权「线上部署也按这个口径补推一次」，定点选「仅 GitHub 补推线上取证资产」）
- 仓库：`xunyibao/xunyibao` · `main`
- 基线 HEAD：`b253eb1a48b9`（12-26 晚间变更入库补推回执）
- 主交付 HEAD：`ee8868e41fe2`（4 个线上 DOM 取证脚本补推）；本回执随后单独补推
- 口径：沿用 1224b/1225/1226 既定口径；**不动线上运行态**，仅把线上部署态指纹清单回执＋上一轮按 BLOCK 规则剔除的 4 个线上真浏览器 DOM 取证脚本补推入库；`mkey_` 字面量脱敏，PAT/私钥/模型密钥零命中。

## 1. 线上部署态权威指纹（2026-12-26 23:57 复核，线上=本地逐字节 EXACT）

| 云 | 入口 | GitHub 路径 | 线上 md5 / 字节 | 本地真源 | git blob SHA |
|---|---|---|---|---|---|
| CLI 客户端 | `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY`（appId `wbapp_lrDReXkYidh0zgWetbmYVG` / domainPrefix `xunyibao-client` / sandbox `bf417f7ee2164cf497578ccdce7d7255`） | `runtime-web/index.html` | `a445faea` / 2,636,369B | `a445faea` EXACT | `21fc9df1f472` |
| ADV 顾问端 | `https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E`（appId `wbapp_VTpCS5dkUaWmo6a6m2t7S9` / sandbox `d494650417ac4790bdcaee3b3b25da8a`） | `runtime-web/advisor.html` | `5768866e` / 1,889,539B | `5768866e` EXACT | `0d49b9b059e1` |
| relay 后端 | 同上槽位整目录 node | `relay-server/server.js` | bootinfo `source=sqlite, users=9, events=12, cloud=true, version=1.1.15` | `89d54c99` / 433,263B（线上=本地，已取证） | `f26d87090bc2` |
| 模型云 | `https://fhes-model-svc.app.workbuddy.host/?sharecode=M4RPGIZME6`（appId `tAnCM5F402F3Ri2f2fqsZG`） | `model-server/*`（10 件） | 近轮零改（线上访问需 `__wb_rsc` Cookie，本轮不触碰） | `server 265771a0` / `xyzmap.js 1497b4f6` / `concepts.js 24f45e9b` / `actions.js d08af67a` | 全部与远端逐 blob 全等 |

- 结论：三朵云线上权威态与 GitHub 在链代码真源三者一致（CLI `a445faea`、ADV `5768866e`、relay `89d54c99`、模型云近轮零改）；本轮**未执行任何部署动作**，线上维持上批取证态。

## 2. 本轮补推清单（5 个文件）

| 类别 | 路径 | md5 | 字节 |
|---|---|---|---|
| docs | `docs/FHES_线上部署态指纹清单与取证资产_GitHub补推回执_20261226.md` | （本文件） | — |
| scripts | `scripts/2026-12-26/_verify_acct_rebind_online_dom.js` | `e67b206a` | 4,421 |
| scripts | `scripts/2026-12-26/_verify_role_pull_online_dom.js` | `e28a8857` | 8,689 |
| scripts | `scripts/2026-12-26/_verify_rpt_overview_online_dom.js` | `34b885ca` | 9,049 |
| scripts | `scripts/2026-12-26/_verify_rpt_simplify_online_dom.js` | `73000bdd` | 6,608 |

- 这 4 个脚本为上一轮按 BLOCK 规则（含 `_online_` 模式）剔除的线上真浏览器 DOM 取证资产，本轮按「线上部署取证」口径单独补推；其余一次性诊断/变异/smoke/同步脚本仍按既定口径不入库。
- 敏感扫描：4/4 `CLEAN`，PAT/私钥/模型密钥零命中；`REDACTIONS []`。

## 3. 取证
- 提交前核对远端 HEAD=`b253eb1a48b9` 与基线一致；逐 blob 上传后复核远端 tree 逐 blob 全等、`MISMATCH 0`。
- 线上部署态指纹与本地真源逐字节 EXACT（CLI/ADV/relay），未触碰线上运行态。

## 4. 边界
- 密钥与数据文件（含 `relay-data.db`）不入库；真实付费账号 + 安卓/iOS 真机专人复测、手机端旧版缓存清理仍为质量边界。
