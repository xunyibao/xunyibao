# FHES 客户端激活页 + 新角色权益码消费 + 门禁#49重写 · 实施对账底稿 V1.0

> ⚠️ **历史口径 · 已被 V5.0.41 追认（2026-11-17）**：本文件记录 2026-11-07（V5.0.26 批次）当时状态，保留作历史留档，**不作现状依据**。现行口径以 `docs/FHES_产品码与角色码模块_文档升版追认声明_V5.0.41_V1.0.md` 及 V5.0.41 真码为准：`activateVerify()` 已 verify 后再调 redeem 真实扣次、表 A 绑定免码放行已取消（须先 redeem 写表 B）、本地四键 + 300s TTL；本文门禁组合（24/24·30/30·65/65，V5.0.26）已失效。

> 版本：V5.0.26 批次延续 · 日期：2026-11-07
> 真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 本底稿为「实质整改」阶段权威源；代码为权威，文档与代码不一致时以代码为准。
> 所有**部署**（6QA9X 客户端 / lrDReX relay）须经主理人当轮显式授权。

---

## 0. 三项设计决策（已拍板 · 2026-11-06）

| # | 问题 | 决策 | 落点 |
|---|------|------|------|
| 1 | 客户端「激活购买」入口 | **独立底部 tab** | `publish-client-v412/fhes-workspace.html` 新增 `激活` tab |
| 2 | 新 `kind='role'` 码客户端消费 | **扩展现有角色码弹窗** | `roleCodeRedeem()` 双码识别；弹窗即唯一消费入口 |
| 3 | 门禁技术债 #49 | **本轮重写 `_verify_advisor_slot.js`** | A04/A11 引用修正 + A23 刷新 + ZERO_REG 补锁 |

---

## 1. 现状测绘结论（代码为权威源）

### 1.1 客户端 relay 通道已就绪（零成本复用）
`publish-client-v412/fhes-workspace.html`：
- L19106 `var API_BASE='https://xunyibao-advisor-workbench.app.workbuddy.host';`
- L19107 `var RELAY_SHARECODE='VKBTMFSNEY';`
- L19108 `_relayUrl(path)` 自动补 `?sharecode=VKBTMFSNEY`
- L19110 `apiPost()` / L19111 `apiGet()` 直接 fetch relay

→ 问题1/2 调 relay `verify` **无需新建通道**。

### 1.2 底部导航现状（两处，需同步加 tab）
- `#tabNav`（L474-495，类 `tab-btn`）：快查/探微/能量站/家·主页/创业者
- `bn-item` 块（L821-838）：同名五按钮（含 `roleNavBottom`→`openRoleNav()`）
- `switchTab(tab)`（L5632）：`pane = (tanwei|wendao|weiyisheng)?'quiz':tab`；按 `tab` 值渲染对应 `#tab-<pane>`。

### 1.3 角色码消费现状（仅认旧 H- 码）
- `roleCodeRedeem(rawRole,rawCode)`（L11254）：`roleCodeFormatOk()` 仅认 `^H-(FAM|BIZ|SVC)-[A-Z0-9]{1,12}$`（L10953）；命中后查云端码表镜像 `m.codes[code]`（旧 `fhes_role_codes` 体系），**完全不碰 relay `productcodes`**。
- `openRoleCodeModal(role)`（L11500）/ `roleCodeSubmit()`（L11523）：弹窗即入口，提交调 `roleCodeRedeem`。
- 新 16 位 `kind='role'` 码（发码中心生成、落入 relay `productcodes` 表、`kind='role'`、带 `role` 字段）**无任何客户端识别路径**。

### 1.4 relay verify 契约（server.js:205-213）
```
GET /api/productcode/verify?order=&phone=&code=&kind=
  _provided = ['order','phone','code'].filter(v => v!='' && v!=null)  // ← 不含 kind
  if _provided.length < 2 → 400 {ok:0,err:'at least 2 ...'}
  匹配 rows.find(r => _provided.every(k => (r[k]||'')===_vq[k]))
  命中 → 200 {ok:1,matched:true,resolved:{order,phone,code,product,kind,product_id,product_name,role,status}}
  未中 → 404 {ok:0,matched:false}
GET /api/productcode (列表, L214) 已支持 &kind=role 过滤
```
⚠️ **阻断点**：`kind` 不在 `_provided` 白名单 → 仅凭 `code` 验证角色码时 `_provided=['code']` → 400。新角色码 `order`/`phone` 落库为空，无法凑足两项。**故问题2 必须先增强 relay verify（见 §3.2），否则客户端消费永远 400。**

