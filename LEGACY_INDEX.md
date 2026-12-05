# LEGACY_INDEX.md · 陈旧/legacy 文件索引（2026-12-05）

本仓库定位为「可运行源码包 + 资料库」。原 322 个提交文件**逐字节保留**（本轮不删、不改），但其中相当一部分是 19/17 项旧口径或历史记录，**不代表当前业务现状**。
当前权威运行时源在 `runtime-web/`：主源 `fhes-workspace.html` + 12 个外置件（`fhes-data.28a5157fbb2c.js` 为 34 项四常量唯一权威定义）。引用链与缺陷见 `runtime-web/_REFERENCE_CHAIN.md`。
本索引仅用于标注，不改动任何被标注文件的字节。

## 1. §3 语义陈旧 12 文件（逐项标 legacy，非现状）

以下清单逐项取自 `docs/FHES_GitHub提交集新鲜度审计_底稿_V1.0_2026-12-05.md` §3「陈旧面清单（语义陈旧 12 文件）」。每一项均定性为：**历史/legacy，非现状；权威源见 `runtime-web/`**。

| # | 文件（原提交路径） | 定性 | 权威源 |
|---|---|---|---|
| 1 | `03-评分与推送规则/FHES四自查联动_数据流与输出说明.html` | 历史/legacy，非现状（V3.0「13+4→19项」及 17 项陈述）；权威源见 `runtime-web/` | `runtime-web/fhes-workspace.html` + `fhes-data.28a5157fbb2c.js` |
| 2 | `双轨制调查架构·运行调用逻辑变更说明V3.1.md` | 历史/legacy，非现状（L13/L36/L45 前置 19 项、L77 `FHES_19_ITEMS`）；权威源见 `runtime-web/` | 同上 |
| 3 | `04-映射与对应表/19项体系_交叉症状主从归属表.md` | 历史/legacy，非现状（全篇 19 项映射为当前口径）；权威源见 `runtime-web/` | `runtime-web/fhes-data.28a5157fbb2c.js` |
| 4 | `04-映射与对应表/探微三魂七魄与19项对应关系表.html` | 历史/legacy，非现状（「对应19项」为现行表头）；权威源见 `runtime-web/` | 同上 |
| 5 | `04-映射与对应表/FHES_19项到46子维度映射表.html` | 历史/legacy，非现状（「19项→46子维度」为现行标题）；权威源见 `runtime-web/` | 同上 |
| 6 | `01-题库数据（代码可直接引用）/fhes-questionnaire.js` | 历史/legacy，非现状（题库本体 19 项，非注释陈旧）；权威源见 `runtime-web/` | 同上 |
| 7 | `03-评分与推送规则/三核心调查关联关系与专项推荐逻辑.html` | 历史/legacy，非现状（「17项异常特征档案/评分体系」为现行）；权威源见 `runtime-web/` | 同上 |
| 8 | `README.md` | 历史/legacy，非现状（原正文 L13/L16/L38/L40-41/L49/L66/L77 的 19 项陈述）；权威源见 `runtime-web/`。顶部已加定位声明接管，正文原样保留 | 同上 |
| 9 | `01-题库数据（代码可直接引用）/tanwei-questionnaire.js` | 历史/legacy，非现状（L1723-1728「↔FHES 19项」为现行映射）；权威源见 `runtime-web/` | 同上 |
| 10 | `01-题库数据（代码可直接引用）/disclaimers.js` | 历史/legacy，非现状（L49/L55 运行时用户可见「19项自查/后置19项复核」）；权威源见 `runtime-web/` | 同上 |
| 11 | `01-题库数据（代码可直接引用）/user-tags.js` | 历史/legacy，非现状（L113「FHES 19项异常特征→风险标签映射」）；权威源见 `runtime-web/` | 同上 |
| 12 | `01-题库数据（代码可直接引用）/family-data.js` | 历史/legacy，非现状（L139 为 2026-08-13 历史示例数据，L157 注释「19项口径」）；权威源见 `runtime-web/` | 同上 |

上表 12 项字节均未改动；仅在此标注。历史记录类文档（如 `docs/产品推送调查表补齐34项_对账底稿_V1.md`、`06-合规词表/合规修改说明_代码层V1.0_20260813.md`）属于 H 类有意保留的演进轨迹，不是现状陈述。

