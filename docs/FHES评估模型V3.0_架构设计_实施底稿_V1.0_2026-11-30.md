# FHES 询易宝 · 评估模型 V3.0 双视角应用模型 —— 架构设计 + 实施底稿 V1.0

| 项 | 值 |
| --- | --- |
| 文档编号 | FHES-MODEL-V3.0-DESIGN-V1.0 |
| 版本 | V1.0 |
| 日期 | 2026-11-30 |
| 状态 | **立项预案（待主理人审批；本文不含任何已执行改动）** |
| 架构师 | Bob（v30-arch） |
| 最高权威输入 | `docs/FHES评估模型_V3.0_双视角应用模型_权威方案_V1.0_2026-11-30.md`（FHES-MODEL-V3.0-DUALVIEW-V1.0） |
| 对齐输入 | `_pdf_FHES评估模型V2.0_extract.md`、`FHES报告体系设计_V3.9.132.md`、`全维调查表_结构分析.md` |
| 代码基线 | `publish-personal/fhes-workspace.html` md5 `<TOKEN_REDACTED>` / 1,849,910 B；`src/consultant/app.js` 962,785 B；`publish-personal/fhes-eval-p0.517e00aeaf7b.js` 12,224 B |
| 交付范围 | V3.0-1 客户行动卡 + V3.0-2 顾问诊断卡（V3.0-3 Δ 复盘为后续依赖切片，本文仅留接口不实施） |
| 实施授权 | **本文不授权改码 / 副本同步 / 部署 / 线上写；须另轮显式授权**（见 §10） |

> **一句话定位**：V3.0 在 V2.0 六层之上只加**层 7 派生应用层**（resourceMap / actionCard / gapCard 三张派生结构），**算法一行不改、报告出口一个不增、问卷一个不加**——同一份 `evalsnap.raw` 经闸门 A 归一化 + 闸门 B 权限过滤分叉为客户视图（过滤后）与顾问视图（raw），在层 5 Δ 改善量上汇合。

---

## 0. 权威对齐声明（先于一切设计）

本文逐条对齐权威方案 V1.0，不做超出其边界的设计：

| 权威方案条款 | 本文落地位置 | 对齐方式 |
| --- | --- | --- |
| §2 铁律继承（V2.0 全部保留项一行不改） | §1、§3、§9 | 六套算法零改动，只做派生层 |
| §3 八层架构 | §2.1 | 原表逐层继承，标注层 7 新增 |
| §4 双视角闭环（C1-C4 / A1-A5） | §2.2、§5 | 数据流图标出分叉与 Δ 汇合点 |
| §5 三张新数据结构 | §3 | 字段级契约表逐字段展开 |
| §6 不造第四类报告 | §4 | 三类载体嵌入方案 |
| §7 三场景映射 | §3.4、§4 | 场景作为工具入口，不改场景算法 |
| §8 实施路径三步走 | §7 | V3.0-1/V3.0-2 拆任务，V3.0-3 留接口 |
| §9.1 口径冲突 | §9 | 90 vs 105、34 项双口径、六链称谓 |
| §9.2 八条红线 | §8 | 扩为 9 条铁律（8 红线 + 零新增采集）逐条断言 |
| §10 待拍板 D1-D5 | §6 | 已由主理人拍板，锁定不列待定 |

---

## 1. 实现思路（Implementation Approach）

### 1.1 核心技术难点

| 难点 | 本质 | 设计对策 |
| --- | --- | --- |
| **算法零改动** | 六套算法（layerScore / liugenScore / computeLEI / gateScore / getFhesDimAbn / finishTanwei）是唯一真源的生产者，任何触碰都会污染既有报告与 PEI/FEI | 派生层**只读** `evalsnap.raw` / `normalized`，不调用、不修改、不包裹算法函数；新增独立派生模块，算法所在函数体一行不动 |
| **同一事实两种叙事** | 客户与顾问看同一份 raw，但客户视图禁 raw / 禁总分 / 禁工具名，顾问视图需 raw 全量 | 闸门 B 单点分叉：派生函数在**同一输入**上产出两张卡，客户卡只带过滤字段，顾问卡带 rawTrace；分叉在渲染前完成，不在报告出口处判断身份 |
| **零新增采集** | 不能加问卷、不能加字段采集动作 | 三张派生结构全部从 `evalsnap.raw + normalized`（层 6）+ 报告体系快照 + 全维调查表**现存七列**派生；全维调查表只作静态数据字典外置，不进作答流程 |
| **不造第四类报告** | 报告出口数固定为 3 | 派生结果作为**章节片段**挂进既有渲染函数的 `_extra` 链 / 章节卡序列，复用 `buildClientReport` / `buildReportHtml` / `renderHunpoResult`，出口函数数量不变 |
| **体积硬顶** | `fhes-workspace.html` 当前 1,849,910 B，硬顶 1,850,000 B，**余量仅 90 B** | 派生逻辑**全部外置**为独立 JS 资产（沿用 `fhes-eval-p0.*.js` / `fhes-chain6-copy.*.js` 外置范式），HTML 只留 ≤90 B 的调用钩子；外置件不计入 HTML 体积预算 |
| **双端同步** | 客户端真源 + 6 副本 md5/字节全等纯 CRLF；顾问端 app.js 改后需重建 + 刷 6 锁 | 本文只写约束与验收判据（§7 任务标注触发同步/刷锁），不执行；同步只用 `cp -p`，禁 `_sync_all92.js` |

### 1.2 框架与库选型

| 场景 | 选型 | 理由 |
| --- | --- | --- |
| 派生层实现 | **原生 ES5 JavaScript（IIFE 模块 + window 命名空间）** | 与现有外置件 `fhes-eval-p0.*.js`、`fhes-chain6-copy.*.js` 完全同构；零依赖、零构建、零体积风险；只读纯函数便于独立 QA 变异验证 |
| 数据结构契约 | 普通对象字面量 + 字段级契约表（本文 §3） | 与 `evalsnap` 的 `{v, mid, normalized, raw, algoVer, ts}` 形态一致；无需 TypeScript/JSON Schema，降低门禁改动面 |
| 数据流描述 | Mermaid `flowchart` + `sequenceDiagram`（本文内联 + 独立 `.mermaid` 交付） | 与项目既有 `FHES_B6_sequence-diagram.mermaid` 等范式一致 |
| 静态门禁 | Node.js 脚本（`_v30_*_gate.js`）做正则检索 + md5/字节/CRLF 断言 | 复用项目 `_preflight_local133.js` / `_pw_*_mutation.js` 范式，零新增依赖 |
| 功能真值 | `vm` 沙箱加载外置派生件 + 构造快照夹具 | 与 EVAL-P0-BASE 的独立 QA 同法，隔离、可还原 |

