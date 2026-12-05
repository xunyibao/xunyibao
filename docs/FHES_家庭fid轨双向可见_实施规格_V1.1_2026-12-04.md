# FHES 家庭 fid 轨双向可见 · 实施规格 V1.1（2026-12-04）

> 性质：**只读取证 + 实施规格**。本轮未改任何源码、外置件、relay、门禁文件，未部署、未线上写、未刷锁。
> 范围：在 V1.0 设计底稿基础上，按当前真码重新定位全部锚点，锁定"客户→顾问"家庭旅程只读可见的前端实施方案；"顾问→客户"psvc 口径按拍板走方案甲（零改码）。
> 取证工具：Read 逐行 + Bash `grep -n` 指定文件；字节/指纹一律 `md5sum` + `wc -c` 实测，**禁用 `string.length` / `len(str)`**。
> 权威源声明：relay 以 `_publish_relay_newcloud/server.js` 为唯一权威；`fhes-relay-svc/server.js` 为冻结源，V1.0 中所有 server.js 行号均指向冻结源，本文全部订正到权威源。

---

## §0 拍板结果

| 项 | 拍板 | 对 V1.1 的约束 |
|---|---|---|
| psvc 口径 | **方案甲**：户主 uid 代表家庭，沿用 `psvc_<cid>_<cat>`，零改码 | 客户端 `persvcContentLoad/Get`（`fhes-workspace.html:10928-10929`）与顾问端 `consPersvcSave()`（`app.js:4242-4250`）均不改；仅文档明确"家庭服务内容归户主账号可见" |
| 归属补强 | **授权**：顾问端 `syncAll()` 挂载家庭旅程前加 `bound_advisor_id === sub` 校验 | M2 必做前置判据；fail-closed（顾问未登录/无绑定→不挂载） |
| 基线漂移 | 用户拍板"先出 V1.1 规格，另轮派实施" | 本文只产出规格；实施需另轮显式授权 |
| relay | 方案A（新增只读端点）已拍板，但**期1不迁读链** | V1.1 仍走前端补强路径、**relay 零改**；§3.5 备注期2可升级到服务端只读端点 |
| 路线B 共存 | 路线B 真回执（`cloudReceipt`）已上线 | 新增 `cloudFidJourney` 为独立字段/独立正则/独立渲染块，不覆盖既有个人轨与回执轨（§4） |

---

## §1 V1.0 → 当前基线漂移订正表

### 1.1 文件指纹 drift

| 文件 | V1.0 记录 | 当前实测（md5sum / wc -c） | 结论 |
|---|---|---|---|
| `src/consultant/app.js` | `b905b296` / 1003411 B | `<TOKEN_REDACTED>` / **1007913 B** | 已漂移（+4502 B）；M1-M3 行号须重定位 |
| `publish-personal/fhes-workspace.html` | `3c74c9eb` / — | `<TOKEN_REDACTED>` / **1849724 B** | 已漂移；距 1,850,000 B 上限仅 276 B |
| `publish-personal/fhes-journey.*.js` | `d46189b6` / 32560 B | `fhes-journey.36bc168d.js` / `<TOKEN_REDACTED>` / **50104 B** | 已换版；HTML 实际引用见 `fhes-workspace.html:561` |
| relay 权威源 | V1.0 全篇引用冻结源 `fhes-relay-svc/server.js`（`10e7871f`/136924 B） | `_publish_relay_newcloud/server.js` / `<TOKEN_REDACTED>` / **352926 B** | 行号体系整体订正 |
| 冻结源（仅存档） | `fhes-relay-svc/server.js` | `<TOKEN_REDACTED>` / 136924 B | 保持不变，禁改 |

### 1.2 relay 行号订正（冻结源 → 权威源）

