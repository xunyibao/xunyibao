# FHES L3 FBIN 深度创业题库 · 增量设计（V5.0.5 → 本特性）

> 本文档为 **增量架构设计 + 任务分解**，仅描述从当前线上 **V5.0.5** 到「L3 FBIN 深度创业题库」特性的变更部分。所有真源锚点取自：
> - 客户端真源 `publish-client-v412/fhes-workspace.html`（V5.0.5，1,572,914 B，md5 `<TOKEN_REDACTED>`）
> - 顾问端真源 `publish-consultant/fhes-consultant-platform.html`（V5.0.5，743,698 B，md5 `<TOKEN_REDACTED>`）
> - 部署产物 `publish-personal/family.html`（V5.0.5，1,550,527 B，md5 `<TOKEN_REDACTED>`）
>
> **本设计不修改任何 HTML 源码，仅产出规范与任务分解。** 所有行号由真实 Grep/Read 测得（V5.0.5 真源）。

---

## 一、设计目标、裁决收录与基线核对

### 1.1 设计目标（复述主理人齐活林原话，3 条逐条覆盖）

1. FBIN 创业题库 **136 题**按既有题库格式生成一版，在**深度调查**时使用——在现有库与评定规则基础上扩展生成「深度创业题库」，便于深度了解客户情况。
2. 该题库在**顾问端**能**下载**并根据情况**人工更新**。
3. 客户端测评有**普通测评 + 深度测评**两种情况。

### 1.2 已裁决决策收录（主理人已拍板，本设计锁定，不再二选一）

| 决策 | 裁决内容 | 来源 |
|---|---|---|
| **E1** | 云同步为主 + 本地导入/导出兜底。`cl.database.from(...)` 可用；`cl.rpc()` 恒不 settle，**禁用**。 | 主理人裁决 |
| **E2** | 普通 8 题（`spec:solo`）与深度 136 题（`spec:solo_deep`）**并存互补**；深度分以「**深度视图**」形式回灌 D1 雷达 + D2 平衡红线，**不覆盖**普通基线。 | 主理人裁决 |
| **E3** | `bank_version` 字段：顾问标注，客户端校验并提示更新（整数单调递增）。 | 主理人裁决 |
| **E4** | 深度测评为纯洞察，**绝不写** L3 解锁证据（`solopreneur`/`businessPain` 解锁已移至 G4）。 | 主理人裁决 |
| **E5** | 财富维度用**新建独立 `wealth_*` 子维权重集**，不复用 `WEALTH_SUBS`（L6859）。 | 主理人裁决 |
| **E6** | 深度 `energy_reserve` 回灌平衡红线（`careOnly` 红线语义不变），仅作兜底。 | 主理人裁决 |

### 1.3 基线核对（真源实测）

| 项 | 真源实测 | 结论 |
|---|---|---|
| 客户端真源 | `publish-client-v412/fhes-workspace.html`，1,572,914 B（V5.0.5，md5 `5b52a3c1…`） | 行号同本设计 |
| 部署产物 | `publish-personal/family.html`，**1,550,527 B** | 资产闸口径对象 |
| 资产闸阈值 | `_preflight_local133.js:72` `Buffer.byteLength(_deployTxt,'utf8') <= 1552000` | **≤ 1,552,000 B** |
| 资产闸余量 | 1,552,000 − 1,550,527 = **1,473 B** | 余量极小 |
| 抬闸纪律 | `_build.js:147` 注释「优先剥离、剥离尽仍越线再慎抬闸」 | 不得为内联题库抬闸 |
| `fhes-data` | `fhes-data.28a5157fbb2c.js` 353,088 B，md5 `<TOKEN_REDACTED>`（**不动**） | 与本轮无关 |

**硬约束 C0（P0，不可妥协）**：136 题深度题库**严禁内联进客户端 bundle**。按真源测算，136 道中文题（题干+选项，约 40–60 B/题）× UTF-8（中文 3 B/字）≈ **5,400–8,160 B**，远超 1,473 B 余量，且 `_build.js:147` 已表明剥离空间耗尽。深度题库必须是「数据」而非「代码」：存于 `cl.database` 运行时拉取，或顾问端导出后本地导入；客户端永不打包 136 题文本（验收 A7）。

> ⚠️ **资产闸衍生决策（R-DEC-1，P0）**：C0 仅禁止内联 136 题，但**引擎代码本身**（深度计分 + 云拉取 + 双模式入口 + 深度视图 + bank_version 校验）净增约 **5.5–7.0 KB**，远超 1,473 B 余量。此增量与「内联题库」无关，是功能落地必须。处置二选一，需主理人裁决（详见 §七 R-DEC-1）：① 按 `_build.js:147` 纪律抬闸至约 1,558,000 B（+6 KB）；② 拆分期：本轮仅做客户端双模式+深度引擎（约 4 KB，仍需抬闸 ~+4 KB），顾问端管理视图推迟至 P1。

