# FHES 顾问端「服务逻辑链 + 前置作答上行」规格 V8.0（2026-12-14）

> 角色：星衡（产品分支 · Operational SaaS / dashboard）｜性质：本轮做验证态，不动线上，双端上线须显式授权。
> 主理人诉求：顾问端没有客户 34 项前置自测「答了什么」，逻辑链断在现状→核实→根因→评价→结论→措施的第一步。做工具是为解决客户问题，必须先了解现状（前置调查=客户自述问题现状），再按 X/Y/Z 核实根因，最终找根因、打分评价、给结论、给改善措施。

## 0. 一句话结论
链路不是「功能被删」，是**前置逐题作答从未上云**：客户端 `finishSpec()` 把每题作答存在本地 `spec.sheets[sid].ans`，但 `syncSubmit` 组装 `specItems` 时只取 `{id,name,n,ts}`，丢弃 `ans`；顾问端 `cloudSpec` 因此只显示问卷名/题数/完成时间。X/Y/Z 三轴分、5 交叉分、3 组指数已在顾问端 `FHES_QUANT` 落地，根因Tab/顾问意见Tab/审核发布均在——**只差「现状」这一环的数据与串联视图**。

## 1. 取证事实（观察，非推断）
| 项 | 事实 | 证据位置 |
|---|---|---|
| 前置作答存储 | 客户端 `finishSpec()`：`spec.sheets[sid]={ts, ans:quizState.answers, core, coreN}`，逐题答案在 `ans`（题目id→{v}） | CLI `@576491` |
| 上云字段缺作答 | `syncSubmit`：`specItems=Object.keys(spec.sheets).map(...return {id,name:n,ts})`，无 `ans` | CLI `@1236403` |
| 顾问端承接 | `cloudSpec:spec, cloudSpecCount`；`前置专项调查表·命中项深化明细` 只渲染 `sp.name/sp.n/sp.ts` | ADV `@9877`/`@3446` |
| X/Y/Z 定义 | X 本体(气形神场时空6维) / Y 表层(六根+五层体觉行社环) / Z 内核(十维生命状态) | 规格 `FHES_量化评价体系规格_V1.0` §2 |
| 量化已落地 | `FHES_QUANT.quantOf(raw)` 输出 5 条交叉主轴(crossBody/Signal/Mind/Field/Env)+3组指数(groupPersonal/Family/Social)+每轴 measured/estimated/coverage | ADV `@614246`/`@615293` |
| 现有界面骨架 | 客户档案 5 Tab：综合概览/交叉核对/185问问询/根因分析/顾问意见；三源比对横幅；审核状态机 | ADV `@2984`/`@3457` |
| 提交入口 | `syncSubmit` 直接调全局 `apiPost("/api/submit/"+cid, payload)`；`apiPost` 仅一处全局定义 `@1196620` | CLI |

## 2. 设计分流与路线（技能契约）
- **分支**：product｜**模式**：Operational SaaS / dashboard（高扫描密度、状态清晰、低装饰）。
- **主视觉谱系**：沿用现有深绿咨询台（不新建谱系、不引入第二视觉语言）。
- **交互契约**：主路径=按 ①→⑥ 顺序串联，每环显示真源数据+直达动作；无数据显示「未采集」，不伪造；高风险动作（审核发布/付费推送）在原风险点二次确认。
- **字体/密度**：沿用 V7 已放大字号（标题17/导航15/正文13），专区内部表格 13px、分组标题 15px，触摸目标≥44px。

## 3. 数据链实现（客户端追加块）
- 追加幂等 `<script id="fhesSpecUpScript">`，包裹全局 `apiPost`。
- 触发条件：`path` 匹配 `^/api/submit/` 且 `obj.specItems` 存在 且 `obj.memberId` 存在。
- 动作：从本地 `memberSpec(obj.memberId)` 读回每个已答 sheet 的 `ans`，脱敏映射为 `{sid, n, ts, core, items:[{qid, q(题干≤40字), v(选项/文本≤60字)}]}`，限每 sheet 前 12 题、每份≤12 项、总≤3 份，避免数据量与隐私面失控；写入 `obj.specAns`（JSON 字符串）。
- 不改动 `syncSubmit` 一行；不改协议其他字段；无本地作答则不写 `specAns`， behaved as before。
- 兼容：`apiPost` 返回原 Promise，错误透传；重复包裹幂等（记录原始函数到 `window.__apiPostOrig`）。

## 4. 顾问端承接与视图（顾问端追加块）
- 追加幂等 `<script id="advChainScript">`，样式块 `#advChainCss`。
- 云端承接：顾问端 sync 解析处（`@9849/_parseArr`）已有通用字段透传机制；追加块在读到 `cloudSpecAns` 时解析为对象数组，挂到客户记录（只读运行时，不写 localStorage，避免污染真源）。
- 客户档案新增专区 `#advChainPane`，按六环渲染：
  1. **① 现状·前置自述**：逐份列出客户作答（题干→答案），异常项标红；无数据显示「客户尚未同步前置作答」。
  2. **② XYZ 核实**：三轴分（X/Y/Z 各 0-100）+ 5 交叉主轴，直接取 `FHES_QUANT.quantOf(raw)`，标注 measured/estimated/coverage。
  3. **③ 根因**：复用现有根因分析数据（cloudTri 严重度映射），指向异常项；注明「自评信号，需现场问询核验」。
  4. **④ 打分评价**：14 项量化 items，分对客5/顾问9（复用 `viewOf`），五档判定（`tier`）。
  5. **⑤ 结论**：读现有 `getOpinion(id).main/subs`，可一键跳「顾问意见」Tab 填写。
  6. **⑥ 改善措施**：接现有服务登记 `stShowSvcForm` 与审核发布 `auditActionBar`；医疗红线/家道红旗只关怀转介、禁付费推送（沿用 V5 红线口径）。
- 工作台加汇总卡 `advChainCard`：显示当前客户「前置作答已同步 X/Y、量化已出分、结论状态」，一键打开专区。
- 幂等 + 内容未变不重写 DOM（沿用 V4/V5 模式）；原字节逐字保留。

## 5. 边界与合规
- 前置作答仅本次随提交上行，顾问端只读展示，不落独立持久化层；每题答案限长、限数量。
- 全专区标注「客户自评信号、非结论；正式意见请结合现场问询核验」；不作医疗诊断、不替代临床心理。
- X/Y/Z 内部名（三魂七魄）不在客户视图出现；专区在顾问端，遵守顾问内部口径。
- 不回退 mock：缺失数据显示「未采集/未同步」，不用演示数据冒充客户作答。

## 6. 验证与上线
- 专项测试含变异零假绿；V1–V7 兼容（补剥 V8 块）；语法守卫；全套回归。
- 双端无头真行为：客户端模拟提交断言 `specAns` 生成与脱敏限长；顾问端断言六环渲染、真源取数、缺失态、红线口径、JS 异常0。
- 预览截图确认排版。
- **上线须主理人显式授权**：客户端与顾问端是否一起覆盖由授权时明确；本轮只做验证态。
