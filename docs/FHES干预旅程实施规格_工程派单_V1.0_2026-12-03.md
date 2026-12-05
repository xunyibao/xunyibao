# FHES 家主页 IA 重构 + 干预旅程 · 工程实施规格（派单）

> 日期：2026-12-03 · 主理人已拍板：客户端 D1–D4 含部署 / P3 复用 selfData 链 / 顾问端 D4b 另轮
> 依据：定稿 V1.1 + 四路只读取证（journey-ia-anchor / journey-legacy-code / journey-cloud-write / journey-snapshot-schema）+ 主理人独立复核
> 范围：**仅客户端**，D1 外置件 + D2 主 HTML 定点替换 + D3 QA。部署 D4 另轮授权。不改 relay、不改顾问端、不线上写、不刷锁。

---

## 0. 铁律（违反即返工）

- 真源 = `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/publish-personal/fhes-workspace.html`（下称 H）。工作区 publish-personal 是旧版，禁止改。
- 基线：`md5=<TOKEN_REDACTED>` / `1849143B` / CRLF 24512 对 / loneLf=0 / loneCr=1（末字节 0x0D）；余量 857B。
- **Buffer 字节级定点替换**，禁止整文件 `toString()` 重写 / `split('\n').join('\r\n')`；插入行必须 `\r\n`。
- 中文 UTF-8 字节用 `Buffer.byteLength()`；字符串索引用 `string.length`。
- 每个替换 old 串必须全文件命中 **恰好 1 次**，先 dryrun 后 apply；apply 后三副本 `cp -p` 全等、md5/字节/CRLF 回归。
- 数字 uid 不编造；`entNid()` 与 `curUser().id` 可能不等——个人轨走 selfData 时须现场校验（见 §4.2 陷阱 1）。

---

## 1. 四个致命点（底稿 V1.1 未覆盖，本规格给出对策）

| # | 致命点 | 证据（主理人复核） | 对策 |
|---|---|---|---|
| K1 | `homeSubJourney` 容器**不存在** | 全文件命中 **0**；`homeSubMine` 命中 6 | 新增真实空容器 `<div id="homeSubJourney" class="hidden">`，由外置件渲染；不搬 main 里现有旅程卡（见 K2） |
| K2 | 旅程内容写死挂 main | `interventionJourneyBox` 命中 3，在 `homeSubMain` 内；`renderInterventionJourney` 写死该 id | 新容器独立渲染，保留 main 原卡不动（避免动 7KB 主逻辑），但 main 概览的引导卡改为"进入干预旅程"按钮 |
| K3 | 快照无周期表结构化数据 | 顾问端 `genReportSnap()` 4646B 内无 `planCycle`/`ts`，只有 `publishedAt`、`testPlan._tp`；客户端 `planStepsFromSnap`=0 | 外置件实现 `planStepsFromSnap(snap,mid)` 从 `testPlan`+`abnormal` 读时派生三阶段；不要求顾问端改数据 |
| K4 | 快照更新条件失效 | H L19246 `if(!cur||(s.ts||0)>(cur.time||0))`，snap 无 ts → 恒 `0>time` false，首次写入后永不更新 | 本轮外置件读时以 `publishedAt` 为准自行判新；L19246 既存 bug 记录挂账，本轮不改主逻辑 |

---

## 2. D2 主 HTML 定点替换（六处，净 +? B，dryrun 实测为准）

下表 old/new 均为**逐字**字符串，插入行含前导空格与 `\r\n`。工程师须先写一版 dryrun 脚本逐条打印命中数与字节差，主理人复核后才 apply。

### R1 目录按钮：删「家庭详细」，加「干预旅程」
- R1a 删（old，含 CRLF，98B，命中 1）：
  `    <button class="hs-btn" data-sub="mine" onclick="switchHomeSub('mine')">家庭详细</button>\r\n`
- R1b 增（new，含 CRLF，104B，命中 1 after R1a）：
  `    <button class="hs-btn" data-sub="journey" onclick="switchHomeSub('journey')">干预旅程</button>\r\n`
- 位置：R1a 原 L192；R1b 插在 R1a 原位（report 按钮之前）。

### R2 新增旅程容器（K1）
- old（命中 1）：`  <div class="home-subnav" id="homeSubNav">` 之后的第一个 `</div>` 不便定位——改为在 `homeSubMine` 容器结束处插入。工程师 dryrun 时定位 `id="homeSubMine"` 所在 `<div>` 的闭合 `</div>`，在其后插入：
  `  <div id="homeSubJourney" class="home-subpage hidden"><div id="journeyRoot"></div></div>\r\n`
- **必须实测该插入点 old 串唯一命中**，否则换锚点；字节按实际 new 串算。
- 容器 class 必须与其他 `home-subpage` 一致（工程师从 `homeSubMine` 的实际 class 抄，不要臆造）。

