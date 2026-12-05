# FHES L3 FBIN 深度创业题库 · 增量 PRD（V5.0.5 → 本特性）

> 本文档为 **增量 PRD**，仅描述从当前线上 **V5.0.5** 到「L3 FBIN 深度创业题库」特性的变更部分，不重写既有 L3 创业者工作台主 PRD（`docs/FHES_L3_创业者工作台_增量PRD_V20261027.md`）。所有真源锚点取自 `publish-client-v412/fhes-workspace.html`（V5.0.5）与 `publish-consultant/fhes-consultant-platform.html`（V5.0.5 同号）。**本文档不修改任何 HTML 源码，仅产出需求规格。**

---

## 项目信息

- **Language**: 简体中文（与用户需求一致）
- **Programming Language**: 沿用既有单文件 HTML 工程（Vite + 原生 JS），不引入新框架；客户端 `fhes-workspace.html` / 部署件 `family.html`，顾问端 `fhes-consultant-platform.html`
- **Project Name**: `fhin_deep_bank`（snake_case，仅作配置/表名标识，不新建前端工程）
- **原始需求复述**（主理人齐活林原话，3 条须逐条覆盖）：
  1. FBIN 创业题库 **136 题**按既有题库格式生成一版，在**深度调查**时使用——在现有库与评定规则基础上扩展生成「深度创业题库」，便于深度了解客户情况。
  2. 该题库在**顾问端**能**下载**并根据情况**人工更新**。
  3. 客户端测评有**普通测评 + 深度测评**两种情况。

---

## 0. 基线核对与硬约束（决定本特性形态）

| 项 | 真源实测 | 结论 |
|---|---|---|
| 客户端真源 | `publish-client-v412/fhes-workspace.html`，1,572,914 B（Oct 29） | 行号同派单基线 |
| 部署产物 | `publish-personal/family.html`，**1,550,527 B** | 资产闸口径对象（见下） |
| 资产闸阈值 | `_preflight_local133.js:72` `Buffer.byteLength(_deployTxt,'utf8') <= 1552000`；`_build.js:149` `DEFAULT_MAX_BYTES = 1552000` | **≤ 1,552,000 B**，与派单一致 |
| 资产闸余量 | 1,552,000 − 1,550,527 = **1,473 B** | 余量极小 |
| 抬闸纪律 | `_build.js:147` 注释：「优先剥离、剥离尽仍越线再慎抬闸」；上次抬闸即因 L3 P2 实增约 6.4KB 被迫 | 不得为内联题库再抬闸 |

**硬约束 C0（P0，不可妥协）**：136 题深度题库**严禁内联进客户端 bundle**。按真源测算，136 道中文题（题干+选项，约 40–60 B/题）× UTF-8（中文 3 B/字）≈ **5,400–8,160 B**，远超 1,473 B 余量，且 `_build.js:147` 已表明剥离空间耗尽。**深度题库必须是「数据」而非「代码」**：存于 `cl.database` 运行时拉取，或顾问端导出后本地导入；客户端永不打包 136 题文本。此约束直接满足「顾问端可下载/人工更新」（C 节）且不破资产闸（验收 A7）。

---

## A. 深度创业题库 136 题

### A.1 数据格式（严格沿用既有 schema，零新格式）

直接复用 `B_SHEETS`（L6787）的数组结构，新增一个 sheet 对象，**字段与 `qs` 元素形态与现有 `solo` 完全一致**：

```
{id:'solo_deep', name:'深度创业测评', desc:'…', qs:[
  {q:'题干', t:'c', r:1, o:'□选项A□选项B□选项C□选项D'},
  {q:'开放题', t:'t', r:0, o:'□无□有； 补充:____'}   // 文本题沿用 t:'t'，o 可带填空标签（specOpts L8897 解析 ; 段）
]}
```