| 主题 | V1.0（冻结源） | 当前权威源 | 原文片段 |
|---|---|---|---|
| `/api/all` 入口 | `server.js:976-994` | `_publish_relay_newcloud/server.js:1228-1245` | `:1228 if (method === 'GET' && url === '/api/all')` |
| 五集合白名单 | `:980`、`:982` | `:1232-1234` | `:1232 var ALL_PUBLIC_COLS = ['submits','users','books','assess','transfers'];`<br>`:1234 ALL_PUBLIC_COLS.forEach(function (k) { _allOut[k] = (k === 'assess') ? (DB[k] \|\| []) : (DB[k] \|\| {}); });` |
| submits owner 过滤 | `:976-994` | `:1235-1244` | `:1236 if (READ_TOKEN_REQUIRED) {` / `:1243 _allOut.submits = _ownedSubmits;`（**users 仍整表投影**） |
| `b3RowVisible` | `:445-462` | `:473-491` | `:473 function b3RowVisible(row, key, owner) {` |
| `b3ResolveOwner` | `:465-479` | `:493-507` | `:493 function b3ResolveOwner(row, key) {` |
| `b3AdvisorOf` | `:494-498` | `:522-526` | `:522 function b3AdvisorOf(customerUid) {` |
| `b3CallerOwns` | `:500-505` | `:528-533` | `:528 function b3CallerOwns(callerUid, ownerUid) {` |
| `resolveFid` | `:316-324` | `:344-350` | `:344 function resolveFid(ownerId) {` |
| `GET /api/fid/resolve` | `:1102-1110` | `:1354-1362` | `:1354 if (method === 'GET' && url === '/api/fid/resolve') {` |
| 5 个 fid POST | `:1981-2054` | `:2469` / `:2480` / `:2500` / `:2515` / `:2529` | `/api/fid/family` / `member` / `acl` / `share` / `visit-link` |
| `no fid route` 兜底 | `:2055` | `:2543` | `send(res, 404, { err: 'no fid route' });` |
| fid_* 六集合 | `:188` | `:213` | `fidFamily: {}, fidMember: {}, fidAcl: {}, fidShare: {}, fidVisitLink: {}, fidAudit: {}` |
| `fidAccessibleBy` | `:814-823` | `:1036-1044` | `:1036 function fidAccessibleBy(fid, uid) {` |
| `fidMemberWithdrawn` | `:824-827` | `:1046-1049` | `:1046 function fidMemberWithdrawn(fid, mid) {` |

### 1.3 前端行号订正（摘要，完整证据见 §2）

| 主题 | V1.0 行号 | 当前行号 | 变化 |
|---|---|---|---|
| `SELF_JOURNEY_RE` / `pickSelfJourney` | `app.js:1295` / `:1296-1320` | `1295` / `1296-1320` | 不变 |
| `SELF_FID_RE` / `pickSelfFidData` | `7743` / `7768-7777` | `7804` / `7829-7838` | +61 |
| `syncAll` / `/api/all` | `8294` / `:8298` | `8351` / `:8355` | +57 |
| `syncAll` 客户合并（个人旅程/回执） | `8358-8360` | `8419-8422` | +61 |
| `syncAll` 新建客户对象 | `8386` | `8436-8454`（挂载点 `8449-8450`） | +63 |
| `D4B_JOURNEY_TOOL_RE` / `d4bJourneySafeText` | `4284` / `4285-4289` | `4304` / `4305-4309` | +20 |
| `consJourneyProgressHtml` | `4283-4334` | `4323-4354` | +20 |
| `consPersvcSave` | `4222-4229` | `4242-4250` | +20 |
| `isSyncKey`（含 FID_PREFIX） | `fhes-workspace.html:1040` | `1027` | -13 |
| `fidMetaKey` / `fidMirror` | `1024` / `1036` | `1011` / `1023` | -13 |
| `persvcContentLoad/Get` | `10951-10952` | `10928-10929` | -23 |
| 外置件 FIDP/familyKey/pushFamily/familyCommonShortboards/loadFamily/saveFamily/SNAPAT_KEY_F | `d46189b6.js:21/211/337-357/400-428/455-487/32` | `36bc168d.js:21/211/337-357/400-428/455-487/32` | **行号不变，指纹/字节变**（增补落在文件后段） |

---

## §2 当前真实行号证据表（7 类）

### 2.1 外置件 `publish-personal/fhes-journey.36bc168d.js`（`36bc168d`/50104 B；引用点 `fhes-workspace.html:561`）

| 主题 | 当前行号 | 原文片段 |
|---|---|---|
| FIDP | `:21` | `var FIDP = P + 'fid_';              // 与 H 的 FID_PREFIX 一致` |
| 判新键 SNAPAT_KEY_F | `:32` | `var SNAPAT_KEY_F = FIDP + 'journey_snapat';` → 实键 `wb_fhes_fid_journey_snapat` |
| personalKey | `:197-210` | `:197 function personalKey(mid){`；`:195 // 个人轨键：wb_fhes_u_<nid>_journey_<mid>`；`:203-205` entNid≠curUser().id 时用 `P+'u_'+uid+'_journey_'+mid` |
| familyKey | `:211` | `function familyKey(fid){ return FIDP + fid + '_journey_f'; }` |
| pushFamily | `:337-357` | `:342 var payload = { v:1, fid:fid, updatedAt:nowTs(), stages:obj.stages };`；`:344 _syncWriteSafe(k, JSON.stringify(payload));`；`:351-352 pushFamilyNow() → 降级 pushSelfCloud()` |
| familyCommonShortboards | `:402-428` | `:415 var nm = arr[i] && arr[i].name;`；`:416 if(!nm) continue; // 不取 sev / id`；`:425 if(freq[n] >= 2) common.push(n);` |
| loadFamily | `:455-478` | `:457 var k = fid ? familyKey(fid) : null;`；`:459 var snapatK = FIDP + 'journey_snapat';`；`:471 obj = { v:1, track:'f', fid:fid, updatedAt:nowTs(), ... }` |
| saveFamily | `:479-487` | `:482 if(fid) lsSet(familyKey(fid), JSON.stringify(obj));`；`:483 var r = pushFamily(fid, obj);` |

