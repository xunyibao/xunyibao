# FHES 家庭 fid 轨双向可见 · 设计底稿 V1.0（2026-12-04）

> 性质：**只读取证 + 设计建议**，本文所有结论均来自磁盘源码逐行核验，未改动任何代码。
> 范围：D4a/D4b 路线 A 已上线（仅个人 uid 轨）；本文论证"家庭 fid 轨"扩展的可行方案、铁律合规与风险。
> 取证工具：Grep/Read 逐行定位；中文 UTF-8 文件名与字节一律用 `md5sum` + `wc -c` + Node `Buffer` 核算，**禁用 `string.length` / `len(str)`**。
> 字节口径声明：本文出现的文件字节数均为 `wc -c` 实测；md5 为 `md5sum` 实测，外置件版本戳与其 md5 前 8 位一致。

---

## 0. 结论速览（给 team-lead）

1. **权威事实全部成立**，逐条证据见 §1。
2. **家庭 journey 数据在云端"已经在场"**：客户端 `fhes-journey` 外置件把 `wb_fhes_fid_<fid>_journey_f` 写进 localStorage，经外置件 `selfCloudData()` 的 `isSyncKey()`（含 `FID_PREFIX`）随 `pushSelfCloud()` 上云到 `DB.users[uid].selfData.data`，而 `/api/all` 的 `users` 集合**原样投影**这一 selfData。**顾问端拿得到数据，但没有解析、没有展示**——缺口在"读端语义"，不在"传输通道"。
3. **顾问端已有可复用的 fid 键族扫描器**：`SELF_FID_RE=/^wb_fhes_fid_(.+?)_/` + `pickSelfFidData()`（app.js:7743/7768）已能扫到该 journey 键，但只做原样解析，无旅程语义、无挂载。
4. **双向可见的两个真正缺口**：
   - 客户→顾问：缺 `pickFidJourney()`（fid 旅程语义解析）+ `consJourneyProgressHtml()` 家庭轨渲染 + `syncAll()` 挂载（均只改顾问端 app.js）。
   - 顾问→客户：psvc 内容键族是**纯 uid 维度**（`psvc_<cid>_<cat>`，cid=客户账号 uid），家庭场景若以 fid 为服务主体则键族**不覆盖**；D4a 客户端读取端 `persvcContentLoad/Get` 用 `entNid()` 拼 `wb_fhes_u_<nid>_persvc_content_<cat>`，对家庭 fid 轨不适用，需新增 fid 维度分支（或明确"家庭客户=户主 uid 账号"，则沿用现有 uid 键即可，见 §4.3 两方案选型）。
5. **归属隔离现状有缺口**：`/api/all` 的 `users` 集合**不做 owner 行级过滤**（只有 `submits` 在 READ_TOKEN_REQUIRED 时过滤），个人轨 D4b 现状即全量读。fid 轨若直接照抄，会把所有家庭的旅程进度暴露给任意登录顾问。方案必须引入 `b3CallerOwns(sub, clientUid)` 在顾问端展示前做本人/绑定顾问判定（详见 §5.2、§6 风险 R1）。
6. **零新增采集成立**：家庭 journey 的 stages 由**已有**报告快照 + 家庭成员短板聚合而成，`goal` 只取维度名，不取 sev/分值；fid 正本 `wb_fhes_fid_<fid>_meta` 已存在。扩展只做"读已有数据 + 展示"，不产生任何新采集字段（详见 §5.1）。

---

## 1. 现状证据表（逐条验证 team-lead 给出的权威事实）

文件指纹（md5sum / wc -c 实测）：

| 文件 | md5（前8=外置件版本戳） | 字节数 |
|---|---|---|
| `publish-personal/fhes-journey.d46189b6.js` | `d46189b6` | 32560 |
| `publish-personal/fhes-rx-shelf.7c4e1a9b3f2d.js` | `39958795` | — |
| `src/consultant/app.js` | `b905b296` | 1003411 |
| `fhes-relay-svc/server.js` | `10e7871f` | 136924 |
| `src/client/app.js` | `1378be12` | — |
| `fhes-workspace.html`（客户端真源） | `3c74c9eb` | — |

