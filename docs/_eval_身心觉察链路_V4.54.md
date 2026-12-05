# 探微 · 身心觉察 测评记录链路评估底稿

> 版本：V4.54 基线（顾问端 568,966B / 客户端 1,464,734B，2026-10-13 线上版）
> 方法：双端真源码逐行取证（grep + 上下文阅读），不依据任何文档/记忆推断
> 结论模式：先诊断真实状态 → 再缺口定性 → 后修复建议（P0/P1/P2）

---

## 0. 一句话结论

**数据链是通的，产品也在架，但「记录 → 顾问看见 → 顾问行动 → 产品成交」四段里，后两段整体缺位**：顾问端只有两张只读展示卡（无任何行动入口），产品推荐引擎（86 条件阶梯 / 推送页 / AI 助手）完全不消费身心觉察记录，报告查询的「自查完成度」也不计入该模块——客户记得再勤，系统不会因此推进任何后续。这不是显示 bug，是**产品化断链**。

---

## 1. 客户端数据资产盘点（5 类记录，全部真实存在）

| # | 记录 | 存储键（登录态） | 结构 | 产生入口 |
|---|---|---|---|---|
| 1 | 身心觉察自检记录 | `u_<id>_emotion_body` | `[{ts, body[8 体感], emotion[7 情绪], note}]` | 探微→身心觉察→「记录身心感受」`openEmotionBody()`/`saveEmotionBodyRecord()` |
| 2 | 身体情绪对照台 | `u_<id>_emotion_scan` | `{marked[14 部位 id], top, ts}` | 同盒内 `ebScanHtml()` 点选（EB_PARTS 14 部位，带 L1–L5 五层能量场 + m176 归属） |
| 3 | 情绪中心压力雷达 | `u_<id>_emotion_radar` | `{12 情绪中心 id: 档位, ts}` | 雷达自测 |
| 4 | 身心联动自查（C 段 8 题） | `u_<id>_emotion_link` | `{C01..C08: 值}` | 联动自查 |
| 5 | 细胞活力调节台 | `u_<id>_emotion_cell` | `{state:'up'/'down', temp, ts}` | 调节台自测 |

客户端侧消费点（均已有）：模块内统计 `ebRecordStatsHtml()`；自查报告章节 `crSecEB`（情绪-身体翻译汇总）；`crSecEBM`（身体与情绪对照）。

## 2. 记录如何到达顾问端（上链路径——已通）

| 路径 | 机制 | 状态 |
|---|---|---|
| A. 客户端「提交给顾问审核」 | 同步载荷显式携带 emotionBody/emotionScan/emotionRadar/emotionLink/emotionCell（客户端 L13884 附近） | ✅ 已在网 |
| B. 顾问端摄入 | 摄入函数将上述五字段写入客户记录 `cloudEmotionBody / cloudEmotionScan / cloudEmotionRadar / cloudEmotionLink / cloudEmotionCell`（顾问端 L5055–5085，前提 `cloudSynced`） | ✅ 已在网 |
| C. 账号级 selfData 云推送 | `selfCloudData()` 全量收集 `u_<id>_` 前缀键，emotion 系列随之入云 | ✅ 已在网 |

## 3. 顾问端体现现状（仅「综合概览」两张只读卡）

入口：客户工单/客户主档 → 打开客户详情抽屉 → 「综合概览」Tab（`openDetail` → `renderOverview(c)`）。

| 卡片 | 函数 | 展示内容 | 行动入口 |
|---|---|---|---|
| 身心觉察 · 情绪-身体翻译 | `renderEmotionBodyCard(c)`（V3.9.107） | N 次记录 / Top5 身体感觉 / Top5 情绪状态 / 数据源声明 | **无** |
| 身心觉察 · 身体与情绪对照 | `renderEmotionScanCard(c)`（V3.9.111/112） | 最不适部位+五层归属 / 关注部位 / 压力 Top3 情绪中心 / 身心联动 8 题 / 细胞活力台 | **无** |

两卡均标注「只读·客户端提交快照 / 仅供顾问参考」。除此之外，顾问端**没有任何其他消费点**（全文件检索 emotion 系列字段仅这两卡 + 一处 `stPullClientCell()` 设备数据带入，与觉察记录无关）。

## 4. 产品关联现状（产品在架，但推荐引擎不消费记录）

