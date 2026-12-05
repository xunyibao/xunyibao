# FHES 探微双图（18+36）同页作答 · 权威对账底稿 V1.0

> 唯一实施规格。工程师须完整读完再动码；QA 以本文 §7 为唯一验收判据。
> 落盘时间：2026-11-18　真源基线：`publish-client-v412/fhes-workspace.html` md5 `<TOKEN_REDACTED>` / 1,847,970 B / V5.0.50 / 纯 CRLF。
> 资产闸上限 1,850,000 B，当前余量 **2,030 B**。本轮只改客户端；顾问端、relay、云端零改动、零云写、零部署（部署须主理人另轮显式授权）。

---

## §0 需求与拍板（唯一口径，不得推翻）

### 0.1 主理人原始诉求
上传两张截图后原话：**「我说的是把这两个图在一页里面同时显示出来，不是点了才显示。」**
- 图A：六根体感自查 · 共 18 题（六根各 3 题），标牌为六根正名（头部·意 / 眉眼·眼 / 胸腔·鼻 / 肩背·身 / 腹部·舌 / 双手·耳）。
- 图B：探微初查 · 共 36 题（六区各 6 题），标牌为原名（头部·意 / 眉眼·观 / 胸腔·气 / 肩背·势 / 腹部·本 / 双手·予）。
- 诉求本质：一进探微「身心根基自查」页，**两张人体图同时可见**，不是靠点选切换才出现其中一张。

### 0.2 主理人六项拍板（跨三轮确认，全部锁定）
| # | 拍板项 | 裁定 |
|---|---|---|
| 1 | 摆放布局 | **上下堆叠**（手机电脑都清晰，图保持 420px 宽） |
| 2 | 两图作答 | **两图都可点区作答**（体验一致，不是一图只读） |
| 3 | 答满行为 | **只入档不跳走**（本图显示完成、成绩正式入档、页面不跳、另一图继续答） |
| 4 | 断点续答 | **本轮只保作答+入档，双卷各自 resume 另轮**（见 §8 已知取舍） |
| 5 | 36题前置 | **可直接作答**（两卷地位对等，无"先18后36"门槛） |
| 6 | 部署 | 本轮本地实施+三关验证，**部署另轮授权** |

---

## §1 现状取证（真码，全部 lead 复核）

### 1.1 单图架构根源
- `_twInlineBoot()` L15112-15131：L15117 `var type=(lg&&!tanweiCheckDone(mid))?'tanwei':'liugen'` 单一 type；L15123 一次性构造 quizState；L15129-15130 设 `TW_INLINE='twLightMount'` 后调一次 `renderTanweiLight()`。**一页永远只渲染一张图**。
- `renderTanweiLight()` L14965-14987：16 处读全局；L14966 `el=document.getElementById(TW_INLINE||'quizContent')`，L14984 `el.innerHTML=h` 单节点写；标题 head L14977-14979 由 `_twIsRoot()` 二选一。
- `tanweiBaseBoxHtml()` L15896-15916：L15902 单进度条（twInlineFill/twInlineCount）、L15903 单挂载点 `<div id="twLightMount"></div>`、L15904-15912 完成态重测/结果按钮与"跳过体感自查"按钮。
- 首次挂载链：L8671 / L15882 `twSubSet` / **L17424-17426** `if(cur===0&&twSub===0){_twInlineBoot()}`。

### 1.2 全局状态清单（串写根源，双图必须隔离视图态）
- `quizState`（type / list / answers / current / twView / twZone / twHand / mode / memberId）
- `TW_INLINE`（单值，挂载点 id）、`_twOpenLamp`(L14828)、`_twFocusZk`、`_twRippling`、`_twRippleT`、`ROOTSCAN_MODE`

### 1.3 状态判定 helper 全读单一 type（双图若共享会串）
`_twIsRoot()` L14742（quizState.type==='liugen'）→ `_twTotal()` L14743(18/36)、`_twPerZone()` L14744(3/6)、`_twScale()` L14745、`_twCurList()` L14785、`_twZoneOf()` L14772、`_twNameOf()` L14844、`_twText()` L14747、标题 head L14977。

