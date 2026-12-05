# FHES 购买人≠使用人分离 · 独立进程设计草案 V1.0
## 依据：阶段二B补充裁决 ③（主理人 2026-11-10 硬性裁决）

**性质**：只读设计草案，供主理人裁决；**本轮不实现**，实现须主理人另轮显式授权。
**裁决原文**：产品码和角色权益码会存在购买人和使用人不一致的情况，在这里要单独开一个进程来实现此功能，但购买人还需要通过站内信息和邮箱来申请和确认新使用人的信息。

---

## §0 背景

- 产品码（如 VISIT12 类 12 次巡访码）与角色权益码（顾问/运营赠送的权益码）存在 **购买人 ≠ 使用人** 的常态：企业采购赠员工、子女购赠父母、机构批量采购分发等。
- 现有 relay `POST /api/productcode/redeem` 闭环只处理「持有码者自行核销」，不区分购买人与使用人，也未提供「指定/转移使用人」能力。
- 裁决要求：**单独开一个进程**处理此场景，且转移须购买人经 **站内信息 + 邮箱** 双通道申请并确认新使用人。

## §1 需求边界（草案，待裁决确认）

| 项 | 规定 |
|---|---|
| 进程边界 | 独立于现有 `redeem` 闭环，不内联进 redeem 成功分支（避免破坏既有幂等/派发） |
| 发起方 | 购买人（码的初始归属 `purchaser_uid` 持有者） |
| 双通道通知 | 站内信息（`inapp`，已通） + 邮箱（`email`，本案**预留接口**，不本届强制发真实邮件） |
| 确认动作 | 购买人显式确认新使用人身份信息（姓名/联系方式/关系）后方可绑定 |
| 风控 | 转移须购买人确认，防码滥用；记录转移审计轨迹 |
| 适用对象 | 产品码（`productcodes` 行） + 角色权益码（`rolecodes` 行，若存在） |

## §2 进程架构

```
购买人 ──(发起转移申请)──▶ POST /api/code/transfer
                              │
                              ├─ 写 transfer 记录 (status=pending_confirm)
                              ├─ 站内信息通知购买人 (inapp, notify_send)
                              └─ 邮箱通知购买人 (email, 预留接口 status=reserved)
                              │
购买人 ──(确认新使用人信息)─▶ POST /api/code/transfer/confirm
                              │
                              ├─ 校验购买人身份 + 新使用人信息完整
                              ├─ 绑定 assigned_uid = 新使用人
                              ├─ transfer.status = confirmed
                              └─ 可选：通知新使用人 (inapp)
                              │
新使用人 ──(正常 redeem)────▶ POST /api/productcode/redeem (按 assigned_uid 核销)
```

- **不在** redeem 成功分支内联处理；redeem 仅读取已绑定的 `assigned_uid`。
- 与方案 B 已上线的 D2 独立码派发、C2 站内通知、C5 归因 **解耦**，互不干扰。

## §3 数据模型扩展（草案）

`productcodes` 行新增字段（向后兼容，旧码缺省）：

```json
{
  "code": "VISIT12-...",
  "purchaser_uid": "<购买人 uid>",
  "assigned_uid": "<使用人 uid，初始=购买人，转移后为新使用人>",
  "transfer_status": "none | pending_confirm | confirmed",
  "transfer_history": [ { "from":"purchaser","to":"assigned","at":<ts>,"channel":"inapp+email" } ]
}
```

角色权益码（`rolecodes`，若沿用同结构）同理。

## §4 端点设计（草案）

| 端点 | 方法 | 说明 |
|---|---|---|
| `/api/code/transfer` | POST | 购买人发起转移申请；body={code, purchaser_uid, new_user_contact}；创建 pending_confirm 记录 + 双通道通知 |
| `/api/code/transfer/confirm` | POST | 购买人确认新使用人信息；body={transfer_id, purchaser_uid, new_user_info}；校验后绑定 assigned_uid |
| `/api/code/transfer/status` | GET | 查询转移状态（购买人视角） |

> 所有端点沿用既有 `checkNotifyAuth` 入向鉴权（默认放行、配 `RELAY_NOTIFY_SECRET` 强校验）。

## §5 双通道通知

- **站内信息（inapp）**：复用方案 B 已上线的 `notify_send('inapp', ...)`，正式路径。
- **邮箱（email）【裁决④：本届真实发送，路径=Agent Mail 旁路】**：relay 不直接调用任何 SMTP/邮件 API（cloud-service 仅暴露认证邮件(OTP/登录)能力、无 relay 可调用的通用事务邮件接口）。改为 `notify_send('email', ...)` 将邮件写入 `fhes_relay_store` 的 `email_queue` 集合（`status:'pending'`），由 WorkBuddy Agent Mail（发件人 `xunyibao@agent.qq.com`）经旁路自动化读取队列并真实发出，发后回写 `status:'sent'`。详见 §12。

## §6 状态机

```
none ──(发起)──▶ pending_confirm ──(购买人确认)──▶ confirmed ──(redeem)──▶ 使用人核销
   ▲                    │
   │                    └──(超时/撤销)──▶ none (记录撤销轨迹)
```