### 1.5 门禁 #49 根因（grep 实测）
`_verify_advisor_slot.js`：
- **A04（L160-167）**：把 `publish-advisor/index.html` 反还原（NEW_EP→OLD_EP / NEW_KEY→OLD_KEY）去比 `publish-personal/index.html`（**客户端** 1,766,822B）。但顾问槽位真源是 `publish-consultant/fhes-consultant-platform.html`（084804da…/906,549B），双云分离后二者已非同源 → **结构性误判 FAIL**。
- **A11（L229-231）**：要求 `publish-personal`（客户端）也含 `fhesCloudCons` 缓存短路行；客户端用 `fhesCloud()` 自适应，**本无 `fhesCloudCons`** → `oldFn=null` → **结构性 FAIL**。
- **A23（L305-315）ZERO_REG**：混入 4 个过期**客户端**基线（`publish-personal/*`、`web-client/*`、`publish-client-v412/fhes-workspace.html` 及其 bak/min/py），属 `_preflight_local133.js` 职责 → 客户端升版即连带 FAIL。
- **ZERO_REG 盲点**：`fhes-relay-svc/public/index.html`（顾问第三同源副本）未纳入 → 三份不一致无法被发现。
- 两份 VAhX 陈旧文件（`fhes-consultant-platform.html` 848062B/a333c270、`scratch/preinject.html` 846247B/e3670610）**不在本门禁 ZERO_REG 内**，不影响 A23，但属应隔离的技术债（见 §6 风险）。

---

## 2. 问题1 · 客户端「激活」独立底部 tab（购买激活）

### 2.1 改造点（仅改客户端真源 `publish-client-v412/fhes-workspace.html`）
1. **两处导航各加 1 个按钮**（#tabNav 与 bn-item 块），置于「家·主页」之后、「创业者」之前：
   ```html
   <button class="tab-btn" data-tab="activate" onclick="switchTab('activate')">
     <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/></svg>
     <span class="tab-label">激活</span>
   </button>
   ```
2. **新增 tab-content 容器**（紧邻 `#tab-dashboard` 之后）：
   ```html
   <div class="tab-content" id="tab-activate">
     <div class="pg-head"><h1>激活 · 购买与权益</h1><p>凭订单/手机号/产品码，或角色权益码，激活已购服务</p></div>
     <div class="card" id="actPurchaseCard">
       <div class="card-title">购买激活</div>
       <div style="font-size:12px;color:var(--color-text-subtle);margin-bottom:10px">填写其中任意两项即可核验（订单号 / 手机号 / 产品码）。核验通过即视为购买完成。</div>
       <input id="actOrder" type="text" placeholder="订单号（如 VX-2026...）" style="...">
       <input id="actPhone" type="text" placeholder="手机号" style="...">
       <input id="actCode" type="text" placeholder="16 位产品码" style="...">
       <button class="btn-pri" style="background:var(--color-brand-deep);width:100%" onclick="activateVerify()">核验并激活</button>
       <div id="activateResult" style="margin-top:8px"></div>
     </div>
     <div class="card" id="actRoleCard">
       <div class="card-title">角色权益码激活</div>
       <div style="font-size:12px;color:var(--color-text-subtle);margin-bottom:10px">机构下发的角色授权码（旧 H- 格式或新 16 位码）在此激活，开通对应工作台。</div>
       <button class="btn-pri" style="background:var(--color-brand-deep);width:100%" onclick="openRoleCodeModal(_roleCodeRole||'family')">激活角色权益码</button>
     </div>
   </div>
   ```
3. **`switchTab` 接线**（L5646 附近加分支）：
   ```js
   if(tab==='activate'){ if(_prevTab!=='activate'){ try{renderActivate()}catch(e){} } }
   ```