### 1.4 交互写入链（全部写全局 + 全部调 renderTanweiLight 单节点重画）
`_twZoneTap` L15000-15007、`_twHandTab` L15008、`_twLampTap` L15009、`_twClosePanel` L15010、`_twBackOverview` L15011-15016、`_twLightPick` L15018-15033（L15019 写 answers、L15021 saveQuizResume、L15022 完成判定）、`_twFocusAfter` L14989-14999。

### 1.5 三重串写判定（若不隔离，直接不可上线）
1. **重画覆盖**：任一点区调 renderTanweiLight() 只写 TW_INLINE 单节点 → 另一图被覆盖或变同态。
2. **进度/答案串写**：两图共用 quizState.answers 与 _twDoneN；进度条一起跳、_twNextZone 混算、saveQuizResume 传混合态。
3. **焦点串**：_twOpenLamp/_twFocusZk/_twRippleT 全局共享，一图开面板/涟漪另一图跟着动。

### 1.6 门禁硬约束（_preflight_local133.js，逐一守住）
- L72 资产闸 `Buffer.byteLength(deploy,'utf8') <= 1850000`（文案误写 1,750,000，以代码为准）。
- L94 `aspect-ratio:720/1051`；L95 灯位 `width:48px;height:48px;min-width:48px;min-height:48px`；L96 标牌 `min-width:56px;min-height:52px`；L97 `@media(prefers-reduced-motion:reduce)`；L98 `html+=_twBackToLightHtml()` 唯一；L108-111 18/36 门槛；L113 `_twNormScore` 恒等。
- **L114-121：35 个函数各 `function X(` 词频必须 ===1**——不许复制函数定义，只能单定义+参数化/新名包装。
- L229 顾问端不得出现 `function renderTanweiLight(`（本轮顾问端零改动，天然守住）。
- `_smoke_v464_rootscan.js`：D1/D2/D3 断言 `calls.render===1`（L172/199/227）——**保持 `_twInlineBoot()` 本体不动**即可守住；新增 D4 断言双 boot（见 §7）。

### 1.7 写档链取证（答满路径，补齐方案缺口）
- `finishQuiz()` L12909-12974 按 type 分派，tanwei→finishTanwei(L12912)、liugen→finishLiugen(L12916)，分派后直接 return，不进通用写档段；自身无跳转。
- `finishLiugen()` L13063-13088：纯写档 L13064-13076（L13067 `save(liugenKey(mid),lg)`，字段 ans=数字 key 0-17；_twArcPush/famLog/pushArchive/syncTrendCenter 云推）；**跳转点在 L13080-13084 `if(ROOTSCAN_MODE&&!quizState.retest){…startQuiz('tanwei');return}`**；显示 L13085-13087。
- `finishTanwei()` L14302-14356：纯写档 L14316-14353（L14345 `save(tanweiKey(mid),tw)`，字段 answers=TWHAxxx 字符串 key、done:true、total）；**内部无任何跳转**；显示 L14348/14354-14355。
- `showStepResult(k)` L17430-17443：liugen→L17439 `memberLiugen(mid)`→renderLiugenResult；tanwei→L17440 `memberTanwei(mid)`→startTanweiCheck。**唯一 quizState 依赖是 memberId，不读 type** → A 卷完成、当前 type 已切 tanwei 时调 showStepResult('liugen') 仍能正确显示 A 卷结果 ✓。
- `_twInlineFinish()` L15170-15175：L15171 清 TW_INLINE、L15172 清 mount、**L15173 `ROOTSCAN_MODE=true`（触发跳走开关）**、L15174 finishQuiz()。
- `saveQuizResume()` L9465-9470：单用户单键 `PREFIX+'u_'+u.id+'_quiz_resume'`、单 answers；`resumeQuiz()` L9473-9490 靠 `startQuiz(r.type)` 重建 quizState 后整体回填单份 answers → **双卷 resume 结构性冲突**（见 §8）。