> 说明：`fhes-workspace.html` 与 `src/client/app.js` 同为客户端侧代码来源，但**运行时生效的上云三函数已被外置到 rx-shelf**（rx-shelf:894-895 明确"HTML 内原 selfCloudData / syncStageReportsCloud / pushSelfCloud 定义已删除，调用点裸名全局解析到此处外置修复版"）。涉及 selfData 上云链一律以 `fhes-rx-shelf.7c4e1a9b3f2d.js` 为准。

| # | 权威事实 | 验证结论 | 精确位置 |
|---|---|---|---|
| F1 | 家庭轨 journey 键 `wb_fhes_fid_<fid>_journey_f` | ✅ 成立 | `fhes-journey.d46189b6.js:21` `FIDP=P+'fid_'`；`:211` `function familyKey(fid){return FIDP+fid+'_journey_f';}` |
| F2 | 个人轨 journey 键 `wb_fhes_u_<uid>_journey_<mid>` | ✅ 成立 | `fhes-journey.d46189b6.js:197-210` `personalKey(mid)`（含 entNid≠uid 陷阱兜底）；`:195` 注释 |
| F3 | 顾问端 `pickSelfJourney()` 正则只匹配个人轨，家庭轨完全没读 | ✅ 成立 | `src/consultant/app.js:1295` `SELF_JOURNEY_RE=/^wb_fhes_u_.+?_journey_(.+)$/`；`:1296-1320` 函数体；调用点 `:8358-8360`、`:8386` |
| F4 | 家庭正本键 `wb_fhes_fid_<fid>_meta` | ✅ 成立 | `fhes-workspace.html:1024` `fidMetaKey(fid){return FID_PREFIX+(fid||'')+'_meta'}`；写入 `:1036` `fidMirror()` |
| F5 | relay 无 `GET /api/fid/:fid`，只有 `/api/fid/resolve` + 5 个 POST | ✅ 成立 | `server.js:1102` GET `/api/fid/resolve`；POST `:1981` family / `:1992` member / `:2012` acl / `:2027` share / `:2041` visit-link；`:2055` `no fid route` 兜底 |
| F6 | 家庭数据走 `/api/fid/resolve` | ✅ 成立 | `server.js:1102-1110`，按 `ownerId` 反查 `resolveFid()`（`:316-324`），返回 fid/role |
| F7 | 归属内核 `b3CallerOwns(sub,owner)`＝本人 OR `advisor_of[owner].advisor===sub` | ✅ 成立 | `server.js:500-505`，经 `b3AdvisorOf()`（`:494-498`）读 `DB.advisor_of[ownerUid].advisor` |

补充事实（本次新发现，对设计关键）：

| # | 新发现 | 位置 |
|---|---|---|
| F8 | 家庭 journey **确实随 selfData 上云**：外置 `isSyncKey()` 含 `FID_PREFIX` | `fhes-workspace.html:1040`；rx-shelf `:962-972` `selfCloudData()` 用 `isSyncKey(u,k)` 收键 |
| F9 | `/api/all` 的 `users` 集合**原样投影**（含 selfData），但**不做 owner 行级过滤**（仅 submits 过滤） | `server.js:976-994`，`ALL_PUBLIC_COLS=['submits','users','books','assess','transfers']` |
| F10 | 顾问端已有 `SELF_FID_RE=/^wb_fhes_fid_(.+?)_/` + `pickSelfFidData()`，能扫到 journey 键但无语义解析 | `app.js:7743`、`:7768-7777`；挂载 `:8310` `cFidData` |
| F11 | D4b 个人轨展示块 `consJourneyProgressHtml()` 只读 `c.cloudJourney`（个人 uid 维度） | `app.js:4283-4334`，数据源 `:4306` |
| F12 | 顾问端 psvc 内容键族 `psvc_<cid>_<cat>`，cid=客户账号 uid（uid 维度），写 `/api/submit/psvc_<cid>_<cat>` | `app.js:4187-4189`、`:4222-4229` |
| F13 | 客户端 persvc 读取端 `persvcContentLoad/Get` 用 `entNid()` 拼 `wb_fhes_u_<nid>_persvc_content_<cat>`，纯 uid 维度 | `fhes-workspace.html:10951-10952` |
| F14 | 家庭 journey payload 结构 `{v:1,fid,updatedAt,stages}`，stages 来自报告快照+家庭共同短板（只取维度名，不取 sev/raw） | `fhes-journey.d46189b6.js:337-357` `pushFamily()`；`:400-428` `familyCommonShortboards()`；`:455-478` `loadFamily()` |

