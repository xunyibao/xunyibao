# FHES · 阶段 B · Wave A 设计底稿 V1.0（2026-11-12）

> 上位：V2.0 遗留对账 §5 组 2（G5–G10）、P2-S5 取证底稿。
> 范围：**Wave A = G7（③-P2-1 / ③-P2-2）+ G8 ③-P2-4（redeem 纳入 rolecodes）**。
> 铁律边界：relay **纯改**（仅 `fhes-relay-svc/server.js` 单文件）；**零顾问端锁刷新、零客户端 6 副本重建、零四戳/资产闸触发**；**部署须主理人当轮显式授权**（实现 + QA ALL_PASS 后请求）。
> 真源坐标以 2026-11-12 实测为准；代码为权威源。

---

## 0. 推进波次与授权模型

- Wave A 选定（主理人 AskUserQuestion 裁决）：仅改 relay `server.js`，隔离子集变异验证（`RELAY_CLOUD_ENABLED=false`），不刷新顾问端 `consultant_md5_lock` 6 处、不重建客户端副本。
- 本底稿为**唯一实现依据**；工程师据本稿改码 → QA 变异验证 → 主理人当轮显式授权部署 → 线上取证。
- 不在本波：G5/G6/G8-③-P2-3/N4（Wave B，顾问端 UI）、G9/G10（Wave C）。

---

## 1. 真源现状坐标（已实测）

| 项 | 坐标 | 现状 |
|---|---|---|
| ③-P2-1 email 入队 | `server.js:333-349` `notify_send` email 分支 | qrow 仅 `{status:'pending', sent_at:null}`；无 `attempts`/`max_attempts`/`last_error` |
| ③-P2-1 回写成功 | `server.js:818-827` `/api/email_queue/sent` | 仅成功置 `sent`；**无失败路径** |
| ③-P2-1 列表 | `server.js:510-515` `/api/email_queue` | 按 `status` 过滤（已支持 `failed` 查询，但无项会落到 failed） |
| ③-P2-2 自动回滚 | 全文件 | **无 `setInterval` 自动回滚 cron**（仅 `scheduleBackup` 用 setTimeout，line 168-180） |
| ③-P2-2 自助撤销 | `server.js:749` | 仅 24h 内 `Date.now()-confirmed_at>24h` → 403 自助撤销；无服务端超时回滚 |
| ③-P2-4 redeem 查询 | `server.js:619-621` | `_rows` 仅 `DB.productcodes`；rolecodes 永不命中 → 角色权益码无法核销 |
| ③-P2-4 写回 | `server.js:674` | `pUpsert('productcodes', _m.code, _m)` 硬编码 productcodes |
| ③-P2-4 verify 查询 | `server.js:477` | 同上仅 productcodes（只读，连贯性缺口） |
| rolecodes 存储 | `server.js:602-606` | issue 时 `kind==='role'` 已正确入 `DB.rolecodes`；redeem 侧未消费 |

---

## 2. 改动清单（6 处编辑，全部单文件 server.js）

### E1 · 配置常量（顶部配置区，CLOUD_ENABLED 之后，约 line 33 之后）
```js
var EMAIL_MAX_ATTEMPTS = Number(process.env.RELAY_EMAIL_MAX_ATTEMPTS) || 3;
var EMAIL_MAX_PENDING_PER_OWNER = Number(process.env.RELAY_EMAIL_MAX_PENDING) || 10;
var AUTO_REVERT_DAYS = Number(process.env.RELAY_AUTO_REVERT_DAYS) || 7;
var AUTO_REVERT_INTERVAL_MS = Number(process.env.RELAY_AUTO_REVERT_INTERVAL_MS) || 3600000;
var AUTO_REVERT_DISABLED = process.env.RELAY_AUTO_REVERT_DISABLED === '1';
```

### E2 · `notify_send` email 分支增强（line 340-344 qrow）
- qrow 增加字段：`attempts:0, max_attempts:EMAIL_MAX_ATTEMPTS, last_error:''`。
- 入队前 per-owner 上限检查：统计 `DB.email_queue` 中 `owner_id===owner && status in ('pending','throttled')` 数量；`>= EMAIL_MAX_PENDING_PER_OWNER` 则 `qrow.status='throttled'`（**不丢**，待清理），否则 `'pending'`。