---

## §2 选型：方案 C（共享 answers + 双视图上下文 + 捕获阶段事件委托）

### 2.1 为什么选 C（不选方案A全参数化）
| 维度 | 方案A（25 helper 全参数化） | **方案C（推荐）** |
|---|---|---|
| 35 函数唯一性 | 加参数不违约，但 smoke D 组 `sliceFn` 直接 eval 函数签名全崩 | **35 个函数定义零改动，全过** |
| smoke D1/D2/D3 | 需改写 `calls.render` 断言 | **本体不动，断言无需改** |
| 字节 | +800~1500B（逼近余量） | 可控（见 §6） |
| 回归风险 | 高（签名波及 finish 链） | 中低（隐患逐项封堵 §3） |

### 2.2 C 的核心洞察
1. **答案可共享一份**：`_twKeyAt(q,i)` L14751——18题返回数字索引 `i`(0-17)，36题返回 `q.id`(TWHAxxx 字符串)，JS 对象数字 key 转字符串 '0'..'17' 与 'TWHAxxx' 零碰撞 → 一份 `quizState.answers` 装两卷答案，`saveQuizResume()` 一次存齐。
2. **视图态必须双份**：type/list/twView/twZone/twHand/openLamp/focus 各自独立（一份 type 不可能同时是 18 和 36）。
3. **事件来源识别有时序保证**：document 上 capture=true 监听，捕获阶段必先于目标阶段内联 onclick；SWITCH 完再让内联函数读到正确全局。
4. **单定义多挂载**：renderTanweiLight 只写 TW_INLINE 指向的 mount，另一 mount DOM 天然不被覆盖。

---

## §3 精确改动清单（按序 R1–R11）

> 所有 JS 改动在单文件 inline script 内。超长行（CSS 第16行 71,207 字符，版本 changelog L576）**必须用 Node Buffer/字符串精确替换 + 唯一命中断言，禁用 Edit 工具跨行替换**。每处改前核对唯一命中，改后纯 CRLF 取证。

### R1｜双上下文与切换器 —— 插在 L14832 `var TW_INLINE=''` 之后
```
var TW_DUAL=false,TW_ACTIVE='a';
var TW_CX={a:{mount:'twLightMount',type:'liugen',view:'',zone:'',hand:'',lamp:-1,focus:'',done:false},
           b:{mount:'twLightMount36',type:'tanwei',view:'',zone:'',hand:'',lamp:-1,focus:'',done:false}};
function TW_SWITCH(to){
  if(!TW_DUAL||!TW_CX[to]||to===TW_ACTIVE)return;
  var c=TW_CX[TW_ACTIVE];
  c.view=quizState.twView||'';c.zone=quizState.twZone||'';c.hand=quizState.twHand||'';
  c.lamp=_twOpenLamp;c.focus=_twFocusZk;
  var n=TW_CX[to];TW_ACTIVE=to;
  quizState.type=n.type;quizState.list=n.type==='liugen'?LIUGEN_TEST:tanweiPickOf(quizState.memberId||'me');
  quizState.twView=n.view;quizState.twZone=n.zone;quizState.twHand=n.hand;
  _twOpenLamp=n.lamp;_twFocusZk=n.focus;TW_INLINE=n.mount;
}
```
`quizState.answers` 刻意不切（共享一份，§2.2）。

### R2｜捕获阶段事件委托 —— 具名函数 `_twCxDeleg`，在 R9 双 boot 内注册一次
```
function _twCxDeleg(e){
  var m=e.target&&e.target.closest?e.target.closest('[data-cx]'):null;
  if(!m)return;var k=m.getAttribute('data-cx');
  if(k&&TW_CX[k]&&k!==TW_ACTIVE)TW_SWITCH(k);
}
```
注册：`document.addEventListener('click',_twCxDeleg,true);`（capture=true）。两 mount 各带 `data-cx="a"/"b"`。