---

## 二、增量改动面（真实行号 + 字节影响）

### 2.1 客户端改动面（`publish-client-v412/fhes-workspace.html`）

| 改动点 | 真源位置 | 动作 | 说明 |
|---|---|---|---|
| `B_SHEETS` | L6787 | 引用（不复制 136 题） | 深度表来自运行时 `fbin_deep_bank`，**不在 B_SHEETS 内联** |
| `startBSheet` | L6801 | 扩展 `opts.deep` 分支 | `opts.deep` 时 `sh` 取自 `loadFbinBankCached()`，复用 `sh.qs` 渲染逻辑 |
| `submitBSheet` | L6829 | 扩展 `opts.deep` 分支 | 深度落库 `spec.sheets['solo_deep']={ts,ans,deepEntrepreneur:true}`，**不写** `solopreneur/businessPain`（E4，对照 L6848 普通分支） |
| `WEALTH_SUBS` | L6859 | 仅参考（不复用） | 深度财富维用独立 `wealth_*` 集（E5） |
| `SOLO_SUBS` | L6950 | 仅参考 | `FBIN_DEEP_SUBS` 同构 |
| `soloSubScores` | L6965 | 仅参考 | `deepSubScores` 同构复刻 `qScore`(L6969)/`avg`(L6976) |
| `specKey`/`memberSpec`/`save`/`load` | L8593/L8594 | 复用 | 深度落库走 `specKey(mid)`+`save(k,spec)` |
| `specOpts` | L8897 | 复用 | `o` 以 `□` 分隔解析 |
| `saveRoleIntent`(G4) | L10071 | 不动 | 深度测评不触发（E4） |
| `renderL3EntrepreneurWorkbench` | L10394 | 追加调用 | 在 D1 块后追加 `renderL3FbinViewDeep(mid)` |
| `fbinRadarHtml` | L10479 | 复用 | 深度雷达传 4 维（天赋/使命/生态位/人脉） |
| `renderL3FbinView`(D1) | L10490 | **不动** | 普通基线保持，深度视图并列新增（E2） |
| `renderL3BalanceAlert`(D2) | L10516 | 插入深度兜底 | 仅当普通 `energy_reserve` 缺失时回退深度值（E6，L10522 处加分支） |
| 版本戳 | L589/L742/L754 | 升版 V5.0.6（待定，见 R-DEC-1） | 四戳互锁 |
| 新增函数 | 插入合适位置 | 新增 | `FBIN_DEEP_SUBS`/`FBIN_DEEP_DIMS` 常量、`deepSubScores`、`clientFbinDeepEvidence`、`loadFbinBankCached`、`fetchFbinBankCloud`、`renderL3FbinViewDeep`、`fbinBankVersionCheck` |

**客户端字节影响**：新增引擎 ~5.5–7.0 KB（见 R-DEC-1），**不含** 136 题文本（C0）。

### 2.2 顾问端改动面（`publish-consultant/fhes-consultant-platform.html`）

| 改动点 | 真源位置 | 动作 | 说明 |
|---|---|---|---|
| `QBANK` 范式 | L4498 | 复用 | 新增「FBIN 深度题库」管理视图，复用 `QBANK` 的 array/key 范式 |
| `pmLoad`/`pmSave` | L1252/L1253 | 参考 | `fhes_product_master` 本地缓存范式 |
| B8 写方 | L1268 | 复用范式 | `apiPost('/api/submit/fhes_fbin_deep_bank',{id,kind:'fbin_deep_bank',map,ver:nextVer,at})` |
| `cloudPublish` | L6700 | 参考 | 云发布入口 |
| `cl.database.from` | L8963/L9332 | 复用范式 | 顾问端读取 `fhes_fbin_deep_bank` |
| 版本戳 | L500 | 升版 V5.0.6（待定） | 四戳互锁 |
| 新增模块 | 新增 | 新增 | `fbinBankRender` / `fbinBankExport` / `fbinBankImport` / `fbinBankVersionBump`，顾问权限门 |

**顾问端字节影响**：顾问端 743,698 B，资产闸宽裕，深度管理模块 ~3–4 KB 无压力。

### 2.3 新增外部资产（非 bundle）

