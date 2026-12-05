# FHES 顾问端 P1 剩余：M3 算法与参数合并 + A6 首次登录 3 步引导 · 权威实施底稿 V1.3

日期：2026-12-01
性质：P1 已全链收口部署后的增量切片；本轮**只做本地实施 + 独立 QA 变异真红**，部署另轮显式授权。
适用真源：`src/consultant/app.js`（唯一真源）；`src/consultant/index.html`、`src/consultant/styles.css` 仅在标注处动。

---

## 0. 基线（动手前先核验，不一致立即停）

| 项 | 基线值 |
|---|---|
| `src/consultant/app.js` | md5=`<TOKEN_REDACTED>` / 993448 B |
| 四副本（含 `_publish_relay_newcloud/public/index.html`） | `<TOKEN_REDACTED>` / 1055341 B |
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` / 350981 B |
| `_publish_relay_newcloud/data.json` | `<TOKEN_REDACTED>` / 1637060 B |
| contract_points | `<TOKEN_REDACTED>` / 13100 B |
| 行尾口径 | 纯 CRLF：CR=LF=13120、末字节 0D 0A、无 BOM（顾问端基线同构，非客户端 CR=LF+1） |

线上权威态（P1 已部署）：`_verify_p1_live.js`(`d009e041`) 12/12 ALL_GREEN，线上 index.html == 本地 `cc877b57`。

---

## 1. 为什么这两项（业务价值，非技术自嗨）

- **M3**：现侧栏「规则与算法」下有两个页内 Tab，默认落在 `def:'rules'`——而 `rules` 是**客户端内置常量的只读镜像**（`renderRules` 自称"当前生效值"，实际不读 `ALGO_CS`、不读云端），真正可写的 `algo` 藏在第二个 Tab。顾问进来第一眼看到的是改不动的页，且 `rules` 自己还写着"请到算法配置页调整"。合并为单页、默认落可写页、只读项灰显附底，是把"能改的东西"直接递到手边。
- **A6**：评估报告 D10/D11「登录后不知道做什么、上手困难」的直接对症。新引导按 P0/P1 后的真实 IA（今天要办 → 选客户 → 走旅程），不按旧的 stageguide/workqueue 分类。

不做：A4 晋升云端写（需另轮云端写授权）、M5 已在 P1 做、A5 操作日志页（继续暂缓）、X2/X4/X5 P2 清理（随缘）。

---

## 2. M3 规格：合并 rules/algo 为单页「算法与参数」

### 2.1 结构事实（主线程已逐行复核）

- `app.js:816` NAV_ITEMS 只有 `{id:'rulesalgo',n:'规则与算法'}`；`rules`/`algo` **不是**独立页面、`switchPage` 不分发它们。
- `app.js:839` `MERGED.rulesalgo={tabs:[['rules','规则参数'],['algo','算法配置']],def:'rules'}` —— 页内 Tab 注册表。
- `app.js:841-849` `mgTabState / mgVisibleTabs / mgTab / mgTabBtn / mgGo` 为通用 Tab 机制；`mgRenderSub` 在 `app.js:871/872` 分发 `renderRules()/renderAlgo()`。
- `app.js:1072-1091` `renderMerged(g)`：`mgVisibleTabs` 按 `canAccess` 过滤（`rules:2` / `algo:1`）；L1075 对失效 Tab 自动回退到 `vis[0][0]`。
- `app.js:11136` `$('page-algo').innerHTML=h;` 是 `renderAlgo()` 唯一写出点；`renderAlgo` 内部有 **14 处内联 `onchange="algoSet(...);renderAlgo()"`** 自刷新（L10997/11009/11015/11061/11086/11088/11092-11099/11110-11112/11123-11124），它们绕过 `renderMerged`。
- `app.js:11358-11363` `profGotoAlgo()` 仍写 `state.rulesalgoTab='algo'` + `switchPage('rulesalgo')`；`app.js:11632` 客户档案快速入口按钮依赖它。
- `app.js:11170-11181` `RULE_VIEW` 是硬编码只读常量；`app.js:11187-11231` `renderRules()` 无写操作、无 `canAccess` 守卫。
- `index.html:86` 一行含 `#page-rulesalgo / #mgbar-rulesalgo / #page-rules / #page-algo` 四个容器。

### 2.2 改动规格（三处，算法逻辑一行不改）