---

## 2. 家庭轨 journey 完整写链与读链

### 2.1 写链（客户端 → 云端）

```
[客户端 fhes-journey.d46189b6.js]
  saveFamily(obj)                          :479-487
    ├─ evaluateThreshold(obj)              :279-302（locked→todo→doing→done）
    ├─ lsSet(familyKey(fid), JSON)         :482  本地键 = wb_fhes_fid_<fid>_journey_f
    └─ pushFamily(fid,obj)                 :337-357
         ├─ payload={v:1,fid,updatedAt,stages} :342
         ├─ _syncWriteSafe(k, JSON.stringify(payload)) :344
         │    └─ _syncWrite(k,v)  [fhes-workspace.html:1051] → localStorage + _ktsStamp(k)
         ├─ fidAudit(fid,{action:'journey_progress',by:uid}) :347 → wb_fhes_fid_<fid>_auditlog
         └─ pushFamilyNow() / fallback pushSelfCloud() :350-355
              └─ pushSelfCloud()  [rx-shelf:1022-1065]
                   ├─ selfCloudData() [rx-shelf:962-972] 用 isSyncKey(u,k)
                   │    isSyncKey: k.indexOf(FID_PREFIX)===0 → true  [fhes-workspace.html:1040]
                   │    ⇒ wb_fhes_fid_<fid>_journey_f 被收进 local
                   ├─ arbitratePush() [fhes-workspace.html:19638] 并入 cloudData
                   └─ apiPost('/api/user/'+nid, {selfData:{ts,data,kts}}) [rx-shelf:1051]
```
**落点**：`DB.users[uid].selfData.data['wb_fhes_fid_<fid>_journey_f'] = JSON 字符串`。
⚠️ 关键：家庭 journey **不走** `/api/fid/*` 端点；它走的是**个人 selfData 同步通道**，靠 `isSyncKey` 白名单纳入 FID_PREFIX。这是它能在 `/api/all users` 里被读到的根本原因，也是它与 `/api/fid/family` 等"fid 归户 table 族"的两条不同数据路径。

### 2.2 读链（云端 → 顾问端）——现状：数据在、语义缺

```
[relay server.js]
  GET /api/all  :976-994 → _allOut.users = DB.users（含 selfData.data 全量）  ← F9：无 owner 过滤
       │
[顾问端 src/consultant/app.js]
  syncAll() :8294  apiGet('/api/all')
    └─ Object.keys(users).forEach → u.selfData  :8298-8300
         ├─ pickSelfFidData(u.selfData) → cFidData  :8310  ← F10：已扫到 journey 键（原样解析，无语义）
         ├─ pickSelfJourney(u.selfData) → up.cloudJourney  :8358-8360  ← F3：正则只匹配个人轨，家庭键被跳过
         └─ 落 c.cloudJourney  :8386
  consJourneyProgressHtml(cid) :4303-4334 → 读 c.cloudJourney  :4306  ← F11：只渲染个人 uid 轨
```

**结论**：`wb_fhes_fid_<fid>_journey_f` 已经通过 selfData 到达顾问端内存（`cFidData` 里就有值），但：
- `pickSelfJourney()` 正则不匹配 → `cloudJourney` 不含家庭轨；
- `consJourneyProgressHtml()` 只读 `cloudJourney` → 家庭轨不渲染；
- `cFidData` 虽含该键，但没有任何代码把它当"旅程进度"消费。

