# FHES 顾问端侧栏字号宽度与重排规格 V7.0（2026-12-14）

## 一、背景与取证
主理人反馈：顾问端侧栏字体偏小、结构不便，要求放大字体、必要时加宽侧栏，并调整卡片排列方式。

部署前三向取证（`_advsidebar_probe.js` / `_advsidebar_cards_probe.js`，线上真源 `ef300526`，1,532,022 B）：

| 项 | 实测当前值 |
|---|---|
| 侧栏宽度 | `.side{width:210px}`；移动抽屉 `@media(max-width:1024px){.side{width:240px}}` |
| 内容区避让 | `.main{margin-left:210px}`；移动端 `margin-left:0` |
| 侧栏标题 | `.side-h h1` 15px |
| 导航项 | `.nav-item` 13px；分组 `.nav-grp` 11px；底栏 `.side-f` 11px |
| 卡片标题 | `.advhub-h` 13px、`.advbiz-t`/`.advbiz-h` 12px |
| 卡片正文 | `.advbiz-line` 11px、`.advhub-kv/step/prog` 11px、按钮 11px |

**硬约束**：`.side` 为 `position:fixed`，`.main` 靠 `margin-left:210px` 避让。加宽侧栏必须同步改 `.side` 宽、`.main` 的 `margin-left`、移动抽屉宽三处，否则内容被遮挡。V6 滚动块 `#advHubRoot{max-height:calc(100vh - 160px);overflow-y:auto}` 必须保留。

候选注入实测（未改文件）：
- 只放大字号（210px）：横向溢出 false、遮挡 false、滚动仍可用。
- 放大字号 + 加宽 260px（main 同步 260、移动 290）：横向溢出 false、遮挡 false、滚动仍可用。

侧栏六块当前顺序（运行时 DOM，`#advHubRoot` 直接子节点）：
1. `#advHubCard` 客户工作台
2. `#advBizRoot` 业务总览（五卡合并 grid）
3. `#advSelfCard` 客户自测·34项
4. `#advHubCont` 延续服务
5. `#advHubWork` 主工作组
6. `details.advhub-more` 更多·全部功能导航

## 二、主理人拍板口径（2026-12-14）
1. **字号档位：明显放大** —— 标题 15→17、导航 13→15、卡片标题 13/12→15、正文 11→13px。
2. **宽度：加宽到 260px** —— 桌面 `.side` 210→260px、`main` margin-left 同步 260px；移动抽屉 240→290px。
3. **结构调整：按服务主线重排六块** —— 客户工作台 → 自测34项 → 业务总览五卡 → 延续服务 → 主工作组 → 更多。五卡内部不拆、不改内容。

## 三、实现方案（追加覆盖块，原字节逐字保留）
新增 `<script id="advSideLayoutScript">` 追加块（插在 `lastIndexOf('</body>')` 前，紧随 V6 块之后），内含幂等 CSS：

### 3.1 字号放大（明显档）
```
.side-h h1{font-size:17px!important}
.side-h .slogan,.side-h p{font-size:12px!important}
.nav-grp{font-size:13px!important}
.side-nav .nav-item{font-size:15px!important}   /* 双类选择器：单类 .nav-item 被更高优先级规则拦截，实测无效 */
.nav-badge{font-size:11px!important}
.side-f{font-size:12px!important}
.advhub-h{font-size:15px!important}
.advhub-kv,.advhub-hint,.advhub-empty,.advhub-id span,.advhub-lei,.advhub-prog-h,.advhub-pnum,.advhub-step,.advhub-more summary,.advhub-go button,.advhub-work button{font-size:13px!important}
.advhub-id b{font-size:19px!important}.advhub-lei b{font-size:20px!important}
.advbiz-h,.advbiz-t{font-size:15px!important}
.advbiz-line,.advbiz-btns button{font-size:13px!important}
```
保留 V5 自测卡/延续区/审核卡字号同步放大（`.advself-*`/`.advhub-cont` 相关 11→13px）。

### 3.2 侧栏加宽（桌面 + 移动同步）
```
.side{width:260px!important}
.main{margin-left:260px!important}
@media(max-width:1024px){.side{width:290px!important}.main{margin-left:0!important}}
```

### 3.3 六块 order 重排（仅 flex order，不移动 DOM、不改内容）
`#advHubRoot` 为 flex 列容器，用 `order` 重排六块：
```
#advHubCard{order:1}
#advSelfCard{order:2}
#advBizRoot{order:3}
#advHubCont{order:4}
#advHubWork{order:5}
#advHubRoot .advhub-more{order:6}
```
> 注：若 `#advHubRoot` 非 flex，追加 `display:flex!important;flex-direction:column!important`（需无头实测确认不破坏 V6 滚动与原有布局）。

### 3.4 兼容约束
- V6 滚动块不动：`#advHubRoot` 的 `max-height/overflow-y` 保留。
- V1–V5 注入块、量化四块、`CH_DEMO_GATE`、顾问内部诊断区全部逐字保留。
- 幂等：重复注入只保留一份 `#advSideLayoutCss` 样式块。
- CRLF 保真，去追加块后与备份 `ef300526` 逐字全等。

## 四、验收标准
- 专项测试含变异零假绿；V1–V6 兼容全绿；语法守卫 8/8；全套回归 exit=0。
- 无头真行为：字号达标（标题17/导航15/正文13）、侧栏宽260/main margin 260（移动290/0）、六块 order 正确、无横向溢出、无内容遮挡、滚动仍可用、幂等不重复、JS 异常 0。
- 预览截图：放大后无重叠/截断/溢出，重排顺序符合服务主线。

## 五、发布纪律
- 本阶段只做本地验证态，**不动线上**；上线须主理人显式授权。
- 仅覆盖顾问端槽位（`xunyibao-test` / `wbapp_VTpCS5dkUaWmo6a6m2t7S9` / 目录 `_publish_relay_newcloud/public`），客户端零改动。
- 回滚备份 `_bak_advlayout_v7_20261214/advisor.html`（`ef300526`）。
