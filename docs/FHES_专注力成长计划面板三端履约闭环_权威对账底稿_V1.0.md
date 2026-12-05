# FHES 专注力成长计划面板 · 三端履约闭环 权威对账底稿 V1.0

> 代号：PERSVC3｜日期：2026-11-18｜状态：**已定稿 · 工程师唯一实施规格**
> 主理人原始诉求：客户激活「专注力成长计划」后面板结构不满意——①小铃铛弹开后关不掉；②产品每步该由什么角色做没写清楚；③"家庭训练方案"看不到具体内容、来自顾问端？④"成长指标定期状态回顾"没有链接、看不到结构化回顾内容。要求先解决本产品，再逐一推广其他产品。

## §0 三项主理人拍板（已定 · 不得推翻 · 不得作为开放问题下传）

| # | 决策点 | 拍板结果 |
|---|---|---|
| 1 | 「家庭训练方案」「成长指标定期状态回顾」数据从哪来 | **三端联动造真内容**：顾问端新增录入 UI + 上云写入链，客户端读真正文展示。不采用"标注占位"或"本地自动生成" |
| 2 | 面板改动范围（数据驱动，一处渲染 10 项） | **通用框架 + 只配专注力**：渲染框架一次改好（角色/做题链接/内容入口通用化），只给 child_focus 填数据，其余 9 项产品行为与视觉零变化 |
| 3 | 小铃铛关闭缺陷 | **本轮一起修**（3 处叠加根因） |

## §1 基线指纹（改前 · 已备份可回滚）

| 资产 | md5 | 字节 | 备注 |
|---|---|---|---|
| 客户端真源 `publish-client-v412/fhes-workspace.html` | `<TOKEN_REDACTED>` | 1,849,989 | V5.0.51，纯 CRLF，7 条 HTML 路径字节全等 |
| 顾问端真源 `src/consultant/app.js` | `<TOKEN_REDACTED>` | 913,916 | 3 副本 + 6 锁 |
| relay `fhes-relay-svc/server.js` | `<TOKEN_REDACTED>` | 92,318 | RELAY_VERSION 1.1.9，**本轮零改动** |
| 外置 `fhes-rx-shelf.7c4e1a9b3f2d.js` | `<TOKEN_REDACTED>` | 90,308 | 追加数据块，文件名不变 |
| 外置 `fhes-data.28a5157fbb2c.js` | `<TOKEN_REDACTED>` | 353,088 | **禁改铁律资产** |

改前备份（ lead 已建）：`_work_persvc3/baseline_before_persvc3.html` / `..._app.js` / `..._rx.js` / `..._server.js`，指纹与上表逐一吻合。

资产闸：上限 **1,850,000 B**（`_verify_webclient_slot.js:40` MAX_BYTES；`_preflight_local133.js:65/72`），当前余量 **11 B**。

## §2 只读取证结论（四路并行 · lead 已逐条复核真码）

### §2.1 面板机制（客户端 L10909–10929）
- 函数族 5 个各唯一：`persvcHasPaid`@10911、`svcOwned`@10912、`persvcStep`@10913、`persvcInfo`@10914、`renderPersvcPanel`@10915-10929。
- 产品库外置 `fhes-data:598`：`{cat:'child_focus',audience:'child',name:'专注力成长计划',price:'¥980+',deliver:['专注力与精神状态评估','家庭训练方案','成长指标定期状态回顾'],items:8,...}`，受 `_verify_webclient_slot.js:43` FROZEN md5 锁定 → **deliver 文案与 items 一律不改**。
- L10923 `var d=p.deliver||[],r=load(P+c)||{},st=r.steps||[]`；状态键 `wb_fhes_u_<entNid()>_persvc_<cat>`；L10925 完成按钮 `persvcStep(c,j)`；查报告 `openHomeReport()`@5501。
- L10921 `rl=RPT_STAGES.map(...).join('/')`，`RPT_STAGES`@19341 = 探微/问道/日新，**纯文本不可点**（客户投诉④的"链接在哪"属实）。
- `persvcStep`@10913 只写 `steps[i]=1`+toast+`w3dlvSet` 上云，**无任何内容**。
- **面板无"执行角色"字段**，只有 `AU={self:'本人',child:'孩子',elder:'长辈',family:'全家'}`@10921 受众分组标签；无题目链接/方案内容/回顾内容字段。
- **数据驱动**：L10922 `var ps=window.PRODUCTS||[]` + `for(var i=0;i<ps.length;i++)`，一处渲染 10 项。

