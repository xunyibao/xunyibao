# FHES chatHome 侧栏改造 · 动码清单（2026-12-11）

## 一、依据与路线
- 主理人认可设计稿 V2（`FHES_客户端对话首页_设计稿V2_20261211.html`）的三项侧栏补充，指令「走备份动码验证部署，先动 chatHome」。
- 路线：product / AI 工作台模式；延续 V1-V2 视觉谱系（青绿主 + 琥珀强调 + 大留白单焦点），侧栏收纳工作台/快测/任务/得分。
- 真源：E 盘 `publish-personal/index.html`，基底 md5 `27bbc986`（双副本四文件一致），1,989,779B。

## 二、真源结构（取证）
- CSS：`<style id="chStyle">`，char 1675837，55 处 `.ch-`。
- DOM：`<div id="chatHome" class="ch">`，char 1681082；含 `.ch-hd`（slogan/welcome/更多按钮）、`#chOnboard`、`#chGrp1..4`、`#chBrief`、`.ch-foot`。
- JS：`<script id="chScript">`，char 1684074，141 行；函数 `chatHomeRender/Onboard/Pick/Brief/More/Go/Hide/Show/Boot`。

## 三、硬约束（不动的部分）
1. **不修改 `chScript` 任何现有函数体**：对话引擎（`chatHomePick`→`fhesAgentOpen`）、标签版摘要（`chatHomeBrief`：`memberAssessment('me')`+`causeChainOf`+`aiFactsSnapshot`）、跳转（`chatHomeGo/Jump`）、登录闸（`chatHomeBoot`）、上轮三修复（`myPathUi`/`fhesHomeChrome`）、rel 成果——全部保留。
2. 不动 `agDrawer`、不动顾问端/relay/模型、不部署到 family-health 老链。
3. 分值/进度/任务一律读**客户端真实数据源**，无数据明确提示「去测评」，不推算、不补齐、不编造。

## 四、动码三步（增量注入，CRLF 保真）
### FIX-A：DOM（在 `#chatHome` 内加侧栏 + 主区包裹）
- 在 `<div id="chatHome" class="ch">` 后插入 `<aside class="chSideV2" id="chSideV2">`：品牌头、新对话、快测卡（onclick=`chatHomeTest()`，复用真自查）、工作台四项、任务及进度容器 `#chSideTasks`、能量场得分容器 `#chSideScores`、最近对话、设置脚。
- 将现有 `.ch-hd/.ch-onboard/.ch-index/.ch-brief/.ch-foot` 包进 `<div class="chMainV2">`，并新增顶部条（汉堡 `#chSideToggle`、slogan、头像）。
- 不改任何现有 id / onclick。

### FIX-B：CSS（追加到 chStyle 末尾）
- `.chSideV2` 固定 272px、固定区(品牌/新对话/快测) + 滚动区 + 固定设置脚；`.chMainV2` 弹性主区。
- 任务进度条、得分微条、details 展开、链接按钮、示例标签样式；全部 `min-height>=44px` 触摸目标。
- 920px 断点：侧栏改抽屉 + 遮罩 `#chSideScrim` + transform；560px 断点收紧主区。
- `focus-visible` 焦点环、`prefers-reduced-motion`。

### FIX-C：JS（新脚本 `<script id="chV2Script">`，独立作用域）
- `chV2RenderSidebar()`：
  - 快测入口复用 `chatHomeTest()`（34 项自查）。
  - 任务及进度：读 `onboardState()`、`curUser()`、`memberAssessment('me')`、`memberTanwei('me')` 判定完成态；5 项（个人资料/家庭档案/34项快测/探微测评/邀请家人），完成数/5 进进度条；无数据显示 0/5 待开始，不编造。
  - 能量场得分：读 `layerScore('me')`（五层 scores + total）、`memberTanwei('me').indices`（六维）；有数据显示真实分值与微条，无数据显示「未测评 + 去测评」引导；家庭能量场恒显示「需家人各自测评后聚合 + 邀请家人完成」链接（onclick=`chatHomeFamilyTest()`）。
  - 每项引导链接复用现有真函数：`chatHomeProfile()/chatHomeFamily()/chatHomeTest()/chatHomeMe()/chatHomeFamilyTest()/chatHomeBrief()`。
- 抽屉开关 `chV2Drawer(open)` + ESC 关闭 + aria-expanded；DOMContentLoaded/boot 后调用，`curUser()` 未登录不显示。

## 五、验证计划
- node --check 语法；DOM stub 实跑：侧栏三项 marker、真实数据驱动、无数据降级、抽屉、上轮成果保留。
- 变异零假绿：逐一破坏三项锚点/数据源，断言必须 FAIL。
- CRLF bareLF=0；四副本逐字节全等；体积增量对账。

## 六、部署与回滚
- 部署：新链 `xunyibao-advisor-workbench`（VKBTMFSNEY / `wbapp_lrDReXkYidh0zgWetbmYVG`），目录 `_publish_relay_oldcloud_export`，static / entryHtml=index.html，链接不变。主理人本轮已授权。
- 回滚备份：`_bak_chv2_20261211_002500/`（双副本四文件）。
