# FHES 顾问端 P0 客户 360 合并与删僵尸入口 · 权威底稿 V1.1（原子页双向联动）

> V1.1 只补一段：P0 已收口后遗留的「原子页内部切换不反向更新统一 bar」边界。
> 主理人原话：「原子页双向联动也一起做了」。
> 本轮为**本地实施 + 独立 QA**；部署、线上写、刷 ONLINE_MD5 均须另轮显式授权。

---

## 0. 基线指纹（实施前，主线程已独立复核 2026-12-01）

| 文件 | MD5 | 字节 | 说明 |
|------|-----|------|------|
| `src/consultant/app.js` | `<TOKEN_REDACTED>` | 986854 | 真源，本轮唯一改动文件 |
| `publish-consultant/fhes-consultant-platform.html` | `<TOKEN_REDACTED>` | 1048747 | 重建产物（本轮重建后刷新） |
| `fhes-relay-svc/public/index.html` | `<TOKEN_REDACTED>` | 1048747 | 同源副本 |
| `publish-advisor/index.html` | `<TOKEN_REDACTED>` | 1048747 | 同源副本 |
| `_publish_relay_newcloud/public/index.html` | `<TOKEN_REDACTED>` | 1048747 | 新云线上槽位（本轮不改，待授权部署） |
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` | 350981 | **禁改** |
| `_publish_relay_newcloud/data.json` | `<TOKEN_REDACTED>` | — | **禁改** |
| `contract_points.json` | `<TOKEN_REDACTED>` | 13100 | **禁改**（本轮不新增契约点集合） |
| V1.0 底稿 | `<TOKEN_REDACTED>` | 13392 | 历史定稿，不改写 |

门禁锁（**本轮禁刷，部署取证后另轮刷**）：`_verify_advisor_slot.js` ZERO_REG=`e342a833`（24/24）、`_preflight_consultant_src.js` ONLINE_MD5=`a85d193e`（03484e22，5/5）。

---

## 1. 需求与边界

### 1.1 已实现的正向联动（P0 V1.0）
统一 bar `<select id="consCurCid" onchange="consSetCurCid(this.value)">` 的 value 是**工单 `c.id`**；
`consSetCurCid(cid)` 正向同步：`journeySel.cid/mid`、`state.profCid`、`state.famSel.cid`、`state.records.uid=consOwnerIdOf(c)`，并重渲染当前页。

### 1.2 本轮要补的反向联动
三处原子页自有选择器切换客户后，统一 bar 显示与全局客户状态仍停留在旧客户：

| 原子页 | 选择函数 | 行号 | 入参形态 | 数据源 |
|--------|----------|------|----------|--------|
| 客户记录查询 | `rcdSelect(uid)` | 608 | **数字 uid** | `rcdOpts()` value = `c.uid`（`rcdCustomers()` 取 `accountId/ownerId/cloudCid`） |
| 家庭复核 | `consFamSelectClient(cid)` | 2970 | **工单 id** | `#famClientSel` option value = `c.id`（L4636）；快捷切换 `c.id`（L4665） |
| 客户档案 | `profOpen(cid)` | 11142 | **工单 id** | CRM「打开档案」`c.clientId`（L506）；档案页切换 `algoOpts(list,state.profCid,'name')`（L11281） |

### 1.3 明确不做
- **不改** `consFamSelectGroup(gid)` / `consFamSelectMember(mid)`：家庭组/成员下钻不改变客户主体，不应切 bar。
- **不改** `assess` 的 qtest/wec 云端标识逻辑。
- **不改** `server.js` / `data.json` / `contract_points.json`。
- **不改** 正向 `consUnifiedClientBar()` 的选项构造（H1/H2/H3 口径保持）。
- 家庭页「无家庭自动回退首位客户」是系统自愈，非用户主动切换，不纳入本轮。

---

## 2. 实施规格（只改 `src/consultant/app.js`）

### S1 新增反查 helper（放在 `consClientByKey` 之后、L720 附近）
```js
// V1.1 原子页→统一bar 反向联动：任意键（工单id/accountId/cloudCid）反查工单 id；查不到原样返回uid
function consCidFromKey(key){
  key=String(key==null?'':key);
  if(!key)return '';
  var c=consClientByKey(key);
  return c?c.id:key;
}
```
口径必须与 `consUnifiedClientBar()` L730 的 `var c=consClientByKey(r.uid); push(c?c.id:r.uid,...)` **完全一致**（含 `consClientByKey` 不查 `ownerId` 的现状），否则 bar 选项 value 与反查结果会错位。

### S2 改 `consSetCurCid(cid)`（L752）为可静默 + 直接同步 DOM
签名改为 `function consSetCurCid(cid,opts)`，在原函数体内做两处增量：

1. 在 `state.curCid=cid;` 之后、重渲染之前，插入 DOM 直写（不 dispatch change，避免递归）：
```js
  var sel=document.getElementById('consCurCid');
  if(sel && Array.prototype.some.call(sel.options,function(o){return o.value===cid})) sel.value=cid;
```
2. 把末尾重渲染块改为受控：
```js
  if(opts&&opts.noRender)return; // V1.1 反向静默同步：状态已同步，渲染交调用方
  try{ ...原 renderJourney/renderMerged 逻辑不变... }catch(e){}
```
既有正向调用 `consSetCurCid(this.value)` 不传 opts → 行为完全不变。