### 1.3 架构模式

- **派生管道模式（Derivation Pipeline）**：`evalsnap.snap` →（`deriveResourceMap`）→ `resourceMap` →（`deriveActionCard` / `deriveGapCard`）→ 卡片片段 → 报告章节。**单向、纯函数、可重放**。
- **网关分叉模式（Gateway Fork）**：闸门 A（归一化，已存在于 `normalizeEvalProfile`）+ 闸门 B（权限过滤，本设计新增**派生层出口检查**）→ 客户/顾问两视图。
- **载体适配模式（Carrier Adapter）**：三张派生结构不新增出口，各自适配一个既有报告渲染槽（§4）。
- **失败隔离原则**：所有派生函数 `try/catch` 全吞，失败返回空片段 `''`，**永不阻断报告主渲染**（继承 `evalsnap` 外置件"异常全吞"口径）。

---

## 2. 架构总览

### 2.1 八层架构表（继承权威方案 §3，标注 V3.0 增量）

| 层 | 名称 | 来源 | V3.0 处理 | V3.0 新增落点 |
| --- | --- | --- | --- | --- |
| 层 0 | 基准层（人 / 家庭 / 资源版图 / 资源状态） | V2.0 | 保留 | — |
| 层 1 | 业务语义模型（五层 / 六根 / 家道六维 / Gate 六维本源·六链 / LEI / 十维 / R-S 主轴） | V1.2 | 保留，降级工具层 | `getFhesDimAbn`（顾问端 L214）作 `category` / `rawTrace` 只读输入 |
| 层 2 | 原始算法层（layerScore / liugenScore / computeLEI / gateScore / getFhesDimAbn / finishTanwei） | V1.2 | **不改一行** | 零落点（禁改） |
| 层 3 | 归一转换（normalizeEvalProfile） | V1.2 | 保留 | `evalsnap.normalized`（闸门 A 产物）作派生输入 |
| 层 4 | 对外输出（双视角分叉点） | V2.0 | **细化**：客户视图 / 顾问视图在此分叉 | 闸门 B 派生出口检查（客户卡过滤 / 顾问卡 raw） |
| 层 5 | 赋能度量层（PEI / FEI / Δ / 赋能账单） | V1.2 | 保留 | Δ 汇合点（V3.0-3 接口预留，本轮不实施） |
| 层 6 | 资源索引层（五类资源 × 三状态） | V2.0 | 保留，**升级为层 7 输入** | `resourceMap` 派生函数（状态语义翻译，不新算分） |
| **层 7** | **应用层（客户行动层 / 顾问服务层）** | **V3.0 新增** | **行动卡 / 诊断卡 / 服务账单 / 复盘轨迹** | **`actionCard`、`gapCard`、自测验证方法片段** |

**层 6 ↔ 层 7 边界**：层 6 输出"资源处于什么状态"（名词，`resourceMap`）；层 7 输出"该做什么"（动词，`actionCard` / `gapCard`）。**层 7 不反向写层 6，不写层 2-5**。

### 2.2 双视角数据流图（文字版 Mermaid）

```mermaid
flowchart TB
    RAW["evalsnap.snap（唯一真源）<br/>{lei,gate,dimAbn,layer,liugen,tanwei}<br/>层2产出·零改动"]
    NOR["闸门A 归一化<br/>normalizeEvalProfile（层3·保留）<br/>→ normalized{lei,gate,chain6,layer,liugen,tanwei}"]
    RM["层6 resourceMap 派生<br/>deriveResourceMap(snap, normalized)<br/>五类资源×三状态（≥70存量/50-69流量/&lt;50缺口）"]
    GB{"闸门B 权限过滤（层4分叉）<br/>客户视图=过滤后 / 顾问视图=raw<br/>b3CallerOwns 归属内核"}
    AC["层7 actionCard（客户）<br/>派生函数 deriveActionCard<br/>targetResource / verifyMethod / weeklyAction / category"]
    GC["层7 gapCard（顾问）<br/>派生函数 deriveGapCard<br/>gapResource / rawTrace / recommendScene / regulation / serviceAction"]
    SR["客户视图三大载体<br/>自查报告(rptPersonalReportHtml)<br/>专项结果(renderHunpoResult)"]
    CR["顾问视图载体<br/>顾问报告(buildReportHtml / buildClientReport)"]
    DELTA["层5 Δ 改善量（双视角汇合）<br/>V3.0-3 接口预留·本轮不实施"]
    SURVEY["全维调查表现存七列<br/>本源维度/第二级/第三级/类别问题/<br/>核心风险信号/靶向调节/客户自测验证方法<br/>（静态外置数据字典·零采集）"]

    RAW --> NOR --> RM --> GB
    GB -->|客户：过滤后| AC
    GB -->|顾问：raw + 归属校验| GC
    SURVEY -.->|verifyMethod / weeklyAction / regulation| AC
    SURVEY -.->|regulation / rawTrace 佐证| GC
    AC --> SR
    GC --> CR
    SR --> DELTA
    CR --> DELTA
    DELTA --> VIEW["同一份事实，两种叙事"]
```

**关键约束**：闸门 B 是**唯一分叉点**。客户视图的所有派生字段必须在 `deriveActionCard` 内完成过滤（禁 raw / 禁总分 / 禁工具名 / 六链标准称谓），不得依赖渲染层"记得隐藏"。顾问视图的 `gapCard` 必须经 `b3CallerOwns(callerUid, ownerUid)` 返回 true 才产出，否则返回空片段。

### 2.3 三场景在派生链上的定位（权威方案 §7）

| 场景 | 现状锚点 | V3.0 应用定位 | 派生层角色 |
| --- | --- | --- | --- |
| 探微（快速报告） | `finishTanwei` L14370 | 资源缺口初筛入口 | 提供 `tanwei.indices` 作 `resourceMap` 数字/精神资源派生输入 |
| 问道（适配改善） | `finishWendao` L13365 | 缺口验证 + 现场练习 | 提供 `lei` / 57 题作答证据作 `verifyMethod` 命中佐证 |
| 日新（精报告） | `finishWeiyisheng` L14237 | 全量资源版图 + 复盘 | 提供 `gate` / `dimAbn` 作 `resourceMap` 关系/物质资源派生输入 |

**场景算法零改动**：三个 `finish*` 只作为快照生产者，派生层在其之后读取 `evalsnap`，不改函数体、不改落盘键。

---

## 3. 派生层设计（字段级契约）

### 3.1 派生函数归属与输入/输出总表

