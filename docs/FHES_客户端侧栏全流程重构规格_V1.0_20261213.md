# FHES 客户端侧栏全流程重构规格 V1.0

- 日期：2026-12-13
- 对象：客户端真源 `_publish_relay_oldcloud_export/index.html`（基线指纹 `78134f5e`）
- 定位背景：后续对客户的**评价与审核统一以 FHES 模型为准**，侧栏须从"功能堆砌"升级为"客户全流程主线导航"
- 主理人拍板三项口径：① 全流程 SOP 一条主线；② 侧栏为主 + 老面板收进「更多」；③ 含深度重构（函数级整改）
- 工程纪律：文档先行 → 备份 → 动码 → 验证（含语法守卫 + 变异零假绿 + 全回归）→ 预览 → 显式授权才上线

---

## 1. 现状诊断（源码取证）

### 1.1 当前侧栏 `.chSideV2` 结构（HTML 1634 B，@1539553）
| 区块 | 内容 | 问题 |
|---|---|---|
| 品牌区 | 询祐阁 / 询易宝·家庭健康赋能 | 保留 |
| 快捷 | ＋新对话、⚡快测34项 | 保留 |
| 工作台 | 对话首页 / 个人资料 / 家庭档案 /  my 报告 | 与任务区、老面板功能三重重叠 |
| 任务及进度(标"示例") | 个人信息→家庭信息→34项快测→探微测评→邀请家人 | 全流程被打散为 5 个孤立按钮，缺问道/微壹生/报告/审核 |
| 能量场得分 | 分值卡 | 与流程脱节 |
| 最近对话 | 占位 | 保留 |
| 底部 | 设置 | 保留 |

### 1.2 四条结构性根因
1. **两套导航并存**：新侧栏（`chatHome*` 系列）与老面板系统 `CH_PANEL_REG`（8 个 kind：energy/role/reports/meeting/checkin/family/services/mine，经 `chPanelOpen(kind)` 抽屉）功能重叠，同功能两处入口。
2. **全流程无主线**：建档→快测→探微→问道→微壹生→报告→审核→跟进散落 3 区，客户不知走到哪步。
3. **入口错位（真 bug，取证修正）**：初始定义 `chatHomeProfile()`/`chatHomeFamily()` 均调用 `showBasicInfoForm("me")`；但源码后段 `<script id="chNavMineScript">` 覆盖链把二者都重绑到 `chPanelOpen("family")`——侧栏「个人资料」与「家庭档案」实际打开**同一个 family 面板**，语义不区分。注意 `showBasicInfoForm(mid)` 参数是**成员 id**（现有调用仅 `'me'`），**不存在** `showBasicInfoForm('family')` 用法，勿误用。
4. **场景入口缺失**：侧栏任务仅"探微测评"，问道、微壹生无独立入口；审核状态 `mineSync` 藏在 `chPanelOpen("mine")` 深处。

### 1.3 现有可复用资产（取证确认）
- 更多抽屉 `chMorePanel` 已含：快查34项 / 探微三阶段 / 问道 / 微壹生 / 能量站 / 家主页 / 创业者 —— `chatHomeGo(tab)` → `switchTab(tab)`。
- `switchTab` 支持 tab：`tanwei/wendao/weiyisheng/jiadao/products/dashboard/l3wb/mine`。
- 任务完成判定 `chV2TaskDone(key)`：profile / family / assess / tanwei 四种；进度渲染 `chV2Tasks()` 含 5 项 defs。
- 审核状态：`mineSync`（顾问审核意见），入口 `chPanelOpen("mine")`。

---

## 2. 重构目标：客户全流程 SOP 一条主线

把侧栏主滚动区改为**八步全流程链**，每步显示完成态 + 下一步引导，客户一眼看清"走到哪、下一步做什么"。八步与函数映射：

| 步 | 名称 | 说明 | 入口函数（真实存在） | 完成判定 |
|---|---|---|---|---|
| 1 | 个人建档 | 完善基础信息 | `chatHomeProfile()` | `chV2TaskDone('profile')` |
| 2 | 家庭档案 | 维护家庭结构 | `showBasicInfoForm('family')`（修复错位） | `chV2TaskDone('family')` |
| 3 | 34 项快测 | 约3分钟看清状态 | `chatHomeTest()` | `chV2TaskDone('assess')` |
| 4 | 探微测评 | 生成五层/六维数据 | `chatHomeMe()` | `chV2TaskDone('tanwei')` |
| 5 | 问道 | 适配改善 | `chatHomeGo('wendao')` | 访问态（无强判据，标"可选深化"） |
| 6 | 微壹生 | 精报告 | `chatHomeGo('weiyisheng')` | 访问态（无强判据，标"可选深化"） |
| 7 | 我的报告 | 查看顾问报告 | `chatHomeJump()` | 访问态 |
| 8 | 顾问审核 | 审核意见/跟进 | `chPanelOpen('mine')` | 依 `mineSync` 有内容 |

