# FHES 线上运行态入库 GitHub 补推回执

- 日期：2026-12-27
- 专家：星衡
- 状态：**已入库**（主理人显式授权「线上部署态也补推一次，把线上运行态也入库」）
- 仓库：`xunyibao/xunyibao` · `main`
- 基线 HEAD：`8687ae94ffbd`（12-26 线上部署态取证资产补推回执）
- 口径：新增独立目录 `online-state/2026-12-27/`，存线上真实运行态的**脱敏取证快照 + 可复现取证脚本 + 说明**；不动线上运行态，不含 uid/手机号/授权明细/密钥。

## 1. 线上运行态快照（2026-12-27 00:06 只读取证，线上=本地=GitHub 三者一致）

| 云 | 入口 | 指纹 / 字节 | 运行态关键字段 |
|---|---|---|---|
| CLI 客户端 | `xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY` | `a445faea` / 2,636,369B | 行尾 `(6331,63,96)`，免责 77，12 外链 JS 12/12 HTTP200，`__FHES_ACCT_REBIND_V1__` + `__chRolePullFixDone` 标记在链 |
| ADV 顾问端 | `xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E` | `5768866e` / 1,889,539B | 整目录 node 槽位 |
| relay 后端 | 同上 | `server.js`=`89d54c99` / 433,263B | bootinfo `source=sqlite, users=9, events=12, sqlite=true, cloud=true, version=1.1.15`；`/api/users` 200、9 用户（4 绑定）；匿名 `GET /api/fhes/consent` 401 越权拒绝 |
| 模型云 | `fhes-model-svc.app.workbuddy.host/?sharecode=M4RPGIZME6` | `server 265771a0` / `xyzmap.js 1497b4f6` / `concepts.js 24f45e9b` / `actions.js d08af67a` | 近轮零改，在线访问需 `__wb_rsc` Cookie + 模型密钥头，本轮不触碰 |

## 2. 入库清单（`online-state/2026-12-27/`）
| 文件 | 说明 | 敏感扫描 |
|---|---|---|
| `runtime_snapshot.json` | 机器可读线上运行态快照（4,839B） | CLEAN |
| `_online_state_snapshot.py` | 只读取证脚本，可复现（5,771B） | CLEAN |
| `README.md` | 目录说明与脱敏策略 | CLEAN |

- 脱敏策略：**不含** uid、手机号、授权明细、模型密钥、PAT、publishableKey；仅存 md5、字节、git blob SHA、行尾、版本号、集合行数、HTTP 状态、外链 JS 指纹、公开入口与 appId/sandbox/sharecode。
- PAT/私钥/模型密钥/uid/手机号/publishableKey 敏感模式扫描 0 命中，`REDACTIONS []`。

## 3. 取证与边界
- 提交前核对远端 HEAD 与基线一致；逐 blob 上传后复核远端 tree 逐 blob 全等、`MISMATCH 0`。
- 本轮**纯只读取证与 GitHub 入库**，未执行任何部署动作，线上维持上批取证态；真实付费账号 + 安卓/iOS 真机专人复测、手机端旧版缓存清理仍为质量边界。