| 环节 | 现状 | 是否消费身心觉察记录 |
|---|---|---|
| 产品本体 | `emotion_body`「身心觉察 · 情绪身体翻译 ¥199」双端在架（顾问端 PRODUCT_LIB 9 项之一 / 客户端 PRODUCTS）；交付物 `CONS_DELIVER.emotion_body` = 身心信号对照报告 / 情绪中心压力雷达 / 4 项觉察工具包 / 21 天身心打卡；周期 30 天（`CONS_SVC_CYCLE`） | — |
| 86 健康条件阶梯 | `renderBaseCond`「基础信息与推荐」：86 条件 → 34 项归属 → 推荐产品阶梯（BASE_CONDS.prod 数组含 emotion_body） | ❌ 仅读 `m.baseConds`（客户手动维护的 86 项），不读觉察记录 |
| 产品推荐推送页 | 硬编码 5 条演示产品（循环节律/睡眠/代谢/关节/情绪课程，价格均非 PRODUCT_LIB 口径） | ❌ 占位数据，未接任何引擎 |
| 客户端 AI 助手推荐 | 34 项 assessment.abnormal → related 匹配 | ❌ 不含觉察记录 |
| 报告查询 · 自查完成度 | `consTestProgress` 阶段表 = 探微(rootscan/tanwei_check/spec/post) + 问道(wendao57) + 微壹生(wy) | ❌ 身心觉察不计入 |
| 成员级聚合快照 | `ASMT_KINDS` = assess/liugen/tanwei/wendao/weiyisheng/child/elder | ❌ 无 emotion kind，家主页成员状态不反映 |
| 服务台交付跟踪 | `stProg` 按 `CONS_DELIVER[pid]` 跟踪 4 项交付物 | ⚠️ 登记后能跟踪，但**没有任何路径从觉察记录触发登记** |
| 21 天身心打卡 | 通用打卡器 `openCheckin(cat)` 支持任意 PRODUCTS 类目（含 emotion_body），能量站产品卡有「📅 打卡」入口 | ⚠️ 载体在，但探微模块内无引导，客户不知道打完卡就在履交付物 |

## 5. 缺口清单（按严重度排序）

| # | 缺口 | 影响 | 严重度 |
|---|---|---|---|
| G1 | 概览两张卡**零行动入口**：不能一键登记 emotion_body 服务、不能推荐推送、不能生成顾问意见草稿 | 顾问「看见即结束」，记录不产生任何业务动作 | **P0** |
| G2 | 推荐引擎全家（basecond 阶梯/推送页/AI 助手）**不消费**觉察记录 | 客户密集记录「说不清哪里难受+焦虑」也不会被推荐 ¥199 专项；成交靠顾问自觉 | **P0** |
| G3 | 报告查询「自查项目完成度 / 自查已全通」口径**不含**身心觉察 | 完成度失真；做了觉察的客户显示「自查有缺口」 | P1 |
| G4 | 探微·身心觉察模块内**无产品引导/打卡入口** | 模块是流量高地却无转化出口；21 天打卡交付物客户无感知 | P1 |
| G5 | 推送页 5 条演示产品为**占位数据**（价格/口径与 PRODUCT_LIB 不符） | 顾问推送即错价，合规风险 | P1 |

## 6. 修复建议（待用户拍板范围）

### P0-A 顾问端行动闭环（改 `renderEmotionBodyCard` / `renderEmotionScanCard`）
- 卡内追加行动条：**① 登记身心觉察专项服务**（预填 cid+pid=emotion_body，跳服务台登记表单 `stShowSvcForm`）；**② 生成顾问意见草稿**（把 Top 体感/情绪/部位/雷达摘要写入「顾问意见」Tab 草稿区）；**③ 推荐推送**（走 PRODUCT_LIB 真口径，非演示数据）。
- 约束：沿用既有权限与合规话术（自评非结论、仅供顾问参考），不做医疗断言。

### P0-B 推荐引擎接入（顾问端 basecond + 客户端报告/能量站）
- 顾问端「基础信息与推荐」增补「身心觉察信号 → 推荐」段：有 ≥N 次自检记录或雷达 Top 中心命中情绪类 → 阶梯置顶 emotion_body（与 86 条件阶梯并列呈现，标注来源为「客户自评记录」）。
- 客户端 `crSecEB`/模块内：把现有文字提示升级为**产品卡 + 预约按钮**（`bookProduct` 既有链路）。

### P1-C 完成度口径补齐
- `consTestProgress` 探微阶段表追加 `{k:'emotion',n:'身心觉察自检'}`（done = cloudEmotionBody 非空）；客户端 `ASMT_KINDS` 同步加 emotion kind → 成员状态/asmsnap/报告查询三处同源。
- ⚠️ 需同步 rebaseline 报告查询相关静态计数与门禁（smoke/preflight/专项）。

### P1-D 推送页去占位化
- `renderPush` 的 5 条演示产品改为读 PRODUCT_LIB（含 emotion_body），标签改接 34 项主键 id。

### P2-E 模块内转化出口
- 身心觉察盒追加「21 天身心打卡」入口（`openCheckin('emotion_body')`）+ 完成 N 次记录后的轻量产品提示。

## 7. 决策请求（AskUserQuestion 建议项）

1. **范围**：仅做 P0（顾问行动闭环+推荐接入），还是 P0+P1 一把做完（含完成度口径与推送页去占位）？
2. **推荐触发阈值**：身心觉察记录 ≥ 几次 / 雷达 Top 中心命中即推荐 emotion_body？（建议：有记录即提示、≥3 次且情绪类 Top 即置顶）
3. **顾问意见草稿**：是否允许把自评汇总自动写入「顾问意见」Tab 草稿（顾问可改）？

---

*附：本评估所有结论均可在双端真源复现——检索词：emotionBody/emotionScan/emotionRadar/emotionLink/emotionCell（客户端）、cloudEmotion*（顾问端）、consTestProgress/ASMT_KINDS/renderBaseCond（口径）。*
