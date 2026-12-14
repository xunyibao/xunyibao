# FHES 顾问端 · 客户自测 34 项基础信息与干预支撑规格 V5.0

- 编号：ADV-SELFASSESS-V5-SPEC-20261214
- 时间：2026-12-14
- 基线：顾问端 `648cfb2d`（V4 业务总览已上线），客户端 `c1a14a64` 零改动
- 状态：规格已定，待实现 → 验证态 → 显式授权上线

## 一、主理人反馈与取证根因

反馈：「客户是面向 34 项异常信号来测试的，顾问端没有其完成的基础信息给顾问看，顾问也没有办法进行真正的干预工作。」

逐项取证结论（对照顾问端真源 `index.html` 逐字核对）：

| 环节 | 真实现状 |
|---|---|
| 客户 34 项自测作答是否上云 | 是。客户端 `syncSubmit` 提交 `results`（逐项自评 name/score）、`abnormalItems`、`specItems`（前置调查）、`triItems`（三源比对） |
| 顾问端是否收到 | 是，落入 client：`cloudResults` / `cloudAbnormal` / `cloudSpec`+`cloudSpecCount` / `cloudTri`（syncAll 第 9849、9871-9878、9912-9922 行） |
| 是否呈现"完成基础信息" | 否。`cloudAbnormal` 真实明细从未逐项渲染；`cloudResults` 仅用于 V3.6 重算与统计判定（11382-11388、3660） |
| 顾问现在看到的 34 项 | `derived()` 派生结果：有 `cloudTri` 按 st 映射严重度，无则 `getDerived` mock（1016-1056、3487-3497） |
| 前置专项调查明细 | 只显示完成时间与题目数，不显示逐项作答（3447-3455） |
| 干预落点 | 审核意见 `getOpinion`/`submitReview`、服务登记 `stShowSvcForm`、`pushProduct`、身心觉察行动闭环 `ebActBar`/`ebRegSvc`/`ebDraftOpinion` 均在，但 34 项自测缺少可衔接底稿的入口 |

**根因**：数据同步到位，但从无面向顾问的「自测基础信息 + 干预工作台」视图；现有 34 项位置还被派生/mock 占据，顾问拿不到可用于真正干预的底稿。

## 二、拍板口径（四项全选推荐）

1. 落点：工作台「客户自测·34项」卡 + 客户档案「自测基础信息与干预」专区；原页面与渲染函数零改动，只追加块。
2. 颗粒度：逐题作答 + 异常汇总。
3. 干预：接现有审核（`getOpinion` 草稿）与服务登记（`stShowSvcForm`），不新造流程。
4. 数据：只用云端真源；缺失显示「客户尚未完成自测」，绝不回退 mock。

## 三、关键边界（必须如实落地，不得伪造）

- **逐题作答的真源颗粒度**：顾问端云端字段提供的是 **34 项逐项的严重度/状态**（`cloudTri.st` 或 `cloudResults.score`），以及异常项清单（`cloudAbnormal`）、前置调查完成明细（`cloudSpec`）。**每题原始答案按既有口径留存在客户端本地**（真源第 3455 行明示「完整作答留存在客户端本地，如需核验请客户现场调阅」）。
- 因此专区按真源展示：**34 项逐项状态 + 严重度 + 异常项汇总 + 完成时间**；对"每题原始作答"给出**现场调阅提示**，不编造、不 mock 出每题答案。若主理人日后要求逐题答案上云，属独立数据链路改造，不在本次范围。
- 合规：全部内容标注「客户自评信号，非结论；正式意见须结合现场问询」；命中医疗红线（consCrisisOf/consFamilyRed）时干预动作仅可关怀/转介，沿用 `pushProduct` 既有闸门。

## 四、实现方案（追加块 `<script id="advSelfAssessScript">`）

插入到最后一个 `</body>` 前（`lastIndexOf('</body>')` + 前串 `</script>` 锚点，同 V4），原字节逐字零改动；独立 IIFE，不跨 IIFE 引用 V1/V2/V3/V4 私有函数；叠加包装 `hubRepaint`/`buildNav`/`renderDetailTab`（幂等：防重入标志 + 内容相同不写 DOM）。

### 取数（真源，单一口径）
- `saDone(c)`：`cloudSynced` 且 `cloudResults/cloudTri/cloudAbnormal/cloudSpec` 任一有内容 → 已完成；否则「尚未完成自测」。
- `saItems(c)`：优先 `cloudTri.map(st→sev: tri_confirm=4/duo_confirm=3/tri_conflict=2/single_source=1)`；其次 `cloudResults.map(score→sev: ≥5=4/≥4=3/≥3=2/else=1)`；返回 34 项 `{code,name,sev,st}`。
- `saAbnormal(c)`：`sev>0` 项，按 sev 降序；`saTs(c)`：`cloudSubmittedAt` 或 `cloudSpec[].ts`。
- 完成度：`saItems.length` / 34；严重度分布：重度(sev≥4)/中度(3)/轻度(1-2)。

### ① 工作台卡（`advSelfCard`，挂在 V4 `advBizRoot` 之后）
- 当前客户自测状态、异常项数、重/中/轻度分布、完成时间、逐题调阅提示；按钮「打开自测底稿」。

### ② 客户档案专区（`advSelfPane`，包装 `renderDetailTab`，在 overview tab 注入 `#detailBody` 顶部）
- 头部：客户名 + 完成状态 + 完成时间 + 数据源标注（云端真源，非 mock）。
- 逐项明细表：34 项逐项列出名称/编码/状态/严重度徽章/三源状态；异常项置顶高亮。
- 异常汇总：异常项数、重中轻分布、Top 异常项。
- 干预动作条（接现有接口）：
  - `advSaDraft(cid)` → `getOpinion(cid).advice` 写入【34 项自测基础信息】摘要草稿（含异常项与严重度，标注自评非结论），不覆盖已有正式结论，仅追加标记块（可编辑）。
  - `advSaRegSvc(cid)` → `stShowSvcForm(null)` 并预填 `stSvcCid=cid`，由顾问按异常项选真实产品。
  - `advSaGoReview(cid)` → 打开档案 opinion tab（`state.detailTab='opinion'; renderDetailTab()`）。
  - 红线命中时仅显示关怀/转介提示，禁用付费推送（沿用 `pushProduct` 闸门）。

## 五、验证要求

- 指纹/逐字：去 V5 块后与备份逐字全等；CRLF loneLF=0；注入块唯一。
- 整页 script 编译全绿 bad=0；语法守卫全绿。
- V5 专项含变异零假绿：假异常计数 / 入口改名 / 去包装 / 缺失回退 mock（必须显示未自测）/ 红线误推。
- V1-V4 专项兼容（补剥 V5 块后与各自备份全等）；全套回归 exit=0。
- CDP 无头真行为：真源注入后自测卡与专区真渲染、逐项/异常计数取自真源、缺失显示未自测、干预草稿真写入 opinion、服务登记预填客户、无 JS 异常。

## 六、不变量与回滚

- 客户端线上 `c1a14a64` 零改动；V1-V4 注入块、量化四块、`CH_DEMO_GATE`、审核状态机、发码中心、原 34 项概览/根因页全部逐字保留。
- 回滚备份：`_bak_advself_v5_20261214/advisor.html`（`648cfb2d`）。
- 上线须显式授权，仅顾问端覆盖。
