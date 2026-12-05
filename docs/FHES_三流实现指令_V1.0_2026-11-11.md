# FHES 三流实现指令 V1.1（阶段 A 低风险轮 / 客户端 S3 去桩 / 档2 核心 42501 修复）

> **V1.1 修订（2026-11-11）**：P1 已完成并复核；P2 已完成、双门禁全绿、变异 8/8；**P3 经真码核验发现原方案有三重设计冲突，S3 去桩暂缓动码，待主理人裁决**（详见 P3 章节）。原 V1.0 的 P3-2 方案（`fhesCloud.db.set` 写 `wb_fhes_fid_<fid>_member_<mid>`）**经核验为错误，禁止执行**。
>
> 文档性质：实现指令（design 落盘），供工程师动码依据。
> 授权轮次（主理人 2026-11-11 AskUserQuestion 选定）：① 阶段 A 低风险轮 ② 客户端 S3 去桩 ③ 档2 核心 42501 修复。
> 阶段 C / N9 未入选本轮实现（G5/G6/③-P2-3 须先设计定稿；N9 冻结资产须另轮单独决策）。
> 铁律：每轮工程师动码须先 design 落盘 + 当轮显式授权（已满足）；**部署另轮授权**；禁跑 `_sync_all92.js`；6 副本须字节全等纯 CRLF；资产闸 ≤1,850,000B；四戳互锁禁 `-refactor`；禁改 `fhes-data.*.js`(bd0d5f9e/353088B)；探针零真实写云库。

---

## 0. 文件归属与执行相位（避免并发写冲突）

| 相位 | 改动文件 | 维护动作 | 风险 |
|---|---|---|---|
| **P1 relay-only** | `fhes-relay-svc/server.js`（cloudReq + redeem） | 无副本重建；`node --check` + 子集测试；部署另轮 | 低 |
| **P2 顾问端** | `src/consultant/app.js`（N4 sms + 档2 session-ensure + G7 client wrapper） | 经 `_recover_consultant_src.js` 重建 3 顾问副本 + 刷 6 门禁锁 + GATE A/B | 中 |
| **P3 客户端** | 客户端 6 副本（N4 pending_sms 文案 + S3 saveToFid 桩） | 真源编辑→手动 cp 5 副本（CRLF+字节全等）+ 发版门禁 bump | 中 |

P1→P2→P3 串行（同文件组不并行）。每相位完成并门禁全绿后再进下一相位。

---

## P1 · 阶段 A relay-only（③-P2-4 + G7 relay 半）

### P1-1 ③-P2-4：redeem 补 assigned_uid
- 文件 `fhes-relay-svc/server.js`，`/api/productcode/redeem`（约 L440-505）。
- 在 `_m.used_count=_used+1` 之后、`pUpsert('productcodes',_m.code,_m)`（约 L500）之前插入：
  ```js
  // ③-P2-4：直核/自核时把核销人记为归属使用人（转移已绑定的保持既有值优先）
  if(!_m.assigned_uid) _m.assigned_uid = uid;
  ```
- `uid` 已在 L443 取值；`if(!_m.assigned_uid)` 守卫生效，不覆盖 transfer/confirm 已置值。
- 验证：未转移码 redeem(uid='U1')→ `DB.productcodes[code].assigned_uid==='U1'`；先 transfer/confirm 置 '138...' 再同码 redeem→仍为 '138...'；同 `ref` 二次 redeem→`used_count` 不翻倍。

### P1-2 G7 relay 半：cloudReq 超时+重试
- 文件 `fhes-relay-svc/server.js`，`cloudReq()`（约 L38-46）。
- 加 `AbortController` 超时（建议 15s）+ 对 5xx/网络异常单次重试（读操作安全）；非 2xx 仍 throw。
- 不动路由、不动 `/api/sms`（本就不存在）。

### P1 验收
- `node --check fhes-relay-svc/server.js` 通过。
- 子集变异：mock fetch 永 pending→断言 15s 超时抛错；变异删 timer→断言变红（真红零假绿）。
- **不部署**（部署另轮授权）。

---

## P2 · 顾问端（N4 + 档2 核心 + G7 client 半）