| 文件 | 说明 | 资产闸 |
|---|---|---|
| `assets/fbin_deep_bank.seed.json` | 136 题种子 + `FBIN_DEEP_SUBS` 映射 + `bank_version:1` | 仓库资产，**不进客户端 bundle**（C0） |

---

## 三、伪代码 DP1–DP10

### DP1 数据模型 `FBIN_DEEP_BANK`（云端记录 + 本地缓存同源结构）

```js
// 云端表 fhes_fbin_deep_bank 的单条记录（B8 范式）：
// { id:'fhes_fbin_deep_bank', kind:'fbin_deep_bank', map:<FBIN_DEEP_BANK>, ver:<bank_version整数>, at:<ms> }

var FBIN_DEEP_BANK = {
  id: 'fhes_fbin_deep_bank',
  bank_version: 1,                       // 整数，顾问每次替换 +1（E3）
  name: '深度创业测评',
  desc: '面向创业者的 136 题细粒度洞察，覆盖天赋/使命/生态位/人脉/财富 15 子维。',
  dims: [                                // 5 组等权（E2 四维等权 + 财富）
    {k:'gift',  n:'天赋',  cls:'FBIN', w:0.20},
    {k:'mission',n:'使命',  cls:'FBIN', w:0.20},
    {k:'niche', n:'生态位',cls:'FBIN', w:0.20},
    {k:'net',   n:'人脉',  cls:'FBIN', w:0.20},
    {k:'wealth',n:'财富',  cls:'FBIN', w:0.20}   // w 合计 = 1.0
  ],
  subs: [  // 15 子维，每 FBIN 维 3 子；qi = 题序归属区间 [start,end]（含端点），与 qs 顺序一致（A.2/A.3）
    {k:'gift_expression', n:'表达天赋', w:0.0667, cls:'天赋',  group:'gift',  qi:[0,9]},
    {k:'gift_pattern',    n:'模式觉察', w:0.0667, cls:'天赋',  group:'gift',  qi:[10,19]},
    {k:'gift_flow',       n:'心流体验', w:0.0666, cls:'天赋',  group:'gift',  qi:[20,29]},
    {k:'mission_clarity', n:'使命清晰', w:0.0667, cls:'使命',  group:'mission',qi:[30,39]},
    {k:'mission_drive',   n:'内驱力',   w:0.0666, cls:'使命',  group:'mission',qi:[40,49]},
    {k:'mission_contrib', n:'价值贡献', w:0.0667, cls:'使命',  group:'mission',qi:[50,58]},
    {k:'niche_position',  n:'定位',     w:0.0667, cls:'生态位',group:'niche', qi:[59,68]},
    {k:'niche_demand',    n:'需求匹配', w:0.0667, cls:'生态位',group:'niche', qi:[69,78]},
    {k:'niche_moat',      n:'差异化',   w:0.0666, cls:'生态位',group:'niche', qi:[79,88]},
    {k:'net_trust',       n:'信任资产', w:0.0667, cls:'人脉',  group:'net',   qi:[89,97]},
    {k:'net_reciprocity', n:'互利网络', w:0.0666, cls:'人脉',  group:'net',   qi:[98,106]},
    {k:'net_resource',    n:'资源连接', w:0.0667, cls:'人脉',  group:'net',   qi:[107,114]},
    {k:'wealth_structure', n:'收入结构', w:0.0667, cls:'财富',  group:'wealth', qi:[115,122]},
    {k:'wealth_buffer',   n:'现金缓冲', w:0.0667, cls:'财富',  group:'wealth', qi:[123,129]},
    {k:'wealth_leverage', n:'杠杆运用', w:0.0666, cls:'财富',  group:'wealth', qi:[130,135]}
  ],
  qs: [   // 严格 {q,t,r,o} 形态（A.1），与 solo 同构；题序归属由 subs[].qi 决定（不向 qs 注入 dim 字段，零 schema 侵入）
    {q:'题干', t:'c', r:1, o:'□选项A□选项B□选项C□选项D'},
    // ... 共 136 题，区间分布 天赋30/使命29/生态位30/人脉26/财富21 = 136（A.4）
    {q:'开放题', t:'t', r:0, o:'□无□有； 补充:____'}
  ]
};
// 权重校验：0.0667×7 + 0.0666×8 = 0.9997 ≈ 1.0（实现时按 1.0 归一到 ≤1e-6 误差，A2）
```

### DP2 云表契约 + 缓存键

