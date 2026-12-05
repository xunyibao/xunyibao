# FHES relay 隐私加固 实施规格 V1.1（只读取证·已拍板方案A·期1仅加端点·未实施未部署）

- 日期：2026-12-04
- 状态：**实施规格；本轮零代码改动、零部署、零线上写、零刷锁；仅产出一本 markdown 文档**
- 上游底稿：`docs/FHES_relay隐私加固_设计底稿_V1.0_2026-12-04.md`（V1.0 已完整读取；本规格为其收敛到可实施精度的 V1.1）
- 取证方式：Read 逐段精读 + Bash `grep -n` 具体文件；中文 UTF-8 字节用 `md5sum` + `wc -c` 核验，禁用 `string.length` / `len(str)`。Grep 工具在本项目被 deny rule 拒绝，全程改用上述方式。
- 权威源：`_publish_relay_newcloud/server.js`，md5 `<TOKEN_REDACTED>` / 352,926 B / 2,641 行（与 V1.0 记录完全一致）。
- 冻结源：`fhes-relay-svc/server.js`，md5 `<TOKEN_REDACTED>` / 136,924 B，**禁改、仅作对照**。

---

## §0 拍板结果

1. **方案 A「有限破例」已拍板通过**：在权威 relay 新增**一个只读端点** `GET /api/records/journey`，以服务端归属隔离收敛客户旅程读取；方案 B（维持 relay 零改 + 前端脱敏）不采纳。
2. **期 1 边界（硬约束）**：只加端点。
   - 零既有端点行为变化：`/api/users`、`/api/all`、`/api/records/codes|qualify|redeems` 等所有既有路由一行不改。
   - 零前端调用改动：不改客户端 `src/client/app.js`、顾问端 `src/consultant/app.js` 及任何部署副本；不迁顾问端 `syncAll()` 读链。
   - 不改存储结构、不改鉴权开关、不写云、不新增采集。
3. **后续另轮授权（不在本规格范围）**：期 2 才评估顾问端读链迁移与 `/api/users` 移出豁免、`/api/all` users 投影收敛。本规格不对期 2 作任何实施授权。
4. **爆炸半径**：纯新增一段 GET 分支（约 30–50 行结构），复用现成 helper；关闸态（`READ_TOKEN_REQUIRED=false`）下新端点仍强制 JWT（既不进 `READ_TOKEN_EXEMPT`，分支内部亦 fail-closed 校验），对现网零行为影响。

---

## §1 当前真实行号证据表（权威源 `_publish_relay_newcloud/server.js`，逐条原文片段）

> 全部行号为本次实测当前值；与 V1.0 记录逐一比对结果见 §2。

### 证据 1 — `READ_TOKEN_EXEMPT` 定义与 `/api/users` 是否在豁免表
- **L442**：`var READ_TOKEN_REQUIRED = loadReadTokenRequired();`
- **L443**：`var READ_TOKEN_EXEMPT = ['/api/productcode/verify', '/api/override', '/api/override/hist', '/api/acq', '/api/users', '/api/health'];`
- **L436-441**：`function loadReadTokenRequired() { var v = (process.env.RELAY_READ_TOKEN_REQUIRED || '').trim(); if (v === '1') return true; try { var sv = fs.readFileSync(path.join(__dirname, 'relay_read_token_required'), 'utf8').trim(); if (sv === '1') return true; } catch (_) {} return false; }`
- 结论：`/api/users` **在**豁免表（第 5 项）。实测 `_publish_relay_newcloud/relay_read_token_required` 存在且内容为 `1`（1 B），故当前开关为开；但因 `/api/users` 豁免，开闸也不校验它。

### 证据 2 — `GET /api/users` 处理分支
- **L1267**：`if (method === 'GET' && url === '/api/users') { send(res, 200, DB.users); return; }`
- 结论：返回体即 `DB.users` **原样**（整表对象直接 `send`），无 token 校验、无归属过滤、无字段投影。

