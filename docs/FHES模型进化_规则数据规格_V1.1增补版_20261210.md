# FHES 模型进化 · 规则数据规格 V1.1 增补版

> 日期：2026-12-10 ｜ 阶段：0 规格冻结（增补重审，**不动码**）
> 增补来源：`E:/FHES/FHES评估模型_Skill落地交付手册_V1.0.md`（967 行 / 55,476 B）
> 基线：`FHES模型进化_规则数据规格_V1_20261209.md`（保留不动，本文为唯一新冻结态）
> 依据 V1 §8 冻结声明「中途改契约须回本阶段升版并重审下游判据」升版。

---

## 1. 交付判定：手册内容逐类处置

| 处置 | 手册内容 | 判定理由 |
|---|---|---|
| **需要且已有** | 双视角分叉（client/consultant）、红线"不做诊断/不推处方"、算法不改只做上层派生、异议库"体感优先" | 与 V1 §4 措辞双档、落地路径"不动现有结构"一致，已覆盖；本版只补字段结构，不改契约方向 |
| **需要但缺失（本版补）** | ① evalsnap 输入契约 ② 风控前置闸 ③ 双视角输出字段 ④ 客户视图黑名单数值/术语项 ⑤ 置信度 ⑥ `conductionMode` 与 `pattern` 双分类 | 这六项是 V1 的真实空白；其中风控闸属合规硬缺口 |
| **不需要（不并入规格）** | 第五部分知识库字典（六维本源链条词典/躯体心理卡点映射/量表库/actionCard/gapCard 库/练习元数据索引）、第七部分测试样例、第八部分异议应答库、服务定位三档价格、G1–G7 缺口清单 | 前四是**内容数据或话术**，顾问端已有 `DATA_MODULES` 12 模块（`QBANK`/`PRACTICE_LIB`/`PRODUCTS`/`IX_CONTENT`/`ITEMS`）承载，不重复建；测试样例留作阶段 4 验证素材；价格属商业信息；G1–G7 是独立工程缺口，登记但不并入本规格（见 §7） |

---

## 2. 架构关系判定（防止后续误合并）

| 体系 | 回答的问题 | 结构 | 与规格的关系 |
|---|---|---|---|
| 手册 V3.0 | 评估结果怎么被真正使用 | 八层：层0基准→层1语义→层2算法→层3归一→层4双视角→层5 PEI/FEI→层6 `resourceMap`→层7 应用闭环 | **评估系统架构** |
| V2.1 定稿 | 34 项异常从哪来 | 四层正交（证据→解释→结果→归属）+ 机制层一条有向链 | **模型解释骨架** |
| 本规格 V1.1 | 解释规则怎么存、怎么进化 | `MODEL_RULES` + `MODEL_CASES` 两个覆盖层模块 | **解释层的可写运行时数据** |

**判定：正交互补，不冲突，不得互相替代。** 衔接点：

- `evalsnap.raw` = V2.1 机制层的**证据层数据源**（手册铁律第 1 条：研判必须用 raw，禁用 normalized 做卡点/传导判断）。
- `resourceMap` = V2.1 的**结果层到行动层**映射（缺口资源 → actionCard/gapCard）。
- `MODEL_RULES` = V2.1 的**解释层可写规则**，由本规格管理；手册不提供它的存储机制。
- 手册"算法一行不改，只做上层派生"与本规格"复用覆盖层、不改后端、不改客户端"是同一条工程纪律。

**不做的事**：不把手册八层塞进 `MODEL_RULES`、不把 V2.1 四层改造成八层、不建第二套知识库。

---

## 3. 增补 A · 解释引擎输入契约（`evalsnap` 两层）

手册对 `evalsnap` 有两层定义，必须区分，别混为一层：

### A1 采集表单 Schema（手册第六部分，外部系统采集用）