```
云表：fhes_fbin_deep_bank（Supabase 表，列同 B8：id/text, kind/text, map/jsonb, ver/int, at/bigint）
  写方：仅顾问端 apiPost('/api/submit/fhes_fbin_deep_bank', {id:'fhes_fbin_deep_bank', kind:'fbin_deep_bank', map:bankObj, ver:nextVer, at:Date.now()})
  读方：客户端 cl.database.from('fhes_fbin_deep_bank').select('*').order('bank_version',{ascending:false}).limit(1)
本地缓存键（客户端）：'wb_fhes_fbin_bank'   // 注意：非 _syncPrefix('wb_fhes_u_<uid>_') 前缀 → 不进入 B6 同步域、不自动上传/仲裁（INV-2 隔离）
版本键（客户端）：'wb_fhes_fbin_bank_ver'   // 存最近拉取的 bank_version，用于 E3 提示更新
```

### DP3 `deepSubScores(mid)`（同构复刻 `soloSubScores` L6965）

```js
function deepSubScores(mid){
  var bank = loadFbinBankCached(); if(!bank || !bank.qs || !bank.qs.length) return null;
  var sh = {name: bank.name||'深度创业测评', qs: bank.qs};
  var spec = memberSpec(mid);
  var ans = (spec && spec.sheets && spec.sheets.solo_deep && spec.sheets.solo_deep.ans) || null;
  if(!ans) return null;
  function qScore(qi){                          // 复刻 L6969-6974
    var q=sh.qs[qi], a=ans[qi]; if(!a || a.v==null) return null;
    var optsList = specOpts(q).o.map(function(o){return o.t;});
    var idx = optsList.indexOf(a.v); if(idx<0) return null;
    var n = optsList.length; if(n<=1) return null;
    return (q.r) ? ((n-1-idx)/(n-1))*100 : (idx/(n-1))*100;   // r:1 首选项=100，末项=0
  }
  var subs = {};
  FBIN_DEEP_SUBS.forEach(function(s){
    var vals=[]; for(var qi=s.qi[0]; qi<=s.qi[1]; qi++){ var v=qScore(qi); if(v!=null) vals.push(v); }
    subs[s.k] = vals.length ? Math.round(vals.reduce(function(a,b){return a+b;},0)/vals.length) : null;
  });
  return subs;   // {gift_expression:.., ..., wealth_leverage:..} 15 键
}
```

### DP4 `clientFbinDeepEvidence(mid)`（15 子维 → 5 组 → 4 维雷达 + 财富 + 派生 energy_reserve）

```js
function clientFbinDeepEvidence(mid){
  mid = mid || activeSubject();
  var subs = deepSubScores(mid); if(!subs) return null;
  function g(k){ return subs[k]==null ? null : Number(subs[k]); }
  function avg3(a,b,c){ var v=[a,b,c].filter(function(x){return x!=null;}); if(!v.length) return null;
    var s=0; v.forEach(function(x){s+=x;}); return Math.round(s/v.length); }
  var dims = [
    {k:'gift',  n:'天赋',  s: avg3(g('gift_expression'),  g('gift_pattern'),    g('gift_flow'))},
    {k:'mission',n:'使命', s: avg3(g('mission_clarity'),  g('mission_drive'),    g('mission_contrib'))},
    {k:'niche', n:'生态位',s: avg3(g('niche_position'),   g('niche_demand'),     g('niche_moat'))},
    {k:'net',   n:'人脉',  s: avg3(g('net_trust'),        g('net_reciprocity'),  g('net_resource'))}
  ];
  var wsum = (g('wealth_structure')!=null||g('wealth_buffer')!=null||g('wealth_leverage')!=null)
    ? Math.round((numOr0(g('wealth_structure'))+numOr0(g('wealth_buffer'))+numOr0(g('wealth_leverage')))/3) : null;
  var energy_reserve = avg3(g('gift_flow'), g('mission_drive'), g('net_trust'));  // E6 派生心力兜底
  return { noData: dims.every(function(d){return d.s==null;}), dims:dims, wealth:wsum, energy_reserve:energy_reserve, sub:subs };
}
```

### DP5 云拉取优先 + 本地兜底（E1）

```js
var _FBIN_BANK_CACHE_KEY='wb_fhes_fbin_bank';
var _FBIN_BANK_VER_KEY='wb_fhes_fbin_bank_ver';
function loadFbinBankCached(){
  try{ var c=JSON.parse(localStorage.getItem(_FBIN_BANK_CACHE_KEY)||'null'); if(c&&c.qs&&c.qs.length) return c; }catch(e){}
  return null;   // 无网且无缓存 → 深度表不可用，入口禁用并提示（C0：绝不内联）
}
function fetchFbinBankCloud(){            // 返回 Promise<bank|null>
  return new Promise(function(resolve){
    var cl=fhesCloud(); if(!cl) return resolve(null);
    cl.database.from('fhes_fbin_deep_bank').select('*').order('bank_version',{ascending:false}).limit(1)
      .then(function(r){
        var row=(r&&r.data&&r.data[0])?r.data[0]:null;
        if(row){ var bank=row.map||row; try{localStorage.setItem(_FBIN_BANK_CACHE_KEY,JSON.stringify(bank));
          localStorage.setItem(_FBIN_BANK_VER_KEY, String(bank.bank_version||1));}catch(e){} resolve(bank); }
        else resolve(null);
      }).catch(function(){ resolve(null); });
  });
}
```