- 步骤 1-4 为**必走主线**，5-6 为**可选深化**，7-8 为**结果交付**；分组标签显示。
- 进度计数：`n / 8 已完成`（必走 4 步 + 可选 2 步 + 交付 2 步），进度条按完成数线性。
- 保留「能量场得分」「最近对话」两区（在流程链下方），底部「设置」保留。

---

## 3. 双轨收敛：侧栏为主 + 老面板收进「更多」

- 侧栏成为**唯一全流程主线**；原「工作台」4 项并入八步链（对话首页保留在顶部快捷/品牌下方）。
- 老面板系统 `CH_PANEL_REG` 的 8 个 kind **不删除、不注销**（功能保留）：
  - 从侧栏移除重复入口，统一在「更多」抽屉增补一环「面板/工具」入口行，经 `chPanelOpen(kind)` 进入 reports / meeting / checkin / services / energy / role / family / mine。
  - 现有更多抽屉的场景入口（快查/探微/问道/微壹生/能量站/家主页/创业者）保留不变。
- 效果：侧栏 = 流程主线；更多抽屉 = 场景 + 工具面板；无功能删除，入口归一。

---

## 4. 函数级整改清单（深度重构范围）

| # | 整改项 | 位置 | 动作 |
|---|---|---|---|
| F1 | 家庭档案入口错位 | 覆盖链 `chatHomeFamily=function(){...}` @1650019 | 覆盖层内把 `chPanelOpen("family")` 前插入语义标记（`chPanelOpen("family",{title:"家庭档案"})`），使个资/家庭虽共用面板但标题语义可区分；不新建不存在的函数、不破坏回退 `_chMinePrevFamily` |
| F2 | 进度"示例"标注 | `chSvTaskDemo` @侧栏 | 去除"示例"标，改为真实进度；避免对客显示"示例" |
| F3 | 任务链扩展 | `chV2Tasks()` @1558129 起 | defs 由 5 项扩为 8 项（`chV2TaskDone` 增 wendao/weiyisheng/report/audit 判定或访问态） |
| F4 | 侧栏 HTML 重排 | `<aside class="chSideV2">` @1539553 | 工作台 4 项并入八步链；新增分组标签；去"示例" |
| F5 | 更多抽屉补面板入口行 | `chMorePanel` @1544734 | 增补面板/kind 入口行（在原场景入口之后） |

> 边界：F1-F5 仅为导航/入口/完成态层；**不动** QUANT 引擎三块、判据单一真源、34 项种子、CH_DEMO_GATE、云服务配置、`quant:ex.quant` 工具字段、顾问端任何文件。

---

## 5. 不变量（验收硬闸）

1. 引擎三块（量化分显现 / 体系扩展 / 展示分层 / 客户话解释）逐字与备份相等。
2. 顾问端文件零改动（指纹保持 `024d73bf`）。
3. 整页所有 script 块可编译（语法守卫 `_syntax_guard_test.js` bad=0）。
4. CRLF 保真（loneLF=0）；UTF-8 中文正常。
5. 更多抽屉原 7 个场景入口保留；CH_PANEL_REG 8 个 kind 全部保留。
6. 全部原有测试套件 + 新增专项（含变异零假绿）通过。

---

## 6. 验证方案

- 新增 `_sidev2_test.js`：断言八步链齐全 / 顺序 / 完成判定 / 家庭档案入口修复 / 面板入口保留 / 变异零假绿。
- 语法守卫 `_syntax_guard_test.js`：整页 script 块编译 bad=0（堵住上轮整页瘫痪漏洞）。
- 原全套回归：`_qexplain/_qview/_qinject/_quant/_b19adv/_b19/_chmodel_noteligible/_chmodel_cforce/_c8_demo/_c8_demo_adv` 全绿。
- 不变量脚本：引擎块逐字相等、顾问端指纹不变、CRLF loneLF=0。
- 预览：真实 CSS + 真实渲染逻辑生成侧栏截图，待主理人确认。

---

## 7. 状态

- 规格先行完成，备份 `_bak_sidev2_20261213_2105/client.html`（`78134f5e`）已落盘。
- 下一步：动码 → 验证 → 预览 → **待授权上线**（未授权不动线上）。