### 2.2 客户端 `publish-personal/fhes-workspace.html`（`66ab4565`/1849724 B）

| 主题 | 当前行号 | 原文片段 |
|---|---|---|
| FID_PREFIX | `:1009` | `var FID_PREFIX=PREFIX+'fid_'; // D-09/D-11：家庭级云键统一前缀（同步白名单纳入，H1 零丢失）` |
| fidMetaKey | `:1011` | `function fidMetaKey(fid){return FID_PREFIX+(fid||'')+'_meta'}` |
| fidMirror | `:1023` | `function fidMirror(fm){if(!fm||!fm.id)return;try{var fid=fm.id;_syncWrite(fidMetaKey(fid),JSON.stringify({...}))...}` |
| isSyncKey（FID_PREFIX 仍含） | `:1027` | `function isSyncKey(u,k){var nid=cloudUid()||(u&&u.id)||'';return !!k&&(k.indexOf(PREFIX+'u_'+nid+'_')===0\|\|k.indexOf(FID_PREFIX)===0);}` → **仍含** |
| entNid | `:10874` | `function entNid(){return (typeof cloudUid==='function'&&cloudUid())\|\|(curUser()||{}).id\|\|'';}` |
| persvcContentLoad | `:10928` | `var nid=entNid(); ... apiGet('/api/submit/psvc_'+nid+'_'+c)` → uid 维度 |
| persvcContentGet | `:10929` | `var r=load(PREFIX+'u_'+nid+'_persvc_content_'+c)\|\|{}; if(!r\|\|r.cat!==c\|\|r.cid!==nid)return null;` |
| 上云链补证（rx-shelf） | `fhes-rx-shelf.7c4e1a9b3f2d.js:968`、`:1022`、`:1051` | `if(k&&isSyncKey(u,k)&&...) data[k]=localStorage.getItem(k)`；`function pushSelfCloud(){`；`return apiPost('/api/user/'+_nid,body)` |

### 2.3 顾问端 `src/consultant/app.js`（`9cef4382`/1007913 B）

