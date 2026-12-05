# C 阶段 · 微壹生 quiz 整体迁移 + Gate 硬锁 · 设计底稿（V4.31）

> 依据：V4.30 规划拍板「范围 A+B（Gate 核心 + 解锁链软引导），微壹生 quiz 阶段整体迁移 + Gate 硬锁探微 留作 C 阶段独立排期」。  
> 用户授权（2026-10-11）：**完整 C 阶段** = 微壹生家主页状态卡 + 六指数定向周期回顾（去随机配额） + 解锁链硬锁（Gate→探微→问道→微壹生）。  
> 代码权威源：`fhes-workspace.html`（客户端源）。本底稿为唯一实现对照，所有判定逻辑源自真实代码，不凭空编写。

## 一、现状（已取证）

- 微壹生为 `switchStageTab(2)`，由 `rootscanDone(_mk)` 软锁（L11273）；**Gate(V4.30) 未接入此链（仅软引导）**；微壹生不要求问道先完成。
- 微壹生 quiz：`startQuiz('weiyisheng')` → `weiyishengPickOf(mid)` → `weiyishengDrawIds`（**随机配额**：`WY_TOTAL_MAX=64`、`WY_BASE_PER_IX=6`、`Math.random()` 抽题）→ `renderWeiyishengResult` 综合报告 + `weiyishengCompareHtml` 前后对比。
- 结果页已含 `wy.prev` 历史对照结构；`finishWeiyisheng` 写 `prev=上次`。
- 家主页已有 `gateHomeCard`（V4.30）；微壹生仅 V4.29 骨架 `renderHomeWeiyisheng`（sub-tab 子页）。

## 二、C1 · 微壹生家主页状态卡

- **新增** `renderWeiyishengHomeCard(fm)`：仿 `renderGateHomeCard`（L6071），橙色主题 `#D97706` / 背景 `#FFFBEB`。
  - 无记录：引导语 + 「去微壹生长期陪伴」按钮 → `switchTab('weiyisheng')`。
  - 有记录：显示「第 N 次状态回顾 · 综合分 / 待提升项 / 日期」+ 查看按钮。
- **HTML 注入**：家·主页 `dashHero` 后、`gateHomeCard` 之后新增 `<div class="card" id="wyHomeCard" style="border-left:4px solid #D97706;background:#FFFBEB"></div>`（L1336 之后）。
- **接线**：`renderDashboard`（L5873 `try{renderGateHomeCard(fm)}catch(e){}` 之后）加 `try{renderWeiyishengHomeCard(fm)}catch(e){}`。

## 三、C2 · 微壹生 quiz 去随机配额（六指数定向周期回顾）

- **新增** `WY_FIXED_PER_IX=3` + `weiyishengFixedIds()`：按 `WY_BANK` 源序，每个六指数（`harmony/vitality/growth/abundance/insight/influence`）取前 3 题（同一 l3 取首个变体），共 **18 题固定集**，跨周期完全一致 → 前后对比真实可比。
- **改造** `weiyishengPickOf(mid)`：直接返回固定 18 题（不再调用 `weiyishengDrawIds` 随机抽）。签名不变（`{id,ix,l3,text}`）。
- **周期号**：`finishWeiyisheng` 写 `cycle=(prev&&prev.cycle?prev.cycle:0)+1` 入 `wy`；结果页/家主页卡/阶段页显示「第 N 次状态回顾」。
- **文案修正**：
  - `renderWeiyishengResult` L8621「以 N 题精确覆盖…」→「以固定 18 题（每指数 3 题）精确覆盖六指数状态回顾，跨周期可比」；L8633「总计不超过 64 题」→「固定 18 题（每指数 3 题）」。
  - `wyQuotaBasisHtml`（L8597）→ 改写为「六指数定向固定题组说明」，删除随机配额依据展示（`weiyishengQuota` 随机逻辑不再参与选卷）。
  - 阶段页 L11511「依据待提升维度定向细化出题（不超 64 题）」→「固定 18 题（每指数 3 题）· 跨周期可比状态回顾」。
  - 家主页 sub 页 `renderHomeWeiyisheng`（L6083）补周期号展示。

## 四、C3 · 解锁链硬锁（Gate→探微→问道→微壹生）

- **新增** `wendaoDone(mid)` = `!!memberWendao(mid)`（L6589 已有 `memberWendao`）。
- **新增** `tanweiLocked()`：
  ```
  function tanweiLocked(){
    var fm=famData(); if(!fm)return false;
    var mid=quizState.memberId||'me';
    if(rootscanDone(mid))return false;     // 存量已做探微用户祖父豁免
    return !gateDone(fm.id);               // 其余（含新用户）须先过 Gate
  }
  ```
- **守卫接入**：
  - `switchStageTab(0)`（探微）：若 `tanweiLocked()` → `showToast('请先完成家道六维 Gate');switchTab('jiadao');return`。
  - `startRootScan()`（L6879）：若 `tanweiLocked()` → 同上拦截。
  - `startQuiz(type)`（L7440 顶部）：`type==='tanwei' && tanweiLocked()` 拦截；`type==='wendao' && !rootscanDone(mid)` 拦截（兜底）；`type==='weiyisheng' && !wendaoDone(mid)` 拦截（兜底）。
  - `switchStageTab(2)`（微壹生）：`if(i===2 && !wendaoDone(_mk))` → `showToast('请先完成阶段二 · 问道后解锁微壹生');return`（不切换，保留当前视图）。
- **阶段页状态**：L11506-11522 `locked3 = !rsDone || !wendaoDone(mid)`；锁定文案按原因区分（探微未完 →「完成阶段一·探微后解锁」；问道未完 →「完成阶段二·问道后解锁」）。
- **安全说明**：硬锁仅对「新用户 / 已做 Gate 未做探微」生效；存量已做探微用户（rootscanDone）祖父豁免，不会锁死历史进度。微壹生新增「须问道」要求：仅影响「只做探微未做问道」用户，提示先完成问道，非历史完成项回退。

## 五、版本与门禁

- 版本戳：客户端 `FHES 客户端 V4.30` → `V4.31`（L1425）；顾问端 `FHES 顾问工作台 V4.30` → `V4.31`（L474，逻辑不变仅戳）。
- 静态计数：`_count_now.js` 重基线 → 回填 `_smoke_v3990_ui.js`（div/button/span/svg/fs 增量 + 版本戳 V4.31 + 微壹生卡 / 硬锁 / 去随机 守护断言）。
- **新增门禁** `_diag_weiyisheng.js`：固定题组 = 18（每指数 3）、`weiyishengPickOf` 路径无 `Math.random`、cycle 自增、wendaoDone 定义、tanweiLocked 祖父豁免逻辑、微壹生锁须问道。
- 全门禁：`_check_syntax`(双端) / `_check_sparse_holes` / `_smoke_v3990_ui` / `_preflight_local133 V4.31` / `_verify_wypool_equiv` / `_v414_runtime` / `_diag_jianji` / `_diag_v428` / `_diag_gate` / `_diag_cons_boot` / `_diag_weiyisheng` 全绿。
- 体积 < 1.5M 资产闸。

## 六、发布

- `_sync_all92.js` 同步 13 副本 + 手动 cp `publish-client-v412/`；请求用户发布授权 → 双端 deploy → curl 取证（版本戳 / 微壹生卡 / 硬锁 / 去随机标记）→ 回写 MEMORY「当前线上」与今日日志。