### §2.2 交付物数据链（三端）
- 顾问端服务交付 tab 注册 `paidsvc.tabs`= station/practice/delivery @app.js:623；渲染 `renderDeliverables()`@3701-3725；白名单 `DLV_SUBS`@3671（weekly/brief/meeting/gift）。
- 现有写入 `consDlvConfirm()`@3683-3700：只置 `receipt[t]='已交付'`+`receiptAt[t]`，POST `/api/submit/dlv_<cid>`。
- **专注力专属交付物真实现状**：app.js:3588 `child_focus:['专注力与精神状态评估','家庭训练方案','成长指标定期状态回顾']` 是能量站服务台「③交付与续费」静态勾选清单 CONS_DELIVER；`stPlanHtml()`@4009-4022 渲染 checkbox，`stToggleDeliver()`@4025-4032 **仅存布尔 `sv.prog[i]`**，无正文、无 cid 级云写入。
- 顾问端可读字段 `txt=r.report||r.summary||r.period||(r.minutes&&r.minutes.summary)||JSON.stringify(r)`@3717-3718，截前 320 字。
- relay：`POST /api/submit/<id>`@server.js:820-821 通用 `merge+pUpsert`（lead 复核确认，接受任意 id）；`GET /api/submit/<id>`@765-770 投影 `{opinion,status,publishedAt,report,reportToken}`；`/api/all`@677-684 五集合白名单投影含 submits 全量。
- relay 鉴权：`verifyUserSession`@484-500 双云（lrDReX 优先 + 6QA9X 兜底）；`READ_TOKEN_REQUIRED` 默认 false（匿名可读）。客户端 `apiGet`@19046-19049 带 `x-fhes-user-token`。
- 本地已有真正文（通用三类，非专注力专属）：weekly@23613、brief@23740-23763、meeting@23962-23974，键族 `w3dlvKey`@10868 = `wb_fhes_u_<nid>_<type>_...`，随 selfData 上云。
- **结论**：三类通用成果有正文但面板未接；专注力两步无正文数据 → 需造内容写入链（本轮任务）。

### §2.3 测评入口
- `startQuiz(type)`@12679-12737 统一入口；一键跳测评现成范式 `quizCTA()`@5872-5875 = `onclick="switchTab('quiz');startQuiz('<type>')"`。
- 专注力步骤1 = **S24 孩子24题**：`childS24Gate`@15408 判据 `bank==='kid_s24'&&questionCount===24`；`bookProduct`@17711 强制该闸；`startQuiz('child')`@12696 走 `resolveChildSubject`→`kidList`(24题)@12718、`childS24Ready`@15407 兜底。**链路闭合、不会空题**。

### §2.4 资产闸与门禁
- changelog 单行定义 @L576（14,817B含行），**无渲染引用**。实测：head（V5.0.51…V5.0.25）约 7,920B；tail（从 `V5.0.24 ① fid 家庭数据模型落地…` 到串尾）约 **6,875B**。⚠️ 架构 brief 曾写"V5.0.24 单段 6,875B"，实为"V5.0.24 及其之前所有旧段"的合计——以外置 tail 为准。
- PERSVC 门禁锚点 `_preflight_local133.js:175-193`：5 函数族唯一；`PERSVC_DLV_CAT` 逐字；四戳；AC-24 三锚点；persvcHasPaid 函数体禁含 reportUnlocked/localTestPlan/syncReport；`if(s&&entHas('book',c))return true;`；`var ps=window.PRODUCTS||[]`；`for(var i=0;i<ps.length;i++)`；`+'_persvc_'`。
- 通知弹窗**无客户端门禁断言**（openNotifCenter/closeNotifCenter/notifCenter/notifBell 自由改）。
- `_smoke_v464_rootscan.js` 无 PERSVC 断言，但探微 33 函数族唯一、WY_POOL 字典化、十死函数零复活属全局门禁 → 新函数名不得重名/不得复活死函数。
- fhes-data FROZEN md5 `bd0d5f9e…`；rx-shelf 无硬编码内容 md5（槽位间一致即可），改后全槽位 `cp -p` 同步。