| 主题 | 当前行号 | 原文片段 |
|---|---|---|
| `SELF_JOURNEY_RE` | `:1295` | `var SELF_JOURNEY_RE=/^wb_fhes_u_.+?_journey_(.+)$/;` |
| `pickSelfJourney` | `:1296-1320` | `:1302 var mt=SELF_JOURNEY_RE.exec(ks[i]);if(!mt)continue;`；`:1310 acts.push({text:String(a.text\|\|''),done:!!a.done,doneTs:Number(a.doneTs\|\|0)\|\|0});` |
| `SELF_JOURNEY_RE` 边界 | `:1292-1294` | 注释明确判新键 `wb_fhes_journey_snapat_<mid>` 无 u_ 前缀天然不匹配 |
| `SELF_FID_RE` | `:7804` | `var SELF_FID_RE=/^wb_fhes_fid_(.+?)_/;` |
| `pickSelfFid` | `:7805-7816` | `:7808 var m=SELF_FID_RE.exec(ks[j]); if(m&&m[1])return m[1];` |
| `pickSelfFidData` | `:7829-7838` | `:7834 var m=SELF_FID_RE.exec(ks[i]);`；`:7835 out[ks[i]]=_parseObj(d[ks[i]])\|\|d[ks[i]]` |
| `syncAll` / `/api/all` | `:8351` / `:8355` | `function syncAll(){`；`apiGet('/api/all').then(function(db){` |
| users 循环 | `:8361`、`:8363-8365` | `var users=db.users\|\|{};`；`Object.keys(users).forEach(function(k){ ... var u=users[k]; if(!u\|\|!u.id)return;` |
| 家庭键扫描（挂载前） | `:8371` | `var cFidData=pickSelfFidData(u.selfData);   // P0-01 §3.5 有界归户家庭级键族` |
| 顾问 sub 取值 | `:8384` | `var _b2Adv=(window.CONS_ACCT&&window.CONS_ACCT.uid)?String(window.CONS_ACCT.uid):'';` |
| **bound_advisor_id 判据（已存在，可复用）** | `:8392` | `if(_duRow && String(_duRow.bound_advisor_id\|\|'')===_b2Adv) _b2Cands.push(_du);` |
| sub 权威来源 | `:11934`、`:12080` | `function consAcctState(){return window.CONS_ACCT\|\|(window.CONS_ACCT={uid:null,code:''});}`；`var a=consAcctState();a.uid=u?u.id:null;` |
| 现有客户分支：个人轨 + 回执挂载 | `:8418-8423` | `:8419 var _cJny=pickSelfJourney(u.selfData);`；`:8420 if(Object.keys(_cJny).length)up.cloudJourney=_cJny;`；`:8421-8422 _cRcp=pickSelfReceipt(u.selfData); if(Object.keys(_cRcp).length)up.cloudReceipt=_cRcp;` |
| 现有客户合并 | `:8428` | `changed=_setFields(existing,up)\|\|changed;` |
| 新建客户对象 | `:8436-8454` | `:8437 id:newId,accountId:u.id,`；`:8445 cloudFamily:cFam\|\|null,cloudFamilyTs:cFamTs,fidData:cFidData,`；`:8449 cloudJourney:pickSelfJourney(u.selfData),`；`:8450 cloudReceipt:pickSelfReceipt(u.selfData),` |
| `D4B_JOURNEY_TOOL_RE` | `:4304` | `var D4B_JOURNEY_TOOL_RE=/^(tanwei\|wendao\|weiyisheng\|rootscan\|wy)$/i;` |
| `d4bJourneySafeText` | `:4305-4309` | `:4307 if(!s\|\|D4B_JOURNEY_TOOL_RE.test(s)\|\|/(score\|raw\|sev\|分值\|得分\|题数\|severity)/i.test(s))return '';` |
| `d4bJourneyLabel` / `d4bJourneyTime` | `:4310-4317` / `:4318-4322` | 阶段标签与时间格式化，可复用 |
| `consJourneyProgressHtml` | `:4323-4354` | `:4326 var c=consClientByKey(cid),j=(c&&c.cloudJourney)\|\|null,mids=Object.keys(j\|\|{});`；`:4327` 标题「客户旅程进度（履约回执 · 只读）」 |
| `consPersvcSave` | `:4242-4250` | `:4249 var id='psvc_'+cid+'_'+cat,oldId='psvc_'+cid,...` → 方案甲沿用，零改 |

### 2.4 路线B `cloudReceipt` / `pickSelfReceipt` 现状（共存取证）

| 主题 | 当前行号 | 原文片段 |
|---|---|---|
| `SELF_RECEIPT_RE` | `:1325` | `var SELF_RECEIPT_RE=/^wb_fhes_u_.+?_receipt_(.+)$/;` |
| `pickSelfReceipt` | `:1326-1340` | `:1332 var mt=SELF_RECEIPT_RE.exec(ks[i]);if(!mt)continue;` |
| 现有客户分支挂载 | `:8421-8422` | `up.cloudReceipt=_cRcp` |
| 新建客户对象挂载 | `:8450` | `cloudReceipt:pickSelfReceipt(u.selfData),` |
| 回执渲染 | `:4361-4375` | `:4364 var c=consClientByKey(cid),rc=(c&&c.cloudReceipt)\|\|null,mids=Object.keys(rc\|\|{});` |
| 渲染调用点 | `:4410-4411` | `try{h+=consJourneyProgressHtml(cid)}catch(e){}` / `try{h+=consReceiptStatusHtml(cid)}catch(e){}` |

### 2.5 relay 权威源 `_publish_relay_newcloud/server.js`（`1cd8d7a7`/352926 B，只读确认）

| 主题 | 当前行号 | 原文片段 / 结论 |
|---|---|---|
| `/api/all` | `:1228-1245` | `:1228 if (method === 'GET' && url === '/api/all')`；`:1229 READ_TOKEN_REQUIRED 时校验 session` |
| users 投影 | `:1232-1234` | 五集合白名单含 `users`，`_allOut.users = DB.users` → **原样投影，含 selfData.data（家庭 journey 字符串）** |
| 行级过滤范围 | `:1235-1244` | 仅 `_allOut.submits` 被 `b3RowVisible` 过滤；**users 不过滤** → 前端归属补强是期1唯一隔离层 |
| `b3CallerOwns` | `:528-533` | `:530 if (String(callerUid) === String(ownerUid)) return true;`；`:531-532 var a=b3AdvisorOf(ownerUid); return !!(a && String(a.advisor)===String(callerUid));` |
| `b3AdvisorOf` | `:522-526` | `var a = DB.advisor_of && DB.advisor_of[String(customerUid)]; return (a && a.advisor) ? a : null;` |
| `b3ResolveOwner` | `:493-507` | `:497 if (k.indexOf('psvc_') === 0) stem = k.replace(/^psvc_/, '').replace(/_[^_]*$/, '');` → **psvc 仍是 uid 语义**，与方案甲一致 |
| `fidAccessibleBy` | `:1036-1044` | owner / member / share 三层可访问判据（仅 fid_* 写代理使用） |
| `resolveFid` | `:344-350` | 按 `fidFamily/fidMember/fidShare` 反查 ownerId→fid/role |
| `GET /api/fid/resolve` | `:1354-1362` | 需登录，按 ownerId 反查；不接收前端 fid |
| 5 个 fid POST + 兜底 | `:2469/2480/2500/2515/2529`、`:2543` | 归户关系/审计写端点；无 fid journey 读端点（期2端点尚未落地） |

