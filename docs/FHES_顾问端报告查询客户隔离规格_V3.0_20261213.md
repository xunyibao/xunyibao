# FHES 顾问端报告查询客户隔离规格 V3.0

- 日期：2026-12-13
- 对象：顾问端（xunyibao-test / `wbapp_VTpCS5dkUaWmo6a6m2t7S9`）
- 基线：V2 已上线态 `3b7818d7`
- 主理人反馈：截图证实选中「薛新令」后，工作台「报告查询」进入的是全员表（用户6841、薛新令等 6 客户混显）——报告查询既针对此客户，不应查到其他客户；全员整体报告查询应另置入口。

## 一、根因

- `window.advHubGoReports(cid)` 只做 `consSetCurCid(cid,{noRender:true})` + `mgGo("assess","reports")`，未携带任何客户过滤。
- `renderReports()` 用 `rptClients()` 全量 + `rptSearchClients(rs.q)` 按搜索词过滤，`rs.q` 默认为空 → 全员表。
- 工作台客户卡与延续服务区两处「报告查询」按钮都调用 `advHubGoReports(cid)`，因此都串位。

## 二、拍板口径

1. **工作台单客户 + 全员另置入口**：
   - 工作台两处「报告查询」→ 跳转前把报告页搜索词 `state.rpt.q` 精确设为当前客户号（id，精确匹配、不靠姓名模糊），并打隔离标记 `state.rpt.onlyCur=true`。
   - 侧栏「客户与评估」组新增「全员报告查询」入口 `navRptAll`，直达未过滤全员表（`state.rpt.q=''`、`onlyCur=false`）。
2. **从工作台进 = 仅当前客户**：页内报告查询区顶部加切换条「仅看当前客户 / 查看全部」，工作台进入默认勾选「仅看当前客户」；从评估数据 Tab / 全员入口进入默认「查看全部」。

## 三、实现要点（追加覆盖块 `advHubRptIsoScript`，原字节逐字保留）

- **R1 包装 `window.advHubGoReports`**：进入前 `state.rpt` 初始化 → `q=String(cid)`、`onlyCur=true`；再调原函数。`cid` 为空时不设过滤（退回全员）。
- **R2 包装全局 `renderReports`**：在真源渲染函数返回后，若 `state.rpt.onlyCur===true`，则不改动真源输出逻辑，而是在写入 `#page-reports` 后精确裁剪表格行——更稳妥的做法是**包装 `rptSearchClients`**：当 `onlyCur===true` 时，返回 `rptClients().filter(c=>String(c.id)===String(cid))`，从数据源头隔离，统计卡随之按单客户重算（因为 `renderReports` 内 `all=rptClients()` 仍全员——故需同时处理统计口径，见 R3）。
- **R3 统计口径隔离**：包装 `rptClients`——当 `state.rpt.onlyCur===true` 且存在 `state.rpt.cid` 时，`rptClients()` 只返回该客户，使 `renderReports` 的统计卡、表格、命中数全部单客户化，一处收口最稳（真源 `rptSearchClients` 内部调用的就是 `rptClients()`）。这样 R2 不必单独包装 `rptSearchClients`。
- **R4 页内切换条**：包装 `renderReports`，在真源写入 `#page-reports` 后，向报告查询卡顶部插入切换条：
  - 「仅看当前客户（薛新令）」按钮 → `state.rpt.onlyCur=true; state.rpt.cid=当前cid; renderReports()`
  - 「查看全部客户」按钮 → `state.rpt.onlyCur=false; state.rpt.q=''; renderReports()`
  - 当前态高亮。切换条只在顾问工作台上下文插入，不污染其他页。
- **R5 全员入口**：在 V2 的 `buildNav` 包装链之后再包一层，在「客户与评估」组插入 `navRptAll`「全员报告查询」，`onclick` = 重置 `onlyCur=false;q=''` 后 `mgGo("assess","reports")`。
- **R6 与 V2 共存**：V2 是 IIFE 只暴露 window 函数；本块为独立 IIFE，只用全局函数声明包装（`rptClients`/`renderReports`/`buildNav`）+ window 函数包装（`advHubGoReports`）+ DOM 增强，不跨 IIFE 引用 V2 私有的 `hubMount/v2PaintCont`。防重入标志，内容相同不写 DOM。

## 四、不变量（必须逐字在线保留）

- 量化引擎四块（`FHES_QUANT`/客户话解释/`explainOf`/`CH_DEMO_GATE`）、顾问内部诊断区、导航权限、报告授权闸门（`consRptGranted`）、阶段芯片点击打开原文口径、V1/V2 注入块全部保留。
- 客户端零改动（保持 `c1a14a64`、无顾问端注入串入）。

## 五、验证

- 专项测试含变异零假绿：`rptClients` 隔离生效 / 不隔离时全量 / 切换条两态 / 全员入口 / 原字节逐字保留 / CRLF。
- 语法守卫、全套回归、整页 script 编译（7/7）。
- CDP 无头注入演示数据：工作台进报告页 → 表格仅当前客户、统计卡=单客户；切「查看全部」→ 全员；全员入口 → 全员；JS 异常=0。
- 预览截图。

## 六、上线

- 本次只做到验证态，上线须主理人显式授权，仅顾问端覆盖，客户端不动。