### S3 改 `rcdSelect(uid)`（L608）
```js
function rcdSelect(uid){
  uid=String(uid==null?'':uid);
  consSetCurCid(consCidFromKey(uid),{noRender:true}); // V1.1 反向同步；不重渲染，避免覆盖下方 s.uid
  var s=rcdState();s.uid=uid;rcdLoad();
}
```
**顺序铁律**：先 `consSetCurCid`（它内部会把 `state.records.uid` 改成 `consOwnerIdOf(c)`），再显式把 `s.uid=uid` 复位为用户在记录页选的值，最后 `rcdLoad()`。否则记录页查询 uid 会被静默改写（变异点 M4）。
`renderRecords()` 不自动 `rcdLoad()`（已核实 L632），故显式调用保留。

### S4 改 `consFamSelectClient(cid)`（L2970）
```js
function consFamSelectClient(cid){
  if(!state.famSel)state.famSel={};
  state.famSel.cid=cid;state.famSel.gid=null;state.famSel.mid=null;
  consSetCurCid(consCidFromKey(cid),{noRender:true}); // V1.1 反向同步
  try{renderFamily()}catch(e){}
}
```
`consSetCurCid` 会写 `journeySel.mid='me'`，但**不动** `state.famSel.mid`（本函数已置 null），家庭下钻起点重置语义不变。

### S5 改 `profOpen(cid)`（L11142）
```js
function profOpen(cid){
  state.profCid=String(cid==null?'':cid);
  state.profW=null;state.profCustom=false;state.profModel='';
  state.clientsTab='profile';
  consSetCurCid(consCidFromKey(state.profCid),{noRender:true}); // V1.1 反向同步
  switchPage('clients');
}
```
`consSetCurCid` 必须在 `state.clientsTab='profile'` **之后**调用（noRender 虽不渲染，但状态顺序语义要保持）；`switchPage('clients')` 保留，由其完成渲染。

---

## 3. 递归与状态安全分析（设计依据）

1. `consSetCurCid` 只写状态 + 直写 DOM `.value`（**不 dispatch change**），永不回调选择函数 → 无递归闭环。
2. `noRender:true` 跳过 `renderJourney/renderMerged`，避免原子页选择函数正在渲染时被二次渲染打断；渲染由各调用方原有的 `rcdLoad()/renderFamily()/switchPage()` 负责。
3. `state.curCid` 始终存**工单 id**，`state.records.uid` 始终存**数字 uid**（H2 铁律），两者不得互换。
4. `consFamSelectGroup/Member` 不调用反向同步，成员按钮不会把客户切走。
5. DOM 直写前先 `Array.prototype.some.call(sel.options,...)` 检查 option 存在，避免选到不存在的 value 导致 `<select>` 显示空；不存在的客户仍由 `state.curCid` 承载，下次 `consUnifiedClientBar()` 渲染时按 L740 兜底 push。

---

## 4. QA 变异真红清单（fresh-eyes 必做，隔离副本）

| 编号 | 变异 | 期望被检出的断言 |
|------|------|------------------|
| M1 | 删 `rcdSelect` 的 `consSetCurCid(...)` | 记录页切换后 `state.curCid` 不变 → 红 |
| M2 | 删 `consFamSelectClient` 的 `consSetCurCid(...)` | 家庭页切换后 curCid/bar 不变 → 红 |
| M3 | 删 `profOpen` 的 `consSetCurCid(...)` | 档案切换后 curCid/bar 不变 → 红 |
| M4 | `rcdSelect` 把 `s.uid=uid` 放到 `consSetCurCid` 之前 | 记录页查询 uid 被 `consOwnerIdOf` 改写 → 红 |
| M5 | `consSetCurCid` 删 DOM 直写 `sel.value=cid` | 原子页切换后 `#consCurCid.value` 停留旧值 → 红 |
| M6 | `rcdSelect` 把 `consCidFromKey(uid)` 换成裸 `uid` | curCid 变数字 uid，bar 找不到 / journey 空白 → 红 |
| M7 | DOM 直写去掉 option 存在性检查（强制 `sel.value=cid`） | 不存在客户时 select 显示空 → 红（边界断言） |

控制组须含：三处正向联动仍绿、`consFamSelectGroup/Member` 不切客户、`contract_points`/server/data 零变化、纯 CRLF 无 BOM、4 副本重建全等。

---

## 5. 交付与门禁

- 本轮只重建 `publish-consultant/fhes-consultant-platform.html` 并 cp 到 3 个同源副本（**不含** `_publish_relay_newcloud/public/index.html` 的线上部署动作，重建产物需同步到该文件以保持一致，但不部署）。
- 门禁本地红属预期：改后 `ZERO_REG` 锁旧指纹、`ONLINE_MD5` 锁线上旧值 → A23/A2/B2 红是**未部署正确态**，**禁提前刷锁**。
- 部署取证全绿后，另轮授权统一刷 `_verify_advisor_slot.js` ZERO_REG 与 `_preflight_consultant_src.js` ONLINE_MD5。

## 6. 明确禁止
- 禁改 `server.js`/`data.json`/`contract_points.json`；
- 禁刷任何门禁锁、禁部署、禁线上写；
- 禁动 assess qtest/wec、禁动 `consFamSelectGroup/Member`；
- 禁把 `state.curCid` 写成数字 uid、禁把 `state.records.uid` 写成工单 id。