### 2.6 门禁文件指纹锁位置（只读确认）

| 文件 | 当前行号 | 原文片段 |
|---|---|---|
| `contract_points.json` | `:25-31` | `"key": "asset_gate_family_html"` / `"target": "publish-personal/family.html"` / `"maxBytes": 1850000` |
| `contract_points.json` | `:50-56` | `"key": "consultant_md5_lock"` / `"target": "publish-consultant/fhes-consultant-platform.html"` / `"expectMd5": "<TOKEN_REDACTED>"`；note 含 `app.js 9cef4382/1007913B` |
| `contract_points.json` | `:176` | 外置资产 `?v=` 必须等于文件 md5 前 8 位（本方案不新增外置件，零影响） |
| `_verify_advisor_slot.js` | `:59` | `const MAX_INDEX_BYTES = 1850000;` |
| `_verify_advisor_slot.js` | `:100-105` | `const ZERO_REG = [` / `['src/consultant/app.js', 1007913, '<TOKEN_REDACTED>'],` / `['publish-consultant/...', 1069806, 'dbd735a2...'],` / `['fhes-relay-svc/public/index.html', 1069806, 'dbd735a2...'],` / `['contract_points.json', 13044, '186f7a95...'],` |
| `_verify_advisor_slot.js` | `:299`、`:302-312` | A22 资产闸断言；A23 零回归断言遍历 ZERO_REG |
| `_preflight_consultant_src.js` | `:30`、`:32` | `// 2026-12-04 路线B S2 ... dbd735a2 ...` / `const ONLINE_MD5 = '<TOKEN_REDACTED>';`；`:71 B3 线上真品 md5 恒等于锁定值` |
| `fhes_release_gate.js` | `:89-95`、`:99-113` | `const DISPATCH = {...};`；`const cp = JSON.parse(fs.readFileSync(path.join(PKG, 'contract_points.json'), 'utf8'));` → **本文件无硬编码顾问端指纹，随 contract_points 自动生效，无需手改** |

### 2.7 客户端主 HTML 字节预算

- 硬上限 `contract_points.json:29` = **1,850,000 B**；`_verify_advisor_slot.js:59` 同值（A22 于 `:299`）。
- 当前 `publish-personal/fhes-workspace.html` = **1,849,724 B**；实测 `fhes-workspace.html` 四份（根 / `publish-personal/` / `publish-client/` / `publish-client-v412/`）及 `publish-personal/family.html`、`publish-personal/index.html`、`web-client/family.html` 均同指纹同字节 `66ab4565`/1849724 B；`web-client/index.html` 为 487 B stub，不在闸口真身体积内。
- **当前余量 = 1,850,000 − 1,849,724 = 276 B**。
- **方案甲是否动主 HTML：否。** M1-M3 全部落在 `src/consultant/app.js`，外置件与 relay 均不改；客户端主 HTML **零影响**，余量保持 276 B，无触闸风险。

---

## §3 精确改动点规格（实施时仅改 `src/consultant/app.js` 单文件）

> 以下为**规格骨架**，本轮不落码。所有行号均为当前实测行号；实施前须重新 `md5sum` 复核 `9cef4382...`，漂移则停手重定位。

### 3.1 M1 —— 新增 `FID_JOURNEY_RE` + `pickFidJourney()`

- **插入点**：`app.js:1320` 之后、`:1321` 路线B注释之前（紧邻 `pickSelfJourney` 函数闭合，避免与路线B块交错）。
- **骨架**：