## 2. 19 项 legacy 文件族（旧口径题库/映射/评分件，非现状）

权威源为 `runtime-web/fhes-data.28a5157fbb2c.js`（34 项四常量各 1 次定义 + `window.EB_PARTS`）。以下文件属 19/17 项旧口径族，**均非现状**，禁止据此臆造「34 项版」替换文件：

- `01-题库数据（代码可直接引用）/fhes-questionnaire.js`（19 项题库本体）
- `01-题库数据（代码可直接引用）/disclaimers.js`、`user-tags.js`、`family-data.js`、`tanwei-questionnaire.js`（19 项映射/注释段）
- `01-题库数据（代码可直接引用）/quick-questionnaire.js`、`tanwei-quick-questionnaire.js`、`tanwei-complete-questionnaire.js`（另轨题库数据孤岛，不暴露 34 项四常量）
- `03-评分与推送规则/FHES19项健康异常信号筛查_评分体系_V2.0.docx`
- `03-评分与推送规则/FHES四自查联动_数据流与输出说明.html` / `.docx`、`三核心调查关联关系与专项推荐逻辑.html` / `.docx`
- `04-映射与对应表/19项体系_交叉症状主从归属表.md` / `.docx`、`FHES_19项到46子维度映射表.html` / `.xlsx`、`探微三魂七魄与19项对应关系表.html` / `.xlsx`
- `README.md` 原正文的 19/17 项陈述（由顶部声明 + 本索引接管）

## 3. H-FAM-01 老码（历史角色码实现，非现状）

以下文件中含 H-FAM-01 老码/旧角色码链路描述，属历史记录，**非现状**；现行角色体系以 `runtime-web/` 运行时链及后续授权轮次的真源为准：

- `docs/DESIGN_角色登录与资质识别_V5.0.7.md`
- `docs/DESIGN_角色登录与资质识别_V5.0.7_施工口径冻结v2.md`
- `docs/PRD_角色登录与资质识别_V5.0.7.md`
- `docs/FHES_客户端激活与角色码消费_实施底稿_V1.0_20261107.md`
- `docs/_add_ac.js`

## 4. 9800 NO-GO 旧文件（历史定价/NO-GO 记录，非现状）

以下文件含 ¥9800 家族顾问档历史定价或 NO-GO 判定记录，属历史资料，**非现状**；不得当作当前价格或放行依据：

- `docs/FHES_P0-03_线上交易闭环与订单支付方案_V1.0.md`
- `docs/FHES_PRD-002_索引16项主理人修订项_闭合台账_V1.0.md`
- `docs/FHES_PRD阶段二_家庭月度简报_增量设计_V1.0.md`
- `docs/FHES_PRD阶段二至五_增量PRD索引_V1.0.md`
- `docs/FHES_PRD阶段二至五_增量设计索引_V1.0.md`
- `docs/FHES_PRD阶段四_孝心礼盒_增量PRD_V1.0.md`
- `docs/FHES_PRD阶段四_孝心礼盒_增量设计_V1.0.md`
- `docs/FHES_V3.0_实施前UI业务架构适配删改方案_V1.0_2026-11-30.md`
- `docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md`
- `docs/FHES_批次3_会员档位口径统一_权威对账底稿_V1.0_2026-11-21.md`
- `docs/FHES_顾问交付执行手册_V2.0.md`
- `docs/FHES评估模型V3.0_架构设计_实施底稿_V1.0_2026-11-30.pdf`

## 5. 旧版外置件（一律未收进 `runtime-web/`）

真根存在但 HTML 当前未引用的旧版外置件，均为 **legacy，非现状**；`runtime-web/` 只收 HTML L550-561 当前引用版：

- `fhes-journey.b57a69ce.js`、`fhes-journey.d46189b6.js`（当前引用 `fhes-journey.36bc168d.js`）
- `fhes-homeia.46a4d0e4.js`（当前引用 `fhes-homeia.1091cfb1.js`）

上述旧版文件均未复制进本 staging；按 HTML `?v=` + 实测 md5 判定当前版，不按文件名新旧猜测。

---

依据：`docs/FHES_GitHub提交集新鲜度审计_底稿_V1.0_2026-12-05.md` §3/§4.1、`docs/FHES_GitHub_UI反向全量差距审计_底稿_V1.0_2026-12-05.md` §3/§7。