### DP6 双模式入口 + `startBSheet`/`submitBSheet` 扩展（E4）

```js
// B01 任务卡（L6740-6745）新增深度入口：
//   {label:'创业心力自查', note:'创业前置自查 · 8 题', auto:'spec:solo'},
//   {label:'深度创业测评', note:'深度创业洞察 · 136 题', auto:'spec:solo_deep', deep:true}

function startBSheet(sid, skuId, opts){     // 扩展自 L6801
  opts = opts||{};
  var sh = opts.deep ? loadFbinBankCached() : bSheetById(sid);
  if(!sh){ if(opts.deep) showToast('深度题库暂不可用，请联网后重试'); return; }
  var mid=activeSubject();
  var _spec=memberSpec(mid)||{sheets:{}};
  var _ans=(_spec.sheets[sid]&&_spec.sheets[sid].ans)||{};
  // —— 以下渲染逻辑（L6806-6827）复用：sh.qs.forEach 逐题渲染，t:'t' 文本 / 否则 radio ——
  ...
}

function submitBSheet(sid, skuId, opts){     // 扩展自 L6829
  opts = opts||{};
  var sh = opts.deep ? loadFbinBankCached() : bSheetById(sid); if(!sh)return;
  var mid=activeSubject(); var ans={};
  // —— 逐题收集 ans（L6832-6844）复用，r:1 缺答拦截 ——
  ...
  var spec=memberSpec(mid)||{memberId:mid,sheets:{},ts:0}; if(!spec.sheets)spec.sheets={};
  if(opts.deep){
    spec.sheets['solo_deep']={ts:Date.now(), ans:ans, deepEntrepreneur:true};  // E4：不写 solopreneur/businessPain
  } else {
    spec.sheets[sid]={ts:Date.now(), ans:ans, solopreneur:true, businessPain:true};  // 原 L6848 行为不变
  }
  spec.ts=Date.now(); var k=specKey(mid); if(k) save(k, spec);   // 复用 L6853
  showToast('✅ '+(opts.deep?'深度创业测评':'')+sh.name+' 已完成');
  if(skuId) skuPainModal(skuId); else closeModal();
}
```

### DP7 `renderL3FbinViewDeep(mid)`（D1 深度视图，不覆盖基线，E2）

```js
function renderL3FbinViewDeep(mid){
  try{
    var ev = clientFbinDeepEvidence(mid); if(!ev) return '';
    var has = ev.dims.some(function(d){return d.s!=null;}); if(!has) return '';
    var h='<div style="margin-top:14px"><div style="font-weight:700;margin-bottom:6px">⑤·深度 创业生态位视图 <span class="badge b-purple">深度</span></div>';
    h+=fbinRadarHtml(ev.dims);                 // 复用 L10479，传 4 维
    ev.dims.forEach(function(d){ /* 4 维进度条，同 L10508 样式 */ });
    if(ev.wealth!=null) h+='<div ...>财富维度：'+ev.wealth+'</div>';   // 财富独立条（不与 4 维雷达混）
    h+='<div style="font-size:11px;color:var(--color-text-subtle);margin-top:6px">深度视图基于 136 题细粒度自报映射（天赋/使命/生态位/人脉/财富），作为普通 8 题视图的补充洞察，不覆盖基线。</div>';
    return h;
  }catch(e){ return ''; }
}
// 在 renderL3EntrepreneurWorkbench(L10394) 的 D1 块后追加：h += renderL3FbinViewDeep(mid);
```

### DP8 `renderL3BalanceAlert` 深度兜底（D2，E6，不覆盖基线）

```js
// 在 L10522 处，普通分缺失时回退深度心力：
var deepEnergy=null;
try{ var dev=clientFbinDeepEvidence(mid); if(dev && dev.energy_reserve!=null) deepEnergy=dev.energy_reserve; }catch(e){}
// 原 L10522 逻辑改：仅当普通 ctx.solo.sub 缺失时用 deepEnergy 兜底
if(!(ctx.solo && !ctx.solo.noData && ctx.solo.sub)){
  if(deepEnergy!=null && has(deepEnergy) && Number(deepEnergy)<40){ overwork=true; owVal=deepEnergy; }
}
// 普通分存在时一律以普通分为准 → 不覆盖基线（E2/E6）
```