- `t:'c'` 单选、`t:'t'` 文本；`r:1` 必答、`r:0` 选答；`o` 以 `□` 分隔、首字符为 `□`（`specOpts` L8897 从 `chunks[1]` 起解析，首空段被跳过）。
- 计分沿用 `specOpts(q).o.map(o=>o.t)` 取选项序（L6882/L6971），`qScore` 归一化范式见 A.3。
- **禁止**另立字段名、禁止改 `o` 分隔符、禁止引入 `B_SHEETS` 之外的第二套题库结构。深度题库与 `solo` 同处同一题库数组（或同构的云端 `fbin_deep_bank` 记录），保证渲染/计分原语 100% 复用。

### A.2 `FBIN_DEEP_SUBS` 权重/映射表（与 `SOLO_SUBS` 同构）

沿用 `SOLO_SUBS`（L6950）的 `{k,n,w,cls}` 形态，新增 `group` 字段标识 FBIN 四维，5 维聚合为「天赋/使命/生态位/人脉 + 财富」。建议结构（权重之和 = 1.0，每 FBIN 维含 3 子维、等权 → 四维等权，与 `renderL3FbinView`「四维等权」一致）：

| group（FBIN 维） | k（子维） | n（中文） | w | 题序区间（建议） |
|---|---|---|---|---|
| 天赋 | gift_expression | 表达天赋 | 0.07 | Q001–Q010 |
| 天赋 | gift_pattern | 模式觉察 | 0.07 | Q011–Q020 |
| 天赋 | gift_flow | 心流体验 | 0.06 | Q021–Q030 |
| 使命 | mission_clarity | 使命清晰 | 0.07 | Q031–Q040 |
| 使命 | mission_drive | 内驱力 | 0.06 | Q041–Q049 |
| 使命 | mission_contribution | 价值贡献 | 0.06 | Q050–Q058 |
| 生态位 | niche_positioning | 定位 | 0.07 | Q059–Q068 |
| 生态位 | niche_demand | 需求匹配 | 0.07 | Q069–Q078 |
| 生态位 | niche_moat | 差异化 | 0.06 | Q079–Q088 |
| 人脉 | net_trust | 信任资产 | 0.07 | Q089–Q097 |
| 人脉 | net_reciprocity | 互利网络 | 0.06 | Q098–Q106 |
| 人脉 | net_resource | 资源连接 | 0.06 | Q107–Q114 |
| 财富 | wealth_structure | 收入结构 | 0.07 | Q115–Q122 |
| 财富 | wealth_buffer | 现金缓冲 | 0.07 | Q123–Q129 |
| 财富 | wealth_leverage | 杠杆运用 | 0.06 | Q130–Q136 |

- 权重合计：0.07×7 + 0.06×8 = 0.49 + 0.48 = **0.97** → 微调至合计 1.00（实现时按 0.0667 步进归一，本表为口径建议，精确小数待实现确认，不阻塞 PRD）。
- `FBIN_DEEP_SUBS` 与 `SOLO_SUBS`/`WEALTH_SUBS` 并存，互不覆盖；深度测评走独立计分函数 `deepSubScores(mid)`（范式同 `soloSubScores` L6965）。

### A.3 题序→子维→权重映射范式（复刻 `soloSubScores`）

沿用 `soloSubScores`（L6965）逐题序映射：每题唯一归属一个子维（A.2 区间），子维分 = 该题 `qScore`；`qScore` 严格复刻：

```
function qScore(qi){                       // 复刻自 L6969-6974
  var q=sh.qs[qi], a=ans[qi]; if(!a||a.v==null)return null;
  var optsList=specOpts(q).o.map(o=>o.t);
  var idx=optsList.indexOf(a.v); if(idx<0)return null;
  var n=optsList.length; if(n<=1)return null;
  return (q.r)?((n-1-idx)/(n-1))*100:(idx/(n-1))*100;  // r:1 首选项=100，末项=0
}
```

- 子维分 = 该区间题 `qScore` 的均值（`avg` 同 L6976）；FBIN 四维分 = 其 3 子维分均值；深度总分 = 各子维分按 `w` 加权（同 `computeSolopreneur` L6996 范式）。
- **完备性约束**：136 题每题唯一映射、无遗漏/重复；映射表与题库 `id` 一同存于 `fbin_deep_bank` 记录，导出/导入须整体往返一致（验收 A5）。