**S1 · `app.js:839` MERGED 注册改为单 Tab、默认落可写页**
```js
// 现
rulesalgo:{tabs:[['rules','规则参数'],['algo','算法配置']],def:'rules'}
// 改为
rulesalgo:{tabs:[['algo','算法与参数']],def:'algo'}
```
- `mgTabState`(841) 自动返回 `'algo'`；老用户 localStorage 残留 `state.rulesalgoTab='rules'` 时，`renderMerged` L1075 自动纠偏，无需额外初始化。
- `mgVisibleTabs`(842) 以 `canAccess('algo')=1` 过滤，资深/管理员均可见；`rules:2` 不再参与 Tab 可见性，但 `PAGE_PERM` 原样保留。
- NAV 名「规则与算法」保持不动（**不碰 NAV**）；「算法与参数」只作页内 Tab 名。

**S2 · `app.js:11136` renderAlgo 唯一写出点追加只读块**
```js
// 现
    $('page-algo').innerHTML=h;
// 改为
    $('page-algo').innerHTML=h+rulesReadOnlyHtml();
```
- L11000–11135 算法逻辑、所有 `algoSet/algoLoad/algoSave/algoField` 调用**一字不改**。
- 因为追加发生在写出点内部，14 处内联自刷新都不会冲掉只读块。

**S3 · `app.js:~11232` 新增纯展示 helper（不改 `RULE_VIEW`、不改 `renderRules`）**
```js
function rulesReadOnlyHtml(){
  try{
    renderRules();                              // 复用原函数写进隐藏的 #page-rules
    var rp=document.getElementById('page-rules');if(!rp)return '';
    return '<div class="ro-view" style="opacity:.62;pointer-events:none;margin-top:18px;border-top:1px dashed #cbd5e1;padding-top:14px">'
      +'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'
      +'<b style="font-size:14px;color:#475569">规则核对（仅查看）</b>'
      +'<span class="ro-badge" style="font-size:11px;color:#64748b;border:1px solid #cbd5e1;border-radius:999px;padding:2px 8px">仅查看</span></div>'
      +rp.innerHTML+'</div>';
  }catch(e){return ''}
}
```
- `#page-rules` 保留作 HTML 来源，`renderMerged` L1088 会移除其 `.on`，不显示；`index.html:86` 不改。
- `renderRules` 函数体不动 → `_smoke_v45_rules.js` C 组 VM 单调仍通过。
- L11224 陈旧文案「算法参数请到「算法配置」页…」在合并后自指；**不在本轮改 `renderRules` 函数体**（保门禁），在 QA 报告里标注为已知文案瑕疵。

### 2.3 门禁字符串同步（实施轮必做，并配变异真红）

| 脚本 | 位置 | 现断言 | 改为 |
|---|---|---|---|
| `_smoke_v3990_ui.js` | L127 | `cc("rulesalgo:{tabs:[['rules','规则参数'],['algo','算法配置']]")>=1` | `cc("rulesalgo:{tabs:[['algo','算法与参数']]")>=1` |
| `_smoke_v46_algo_page.js` | L31/L32 | `ch.indexOf("['algo','算法配置']")>=0`（两处） | `ch.indexOf("['algo','算法与参数']")>=0`（两处） |
| `_mut_v454_navmerge.js` | L33/L34 | from=`...def:'rules'}` / to=`rulesalgoX:...def:'rules'}` | from=`rulesalgo:{tabs:[['algo','算法与参数']],def:'algo'}` / to=`rulesalgoX:{tabs:[['algo','算法与参数']],def:'algo'}` |

- `_smoke_v45_rules.js`（A1-A8/C 组）、`_smoke_v46_algo_page.js` A1-A10/C/D（除 A4/A5 外）、`_smoke_v3990_ui.js` L147（无独立 NAV 项）、L148（`state.rulesalgoTab='algo'`）、L149（PAGE_PERM 原样）、`_smoke_v45_tierweights.js`、`_smoke_v48/v49/v50`、`_smoke_v39123_basecond.js`：推荐方案均保留其依赖 → 不改。
- `_verify_online45/46.js` 的独立 NAV 断言是 V4.54 前陈旧口径，合并前后都已 vacuous，本轮只在 QA 报告标注、不刷。
- `_smoke_all.js` 聚合上述脚本；总闸本轮**不重跑**，只跑定点脚本（避免历史整表 DELETE 类风险）。

### 2.4 M3 明确不动清单