### DP9 顾问端题库管理（QBANK 范式 + 导出/导入/版本，顾问权限）

```js
// 复用 QBANK(L4498) array/key 范式；新增顾问权限门（仅 advisor 可见）
function fbinBankRender(bank){ /* 渲染 bank_version + 136 题 + subs 映射表（只读快照） */ }
function fbinBankExport(bank){
  // JSON：Blob 下载（完整 bank 记录，含 qs+subs+bank_version）
  // 可复制文本：题干 + 选项（□ 分隔），供聊天/文档粘贴
  // 导出前前端校验受限词零残留（A6）
}
function fbinBankImport(fileOrText){
  var bank = parse(fileOrText);                 // 文件上传 JSON 或粘贴文本解析
  // 结构校验（P1-2）：qs 每题含 q/t/r/o、FBIN_DEEP_SUBS 完整 15 子维、权重和≈1.0、136 题 qi 映射完备
  // 往返一致性（A5）：导出→编辑→导入，136 题 id/题干/选项/映射零丢失零错位（diff=0）
  var nextVer = (currentBankVersion||0) + 1;    // E3 整数递增
  return apiPost('/api/submit/fhes_fbin_deep_bank',
    {id:'fhes_fbin_deep_bank', kind:'fbin_deep_bank', map:bank, ver:nextVer, at:Date.now()});  // 复刻 L1268 B8 写方
  // 写后刷新本地 + 提示「已下发云端，客户端下次拉取取最新版」
}
```

### DP10 种子入库路径（P0-4，C0 外部化）

```
assets/fbin_deep_bank.seed.json  （仓库资产，136 题 + FBIN_DEEP_SUBS + bank_version:1，受限词零残留）
        │
        ├─ 顾问端「导入」→ fbinBankImport(seedJson) → apiPost 写云端 fhes_fbin_deep_bank (ver:1)
        │       （一次性初始 ingress，见 R-DEC-2 建表/迁移权限）
        ▼
客户端 fetchFbinBankCloud() → cl.database.from('fhes_fbin_deep_bank') 运行时拉取（绝不 bundle）
```

---

## 四、任务分解 T01–T07（按依赖排序）

> 说明：单文件 HTML 工程以「客户端真源 / 顾问端真源 / 外部 seed 资产」为产出单元。各任务均**不修改**任何 HTML 源码（本设计为设计规范，代码实现由工程师按 T 执行）。

| Task | 名称 | 源文件（产出/改动） | 依赖 | 优先级 |
|---|---|---|---|---|
| **T01** | 数据模型与契约 | `fhes-workspace.html`（新增 `FBIN_DEEP_SUBS`/`FBIN_DEEP_DIMS` 常量块）；`fhes-consultant-platform.html`（新增同构常量 + 云表契约注释）；`assets/fbin_deep_bank.seed.json`（schema 约定） | — | P0 |
| **T02** | 深度计分引擎 | `fhes-workspace.html`（`deepSubScores` DP3 / `clientFbinDeepEvidence` DP4 / `loadFbinBankCached`+`fetchFbinBankCloud` DP5） | T01 | P0 |
| **T03** | 客户端双模式 + 深度引擎接入 | `fhes-workspace.html`（`startBSheet`/`submitBSheet` 扩展 `opts.deep` DP6；B01 双入口；落库 `spec:solo_deep`） | T01,T02 | P0 |
| **T04** | 深度分回灌 D1/D2 | `fhes-workspace.html`（`renderL3FbinViewDeep` DP7 接入 L10394；`renderL3BalanceAlert` 深度兜底 DP8 接入 L10522） | T02,T03 | P1 |
| **T05** | 顾问端题库管理视图 | `fhes-consultant-platform.html`（`fbinBankRender`/`Export`/`Import` DP9，复用 QBANK L4498 + B8 写方 L1268，顾问权限门） | T01 | P0 |
| **T06** | 种子题库生成 + 初始入库 | `assets/fbin_deep_bank.seed.json`（136 题终稿，受限词零残留）；顾问端一次性 ingress（DP10） | T01,T05 | P0 |
| **T07** | 资产闸 / 受限词 / 回归门禁 | `family.html` 四副本同步 + md5 一致；`_preflight_local133.js` 阈值为准；`_smoke_compliance.js` 154/154；`bank_version` 灰度 P2（E3） | T01–T06 | P0/P2 |