```js
var FID_JOURNEY_RE=/^wb_fhes_fid_(.+?)_journey_f$/;   // 必须锚尾 $
function pickFidJourney(sd){
  var out={}; if(!sd||!sd.data)return out;
  try{
    var d=sd.data,ks=Object.keys(d);
    for(var i=0;i<ks.length;i++){
      var mt=FID_JOURNEY_RE.exec(ks[i]); if(!mt)continue;
      var rec=_parseObj(d[ks[i]]); if(!rec||typeof rec!=='object'||Array.isArray(rec))continue;
      var rawStages=Array.isArray(rec.stages)?rec.stages:[],norm=[];
      for(var j=0;j<rawStages.length;j++){
        var s=rawStages[j]; if(!s||typeof s!=='object')continue;
        var rawActs=Array.isArray(s.actions)?s.actions:[],acts=[];
        for(var k=0;k<rawActs.length;k++){
          var a=rawActs[k]; if(!a||typeof a!=='object')continue;
          acts.push({text:String(a.text||''),done:!!a.done,doneTs:Number(a.doneTs||0)||0});
        }
        norm.push({id:String(s.id||''),period:String(s.period||''),goal:String(s.goal||''),
          done:!!s.done,doneTs:Number(s.doneTs||0)||0,status:String(s.status||''),actions:acts});
      }
      if(!norm.length)continue;
      out[mt[1]]={fid:mt[1],updatedAt:Number(rec.updatedAt||0)||0,stages:norm};
    }
  }catch(e){ return {}; }
  return out;
}
```

- **要点**：正则锚定 `_journey_f$`，`wb_fhes_fid_journey_snapat`（外置件 `:32`）不匹配；字段白名单与 `pickSelfJourney`（`:1310-1313`）同构，只取 text/done/doneTs/status/period/goal/id，**不取 sev/raw/分值**；`out` 以 fid 为 key，天然多成员去重（§5 变异D）。

### 3.2 M2 —— `syncAll()` 归属补强 + 双分支挂载

- **插入点 A（判据）**：`app.js:8371` 之后（`cFidData` 已算出、两分支尚未分叉）。

```js
var _fidSub=(window.CONS_ACCT&&window.CONS_ACCT.uid)?String(window.CONS_ACCT.uid):'';
var _fidOwned=!!_fidSub && (String(u.id||'')===_fidSub || String(u.bound_advisor_id||'')===_fidSub);
var _fidJny=_fidOwned?pickFidJourney(u.selfData):{};   // fail-closed：无 sub/无绑定→空
```

- **插入点 B（现有客户分支）**：`app.js:8418-8423` 的 try 内，紧接 `_cRcp` 挂载之后：

```js
if(Object.keys(_fidJny).length)up.cloudFidJourney=_fidJny;   // 家庭 fid 轨，归属校验通过才挂载
```

  该 `up` 由 `:8428 changed=_setFields(existing,up)||changed;` 自动合并，**无需改合并逻辑**。

- **插入点 C（新建客户对象）**：`app.js:8450` 之后（`:8450 cloudReceipt` 与 `:8451 cloudAsmt` 之间）：

```js
cloudFidJourney:_fidJny,   // 家庭 fid 轨（未通过归属校验为 {}）
```

- **归属语义对齐**：`_fidSub` 复用 `:8384` 既有 `CONS_ACCT.uid` 取法（`:12080` 由登录 `u.id` 写入）；`bound_advisor_id === sub` 复用 `:8392` 既有判据；本人分支 `u.id===sub` 对应权威源 `b3CallerOwns` 的 `:530` 本人支。`_fidSub` 为空一律不挂载（fail-closed）。
- **期2升级备注**：relay 方案A只读端点落地后，可将 `_fidJny` 来源从 `pickFidJourney(u.selfData)` 换为服务端端点返回，并在服务端用 `b3CallerOwns`/`fidAccessibleBy` 复核；**期1不迁读链、不改 relay**（权威源 `:528-533`、`:1036-1044` 仅确认）。

### 3.3 M3 —— 家庭轨只读渲染分支

- **插入点 A（函数）**：`app.js:4354` 之后、`:4355` 路线B注释之前，新增 `consFidJourneyProgressHtml(cid)`：
  - 数据源 `var c=consClientByKey(cid),j=(c&&c.cloudFidJourney)||null,fids=Object.keys(j||{});`（仿 `:4326`）。
  - 标题「家庭旅程进度（家庭履约回执 · 只读）」；按 fid 分块，遍历 `rec.stages`，仅当 `st.done` 或有 `a.done` 才输出；每条文案过 `d4bJourneySafeText()`（`:4305-4309`），标签过 `d4bJourneyLabel()`（`:4310-4317`），时间过 `d4bJourneyTime()`（`:4318-4322`）；`escHtml()` 输出。
  - 无数据返回「家庭尚未同步旅程进度。」；整函数 `try/catch` 返回 `''`（与 `:4324`/`:4353` 同构）。