### E3 · 新增 `/api/email_queue/fail` 端点（在 `/api/email_queue/sent` 之后，约 line 827 之后）
```
POST /api/email_queue/fail  (沿用 checkNotifyAuth 入向鉴权)
body: { id, error }
- 项不存在 → 404
- status==='sent' → 200 {ok:0, ignored:true}（已成功，忽略）
- 否则：
    item.attempts++;
    item.last_error = String(error||'');
    if (item.attempts >= item.max_attempts) {
      item.status = 'failed'; item.failed_at = Date.now();
      notify_send('inapp', { owner_id: item.owner_id, title:'邮件发送失败',
        body:'队列项 '+id+' 重试 '+item.attempts+' 次仍失败，请检查收件配置。', dedup_key:'email-fail:'+id }); // 告警
    } else {
      item.status = 'pending'; // 保持 pending，供 Agent Mail 下次轮询重试
    }
    pUpsert('email_queue', id, item);
    send(res, 200, { ok:1, attempts:item.attempts, status:item.status });
```
> 设计要点：重试循环由 Agent Mail 旁路自动化的轮询驱动（失败→保持 pending→下次重试），relay 仅计数与封顶；封顶后转 `failed` 并告警。无新增 relay 侧 timer。

### E4 · redeem 合并 rolecodes 查询 + 正确集合写回（line 619-621 / 674）
- line 619：
  ```js
  var _rows = Object.keys(DB.productcodes||{}).map(function(k){return DB.productcodes[k];})
    .concat(Object.keys(DB.rolecodes||{}).map(function(k){return DB.rolecodes[k];}));
  ```
- 匹配后确定集合：`var _mColl = (_m.kind === 'role') ? 'rolecodes' : 'productcodes';`
- line 674：`pUpsert('productcodes', _m.code, _m)` → `pUpsert(_mColl, _m.code, _m);`
- 保持：line 626-631 refs 幂等、line 648 `_dup` 仅查 productcodes（dispatch 为 product 特性，rolecodes 不带 `dispatch_visit12`，不受影响）。

### E5 · verify 合并 rolecodes 查询（line 477，只读连贯性）
- `_rows` 同样合并 `productcodes + rolecodes`；其余逻辑不变（verify 不写库）。使角色权益码在核销前校验可达，避免 UX 断路。

### E6 · 自动回滚函数 + cron（新增函数 + boot 区启动）
```js
function autoRevertExpiredTransfers(nowMs) {
  if (AUTO_REVERT_DISABLED) return 0;
  var _now = nowMs || Date.now();
  var _cut = _now - AUTO_REVERT_DAYS * 86400000;
  var _n = 0;
  Object.keys(DB.transfers || {}).forEach(function(tid){
    var _tr = DB.transfers[tid];
    if (!_tr || _tr.status !== 'confirmed') return;
    if ((_tr.confirmed_at || 0) > _cut) return;
    var _st = codeStore(_tr.kind);
    var _rr = _st[_tr.code];
    if (_rr) {
      _rr.phone = _tr.original_phone || _rr.phone;
      _rr.assigned_uid = _rr.purchaser_uid || '';
      _rr.transfer_status = 'none';
      pUpsert(codeCollectionName(_tr.kind), _tr.code, _rr);
    }
    _tr.status = 'auto_reverted';
    _tr.auto_reverted_at = _now;
    _tr.history = _tr.history || [];
    _tr.history.push({ at:_now, from:'confirmed', to:'auto_reverted', by:'cron', note:'exceeded '+AUTO_REVERT_DAYS+'d auto-revert' });
    pUpsert('transfers', tid, _tr);
    notify_send('inapp', { owner_id:_tr.purchaser_uid, title:'转移已超时自动撤销',
      body:'产品码 '+_tr.code+' 已超过 '+AUTO_REVERT_DAYS+' 天，已自动退回至您名下。', dedup_key:'transfer-autorevert:'+tid });
    _n++;
  });
  return _n;
}
if (!AUTO_REVERT_DISABLED) {
  setInterval(function(){ autoRevertExpiredTransfers(Date.now()); }, AUTO_REVERT_INTERVAL_MS);
}
```
> 业务假设：`AUTO_REVERT_DAYS`（默认 7）为转移确认后自动退回购买人的宽限期；主理人可调。cron 仅在主进程启用，`AUTO_REVERT_DISABLED=1` 可整体关闭。

---

## 3. QA 变异测试计划（隔离子集，零云写、零真源污染）