4. **`renderActivate()` + `activateVerify()`**（新增函数，置于 `roleCodeRedeem` 附近）：
   ```js
   function renderActivate(){ try{ var b=document.getElementById('activateResult'); if(b)b.innerHTML=''; }catch(e){} }
   function activateVerify(){
     try{
       var order=(document.getElementById('actOrder')||{}).value||'';
       var phone=(document.getElementById('actPhone')||{}).value||'';
       var code=(document.getElementById('actCode')||{}).value||'';
       var cnt=(order?1:0)+(phone?1:0)+(code?1:0);
       if(cnt<2){ showToast('请至少填写两项（订单号 / 手机号 / 产品码）'); return; }
       if(!cloudReady()){ showToast(ROLE_MSG.offline); return; }
       var u='/api/productcode/verify?order='+encodeURIComponent(order)+'&phone='+encodeURIComponent(phone)+'&code='+encodeURIComponent(code);
       showToast('核验中…');
       apiGet(u).then(function(r){
         if(!r||r.matched!==true){ showToast('未匹配到购买记录，请核对信息'); return; }
         var nm=(r.resolved&&r.resolved.product_name)||'已购服务';
         try{ localStorage.setItem('fhes_act_'+roleCodeNorm(code||order), JSON.stringify({at:Date.now(),name:nm,order:order,phone:phone})); }catch(e){}
         var b=document.getElementById('activateResult');
         if(b)b.innerHTML='<div class="tanwei-note" style="color:#0F766E;font-weight:600">✅ 已激活：'+escHtml(nm)+'（购买完成）</div>';
         showToast('已激活：'+nm);
       }).catch(function(){ showToast('核验失败，请稍后重试'); });
     }catch(e){ showToast('核验失败'); }
   }
   ```
   > 本地落 `localStorage` 仅作「已激活」展示态；**不写云端、不碰角色授权体系**，与购买闭环已解耦（PRD 第二~五步待建）。

---

## 3. 问题2 · 扩展角色码弹窗识别新 `kind='role'` 码

### 3.1 客户端改造（同真源）
1. **`roleCodeRedeem` 分流**（L11254 行首改造）：旧 `H-` 码走原逻辑；非 `H-` 的 16 位码走新增 `roleCodeRedeemNew`。
   ```js
   function roleCodeRedeem(rawRole,rawCode){
     var code=roleCodeNorm(rawCode);
     if(!roleCodeFormatOk(code)) return roleCodeRedeemNew(rawRole,code);  // 新 16 位 kind='role' 码
     // —— 以下为旧 H-(FAM|BIZ|SVC)-* 通道（原逻辑逐字保留）——
     var role=(rawRole==='family'||rawRole==='entrepreneur'||rawRole==='advisor')?rawRole:'';
     ...（原 L11256-11289 不变）...
   }
   ```
2. **新增 `roleCodeRedeemNew(rawRole,code)`**：
   ```js
   function roleCodeRedeemNew(rawRole,code){
     if(!cloudReady())return Promise.resolve({ok:false,reason:'offline',msg:ROLE_MSG.offline});
     var u=curUser()||{}; if(!u.id)return Promise.resolve({ok:false,reason:'nouid',msg:ROLE_MSG.nouid});
     var url='/api/productcode/verify?code='+encodeURIComponent(code)+'&kind=role';
     return apiGet(url).then(function(r){
       if(!r||r.matched!==true||!r.resolved||r.resolved.kind!=='role')return {ok:false,reason:'notfound',msg:ROLE_MSG.notfound};
       var role=(r.resolved.role==='family'||r.resolved.role==='entrepreneur'||r.resolved.role==='advisor')?r.resolved.role:(rawRole==='family'||rawRole==='entrepreneur'||rawRole==='advisor'?rawRole:'');
       if(!role)return {ok:false,reason:'role',msg:ROLE_MSG.role};
       return roleGrantPost(u.id,role,code,0).then(function(rp){
         if(!rp||rp.ok!==true)return rp||{ok:false,reason:'err',msg:ROLE_MSG.err};
         return roleGrantConfirm(role,code,3).then(function(conf){
           try{ roleGrantCacheWrite(); }catch(e){}
           return {ok:true,role:role,code:code,confirmed:conf,msg:(conf?ROLE_MSG.okGranted:ROLE_MSG.okPending),isNew:true};
         });
       });
     }).catch(function(){ return {ok:false,reason:'err',msg:ROLE_MSG.err}; });
   }
   ```
   > 复用既有 `roleGrantPost`/`roleGrantConfirm`（写 `ROLE_GRANT_KEY` → relay 聚合 → 镜像回填），**不新建授权体系**，与旧 H- 码殊途同归。