### R3｜双挂载点 + 双进度条 —— 改 `tanweiBaseBoxHtml()` L15902-15903
L15902 单进度条、L15903 单 mount 改为（保留 twInlineFill/twInlineCount 给 A，新增 36 一套）：
```
h+='<div class="quiz-progress"><div class="bar"><div class="fill" id="twInlineFill" style="width:0%"></div></div><div class="count" id="twInlineCount">0/18</div></div>';
h+='<div id="twLightMount" data-cx="a"></div>';
h+='<div class="quiz-progress"><div class="bar"><div class="fill" id="twFill36" style="width:0%"></div></div><div class="count" id="twCount36">0/36</div></div>';
h+='<div id="twLightMount36" data-cx="b"></div>';
```
- **分节标题按字节预算决定**：优先不加独立标题（省字节），两图各自 head（renderTanweiLight L14977-14979 已含"六根体感自查·18题"/"探微初查·36题"）自然区分。若余量充足可在两 mount 间加小标题。
- CSS：`aspect-ratio:720/1051`(L94)、灯位48px(L95)、标牌56×52(L96) 全部不动；两图默认上下堆叠，无需媒体查询。

### R4｜进度条按活动上下文写 —— 改 `renderTanweiLight()` L14972
```
if(TW_DUAL){
  var _f2=document.getElementById(TW_ACTIVE==='b'?'twFill36':'twInlineFill');
  var _c2=document.getElementById(TW_ACTIVE==='b'?'twCount36':'twInlineCount');
  if(_f2)_f2.style.width=(done/tt*100)+'%';if(_c2)_c2.textContent=done+'/'+tt;
}else{
  var _f2=document.getElementById('twInlineFill');if(_f2)_f2.style.width=(done/tt*100)+'%';
  var _c2=document.getElementById('twInlineCount');if(_c2)_c2.textContent=done+'/'+tt;
}
```
L14966 `el=getElementById(TW_INLINE||'quizContent')` 不变（SWITCH 已指对 mount）。

### R5｜完成态本地化（配合 R11 写档）—— 在 `renderTanweiLight()` L14968 之后加
```
if(TW_DUAL&&TW_CX[TW_ACTIVE].done){el.innerHTML=_twDonePanelHtml(quizState.type,quizState.memberId||'me',_twDoneN(),_twTotal());return;}
```
放在守卫之后、进度计算之前；避免与 innerHTML 覆盖打架。

### R6｜重测归类 —— 改 `_twRetestGo()` L15167
`TW_INLINE='twLightMount'` 改为：
```
var k=(t==='liugen')?'a':'b';
if(TW_DUAL){TW_ACTIVE=k;TW_INLINE=TW_CX[k].mount;TW_CX[k].done=false;_twDoneN();}else TW_INLINE='twLightMount';
```
注：重测按 type 归到 a/b 上下文并清 done，只重画该 mount。若重测清空答案的实现在别处（如 _twRetestStart 已清对应 key），以真码为准，确保只清本卷 key。

### R7｜跳过流程兼容 —— 改 `skipLiugenToTanwei()` L9576
`if(TW_INLINE==='twLightMount'){` → `if(TW_DUAL||TW_INLINE==='twLightMount'){`
双图模式下点"跳过"不再 `startQuiz('tanwei')` 跳走。

### R8｜ripple 异步回调绑定来源图 —— 改 `_twLightPick()` L15018 与 L15030-15032
L15018 函数开头加 `var _ripCx=TW_ACTIVE;`；L15030 回调内首行加 `if(TW_DUAL)TW_SWITCH(_ripCx);`
防止 1200ms 内用户点了另一张图导致回调用错上下文重画。