### R3 HOME_SUB_MAP 加 journey（L5403）
- old 片段（命中 1）：`records:'homeSubRecords'};`
- new：`records:'homeSubRecords',journey:'homeSubJourney'};`
- 净 +25B。

### R4 switchHomeSub 加 journey 分支（L5434–5440 区）
- old 片段（命中 1）：`if(sub==='records'){try{window.FHES_RECORDS&&window.FHES_RECORDS.renderRecords()}catch(e){}}`
- new（原行 + 新行）：
  `if(sub==='records'){try{window.FHES_RECORDS&&window.FHES_RECORDS.renderRecords()}catch(e){}}\r\nif(sub==='journey'){try{window.__journey&&window.__journey.render()}catch(e){}}`
- 净按实测。

### R5 引导卡改按钮（可选，若字节紧张则跳过）
- 把 main 概览里 `interventionJourneyCard` 的进入动作改调 `switchHomeSub('journey')`。工程师 dryrun 时定位该卡按钮的实际 onclick，给出 old→new；若改动 >60B 或定位不唯一，跳过本项，靠 R1b 新按钮进入即可。

### R6 script 引用（L558 后）
- old（命中 1，60B）：`<script src="fhes-homeia.1091cfb1.js?v=1091cfb1"></script>\r\n`
- new：原行 + `  <script src="fhes-journey.<HASH8>.js?v=<HASH8>"></script>\r\n`
- `<HASH8>` 由外置件 md5 前 8 位回填；**先写外置件算 md5，再填 R6**。

> 预算：R1a −98 / R1b +104 / R3 +25 / R4 +~100 / R6 +~60 / R2 +~90 ≈ **+281B** → 余量约 **576B**。R5 若做再扣。dryrun 精确测算，超 1,850,000B 即砍 R5、精简 R2 容器 markup。

---

## 3. D1 外置件 `fhes-journey.<HASH8>.js`（新建，约 12–18KB，不计入 HTML 闸）

### 3.1 全局导出
```js
window.__journey = {
  render: render,               // R4 调用，渲染 #journeyRoot
  setTrack: setTrack,           // 'p'|'f'
  openJourney: openJourney,     // 供报告页/引导卡调用：switchHomeSub('journey')
  planStepsFromSnap: planStepsFromSnap  // 纯函数，QA 单测目标
};
```

### 3.2 关键函数规格

**`planStepsFromSnap(snap, mid)`（纯函数，K3）**
- 从 `snap.testPlan`（顾问端 `genReportSnap` 输出 `_tp`）读周期/目标/动作；结构参考顾问端 `testPlan` 字段（工程师读 `genReportSnap` 里 `_tp` 的构造，约 app.js L10327-10419）。
- 若 `testPlan` 无结构化周期，回退：`journeyPlanSteps(mid)`（H L17269 起，已复核存在）的三阶段 c1/c2/c3。
- 返回 `[{id,period,goal,actions:[{id,text}],track,reassess,threshold,done}]`，不得含 raw 分值/工具名（九铁律）。

**`render()`**
- 页头 `[个人][家庭]` 切换 + 总进度 + 时间轴 + 当前阶段动作清单 + 追踪指标 + 底部动作。
- 复用 `window.__homeia.openFullSheet` 承载"查看顾问方案/报告/为什么做"弹页（已存在，见 `fhes-homeia.1091cfb1.js`）。
- 状态机 `locked→todo→doing→done`，门槛 `threshold:{actions,checkinDays}` 达成自动 done 并解锁下一阶段；未达显示差额。
- 打卡复用 `fhesAddCheckin`（H L1312 区）/ `renderCheckinHub`（H L13904 区）——工程师按 journey-legacy-code 报告的确切签名接线；若签名不兼容，本轮用外置件自检入 + 写键，不强行改主函数。

**旧键迁移**
- 读 `fhes_intervention_journey_<mid>`（H 命中 2，死键无 PREFIX），一次性映射到新结构，保留 done 状态，旧键不删。

### 3.3 P3 云同步（复用 selfData 链，主理人已拍板）

**个人轨**：
```js
var _jk = w3dlvKey('journey', mid||'me');           // wb_fhes_u_<entNid()>_journey_<mid>
w3dlvSet(_jk, JSON.stringify({v:1,mid:mid||'me',updatedAt:Date.now(),stages:stages}));
try{pushSelfCloud()}catch(e){}
```
- 迁移：`w3dlvGet(_jk, 'fhes_intervention_journey_'+(mid||'me'))`（w3dlvGet 命中旧键自动 w3dlvSet 新键）。

**家庭轨**：
```js
(function(fid,payload){
  if(!fid)return;
  var k = 'wb_fhes_fid_'+fid+'_journey_f';
  _syncWrite(k, JSON.stringify(payload));
  fidAudit(fid,{action:'journey_progress',by:(curUser()&&curUser().id)||null});
  try{pushFamilyNow()}catch(e){try{pushSelfCloud()}catch(e2){}}
})(fid, {v:1,fid:fid,updatedAt:Date.now(),stages:stages});
```