3. **`roleCodeSubmit`（L11523）消费 `r.role`**：
   ```js
   roleCodeRedeem(role,raw).then(function(r){
     _roleCodeBusy=false;
     if(!r||r.ok!==true){ roleCodeMsg((r&&r.msg)||ROLE_MSG.err); return; }
     var rrole=r.role||_roleCodeRole||'family';
     saveRolePick(rrole); saveRoleLanding(rrole);
     try{ closeModal(); }catch(e){}
     try{ showToast(r.msg||ROLE_MSG.okGranted); }catch(e){}
     try{ applyNavVisibility(); }catch(e){}
     try{ roleSwitchTo(rrole,true); }catch(e){}
     try{ renderRoleSwitchBar(); }catch(e){}
   })
   ```
4. **弹窗提示去「仅落库」橙框**：grep 客户端真源 `仅落库`，将提示文案改为「支持旧 H- 码与新 16 位角色权益码」（移除「仅落库」警示，因消费入口已建）。`openRoleCodeModal` 占位符可由 `H-FAM-01` 扩展为 `H-FAM-01 或 16 位权益码`。

### 3.2 relay 端点增强（**server.js 必需改动 · 含 lrDReX 重发**）
`fhes-relay-svc/server.js` L207：
```js
// 改前
var _provided = ['order', 'phone', 'code'].filter(function (k) { return _vq[k] != null && _vq[k] !== ''; });
// 改后
var _provided = ['order', 'phone', 'code', 'kind'].filter(function (k) { return _vq[k] != null && _vq[k] !== ''; });
```
- `?code=X&kind=role` → `_provided=['code','kind']`（=2 项）→ 匹配 `code===X && kind==='role'`。
- 既有产品码核验（不传 kind，或传 `kind=product`）行为不变（`kind` 默认值 product 仍命中）。
- **此为服务端改动，须随 relay 一同重发 lrDReX**，单独授权（见 §7）。

---

## 4. 问题3 · 门禁 #49 重写（`_verify_advisor_slot.js`）

### 4.1 A04 修正（反向还原 → 三份同源字节一致）
- **删除**「反还原去比 `publish-personal/index.html`」逻辑（L160-167）。
- **改为**直接字节比对顾问槽位真源：
  ```js
  const CONS_SRC = path.join(ROOT,'publish-consultant/fhes-consultant-platform.html');
  const consBuf = readSafe(CONS_SRC);
  check('A04', !!advIdxBuf && !!consBuf && advIdxBuf.equals(consBuf),
    '顾问槽位 index.html 与 publish-consultant/fhes-consultant-platform.html 逐字节一致(三份同源·顾问真源)');
  // 新增 A04b：第三同源副本
  const relayPub = readSafe(path.join(ROOT,'fhes-relay-svc/public/index.html'));
  check('A04b', !!advIdxBuf && !!relayPub && advIdxBuf.equals(relayPub),
    'fhes-relay-svc/public/index.html 与顾问槽位 index.html 逐字节一致(第三同源副本)');
  ```
- 保留 A05-A08（NEW/OLD 串计数）作「业务逻辑零改动」强证明（仍有意义：顾问槽位须 1×NEW_EP / 1×NEW_KEY / 0×OLD）。