## §3 地基论证：cid == entNid() == relay u.id（三端联动成立的前提）

逐环实测（架构师 lead 复核）：
1. 客户端 `entNid()`@10865 = `cloudUid()||curUser().id`；`cloudUid()`@1033 = `qtAcctState().uid||curUser().uid`。
2. `pushSelfCloud()`@19615-19631 用 `apiPost('/api/user/'+_nid, body)`，`_nid=cloudUid()||u.id`；relay `POST /api/user/<uid>`@791-818 写 `DB.users[_uid]` → **relay users key 就是客户端 entNid()**。
3. 顾问端 `accountId=u.id`@7219/7225/7260，`u` 来自 relay `/api/users`（db.users）；交付镜像 `consDlvUpsert(u.id,…)`@7246/7276。
4. 现有三端成果通道今天就在跑通：`pickSelfDeliverables()`@1002-1013 正则解析 `u.selfData.data` 中 `wb_fhes_u_<nid>_(weekly|brief|meeting)_*`，而客户端写键用 `entNid()` → 唯一解释即三者同值。

→ **本轮数据模型一律用 `cid` 作关联键，客户端用 `entNid()` 拼键即可命中；无需映射表、无需 uid 转换。**

## §4 数据模型（三端共用 · 唯一契约）

### §4.1 存储决策
**统一走 relay `db.submits['psvc_<cid>']`，一条记录容纳 plan/review 两类内容。**

- 顾问写：`POST /api/submit/psvc_<cid>`（复用 relay L820-821，**relay 零改动**）。
- relay 存：`DB.submits['psvc_'+cid]`，自动进 `/api/all` submits 投影。
- 客户端读：`apiGet('/api/submit/psvc_'+entNid())` 取 `report` → JSON 解析；或 `/api/all` 的 `db.submits['psvc_'+entNid()]`。
- **禁写 users.selfData**：`pushSelfCloud()`@19627-19631 用 `arbitratePush` 全量覆盖，顾问写入会被客户下次 push 冲掉；且 `consDlvConfirm()`@3694 每次重写 `snap.deliverables`，语义冲突。
- **不用 dlv_<cid>**：已被 delivery_receipt 占用（app.js:3676 `k.indexOf('dlv_')`），混入正文污染回执解析。新键 `psvc_` 与 dlv_ 回执、与三类成果 selfData 键完全不冲突。

### §4.2 记录结构
```
Key: DB.submits['psvc_' + cid]
{
  id:'psvc_'+cid,
  kind:'persvc_content',
  cat:'child_focus',
  cid: cid,                    // = 顾问 accountId = 客户端 entNid() = relay u.id
  by:<顾问名>, at:<ms>, ver:<ms 最后更新>,
  steps:{
    plan:  {title:'家庭训练方案',         body:'<正文>', at, by, ver},
    review:{title:'成长指标定期状态回顾', body:'<正文>', at, by, ver}
  },
  report: JSON.stringify({kind:'persvc_content',cat:'child_focus',cid,steps})  // 必须冗余：GET /submit 只投影 report
}
```
客户端最小可读字段：`{cat,cid,by,at,ver,steps:{plan:{title,body,at,by},review:{title,body,at,by}}}`。

## §5 改造清单（R1–R6）

### R1 · 资产闸腾挪 + 四戳升版（客户端 + rx-shelf）
- L576 changelog 改写为 `var FHES_CHANGELOG='V5.0.52 …[head: V5.0.52 新条目 + V5.0.51..V5.0.25]…';`，tail 6,875B 外置。
- rx-shelf 文件尾（`var FHES_BUY_TIP=…;` 之后）追加 `window.FHES_CHANGELOG_ARCHIVE='V5.0.24 …[tail]';`，**文件名不变**。
- 四戳 L358 / L564 / L7593 / L576 升 V5.0.52；门禁 `_preflight_local133.js V5.0.52`。
- 净预算：6,875 + 11 = 6,886B 可用；新增约 2.5–3.1KB，余 ~3.8KB。