### A.4 维度分布建议（便于深度了解客户情况）

- **分布**：天赋 30 / 使命 28 / 生态位 30 / 人脉 26 / 财富 22 = **136 题**（与 A.2 区间对应）。
- **深度洞察覆盖**（相对普通 8 题的增值）：普通 8 题只给 5 子维粗分；深度 136 题下钻到 15 子维，可回答「天赋靠表达还是心流驱动」「生态位是定位准还是差异化强」「人脉是信任厚还是资源广」等细粒度问题，让客户与顾问看到**驱动雷达的具体短板面**，而非单一总分。

### A.5 深度题库与普通 8 题的关系（并存 / 互补 / 回灌——见待确认 E2）

- **并存**：普通 8 题（`spec:solo`，`B01` 任务 `auto:'spec:solo'` L6742）给快速基线；深度 136 题（`solo_deep`）给细粒度洞察。两者入口并列、计分各自落库、互不改写。
- **回灌 FBIN 雷达与平衡红线**：深度分是否替代理达四维雷达（`renderL3FbinView` L10490）与平衡红线（`renderL3BalanceAlert` L10516，过劳判定用 `energy_reserve<40`）——**本 PRD 不自行拍板**，列待确认 E2。默认实现建议「互补」：深度分可用时替代理达，缺失时回退普通分，红线 `energy_reserve` 同理回退。

---

## B. 客户端双模式测评

### B.1 入口与切换

- 在 `B01` 任务卡（L6740-6745）与 L3 创业者工作台（`renderL3EntrepreneurWorkbench`，主 PRD §4）入口并列提供两个入口：
  - 「创业心力自查（普通 · 8 题）」→ `startBSheet('solo')`（复用 L6801 范式）
  - 「深度创业测评（136 题）」→ `startDeepSheet('solo_deep')`（同范式，sheet 来源为运行时拉取的 `fbin_deep_bank`）
- 两入口独立、可分别完成/重做；切换不丢已答（各自 `spec.sheets[sid].ans`）。

### B.2 进度 / 计分 / 落库

- **进度**：136 题分屏/分页渲染（参考 `startBSheet` L6810 `sh.qs.forEach`），显示「第 x / 136」，必答 `r:1` 缺答拦截（同 `submitBSheet` L6838/L6843）。
- **计分**：提交后走 `deepSubScores(mid)`（A.3 范式）→ `FBIN_DEEP_SUBS` 加权 → 深度总分/档位（同 `computeSolopreneur` L6991 结构，独立返回 `{noData,subs,sub,total,tierName}`）。
- **落库**：`spec.sheets['solo_deep']={ts:Date.now(), ans:ans, deepEntrepreneur:true}`（落库范式同 `submitBSheet` L6846-6853，`specKey(mid)` L8593 + `save(k,spec)`）；**不**写入 `solopreneur/businessPain` 解锁证据（L3 解锁已改由 G4 `saveRoleIntent` 触发，见 `submitBSheet` L6849-6850 注释），深度测评纯洞察、不触碰解锁闸门。

---

## C. 顾问端题库下载 + 人工更新

### C.1 题库管理视图（复用既有 `QBANK` 范式）

- 顾问端已有「三段式题库」`QBANK:{t:'array',n:'三段式题库',biz:'探微/问道',key:'id'}`（L4498）与「只读·客户端提交快照」渲染（L2396）。本特性新增「FBIN 深度题库」管理视图，**复用 `QBANK` 的 array/key 范式**，不在顾问端新建第二套题库容器。
- 视图能力：① 查看当前 `fbin_deep_bank` 版本与 136 题；② 导出；③ 编辑后导入/替换；④ 版本号展示。

### C.2 导出（下载）