## §7 与现有 redeem 闭环的解耦

- `redeem` 成功分支（方案 B 已上线，matched===true 后）**不新增**转移逻辑；仅消费 `assigned_uid`。
- 转移进程只负责「绑定 assigned_uid」，不参与核销、不触发 D2 派发、不写 `fhes_visits`。
- 二者共享同一 `productcodes` 存储，但通过字段（`assigned_uid`/`transfer_status`）而非控制流耦合。

## §8 合规与风控

- 转移须购买人显式确认，避免码被未授权转移。
- 全链路 `transfer_history` 审计。
- 邮箱通道本届仅占位（reserved），不泄露任何真实邮件凭证。

## §9 裁决结果（2026-11-10 主理人裁定）

| # | 问题 | 裁决 |
|---|---|---|
| 1 | 角色权益码是否纳入首批？ | **两个都要**（产品码 + 角色权益码双覆盖首批） |
| 2 | 新使用人身份校验粒度？ | **实名 + 手机号校验**（非仅记录联系信息） |
| 3 | 转移撤销/退回？ | **允许**；24h 内由购买人自助申请撤销/退回；超 24h 需申诉 + 管理员后台操作 |
| 4 | 邮箱真实发送？ | **本届介入 cloud-service 邮件能力**；发送方 `xunyibao@agent.qq.com`（workbuddy 绑定邮箱） |

## §10 实施规格要点（基于裁决）

- **覆盖范围**：`/api/code/transfer` + `/api/code/transfer/confirm` + `/api/code/transfer/status` 同时作用于 `productcodes`（产品码）与 `rolecodes`（角色权益码）两类行。
- **新使用人校验**：confirm 阶段校验新使用人 `real_name`（实名）+ `phone`（手机号，格式/归属校验），任一缺失或格式非法则拒绝绑定。
- **撤销/退回状态机**：
  - `confirmed` → `revoked`（24h 内由购买人自助申请，记录 `revoked_at` + 原因）→ 码回到 `purchaser_uid` 持有、`transfer_status=none`。
  - 超 24h：仅 `appeal` 态（用户提交申诉），由管理员后台（P2）操作；relay 侧不提供自助入口。
- **双通道通知（均真实发送）**：
  - 站内信息 `inapp`：复用 `notify_send('inapp', ...)`（已上线）。
  - 邮箱 `email`【路径=Agent Mail 旁路，非 cloud-service 直调】：relay 将待发邮件入队 `email_queue`（`status:'pending'`，记录 to/subject/body/owner_id/关联 transfer_id），由 WorkBuddy Agent Mail 旁路自动化读取队列、以 `xunyibao@agent.qq.com` 真实发出并回写 `status:'sent'`；relay 不持有任何 SMTP 凭证，亦不调用 cloud-service 认证邮件接口。
- **与 redeem 解耦**：redeem 仅消费 `assigned_uid`，不内联转移逻辑；转移进程只绑 `assigned_uid`。

## §11 实施分期（更新）

- **P1（本案范围，已裁定）**：双码覆盖 + 实名/手机号校验 + 24h 自助撤销/退回 + 邮箱真实发送（Agent Mail 旁路：email_queue + 旁路自动化）+ 隔离子集变异验证（零生产云写）。
- **P2（后续）**：转移超时自动撤销、申诉流程 + 管理员后台转移管理视图、角色权益码 redeem 侧 `assigned_uid` 消费联调、email_queue 失败重试/告警。
- 实现前须：① 主理人显式授权 relay 改动与重部署；② 主理人另轮授权创建 Agent Mail 旁路自动化；③ 隔离子集变异验证（零生产云写）。

---

## §12 实施架构 · Agent Mail 旁路（裁决④落地方式）

- **relay 侧（fhes-relay-svc/server.js）**：
  - `notify_send('email', payload)` 改为：写 `fhes_relay_store` 的 `email_queue` 集合，行结构 `{id, owner_id, to, subject, body, transfer_id, status:'pending', created_at, sent_at:null}`；返回 `{ok:1, channel:'email', queued:true}`。
  - 不读取、不持有任何 SMTP/邮件服务凭证。
- **旁路自动化（WorkBuddy Automation，需另轮授权创建）**：
  - 周期（如每 5 分钟）读取 `email_queue` 中 `status='pending'` 的行（经与 relay 同云的云数据库访问）。
  - 对每行调用 Agent Mail（`mcp__agent-mail__SendMessage`），发件人 `xunyibao@agent.qq.com`，收件人 `to`，主题/正文取自队列。
  - 发送成功回写 `status:'sent'` + `sent_at`；失败保留 `pending` 待下次重试（P2 加告警）。
  - 该自动化须绑定 relay 所属云（lrDReX / advisor-workbench），方能读 `fhes_relay_store`。
- **与 inapp 一致性**：转移发起/确认两节点均触发 inapp（写库正式路径）+ email（入队旁路），双通道齐发；购买人可在站内信与邮箱同时收到。

## §13 实施取证记录（2026-11-10，主理人授权 A+B 完成）