### 证据 3 — `/api/all` 端点、`ALL_PUBLIC_COLS`、users/submits 过滤
- **L1228**：`if (method === 'GET' && url === '/api/all') {`
- **L1229**：`if (READ_TOKEN_REQUIRED && !READ_TOKEN_EXEMPT.some(function (x) { return url === x; }) && !(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }`
- **L1232**：`var ALL_PUBLIC_COLS = ['submits','users','books','assess','transfers'];`
- **L1234**：`ALL_PUBLIC_COLS.forEach(function (k) { _allOut[k] = (k === 'assess') ? (DB[k] || []) : (DB[k] || {}); });`
- **L1236-1244**：`if (READ_TOKEN_REQUIRED) { var _b3OwnerAll = await b3OwnerFromReq(req); var _ownedSubmits = {}; Object.keys(_allOut.submits || {}).forEach(function (_k) { var _row = _allOut.submits[_k]; if (b3RowVisible(_row, _k, _b3OwnerAll)) _ownedSubmits[_k] = _row; }); _allOut.submits = _ownedSubmits; }`
- **L1245**：`send(res, 200, _allOut); return;`
- 结论：users 由 L1234 整表原样装入 `_allOut.users`，**从不进入 L1236-1244 过滤分支**；仅 `submits` 在开闸态经 `b3RowVisible` 逐行过滤。关闸态 submits 亦原样返回。

### 证据 4 — `verifyUserSession` / `decodeJwtSub` / `clientJwtFromReq`
- **L858**：`async function verifyUserSession(req, allowSecondCloud = false) {`
  - **L859-860**：`var tok = (req.headers && req.headers['x-fhes-user-token']) || ''; if (!tok) return false;`
  - **L862-866**：`fetch(CLOUD_ENDPOINT + '/.cloud/auth/v1/user/me', { method: 'GET', headers: { 'Origin': CLOUD_ENDPOINT, 'Authorization': 'Bearer ' + tok, [CLOUD_HEADER]: CLOUD_KEY } })`
  - **L867**：`if (allowSecondCloud !== true) return false;`
  - **L869-873**：第二通道 `CLOUD_ENDPOINT_2` 同路径校验；`return !!(r2 && r2.ok);`
- **L877-879**：`function clientJwtFromReq(req) { return (req.headers && req.headers['x-fhes-user-token']) || ''; }`
- **L881-888**：`function decodeJwtSub(token) { try { var parts = String(token).split('.'); if (parts.length < 2) return null; var payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8')); return payload.sub || payload.user_id || null; } catch (e) { return null; } }`
- 结论：三者可直接复用；`decodeJwtSub` 非法 token 返回 `null`（非 `''`），调用方必须按 falsy 判空（既有 L1378 注释已明确此口径）。

### 证据 5 — `b3CallerOwns` / `b3RowVisible` / `fidAccessibleBy` 定义与签名
- **L473**：`function b3RowVisible(row, key, owner) {`
  - **L477**：`if (k && B3_OWNER_EXEMPT_EXACT.indexOf(k) >= 0) return true;`
  - **L479**：`if (!owner) return false;`
  - **L485**：`if (b3CallerOwns(owner, String(v))) return true;`
  - **L489-490**：`if (resolved && b3CallerOwns(owner, String(resolved))) return true; return false;`
- **L528**：`function b3CallerOwns(callerUid, ownerUid) {`
  - **L529-532**：`if (!callerUid || !ownerUid) return false; if (String(callerUid) === String(ownerUid)) return true; var a = b3AdvisorOf(ownerUid); return !!(a && String(a.advisor) === String(callerUid));`
- **L1036**：`function fidAccessibleBy(fid, uid) {`
  - **L1037-1043**：`if (!fid || !uid) return false; var f = DB.fidFamily[fid]; if (f && f.ownerUid === uid) return true; if (DB.fidMember[fid + '::' + uid]) return true; var ok = false; Object.keys(DB.fidShare || {}).forEach(function (k) { var s = DB.fidShare[k]; if (!ok && s && s.fid === fid && s.assignedUid === uid) ok = true; }); return ok;`
- 结论：签名分别为 `b3RowVisible(row,key,owner)` / `b3CallerOwns(callerUid,ownerUid)` / `fidAccessibleBy(fid,uid)`；均为 fail-closed 纯内存判定，可零副作用复用。