### 2.3 `/api/all` 的 users 集合是否含 fid 键？——含，且是 selfData 内嵌

- `server.js:980-982`：`ALL_PUBLIC_COLS` 含 `users`，`_allOut.users = DB.users || {}`。
- `DB.users[uid].selfData.data` 由 §2.1 写链写入，含 `wb_fhes_fid_<fid>_journey_f`。
- **不存在独立的 fid journey 云端表**：relay 的 `fid_*` 集合（`fidFamily/fidMember/fidAcl/fidShare/fidVisitLink/fidAudit`，`server.js:188`）存的是**归户关系/审计**，不含 journey stages。
- 因此顾问端读家庭 journey 的唯一现成通道就是 `/api/all users.selfData.data`，无需新建端点、无需改 relay（路线 A 的"relay 零改"在家庭轨同样成立）。

---

## 3. psvc_content 服务内容在家庭场景的映射分析

### 3.1 双端现状键族

| 端 | 写/读 | 键族 | 维度 | 端点 | 位置 |
|---|---|---|---|---|---|
| 顾问端 | 写 `consPersvcSave()` | `psvc_<cid>_<cat>`（旧 `psvc_<cid>` 回退） | cid=客户账号 **uid** | `POST /api/submit/psvc_<cid>_<cat>` | app.js:4222-4229 |
| 顾问端 | 读 `consPersvcLoad()` | 同上 | uid | `GET /api/submit/psvc_<cid>_<cat>` | app.js:4205-4220 |
| 客户端 | 读 `persvcContentLoad/Get()` | `wb_fhes_u_<nid>_persvc_content_<cat>` | **nid=entNid()（本人 uid）** | `GET /api/submit/psvc_<nid>_<cat>` | fhes-workspace.html:10951-10952 |

### 3.2 家庭客户是 fid 维度还是 uid 维度？——当前实现是 uid 维度

- `psvc_<cid>_<cat>` 的 `cid` 来自 `state.dlvCid` / 客户账号 id（`consDlvOf` 用 `accountId===cid || clientId===cid`，app.js:4194），即**注册客户的 uid 账号**。
- 顾问端交付面板按"客户账号"组织（`consDeliverables`、`consPersvcSave` 均按 cid），**没有 fid 维度**的服务内容键族。
- 客户端 `persvcContentLoad` 用 `entNid()`（当前登录用户 uid）读取自己账号下的内容，**不是家庭成员维度、也不是 fid 维度**。

### 3.3 对家庭 fid 轨是否适用？——**不直接适用**，需二选一

- 若"家庭客户"= 一个注册客户账号（户主 uid）代表整个家庭：现有 uid 键族**天然适用**，顾问给户主 uid 录的内容，户主账号登录后 `persvcContentLoad` 能读到。家庭其他成员账号读不到（这符合"服务主体是户主"的业务口径，未必是缺陷）。
- 若"家庭客户"要以 **fid 为独立服务主体**（顾问按家庭而非按个人录内容，家庭所有成员可见）：现有键族**不适用**，因为：
  1. 顾问端没有 `psvc_fid_<fid>_<cat>` 写入路径；
  2. 客户端 `persvcContentGet(c)` 固定拼 `wb_fhes_u_<nid>_persvc_content_<c>`，无法按 fid 取；
  3. relay `b3ResolveOwner()`（`server.js:464-479`）对 `psvc_` 键的解析是 `replace(/^psvc_/,'').replace(/_[^_]*$/,'')` → 取 cid 作 uid 反查 `cid_uid_map`，**语义仍是 uid**，fid 不在其列。

---

## 4. 方案设计

### 4.1 方案总览：路线 A'（延续"零 relay 改动"）

沿用 D4a/D4b 路线 A 的判据：**只改前端、relay 零改、零新增采集**。家庭轨只需三处前端改动：