| 字段 | 结构 | 约束 |
|---|---|---|
| `meta` | `mid` / `algoVer` / `ts` / `prevMid` | 必填；`prevMid` 可为 null（首测） |
| `subjectInfo` | `ageGroup` / `specialPopulationTag` | `ageGroup` ∈ teen/youngAdult/adult/middleAge/senior |
| `selfReportQuestionnaire` | 六套量表 × `q1`–`q5` | 每题 1–5 整数；六链为 `chainLifeOrigin`/`chainBodyEnergy`/`chainKeyRelation`/`chainFamily`/`chainClan`/`chainCareer` |
| `riskScreen` | 四项布尔 | **必填**，见增补 B |

`additionalProperties:false`——未知字段一律拒。

### A2 消费快照结构（手册第三部分，解释引擎实际读的）

| 字段 | 内容 | 用途 |
|---|---|---|
| `meta` | mid / algoVer / ts / prevMid | 追溯与复测配对 |
| `raw` | `fiveLayer` / `sixRoot` / `sixOriginAttention` / `lei` / `gate` / `tenLifeState` | **唯一研判数据源** |
| `normalized` | 归一健康度剖面 | 仅可视化，禁用于卡点/传导判断 |
| `rsStage` | `stage` / `stageProgress` / `cpxgCondition` | 对外主轴 S1–S4 |
| `clientChain6Tags` | 六链文本标签数组 | 客户视图只出标签不出关注度数字 |
| `resourceMap` | intrinsic / relational / material / digital / spiritual | 每项含 `status`(存量/流量/缺口) / `delta` / `source` |
| `prevSnap` | 上一次快照（可选） | 复测 Δ 推理 |

**规格约束**：阶段 3 解释引擎 `consModelExplain(sid, ctx)` 的 `ctx` 必须含 A2 的 `raw` 与 `rsStage`；缺 `raw` 时**不产解释**，返回 `needManualReview=true`。不得读 `normalized` 做规则命中。

---

## 4. 增补 B · 风控前置闸（合规硬缺口，最高优先级）

手册第六部分 `riskScreen` 四项 + 第三部分风控规则，V1 完全没有。现定为解释引擎**前置闸**：先风控，后解释。

| 字段 | 含义 | 触发 |
|---|---|---|
| `suicidalIdea` | 存在自伤自杀念头 | true → 强制人工 |
| `domesticViolenceEnv` | 家暴 / 情感 PUA 现实环境 | true → 强制人工，先谈现实安全 |
| `clinicalMentalDiagnose` | 已有精神科确诊、正在就医 | true → 强制人工 |
| `severeSomaticDiscomfort` | 持续严重躯体不适、未完成医学排查 | true → 强制人工 |

**硬规则**：

1. 任一 `riskScreen.* === true` → `needManualReview=true`，`riskSignal[]` 列出命中项。
2. 关键 raw 指标缺失 / 快照不完整 → `confidence='low'` 且 `needManualReview=true`。
3. 多组指标矛盾 / 十维与五层六根严重背离 / 复测出现无现实事件解释的剧烈跳变 → 同上。
4. `needManualReview=true` 时：解释引擎**只输出风险提示与转介建议**，不输出卡点假设、不给行动卡。
5. 解释引擎只做标记，**不做临床诊断**；最终由顾问判断是否引导就医。

**未决（如实登记）**：手册自身第九部分 G2 标"风险拦截完整判定矩阵（if‑then，覆盖医疗/家暴/自伤）"仍缺。目前只有四项布尔与触发原则，**尚无完整 if‑then 矩阵**——本规格不臆造矩阵，待 G2 补齐后再升版 R 判据。

---

## 5. 增补 C · 双视角输出契约

V1 §4 只定义了措辞禁用词，未定义输出字段结构。手册第三部分的字段结构补入，**字段结构固定，文案可进化**。

### C1 客户视图（`view_mode=client`）

```
rsBrief · resourceBoard · chainTags[] · inferHypothesis{mainCardPoint, secondaryCardPoint,
conductionMode[], confidence} · actionCard{targetResource, verifyMethod[], weeklyAction[]}
· disclaimer · warningNotes[]
```