- **授权**：主理人对 AskUserQuestion 选「授权A·relay改动+重部署」+「授权B·创建Agent Mail旁路自动化」两项全授权；实现 = 仅改 `fhes-relay-svc/server.js`，客户端 6 副本 / 顾问端 app.js 零改动 ⇒ `consultant_md5_lock`（7bf80f03）/ 全门禁常量不刷新。
- **relay server.js 改动落点（真源）**：
  - `freshDB()` 三新集合 `rolecodes` / `email_queue` / `transfers`；`rebuildFrom()` 三集合解析；`codeStore(kind)` / `codeCollectionName(kind)` 双集合解析器（productcodes + rolecodes）。
  - 新增 `GET /api/code/transfer/status`；`POST /api/code/transfer` / `confirm` / `revoke` 三端点：transfer 置 `pending_confirm` + 双通道通知（inapp 写库 + email 入队）；confirm 校验 `real_name` 非空 + `phone` 正则 `/^1[3-9]\d{9}$/`，通过则迁移 `phone` 字段 + 绑定 `assigned_uid` + `confirmed`；revoke 仅 `confirmed` 且 24h 内可自助（回滚 `phone` 至 `transfer_original_phone`、状态 `none`），超 24h 仅 `appeal` 无自助入口。
  - `POST /api/productcode` 增加角色码路由（`kind:'role'`→写 `rolecodes`，修复 404）。
  - `notify_send` email 分支由 reserved 占位改为**入队 `email_queue`**（`status:'pending'`，relay 不持任何 SMTP 凭证）；新增 `GET /api/email_queue`（按 status 过滤）+ `POST /api/email_queue/sent`（回写 `status:'sent'` + `sent_at`），均沿用 `checkNotifyAuth`。
  - md5 演进：基线 `f23fbf98`(32,480B) → 首批量 `3e6d5ac0`(41,447B) → 角色码路由修复 `ce86331c`(41,780B) → 加 email_queue 桥 `39f4e189`(43,287B)；`node --check` 全程 PASS。
- **隔离子集变异验证（零生产云写）**：`_verify_p3_transfer_relay.js` 跑通 发码→transfer→status→confirm(合法/非法)→phone 迁移→24h 自助撤销回滚 + rolecodes 双码覆盖 + 重复转移 409；三类突变断言（`_r2.phone=_ph` 置空 / `24*3600*1000` 改 1 / 路由移除）均转红证非假绿 ⇒ **GATE GREEN 3/3 exit 0**。回归 `_verify_p1_04_notification.js`(2/2) 与 `_verify_p2_02_acq_relay.js`(4/4) 均 GREEN，零回归。
- **lrDReX 重部署 + 线上取证（deploy 轮授权）**：`workbuddy_sites_deploy` 以 `directory=fhes-relay-svc/`、`appId=wbapp_lrDReXkYidh0zgWetbmYVG`、`userAskedToPublish=true` → verified=true / deployedAs=http-service / sandboxId=bf417f7e…（覆盖既有）；线上非破坏性探针全绿（新端点 nonexistent→404、redeem 零消耗 `usedCount:0`、VISIT12 `used_count:0`、byChannel 标记 intact、`GET /api/email_queue?status=pending` 返回空队列）。回滚备 `_bak_p3_transfer_predeploy/`（含 `server.js.3e6d5ac0` 与 `server.js.ce86331c` 中间态）。
- **裁决④邮箱真实发送 · Agent Mail 旁路自动化（B，已创建）**：
  - 自动化 ID `6ff69362-dc4b-439b-b873-1bf83594e649`，status `ACTIVE`，周期 `FREQ=HOURLY;INTERVAL=1`（平台最小粒度=每小时；如需更密可改 rrule）。
  - 逻辑：周期 `GET /api/email_queue?status=pending&sharecode=VKBTMFSNEY` → 对每条 `pending` 经 Agent Mail `mcp__agent-mail__SendMessage`（发件=已连接账户 `xunyibao@agent.qq.com`，to=行.to，subject/body=行字段）真实发送 → 成功才 `POST /api/email_queue/sent` 回写 `sent`；失败保留 `pending` 重试。沿用 `checkNotifyAuth`（线上未配 `RELAY_NOTIFY_SECRET`，无需 `x-fhes-notify-key` 头）。
  - **端到端实证（隔离本地 relay，零生产云写 + 真实发信）**：本地 spawn 真实 relay（PORT=8897 / RELAY_CLOUD_ENABLED=false）→ issue+transfer+confirm 入队 3 封 pending 邮件 → 经本会话 Agent Mail 真实发出（daily quota 50→47，`queued:true`）→ `POST /api/email_queue/sent` 回写 → `GET` 复核 `pending` 清空、`sent` 含 3 行。证明自动化逻辑（读队→发信→回写）全闭环可用；线上仅差周期性触发。
- **待办/风险（P2，本轮不做）**：email_queue 失败告警/重试上限、转移超时自动撤销、申诉+管理员后台、角色码 redeem 侧 `assigned_uid` 消费联调。