`NAV_ITEMS`(799-820)、`NAV_GROUPS`(824-828)、`PAGE_PERM`(1114-1118)、`PERM_MATRIX`(157-169)、`RULE_VIEW`(11170-11181)、`ALGO_DEF/ALGO_CS/ALGO_KEY` 与其全部函数(10739-10959)、`apiGet/apiPost`、relay/云端、`index.html:86` 容器、`profGotoAlgo`(11358-11363)、L11632 快速入口、`renderRules` 函数体。

---

## 3. A6 规格：首次登录 3 步新手引导

### 3.1 结构事实（主线程已逐行复核）

- 登录成功三条路径 `doLogin`(7272-7307) / `consAcctVerify`(11844-11853) / `_consRestoreCloudSession`(11141) **最终都进 `initApp()`**(7313-7326)。
- `initApp` L7323-7325 已有旧四步引导：`try{maybeShowGuide()}catch(e){}` / `try{mountGuideFab()}catch(e){}`；旧引导 `showFirstGuide`(3989-4006) 用 `stModal` **单例 id='stModal'**(3980-3986) + `state.guideSeenV1`。
- P1 三入口锚点：`consHomeEntries`(1824-1862) 生成 `#consHomeEntries`(1856)、`#consEntryToday`(1857，onclick 滚到 `#consTodayList`)、`#consEntryClients`(1858，onclick `switchPage('clients')`)、`#consEntryBiz`(1859)。
- 统一客户条 `consUnifiedClientBar`(732-762) 生成 `#consCurCid`(756)；注入点 `renderMerged` 内 `app.js:1084`（clients Tab）与 `renderJourney` 内 `app.js:13055`。
- localStorage 惯例：`wb_fhes_cons_state`(SKEY,172) / `wb_fhes_cons_users`(7099) / `wb_fhes_cons_session`(7100) / `wb_fhes_cons_roles`(11861)；旧引导标记走 `state.guideSeenV1`(701/704/719)。
- 三角色都走同一 `consAfterLogin`；`dash:0`/`clients:0`/`journey` 未登记=`0` → 三步锚点三角色均可达，无需按角色改步骤。

### 3.2 改动规格（两处）

**S4 · `app.js:7325` 后追加一行（单点覆盖三条登录路径）**
```js
try{maybeShowOnboarding3()}catch(e){}
```
- 不改 `consAfterLogin`(11854)、`doLogin`(7272)、`consAcctVerify`(11844)、`_consRestoreCloudSession`(11141) —— `_t02_qa_verify.js` B1e 断言 consAfterLogin 调用恰好 1 次且 uid=j.uid 保持成立。

**S5 · `app.js:~4016` 后新增 `maybeShowOnboarding3()`（独立实现，不复用 stModal）**

约束（逐条硬性）：
1. 首行守卫：`if(localStorage.getItem('wb_fhes_cons_onboarding3_done'))return;`
2. **串行避让旧引导**：若 `document.getElementById('stModal')` 存在（旧四步正弹），本次 return，等下次登录再弹。理由：旧 `stModal` 是单例 id，再调一次会覆盖内容；且旧引导指向旧 IA，本轮不删它、只让新引导在其之后出现，把改动面压到最小。
3. **独立 overlay**：新建 `div.id='fhesOnboarding3'`，`position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px`，内容框照抄 3983-3985 圆角/阴影范式，保持视觉一致；点遮罩空白关闭但不写键（等同跳过？→ **不**，见第 6 条，只有明确点"跳过/完成"才写键）。
4. 三步结构（顶部 `步骤 1/3` 指示 + 每步"下一步"/最后一步"完成" + 常驻"跳过"）：
   - 第 1 步：`switchPage('dash')`；文案"看今天要办"；`setTimeout(50)` 后 try/catch 高亮 `#consEntryToday`（退路 `#consTodayList`）。
   - 第 2 步：`switchPage('clients')`；文案"选一位客户"；`setTimeout(50)` 后 try/catch 高亮 `#consCurCid`（由 `app.js:1084` 注入）。
   - 第 3 步：`switchPage('journey')`；文案"走一段旅程"；`setTimeout(50)` 后 try/catch 高亮 `#consCurCid`（`app.js:13055`）。
   - 高亮失败（DOM 未就绪/角色无权限）必须静默跳过，不阻断引导流程；文案保持中性（不写"你要审核"，因 senior/admin 才有审核计数）。