- **插入点 B（调用）**：`app.js:4410` 与 `:4411` 之间插入 `try{h+=consFidJourneyProgressHtml(cid)}catch(e){}`，位于个人旅程块与回执块之间，三块并列互不覆盖。

### 3.4 方案甲零改码确认（不计入 M1-M3）

| 端 | 文件:行 | 动作 |
|---|---|---|
| 顾问端 | `app.js:4242-4250` `consPersvcSave()` 写 `psvc_<cid>_<cat>` | **不改** |
| 客户端 | `fhes-workspace.html:10928-10929` `persvcContentLoad/Get` | **不改** |
| relay | `_publish_relay_newcloud/server.js:497` `b3ResolveOwner` psvc→uid | **不改** |

### 3.5 实施后重建/锁刷新（仅实施轮，本轮不做）

1. `src/consultant/app.js` 真源单改 → 走既有 `_rebuild_cons_p202.js` 重建 `publish-consultant/fhes-consultant-platform.html` 与其余同源副本（CRLF/注入/minify 全管线）。
2. 刷四副本锁 + ONLINE_MD5（§6）；relay 权威源与冻结源**均不动**。
3. 客户端主 HTML 因方案甲不动，四副本 md5 保持 `66ab4565...`。

---

## §4 与路线B `cloudReceipt` 的共存论证

| 维度 | 路线B（已上线） | 本次家庭 fid 轨 | 冲突判定 |
|---|---|---|---|
| 键正则 | `SELF_RECEIPT_RE=/^wb_fhes_u_.+?_receipt_(.+)$/`（`:1325`） | `FID_JOURNEY_RE=/^wb_fhes_fid_(.+?)_journey_f$/`（新） | 前缀/后缀互斥；`wb_fhes_fid_*` 不满足 `wb_fhes_u_` 前缀 |
| 客户对象字段 | `cloudReceipt`（`:8422`、`:8450`） | `cloudFidJourney`（新，`:8422` 后 / `:8450` 后） | **独立属性名**，无覆盖；不复用 `cloudJourney`（个人轨，`:8420`、`:8449`） |
| 解析函数 | `pickSelfReceipt()`（`:1326-1340`） | `pickFidJourney()`（新） | 独立纯函数，不共享可变状态 |
| 渲染函数 | `consReceiptStatusHtml()`（`:4361-4375`） | `consFidJourneyProgressHtml()`（新） | 独立 DOM 块，调用点 `:4410`/新块/`:4411` 并列 |
| 共享工具 | `d4bJourneySafeText`/`Label`/`Time`（`:4305-4322`） | 复用同一组只读工具 | 只读复用，零副作用；过滤口径一致 |
| 挂载点行号 | `:8421-8422`、`:8450` | `:8422` 后、`:8450` 后 | 插入而非替换，既有行保持 |

**结论**：`cloudReceipt` 与 `cloudFidJourney` 是同一 `syncAll()` 循环内的两个并列字段，键族、字段名、解析函数、渲染块四层均不重叠；M2 插入不修改既有 `pickSelfReceipt`/`cloudReceipt` 任何一行，路线B 行为零回归。

---

## §5 QA 判据（FALSE_GREEN=0）

> 全部 QA 在隔离副本执行；本轮不跑实施 QA，以下为实施轮验收标准。控制/反向/变异须在**同一套断言脚本**上跑，断言数与控制组一致。

### 5.1 控制组（绿）

1. 夹具：一个客户账号 selfData 同时含 `wb_fhes_u_<uid>_journey_c1`（个人轨）、`wb_fhes_u_<uid>_receipt_<rid>`（路线B signed）、`wb_fhes_fid_<fid>_journey_f`（家庭轨，stages 含 done 动作）；`db.users[uid].bound_advisor_id = 顾问 sub`。
2. 期望：`:8420` 写入 `cloudJourney`、`:8422` 写入 `cloudReceipt`、新块写入 `cloudFidJourney`；渲染页出现「客户旅程进度」「家庭旅程进度」「客户回执签署状态」三块，顺序为个人→家庭→回执。
3. 门禁：资产闸 1,850,000 B、CRLF、四副本 md5 全等、`contract_points` 契约点全绿；`FALSE_GREEN=0`（任一断言缺失即判红）。

### 5.2 OLD 反向真红

- 对**实施前基线副本**（`app.js` = `9cef4382...`）跑同一脚本：断言 `FID_JOURNEY_RE` / `pickFidJourney` / `cloudFidJourney` / `consFidJourneyProgressHtml` 均不存在 → 必须红。
- 对 V1.0 指纹档（`b905b296...`、`d46189b6...`）跑同一脚本 → 必须红（验证规格确属新增能力，非既有行为）。

### 5.3 变异真红（四组）