**依赖关系**：T01 → {T02, T05, T06}；T02 → T03 → T04；T05 → T06 → T07；T03 → T07。与 L4 后门封堵（#74）无代码冲突（分属不同函数/不同端）。

---

## 五、共享铁律（跨端一致，强制）

1. **C0 硬约束**：136 题**永不内联**客户端 bundle。深度题库为「数据」非「代码」：云 `fhes_fbin_deep_bank` 运行时拉取 + 本地导入/导出兜底（`cl.rpc()` 恒不 settle，**禁用**）。
2. **`qs` 形态零新格式**：严格 `{q,t,r,o}`，`t∈{c,t}`、`r∈{0,1}`、`o` 以 `□` 起分隔；`specOpts`(L8897) 可解析；不另立字段、不改分隔符。题→子维映射**只**由 `FBIN_DEEP_SUBS[].qi` 区间决定（零 schema 侵入，严守 PRD A.1）。
3. **计分复刻**：`qScore` 严格复刻 `soloSubScores`(L6965/L6974)：`r:1→(n-1-idx)/(n-1)*100`。
4. **`FBIN_DEEP_SUBS` 同构**：与 `SOLO_SUBS`(L6950)/`WEALTH_SUBS`(L6859) 同构 `{k,n,w,cls,group,qi}`，15 子维覆盖 5 组、权重和=1.0（误差≤1e-6）。**E5**：财富维用独立 `wealth_*` 集，不复用 `WEALTH_SUBS`。
5. **E4 纯洞察**：深度测评落库 `spec:solo_deep` 且**绝不写** `solopreneur`/`businessPain` 解锁证据（L3 解锁已改由 G4 `saveRoleIntent` L10071 触发，见 `submitBSheet` L6848-6850 注释）。
6. **E2 不覆盖基线**：深度视图为「补充洞察」。`renderL3FbinView`(L10490) 原样不动；新增 `renderL3FbinViewDeep`（并列 ⑤·深度）。D2 `renderL3BalanceAlert`(L10516) 仅在普通 `energy_reserve` 缺失时回退深度值。
7. **E6 红线语义不变**：深度 `energy_reserve`（由 `gift_flow/mission_drive/net_trust` 派生）仅作平衡红线兜底，`careOnly` 红线语义不变。
8. **受限词零残留**：题库文案与新增 UI 过 `_smoke_compliance.js`（**BANNED 39 + vocabOld 16 + modsOld 14 = 154 项**）154/154 ALL PASS。BANNED 含：诊断/诊疗/确诊/病灶/病变/炎症/治愈/根治/治好/康复/治病/疾病风险/患病概率/筛查/体检/面诊/辨证/脏腑病变/药/药方/处方/替代药物/治疗/理疗/医治/抗癌/降血压/降血糖/降血脂/根除/缓解病症/改善疾病/病理评估/疾患/病症判断/临床指标/医嘱/医师建议/亚健康诊断；vocabOld 含：调理/修复/症状/亚健康/健康筛查 等。**零残留**。
9. **顾问端为唯一写方**：`apiPost('/api/submit/fhes_fbin_deep_bank', {id, kind:'fbin_deep_bank', map, ver:nextVer, at})`，`ver` 整数单调递增（B8 互锁）。客户端**只读**，缓存键 `wb_fhes_fbin_bank` **非** `_syncPrefix`(`wb_fhes_u_<uid>_`) 前缀 → 不进入 B6 同步域、不自动上传/仲裁（INV-2 隔离）。
10. **资产闸纪律**：仅当引擎代码净增确实无法剥离至 1,473 B 内时才抬闸（`_build.js:147`「剥离尽仍越线再慎抬闸」），且**绝不**为内联 136 题抬闸；抬闸须同步 `_preflight_local133.js:72` 与基线口径（见 R-DEC-1）。
11. **版本四戳互锁**：客户端（L589/L742/L754）+ 顾问端（L500）页脚版本戳一致；部署件四副本（client 3 + personal 1；consultant 3 + personal index）md5 一致；`fhes-data`（`bd0d5f9e…`）不动。

---

## 六、验收映射 A1–A8