### P2-1 档2 核心：consVisitCloudUpsert 写前云会话确保（解 42501）
- 文件 `src/consultant/app.js`，`consVisitCloudUpsert`（约 L7560-7605），在 `db[op](snap)`（约 L7589）之前插入：
  ```js
  // 档2 核心：写入前确保云 SDK 会话有效（JWT 自动附加以 c.auth 当前会话为前提）
  try {
    var _cc = (typeof c!=='undefined' && c && c.auth) ? c.auth : null;
    var _cu = (_cc && _cc.currentUser && _cc.currentUser.id) ? _cc.currentUser.id : '';
    if(!_cu || (typeof session!=='undefined' && session && session.user && session.user.id && _cu!==session.user.id)){
      _consVisitPendingAdd(vid); return;
    }
  } catch(e) { _consVisitPendingAdd(vid); return; }
  ```
- `fhesCloudCons()`（约 L10513-10524）**体零改**（A11/A05-A10 不受影响）。
- 注：列值注入 `snap[0].advisor_id=_sid`（L7588）保留且正确；本插入补「云会话有效」前置，使 `auth.uid()` 等于真实顾问，过 WITH CHECK。

### P2-2 档2 核心：consAfterLogin 补 pending 消费（修 N2 空窗）
- 文件 `src/consultant/app.js`，`consAfterLogin`（约 L10605-10610）末尾加（typeof/try 守卫）：
  ```js
  try { if(typeof consVisitSyncPending==='function') consVisitSyncPending(); } catch(e) {}
  ```
- 修「登录态恢复但 pending 永不消费」悬挂。

### P2-3 阶段 A N4：删 /api/sms 死路径
- 文件 `src/consultant/app.js`：
  - 删 `bookingNotify` 中 `if(method==='sms'){…}` 整支（约 L8217-8229，含 L8224 `pending_sms` 赋值）。
  - 删 `bookingNotifySms` 函数（约 L8244-8251，含 L8247 `apiPost('/api/sms'…)`）。
  - 删短信按钮（约 L8178 `📩 短信通知`）。
- **OTP 登录短信不动**：`consAcctSend`(L10579-10591)/`consAcctVerify`(L10595-10604) 走 `fhesAuthCons().sendOtp/verifyOtp`，全树 `/api/sms` 仅 L8247 一处，删除零交集。

### P2-4 阶段 A G7 client 半：apiFetchWithRetry
- 文件 `src/consultant/app.js`，`apiPost`/`apiGet`（约 L6497-6498）内部改调新增 `apiFetchWithRetry(path,opts,{timeout,retries,backoff})`；原签名不变→调用点零改。
- 超时建议 8–10s + 指数退避重试 2–3 次；`fetch` 包 `AbortController`。

### P2 维护动作（关键）
- 顾问端 3 副本由 `src/consultant/app.js` 经 `_recover_consultant_src.js`（reverseFbin/assembleConsultant/recover）重建：
  `publish-consultant/fhes-consultant-platform.html`、`fhes-relay-svc/public/index.html`、`publish-advisor/index.html`。
- 刷 6 处门禁锁：
  1. `contract_points.json:54` `expectMd5` ← 新顾问端 HTML md5
  2. `_preflight_consultant_src.js:23` `ONLINE_MD5` ← 新顾问端 HTML md5
  3. `_verify_advisor_slot.js` ZERO_REG L79-82：app.js md5/字节 + 3×HTML md5/字节 + contract_points.json md5/字节
- 跑 GATE A（`_preflight_consultant_src.js`）5/5 + GATE B（`_verify_advisor_slot.js`）24/24 ALL_PASS。
- 资产闸复核 ≤1,850,000B（逻辑小块改动，不破）。

---

## P3 · 客户端（N4 pending_sms 文案 + S3 saveToFid 桩）

### P3-1 阶段 A N4：删客户端 pending_sms 展示分支
- 客户端 6 副本中删 `else if(b.notifyMethod==='pending_sms')ntf='短信通道未就绪 · 待通知';`
- 坐标（行号因文件而异，grep 定位）：`fhes-workspace.html`(根源)、`publish-client/fhes-workspace.html`、`publish-client-v412/fhes-workspace.html`、`publish-client/index.html`、`publish-personal/family.html`、`publish-personal/index.html`、`web-client/family.html`（约 L17314 一带；`publish-client/index.html` 约 L12143；`publish-client-v412.min.html` 约 L14067）。
- 上游不再产生 `pending_sms` → 死分支清理。

### P3-2 客户端 S3 去桩 —— ⛔ **暂缓动码，须主理人裁决**（V1.1 更正）

**原 V1.0 方案经真码核验为错误，禁止执行。** 四条硬事实：

