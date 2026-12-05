# DESIGN.md · FHES 询易宝 业务流全景（客户端 V5.0.32）

## 全局视觉约定

### ① 画布与安全区
- 画布 1280×720
- padding 上下 60px / 左右 60px（硬下限）
- 内容区 1160×600

### ② 配色方案（医疗青绿系）
| 槽位 | Hex | 用途 |
| --- | --- | --- |
| 主色 | `#0D9488` | 标题锚线、编号、状态点、结构线 |
| 辅色 | `#5EEAD4` | 卡片描边/浅底、分隔线、图表第二序列 |
| 强调色 | `#F43F5E` | ⚠ 依赖 #9 警示、关键标注（面积 ≤10%） |
| 底色 | `#F0FDFA` | 主背景 |
| 正文色 | `#134E4A` | 主文字 |
| 中性灰 | `#64748B` | 页脚、辅助说明、锚点元信息 |

文字色全页 ≤4 种：主色 #0D9488 / 正文 #134E4A / 中性灰 #64748B / 强调 #F43F5E。

### ③ 字体系统
- 中文：微软雅黑 / 黑体
- 西文：Helvetica / Arial
- 字号阶梯：封面主标 64px Bold；页面主标 34px Bold；卡片小标 24px Bold；正文 18-20px；锚点数字 72-96px Bold；脚注 14px。
- 数字不单独换字体，仅巨型锚点数字放大加粗。

### ④ 视觉母题
每页标题下方一条**贯通内容区宽度（1160px）**的 1px 主色 `#0D9488` 细线（标题锚线），全篇复用。

### ⑤ 其他纪律
- 禁用 boxShadow：层次靠底色 + 1px 线 + 留白。
- 圆角全篇统一 8px。
- 禁 emoji / 感叹号 / 装饰 icon 堆砌。
- 禁裸露表格（表格须有容器）。
- 禁等宽卡片横排（全篇 ≤2 次）。
- 非对称版式占比 ≥40%。
- 相邻页用不同版式。

## 逐页字段表

| 页 | title | type | role | rhythm | layout | visual_role | anti_pattern |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | FHES 询易宝 · 业务流全景 | cover | hero | peak | 大字报+底部信息层 | atmosphere | 禁放任何数据指标 |
| P2 | 主流程：测评→报告→购买 全链路 | content | supporting | valley | 流程链(g)+阶段输出条 | evidence | 禁等宽卡片横排 |
| P3 | 子流程1·探微初查（身心基线 36 题） | content | supporting | valley | 左标题色块+右内容(m) | evidence | 禁三块均分等宽 |
| P4 | 子流程2·问道适宜改进（57 题深度自评） | content | supporting | valley | 上流程条+下双栏 | evidence | 禁底部双栏等高均分 |
| P5 | 子流程3·微壹生精报（日新回顾/年度健康报告） | content | supporting | valley | 左2/3业务流+右1/3堆叠 | evidence | 禁右栏两块等宽 |
| P6 | 子流程4·自查报告（六根/34项/身心觉察/child/elder） | content | supporting | valley | 顶部流程链+下方三块 | evidence | 禁三块等宽网格 |
| P7 | 子流程5·顾问推荐接收（问顾问AI+顾问报告送达） | content | supporting | valley | 左列业务流+右双块 | evidence | 禁左右对半均分 |
| P8 | 子流程6·购买下单（产品码核销/角色权益码） | content | supporting | valley | 对比式(h)变体 | evidence | 禁50:50等分双栏 |
| P9 | 子流程7·家庭数据/家庭级自助视图 | content | supporting | valley | 强调色警示版式（依赖#9） | anchor | 必须明显标注⚠依赖#9 |
| P10 | 子流程8·干预旅程（打卡/复盘/生活赋能指数） | content | supporting | valley | 左标题色块+右三块(m) | evidence | 禁三块等宽 |

> 说明：P1 封面信息层 ≤4 层且不放数据；P2-P10 每页均覆盖「业务流 / 所需文件 / 判定逻辑」三块，标注代码锚点与状态。