| 验收项 | 覆盖任务 | 判定要点 |
|---|---|---|
| **A1** 格式合规 | T01,T03 | 136 题全 `{q,t,r,o}`；`specOpts`(L8897) 可解析；每单选 ≥2 选项 |
| **A2** 映射表同构 | T01 | `FBIN_DEEP_SUBS` 与 `SOLO_SUBS`(L6950) 同构，5 组 15 子维，权重和=1.0（≤1e-6） |
| **A3** 计分映射正确 | T02 | 136 题唯一归属子维；`qScore` 复刻 L6974；子维/四维/总分加权与 `computeSolopreneur`(L6991) 范式一致 |
| **A4** 双模式并存 | T03 | B01/L3 同时提供普通 8 题 + 深度 136 题入口；各自落库 `spec:solo`/`spec:solo_deep`，互不改写 |
| **A5** 导出导入往返一致 | T05,T06 | 导出→编辑→导入，136 题 id/题干/选项/映射零丢失零错位（diff=0）；`bank_version` 单调 |
| **A6** 受限词零残留 | T01,T05,T06,T07 | `_smoke_compliance.js` 154/154 ALL PASS |
| **A7** 资产闸不破 | T03,T07 | `family.html` ≤ 1,552,000 B；**136 题不落 bundle**；四副本同步后 preflight + compliance 全绿 |
| **A8** 雷达可渲染（按 E2） | T04 | 深度分经 `fbinRadarHtml`(L10479) 渲染 4 维雷达，与普通分并存不覆盖；`energy_reserve` 回灌按 E6 执行，缺失回退普通分 |

---

## 七、待确认 / 残留决策点（需主理人裁决）

- **R-DEC-1（P0·资产闸）**：引擎代码净增约 **5.5–7.0 KB**（深度计分 + 云拉取 + 双模式入口 + 深度视图 + bank_version 校验），远超 `family.html` 当前 1,473 B 余量。C0 禁令仅针对「内联 136 题」（绝不内联），但引擎代码本身必须落地。处置二选一：
  - ① 按 `_build.js:147` 纪律抬闸至约 **1,558,000 B**（+6 KB），同步 `_preflight_local133.js:72` 与四副本口径；
  - ② 拆分期：本轮仅做 T01–T04 + T06（客户端双模式+深度引擎+种子，约 4 KB，仍需抬闸 ~+4 KB），**T05 顾问端管理视图推迟至 P1**。
  - 无论如何，136 题永不入 bundle（C0 铁律）。**请主理人裁决抬闸幅度或拆分方案。**

- **R-DEC-2（云表创建/迁移权限）**：`fhes_fbin_deep_bank` 表由谁建、初始 ingress 由顾问端一次性 `apiPost`（DP10）还是运维建表+灌数？**请主理人确认建表/迁移权限归属与初始 ingress 路径。**

- **R-DEC-3（qs 映射零侵入 vs 主理人数据模型示意）**：主理人数据模型示意含 `qs:[{q,t,r,o,dim}]` 的 `dim` 字段；本设计改为「题→子维映射只存于 `FBIN_DEEP_SUBS[].qi` 区间，qs 保持纯 `{q,t,r,o}`」（更严守 PRD A.1「禁止另立字段名」）。若主理人坚持向 qs 注入 `dim`，需确认是否突破 PRD A.1 铁律。**建议维持本设计零侵入方案。**

- **R-DEC-4（灰度 E3）**：`bank_version` 灰度节奏（先内部顾问试用 vs 全量一次性）待裁决；客户端按版本拉取 + 更新提示逻辑已设计（DP5 + `fbinBankVersionCheck`），节奏由主理人定。

- **R-DEC-5（雷达 4 维 vs 5 维）**：D1 深度雷达复用 `fbinRadarHtml`(L10479) 传 **4 维**（天赋/使命/生态位/人脉），财富作独立条展示（与普通 4 维雷达保持一致）。若主理人要求 5 维雷达，需改 `fbinRadarHtml` 调用维度。**默认 4 维 + 财富独立条。**

- **R-DEC-6（离线缓存 P2-2）**：无网时读上次拉取 bank 缓存（`loadFbinBankCached` 兜底）已实现；但「强制刷新拉取」交互与失败态提示细节待定（P2）。

---

## 附：设计结论速览

- **交付物**：`docs/FHES_L3_FBIN深度创业题库_增量设计_V20261029.md`（本文件）+ `docs/FHES_L3_FBIN_class-diagram.mermaid` + `docs/FHES_L3_FBIN_sequence-diagram.mermaid`
- **任务数**：T01–T07（P0×5：T01/T02/T03/T05/T06；P1×1：T04；P0/P2：T07）
- **核心铁律**：C0（136 题不内联）、E1–E6 裁决全收录、受限词 154/154 零残留、顾问端唯一写方 + 客户端只读缓存隔离
- **唯一 P0 阻塞点**：R-DEC-1 资产闸抬闸幅度 / 拆分裁决（其余 R-DEC-2~6 不阻塞实现，按需补充）
- **状态**：增量设计已完成，等待工程师实现（绝不修改任何 HTML 真源）