| 改动 | 端 | 文件 | 性质 |
|---|---|---|---|
| M1 新增 `pickFidJourney()` 解析助手 + 正则 | 顾问端 | `src/consultant/app.js` | 新增纯函数 |
| M2 `consJourneyProgressHtml()` 增家庭轨分支 | 顾问端 | `src/consultant/app.js` | 渲染扩展 |
| M3 `syncAll()` 挂载家庭旅程字段 | 顾问端 | `src/consultant/app.js` | 字段挂载 |
| M4（可选）psvc 家庭可见 | 客户端+顾问端 | `fhes-workspace.html`/`app.js` | 见 §4.3 方案裁定 |

### 4.2 客户→顾问：家庭旅程进度可见

**M1 —— 新正则 + 新 helper（顾问端 app.js，建议紧邻 `SELF_JOURNEY_RE`，约 :1295 后）**

```js
/* 家庭 fid 轨旅程键：wb_fhes_fid_<fid>_journey_f（外置件 fhes-journey.d46189b6.js:211 familyKey） */
var FID_JOURNEY_RE = /^wb_fhes_fid_(.+?)_journey_f$/;
function pickFidJourney(sd){
  var out = {};
  if(!sd || !sd.data) return out;
  try{
    var d = sd.data, ks = Object.keys(d);
    for(var i=0;i<ks.length;i++){
      var mt = FID_JOURNEY_RE.exec(ks[i]);
      if(!mt) continue;
      var rec = _parseObj(d[ks[i]]);
      if(!rec || typeof rec!=='object' || Array.isArray(rec)) continue;
      var rawStages = Array.isArray(rec.stages)?rec.stages:[], norm=[];
      for(var j=0;j<rawStages.length;j++){
        var s = rawStages[j]; if(!s||typeof s!=='object') continue;
        var rawActs = Array.isArray(s.actions)?s.actions:[], acts=[];
        for(var k=0;k<rawActs.length;k++){
          var a = rawActs[k]; if(!a||typeof a!=='object') continue;
          acts.push({text:String(a.text||''),done:!!a.done,doneTs:Number(a.doneTs||0)||0});
        }
        norm.push({ id:String(s.id||''), period:String(s.period||''), goal:String(s.goal||''),
          done:!!s.done, doneTs:Number(s.doneTs||0)||0, status:String(s.status||''), actions:acts });
      }
      if(!norm.length) continue;
      // 与 pickSelfJourney 同构；key 用 fid，供家庭轨区分
      out[mt[1]] = { fid:mt[1], updatedAt:Number(rec.updatedAt||0)||0, stages:norm };
    }
  }catch(e){ return {}; }
  return out;
}
```
设计要点：
- 正则**锚定 `_journey_f` 结尾**（`$`），避免误吞 `wb_fhes_fid_<fid>_journey_snapat` 等判新键（`fhes-journey.d46189b6.js:32` `SNAPAT_KEY_F=FIDP+'journey_snapat'`）。
- 复用 `_parseObj`、复用与 `pickSelfJourney` 相同的字段白名单（只取 text/done/doneTs/status/period/goal/id），**不碰 sev/raw/分值**。
- key 用 `fid`，个人轨 key 用 `mid`，两者不冲突。

**M2 —— `syncAll()` 挂载（app.js:8310 附近，紧接 `cFidData` 之后）**

```js
var cFidJny = pickFidJourney(u.selfData);   // 家庭 fid 轨旅程进度
if(Object.keys(cFidJny).length) up.cloudFidJourney = cFidJny;
```
- 现有客户分支（`:8361-8365` `existing`）用 `_setFields(existing,up)||changed` 合并 → 自动带上 `cloudFidJourney`。
- 新建客户分支（`:8373-8390`）在对象字面量里加一行 `cloudFidJourney:pickFidJourney(u.selfData), // 家庭轨`。
- 与 D4b 个人轨 `cloudJourney` **并行共存**，互不覆盖。

**M3 —— 渲染分支（`consJourneyProgressHtml()` app.js:4303-4334）**