### 证据 6 — GET 分支路由结构与最安全插入点
- **L1184**：`const url = req.url.split('?')[0];`（`url` 为去 query 的 pathname，query 需按 L1425 范式从 `req.url` 手工解析）
- **L1226**：`if (method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return; }`
- GET 分支顺序：L1228 `/api/all` → L1247 `/api/acq` → L1259 `/api/assess` → L1260 `/api/override` → L1261 `/api/override/hist` → L1267 `/api/users` → L1268 `/api/notifications` → L1278 `/api/productcode/verify` → L1299 `/api/productcode` → L1308 `/api/code/transfer/status` → L1317 `/api/email_queue` → L1326-1345 `/api/submit/<key>` → L1346-1352 `/api/book/<key>` → L1354 `/api/fid/resolve` → L1364 `/api/payment/pending` → L1374 `/api/payment/qualify-summary` → L1417-1517 `/api/records/*` 家族。
- **L1517**：`}`（`/api/records/*` 家族块闭合）
- **L1519**：`if (method === 'POST') {`
- **最安全插入点（本规格推荐）**：**L1517 之后、L1519 之前**，紧邻 records 家族尾部。前一条路由为 L1498-1516 的 `/api/records/redeems` 子分支，后一条为 L1519 POST 总入口。理由：①与既有 `/api/records/*` 家族相邻、语义同类；②可复用 L1421-1427 已验证的"verify → sub → 归属 → 403"鉴权范式；③纯插入，不触碰任何既有行；④位于所有 GET 分支末尾，不受更早 `url` 精确匹配干扰。
- 备选插入点：V1.0 §2.1 原建议 L1267（`/api/users`）之后亦可，零行为变化；但会落在 notifications 分支之间且偏离 records 家族邻位，本规格以 L1517 之后为准。

### 证据 7 — 既有 `/api/records/*` 端点（避免路径冲突）
- **L1417-1420** 注释：`// ===== S1 询易宝「客户三类记录查询」三个只读端点（本地实现，零部署）=====` / `// E1 /api/records/codes · E2 /api/records/qualify · E3 /api/records/redeems` / `// 统一鉴权/隔离：强制登录态 + sub 非空 + owner_id（本人 OR 可信绑定顾问，经 b3CallerOwns）…`
- **L1421**：`if (method === 'GET' && (url === '/api/records/codes' || url === '/api/records/qualify' || url === '/api/records/redeems')) {`
- 子分支：**L1430** `if (url === '/api/records/codes') {`；**L1457** `if (url === '/api/records/qualify') {`；**L1498** `if (url === '/api/records/redeems') {`
- 全文件 `grep -n '/api/records'` 仅命中上述行；**不存在 `/api/records/journey`**，新路径零冲突。

### 证据 8 — 404/403 统一返回风格（防枚举）
- **L1329**：`if (!r) { send(res, 404, { err: 'no such submit' }); return; }`
- **L1341**：`if (!_permitted) { send(res, 404, { err: 'no such submit' }); return; }`（**越权与不存在同码同文案**，防枚举范式）
- **L1349**：`if (!r) { send(res, 404, { err: 'no such book' }); return; }`
- **L1285**：`if (!_match) { send(res, 404, { ok: 0, matched: false }); return; }`
- **L1427**：`if (_recOwner !== _recSub && !b3CallerOwns(_recSub, _recOwner)) { send(res, 403, { err: 'forbidden' }); return; }`（records 家族当前越权用 403）
- **L1422-1424**：`if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }` / `if (!_recSub) { send(res, 401, { err: 'unauthorized' }); return; }`
- 结论：服务端并存两种风格；防枚举应取 L1329/L1341 同码范式。新端点采用：无 token/验签失败 → 401 `{ err: 'unauthorized' }`（对所有 uid 一致）；**越权与目标不存在统一 404 `{ ok: 0, err: 'not found' }`**，不复用 L1427 的 403（否则 403/404 差异泄露目标存在性）。