- **JSON 导出**：完整 `fbin_deep_bank` 记录（题库 `qs` + `FBIN_DEEP_SUBS` 映射 + `bank_version`）序列化为 JSON，提供下载（`Blob`/`a[download]` 或顾问端既有导出通道）。
- **可复制文本**：生成人类可读文本（题干 + 选项，沿用 `□` 分隔），供顾问在聊天/文档中粘贴引用。
- 导出内容须经合规词表自检（验收 A6），导出前前端校验受限词零残留。

### C.3 导入 / 替换

- 顾问编辑后通过**文件上传（JSON）**或**粘贴文本**导入；导入即**整体替换**当前 `bank_version` 对应记录（不增量 merge，避免错位）。
- 导入校验（P1-2）：结构校验（`qs` 每题含 `q/t/r/o`、`FBIN_DEEP_SUBS` 完整 15 子维、权重和≈1.0、136 题映射完备）；**往返一致性**（导出→人工编辑→导入，136 题 id/题干/选项/映射零丢失零错位，diff=0，验收 A5）。
- 替换后 `bank_version` 递增；客户端下次拉取取最新版（灰度见 E3）。

### C.4 离线本地 vs `cl.database` 云同步 取舍（建议 + 待确认 E1）

- **方案甲·云同步（推荐为主）**：`cl.database.from('fbin_deep_bank')` 存一份权威 bank 记录，顾问端写、客户端运行时 `cl.database.from(...)` 读（`cl.rpc()` 恒不 settle，禁用——见派单后端约束）。优点：两端实时一致、天然满足「下载+更新+客户端读最新」；不破资产闸（题库不在 bundle）。代价：依赖云端可用性、需版本/灰度控制。
- **方案乙·离线本地导入导出**：顾问端导出 JSON/文本，客户端由用户文件选择或粘贴导入本地。优点：零云端依赖、最强可控；代价：两端一致性靠人工、无自动下发、跨设备不同步。
- **PRD 建议**：甲为主通道、乙为离线兜底（无网时客户端读上次拉取的 bank 缓存，P2-2）。**是否全量云同步交由主理人裁决（E1）**。两种方案均不内联题库，资产闸安全。

---

## D. 验收标准

- **A1 格式合规**：136 题全部遵循 `qs:[{q,t,r,o}]`；`t∈{c,t}`、`r∈{0,1}`、`o` 以 `□` 起分隔；`specOpts`（L8897）可解析；每单选 `o` 至少 2 选项；文本题 `t:'t'` 合法。
- **A2 映射表同构**：`FBIN_DEEP_SUBS` 与 `SOLO_SUBS`（L6950）同构（`{k,n,w,cls,group}`），覆盖天赋/使命/生态位/人脉/财富 5 group、15 子维，权重和 = 1.0（误差 ≤1e-6）。
- **A3 计分映射正确**：136 题每题唯一归属子维（无遗漏/重复）；`qScore` 复刻 `r:1→(n-1-idx)/(n-1)*100`（L6974）；子维/四维/总分加权与 `computeSolopreneur`（L6996）范式一致；用固定样例题验证分值可复现。
- **A4 双模式并存**：B01/L3 工作台同时提供普通 8 题与深度 136 题入口；两者计分各自落库（`spec:solo` / `spec:solo_deep`），互不改写、互不丢失。
- **A5 导出导入往返一致**：顾问端导出 JSON → 人工编辑 → 重新导入，136 题 id/题干/选项/`FBIN_DEEP_SUBS` 映射零丢失零错位（结构化 diff = 0）；版本戳单调。
- **A6 受限词零残留**：题库文案与新增 UI 通过 `_smoke_compliance.js`（BANNED 39 + vocabOld 16 + modsOld 14）**154/154 ALL PASS**；无受限表述词（本 PRD 文案同步自检，未使用受限词；受限词清单见 `_smoke_compliance.js` BANNED 表）。
- **A7 资产闸不破**：`family.html` ≤ 1,552,000 B（`_preflight_local133.js:72` 实测余量 ≥ 0）；**136 题不落客户端 bundle**，仅经 `cl.database` 运行时拉取（或本地导入），四副本同步后 preflight 55/55、compliance 154/154。
- **A8 雷达可渲染（按 E2 决策）**：深度分（若启用回灌）经 `fbinRadarHtml`（L10506）渲染四维雷达，与普通分并存不互相覆盖；红线 `energy_reserve` 回灌按 E2 执行，缺失时回退普通分。