| 派生函数 | 所在层 | 建议外置文件 | 输入 | 输出 | 挂载报告槽 |
| --- | --- | --- | --- | --- | --- |
| `deriveResourceMap(snap, normalized)` | 层 6（升级为层 7 输入） | `publish-personal/fhes-v30-derive.<hash>.js` | `evalsnap.raw` + `evalsnap.normalized` | `resourceMap`（五类资源 × {status,delta,source}） | 不直接渲染，供两张卡派生 |
| `deriveActionCard(rm, snap, normalized, mid)` | 层 7 客户行动层 | 同上 | `resourceMap` + `normalized.chain6` + 全维调查表现存列 | `actionCard` 或 `''`（失败隔离） | 自查报告 `_extra` 链 + 专项结果片段 |
| `deriveGapCard(rm, snap, normalized, ownerUid)` | 层 7 顾问服务层 | 同上 | `resourceMap` + `evalsnap.raw`（层 2/4）+ 全维调查表现存列 | `gapCard` 或 `''`（归属/失败隔离） | 顾问报告 `buildReportHtml` 章节卡 |
| `deriveVerifyMethods(gapResource, surveyRows)` | 层 7 客户行动层（C2） | 同上 | 缺口资源类型 + 全维调查表"客户自测验证方法"列 | 1-3 条字符串数组 | 专项结果 / 自查报告行动卡 `verifyMethod` |
| `b3CallerOwns(callerUid, ownerUid)` | **既有 relay 归属内核（层 4 权限）** | `fhes-relay-svc/server.js` L500 | 调用方 uid + 行主 uid | boolean | 顾问卡派生前置闸（本设计**只读调用，不修改**） |

> **派生函数落点说明**：全部落在**层 7 外置 JS 资产**（`fhes-v30-derive.<hash>.js`），以 `window.FHES_V30` 命名空间暴露；客户端与顾问端各加载一份同源副本（顾问端外置件放 `src/consultant/assets/` 或沿用现有一体化嵌入，具体由实施轮定，但**逻辑同源、哈希同值**）。HTML/app.js 只新增调用钩子。

### 3.2 resourceMap 字段契约（继承 V2.0，作应用输入）

| 字段名 | 类型 | 取值域 | 数据来源 | 可见性 | 派生规则 |
| --- | --- | --- | --- | --- | --- |
| `intrinsic.status` | string | `"存量"｜"流量"｜"缺口"` | `normalized.layer.dims` 五层 health 均值 + `normalized.liugen.dims` | 客户（版图）/ 顾问（raw 溯源） | 对 `normalized.layer.dims` 各健康值取均值 → 语义翻译：`≥70` 存量 / `50-69` 流量 / `<50` 缺口。**不新算分** |
| `intrinsic.delta` | number (±n) | 整数增量 | 层 5 Δ（两次快照差值） | 客户（轨迹）/ 顾问 | `delta = 本次均值 − 上次均值`；V3.0-3 接口预留，本轮缺省 0（不实施 Δ 渲染） |
| `intrinsic.source` | string | `"五层均值｜34项体感"` | 层 2/层 3 | 顾问视图可见；**客户视图禁显 source 的工具名** | 固定枚举字符串，标识派生证据来源 |
| `relational.status` | string | 同上三态 | `normalized.gate.dims` 均值 + 关系密度 | 同上 | Gate 六维 health 均值 → 语义翻译三态 |
| `relational.delta` | number | 整数增量 | 层 5 Δ | 同上 | 同上 |
| `relational.source` | string | `"Gate均值｜关系密度"` | 层 2/层 3 | 同上 | 固定枚举 |
| `material.status` | string | 同上三态 | `normalized.lei` + `normalized.gate`（财务规划/赛道契合） | 同上 | LEI 健康值 + Gate 事业维 → 语义翻译三态 |
| `material.delta` | number | 整数增量 | 层 5 Δ | 同上 | 同上 |
| `material.source` | string | `"财务规划｜赛道契合"` | 层 2/层 3 | 同上 | 固定枚举 |
| `digital.status` | string | 同上三态 | `normalized.tanwei.indices` 洞察判断力 | 同上 | 洞察判断力指数 health → 语义翻译三态 |
| `digital.delta` | number | 整数增量 | 层 5 Δ | 同上 | 同上 |
| `digital.source` | string | `"洞察判断力"` | 层 2/层 3 | 同上 | 固定枚举 |
| `spiritual.status` | string | 同上三态 | `normalized.tanwei.hunpo` 意义感 + `normalized.gate` 家族维 | 同上 | 人生叙事整合 + 意义感 health → 语义翻译三态 |
| `spiritual.delta` | number | 整数增量 | 层 5 Δ | 同上 | 同上 |
| `spiritual.source` | string | `"人生叙事整合｜意义感"` | 层 2/层 3 | 同上 | 固定枚举 |

> **状态翻译判据锁定**：`status` 一律对 **normalized 的 0-100 health 值**做 `≥70 / 50-69 / <50` 翻译，**不对 raw 失衡分翻译**（raw 五层满 90，见 §9.1）。这是"状态不是新算出来的分数，而是对现有 normalized 值的语义翻译"（V2.0 §5）的精确落点。

### 3.3 actionCard 客户行动卡字段契约（V3.0 新增）

| 字段名 | 类型 | 取值域 | 数据来源 | 可见性 | 派生规则 |
| --- | --- | --- | --- | --- | --- |
| `targetResource` | string | `"intrinsic"｜"relational"｜"material"｜"digital"｜"spiritual"` | `resourceMap` | 客户视图 | 取 `resourceMap` 中 `status==="缺口"` 的类型；多个缺口按 `source` 优先级排序，最多出 1 张主卡 |
| `verifyMethod` | string[] | 长度 1-3，纯自测描述 | 全维调查表"客户自测验证方法"列 | 客户视图 | 按 `targetResource` 对应的本源维度/第二级/第三级匹配调查表行，取该列 1-3 条；**不含 raw 分、不含工具名、不含医疗诊断词** |
| `weeklyAction` | string | 单条可执行动作 | 全维调查表"靶向调节与健康管理方向"列 | 客户视图 | 取匹配行该列，**客户化转写**：去专业术语、去 L1/L2/L3 层级代号、转"本周做什么"句式 |
| `category` | string | 六维本源关注度短板定位称谓 | `normalized.chain6.dims` / `getFhesDimAbn` | 客户视图 | **强制六链标准称谓**："六维本源关注度／短板定位"，**禁"46 子维健康度分"**（红线条目），只给定位不显示分 |
| `visibility` | string | 固定 `"customer"` | 闸门 B | 内部标记 | 客户卡恒为 `"customer"`；派生函数出口自检：若字段含 raw/工具名 → 丢弃该字段并记门禁告警 |