| 变异 | 做法（隔离副本） | 期望 |
|---|---|---|
| A 归属越权不挂载 | 把夹具 `bound_advisor_id` 改成其他顾问 sub，且 `u.id !== _fidSub` | `cloudFidJourney` 不得挂载/渲染为空；红 |
| B 判新键不误吞 | selfData 加 `wb_fhes_fid_journey_snapat`，移除合法 `_journey_f` 键 | `pickFidJourney()` 返回 `{}`；不得把 snapat 值当 stages；红 |
| C raw/工具名过滤 | stage action.text 写入 `tanwei` / `score=98` / `分值` / `题数` | `d4bJourneySafeText()` 输出 `''`，渲染不含工具名/分值/题数；红 |
| D 多成员去重 | 两个账号 selfData 各含同一 fid 的 `_journey_f`，updatedAt 不同 | 以 fid 为 key 覆盖聚合，渲染块数 = fid 数（=1），不出现重复家庭块；红 |

- 另加「未登录 sub 为空」变异：`_fidSub=''` → 不挂载（fail-closed）。
- 回归变异：删除 `cloudReceipt` 挂载行 → 路线B 断言必须红（证明共存断言有效）。

### 5.4 FALSE_GREEN=0 判据

- 控制组全绿、OLD 全红、四组变异全红、回归变异全红，且每组断言数相同；
- 任一"应红实绿"即判 FALSE_GREEN>0，禁止刷锁/部署；
- 门禁 `fhes_release_gate.js` 全绿且 `contract_points.json` 顾问端 md5 锁与重建产物一致后，方可申请线上取证。

---

## §6 门禁锁刷新清单（仅实施轮；本轮一律不刷）

| # | 文件 | 当前位置 | 实施后动作 |
|---|---|---|---|
| 1 | `contract_points.json` | `:50-56` `consultant_md5_lock` | `expectMd5` 由 `<TOKEN_REDACTED>` 改为重建产物新 md5；note 中 `app.js 9cef4382/1007913B` 同步为新指纹/字节 |
| 2 | `contract_points.json` | 自身指纹 | 作为 ZERO_REG 第 4 项，刷新 `:104` 的 `['contract_points.json', 13044, '186f7a95...']` 为新字节/新 md5 |
| 3 | `_verify_advisor_slot.js` | `:101-105` `ZERO_REG` | 刷新 `app.js` 行（新字节/新 32 位 md5）、三份同源交付 HTML 行（新字节/新 md5）、`contract_points.json` 行（新字节/新 md5）；`:100` 注释同步 |
| 4 | `_preflight_consultant_src.js` | `:32` `ONLINE_MD5` | 部署后按线上逐字节取证结果刷新为线上真品 md5；`:30` 补刷新注释 |
| 5 | `fhes_release_gate.js` | `:95` | **无需手改**（运行时读 `contract_points.json`，随 #1 自动生效） |
| 6 | `_verify_advisor_slot.js` | `:59`、`:299` A22 | **无需改**（阈值 1,850,000 B 不变；方案甲不动主 HTML） |
| 7 | `contract_points.json` | `:176` asset_query_version | **无需改**（无新增/更换外置件；`36bc168d` 引用保持 `:561`） |

**顺序铁律**：备份 → 真源单改 → 隔离副本 QA（§5 全绿且 FALSE_GREEN=0）→ 显式授权部署 → 线上逐字节取证 → 刷 #1-#4 → 真浏览器复核。未授权不得执行任何一步。

---

## §7 授权边界声明

1. 本规格由 `famfid-v11-spec` 于 2026-12-04 **只读取证**产出；唯一写入文件为本文档 `docs/FHES_家庭fid轨双向可见_实施规格_V1.1_2026-12-04.md`。
2. 本轮**未修改**任何源码（`src/consultant/app.js` 等）、外置件（`fhes-journey.36bc168d.js` / `fhes-rx-shelf.7c4e1a9b3f2d.js`）、relay（`_publish_relay_newcloud/server.js` / `fhes-relay-svc/server.js`）、门禁文件（`contract_points.json` / `_verify_advisor_slot.js` / `_preflight_consultant_src.js` / `fhes_release_gate.js`）。
3. 本轮**未部署、未线上写、未刷锁、未执行任何 QA 变异写**；§3 全部内容均为规格骨架，不构成已实施事实。
4. relay 方案A 新增只读端点虽已拍板，**期1不实施**；V1.1 实施轮仍为零 relay 改动的前端归属补强路径。
5. 实施、刷锁、部署均需 team-lead/主理人另轮显式授权；本文不构成授权。

---

*落盘路径：`docs/FHES_家庭fid轨双向可见_实施规格_V1.1_2026-12-04.md`；本文件为实施规格，非实施报告。*