新增家庭轨渲染：读 `c.cloudFidJourney`，按 fid 分组，复用 `d4bJourneySafeText/d4bJourneyLabel/d4bJourneyTime`（:4285-4302，已做 raw/工具名过滤），标题改为"家庭旅程进度（家庭履约回执 · 只读）"。建议与个人轨块并列展示，或在家庭客户（`c.familyId`/`cFidData` 非空）时优先展示家庭轨。
- 复用现有 `d4bJourneySafeText()` 的 `D4B_JOURNEY_TOOL_RE`（:4284）过滤，确保不出工具名/分值/题数 → 九铁律合规。

### 4.3 顾问→客户：家庭服务内容可见 —— 方案选型

> 这是需要 team-lead 裁定的**业务口径分叉**，给出两案：

**方案甲（推荐，零改码/零新增键，口径=户主 uid 代表家庭）**
- 维持现状 uid 键族 `psvc_<cid>_<cat>`，顾问录入对象=家庭户主注册账号（uid）。
- 客户端 `persvcContentLoad(entNid())` 已有能力读到户主账号下的顾问内容（D4a 已上线）。
- 边界：仅户主账号可见，其他家庭成员账号不可见。若业务接受"家庭服务内容归属户主"，**本项零改动**，只需在文档中明确口径。

**方案乙（fid 维度服务内容，需新增键族，工作量较大）**
- 顾问端写：`psvc_fid_<fid>_<cat>` → `POST /api/submit/psvc_fid_<fid>_<cat>`（cid 改 fid）。
- 客户端读：新增 `persvcFidContentLoad(fid)` / `persvcFidContentGet(fid)`，拼 `wb_fhes_fid_<fid>_psvc_content_<cat>`，走 `_syncWrite` + `isSyncKey`（FID_PREFIX 已含）随 selfData 上云；渲染挂 `renderPersvcPanel()` 家庭轨。
- relay：`b3ResolveOwner()`（server.js:469）需补 `psvc_fid_` 分支把 fid→ownerUid（可经 `resolveFid()`），否则 owner 归属校验会 fail-closed 拒写。
- **归属隔离**：顾问写 `psvc_fid_<fid>_` 时，relay 需校验 `b3CallerOwns(sub, resolveFid(fid).ownerUid)`（本人 OR 绑定顾问），见 §5.2。
- 风险：新增键族触碰 relay（与"relay 零改"路线 A 相悖），且需处理 fid↔多账号成员可见性（每个成员账号的 selfData 都要能取该 fid 内容）→ 爆炸半径大。

**建议**：V1.0 先按方案甲落地（与 D4a 一致、零改码、零新增采集），方案乙列为待授权备选。

### 4.4 挂载点清单（方案甲下，仅顾问端 app.js 单文件）

| 挂载点 | 行号（当前） | 动作 |
|---|---|---|
| `SELF_JOURNEY_RE` 之后 | :1295 | 新增 `FID_JOURNEY_RE` + `pickFidJourney()` |
| `syncAll()` 现有客户合并 | :8361-8365 | `up.cloudFidJourney` 经 `_setFields` 自动合并 |
| `syncAll()` 新建客户对象 | :8386 后 | 加 `cloudFidJourney: pickFidJourney(u.selfData)` |
| `consJourneyProgressHtml()` | :4303-4334 | 增家庭轨渲染分支 |

---

## 5. 铁律合规逐条论证

### 5.1 零新增采集 ✅

- 家庭 journey 的 `stages` 来自**已落盘**的报告草案快照（`KEYS.syncReport.snap`，`fhes-journey.d46189b6.js:8/366`）与家庭成员已有 `rptAbnormalOf(mid)` 聚合（:400-428），`goal` 只取维度名（`arr[i].name`，:415），明确跳过 `sev/id`（:416 注释"不取 sev / id"）。
- 家庭正本键 `wb_fhes_fid_<fid>_meta`（F4）早已随 `fidMirror()` 落盘（fhes-workspace.html:1036）。
- 本方案 M1-M3 只**读取** `selfData.data` 中已有的 journey 字符串并解析展示，M4 方案甲不改任何写入。**无任何新采集字段、无新 localStorage 键、无新云表。**

### 5.2 归属隔离 ⚠️（需按建议补强，否则不成立）

