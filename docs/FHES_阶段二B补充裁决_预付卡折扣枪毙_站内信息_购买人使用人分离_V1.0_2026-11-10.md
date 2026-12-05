# FHES 阶段二B方案 · 补充裁决底稿 V1.0
## 预付卡枪毙 / 折扣枪毙 / 站内信息提醒 / 购买人≠使用人独立进程

**日期**：2026-11-10
**性质**：主理人四条硬性裁决，写死，不可变通；相关任务及代码全部枪毙。
**前置**：`docs/FHES_阶段二B方案_实施权威对账底稿_V1.1_2026-11-10.md`（方案 B 已上线，仅改 relay server.js，客户端/顾问端零改动）。

---

## §0 裁决总览

| # | 裁决 | 写死结论 | 代码影响 | 部署影响 |
|---|---|---|---|---|
| ① | 预付卡 | 不走预付卡方式；产品码=线下购实物后赠送，不预付单购 | 零预付卡代码（已枚举确认） | 无 |
| ② | 短信网关 | 不走短信，走站内信息；预留邮箱 | server.js notify_send 枪毙 sms、预留 email | relay 重部署（待授权） |
| ③ | 购买人≠使用人 | 单独开进程；站内信息+邮箱申请确认新使用人 | 新进程（先只读设计） | 待设计+授权 |
| ④ | 折扣 | 产品无折扣概念，枪毙 | app.js:9042-9043 文案移除 | 顾问端重部署+刷锁（待授权） |

---

## §1 裁决① 预付卡合规（写死：不走预付卡）

**裁决原文**：预付卡合规裁决肯定不会走预付卡方式，这个在文件及记忆中写死，相关任务及代码全部枪毙掉。目前的产品码是客户在线下购买了实物产品后送的，不会预付单独购买。

**事实枚举（只读）**：
- 代码侧（`app.js` / `server.js` / `fhes-workspace.html`）Grep `预付|prepaid|储值|充值|余额|预付卡|预付码` → **0 命中**。即系统从未实现预付卡/储值/余额机制。
- 文档侧「预付卡合规风险」仅作为**待裁决登记**存在，共 4 处：
  1. `docs/FHES_P0-03_产品码交易闭环_增量PRD_V20261108.md` R-01（L74/L149/L256/L279）
  2. `docs/FHES_P0-03_云端核销与防复用_增量设计_V20261108.md` C-7（L73/L151/L290 + L474 口径）
  3. `docs/FHES_客户端激活与角色码消费_实施底稿_V1.0_20261107.md` L323/L346
  4. `docs/FHES_遗留问题与待处理清单_V1.0_2026-11-10.md` E2（L89）/ Q-04（L105）
  5. `docs/FHES_B2_ruleCfgSummary可读性增强_实施对账底稿_V1.0_2026-11-10.md` L159 提及（长期挂起项）

**写死动作**：
- 上述 R-01 / E2 / Q-04 全部标记为「**已裁决（2026-11-10）：不走预付卡方式；产品码=客户线下购实物后赠送、不预付单独购买；R-01 合规风险消除**」。
- 业务模型澄清：**产品码 = 客户在线下购买实物产品后，由顾问/运营赠送的已付费凭证**；平台不提供任何预付、储值、单独购买码的机制；不提供取消/退款入口（与既有口径一致）。
- **无代码改动**（本来就没有预付卡代码）。

---

## §2 裁决② 短信网关→站内信息 + 邮箱预留（写死：不走短信）

**裁决原文**：短信网关也不会走这条路，我们要走的是站内信息提醒，后续要预留邮箱提醒的功能。

**现状（方案 B 已上线）**：`fhes-relay-svc/server.js` 的 `notify_send(channel,payload)`（L125-156）支持 `inapp`（真实写库，正式路径）与 `sms`（dry-run 仅落库+模拟回执，零真实 HTTP/零凭证读取）。

**写死动作（server.js 改造，待主理人授权重部署）**：
- **枪毙 `sms` 通道**：移除 dry-run sms provider 分支（L143-155）；`notify_send` 不再接受 `sms` 作为有效通道（收到未知/不支持通道返回明确错误，而非静默落库）。
- **`inapp` 为唯一正式触达路径**：维持既有写库行为不变。
- **预留 `email` 接口**：新增 `email` 通道分支骨架（函数签名/字段占位、`status:'reserved'`、注释标明「预留，本届不实现、不读取任何 SMTP/邮件服务凭证」），不发起任何真实邮件。
- **C2 设计变更**：不做真实短信发送、不做 `pending_sms` 转正 UI（方案 B 推迟项中关于短信的部分整体取消）。