5. **写键时机**：仅用户点「跳过」或走完第 3 步「完成」时 `localStorage.setItem('wb_fhes_cons_onboarding3_done','1')` 再 remove overlay。**绝不在弹层打开时写**，否则中途刷新会永久不再显示。
6. **零新增采集**：全程只写本地 localStorage；不调 `apiPost`/relay/云，不改 `ev()`/`fhes_events`，不碰角色链与 OTP 链。
7. 右下角 `?` 悬浮按钮 `mountGuideFab` 仍指向旧 `showFirstGuide(true)`，不动。

### 3.3 A6 明确不动清单

`consAfterLogin`(11854)、`doLogin`(7272)、`consAcctVerify`(11844)、`_consRestoreCloudSession`(11141)、`renderDash`(1864)、`consHomeEntries`(1824)、`consUnifiedClientBar`(732)、`saveState`(718)/`loadState`(703)、`showFirstGuide`(3989)/`maybeShowGuide`(4007)/`mountGuideFab`(4008)、`stModal`(3980)/`stCloseModal`(3987)、`_t02_qa_verify.js` 相关断言链。

---

## 4. 联合验收口径（QA 控制组，逐条可机器断言）

| # | 断言 |
|---|---|
| C1 | `app.js:MERGED.rulesalgo` == `tabs:[['algo','算法与参数']],def:'algo'`（单 Tab） |
| C2 | `renderAlgo` 写出点含 `+$('page-algo').innerHTML=h+rulesReadOnlyHtml()` 形态，原 `h;` 不再单独出现 |
| C3 | `rulesReadOnlyHtml` 函数存在，函数体调 `renderRules()`、含 `仅查看` 角标与 `#page-rules` |
| C4 | `renderRules` 函数体逐字未变（VM 提取后与基线哈希一致） |
| C5 | `ALGO_*` 数据层（10739-10959）逐字未变；`algoSet/algoLoad/algoSave` 全在 |
| C6 | `PAGE_PERM`(1118) / `NAV_ITEMS`(816) / `PERM_MATRIX`(157-169) 逐字未变 |
| C7 | `profGotoAlgo` 保留 `state.rulesalgoTab='algo'` 与 `switchPage('rulesalgo')` |
| C8 | 14 处内联 `renderAlgo()` 自刷新计数不变 |
| C9 | `maybeShowOnboarding3` 存在，含独立 overlay id `fhesOnboarding3`、独立键 `wb_fhes_cons_onboarding3_done`、三步 `switchPage('dash'/'clients'/'journey')` |
| C10 | `initApp` 含 `try{maybeShowOnboarding3()}catch(e){}` 且在 7325 之后 |
| C11 | `consAfterLogin` / `doLogin` / `consAcctVerify` 函数体逐字未变 |
| C12 | 纯 CRLF、无 BOM、字节增量合理（预估 +2000~5000 B）、四副本尚未重建 |

---

## 5. 变异测试矩阵（fresh-eyes QA，必须全 TRUE_RED，零假绿）

| # | 变异 | 期望被哪条断言抓住 |
|---|---|---|
| M1 | `def:'algo'` 改回 `def:'rules'` | C1 |
| M2 | tabs 改回两个 Tab | C1 |
| M3 | 写出点去掉 `+rulesReadOnlyHtml()` | C2 |
| M4 | 删掉 `仅查看` 角标 | C3 |
| M5 | 把 `renderRules` 函数体改一个字 | C4 |
| M6 | 删掉任一 `algoSet` 函数 | C5 |
| M7 | 改 `PAGE_PERM` 中 `algo:1` | C6 |
| M8 | 删掉 `initApp` 的 `maybeShowOnboarding3()` 挂点 | C10 |
| M9 | 把 A6 键改成复用 `guideSeenV1` | C9 |
| M10 | 在 `consAfterLogin` 内插入引导调用 | C11 |

---

## 6. 部署边界（本轮不越）

- 本轮只改本地真源 + 定点门禁脚本 + 新增 QA 脚本；**不重建四副本、不刷 ZERO_REG/ONLINE_MD5、不部署、不线上写**。
- 本地改码后预期门禁态：`_verify_advisor_slot.js` A23 红（ZERO_REG 锁旧指纹）、`_preflight_consultant_src.js` A2/B2 红（源≠线上）、B3 线上仍 `cc877b57` PASS —— 属**未部署正确态**，禁提前刷锁。
- 真浏览器验收在部署授权后另轮做（P0/V1.1/P1 惯例）。