- 权威归属内核 `b3CallerOwns(sub,owner)=本人 OR advisor_of[owner].advisor===sub`（F7，server.js:500-505）。
- 现状风险：`/api/all` 的 `users` 集合**不按 owner 过滤**（F9，server.js:976-994），个人轨 D4b 已是全量读；家庭轨若照抄，`consJourneyProgressHtml()` 会把**所有家庭**的旅程暴露给任意登录顾问。
- **建议补强（仍可零 relay 改动）**：在 `syncAll()` 的 `users` 循环中，仅当 `b3CallerOwns` 语义成立时才挂载 `cloudFidJourney`。顾问端没有 b3CallerOwns 的 JS 版，但已有等价判据：app.js:8313-8331 注释"数字 uid 在 users 存在且其 `bound_advisor_id === 当前顾问 sub`"即顾问-客户绑定判定。建议：
  - 在 `pickFidJourney` 挂载前，校验当前 `currentUser` 的 sub 是否等于该客户 `u.bound_advisor_id`（或 `u.id===sub` 本人）；不满足则**不挂载家庭旅程**。
  - 服务端纵深：若后续放宽 `/api/all`，须在 relay 侧对 `users` 集合套用 `b3CallerOwns`（与 submits 的 `b3RowVisible` 同源，server.js:445-462）。
- 家庭内部可见性：fid 的 owner/member/share 三层归属由 `fidAccessibleBy()`（server.js:814-823）与 `fidMemberWithdrawn()`（:824-827）控制，撤回 consent 的成员禁止归户写代理——本方案只读旅程、不改写，不破坏该机制。

### 5.3 九铁律（不展示 raw 分值 / 工具名 / sev）✅

- 复用 `d4bJourneySafeText()`（app.js:4285-4289）：过滤 `D4B_JOURNEY_TOOL_RE`（tanwei/wendao/weiyisheng/rootscan/wy）与 `/(score|raw|sev|分值|得分|题数|severity)/i`，截断 40 字。
- `pickFidJourney()` 字段白名单只取 `text/done/doneTs/status/period/goal/id`，不含 raw/sev。
- 家庭 `goal` 由 `familyCommonShortboards()` 只取维度名（fhes-journey:415-416）。✅

### 5.4 relay 零改 ✅（方案甲）

- 写链走现有 `selfCloudData → pushSelfCloud → /api/user/:uid`；读链走现有 `/api/all users`。无需新增端点、无需改 `fhes-relay-svc/server.js`。
- 方案乙则需改 relay `b3ResolveOwner()`（§4.3），不在"零改"范围，需另行授权。

### 5.5 与个人轨路线的差异

| 维度 | 个人 uid 轨（D4a/D4b 已上线） | 家庭 fid 轨（本方案） |
|---|---|---|
| journey 键 | `wb_fhes_u_<uid>_journey_<mid>` | `wb_fhes_fid_<fid>_journey_f` |
| 键结尾 | `_journey_<mid>`（mid 可变） | 固定 `_journey_f` |
| 解析正则 | `^wb_fhes_u_.+?_journey_(.+)$` | `^wb_fhes_fid_(.+?)_journey_f$`（须锚尾） |
| 判新键 | `wb_fhes_journey_snapat_<mid>` | `wb_fhes_fid_journey_snapat`（无 uid 段） |
| 上云通道 | selfData（`isSyncKey` u_ 前缀） | selfData（`isSyncKey` FID_PREFIX）——同一通道 |
| 顾问端字段 | `cloudJourney` | `cloudFidJourney`（新增，并存） |
| 归属主体 | 客户 uid | 家庭 fid（owner=member=share） |
| psvc 服务内容 | uid 键族天然适用 | 方案甲沿用 uid；方案乙需 fid 键族 |

---

## 6. 风险与授权请求

### 6.1 风险清单