### R9｜双图 boot 包装器 —— 插在 `_twInlineBoot()` L15131 之后，L17426 改调它
```
function _twInlineBootDual(){
  TW_DUAL=true;_twRippleCancel();
  var mid=quizState.memberId||'me',ans={};
  try{var lg=memberLiugen(mid);if(lg&&lg.ans)ans=JSON.parse(JSON.stringify(lg.ans))}catch(e){}
  try{var tw=memberTanwei(mid);if(tw&&tw.answers)for(var k in tw.answers)ans[k]=tw.answers[k]}catch(e){}
  quizState.answers=ans;
  document.addEventListener('click',_twCxDeleg,true);
  TW_ACTIVE='a';TW_INLINE='twLightMount';quizState.type='liugen';quizState.list=LIUGEN_TEST;
  TW_CX.a.done=_twDoneN()>=_twTotal();renderTanweiLight();
  TW_ACTIVE='b';TW_INLINE='twLightMount36';quizState.type='tanwei';quizState.list=tanweiPickOf(mid);
  TW_CX.b.done=_twDoneN()>=_twTotal();renderTanweiLight();
}
```
- 事件监听注册**只一次**：函数开头 `if(!TW_DUAL){…addEventListener…}` 判重，或依赖 renderQuizSteps 每次重建 mount 但 document 监听不重复注册。工程师须确保多次 `_twInlineBootDual()` 调用不重复注册监听器。
- **36题可直接作答**（拍板5）：b 上下文不做 `tanweiCheckDone` 门槛。
- L17426 `try{_twInlineBoot()}` → `try{_twInlineBootDual()}`；**`_twInlineBoot()` 本体一字不动**（守 smoke D 组）。

### R10｜答满只入档不跳走 —— 新增 `_twDualDone()` + 改 L15022
新增（可放 R1 附近）：
```
function _twDualDone(){
  var isRoot=(quizState.type==='liugen'),_s=ROOTSCAN_MODE;
  ROOTSCAN_MODE=false;
  try{isRoot?finishLiugen():finishTanwei()}finally{ROOTSCAN_MODE=_s}
}
```
L15022 原 `if(_twDoneN()>=_twTotal()){_twOpenLamp=-1;if(TW_INLINE){_twInlineFinish();return}finishQuiz();return}`
改为：
```
if(_twDoneN()>=_twTotal()){_twOpenLamp=-1;if(TW_INLINE){if(TW_DUAL)_twDualDone();else _twInlineFinish();return}finishQuiz();return}
```
- 复用 finishLiugen(L13067 save)/finishTanwei(L14345 save) 写档与结果渲染，ROOTSCAN_MODE 临时 false 屏蔽 L13082 跳走。
- 非双图路径（TW_DUAL=false）行为完全不变。
- 完成后 TW_CX[TW_ACTIVE].done 需置 true：在 `_twDualDone()` 末尾加 `if(TW_DUAL)TW_CX[TW_ACTIVE].done=true;`。

### R11｜四戳升 V5.0.51
L358 `FHES 客户端 V5.0.50`、L564 `version: 'V5.0.50'`、L7593 `version:'V5.0.50'` → V5.0.51；L576 `FHES_CHANGELOG` 串首加一条 **≤70 汉字**的 V5.0.51 条目。
- 历史 changelog 中"升 V5.0.50"等字样是历史记录，**保留**；"旧戳零残留"仅指三个版本号戳（L358/564/7593）。
- 7 条 HTML 路径字节全等：包根 `fhes-workspace.html`、`publish-client/`、`publish-client-v412/`、`publish-personal/index.html`、`publish-personal/family.html`、`web-client/family.html`、第7条旧深链 `publish-personal/fhes-workspace.html`。同步只用 `cp -p`，**禁跑 `_sync_all92.js`**。

---

## §4 负面清单（严禁）
1. 不复制 `renderTanweiLight`/`_twMapOverview`/`_twZoneView`/`_twLightPick` 等 35 个函数任一定义（门禁 L114-121 转红）。
2. 不改 `_twInlineBoot()` 本体（smoke D 组 `calls.render===1`）。
3. 不改 `aspect-ratio:720/1051`、灯位 48px、标牌 56×52、prefers-reduced-motion、18/36 门槛字面串。
4. 不改 `fhes-data.28a5157fbb2c.js`（冻结 `bd0d5f9e`/353,088B）、不改外置 rx-shelf 内容（除非 §6 字节不够且走审批）。
5. 不动顾问端 3 副本 / 6 锁、relay server.js、云端任何数据。
6. 不跑 `_sync_all92.js`、`_rebuild_cons_p202.js`、任何部署工具。
7. 双图模式下答满**不**触发 startQuiz/switchTab/location 跳转。
8. 不引入 `color:#94A3B8`（用 `var(--color-text-subtle)`）。