---

## §3 裁决③ 购买人≠使用人 · 独立进程（写死：单独开进程）

**裁决原文**：产品码和角色权益码会存在购买人和使用人不一致的情况，在这里要单独开一个进程来实现此功能，但购买人还需要通过站内信息和邮箱来申请和确认新使用人的信息。

**需求要点**：
- 产品码 / 角色权益码的**购买人 ≠ 使用人**是常态（如企业采购赠员工、子女购赠父母）。
- 须有**独立于现有 relay `redeem` 闭环**的进程/服务来处理「转移/指定使用人」。
- 流程：购买人发起申请 → 经**站内信息 + 邮箱**双通道通知 → 购买人**确认新使用人信息**（身份/联系方式）→ 系统绑定新使用人 → 新使用人可正常 redeem。

**进程边界（先只读设计草案，交主理人裁决后再动码）**：
- 不在 `redeem` 成功分支内联处理（避免破坏既有幂等/派发闭环）。
- 新增独立端点/服务，如 `POST /api/code/transfer` + 站内信息(`inapp`)+邮件(`email`预留)双通知 + 购买人确认态机。
- 数据：产品码行增 `purchaser_uid` / `assigned_uid` / `transfer_status` 字段；角色权益码同理。
- 合规：转移须购买人显式确认，防码滥用。

---

## §4 裁决④ 折扣枪毙（写死：产品无折扣概念）

**裁决原文**：产品没有折扣概念，这个要把相关功能和代码枪毙掉。

**事实枚举（只读）**：
- 折扣仅残留在顾问端 `src/consultant/app.js:9042-9043` 会员档 benefit 文案：
  - L9042 M2：`benefit:'21 天打卡 + 轻干预折扣'`
  - L9043 M3：`benefit:'顾问精读权益 + 专项折扣'`
- 客户端 6 副本（`fhes-workspace.html`）Grep `折扣|discount|coupon|预付|prepaid` → **0 命中**。
- relay `server.js` Grep `折扣|discount|coupon|短信|sms|预付|prepaid` → **0 命中**（即无折扣/短信/预付真实逻辑）。
- D1 折扣热更：此前枚举 `折扣|discount|coupon|优惠券|满减|打折` 全库 40+ 命中多为 `.bak`/node_modules 噪声，真源代码**0 折扣功能实现**（仅上述文案）。

**写死动作（app.js 改造，待主理人授权重部署+刷锁）**：
- 移除 `app.js:9042-9043` 两处「折扣」字样（如 M2 改 `benefit:'21 天打卡 + 轻干预权益'`、M3 改 `benefit:'顾问精读权益 + 专项服务'`），消除一切「折扣」表述。
- 因改 `app.js` → 击穿 `consultant_md5_lock`（`7bf80f03`）→ 须 `_rebuild_cons_p202.js` 重建三副本（publish-consultant/publish-advisor/fhes-relay-svc/public）+ 刷新 6 处锁常量（contract_points.json:54 / _preflight_consultant_src.js:23 / _verify_advisor_slot.js:79-82 含 ZERO_REG 自指闭环）。
- **D1 折扣热更彻底关闭**；PRD-002 S2-3「本轮不设折扣」升级为「**永久不设置折扣**」。

---

## §5 总体影响面与门禁

| 项 | 是否受影响 | 说明 |
|---|---|---|
| 客户端 6 副本 | 否（裁决④仅改顾问端 app.js） | 客户端零折扣/预付/短信逻辑，本就不受影响 |
| 顾问端 app.js | 是（裁决④） | 移除折扣文案 → 刷锁+重部署 |
| relay server.js | 是（裁决②） | notify_send 改造 → relay 重部署 |
| contract_points.json / 门禁常量 | 是（仅裁决④触发刷锁） | 裁决② server.js 改动不触锁（relay 非顾问端锁） |
| 发布闸 | 不整跑（铁律） | 仅隔离子集验证，零生产云写 |
| 预付卡代码 | 无 | 本来就无 |

---

## §6 实施授权闸门（须主理人当轮显式授权）

| 动作 | 文件 | 是否部署 | 授权要求 |
|---|---|---|---|
| ④ 折扣文案移除 + 刷锁 | app.js + 三副本 + 锁常量 | 顾问端 redeploy | 主理人当轮授权 |
| ② notify_send 改造 | server.js | relay redeploy (lrDReX) | 主理人当轮授权 |
| ③ 购买人≠使用人设计 | 新进程/端点 | 设计先交裁决 | 先设计后授权 |