| # | 事实 | 坐标/证据 |
|---|---|---|
| 1 | `fhesCloud.db.set` **全文零实现**，只是死注释里的构想 | `fhes-workspace.html:23369` 唯一命中即注释；真实写入 API 是 `save(key,val)`(L970) → `_ktsStamp`(L962) → `isSyncKey`(L957, FID_PREFIX 白名单) → `pushSelfCloud` → relay selfData |
| 2 | 调用点 `saveToFid(null, uid, arc)` **传 fid=null** | L23541；`fhesArchiveSave` 内 `arc.fid=cur.fid||null`(L23530)，即 fid 结构性未就绪。直接去桩会写 `wb_fhes_fid__member_<uid>` 空 fid 污染键 |
| 3 | `fidMirror()` **已在写同名 `_member_<mid>` 键**（成员主索引镜像：id/name/relation/gender/age/role/status/consentStatus/visible） | L953-954；relay 读端 `public/index.html:4681+` 消费该键。`saveToFid` 若写同名键会**覆盖成员主索引**，属数据破坏 |
| 4 | `arc` 含 `medicalHistory / medications / allergies / diagnosis / consentStatus / redFlags` 等 **PIPL 敏感明细**；桩注释明示「仅本人明细可入库；过渡期 fid 未就绪」 | L23364-23370 + `fhesEmptyArchive`(L23345)。混入共享 `_member_` 键会把敏感数据暴露给家庭其他成员 |

⇒ 结论：**「去桩＝接通末端 writer」不成立**。这不是接通通道，而是需要「新键族 + 读端 + 授权矩阵 + fid 归户」的完整设计，实质属于 G1 / P0-01 范畴。

**三个可选裁决（待主理人选定后方能动码）**：
- **A（推荐·保守）**：本轮**只做零风险部分**——客户端 6 副本删 `pending_sms` 死文案（P3-1）+ 桩注释更新为「待 G1 定稿」；`saveToFid` 保持 no-op。6 副本同步 + 四戳 bump V5.0.28。S3 去桩并入 G1 设计轮。
- **B（完整设计）**：先落盘《S3 档案明细键族设计》——新增独立键 `wb_fhes_fid_<fid>_archive_<mid>`（不覆盖 `_member_`）、fid 由 `_curFid()`(L16159) 取且空则拒写、加 `fidConsentGate` 授权判定、relay 读端补消费、D-09 白名单核对；设计定稿后再动码（触发 6 副本 + 四戳）。
- **C（不动）**：客户端 6 副本本轮零改动，P3 整体并入 G1 轮一次性处理。

**⛔ 无论选哪项，本轮不动 `saveToFid` 实现体**；P3-1 为纯删除死文案，可独立安全执行（上游顾问端 N4 已不再产生 `pending_sms`）。

### P3 维护动作（关键）
- 客户端 6 副本须字节全等、纯 CRLF。**禁跑 `_sync_all92.js`**（会覆盖成 full app→门禁红）。
- 机制：编辑真源 `fhes-workspace.html` → 手动 `cp` 至其余 5 副本（`publish-client-v412/fhes-workspace.html`、`publish-client/fhes-workspace.html`、`publish-personal/family.html`、`publish-personal/index.html`、`web-client/family.html`）→ 校验 6 副本 md5 全等 + `bareLF=0`。
- 发版门禁：版本戳 bump 至 `V5.0.(y+1)`（四戳互锁，**禁用 `-refactor`**）；资产闸自然通过。
- **不部署**（部署另轮授权）。

---

## 递延项（不在本轮）
- 档2 `family_id` 归户注入 + JWT claim：待 G1 PRD 定稿（结构性前提：归户前 family_id 恒空、JWT 无 claim 载体）。
- 档2 `visitWriteBackToFamily` 失败重试/入队：需 relay 通道 RLS 放行取证（设计项）。
- 阶段 C（G5/G6/③-P2-3）：净新增 UI，须先设计定稿（G6「频段」术语澄清）。
- N9：冻结资产折扣文案，须另轮单独决策（换名或 bump `?v=` + 重走全套门禁）。

## 回滚点
- 每相位开始前 `cp -r` 备份受影响目录（`fhes-relay-svc/`、`src/consultant/`、`publish-consultant/`、`publish-advisor/`、`fhes-workspace.html` 及 5 客户端副本）。
- 任一门禁非全绿 → 还原备份，不进下一相位。