**隔离方式**：复制 `server.js` → 临时目录（使其 `__dirname` 指向临时 `relay-data.db`，零污染真源）；环境变量 `RELAY_CLOUD_ENABLED=false`、`PORT=<test>`、`RELAY_AUTO_REVERT_DISABLED=1`（③-P2-2 用短间隔 + `AUTO_REVERT_DAYS=0` 触发，不依赖真实 7 天等待）。

### ③-P2-4 redeem / rolecodes
- **M1** 经 issue 端点造 `kind='role'` 角色码 → POST `/api/productcode/redeem`（order/phone/code 匹配）→ 期望 `matched:true`，且 `DB.rolecodes[code].used_count` 自增（证写回 rolecodes 而非 productcodes）。
- **M2** 同 `ref` 重放 → `idempotent:true` ok。
- **M3** 角色码 `used_count>=max_uses` → `matched:false, reason:'used'`。
- **M4** 仅存在于 `rolecodes`、productcodes 不存的码 → 仍 `matched:true`（证合并查询，非误 404）。
- **M5** 既有 productcode redeem → 回归 `matched:true`、productcodes 写回。
- **M6** `/api/productcode/verify` 对角色码 → `matched:true`（连贯性）。

### ③-P2-1 email 重试 / 上限 / 告警
- **T1** `notify_send('email',...)` 入队 → 行 `attempts:0, status:'pending', max_attempts:3`。
- **T2** POST `/api/email_queue/fail` 两次 → `attempts=2, status:'pending'`（保持待重试）。
- **T3** 第三次 fail → `attempts=3, status:'failed', failed_at` 有值；且 `DB.notifications` 出现 owner_id 的「邮件发送失败」告警。
- **T4** 同 owner 入队超过 `EMAIL_MAX_PENDING_PER_OWNER` → 超额行 `status:'throttled'`。
- **T5** `/api/email_queue/sent` 成功路径 → `status:'sent'`（回归）。

### ③-P2-2 自动回滚
- **C1** `AUTO_REVERT_DAYS=0` + `AUTO_REVERT_INTERVAL_MS=80` spawn → 经 transfer→confirm 造 confirmed 转移 → 等 1 个 tick → `status='auto_reverted'`、码 `phone` 复位 `original_phone`、`transfer_status='none'`、history 含 `auto_reverted`、owner 收 inapp 通知。
- **C2** `AUTO_REVERT_DAYS=7` + 刚 confirm 转移 → 等 1 个 tick → 仍 `'confirmed'`（不误回滚）。
- **C3** 已 `'revoked'` 转移 → 跳过（不重复处理）。

---

## 4. 回滚 / 清理

- 全部改动集中在 `server.js` 单文件；回滚 = 还原该文件（`git diff` / 备份副本），零顾问端 / 客户端影响。
- 临时测试目录（含 `relay-data.db`）独立，结束即删，不落真源。

---

## 5. 部署授权闸口（本波终点）

实现 + QA ALL_PASS 后，**须主理人当轮显式授权**方部署 `fhes-relay-svc` → lrDReX。
- 部署源确认：`fhes-relay-svc/`（含 server.js + http-service），非 `publish-advisor/` / `web-client/`。
- 门禁确认：relay 无 6 锁约束；但须确认 `node --check server.js` 通过、线上 `/api/health` 仍 `cloud=on`、既有 transfer/redeem/email 行为零退化（A/B 零退化）。
- 线上取证：部署后直打 `/api/health`、`/api/productcode/redeem`（角色码）实测、`/api/email_queue?status=failed` 可达。

— 状态：**Wave A 已实现 + QA 全绿（19/19）+ 主理人授权部署 lrDReX + 线上取证全绿 → 闭环（2026-11-12）。** 详见 §7。

## 6. 实测结果（2026-11-12 · 隔离子集变异）