### 证据 9 — 服务端已有的人的语言过滤 / 白名单工具函数
- **服务端无旅程专用文本过滤**：`grep -n 'd4bJourneySafeText|journey_|pickSelfJourney'` 对权威 server.js **零命中**；`selfData` 仅见 L376-394 通用逐键合并（`dst.selfData.data[k] = ps.data[k]`），无 `journey_` 白名单、无 raw/分值/工具名过滤函数。
- **服务端已有的白名单/投影范式（可复用思路，非文本过滤）**：
  - **L19-21**：`// —— B3 P1（D4=乙）：配置类 key 豁免白名单（19 个字面值，双端硬编码；relay 内无 Constants 常量表）——` / `var B3_OWNER_EXEMPT_EXACT = [`
  - **L693-694**：`/** 允许修改的字段白名单：reason 仅用于审计，不写回码行。 */` / `const D1_ALLOWED_KEYS = ['code', 'phone', 'advisor', 'reason'];`
  - **L1232**：`ALL_PUBLIC_COLS` 集合白名单投影；**L1343**：`send(res, 200, { opinion: ..., status: ..., publishedAt: ..., report: ..., reportToken: ... });` 五字段投影范式。
  - **L1425**：query 手工解析范式（新端点同款）。
- **前端存在同款人的语言过滤（仅作规格参照，不在 relay 内）**：`src/consultant/app.js`
  - **L4304**：`var D4B_JOURNEY_TOOL_RE=/^(tanwei|wendao|weiyisheng|rootscan|wy)$/i;`
  - **L4305-4309**：`function d4bJourneySafeText(v){ var s=String(v||'').trim().replace(/[（(][^）)]*题[^）)]*[）)]/g,'').replace(/\s+/g,' '); if(!s||D4B_JOURNEY_TOOL_RE.test(s)||/(score|raw|sev|分值|得分|题数|severity)/i.test(s))return ''; return s.slice(0,40); }`
  - **L1295-1296**：`var SELF_JOURNEY_RE=/^wb_fhes_u_.+?_journey_(.+)$/;` / `function pickSelfJourney(sd){`
- 结论：新端点须**在自身分支内实现** `journey_` 键族白名单 + 同款人的语言过滤（不可声称"复用服务端现成函数"，服务端没有）；过滤口径与 L4304-4309 逐字对齐，保证与前端展示同构。

### 证据 10 — 门禁相关文件中与 relay server.js 指纹/契约点相关的位置
- **`contract_points.json`**（根目录，13,044 B）：
  - **L131-136** `p2_02_acq_relay`：`"cmd": "node _verify_p2_02_acq_relay.js"`；note 明确"抽取 relay server.js 纯函数 aggregateAcq 做单元变异 + 隔离临时目录拉起真实 relay 做 HTTP 集成…退化变异均令断言失败（证非假绿）"。
  - **L139-144** `relay_cloud_store`：`"cmd": "node _verify_relay_cloud.js"`。
  - **L147-152** `p1_04_notification_store`：`"cmd": "node _verify_p1_04_notification.js"`；note 含"以「POST 不落库」突变 server 复跑断言集成失败（证非假绿）"。
  - **L178-184** `advisor_slot_release_gate`：`"cmd": "node _verify_advisor_slot.js"`。
  - **L186-192** `owner_guard_writeback`：`"cmd": "node fhes-relay-svc/_test_owner_guard_local.js"`；note 含"从 relay server.js 真源逐字抽取守卫及 b3CallerOwns/b3UidByPhone 依赖…从真源抽取故守卫被改坏即 FAIL"。
  - **全文件无** `1cd8d7a7…` 或 `352926` 硬编码。
- **`_verify_advisor_slot.js`**（根目录，21,556 B）：
  - **L21-22**：`function md5(buf) { return crypto.createHash('md5').update(buf).digest('hex'); }` / `function md5File(p) { return md5(fs.readFileSync(p)); }`
  - **L71-106**：ZERO_REG 基线与注释区；**L100**：D4a/D4b 刷新注记（contract_points 186f7a95/13044B）；**L101-106** `const ZERO_REG = [ ['src/consultant/app.js', 1007913, '9cef4382…'], ['publish-consultant/fhes-consultant-platform.html', 1069806, 'dbd735a2…'], ['fhes-relay-svc/public/index.html', 1069806, 'dbd735a2…'], ['contract_points.json', 13044, '186f7a95…'] ];`
  - **L104** 仅锁 `fhes-relay-svc/public/index.html`（冻结源静态件），**未锁** `_publish_relay_newcloud/server.js` 指纹。
  - **L273-278** A19 禁改资产指纹；**L302-311** A23 零回归全量 md5/字节比对。