**客户视图红线自检清单（派生函数出口强制执行）**：
1. 无总分（无全局加权分数字段）；
2. 无医疗诊断词（禁"抑郁/焦虑症/病理/诊断"等，用"状态信号/关注"替代）；
3. raw 不进客户视图（禁 `rawScore`、`imbalance`、`attention` 数值）；
4. 工具名不进客户视图（禁"五层/六根/六指数/L1-L5/M0-M6/46 子维"等字面）；
5. 六链称"六维本源关注度／短板定位"。

### 3.4 gapCard 顾问诊断卡字段契约（V3.0 新增）

| 字段名 | 类型 | 取值域 | 数据来源 | 可见性 | 派生规则 |
| --- | --- | --- | --- | --- | --- |
| `gapResource` | object | `{type, status}` | `resourceMap` | **仅顾问视图** | 取 `status==="缺口"` 的资源类型 + 状态，可多条 |
| `rawTrace` | object | `{chain, layer, index, rawValue}` | 层 2/层 4 `evalsnap.raw`（`dimAbn` / `layer.scores` / `tanwei.indices`） | **仅顾问视图** | 缺口资源 → 溯源到具体本源链（本源维度列）+ 五层原始值 + 指数原始值；保留 raw 数值供顾问诊断 |
| `recommendScene` | string[] | `"探微"｜"问道"｜"日新"` 子集 | 层 1 场景映射（§2.3） | 仅顾问视图 | 按缺口类型推荐：初筛→探微、验证→问道、全量→日新 |
| `regulation` | string | 专业版调节方向 | 全维调查表"靶向调节与健康管理方向"列 | 仅顾问视图 | 取匹配行原列（专业版，可含 L1/L2/L3 层级代号，顾问可见） |
| `serviceAction` | string[] | 履约/巡访/发码/计划 子集 | 现有服务工具目录（顾问履约工作台/巡访/发码中心/成长计划面板） | 仅顾问视图 | 按 `recommendScene` + 缺口严重度映射建议服务动作；**只给建议，不自动触发服务动作** |
| `visibility` | string | 固定 `"consultant"` | 闸门 B + `b3CallerOwns` | 内部标记 | 顾问卡恒为 `"consultant"`；派生入口校验 `b3CallerOwns(callerUid, ownerUid)===true`，否则整卡返回 `''` |

**顾问视图权限铁律**：`rawTrace` 是唯一携带 raw 数值的字段，**只允许出现在顾问报告出口**；客户身份请求顾问视图一律由 `b3CallerOwns` 拒止（客户 uid ≠ owner 且非其绑定顾问 → false → 空片段 + 门禁告警）。

### 3.5 全维调查表数据字典外置契约

| 项 | 值 |
| --- | --- |
| 源文件 | `全维调查表_结构分析.md`（535,292 B，六张同构表） |
| 现存七列 | `本源维度` / `对应FHES评估体系第二级` / `对应FHES评估体系第三级` / `类别问题` / `核心风险信号（类型）` / `靶向调节与健康管理方向` / `客户自测验证方法` |
| 外置形态 | 派生层内嵌**静态映射表** `SURVEY_ROWS`（只保留派生所需四列：本源维度 / 第二级 / 第三级 / 靶向调节 / 客户自测验证），不新增任何采集/作答入口 |
| 匹配键 | `(本源维度, 对应FHES第二级, 对应FHES第三级)` 三元组 ← 由 `normalized.chain6.dims` 的维度键 + `resourceMap.source` 反查 |
| 零采集保证 | 该映射表只被 `deriveActionCard` / `deriveGapCard` 读取，**不出现在任何问卷渲染函数、不新增 localStorage 键、不上云** |

---

## 4. 报告载体嵌入方案（不造第四类报告）

### 4.1 载体映射总表

| 派生结构 | 载体报告 | 载体函数（真源坐标） | 嵌入点 | 出口数变化 |
| --- | --- | --- | --- | --- |
| `actionCard`（C1-C3） | 自查报告 | `renderQuizSelfReport` L17222-17251 → `rptPersonalReportHtml` L21030 | `_extra` 链（L17235-17246）追加一位 | 0 |
| 自测验证方法（C2） | 专项结果 | `renderHunpoResult`（报告体系 §2.3） | 结果页十值区之后追加验证方法片段 | 0 |
| `gapCard`（A1-A3） | 顾问报告 | 客户端 `buildClientReport` L21846-21987；顾问端 `buildReportHtml` L10189-10283 | 章节卡序列中"五、行动方案/评估摘要"前插入一卡 | 0 |

### 4.2 actionCard → 自查报告嵌入

- **嵌入点**：`renderQuizSelfReport` 的 `_extra` 链（当前顺序：`rptSelfSystemRadarHtml` → `rptTenValueSectionHtml` → `selfReportInterpret` → `selfReportFreeSymptom` → `rptEmotionBodyHtml` → `rptEmotionModuleHtml` → `rptDwellingHtml` → `rptBaseCondHtml` → `scBuildReportHtml`，L17235-17246），在 `selfReportInterpret` 之后追加一位：
  ```js
  try{ if(window.FHES_V30&&FHES_V30.renderActionCard) _extra+=FHES_V30.renderActionCard('me'); }catch(e){}
  ```
- **渲染函数挂载**：`FHES_V30.renderActionCard(mid)` 内部读 `FHES_EVAL.readEvalSnap(mid)` → `deriveResourceMap` → `deriveActionCard` → 返回 HTML 片段；失败返回 `''`。
- **不改出口数**：不新增函数到 `window` 的报告出口清单，不新增页签；片段并入 `_extra` 字符串交 `rptPersonalReportHtml(mid, _extra)` 统一包裹。
- **客户红线**：片段只含 `targetResource` / `verifyMethod` / `weeklyAction` / `category`，`deriveActionCard` 出口已过滤 raw/总分/工具名。

### 4.3 自测验证方法 → 专项结果嵌入

- **嵌入点**：`renderHunpoResult(hp, mid)` 十值分组 + 十维雷达 + 34 项体感对应之后，追加"缺口自测验证"片段。
- **挂载方式**：`FHES_V30.renderVerifyMethods(mid)` 读 `resourceMap` 缺口 → `deriveVerifyMethods` → 渲染 1-3 条自测方法。
- **不改出口数**：复用 `renderHunpoResult` 单一出口，仅在其返回 HTML 尾部追加；无新按钮、无新页签。
- **专项无总分口径继承**：专项"十值无单一综合分"（`asmtScoreOf('hunpo')` 返回 null）不变，验证方法片段**不引入任何综合分**。

### 4.4 gapCard → 顾问报告嵌入

- **客户端载体**（`buildClientReport` L21846-21987）：在"五、行动方案"（`crSec5`，L21968 附近为"四、顾问结论与随访安排"，L21977 为"六、评估过程摘要"）之前插入 `crSecGap` 卡：
  ```js
  try{ if(window.FHES_V30&&FHES_V30.renderGapCard) h+=FHES_V30.renderGapCard(s, rptMidOf(s)); }catch(e){}
  ```