- 隔离方式：复制 `server.js` 至临时目录（各自 `relay-data.db`，零污染真源）；`RELAY_CLOUD_ENABLED=false`；`node --check server.js` 通过。
- **③-P2-4 / E4+E5（redeem+verify 合并 rolecodes）**：A2 角色码 redeem `matched:true`；A3 `rolecodes.used_count===1` 且未写入 productcodes（证明正确集合写回）；A4 verify 角色码 `matched:true`（合并查询生效）；A5 同 ref 幂等不增计数；A6 超额 `reason:'used'`；A7 既有 productcode 回归写回 productcodes。
- **③-P2-1 / E2+E3（邮件重试/上限/告警）**：B1 同 owner 超 cap(=3) 第 4 封标记 `throttled`；B2 pending 项 `attempts:0,max_attempts:3`；B3 两次失败仍 `pending(attempts=2)`；B4 第三次失败转 `failed(attempts=3)`；B4b failed 列表可达；B5 生成「邮件发送失败」告警通知；B6 `/sent` 成功路径回归 200。
- **③-P2-2 / E6（转移超时自动回滚）**：C1 `AUTO_REVERT_DAYS=0` 下 confirmed 转移被 cron 自动回滚 `status=auto_reverted`；C2 码 `phone` 复位 `original` + `transfer_status='none'`；C3 生成「转移已超时自动撤销」通知；D1 `AUTO_REVERT_DAYS=7` 下刚 confirmed 转移不误回滚（`status=confirmed`）。
- **总计：PASS=19 / FAIL=0 / TOTAL=19**。
- 修复点：E1 `AUTO_REVERT_DAYS` 原先 `Number(env)||7` 使 `0` 被误判为 7，已改为允许 0（确认即退回）；测试断言 A4 改用未消耗角色码。

---

## 7. 线上部署与取证（2026-11-12 · 主理人授权部署 lrDReX）

### 7.1 部署
- 部署源：`fhes-relay-svc/`（含 server.js + http-service），经 `.wbapp_lrDReXkYidh0zgWetbmYVG.genie` → lrDReX（`xunyibao-advisor-workbench.app.workbuddy.host`），覆盖既有链接、未新建应用。
- 版本戳：`RELAY_VERSION = '1.1.4'`（server.js:13 + package.json 同步）；`node --check` 通过。
- 字节指纹：md5 `<TOKEN_REDACTED>` / 72,604B；**纯 CRLF**（CRLF 对=1092 / bareLF=0 / bareCR=0 / 末尾 `\r\n`）—— 铁律满足。
- 部署工具 `workbuddy_sites_deploy` 返回 `verified=true`、`deployedAs=http-service`、shareLink 同前（带 `?sharecode=VKBTMFSNEY`）。

### 7.2 线上逐字节取证（穿透 CDN 实打，非仅信 verified）
| # | 探针 | 期望 | 实测 | 结论 |
|---|---|---|---|---|
| 1 | GET /api/health | cloud=on | `fhes-sync-bridge ok (cloud=on)` | ✅ |
| 2 | GET /api/email_queue?status=failed | 200 `[]` | `{"email_queue":[]}` | ✅ |
| 3 | GET /api/email_queue?status=pending | 200 `[]` | `{"email_queue":[]}` | ✅ |
| 4 | POST /api/productcode (kind=role) | ok,kind:role | `{"ok":1,"code":"WAVETEST-ROLE-001","kind":"role"}` | ✅ ③-P2-4 写路径 |
| 5 | POST /api/productcode/redeem (code+kind) | matched:true usedCount:1 | `matched:true reason:ok usedCount:1 kind:role` | ✅ **鉴别点：1.1.3 仅扫 productcodes 必 notfound，故证 1.1.4 确已上线** |
| 6 | POST /api/productcode/redeem 同 ref 重放 | idempotent:true | `idempotent:true usedCount:1` | ✅ |
| 7 | POST /api/productcode/redeem 不存在 role 码 | notfound | `notfound` | ✅ |
| 8 | POST /api/productcode/redeem 不存在 product 码 | notfound | `notfound` | ✅ A/B 零退化 |
| 9 | POST /api/email_queue/fail（新端点）bogus id | 404 no-such | `{"err":"no such email"}` | ✅ 新端点存活 |
| 10 | GET /api/health 复测 | cloud=on | cloud=on | ✅ |

### 7.3 副作用与清理
- 测试遗留：relay 本地 SQLite 写入一枚自消耗角色码 `WAVETEST-ROLE-001`（max_uses=1，used_count=1，**已 inert**）；非云库写、非真实产品码消耗、无真实用户影响。无删除端点，留作无害测试残值（日后可手工清）。
- 零真实云写、零产品码消耗、零真源 `relay-data.db` 污染、零顾问端/客户端重建。

### 7.4 裁决
**Wave A（G7 ③-P2-1/2 + G8 ③-P2-4）已部署并线上取证闭环。** 既有 transfer/redeem/email 行为 A/B 零退化；新端点 `/api/email_queue/fail`、rolecodes 核销、转移超时自动回滚 cron 均随 relay v1.1.4 上线。