- **`fhes_release_gate.js`**（根目录，5,154 B）：
  - **L73-77** `function fileMd5(p) { … return { pass: cur === p.expectMd5 }; }`（读 `p.target`/`p.expectMd5`）
  - **L79-87** `scriptPass(p)`；**L89-91** `DISPATCH = { skuFingerprintCurrent, versionMatch, fileSizeLE, crlfPure, fileMd5, scriptPass, assetQueryVersionMatch }`；**L94-113** main 读 `contract_points.json` 逐点分派。
  - 执行器本身**无硬编码 relay 指纹**；是否校验取决于 `contract_points.json` 是否登记 `fileMd5` 契约点。
- **另有硬编码权威源指纹的 QA 脚本（实施轮需同步，见 §6）**：`_qa_a4_promote/static_check.js` **L9** `const SERVER = path.join(ROOT, '_publish_relay_newcloud/server.js');`、**L35-36** `check('C1.server.md5', s.md5 === '<TOKEN_REDACTED>', s.md5); check('C1.server.bytes', s.bytes === 352926, …)`；`_qa_routeb_s3/results/qa_harness.js` **L196** `F.A7 = () => { … assert(md5(b) === '<TOKEN_REDACTED>' …); assert(b.length === 352926 …); }`。

---

## §2 V1.0 与当前基线的差异说明

1. **源码指纹零漂移**：权威源实测 md5 `<TOKEN_REDACTED>` / 352,926 B，与 V1.0 §0 第 5 条完全一致。冻结源亦为 `10e7871f…` / 136,924 B（未在 V1.0 给出 md5，本规格补记）。**V1.0 与当前权威源之间无任何代码差异**。
2. **V1.0 证据行号逐条复核命中**：L443（B1）、L1267（B1）、L1232-1246（B2）、L436-443（B3）、L858-874（B4）、L881-888（B5）、L528-533 / L473-491 / L1036-1044（B6）、L1343（B9）全部与实测一致。V1.0 §1 的取证结论成立。
3. **V1.0 未覆盖的当前事实（本规格补全，非源码变化）**：
   - L1184 `const url = req.url.split('?')[0];` —— 说明 `url` 去 query，新端点必须按 L1425 范式手工解析 query。
   - L1417-1517 已存在 `/api/records/codes|qualify|redeems` 三端点及其统一鉴权范式；V1.0 §2.1 未记录此家族。
   - L1329/L1341 的"越权与不存在同码 404"防枚举范式；V1.0 仅笼统写"统一 404/403"，本规格收敛为 404 同码。
   - 服务端**无** `d4bJourneySafeText`/`journey_` 投影函数；V1.0 §2.1 措辞"复用 `d4bJourneySafeText` 同款正则"易被误读为服务端已有，本规格明确为**前端参照、服务端新写**。
   - `_publish_relay_newcloud/relay_read_token_required` 实测存在且内容为 `1`，与 V1.0 B3 描述一致。
4. **插入点规格细化（非源码差异）**：V1.0 §2.1 建议"L1267 `/api/users` 之后新增"；本规格主推 **L1517 之后、L1519 之前**（records 家族尾部），理由见 §1 证据 6。两者均满足"纯新增、零既有改动"，本规格以 L1517 之后为准，V1.0 建议作为合规备选保留。
5. **返回形态对齐修正**：V1.0 §2.1 示例写 `journeys: [ { mid, … } ]`（数组）；前端 `pickSelfJourney`（app.js L1296-1319）实际产出 `out[mid] = { updatedAt, stages }`（对象映射）。本规格 §3 明确新端点返回**对象映射**以与前端同构，避免期 2 迁读链时二次转换。

---

## §3 端点契约（`GET /api/records/journey`）