### 4.2 A11 修正（比对对象改为顾问真源）
- `oldFn` 抽取源由 `ppTxt`（客户端）改为 `consTxt`（顾问真源 `publish-consultant/fhes-consultant-platform.html`）。
- 断言：`newFn` 与 `consFn` 均含 `CACHE_LINE` 且为首条语句，且二者函数体一致（顾问槽位云函数忠实于真源）。
  ```js
  const consTxt = consBuf ? consBuf.toString('utf8') : '';
  const consFn = extractFunction(consTxt,'fhesCloudCons');
  check('A11', !!newFn && !!consFn && newFn.includes(CACHE_LINE) && consFn.includes(CACHE_LINE) &&
    newFn.indexOf(CACHE_LINE) < newFn.indexOf('createWorkBuddyCloud') &&
    consFn.indexOf(CACHE_LINE) < consFn.indexOf('createWorkBuddyCloud') &&
    newFn === consFn,
    'fhesCloudCons() 缓存短路首行未变，且顾问槽位与 publish-consultant 真源函数体一致');
  ```

### 4.3 A23 ZERO_REG 刷新（去客户端漂移基线 · 补第三副本）
- **移除**纯客户端漂移基线：`publish-personal/*`、`web-client/*`、`publish-client-v412/*`（含 bak/min/py/_rolepages_block/_smoke 等）——它们属 `_preflight_local133.js` 职责，顾问升版不应连带 FAIL。
- **保留并锁定**顾问核心禁止改动集 + 顾问槽位实际承载的同源资产：
  ```js
  const ZERO_REG = [
    ['src/consultant/app.js', 845686, '<TOKEN_REDACTED>'],
    ['publish-consultant/fhes-consultant-platform.html', 906549, '<TOKEN_REDACTED>'],
    ['fhes-relay-svc/public/index.html', 906549, '<TOKEN_REDACTED>'],
    ['contract_points.json', 9441, '<TOKEN_REDACTED>'],
    ['publish-personal/workbuddy-cloud-sdk.js', 71891, '<TOKEN_REDACTED>'],
    ['publish-personal/fhes-data.28a5157fbb2c.js', 353088, '<TOKEN_REDACTED>']
  ];
  ```
  > 后两项为「禁改资产」（记忆铁律：禁改 `fhes-data.*.js`；SDK 同源禁改），由 A17-A19（槽位副本 vs publish-personal 源）与 A23 双重锁定。
- 其余断言 A01-A03、A09-A10、A12-A22 保持不变（均只针对顾问槽位自身，与客户端解耦）。

### 4.4 预期结果
重写后 **23 断言全绿**（原 20 PASS / 3 FAIL → 23/0/0），A04/A04b/A11 引用顾问真源，A23 零误判，三份同源副本一致性可被门禁发现。

---

## 5. 构建与同步管线（客户端改真源后）— 已按实际执行校正

1. **改真源**：`publish-client-v412/fhes-workspace.html`（问题1+2 全部改动落此）。
2. **同步五副本**（禁 `_sync_all92.js`/`fhes_minify.js`；用 `cp -p` 逐字节）：
   - `cp -p publish-client-v412/fhes-workspace.html  ./fhes-workspace.html`
   - `cp -p publish-client-v412/fhes-workspace.html  publish-client/fhes-workspace.html`
   - `cp -p publish-client-v412/fhes-workspace.html  publish-personal/family.html`
   - `cp -p publish-client-v412/fhes-workspace.html  publish-personal/index.html` ← **部署入口，第 5 副本，本轮曾遗漏**
   - `cp -p publish-client-v412/fhes-workspace.html  web-client/family.html`
3. **⛔ 不得跑 `_minify_css_only.js` 压部署件**：压缩后副本 ≠ 真源，`cloud_separation`（四副本字节等价）与 `webclient_slot_ready`（槽位 vs publish-personal/family.html）会同时转红。本轮实测：压 CSS → 闸口 17/1（两个契约点 FAIL）；改为逐字节 `cp -p` 不压 → 闸口 18/0/0 GREEN。
4. **relay 同步**：`server.js` 改后需重发 `fhes-relay-svc/` → lrDReX（单独授权）。
5. **客户端红线校验**：六副本字节一致性（`wc -c` + md5 全等 `3793cf1f`）+ `_preflight_local133.js` / `_verify_wypool_equiv.js` 等价校验零回归。
6. **发布闸口复跑**：`fhes_release_gate.js` 维持 18/0/0 GREEN。