硬约束：无 raw 数值、无 cpxgCondition、无内部术语、无分数；`warningNotes` 无风险时为空数组。

### C2 顾问视图（`view_mode=consultant`）

```
rsInfo{stage, stageProgress, cpxgCondition} · resourceMap · rawTrace{fiveLayerRaw, sixRootRaw,
sixOriginAttention[]} · inferHypothesis{..., traceExplain} · gapCard{gapResource,
recommendScene[], regulation, serviceAction[]} · riskCheckResult{needManualReview, riskSignal[]}
· disclaimer
```

硬约束：客户账号**不可访问**顾问视图任何字段（复用 `PAGE_PERM=2` 与权限变异验证）。

### C3 两类输出的生成边界

- 客户视图的 `actionCard` 与顾问视图的 `gapCard` 由 `resourceMap` 缺口状态映射（手册规则 8），**不由模型自由生成**。
- 本规格的解释引擎负责 `inferHypothesis` + `traceExplain`；`actionCard`/`gapCard` 的**内容库**属顾问端已有模块，不在 `MODEL_RULES` 内（见 §1 不需要类）。

---

## 6. 增补 D · 客户视图黑名单扩充 + 置信度 + 双分类对齐

### D1 客户视图黑名单（在 V1 §4 基础上扩充）

V1 已有：`CLIENT_BAN` 词表（六维/五层/七魄/尸狗魄/伏矢魄/raw/病机/病因/致病/病理/诊断/用药/处方/服用/治愈）。

**本版新增数值与术语类（手册附录 A）**：

| 类别 | 禁用项 |
|---|---|
| 原始数值 | raw 原始失衡分、原始关注度数字 |
| 作废段位 | `L1`–`L5`、`M0`–`M6` |
| 内部概念 | 三魂七魄、46 子维、全局总分、综合加权分 |
| 算法名 | `layerScore` / `gateScore` / `normalizeEvalProfile` 等内部函数名 |
| 解读类 | 算命、命运、吉凶（手册第三部分会话要求） |

命中即**整条不输出**，不做静默替换（沿用 V1 §4）。

### D2 置信度（新增字段）

`confidence` ∈ `high` / `medium` / `low`。`low` 表示信号矛盾或信息不足，**必须**附"需人工核对现实体感"提示。本字段进 `inferHypothesis`，与 `MODEL_RULES.status` 无直接映射——置信度是对当次快照的判断，不是规则本身的属性。

### D3 `conductionMode` 与 `pattern` 是两套正交分类（易混淆，明确定义）

| 字段 | 分类值 | 回答什么 | 数据来源 |
|---|---|---|---|
| `conductionMode` | 自下而上崩塌 / 自上而下压制 / 混合模式 / 无明显传导信号 | **跨层传导方向**（体→觉→行→社→环 或反向） | 手册第四部分规则 2–5，基于 `raw.fiveLayer` 推理 |
| `pattern` | `single` / `multi` / `fanout` | **S 码层机制分叉**（一因一果 / 多因一果 / 一因多果＋共放大） | V2.1 §11.5，存于 `MODEL_RULES` |

**不得互相赋值**：一个 "混合耗损" 的 `conductionMode` 可以同时是 `pattern='fanout'`，两者独立计算、独立存储，输出时可并列展示但不可合并成一个字段。

### D4 陈述约束（新增）

所有对外输出必须体现：报告是**假设**，来访者真实体感优先级高于测评信号；`R-S` 阶段进度仅本阶段有效、跨阶段不可比、允许回落；徽章仅展示不代表修复完成。

---

## 7. 手册 G1–G7 缺口登记（不属于本规格，但需知道边界）