- **顾问端载体**（`buildReportHtml` L10189-10283）：在"四、顾问结论与随访安排"（L10277）之后、"五、评估过程摘要"（L10283）之前插入同源卡：
  ```js
  try{ if(window.FHES_V30&&FHES_V30.renderGapCard) h+=FHES_V30.renderGapCard(s, (s.client&&s.client.id)); }catch(e){}
  ```
- **挂载方式**：`FHES_V30.renderGapCard(s, ownerUid)` 先做闸门 B + `b3CallerOwns` 校验（顾问端由 relay 只读代理端点保证调用方已是绑定顾问；客户端"家·主页"场景 owner 为本人），再 `deriveGapCard` → 渲染 rawTrace 溯源表。
- **不改出口数**：`buildClientReport` / `buildReportHtml` 函数签名与返回类型不变；`genReportSnap`（L9863-9955）**不改快照结构**（gapCard 在渲染期派生，不写进 `reportSnap`，避免污染已发布报告与唯一编号）。
- **raw 隔离**：`rawTrace` 只在顾问报告函数内渲染；自查报告出口永不调用 `renderGapCard`。

### 4.5 报告出口数不变的验收口径

| 检查项 | 判据 |
| --- | --- |
| 报告类型数 | 静态检索确认仍为 3 类（自查 / 顾问 / 专项），无第四类出口函数/页签/按钮 |
| `genReportSnap` 快照字段 | 不变（不含 `actionCard` / `gapCard` 键） |
| 报告渲染函数清单 | `renderQuizSelfReport` / `rptPersonalReportHtml` / `buildClientReport` / `buildReportHtml` / `renderHunpoResult` 数量与名字不变 |
| HTML 体积 | `fhes-workspace.html` ≤ 1,850,000 B（当前 1,849,910 B，余量 90 B，钩子必须外置） |

---

## 5. 权限与数据流（闸门 A/B + b3CallerOwns）

### 5.1 闸门在派生链上的生效点

| 闸门 | 既有/新增 | 真源坐标 | 在 V3.0 派生链上的作用 |
| --- | --- | --- | --- |
| **闸门 A 归一化** | 既有 | `fhes-eval-p0.*.js` L138 `normalizeEvalProfile` | 把 `evalsnap.raw` 六槽转为 `normalized`（0-100 health）；派生层只读其结果，不修改 |
| **闸门 B 权限过滤** | 既有内核 + **派生出口新增检查** | relay `b3CallerOwns` L500；派生层新增 `gateB()` | 客户卡过滤 raw/工具名/总分；顾问卡校验归属；**分叉唯一入口** |
| **闸门 C Δ + 资源索引** | V2.0（本轮部分继承） | 层 5 Δ + 层 6 `resourceMap` | Δ 为 V3.0-3 汇合点，本轮只留 `delta=0` 占位，不渲染轨迹 |

### 5.2 b3CallerOwns 归属内核（只读调用，不修改）

```js
// fhes-relay-svc/server.js L500（现状，V3.0 不改）
function b3CallerOwns(callerUid, ownerUid) {
  if (!callerUid || !ownerUid) return false;
  if (String(callerUid) === String(ownerUid)) return true;          // 本人
  var a = b3AdvisorOf(ownerUid);
  return !!(a && String(a.advisor) === String(callerUid));           // 可信绑定顾问
}
```

- **顾问视图**（`gapCard`）：派生入口 `gateB('consultant', callerUid, ownerUid)` → 调 `b3CallerOwns` → true 才产出 `rawTrace`；false 返回 `''` + 门禁告警。
- **客户视图**（`actionCard`）：派生入口 `gateB('customer', ...)` → 恒过滤 raw 字段；客户 uid 访问顾问视图（即请求 `renderGapCard` 且 `b3CallerOwns` 为 false）→ 拒止。
- **relay 侧**：三个只读端点（`/api/submit` 等）已强制登录态 + `b3CallerOwns` 绑定顾问鉴权（app.js L550 注脚），V3.0 **复用不重建**。

### 5.3 视图分叉与 Δ 汇合实现口径

```mermaid
sequenceDiagram
    participant ALGO as 层2算法（零改）
    participant SNAP as evalsnap（唯一真源）
    participant A as 闸门A normalizeEvalProfile
    participant RM as 层6 deriveResourceMap
    participant B as 闸门B gateB + b3CallerOwns
    participant AC as 层7 deriveActionCard（客户）
    participant GC as 层7 deriveGapCard（顾问）
    participant D as 层5 Δ（V3.0-3 预留）

    ALGO->>SNAP: 六套算法产 raw
    SNAP->>A: raw 六槽输入
    A-->>RM: normalized（0-100 health）
    RM-->>B: resourceMap（五类×三状态，语义翻译不新算分）
    B->>AC: 过滤后视图（无raw/无总分/无工具名）
    B->>GC: raw 视图（需 b3CallerOwns=true）
    AC-->>D: 客户读 Δ（本轮 delta=0 占位）
    GC-->>D: 顾问读 Δ（本轮 delta=0 占位）
    D-->>AC: V3.0-3 部署后：缺口→流量→存量轨迹（客户叙事）
    D-->>GC: V3.0-3 部署后：干预有效·服务可证明（顾问叙事）
```

**汇合口径**：两张卡各自带 `delta` 字段（本轮为 0），字段来源同为层 5 Δ；V3.0-3 上线时只替换 delta 的实际计算，不改两卡字段结构——这是"在 Δ 改善量上汇合"的可插拔落点。

---

## 6. 决策表 D1-D5（已拍板，锁定不列待定）

| 编号 | 问题 | 拍板值 | 依据 | 对架构的约束影响 |
| --- | --- | --- | --- | --- |
| **D1** | 本轮交付边界 | **直接进立项**：范围 = V3.0-1 客户行动卡 + V3.0-2 顾问诊断卡；V3.0-3 Δ 复盘为后续依赖切片 | 主理人拍板（覆盖权威方案 §10 的"建议①仅方案定稿"） | 本文 §7 任务只覆盖 V3.0-1/V3.0-2；`delta` 字段保留占位但**不实施** Δ 渲染，V3.0-3 另轮立项 |
| **D2** | 客户行动卡的行动数据来源 | **全维调查表现成列** | 零新增采集铁律；现成资产 | 派生层只做静态映射表 `SURVEY_ROWS`，不新增问卷/作答/localStorage 键/上云 |
| **D3** | 五层满分口径冲突处理 | **代码为准，文档随改** | 权威方案 §9.1 建议①；真码 `LAYER_MAX={body:15,sense:15,action:15,social:15,balance:30}` 合计 **90**（非 V2.0 文档的 105） | 资源状态阈值 70/50 只对 `normalized` 0-100 health 翻译；文档标注 90/105 差异但**本轮不改算法、不改阈值常量** |
| **D4** | 是否新增第四类报告 | **复用三类，不造第四类** | 权威方案 §6；报告体系 V3.9.132 三类底座 | 三张派生结构全部作为**章节片段**挂进既有渲染函数；报告出口数、快照结构不变 |
| **D5** | 可视化产出 | **要**（方案阶段已产出，引用即可） | 主理人拍板；权威方案 §4.3 双闭环图 + §3 八层表已产出 | 本文 §2.2 Mermaid 图 + §2.1 八层表为引用落地；不重复造图，实施轮按此为准 |