### 5.1 ⛔ 部署源铁律（本轮两次踩坑后确立，最高优先级）

| 部署目标 | ✅ 唯一正确部署源 | ⛔ 绝不可用作部署源 | 违反后果（实测） |
|---------|------------------|-------------------|----------------|
| 客户端 6QA9X | **`publish-personal/`**（`index.html` = 全量 app） | `web-client/`（仅源槽位，其 index.html 是 487B 跳转 stub） | 线上入口变 stub → SEP-01「线上入口即客户端真身」FAIL，用户进不去 app |
| relay lrDReX | **`fhes-relay-svc/`**（含 `server.js`，`deployAs=http-service`） | `publish-advisor/`（纯静态，无 server.js） | 平台改用静态托管 → `/api/*` 全 404（404 错误页为 Python http.server 格式，据此可判别） |

> 权威依据：`contract_points.json` 的 `sep01_live_proof.note` 明文——「部署源为 publish-personal/（index.html=全量 app），web-client/ 仅作源槽位（index.html=同源 ./family.html stub 供 webclient_slot_ready 校验）」。
> 推论：`web-client/family.html` 与 `publish-personal/family.html` 字节一致**不等于**可互换部署源——前者是**校验基准**，后者是**部署入口**。
> 平台侧 `.wbapp_*.genie` 标记会随部署自动改写 `localDir`，它记录的是「上次部署源」，**不是权威部署源定义**；权威在 `contract_points.json` + 本节。

---

## 6. 风险与未决

| 项 | 说明 | 处置 |
|----|------|------|
| R1 | relay verify 增强须重发 lrDReX | ✅ 已闭环——已授权重发 lrDReX，线上 `verify?code=&kind=role` 实测 200 matched:true |
| R2 | 两份 VAhX 陈旧文件（`fhes-consultant-platform.html` 848062B/a333c270、`scratch/preinject.html` 846247B/e3670610）仍含吊销凭证 | 本门禁不引用，不影响；建议后续移 `_TRASH_*` 隔离，**本轮不动** |
| R3 | 激活页为「展示态」购买闭环，不写云端/不解锁角色 | PRD 第二~五步（交易闭环/会员）待建，见待办 |
| R4 | 完整登录闭环（OTP→verifyOtp→JWT→RLS 写）仍欠实证 | 另授权专项脚本 + 真实手机号。**注意**：SEP-01 已实证「真实线上 Origin 下 6QA9X 读写走通」（走 publishableKey/anon 通道），但**用户 JWT + Bearer RLS** 那一段仍未实证，二者不可混淆 |
| R5 | 新角色码 `resolved.role` 须由发码中心在落库时正确写入 `role` 字段 | ✅ 已实证：线上 POST kind='role' 落库后 `resolved.role='family'`、`resolved.kind='role'` 回读正确 |
| R6 | **部署源误用风险**（本轮实测两次踩坑：误用 `web-client/` → 线上入口变 stub；误用 `publish-advisor/` → relay `/api/*` 全 404） | ✅ 已闭环：见 §5.1 部署源铁律；两次错误均被 SEP-01 / 线上 API 探针当场抓出（证非假绿） |
| R7 | `publish-personal/index.html` 曾长期未随真源同步（批次A 旧件 854b89e8，缺全部新功能），是「副本集不全」的隐性缺口 | ✅ 已闭环：§5 已补为第 5 副本，六副本 md5 全等 `3793cf1f`；建议后续在 `_preflight_local133.js` 增加「index.html ≡ 真源」断言防回归 |

---

## 7. 部署授权闸口（须主理人当轮显式授权）— ✅ 已授权并执行完毕

主理人当轮授权口径：「**授权两项部署（推荐）**」（AskUserQuestion），两项均已执行并完成线上取证。