### R2 · 客户端读取链（新增 3 函数）
- `persvcContentLoad(c)`：异步 `apiGet('/api/submit/psvc_'+entNid())` → 校验 `kind/cid/cat` → 写本地缓存 `wb_fhes_u_<nid>_persvc_content_child_focus`（用 `w3dlvSet` 触发随 selfData 上云）→ `renderPersvcPanel(1)`。
- `persvcContentGet(c)`：同步读缓存，校验 cid/cat，返回 rec 或 null。
- `persvcContentOpen(c,which)`：`modal('<b>'+title+'</b><div>'+escHtml(body)+'</div><div>'+at+' · '+by+'</div>')`（复用现有 `modal()`，正文必须 `escHtml` 防 XSS）。
- 降级：未登录显示"请先登录"；无记录/坏 JSON/cid 不符 → 灰字"顾问尚未录入"，不渲染按钮不报错；网络失败静默保留缓存；全程 `try/catch` 不崩面板。
- ⚠️ 新增函数体不得写入 `persvcHasPaid`（门禁 L185），不得与既有函数重名、不得复活死函数。

### R3 · 通用渲染框架（L10923-10925 for j 分支）
- 新增内嵌常量（紧邻 `PERSVC_DLV_CAT`@10910）：
  ```
  var CAT_STEP_META={
    child_focus:{
      0:{role:'孩子',quiz:'child',quizTxt:'去做专注力自查（S24）'},
      1:{role:'顾问',content:'plan'},
      2:{role:'顾问',content:'review'}
    }
  };
  ```
  放 HTML 内嵌不放 rx-shelf（同步读取可靠、rx-shelf 异步脚本时序不定）；只配 child_focus，其余 9 项无表项 → 零变化。
- for j 渲染：先 `var meta=(CAT_STEP_META[c]||{})[j]`；无 meta → 输出串与现 L10925 **逐字节一致**；有 meta → 追加角色标注 `<span class="pr-role">· 执行：孩子/顾问</span>`、做题按钮（step0，`switchTab('quiz');startQuiz('child')`）、内容入口按钮（step1/2，有正文→"查看方案/查看回顾"，无→灰字"顾问尚未录入"）。
- L10916-10922 外层（开关/汇总/AU 分组/`ps=window.PRODUCTS`/遍历）**逐字不动**；`persvcStep`/`openHomeReport`/`rl` 文本全保留。
- 门禁逐字保留：`var ps=window.PRODUCTS||[]`、`for(var i=0;i<ps.length;i++)`、`+'_persvc_'`、`PERSVC_DLV_CAT`。

### R4 · 铃铛修复（3 处）
| # | 坐标 | 改法 |
|---|---|---|
| ① | L17662 | `z-index:90` → `z-index:1500`（>identity-panel 1200、rolePageLayer 1300；<toast 1600，不盖 toast）。不要设 9999 |
| ② | L17661 ov 创建后 | 插入 `ov.setAttribute('onclick',"if(event.target===this)closeNotifCenter()");` |
| ③ | L20337 ESC 监听 | 在 dynModal 分支后追加 `var nc=document.getElementById('notifCenter'); if(nc){try{closeNotifCenter()}catch(x3){} return}` |

### R5 · 顾问端录入 UI + 写入链
- UI 位置：**服务交付 tab**（不采用能量站服务台）——已有客户下拉 `state.dlvCid`@3707、tab 机制、写入范式 `consDlvConfirm()`；能量站 `stPlanHtml/stToggleDeliver` 无正文/无 cid 云写入/无客户下拉，爆炸半径大。
- `DLV_SUBS`@3671 追加 `['plan','训练方案'],['review','成长回顾']`（或专注力内容 sub-tab）；`renderDeliverables()`@3713-3720 else 分支内 sub 为 plan/review 时渲染 `<textarea>`（载入已有正文）+ "保存并交付"按钮 → `consPersvcSave()`；其余三类 tab 渲染逐字不变。
- 新增 `consPersvcSave()`（紧邻 `consDlvConfirm`@3683）：先 `apiGet('/api/submit/'+id)` 读旧 `ver` 做乐观锁 → 组 rec（kind/cat/cid/steps[sub]/ver/by）→ `apiPost('/api/submit/'+id,{...report:JSON.stringify(...)})` → toast + `renderDeliverables()`。
- 回显：复用 `txt=r.report||…`@3717 范式，新增分支读 `report`→JSON→`steps[sub].body`。
- 顾问端 3 副本重建 + 6 锁刷新；`_preflight_consultant_src.js` ONLINE_MD5 按 L73 既定流程刷新。
- **relay 零改动**：复用 L820-821 通用端点，RELAY_VERSION 保持 1.1.9，无需重部署 relay。