---

## 7. 实施任务分解（底稿 · 待授权预案）

> **性质声明**：以下 T1-T5 是**待授权实施的预案**，不是已执行。任何改码、副本同步、门禁刷锁、部署均须另轮显式授权（§10）。所有坐标基于本文.code 基线，实施轮须重新核对 md5。

### T1 · 派生层基座与外置资产骨架

| 项 | 内容 |
| --- | --- |
| 改动文件 | 新增 `publish-personal/fhes-v30-derive.<hash>.js`（派生函数 + `SURVEY_ROWS` 静态映射 + `window.FHES_V30` 命名空间）；新增 `docs/FHES_V30_class-diagram.mermaid`、`docs/FHES_V30_sequence-diagram.mermaid`；新增门禁脚本 `_v30_derive_gate.js` |
| 改动坐标 | 外置件新建（IIFE，ES5，异常全吞）；门禁脚本注册到现有 `_preflight_local133.js` 子集 |
| 依赖 | 无（前置：V2.0 第一步 resourceMap 字段已可独立读取——本轮以派生实现等价替代） |
| 验收判据 | ① 外置件 `node --check` 通过；② `window.FHES_V30` 暴露 5 个派生/渲染函数；③ `SURVEY_ROWS` 七列只读、无 localStorage 写；④ 纯函数对构造快照输出确定、幂等 |
| 副本同步/刷锁 | 外置件为新增，**不改 HTML/app.js** → 不触发 6 副本同步、不刷锁 |
| 优先级 | P0 |

### T2 · V3.0-1 客户行动卡落地（自查报告 + 专项结果）

| 项 | 内容 |
| --- | --- |
| 改动文件 | `publish-personal/fhes-workspace.html`（仅插入 ≤90 B 调用钩子 ×2）；`publish-personal/fhes-v30-derive.<hash>.js`（`deriveActionCard` / `deriveVerifyMethods` / `renderActionCard` / `renderVerifyMethods`）；`publish-personal/fhes-chain6-copy.<hash>.js`（复用现有六链称谓，必要时补 `category` 取值）；同步 6 副本 |
| 改动坐标 | `_extra` 链 L17235-17246（L17241 `selfReportInterpret` 之后插入 `renderActionCard`）；`renderHunpoResult` 十值区尾部插入 `renderVerifyMethods`；**算法函数 L8818/L8829 等零触碰** |
| 依赖 | T1 |
| 验收判据 | ① 自查报告出 1 张行动卡（含 4 字段）；② 专项结果出 1-3 条自测验证方法；③ 客户片段静态检索无 raw/总分/工具名/医疗词（红线条目）；④ `rptPersonalReportHtml` / `renderHunpoResult` 出口数不变；⑤ HTML ≤1,850,000 B |
| 副本同步/刷锁 | **触发**：真源 + 6 副本 `cp -p` 同步（md5/字节全等纯 CRLF，禁 `_sync_all92.js`）；刷新客户端在用门禁锁指纹（含自指闭环） |
| 优先级 | P0 |

### T3 · V3.0-2 顾问诊断卡落地（顾问报告双端）

| 项 | 内容 |
| --- | --- |
| 改动文件 | `src/consultant/app.js`（插入 1 处 `renderGapCard` 调用钩子）；`publish-personal/fhes-workspace.html`（`buildClientReport` 插入 1 处钩子）；外置派生件（追加 `deriveGapCard` / `renderGapCard`）；顾问端重建 `src/consultant/*.html` + 3 副本 + 6 锁 |
| 改动坐标 | 顾问端 `buildReportHtml` L10277-10283（"四、顾问结论"后、"五、评估摘要"前）；客户端 `buildClientReport` L21968-21977（`crSec4`/`crSec6` 之间）；`genReportSnap` L9863-9955 **不改**；`b3CallerOwns` L500 **不改** |
| 依赖 | T1（T2 非强依赖，可与 T2 并行；双端钩子互不冲突） |
| 验收判据 | ① 顾问报告出 1 张 gapCard（含 6 字段 + rawTrace 溯源）；② `b3CallerOwns=false` 时整卡返回空 + 告警；③ 客户身份访问顾问视图拒止；④ `reportSnap` 结构零变化；⑤ 报告出口数不变 |
| 副本同步/刷锁 | **触发**：顾问端 `app.js` 改后 `_rebuild_cons_p202.js` 重建 + 刷 6 锁 + 同步 3 副本；客户端同步 6 副本 + 刷客户端锁 |
| 优先级 | P0 |

### T4 · 门禁、变异与独立 QA（fresh eyes）

| 项 | 内容 |
| --- | --- |
| 改动文件 | 新增 `_v30_mutation.js`（4 类变异器）；新增 `docs/FHES_V30_QA_RESULT.md`；复用 `_preflight_local133.js` / `_smoke_all.js` 等既有门禁 |
| 改动坐标 | 隔离副本目录（OS 临时目录 / `_qa_v30/`），**零生产云写** |
| 依赖 | T2、T3 |
| 验收判据 | ① 9 条铁律静态断言全绿；② 功能真值断言全绿；③ 4 类变异**真红**（raw 泄漏/工具名泄漏/第四类报告/绕过 `b3CallerOwns`）；④ 零假绿（阴性对照）；⑤ 全量冒烟无回归 |
| 副本同步/刷锁 | 不触发（隔离目录） |
| 优先级 | P0 |

### T5 · 部署授权申请与线上逐字节取证（另轮）

| 项 | 内容 |
| --- | --- |
| 改动文件 | 部署前硬核验报告 + 线上取证脚本（写好不执行）；`docs/FHES_V30_DEPLOY_REPORT.md`（模板） |
| 改动坐标 | 部署脚本只写不跑；待主理人授权后执行 |
| 依赖 | T4 全绿 |
| 验收判据 | 授权后：客户端 6QA9X 静态站 + 顾问端/lrDReX 逐字节取证、md5/字节/CRLF 一致、门禁全绿 |
| 副本同步/刷锁 | 部署轮按授权范围执行 |
| 优先级 | P1（**须显式授权才启动**） |