| 部署 | 目标云 | 授权 | 状态 | 线上取证结果 |
|------|--------|------|------|-------------|
| 客户端 6QA9X | `publish-personal/` → 6QA9X | ✅ 已授权 | ✅ 已上线 | 线上 `/` = 1,789,848 B 全量 app，md5 `3793cf1f`（与本地六副本全等）；`/family.html` 同字节；5 个同源资产 200 且 md5 对齐；SEP-01 **21/21 PASS** |
| relay lrDReX | `fhes-relay-svc/` → lrDReX | ✅ 已授权 | ✅ 已上线 | `deployedAs=http-service`；`/api/health` 200(cloud=on)、`/api/productcode` 200、`/api/notifications` 200、`/api/acq` 200；角色码 `verify?code=&kind=role` **200 matched:true** |

### 7.1 线上取证明细（2026-11-07）

**客户端 SEP-01（`_verify_online_sep01.js`）21/21 全绿**：
- 线上 `family.html` md5 == 本地 `web-client/family.html` == `3793cf1f`
- 线上入口 `/` 为全量 app（非 stub），含 `xunyibao-family-health` 自适应绑定，无 `consultant-99353` 残留
- 线上 `fhesCloud()` 绑定 6QA9X（family-health 域分支命中）
- **真实线上 Origin 下 INSERT → SELECT → DELETE 走通 6QA9X**（exact Origin 未拦截，客户端已能真实写读；测完自动清理取证行）
- 新功能在线核对：`#tab-activate` / `#actOrder` / `#actPhone` / `#actCode` / `activateVerify` / `roleCodeRedeemNew` / `kind=role` 全部命中；客户端 `API_BASE` 指向 advisor-workbench 域、`RELAY_SHARECODE=VKBTMFSNEY`

**relay 角色码端到端（线上实证）**：
| 步骤 | 请求 | 结果 |
|------|------|------|
| 发码落库 | `POST /api/productcode {code,kind:'role',role:'family',status:'active'}` | `{"ok":1}`，GET 回读 13 列齐全 |
| 客户端消费 | `GET /api/productcode/verify?code=<16位>&kind=role` | **200 `matched:true`**，`resolved.kind='role'` |
| 对照组 | 同码 **不带** `kind` | 400「at least 2 of order/phone/code required」→ 反证 `kind` 确实进入 `_provided` 白名单（非假绿） |
| 清理 | 云库 `DELETE /.cloud/database/rest/fhes_relay_store?collection=eq.productcodes&key=eq.<CODE>` | 204，复查 `[]`；**再重发一次 relay** 清进程内存副本 → `/api/productcode` 200 空表 |

> ⚠️ relay **无 `DELETE /api/productcode` 路由**，删测试码须直连云库；且 `rebuildFrom` 仅在 boot 时从云重建内存态，故云库删完后须重发 relay 才能让线上查询不再返回该行。

### 7.2 门禁终态
`_verify_webclient_slot.js` 26/26 · `_verify_cloud_sep.js` 29/29 · `_verify_advisor_slot.js` 24/24 ALL_PASS · `fhes_release_gate.js` **18 PASS / 0 FAIL / 0 WARN GREEN**（`sep01_live_proof` 由 FAIL 转 PASS）。

---

## 8. 本轮续做 · 「激活」一级目录迁能量站 + 支付码核销UX对齐 docx（2026-11-07 续）

> 参考附件：`E:/FHES/05_任务书/FHES产品码支付闭环相关文件调整说明_V1.0_20261106.docx`（编号 XYG-FW-DES-006）。
> 本变更**推翻 §0 决策1 的"独立底部tab"方案**——主理人认为独立一级 tab 布局难看，要求整体迁入"能量站"（products tab）作为子分区。

### 8.1 设计决策（AskUserQuestion 拍板）
| 维度 | 决策 |
|------|------|
| 结构 | 「激活」由独立一级 tab → 能量站「激活·权益」子分区（与 产品/会员/练习/任务打卡 并列） |
| 合规口径 | 按现状推进（不改动资金模式）；**预付卡合规风险单列待裁决**（docx 第1节明示，未在本轮动手） |
| 升级范围 | 码格式前端校验 · 激活说明对齐「外部收款+产品码核销」 · 核销结果分级提示 · 角色权益码卡片说明（四项全选） |