| 编号 | 缺口 | 本规格关系 |
|---|---|---|
| G1 | R-S `cpxgCondition` S1–S4 门槛机器可读规则（P0） | 本规格只读 `rsStage`，**不负责判定阶段**；需独立补 |
| G2 | 风险拦截完整 if‑then 矩阵（P0） | 本规格已补四项布尔触发原则，完整矩阵仍缺（见 §4 未决） |
| G3 | 练习库全文结构化（P1） | 属 `PRACTICE_LIB` 已有模块，不在本规格 |
| G4 | 3D 立方体交互映射字典（P1） | 属前端交互，不在本规格 |
| G5 | 异常输入降级策略（P1） | 部分由本规格 §4 风控闸覆盖；完整降级属输入层 |
| G6 | 报告渲染层字段映射（P2） | 属交付形态，不在本规格 |
| G7 | 版本冲突清理（V2.0/V3.0/09_待清理）（P2） | 上线前必做，属文档治理，不在本规格 |

**明确不越界**：本规格不替 G1/G3/G4/G6/G7 动码或补内容；G2 只落已给定的触发原则，不臆造矩阵。

---

## 8. 判据与变异增补

在 V1 的 R1–R11、MV1–MV5 基础上新增：

| 编号 | 判据 |
|---|---|
| R12 | 输入 `ctx` 含 `raw` 与 `rsStage`；缺 `raw` 不产解释并置 `needManualReview=true` |
| R13 | 解释研判只读 `raw`；`normalized` 不参与规则命中 |
| R14 | 任一 `riskScreen.*=true` → `needManualReview=true` 且 `riskSignal` 含命中项；输出无卡点假设、无行动卡 |
| R15 | 关键 raw 缺失 / 指标矛盾 / 剧烈跳变 → `confidence='low'` 且附现实体感核对提示 |
| R16 | 客户视图输出不含 D1 全部禁用项（含数值与算法名）；顾问视图客户账号 403 |
| R17 | `conductionMode` 与 `pattern` 分别输出、互不覆盖 |
| R18 | 所有对外输出含"报告是假设 / 体感优先"陈述与免责文本 |

| 变异 | 必须被谁捕获 |
|---|---|
| MV6：解释引擎改读 `normalized` 命中规则 | R13 |
| MV7：`riskScreen.suicidalIdea=true` 仍输出卡点假设 | R14 |
| MV8：客户视图注入 `L3` 或 `layerScore` | R16 |
| MV9：把 `conductionMode` 写进 `pattern` 字段 | R17 |

---

## 9. 对 V1 的影响范围

| V1 章节 | 本版处置 |
|---|---|
| §1 拍板含义 | **不变**（S 码主键 + MODEL_CASES 独立主键） |
| §2 `MODEL_RULES` 字段表 | **不变**；§2.2 双状态分离不变 |
| §2.3 种子 | **不变** |
| §3 `MODEL_CASES` | **不变** |
| §4 措辞契约 | **扩充**：D1 数值/术语黑名单、D4 陈述约束；双档方向不变 |
| §5 状态机与门槛 | **补充**：B 级门槛与 §4 风控闸联动（风控命中时不得升 active 解释） |
| §6 覆盖层接入 | **不变**（两模块注册与校验分支照旧） |
| §7 验收 R1–R11 / MV1–MV5 | **追加** R12–R18 / MV6–MV9 |
| §8 冻结声明 | 由本版取代；V1 保留作历史基线 |
| — | **新增** §3 输入契约、§4 风控闸、§5 双视角输出、§7 手册缺口登记、§2 架构关系判定 |

**下游影响**：阶段 1 注入脚本需加 R12/R14/R16 判据；阶段 2 进化界面加 `confidence` 与风控状态显示；阶段 3 引擎加前置闸与双视角输出过滤；阶段 4 回归加 MV6–MV9。**均待各自授权，本轮不动码。**

---

## 10. 冻结声明

- V1.1 为当前唯一冻结态，V1 保留为历史基线（不删除、不回改）。
- 本轮**未动码、未部署、未推 GitHub、未改顾问端/relay 任何字节**。
- 手册自身为 V1.0 汇总稿，其 G2 完整矩阵与 G1 门槛规则仍缺；本规格不代补。
- 下一阶段（阶段 1）仍须单独授权。