### 3.1 路径与入参
```
GET /api/records/journey?uid=<目标客户数字uid>&fid=<可选:家庭fid>
Header: x-fhes-user-token: <JWT accessToken>（必填）
```
- `uid`：仅作为"目标客户"标识；**不接受任何 owner/身份覆盖参数**；归属一律由 JWT sub 判定。
- `fid`：可选；仅当请求涉及家庭轨时提供，触发追加 `fidAccessibleBy` 判定。
- query 解析按 L1425 范式（先 `req.url.split('?')[1]`，逐 kv `decodeURIComponent`）；`url` 本身为 L1184 去 query 值。

### 3.2 校验链（fail-closed，按序短路）
1. `tok = clientJwtFromReq(req)`；空 → **401** `{ err: 'unauthorized' }`。
2. `await verifyUserSession(req, true)` 为 false → **401**（与 L1422、/api/fid/* L2463 同口径，信任双云）。
3. `caller = decodeJwtSub(tok)`；falsy（含 `null`）→ **401**。
4. `uid` 缺失或非纯数字串 → **400** `{ ok: 0, err: 'uid required' }`（防 query 注入；数字守卫沿用 L606 口径）。
5. **归属判定**：`b3CallerOwns(caller, uid)` 为 true（本人 OR `DB.advisor_of` 绑定顾问）才继续；否则 → **404** `{ ok: 0, err: 'not found' }`。
6. 若带 `fid`：`fidAccessibleBy(fid, caller)` 必须为 true（owner/member/shared），否则 → **404** 同码。
7. 目标 `DB.users[uid]` 不存在或无 `selfData.data` → **404** 同码（与步骤 5/6 同码，防枚举）。
8. 通过后只从 `DB.users[uid].selfData.data` 中按**精确键族** `^wb_fhes_u_<uid>_journey_(.+)$` 取值（`<uid>` 需转义，防前缀串号），逐字段白名单投影 + 人的语言过滤后返回。

### 3.3 返回体白名单（成功 200）
```
{
  ok: true,
  uid: "<target>",
  journeys: {
    "<mid>": {
      updatedAt: <Number>,
      stages: [
        { id, period, goal, done:<Boolean>, doneTs:<Number>, status,
          actions: [ { text:<String>, done:<Boolean>, doneTs:<Number> } ] }
      ]
    }
  }
}
```
- 与前端 `pickSelfJourney`（app.js L1296-1319）同构：对象映射按 mid 索引；`stages`/`actions` 逐字段白名单构造，不透传原始对象。
- `text`、`period`、`goal` 等**所有用户可见字符串**须经 `d4bJourneySafeText` 同款过滤（去题数括号、拒工具名 `tanwei|wendao|weiyisheng|rootscan|wy`、拒 `score|raw|sev|分值|得分|题数|severity`、截长 40），过滤后为空则丢弃该字段/动作。
- **严禁出现**：`raw` / `score` / `sev` / 分值 / 工具名 / 内部键名 / `wb_fhes_u_*` 原始键 / 其他 selfData 键（如 `_family`、会员、`_rpt_` 等）。
- **零写**：不写 DB、不写云、不新增采集；不改 freshDB/rebuildFrom 白名单。

### 3.4 错误码总表（防枚举）
| 场景 | 状态码 | body |
|---|---|---|
| 无 token / 验签失败 / sub 不可解析 | 401 | `{ err: 'unauthorized' }` |
| `uid` 缺失或非数字 | 400 | `{ ok: 0, err: 'uid required' }` |
| 越权（非本人且非绑定顾问）/ fid 不可达 / 目标不存在 | 404 | `{ ok: 0, err: 'not found' }`（三者同码同文案） |
| 成功 | 200 | §3.3 结构 |

> 不返回 403：403 与 404 的差异会泄露"目标是否存在"。401 对所有 uid 一致，仅表明调用方未登录。

---

## §4 精确插入点与代码骨架（规格骨架，不落码）

### 4.1 插入点
- 文件：`_publish_relay_newcloud/server.js`
- 位置：**L1517 `}`（`/api/records/*` 家族块闭合）之后、L1519 `if (method === 'POST') {` 之前**，新增一段独立 GET 分支。
- 紧邻前序路由：L1498-1516 `/api/records/redeems` 子分支（`send(res, 200, { ok: true, owner_id: _recOwner, redeems: _recRedeems }); return;`）。
- 紧邻后续路由：L1519 POST 总入口。
- 禁止触碰：L1228-1246 `/api/all`、L1267 `/api/users`、L1421-1517 三端点现有任何一行；冻结源 `fhes-relay-svc/server.js` 全文件。

### 4.2 骨架结构（仅规格，非可运行代码）
```
// 位置：L1517 后，L1519 前
if (method === 'GET' && url === '/api/records/journey') {
  // [S1] token 守卫：clientJwtFromReq → verifyUserSession(req,true) → decodeJwtSub，任一失败 401
  // [S2] query：按 L1425 范式解析 uid/fid；uid 非纯数字 → 400
  // [S3] 归属：b3CallerOwns(caller, uid) false → 404；带 fid 时 fidAccessibleBy(fid, caller) false → 404
  // [S4] 取数：DB.users[uid].selfData.data；不存在/空 → 404；按 ^wb_fhes_u_<uid>_journey_(.+)$ 精确匹配键族
  // [S5] 投影：逐字段构造 { mid:{ updatedAt, stages:[{ id,period,goal,done,doneTs,status,actions:[{text,done,doneTs}] }] } }
  // [S6] 过滤：所有可见字符串过 d4bJourneySafeText 同款正则；空值丢弃；禁带 raw/score/sev/工具名/原始键
  // [S7] 返回：send(res, 200, { ok:true, uid:<uid>, journeys:<对象映射> });
  // 全程零写；不进 READ_TOKEN_EXEMPT；不依赖 READ_TOKEN_REQUIRED 开关
  return;
}
```
- 复用清单（均已存在，零新增 helper 依赖）：`clientJwtFromReq`(L877)、`verifyUserSession`(L858)、`decodeJwtSub`(L881)、`b3CallerOwns`(L528)、`fidAccessibleBy`(L1036)、`send`（既有）、query 范式(L1425)。
- 新增局部件（仅在本分支内、不改全局）：`journey_` 键族正则、人的语言过滤函数（照抄前端 L4304-4309 口径）、字段投影逻辑。

---

## §5 QA 判据（实施轮必须满足，本规格不执行）

### 5.1 控制组全绿
- 既有门禁：`node fhes_release_gate.js` 全绿（required 点零 FAIL）；`node _verify_advisor_slot.js` 全 PASS（含 A04b/A19/A23）。
- 既有端点字节级不变：对 `/api/users`、`/api/all`、`/api/records/codes|qualify|redeems`、`/api/submit/<key>` 等，改前/改后在同输入下响应体逐字节一致（隔离临时目录拉起真实 relay 对照）。
- 新端点正例：本人读自己旅程、绑定顾问读绑定客户旅程、（若带 fid）owner/member/shared 各 1 例，均 200 且字段白名单/文本过滤通过。

### 5.2 OLD 反向真红
- 以"加端点前的权威源"（当前 `1cd8d7a7…` 基线）跑新端点 QA 套件：`GET /api/records/journey` 必须落到未知路由/404 或等价失败，套件必须 **FAIL**。若 OLD 基线也能通过 → FALSE_GREEN，判不合格。

### 5.3 变异真红（每组独立、必须各自 FAIL）
| 变异 | 注入手法（隔离副本） | 期望真红判据 |
|---|---|---|
| M1 越权 | 令 `b3CallerOwns` 恒 true 或去掉 S3 归属守卫 | 非绑定顾问读他人 uid 必须被 404 拦截；否则 FAIL |
| M2 无 token | 删除 S1 的 `verifyUserSession`/`decodeJwtSub` 守卫 | 匿名/无效 token 请求必须 401；读到 200 即 FAIL |
| M3 raw 泄漏 | 返回体额外塞入 `raw`/`score`/工具名/`wb_fhes_u_*` 原始键 | 白名单/文本过滤断言必须失败；未拦住即 FAIL |
| M4 枚举 | 让越权返回 403、目标不存在返回 404（二者不同码） | 断言"越权与不存在同码同文案"必须失败；泄露存在性即 FAIL |

### 5.4 FALSE_GREEN = 0
- 控制组全绿 + OLD 真红 + M1–M4 各自独立真红，缺一即判 FALSE_GREEN > 0，不得进入实施/部署。
- 所有变异在隔离临时目录、`RELAY_CLOUD_ENABLED=false` 下执行，零生产云副作用、测完清理取证行。

---

## §6 门禁锁刷新清单（实施轮执行；本规格未执行）

| 文件 | 位置/字段 | 当前值 | 实施轮动作 |
|---|---|---|---|
| `contract_points.json` | 新增 required 契约点（建议 key `relay_journey_privacy_v11`） | 无此点 | 新增 `type:"scriptPass"` + `cmd` 指向新验证脚本；note 写明 §5 控制组/OLD/M1–M4；若改用 `fileMd5` 锁权威源，则 `expectMd5` 填新值、`target` 为 `_publish_relay_newcloud/server.js` |
| `contract_points.json` | 文件自身 md5/字节（被 `_verify_advisor_slot.js` L105 锁定） | 13044 B / `<TOKEN_REDACTED>` | 新增契约点后按实测刷新为新的 md5/字节 |
| `_verify_advisor_slot.js` | L101-106 `ZERO_REG` 中 `contract_points.json` 条目 | 13044 / `186f7a95…` | 与上表同步刷新 |
| `_verify_advisor_slot.js` | L75-100 合法刷新注释区 | 末条为 D4a/D4b 刷新注记 | 追加本轮合法刷新注记（新 md5/字节、授权依据、QA 结论） |
| `_verify_advisor_slot.js` | `ZERO_REG`（如决定纳入权威源） | 当前**未锁** `_publish_relay_newcloud/server.js` | 可选新增 `[路径, 新字节, 新 md5]` 条目；若纳入则部署后同步线上指纹 |
| `fhes_release_gate.js` | L89-91 `DISPATCH` | 7 类断言 | 通常**零改**（已支持 `scriptPass`/`fileMd5`）；仅当新增断言类型时才改 |
| `_qa_a4_promote/static_check.js` | L35-36 `C1.server.md5` / `C1.server.bytes` | `1cd8d7a7…` / 352926 | 按新权威源实测值刷新（否则该 QA 套件转红） |
| `_qa_routeb_s3/results/qa_harness.js` | L196 `F.A7` 内 md5/字节断言 | `1cd8d7a7…` / 352926 | 同上刷新 |
| `*_make_report.js`（`_qa_a4_promote`、`_qa_routeb_s3/results`） | 报告文案中的指纹/字节 | `1cd8d7a7…` / 352,926 | 文案同步（非门禁，但避免报告与实际不一致） |
| 部署槽位线上指纹锁 | 按实际部署登记（本轮三文件中未见硬编码 `1cd8d7a7…`） | — | 若实施轮部署权威源，按部署槽位实际锁字段刷新；本规格不部署 |

> 刷新口径：新 md5/字节必须用 `md5sum` + `wc -c` 实测，禁用 `string.length`/`len(str)`；刷新动作须在授权实施轮内进行，本规格不刷锁。

---

## §7 授权边界声明

1. 本规格为**只读取证 + 文档起草**：仅产出 `docs/FHES_relay隐私加固_实施规格_V1.1_2026-12-04.md` 一个文件。
2. **未修改**任何源码、外置件、relay 文件（含冻结源 `fhes-relay-svc/server.js`）、门禁脚本、契约点或前端文件。
3. **未部署**、**未线上写**、**未刷任何锁**、**未执行任何 QA 变异脚本**；§5/§6 均为实施轮判据与清单，非已执行结论。
4. 权威源与冻结源指纹保持取证前原值：`<TOKEN_REDACTED>`/352,926 B 与 `<TOKEN_REDACTED>`/136,924 B。
5. 期 1 授权范围仅限"新增一个只读端点"；任何既有端点收紧、前端读链迁移、线上部署与门禁刷锁均需另轮显式授权。