### R6 · 全副本同步
- 客户端 7 条 HTML 路径 `cp -p` 同步（含第 7 条旧深链 `publish-personal/fhes-workspace.html`）。
- rx-shelf 全槽位同步：`publish-client/`、`publish-client-v412/`、`publish-personal/`、`web-client/`、`publish-advisor/`、`fhes-relay-svc/public/` 等，md5 全等。

## §6 负面清单（⛔ 违反即回退）
1. ⛔ 不改 `fhes-data.28a5157fbb2c.js`（FROZEN md5 `bd0d5f9e…`），deliver 文案/items 一字不动。
2. ⛔ 不改 relay `server.js`（1.1.9 零改动、无需重部署）；不新增端点、不改鉴权。
3. ⛔ 不把新内容写进 `users.selfData`（会被 pushSelfCloud 覆盖丢失）。
4. ⛔ 不混入 `dlv_<cid>` 回执键（污染 delivery_receipt 解析）。
5. ⛔ 不在 `persvcHasPaid` 函数体内新增任何代码（门禁 L185）。
6. ⛔ 不改 L10916-10922 外层、不改 `persvcStep`/`openHomeReport`/`rl`/`RPT_STAGES`，不破坏其余 9 项产品零变化。
7. ⛔ 不用 `_sync_all92.js`（会覆写 487B stub 致门禁转红）；客户端同步只用 `cp -p`。
8. ⛔ 新函数名 `persvcContentLoad/Get/Open`、`consPersvcSave` 不得与既有重名、不得复活死函数。
9. ⛔ 不部署、不云写、不 POST 生产、不发 OTP/核销（实施轮本地完成，部署另轮授权）。
10. ⛔ changelog tail 外置后 `var FHES_CHANGELOG='V5.0.52` 必须以当前版本开头（门禁 L178）。

## §7 验收判据

### 功能 V1–V10
- V1：顾问在服务交付 tab 选客户→填训练方案正文→保存→ `db.submits['psvc_<cid>']` 落库，`report` 含正文。
- V2：同法填成长回顾→ steps.review 落库；再次保存 plan 不冲掉 review（字段级 merge）。
- V3：客户端面板展开→异步拉取→ child_focus 步骤1 显示"去做专注力自查（S24）"按钮，点击 `switchTab('quiz');startQuiz('child')` 真进入 24 题。
- V4：步骤2/3 有正文时显示"查看方案/查看回顾"，点击 modal 展示 escHtml 转义正文 + 时间 + 顾问名。
- V5：无正文时灰字"顾问尚未录入"，不渲染按钮、不报错；坏 JSON / cid 不符 / 未登录三种降级各自正确。
- V6：其余 9 项产品面板渲染串与改前逐字节一致（无角色标注、无新按钮、无 meta 分支）。
- V7：小铃铛——顶栏下可完整关闭、点遮罩关闭、ESC 关闭，且 toast 仍盖在通知弹窗之上。
- V8：relay 端零改动（md5 仍 `211d6ba1…`），`_preflight_local133.js V5.0.52` 全绿。
- V9：客户端 7 路径字节全等纯 CRLF（CR=LF+1、loneLF=0、末 0x0D），≤1,850,000B；rx-shelf 全槽位 md5 相等；fhes-data md5 未变。
- V10：顾问端 `_preflight_consultant_src.js` A/B 5ok/0fail（ONLINE_MD5 已刷新）、3 副本字节全等、6 锁通过。