---

## §5 串写风险逐项封堵（§1.5 四问）
| 风险 | 封堵 |
|---|---|
| 重画覆盖 | SWITCH 把 TW_INLINE 指向来源图（R1+R2）；另一 mount 从不被本次 render 触碰 |
| 进度/答案串写 | 答案共享但 key 空间隔离（数字 vs TWHA）；切 type 后 _twDoneN 只数本卷；进度条按 TW_ACTIVE 选 id（R4） |
| 焦点串 | SWITCH 存取 view/zone/hand/lamp/focus（R1）；render 后 L14986 清 _twFocusZk；ripple 闭包绑定来源图（R8） |
| 完成态/重测 | R10 不跳走只入档+本图完成态；R6 重测按 type 归 a/b 并清 done，只重画该 mount |
| 跳过流程 | R7 加 `TW_DUAL||` 前缀 |
| 异步 ripple 跨图 | R8 闭包捕获 _ripCx，回调首行 SWITCH 回来源图 |
| boot 覆盖/双卷答案 | R9 双 boot 分别渲染两 mount，合并历史答案（数字 key + TWHA key 共存） |
| 双卷 resume 冲突 | **本轮不解决**（拍板4），见 §8 |

---

## §6 字节预算与压缩（余量 2,030 B）
| 项 | 估算 |
|---|---|
| R1 TW_CX+TW_SWITCH | ~420 B |
| R2+R9 委托具名函数+双boot(含答案合并) | ~560 B |
| R3 双mount+双进度条 | ~330 B（未含独立分节标题，已省 ~80B） |
| R4/R5/R6/R7/R8 进度/完成态/重测/跳过/ripple | ~410 B |
| R10 _twDualDone+改动点 | ~300 B |
| R11 四戳+changelog(≤70汉字) | ~230 B |
| **合计** | **~2,250 B（超余量 ~220 B）** |

**强制压缩顺序（工程师执行）**：
1. changelog V5.0.51 条目压到 ≤50 汉字（省 ~60 B）。
2. R1 TW_SWITCH 精简（如合并 `c.view/zone/hand` 赋值、去掉冗余判空），目标省 ~80 B。
3. R9 双 boot 两段渲染抽成一个 2 行循环（a/b 两次），目标省 ~100 B。
4. 以上仍不够时：L15911 跳过提示长文案（约130汉字≈390B）外置到 rx-shelf——**⚠️ 只有同时删除 workspace 内原文案并改为从 rx-shelf 读取才减字节**，单纯追加不减；且引入跨脚本时序风险，仅在 1-3 不够时用，须报 lead 审批。
- **硬闸**：改后字节必须 ≤1,850,000 B；若所有压缩用尽仍超，停下报 lead，不得擅自砍功能。

---

## §7 验收判据（QA 唯一依据，真浏览器 + 静态 + 变异）