### 8.2 代码改动（仅客户端真源，9 处编辑）
1. **移除两处导航入口**：`#tabNav` 的激活 `tab-btn`、` .bottom-nav` 的激活 `bn-item`（L491-494 / L859-862 原内容）。
2. **删除独立容器**：`<div class="tab-content" id="tab-activate">…</div>` 整块删除，仅保留 `<div id="chatMessages" style="display:none"></div>`。
3. **能量站子导航加按钮**（L753）：`<button class="hs-btn" data-sub="act" onclick="switchProdSub('act')">激活·权益</button>`。
4. **新增 `psAct` 分区**（L791-806，置于 `psTask` 之后）：
   - `actPurchaseCard`：文案对齐 docx「本平台采用『外部收款 + 产品码核销』：请先完成付款（微信 / 对公 / 渠道代收），再凭以下任意两项核验开通。核销成功即视为购买完成。」；三输入 `actOrder`/`actPhone`/`actCode` + `activateVerify()` 按钮 + `activateResult`。
   - `actRoleCard`：文案「机构下发的角色授权码在此激活…支持旧 H- 格式（如 H-FAM-01）或新 16 位码；一码一用，首次绑定账号后不可自助换绑。」；`openRoleCodeModal(_roleCodeRole||'family')` 按钮。
5. **`switchProdSub` 扩展**（L18914/L18926）：子集合 `['prod','memb','prac','task','act']` + map `act:'psAct'`。
6. **`switchTab` 防御性重定向**（L5658/L5665）：`pane` 映射加 `activate→products`；并对 `tab==='activate'` 直接 `_curTab='products';switchProdSub('act');return;`（兼容任何动态调用，不崩）。
7. **新增码校验助手**（L10979）：`pcCodeNorm(s)`（去空白/统一连字符/转大写）+ `pcCodeFormatOk(code)`（仅字母数字、长度 10–20、排除 I/O/0/1，对齐 docx 2.2 易混淆字符）。**仅前端宽松校验，权威校验在 relay 核销（不参与放行判定）**。
8. **`activateVerify()` 增强**（L11286）：产品码格式前端校验（不通过即拦）+ 失败查 `localStorage('fhes_act_'+码)` 提示"已在本机激活过" + 失败分级提示「未匹配到购买记录，或该码已使用/已过期，请核对后重试」（不泄露内部状态，docx 2.3）。relay 调用 `/api/productcode/verify` 未改。
9. 角色码 `roleCodeRedeemNew` 仍走 `kind=role`（L11318，前轮已建，本轮零改动）。

### 8.3 同步与验证（本地闭环）
- **六副本同步**：`cp -p publish-client-v412/fhes-workspace.html` → 包根/`fhes-workspace.html` + `publish-client/` + `publish-personal/family.html` + `publish-personal/index.html` + `web-client/family.html`。6 处全等 **CRLF / 1,791,083B / md5 `7f0f6307`**（不压 CSS）。
- 门禁：`_verify_advisor_slot.js` 24/24 · `_verify_cloud_sep.js` 30/30 · `_preflight_local133.js`(V5.0.26) 65/65 ALL_PASS。
- `fhes_release_gate.js`：**RED**（PASS=17/FAIL=1），唯一 FAIL=`sep01_live_proof`（线上 family.html md5=`3793cf1f` 旧版 ≠ 本地 `7f0f6307`）→ **未部署预期态，非回归**。其余 17 契约点全 PASS。
- 完整性：无 `#tab-activate` 残留、无激活 nav 入口、无孤立 `switchTab('activate')`；`psAct` 引用恰 2 处。

### 8.4 待决（合规 · 必须主理人裁决）
- **预付卡合规风险**（docx 第1节）：「外部收款 + 产品码核销」模式本身是否触碰"预付卡"监管红线，需法务/主理人裁决后方可对外正式使用。本轮按"现状推进"未改资金模式，仅做 UX 文案对齐与前端校验，**不等同合规放行**。
- 部署：按铁律，6QA9X 上线须经主理人当轮显式授权；本轮**未授权、未部署**。授权后重发 `publish-personal/`→6QA9X 即可让 sep01_live_proof 转绿（线上 md5 对齐 7f0f6307）。