### 变异 M1–M5（必须 TRUE RED，零假绿）
- M1：去掉 cid 校验（`rec.cid!==nid` 不拦截）→ 客户端读到别人的方案 → 必须 FAIL。
- M2：把 `CAT_STEP_META.child_focus[0].quiz` 改成不存在 type（如 `'bogus'`）→ 做题按钮跳转失败 → 必须 FAIL。
- M3：把铃铛 z-index 改回 90 → 关闭按钮被顶栏盖住 → 必须 FAIL。
- M4：去掉顾问 `consPersvcSave` payload 里的 `report` 冗余 → 客户端 GET /submit 读不到正文 → 必须 FAIL。
- M5：去掉 `var meta=(CAT_STEP_META[c]||{})[j]` 守卫（所有产品都走新分支）→ 其余 9 项产品变形 → 必须 FAIL。

### 门禁链
`_preflight_local133.js V5.0.52` → `_smoke_v464_rootscan.js` → `_verify_webclient_slot.js` → `_preflight_consultant_src.js` → 顾问端 6 锁；改动前后 stale FAIL 集合一致（非回归）。

## §8 任务分解与依赖

| ID | 任务 | 依赖 | 产物 |
|---|---|---|---|
| T01 | 资产闸腾挪 + 四戳升 V5.0.52 + CAT_STEP_META 内嵌 + rx-shelf 外置同步 | — | 客户端 head 腾 6,875B、rx-shelf 槽位全等 |
| T02 | 客户端读取链（persvcContentLoad/Get/Open + 本地缓存 + 降级） | T01 | 3 函数 + 缓存键 |
| T03 | 通用渲染框架（L10923-10925 分支，其余 9 项零变化） | T01,T02 | 角色/做题/内容入口 |
| T04 | 铃铛 3 处修复 + 6 副本同步 | T01 | 可关闭弹窗 |
| T05 | 顾问端录入 UI + consPersvcSave + 3 副本 + 6 锁 + 三端联调门禁 | T01-T04 | 三端闭环 |

依赖：T01 → {T02 → T03, T04} → T05（T04 可与 T02/T03 并行）。

## §9 版本策略
- 客户端：V5.0.51 → **V5.0.52**（四戳 L358/L564/L7593/L576 同步）。
- 顾问端：app.js 有改动 → md5 变 → 刷新 6 锁 + 3 副本；**版本号保持 V5.0.14**（preflight L197-208 支持仅客户端升版，避免 6 锁全量重刷爆炸半径）。
- relay：**1.1.9 零改动**。fhes-data：**禁改**。rx-shelf：追加数据块、文件名不变、全槽位 md5 对齐。

## §10 已知取舍与风险
1. **跨云异步时序**：renderPersvcPanel 同步、云读异步 → 首屏可能空。缓解：本地缓存优先 + 异步回填重渲染；无缓存降级"顾问尚未录入"；绝不同步 XHR。
2. **cid 漂移**：账号合并/换号可能导致 accountId 与 cloudUid 不匹配 → 读不到。缓解：强校验 `rec.cid===entNid()` 失败即降级；联调 QA 覆盖"换设备登录同账号""合并账号"两例。
3. **多顾问并发覆盖**：单键 `psvc_<cid>` 后写覆盖前写。缓解：`ver`/`by` 乐观锁，写前 GET 比对提示"内容已被更新"；强隔离可按顾问拆键（后续可选）。
4. **rx-shelf 缓存**：外置 archive 无渲染引用故安全；面板 meta 内嵌 HTML 不受影响；部署后 `?v=` bump + 线上取证核对。
5. **合规/隐私**：READ_TOKEN_REQUIRED=false 下 `psvc_<cid>` 可经 `/api/all` 匿名读到正文（含健康信息）。本轮与 dlv_ 回执/周报同口径保持一致；建议后续单独端点加 `verifyUserSession` 并提主理人裁决（本轮不改）。
6. **资产闸后续**：外置腾 6,875B，新增约 2.5–3.1KB，余 ~3.8KB；后续加产品配置需再次外置，fhes-data 永不纳入改动。

## §11 流程闸口
底稿定稿（本文件）→ 备份改前真源（已完成，`_work_persvc3/`）→ 工程师实施（T01–T05，本地、零部署）→ lead 复核 → 独立 QA（功能 V1–V10 + 变异 M1–M5 + 门禁 + 真浏览器 + 其余 9 项零回归）→ 三关全过报主理人请求部署授权 → 授权后双端部署（客户端 6QA9X + 顾问端 lrDReX；relay 零改动不部署）+ 线上逐字节取证。
