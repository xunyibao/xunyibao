# 健康画像总览 · Phase 1 权威对账底稿

> 目标文件：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/publish-client-v412/fhes-workspace.html`（真源，21,571 行）
> 四副本同步：真源 → `./fhes-workspace.html` + `publish-client/fhes-workspace.html`(`cp -p`) + `publish-personal/family.html`(`_minify_css_only.js` 重建)
> 资产闸：cap=1,626,500 B；当前 family.html=1,625,724 B（余量 776 B）。**本阶段净减优先，禁止抬闸。**

## 0. 已确认主理人决策
1. 资产闸策略＝净减优先（合并须净减字节，不抬闸）。
2. 入口形态＝新建独立 sub-tab「健康画像总览」。
3. 首期范围＝分期·首期核心：仅合并 顾问报告≡自查报告 + 趋势中心配置化；34项专项/痛点/家庭报告留 Phase 2。

## 1. 现状对账（顾问报告 vs 自查报告）
- 唯一真实差异＝数据源：顾问取 `load(KEYS.syncReport).snap`（服务端已审快照）；自查取本地 `localTestPlan(mid)`/`rptAbnormalOf(mid)`/`rptSnapOf(mid)`= `memberAssessSnap(mid)`。
- HTML 骨架同构（banner→概览 gauge+handoff+note→解读→分章→终端→转介→免责），共用助手：`jianjiTopBannerHtml`/`jianjiReferralHtml`/`rptGaugeRing`/`rptHandoffBar`/`renderInterpSection`/`rptNote`/`rptTerminalHtml`。
- 顾问独有区块（数据可用性派生）：结论/34项逐判定(`rptActionGroups`)/循环链(`rptComorbidHtml`)/体型三指数(`triLocalSnap`)/过程摘要(`rptSourceFlow`)/阶段报告(`rptStageReportsHtml`)/六维雷达(`rptRadar`)/风险等级(`rptDistRing`/`rptScaleBar`)/`rptTestPlanHtml`/`sixStepSection`/`rptEvoPathHtml`。
- 自查独有区块：阶段卡(`rptStageCardHtml`×3)/归档(`archRowsHtml`)/extra 注入(`rptSelfSystemRadarHtml` 等 7 块)/`localTestPlan`/`rptAbnormalOf`/`rptSnapOf`。

## 2. 改动映射

### 2a. 合并顾问≡自查 → `renderHealthProfile(verified, opts)`
- 新增薄分发器 `renderHealthProfile(verified, opts)`：**保留** `buildClientReport(s)`(L20200) 与 `rptPersonalReportHtml(mid,extra)`(L19789) 为内部 builder，不整搬重写（否则净增触发抬闸）。
- `verified===true`：取 `load(KEYS.syncReport).snap` → 调 `buildClientReport` + 追加顾问独有区块。
- `verified===false`：取本地 store → 调 `rptPersonalReportHtml` + 追加自查独有区块。
- 提取共用骨架（banner+概览块+解读+终端+免责）到 `renderHealthProfile` 内共用段，两分支仅追加各自独有区块。
- **去重 D1**：`openReportView`(L19184-19194) L19190 内联 `buildClientReport(r.snap)` → 改为 `renderHealthProfile(true,{print:true})`（保留工具栏/关闭/`closeReportView`/Esc 监听）。
- **去重 D2**：`renderHomeReport`(L5205) L5218-5229 顾问拼装 → 改为 `body = renderHealthProfile(true)`。
- **去重 D3（净减主力）**：两报告概览块(L20217-20234 / L19798-19807) 近同构 → 提取 `renderProfileOverviewBlock(verified,data)`，两处各删约 8–10 行。

### 2b. 趋势中心配置驱动 → `renderDimensionCard(opts)` + `TREND_CONFIG`
- `renderTrendCenter`(L20653-20679) 8 段内联 `cr-card`(L20658-20673) → 遍历 `TREND_CONFIG`(8 项) 调 `renderDimensionCard(opts)`。
- `renderDimensionCard(opts)`：`opts={title,kind,source,field,seriesDefs,scaleMax,yTicks,aria,emptyTip,footer}`；`kind∈{gate,weekly,ebTrend,multiline,single}` 五特例分支，底层复用 `gateTrendLine`(L20624)/`weeklyLineChart`(L15755)/`trendMultiLine`(L20623)/`ebTrendHtml`(L20607)/`ebLineChart`(L20555)，**不重写**这些原语。
- TREND_CONFIG 八项（source/维度常量/field/scaleMax/minN/原语）：①家庭地基 `gateHistory(u.familyId)`/total/100 ②周自查 `weeklyHistory()`/WEK_DIMS/5 ③魂魄 `trendArcByKindField(mid,'tanwei','hunpo')`/HUNPO_KEYS/100 ④六根五蕴 `...('liugen','roots')`/LIUGEN_DIMS/5 ⑤五层能量场 `...('liugen','layers')`/ENERGY_LAYERS/15 ⑥身心感知 `ebTrendHtml()`(特例) ⑦生活化指数 `trendArcByKindsField(mid,['wendao','weiyisheng'],'idx')`/TQ_INDICES/100 ⑧日新 `twArcList(mid).filter(weiyisheng&&total)`/total/100。
- `renderTrendCenter` 末尾保留 `renderEvalExportCard`(L20674)+免责(L20676)。

### 2c. 新 sub-tab「健康画像总览」
- `.home-subnav`(L444-453) `data-sub="profile"` 按钮后插入（文案「健康画像总览」，合规：`健康画像` 已见于 L16634，非受限词）。
- `HOME_SUB_ALIAS`(L5144) 加 `profile:'main'`（渲染复用 `homeSubMain`，同 trend）。
- L5159 守卫 `if(sub!=='trend'&&!HOME_SUB_MAP[sub])sub='main'` → 加 `&&sub!=='profile'`。
- L5176-5179 分发加 `else if(sub==='profile'){ try{renderHealthProfileOverview()}catch(e){} }`，镜像 trend 分发；`renderHealthProfileOverview()` ＝ `renderHealthProfile(false)` + `renderTrendCenter()` 组合的聚合视图。
- 复用 `homeSubMain`(L457) 容器，零新增 DOM，不破坏 `_dashTpl` 三级导航缓存(L5163)。

## 3. 门禁锚点（已修正——关键）
> ⚠️ 架构初稿误将 `page-reports`/`.rpt-embed`/`consReportOf`/`buildReportHtml` 当客户端锚点。经核实：`_preflight_local133.js` 中 `cli`=客户端源码、`con`=**顾问端**源码(`fhes-consultant-platform.html`)，上述 4 断言全在 `con`(顾问端)段。**对客户端 Phase 1 合并无关，不可误删客户端既有物去"保护"它们。**

客户端 Phase 1 须保留/新增：
- 保留：`l2MergedReportHtml`(L11473 调用 / L11560 定义)、`scBuildReportHtml`(L16073)、客户端自身 preflight(v4.20 探微/问道/WY_POOL/TW点灯死函数零复活)/v506(版本戳 `version:'V5.0.14'` / `ROLE_SKU_MIN={'B01':'L3','P1':'L2','P2':'L2','P7':'L2'}` / FBIN 锚点 / SVC 台 / ⑲ 零残留「修复」) 断言。
- 新增存在性断言（preflight + v506）：`renderHealthProfile` / `renderDimensionCard` / `TREND_CONFIG` / `data-sub="profile"`。

## 4. 净减字节估算
- 删除 D1(−120B) + D2(−380B) + D3(−600B 净) ≈ −1,100 B 量级（主导＝D3 概览块同构提取）。
- 新增 A1 `renderHealthProfile` 薄分发器(+250B) + A2 `renderDimensionCard`+`TREND_CONFIG`(+1,100B，与趋势段近中性抵消) + A3 sub-tab(+120B)。
- 净额 ≈ **−1,100 B**（源端）。family.html 现 1,625,724B → 预计 **~1,624,600B**，余量扩大，不抬闸可达成。
- 风险：若 `renderHealthProfile` 被实现为完全重写(整搬 buildClientReport+rptPersonalReportHtml 入新函数并删旧)，A1 膨胀至 +1,700B 量级→可能突破净减→触发抬闸。**规避：保持 buildClientReport/rptPersonalReportHtml 为内部 builder，renderHealthProfile 仅做取数参数化 + 共用骨架提取 + 分支追加。**

## 5. 验收标准
1. `_preflight_local133.js V5.0.14` **55/55**（含新增 4 token 断言）。
2. `_verify_online_v506.js` LOCAL + LIVE **239/239**（原断言不退化 + 新增锚点），⑲ 零残留「修复」=0。
3. 资产闸 ≤1,626,500 B 且**净减**（family.html < 1,625,724B）。
4. 四副本 md5 一致（源/`publish-client`/`publish-personal`/`publish-client-v412`）+ LIVE 复核：sub-tab 可见、`openReportView` 走 `renderHealthProfile(true)`、趋势中心 8 视图渲染不变。
5. 受限词零残留（健康评估/修复/症状…）；红线零付费保持；合规新词(生活化指数/生活方式状态复盘等)不误删。

## 6. 实施纪律
- 改真源后**立即** `cp -p` 同步 `./` + `publish-client/` + `_minify_css_only.js` 重建 `publish-personal/family.html`。
- 改完 `grep` 复核新增文案不含受限词。
- 部署须主理人当轮显式授权（不跨轮）。
