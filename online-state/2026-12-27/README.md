# FHES 线上运行态入库包 · 2026-12-27

本目录保存 FHES 三朵云**线上真实运行态**的脱敏取证快照与可复现取证脚本，用于 GitHub 入库归档，使线上运行态可追溯、可复核。

## 文件
- `runtime_snapshot.json`：机器可读的线上运行态快照（抓取时间、三朵云身份与指纹、bootinfo、用户集合脱敏摘要、12 外链 JS 逐项状态、匿名越权拒绝码、免责计数、行尾分布）。
- `_online_state_snapshot.py`：只读取证脚本，可重跑再生快照。

## 脱敏策略
**不含** uid、手机号、授权明细、模型密钥、PAT、publishableKey。仅存 md5、字节数、git blob SHA、行尾分布、版本号、集合行数、HTTP 状态、外链 JS 指纹、公开入口与 appId/sandbox/sharecode。

## 线上权威指纹（2026-12-27 00:06 抓取，线上=本地=GithHub 三者一致）
| 云 | 入口 | 指纹 | 字节 | 备注 |
|---|---|---|---|---|
| CLI 客户端 | `xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY` | `a445faea` | 2,636,369 | 行尾 (6331,63,96)，免责 77，12 外链 JS 12/12 HTTP200 |
| ADV 顾问端 | `xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E` | `5768866e` | 1,889,539 | 整目录 node 槽位 |
| relay 后端 | 同上 | `server.js`=`89d54c99` | 433,263 | bootinfo `source=sqlite, users=9, events=12, cloud=true, version=1.1.15`；`/api/users` 9 用户（4 绑定）；匿名 `GET /api/fhes/consent` 401 |
| 模型云 | `fhes-model-svc.app.workbuddy.host/?sharecode=M4RPGIZME6` | `server 265771a0` 等 | — | 近轮零改，在线访问需 `__wb_rsc` Cookie + 模型密钥头，本轮不触碰 |

## 边界
本轮**纯只读取证与 GitHub 入库**，未触碰线上运行态；真实付费账号 + 安卓/iOS 真机专人复测仍为质量边界。