---

## E. 待确认决策清单（不自行拍板）

- **E1 同步策略（云同步 vs 本地导入导出）**：甲（cl.database 云同步，主）vs 乙（离线本地，兜底）vs 仅乙。代价见 C.4。**请主理人裁决是否启用云同步主通道。**
- **E2 深度分是否覆盖普通分（回灌雷达与红线）**：① 并存（独立「深度」视图，普通分仍主导雷达）② 覆盖（深度分替代理达，普通分作回退）③ 互补（深度可用时替代理达/红线，缺失回退）。**请主理人裁决，本 PRD 默认建议③但不锁定。**
- **E3 题库版本号 / 灰度策略**：`bank_version` 字段 + 客户端按版本拉取；灰度（先内部顾问试用再全量）vs 全量一次性。**请主理人裁决灰度节奏。**
- **E4 深度测评是否影响 L3 解锁**：普通 8 题已不碰解锁证据（走 G4）；深度测评是否也纯洞察、不写 `solopreneur/businessPain`/解锁。**建议：纯洞察，不写解锁证据。请主理人确认。**
- **E5 财富维度在深度题库中是否复用 `WEALTH_SUBS`（L6859）还是新建独立 deep 权重集**：A.2 建议新建独立 `wealth_*` 子维（与 WEALTH_SUBS 语义错开：前者为创业收入结构、后者为个人财务压力）。**请主理人确认是否复用。**
- **E6 深度测评完成是否回灌平衡红线 `energy_reserve`**：深度心力题是否替代理达 `energy_reserve`（<40 触发过劳，L10522）。**随 E2 一并裁决。**

---

## 一页式需求池（用于回传）

**P0（Must）**
- P0-1 深度题库数据模型 + 运行时拉取：存 `cl.database` `fbin_deep_bank`（或本地导入），客户端**绝不内联** 136 题（硬约束 C0，保资产闸 A7）。
- P0-2 客户端双模式入口 + 深度测评引擎：复用 `startBSheet/submitBSheet` 范式 + `deepSubScores`（`FBIN_DEEP_SUBS` 计分），落库 `spec:solo_deep`。
- P0-3 顾问端题库管理视图：复用 `QBANK`（L4498）范式，导出 JSON/可复制文本 + 导入/替换 + 版本号。
- P0-4 136 题种子题库：沿 `qs` 格式 + A.2 映射生成，受 C0 约束放云端/本地，不进 bundle。

**P1（Should）**
- P1-1 深度分与 FBIN 四维雷达/平衡红线回灌（按 E2 决策实现）。
- P1-2 导出/导入往返一致性校验（结构 + 映射 + 版本戳，验收 A5）。

**P2（Nice to have）**
- P2-1 灰度发布开关 + `bank_version` 管理（E3）。
- P2-2 深度测评离线缓存（无网读上次拉取 bank，C.4 兜底）。

**待确认（必须主理人裁决，见 E1–E6）**：E1 云同步 vs 本地；E2 深度分是否覆盖普通分；E3 版本号/灰度；E4 是否触碰 L3 解锁；E5 财富维复用 WEALTH_SUBS；E6 回灌平衡红线。

**评审就绪**：真源行号已全部核对（B_SHEETS L6787 / SOLO_SUBS L6950 / soloSubScores L6965 / renderL3FbinView L10490 / renderL3BalanceAlert L10516 / specOpts L8897 / specKey L8593 / 顾问端 QBANK L4498 / 资产闸 _preflight_local133.js:72 + _build.js:149）。资产闸硬约束已锁定外部化方案。等待主理人裁决 E1–E6 后，交付架构师增量设计。