### 3.4 云写链陷阱（逐条处理）

| # | 陷阱 | 对策 |
|---|---|---|
| 1 | `entNid()` 优先 `cloudUid()`（数字 uid），`arbitratePull` 用 `curUser().id`，两者可能不等 → 个人键能推不能拉 | 外置件写前记 `entNid()` 与 `curUser().id`；不等时个人轨键改用 `curUser().id` 生成（`w3dlvKey` 用 entNid，故此时手工拼 `'wb_fhes_u_'+curUser().id+'_journey_'+mid`），保证推拉同键 |
| 2 | `_ktsStamp` 依赖登录时 `setKeys()` 设 `_syncPrefix` | 写操作只在用户已登录（有 `curUser()`）时执行；未登录仅本地存，不写云键 |
| 3 | `_syncWrite` 不 stringify | 一律 `JSON.stringify(payload)` 后再传 |
| 4 | `pushSelfCloud` 前置 `curUser()`+`cloudReady()`+`_selfPulled===true` | try/catch 包裹，失败留本地，UI 提示"待同步" |
| 5 | `apiPost` 401/403 不入队直接丢 | 写后触发点必须有；若 `authReject` 置位，UI 提示重新登录 |
| 6 | 外置件在 rx-shelf 之后加载 | `w3dlvKey/w3dlvSet/pushSelfCloud/fidAudit/fidAudit` 只能在运行时回调裸名调用，不在模块顶层执行 |
| 7 | 快照无 ts 永不更新（K4） | 外置件读时以 `snap.publishedAt` 与本地记录的 `lastSnapAt` 比较，新则重建 stages；不改 H L19246 |

---

## 4. 家庭轨聚合（零新增采集）

- 个人短板：`rptAbnormalOf(mid)`（已复核：读 `memberAssessment(mid)` 本地数据，返回 `[{name,sev,id}]` 按 sev 降序）。
- 家庭短板：遍历家庭成员 mid，各自 `rptAbnormalOf(mid)`，取交集/高频维度名（≥2 名成员出现），映射到家庭共同动作；只展示维度名与状态，不展示 sev/raw（九铁律）。
- 成员进度矩阵：从家庭轨键 `wb_fhes_fid_<fid>_journey_f` 读各成员 stage 状态，渲染 `成员 × 阶段` 矩阵。

---

## 5. D3 QA 要求（fresh-eyes，控制组 + OLD 反向 + 变异真红）

- **控制组**：C1 基线指纹/字节/CRLF；C2 六个 old 各命中 1；C3 apply 后 md5 变/字节 <1,850,000/CRLF 24512 对+末 0x0D；C4 三副本 cp-p 全等；C5 外置件 `node --check` 通过；C6 `window.__journey` 五导出齐全；C7 `planStepsFromSnap` 对 testPlan 快照返回三阶段；C8 无快照回退 journeyPlanSteps；C9 状态机四态流转；C10 门槛达成自动 done；C11 个人轨键 `wb_fhes_u_<nid>_journey_<mid>`；C12 家庭轨键 `wb_fhes_fid_<fid>_journey_f`；C13 旧键迁移保留 done；C14 无 raw/工具名泄漏；C15 entNid≠uid 时用 curUser().id 生成个人键。
- **OLD 反向**：至少 4 项——去掉 R1b 按钮、去掉 R3 映射、去掉 R4 分支、去掉 R6 script，验证对应断言真红。
- **变异真红**：至少 8 项——把门槛阈值改大、把状态机改回点按钮解锁、把个人轨键改回死键、把家庭轨键去掉 fid、把 raw sev 塞进客户视图、把快照 publishedAt 判新去掉、把 entNid 分支去掉、把旧键迁移删除；FALSE_GREEN=0。
- 变异副本隔离在 OS 临时目录，禁止写真源/发布目录/relay/线上。
- QA 报告落 `_qa_journey/QA_REPORT.md`，VERDICT=PASS 才算过。

---

## 6. 回滚

`_bak_client_journey_<date>/` 备份三 HTML + 全外置件；回滚 = 三 HTML cp-p 覆盖 + 删 `fhes-journey.<hash>.js` + 复原 script 行。

---

## 7. 本轮不做（挂账）

- 顾问端 D4b（`pickSelfJourney()` + 客户履约展示 + 新云 7JURFAAY5E 部署）——另轮授权。
- relay server.js 零改动；K4 快照 ts bug 挂账；R5 引导卡若字节紧张跳过。
- 不线上写、不刷 ONLINE_MD5/ZERO_REG、不提权、不碰老云/新云/顾问端/server/data/cp。