> 注：顾问端平台部署目标为 lrDReX（`appId=wbapp_lrDReXkYidh0zgWetbmYVG`，`localDir=fhes-relay-svc` 为 relay 源；顾问端 app.js 经 `_rebuild_cons_p202.js` 产出三副本，其中 `publish-consultant/`/`publish-advisor/` 为顾问端平台副本，`fhes-relay-svc/public/` 为 relay 静态托底）。具体部署映射以 `.genie` 与 `_rebuild_cons_p202.js` 为准。

---

## §7 待办清单

- [x] 写死四条裁决进文件与记忆（本底稿 + 遗留清单 E2/Q-04 + 日志）
- [x] 预付卡 R-01/E2/Q-04 关闭（无代码）
- [x] ④ app.js 折扣文案移除（M2/M3 `折扣`→`权益`/`服务`）+ 刷 consultant_md5_lock(6处) + 顾问端重部署（lrDReX 2026-11-10）
- [x] ② server.js notify_send 改造（枪毙 sms / 预留 email）+ relay 重部署（lrDReX 2026-11-10）
- [x] ③ 购买人≠使用人独立进程：只读设计草案已出（`docs/FHES_购买人使用人分离_独立进程_设计草案_V1.0_2026-11-10.md`），待主理人裁决后实现

## §8 实施与线上取证记录（2026-11-10，主理人授权全三项）

### ④ 折扣枪毙
- 编辑 `src/consultant/app.js:9042-9043`：M2 `benefit:'21 天打卡 + 轻干预折扣'`→`'21 天打卡 + 轻干预权益'`；M3 `benefit:'顾问精读权益 + 专项折扣'`→`'顾问精读权益 + 专项服务'`（2 字对 2 字，app.js 字节数维持 886590，仅 md5 变）。
- `_rebuild_cons_p202.js` 重建 → 顾问端 HTML 新 md5 `<TOKEN_REDACTED>`（947494B）→ `cp -p` 同步 publish-advisor/index.html + fhes-relay-svc/public/index.html（三副本字节全等）。
- 锁刷新 6 处：`contract_points.json:54` expectMd5、`_preflight_consultant_src.js:23` ONLINE_MD5、`_verify_advisor_slot.js` ZERO_REG[0]app.js / [1]publish-consultant / [2]relay-public / [3]contract_points.json 自指。
- 验证：`node _verify_advisor_slot.js` = **24/24 ALL_PASS**；旧 md5 残留 grep = 0。
- 部署：lrDReX redeploy（appId=wbapp_lrDReXkYidh0zgWetbmYVG，directory=fhes-relay-svc/）→ 线上根 HTML md5 = `ebb9ae88` / 947494B（MATCH=YES）。

### ② 短信改造
- 编辑 `fhes-relay-svc/server.js` `notify_send`（L124-163）：`inapp` 维持正式写库路径；删除 `sms` dry-run 分支；新增 `email` 预留分支（`status:'reserved'`，不本届发真实邮件、不读取 SMTP 凭证）；未知/unsupported 通道返回 `ok:0` 明确拒绝（不再静默落库）。
- 验证：`node --check` PASS；`sms::`/`channel:'sms'`/`dry-run sms` 实现残留 grep = 0（仅余「sms gateway discontinued」拒绝提示文案）。
- 部署：随 lrDReX 单次 redeploy 上线（与 ④ 同源目录）。线上 `/api/notification` inapp → `ok:1`；sms 通道经路由硬编码 inapp 不可达（防御态，符合裁决）。
- **零真实短信、零 SMS_*/WECOM_* 凭证读取、零产品码消耗。**

### ③ 独立进程
- 只读设计草案已落地（见 §上方链接文档），未实现；待主理人裁决 4 项待确认问题后授权实现。

### 线上取证（带 ?sharecode=VKBTMFSNEY，零真实写/零核销/零消耗）
- 根 HTML `ebb9ae88`/947494B MATCH=YES；`/api/health` 200 `cloud=on`；`/api/productcode` VISIT12 `used_count:0`（无 dispatch_visit12）；`/api/acq` 含 `byChannel:{}`；`/api/productcode/redeem` nouid→`400 nouid` `usedCount:0`；`/api/notification` inapp `ok:1`。
