# FHES 顾问端业务总览重构规格 V4.0

- 编号：ADV-BIZOVERVIEW-V4-20261214
- 时间：2026-12-14 00:45
- 对象：顾问端（`xunyibao-test` / `wbapp_VTpCS5dkUaWmo6a6m2t7S9`），当前线上 `ca7c0fd1`

## 一、问题与根因（逐版本取证结论）

主理人反馈五类功能「不见了」：①快查/家庭六维/能量场的报告与进程未汇总；②预约与活动发布、服务码与服务内容消失；③角色码/产品码/服务码的生成发放记录使用全流程缺失；④二次确认与审核流程不见；⑤家庭索引与管理不到位。

取证（当前 `ca7c0fd1` vs V1前 `024d73bf` vs V2前 `34780ee0` vs V3备份 `3b7818d7`）：五类关键词命中数**逐版本完全一致**，功能代码从未删除。真实根因：

1. V1「客户中心工作台」把整个 `#nav` 移进 `<details class="advhub-more">`（标题「更多 · 全部功能导航」），所有非工作台入口被折叠；工作台卡只汇总三阶段进程与 4 个下钻，不汇总业务数据。
2. 业务进程数据本就分散：`assess` 三 Tab（qtest/wec/reports）、`workqueue` 四 Tab（orders/taskmgmt/booking/visits）、`acts` 三 Tab（salonev/checkin/anomaly）、`paidsvc` 三 Tab、`clients` 四 Tab、`prodcode` 三 Tab（产品码/角色权益/服务次数码）、`auditActionBar→submitReview` 状态机、`renderFamily` 家庭主索引——没有任何一处把它们按「同一客户的业务全流程」汇总。

**结论：不是恢复被删功能，而是在工作台把散落进程与入口汇总，并把被折叠的入口提到明面。**

## 二、拍板口径（主理人 2026-12-14 四项全选推荐）

| 项 | 口径 |
|---|---|
| 汇总形态 | 工作台客户卡下方新增五类汇总卡（报告与进程/预约活动/码全流程/审核待办/家庭索引），每卡真实数据 + 一键直达；原导航与原子页零改动 |
| 报告进程颗粒度 | 按「客户快测 / 家庭六维 / 五层能量场」三线，各显示最近报告时间、进程状态，点击直达 `assess` 对应 Tab |
| 码全流程 | 工作台「码总览」卡按生成→发放→记录→使用四段列出三类码的现有真源入口与直达按钮；沿用发码中心，不新造码逻辑 |
| 家庭索引 | 在现有家庭复核基础上增强为家庭索引总览（家庭组/成员/关联客户/评估状态），工作台挂入口，沿用原下钻与同步真源 |

## 三、实现方案

追加独立块 `<script id="advBizOverviewScript">` 到**最后一个 `</body>` 前**（沿用 V3 `lastIndexOf` + 前串必须为 `</script>` 的锚点校验），原字节逐字零改动。

### 3.1 挂载与防重入
- 只用全局函数声明包装 + window 函数包装 + DOM 增强，不跨 IIFE 引用 V1/V2/V3 私有函数（V3 教训）。
- 在 `#advHubRoot` 内客户卡之后插入 `<div id="advBizRoot" class="advbiz-root">`，含五张卡。
- 包装 `hubRepaint`（全局函数，V1 顶层 script 声明）：原重绘照常，之后刷新本块（幂等：`bizPainting` 防重入 + `bizLastKey` 内容相同不写 DOM）。不使用 MutationObserver（V2 死循环教训）。
- 包装 `buildNav` 链最外层：切换页/角色后同步刷新，幂等。

### 3.2 五卡取数口径（全部只读真源，不推算不伪造）

| 卡 | 数据源 | 展示 |
|---|---|---|
| 报告与进程 | `state.cqData[cid]`、`c.cloudFamily` → `fhesGroupsOf/famGroupsOf(...).reportsHistory`、`hubStages(c)`（若可用）、`AUDIT` | 快测已答项、六维/能量场最近报告时间与次数、三阶段进程；无数据显示「暂无」；按钮直达 `mgGo('assess','qtest'/'wec'/'reports')` |
| 预约与活动 | `state.books`（`status==='pending'` / `kind==='wendao_salon'` / `kind==='anomaly'`）、`state.bkLedger` | 待确认预约、沙龙留资、异常池、预约收费台账计数；按钮直达 `mgGo('workqueue','booking')`、`mgGo('acts','salonev'/'anomaly')` |
| 码全流程 | `PC_TAB`、`pcTab`、`pcGenerate`、`pcShowRoleHistory`、`clients›records` 只读记录表 | 产品码/角色权益/服务次数码三行 × 生成·发放·记录·使用四段文字与直达按钮；无可用计数时显示入口而非假数字 |
| 审核与二次确认 | `state.clients[].auditStatus`（`pending_review`/`in_review`/`published`/`reopened`）、`AUDIT`、`auditActionBar`/`submitReview` | 待审/审核中/已发布/退回计数；二次确认与终审发布口径说明；按钮直达 `mgGo('workqueue','orders')`、`profOpen(cid)` |
| 家庭索引 | `state.clients[].cloudFamily` → `famGroupsOf/cParse/famAliveMembers`，`state.famSel` | 家庭组数、成员数（去重）、未成年、未填手机、最近同步；按钮直达 `mgGo('clients','family')`、`profOpen(cid)` |

### 3.3 不变量（逐字保留）
- 客户端零改动（线上 `c1a14a64`）。
- V1/V2/V3 三块注入块原字节保留；`FHES_QUANT` 四块、演示闸门、量化解释、授权闸门、模型进化、审核状态机、发码中心、`renderFamily` 全部不改。
- CRLF 保真，loneLF=0；注入点紧邻真实 `</body>`。

## 四、验证计划
1. V4 专项测试（含变异零假绿：隔离破坏、计数造假、入口改名、无包装对照）。
2. V1 63/63、V2 40/40、V3 36/36 兼容回归（剥离 V3+V4 块后再比）。
3. 整页 script 编译 bad=0、语法守卫 8/8、全套回归 exit=0。
4. CDP 无头真实行为：五卡挂载、真实计数、直达函数可用、切换客户联动、JS 异常 0。
5. 预览截图；验证态回执。**未上线，等主理人显式授权。**

## 五、回滚
- 备份：`_bak_advbiz_v4_20261214/`（当前 `ca7c0fd1`）。
- 恢复路径：备份覆盖 `E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html` 后按既定流程重新部署顾问端槽位。