| ID | 风险 | 等级 | 缓解 |
|---|---|---|---|
| R1 | `/api/all users` 无 owner 过滤，家庭旅程可能跨顾问泄露 | **高** | §5.2 展示前 `bound_advisor_id` 校验；后续 relay 侧 users 行级过滤 |
| R2 | fid 旅程判新键 `wb_fhes_fid_journey_snapat` 被正则误吞 | 中 | 正则锚定 `_journey_f$`（§4.2 M1） |
| R3 | psvc 家庭可见口径未定：fid 维度 vs 户主 uid 维度 | 中 | team-lead 裁定方案甲/乙（§4.3） |
| R4 | 家庭旅程 payload 的 updatedAt/stages 若未来新增字段，前端白名单需同步 | 低 | helper 字段白名单集中维护，加注释约束 |
| R5 | 多成员账号各自 selfData 都可能有同一 fid 旅程键 → 顾问端按 uid 遍历会看到多份 | 低 | 展示按 fid 去重（out[fid] 覆盖式，§4.2 M1 已天然按 fid 聚合） |
| R6 | 方案乙触碰 relay `b3ResolveOwner` + 新键族，爆炸半径大 | 高 | 本期不实施，列为待授权备选 |

### 6.2 授权请求（给 team-lead 裁决）

1. **确认事实**：F1-F7 权威事实是否需追加核验点（本文已逐条验证成立）。
2. **psvc 口径裁定**：选方案甲（户主 uid 代表家庭，零改码）还是方案乙（fid 维度服务内容，需 relay 改动+新键族）。
3. **归属补强授权**：是否同意在顾问端 `syncAll()` 加 `bound_advisor_id===sub` 校验（§5.2），作为家庭旅程可见的前置门禁。
4. **实施范围**：若批准，本文交付的是设计底稿；实际改码需另派实施 agent（本文不改任何码）。

---

## 附录 A：关键源码坐标速查

| 主题 | 文件 | 行号 |
|---|---|---|
| 家庭 journey 键 `familyKey()` | `publish-personal/fhes-journey.d46189b6.js` | 21, 211 |
| 个人 journey 键 `personalKey()` | 同上 | 195-210 |
| 家庭写 `pushFamily()` | 同上 | 337-357 |
| 家庭短板聚合 `familyCommonShortboards()` | 同上 | 400-428 |
| 家庭加载/保存 `loadFamily`/`saveFamily` | 同上 | 455-487 |
| isSyncKey（含 FID_PREFIX） | `fhes-workspace.html` | 1040 |
| fidMetaKey / fidMirror | `fhes-workspace.html` | 1024, 1036 |
| selfCloudData（外置件） | `publish-personal/fhes-rx-shelf.7c4e1a9b3f2d.js` | 962-972 |
| pushSelfCloud（外置件） | 同上 | 1022-1065 |
| 顾问端 `SELF_JOURNEY_RE`/`pickSelfJourney` | `src/consultant/app.js` | 1295, 1296-1320 |
| 顾问端 `SELF_FID_RE`/`pickSelfFidData` | `src/consultant/app.js` | 7743, 7768-7777 |
| 顾问端 `syncAll` 挂载 | `src/consultant/app.js` | 8294, 8310, 8358-8360, 8386 |
| D4b 展示 `consJourneyProgressHtml` | `src/consultant/app.js` | 4283-4334 |
| psvc 写 `consPersvcSave` | `src/consultant/app.js` | 4222-4229 |
| psvc 客户端读 `persvcContentLoad/Get` | `fhes-workspace.html` | 10951-10952 |
| `/api/all` 端点 | `fhes-relay-svc/server.js` | 976-994 |
| `/api/fid/resolve` | `fhes-relay-svc/server.js` | 1102-1110 |
| 5 个 POST fid 端点 | `fhes-relay-svc/server.js` | 1981-2054 |
| `b3CallerOwns` | `fhes-relay-svc/server.js` | 500-505 |
| `b3RowVisible` | `fhes-relay-svc/server.js` | 445-462 |
| `fidAccessibleBy`/`fidMemberWithdrawn` | `fhes-relay-svc/server.js` | 814-827 |

---

*本文为只读设计底稿，落盘于 `docs/FHES_家庭fid轨双向可见_设计底稿_V1.0_2026-12-04.md`，落盘后未对任何源码/外置件/relay 产生写入。*