### 7.1 真浏览器（V1–V10）
- **V1 双图同现**：探微→身心根基自查，`#twLightMount` 与 `#twLightMount36` 同时存在、各含 `.twl-stage` SVG，标牌各 6 个。
- **V2 题量/标题隔离**：A 图 head 含"18 题"、标牌六根正名（意/眼/鼻/身/舌/耳）；B 图 head 含"36 题"、标牌原名（意/观/气/势/本/予）。
- **V3 视图独立**：点 A"头部·意"→A 进放大区，B 仍在总览（含 6 `.twl-board`、无 `.twl-lamp`）；反向再验。
- **V4 答案不串**：A 头部第1盏选5分→`answers[0]===5` 且 TWHA key 无变化；B 头部第1盏选3分→`answers['TWHAxxx']===3` 且 `answers[0]` 仍5。
- **V5 进度条独立**：A 答1盏→`twInlineCount`=1/18、`twCount36`=0/36；B 答1盏→`twCount36`=1/36、`twInlineCount` 不变。
- **V6 面板焦点不串**：A 开面板焦点在 A 的 `.twl-sh-opt`；切 B 点区焦点在 B，A 面板 innerHTML 快照未被改写。
- **V7 完成态本地化+入档不跳**：A 答满18→A mount 显示完成面板、页面不跳、B 图仍在、`liugenKey(mid)` 已存 ans；B 答满36→B mount 完成、`tanweiKey(mid)` 已存 done:true。**URL/tab 不变**。
- **V8 重测隔离**：点"重测六根体感"→仅 A 回作答态、answers 数字 key 清空，B 的 TWHA key 仍在、`twCount36` 不变。
- **V9 ripple 跨图**：A 触发 ripple 后 200ms 内点 B 某区，等 1200ms→回 B 总览，A 未被错误重画。
- **V10 门禁+副本**：`_preflight_local133.js` 35 函数唯一全绿；`_smoke_v464_rootscan.js` D1-D3 全绿 + 新增 D4（`TW_DUAL=true` 调 `_twInlineBootDual()`，`calls.render===2`、`TW_CX.a.type==='liugen'`、`TW_CX.b.type==='tanwei'`、两 mount innerHTML 非空）；7 路径 md5 全等、纯 CRLF、字节 ≤1,850,000。

### 7.2 静态/结构
- 四戳 V5.0.51 命中（L358/564/7593+changelog）、三个旧版本号戳零残留（历史 changelog 条目不算）。
- 7 条 HTML 路径 md5+字节全等；CR=LF+1、loneLF=0、末字节 0x0D。
- 新增函数名为新名字（`TW_SWITCH`/`_twCxDeleg`/`_twInlineBootDual`/`_twDualDone`），不撞 35 清单。
- 36题可直接作答：b 上下文无 `tanweiCheckDone` 门槛。

### 7.3 变异测试（真红，零假绿）
- M1 去掉 R2 事件委托 → V3/V4 应真红（点击串图）。
- M2 R9 只渲染一个 mount → V1 真红。
- M3 R10 去掉 ROOTSCAN_MODE 屏蔽 → V7 真红（跳走冲掉 B 图）。
- M4 R4 进度条写死单 id → V5 真红。
- 基线全绿 + 4 变异全真红才判 PASS。

---

## §8 已知取舍（明确登记，勿当缺陷）
1. **双卷断点续答（拍板4）**：本轮不做。现状 `saveQuizResume`（L9465-9470）单键单 answers，`resumeQuiz`（L9486）靠 startQuiz(type) 重建只恢复一卷。本轮保证：两图同页可作答、答满入档、可查看结果、刷新后**已入档的完成卷**会随 memberLiugen/memberTanwei 正确重新判 done；但"两卷各自未答完的进度"刷新后不保证分别恢复。下一轮立项：为每卷独立 resume 键。
2. **showStepResult('tanwei') 隐患**：走 startTanweiCheck() 会重算并回写 tanweiKey，非直接渲染已存 row；且 memberTanwei 无本地 load 兜底，未登录/未同步时可能显示"暂无"。本轮沿用现状，不改（非本需求引入）。
3. **changelog 双 V5.0.48 历史条目**：文案冗余，历史记录保留不动。

---

## §9 拍板记录
| 轮次 | 拍板 |
|---|---|
| 第1轮 | 上下堆叠 / 两图都可点区作答 |
| 第2轮 | 只入档不跳走 / 本轮只保作答+入档续答另轮 / 36题可直接作答 |
| 部署 | 本轮不部署，另轮授权 |

---

**流程闸口**：底稿定稿（本文）→ 备份改前真源 `_work_tanwei2/baseline_before.html` → 工程师实施（只改真源 + 7 副本 cp）→ lead 复核 → 独立 QA（§7）→ 三关全过报主理人请求部署授权 → 授权后部署 6QA9X + 4 URL 逐字节线上取证。