### 任务依赖图

```mermaid
graph LR
    T1[T1 派生层基座] --> T2[T2 V3.0-1 客户行动卡]
    T1 --> T3[T3 V3.0-2 顾问诊断卡]
    T2 --> T4[T4 门禁/变异/QA]
    T3 --> T4
    T4 --> T5[T5 部署授权+取证]
    T5 -.另轮显式授权.-> GO((授权闸口))
```

> T2/T3 可并行（钩子落在不同函数、不同文件段），仅共同依赖 T1；T5 是授权闸口，未授权不启动。

---

## 8. 门禁与测试策略（9 条铁律 · 静态检索 + 功能真值 + 变异真红）

### 8.1 九条铁律 → 断言映射

> 权威方案 §9.2 为 8 条红线，本设计加"零新增采集"合计 **9 条铁律**（零新增采集源自权威方案 §5"不新增任何问卷或采集动作"）。

| # | 铁律 | 静态检索断言（`_v30_derive_gate.js`） | 功能真值断言 | 变异用例（见 §8.3） |
| --- | --- | --- | --- | --- |
| 1 | **无总分** | 客户卡渲染路径检索 `total\|score\|综合评分\|加权` 字段输出 = 0 | 构造快照渲染 `renderActionCard`，断言输出 HTML 无总分数字 | M1 |
| 2 | **无医疗诊断** | 客户片段检索 `抑郁\|焦虑症\|病理\|诊断\|治疗` = 0 | 语法夹具断言命中医疗词时 `deriveActionCard` 过滤该字段 | M1 |
| 3 | **raw 不进客户视图** | 客户卡渲染路径检索 `raw\|rawScore\|imbalance\|attention` 数值字段 = 0 | 构造含 raw 的快照，断言客户卡 HTML 不含 raw 数值 | **M1（重点）** |
| 4 | **工具名不进客户视图** | 客户片段检索 `五层\|六根\|六指数\|L1-L5\|M0-M6\|46 子维` = 0 | 断言 `weeklyAction` 经客户化转写后无工具名 | **M2（重点）** |
| 5 | **六链标准称谓** | 客户片段 `category` 含"六维本源关注度\|短板定位"，且禁"46 子维健康度分" | `category` 固定枚举值断言 | M2 |
| 6 | **算法一行不改** | 六算法函数体 md5 与基线一致（L8818/L8829 等 + computeLEI/gateScore/getFhesDimAbn/finishTanwei） | 构造输入，六算法输出与基线快照逐字段相等 | 变异器尝试改算法体 → 门禁红 |
| 7 | **不造第四类报告** | 报告出口函数数 = 5（§4.5）；无新增页签/按钮/报告类型名；`reportSnap` 字段数不变 | 报告类型枚举断言 = 3 | **M3（重点）** |
| 8 | **归属隔离** | `renderGapCard` 调用前必须经 `gateB('consultant',...)` → `b3CallerOwns` | 构造 `callerUid≠owner 且非顾问` → 输出 `''` + 告警 | **M4（重点）** |
| 9 | **零新增采集** | 派生件检索 `localStorage.setItem\|问卷\|作答\|new Key\|上云` = 0；`SURVEY_ROWS` 只被两派生函数读取 | 渲染行动卡前后 localStorage 键数不变 | 变异器注入采集调用 → 门禁红 |

### 8.2 功能真值断言（vm 沙箱，零云写）

- **夹具**：构造 3 组 `evalsnap`（全缺口 / 混合 / 全存量），每组含 raw 六槽 + normalized。
- **断言 A（resourceMap）**：五类资源 status 与 `normalized` health 阈值映射正确（≥70 存量 / 50-69 流量 / <50 缺口）。
- **断言 B（actionCard）**：4 字段齐全；`verifyMethod` 长度 1-3；`weeklyAction` 无工具名；`category` 为标准称谓。
- **断言 C（gapCard）**：6 字段齐全；`rawTrace` 含 raw 值；`b3CallerOwns=true` 才产出。
- **断言 D（幂等/失败隔离）**：同一快照重复派生结果一致；缺字段快照返回 `''` 不抛错、不阻断报告主渲染。

### 8.3 变异测试真红设计（如何证明断言捕获真实违规，零假绿）

| 变异 | 注入方式（隔离副本） | 期望断言结果 | 真红判据 | 阴性对照（零假绿） |
| --- | --- | --- | --- | --- |
| **M1 raw 泄漏进客户视图** | 在 `deriveActionCard` 输出对象注入 `rawScore: snap.raw.layer.total` | 铁律 #1/#3 断言应 FAIL | 门禁必须红；若仍绿 = 断言假绿 | 未注入的原始副本必须全绿 |
| **M2 工具名泄漏** | 将 `weeklyAction` 改为直接取调查表原列（含"L2刮痧"等 L 代号） | 铁律 #4/#5 断言应 FAIL | 门禁必须红 | 客户化转写生效的原始副本全绿 |
| **M3 第四类报告新增** | 新增 `renderResourceMapReport()` 出口函数 + 自查中心第 5 页签 | 铁律 #7 断言应 FAIL | 出口数/报告类型断言必须红 | 三类出口的原始副本全绿 |
| **M4 绕过 b3CallerOwns** | 删除 `renderGapCard` 内的 `gateB('consultant',...)` 前置校验 | 铁律 #8 断言应 FAIL | 构造非顾问 uid 应被拒止，变异后必须产出 raw → 断言红 | 保留校验的原始副本全绿 |

**零假绿保证**：每组变异配一份**阴性对照**（未变异副本），断言必须全绿；只有"变异红 + 对照绿"同时成立才判定断言有效。所有变异在 OS 临时目录 / `_qa_v30/` 隔离副本上执行，**零生产云写、零真源污染**（继承项目 M 系列变异范式）。

---

## 9. 风险与约束

### 9.1 五层口径冲突（90 vs 105）

| 项 | 事实 | 风险 | 处置（D3 锁定） |
| --- | --- | --- | --- |
| 五层满分 | V2.0 PDF §2 写"105 定标（≥70 明显失衡 / ≥49 偏弱）"；真码 `LAYER_MAX={body:15,sense:15,action:15,social:15,balance:30}` 合计 **90**（`normLayer` 也用 `/90` 归一） | 若按 105 翻译资源状态阈值，70/50 判据会漂移 | **代码为准文档随改**：本轮只标注差异，不改算法、不改阈值；`resourceMap` 状态只对 normalized 0-100 health 翻译，绕开 raw 满分口径 |
| 六根满分 | 六根 `total` 满 90，`normLiugen` 用 `/90` | 同上 | 同上，不交叉 |

### 9.2 34 项双口径禁交叉

| 口径 | 用途 | 禁区 |
| --- | --- | --- |
| 客户体感口径 | 客户视图叙事（自查报告 / 专项结果 / actionCard） | 只用体感叙事，**禁**引本源链原始分/关注度数值 |
| 顾问本源链口径 | 顾问视图叙事（顾问报告 / gapCard rawTrace） | 只用本源链叙事，**禁**把 raw 关注度分写进客户视图 |

同一 S01-S34 编号在两视图含义不同，派生层通过 `gateB` 分叉隔离，**严禁交叉引用**。

### 9.3 V3.0-3 Δ 复盘依赖两次快照

- Δ 改善量依赖两次 `evalsnap` 快照（V1.2 §09 已定 delta 早于 PEI，V2.0 §9 要求 delta 早于 resourceMap）。
- 现状为单快照，`resourceMap.delta` 本轮置 0 占位；**V3.0-3 需两次快照齐备后另轮实施**，本设计只留字段接口不改渲染。
- 风险：若 V3.0-3 提前上而快照不足，轨迹为空——需在 V3.0-3 立项时单独验快照留存。

### 9.4 体积预算上限 1,850,000 B

| 项 | 值 |
| --- | --- |
| 当前 `fhes-workspace.html` | 1,849,910 B |
| 硬顶 | 1,850,000 B |
| **余量** | **90 B** |
| 对策 | 派生逻辑**全外置**（`fhes-v30-derive.<hash>.js`），HTML 仅留 ≤90 B 钩子；钩子须最简（单行 `try{...}catch(e){}`），超出即需外置更彻底 |

### 9.5 其他约束

- **算法零改**：六算法函数体 md5 不变（铁律 #6）。
- **报告出口零增**：三类不变（铁律 #7）。
- **零采集**：无新问卷/localStorage/上云键（铁律 #9）。
- **双端同步**：客户端真源 + 6 副本 md5/字节全等纯 CRLF，`cp -p` 同步；顾问端 app.js 改后 `_rebuild_cons_p202.js` 重建 + 刷 6 锁（实施轮约束，本文不执行）。

---

## 10. 实施授权边界声明

1. **本文性质**：V3.0 双视角应用模型的**架构设计 + 实施底稿 V1.0**，供主理人审批的**立项预案**。
2. **本文未执行**：未修改任何产品源码、未同步任何副本、未刷新任何门禁锁、未部署、未做任何线上写、未 git commit。本文所有坐标与 md5 为只读测绘基线。
3. **授权要求**：T1-T5 任何一项的实际执行（改码 / 副本同步 / 门禁刷锁 / 部署 / 线上写）**须主理人另轮显式授权**；T5 为授权闸口，未授权不得启动。
4. **只读约束继承**：实施轮须继续遵守"算法一行不改、不造第四类报告、零新增采集、双视角分叉、归属隔离"五条硬约束；任何偏离须回主理人裁决。
5. **口径以代码为准**：D3 锁定下，若实施中发现文档与代码冲突（如 90/105），以真码为准、文档随改，本轮不改算法常量。

---

## 附录 A · 关键真码坐标基线（只读测绘，实施轮须复核 md5）

| 文件 | 坐标 | 内容 | V3.0 态度 |
| --- | --- | --- | --- |
| `publish-personal/fhes-workspace.html` | L8079 / L8870 | `LAYER_MAX={body:15,sense:15,action:15,social:15,balance:30}`（合计 90） | 不改 |
| 同上 | L8818 | `liugenScore(mid)` | 不改 |
| 同上 | L8829 | `layerScore(mid)` | 不改 |
| 同上 | L13365 / L14237 / L14370 | `finishWendao` / `finishWeiyisheng` / `finishTanwei` | 不改 |
| 同上 | L17164 | `switchStageTab(i)` | 不改 |
| 同上 | L17222-17251 | `renderQuizSelfReport`（`_extra` 链 L17235-17246） | **插入 renderActionCard 钩子** |
| 同上 | L20392 | `openReportView()` | 不改 |
| 同上 | L21030 | `rptPersonalReportHtml(mid, extra)` | 不改 |
| 同上 | L21846-21987 | `buildClientReport(s)`（`crSec4` L21968 / `crSec6` L21977） | **插入 renderGapCard 钩子** |
| 同上 | L21989 | `renderHealthProfile` | 不改 |
| `src/consultant/app.js` | L185 / L189 / L192 | `FHES_DIMS` / `FHES34_DIM` / `TQ_FHES_DIM` | 不改（只读输入） |
| 同上 | L214-294 | `getFhesDimAbn(c)` | 不改（只读输入） |
| 同上 | L9248 | `cloudPublish(id)` | 不改 |
| 同上 | L9863-9955 | `genReportSnap(id)`（`dimAbn:getFhesDimAbn(c)` L9918） | **不改快照结构** |
| 同上 | L10009-10015 | `bootReport(rkey, tok)` | 不改 |
| 同上 | L10189-10283 | `buildReportHtml(s)`（"四、顾问结论"L10277 / "五、评估摘要"L10283） | **插入 renderGapCard 钩子** |
| `publish-personal/fhes-eval-p0.517e00aeaf7b.js` | L138 | `normalizeEvalProfile(snap)`（闸门 A） | 不改（只读输入） |
| 同上 | L262-283 | `commitEvalSnap` → `snap={v,mid,normalized,raw,algoVer,ts}` | 不改 |
| `fhes-relay-svc/server.js` | L500 | `b3CallerOwns(callerUid, ownerUid)`（归属内核） | 不改（只读调用） |
| `publish-personal/fhes-chain6-copy.687b65e9b9e3.js` | 全文 | 六链标准称谓"六维本源关注度／短板定位" | 复用（禁"46 子维健康度分"） |
| `publish-personal/fhes-data.28a5157fbb2c.js` | L475 | `ITEMS`（34 项） | 不改 |
| `全维调查表_结构分析.md` | 六表同构 | 现成七列（本源维度/第二级/第三级/类别问题/核心风险信号/靶向调节/客户自测验证方法） | 只读映射为 `SURVEY_ROWS` |

## 附录 B · 同族交付物

- 类图：`docs/FHES_V30_class-diagram.mermaid`（随 T1 产出）
- 时序图：`docs/FHES_V30_sequence-diagram.mermaid`（随 T1 产出）
- 权威方案：`docs/FHES评估模型_V3.0_双视角应用模型_权威方案_V1.0_2026-11-30.md`
- 报告体系底座：`FHES报告体系设计_V3.9.132.md`

---

*本设计为代码只读测绘 + 权威方案对齐产物，不含任何医学结论，不修改任何算法定义，不改变报告出口数量，不新增采集。实施须另轮显式授权。*
