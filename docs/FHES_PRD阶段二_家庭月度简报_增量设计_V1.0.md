# FHES 阶段二 · 家庭月度健康简报 —— 增量架构设计 V1.0

> **文档编号**：XYG-FW-DES-PH2　**版本**：V1.0　**日期**：2026-11-08
> **归属**：深圳市询祐阁管理顾问有限公司
> **上游输入**：`FHES_PRD阶段二_家庭月度简报_增量PRD_V1.0.md`（PM 已起草）；`FHES_P0-01_fid家庭数据模型与迁移方案_V20261103.md`；`FHES_后续方案上线就绪度评估与落地设计_V1.0.md`；`FHES双端报告体系打通_规则报告V1.1.md`
> **本设计性质**：⛔ **仅架构增量设计，不修改任何代码、不部署、不发布、不上线**。所有「现状」均经只读实证；所有「设计」均为工程师/QA 后续轮输入。

---

## 0. 依赖与约束基线（只读实证）

> 【实证事实】下列状态来自已落盘文档的实测结论，本设计严格遵循：

| 依赖项 | 当前状态 | 对本阶段影响 | 来源 |
|---|---|---|---|
| **P0-01 fid 家庭归户** | 🔄 本团队进行中（草稿，未过评审，13+ 待确认项） | 家庭级聚合（共性问题/成员趋势对比）被卡；过渡＝**单成员视图** | P0-01 §1.2/§6 |
| **P0-02 配置中心** | ⏳ 未启动（`CFG={tempW:0.25}` 仅算法温度，无下发机制） | 简报模板/转化钩子文案需**内联硬编码**过渡 | 就绪度 §2 D1 |
| **P1-04 通知模块** | ⚠️ 部分可上线（站内 `inapp` 已通，`sms=pending_sms` 待通道） | 简报推送过渡＝**客户端内简报页 + 手动查看** | 就绪度 §4.3 |
| **P1-03 埋点管道** | ✅ 已上线 V5.0.25（`ev()`/`fhes_events` 表） | 简报打开率/转化埋点可接 `ev()`，过渡用 `localStorage` 计数 | 就绪度 §4.2 |
| **P0-03 交易闭环** | ✅ 已部署（产品码＝已付费凭证；`POST /api/productcode/redeem` 已上线） | 转化钩子指向现有 980 元 SKU，无需新建支付 | P0-03 云端核销设计 |
| **资产闸** | 客户端 1,707,435 B / 上限 1,850,000 B，**余量 142,565 B** | 单文件 HTML，无分包（P2-01 待启动）；新增 JS 须 ≤ ~2KB 量级 | P0-03 §0 / 就绪度 §4.6 |
| **报告体系 V1.1** | ✅ 已落地规则（三段式骨架 / 图>表>文 / 信达雅） | 简报/季报生成**复用**报告模块规则 | 报告规则 V1.1 |

> ⚠️ **资产闸特别提示**：P0-01 文档另记「family.html 余量 30,302 B」系**不同产物基线**（P0-01 测绘其自身副本）。本设计采用 P0-03 口径的**客户端真源余量 142,565 B** 作为权威约束（六副本字节全等，md5 `faca6c8c…`）。

---

## 1. 实现方案与框架选型

> 【设计建议】

- **架构模式**：客户端单文件 HTML（维持现状，不做分包重构），新增「月度简报」作为一个**独立 tab/页签**，生成逻辑内联进 `fhes-workspace.html` 真源。
- **生成策略（资产闸优先）**：
  - **过渡期（fid 未就绪）**：客户端打开时按 `localStorage` 月度标记判断是否跨月 → 触发「单成员简报」生成（仅本人周 Pulse + 六维活感特征），渲染三段式简报；提供「重新生成」按钮。
  - **fid 就绪后（无缝升级）**：将单成员聚合替换为 `wb_fhes_fid_<fid>_*` 家庭级聚合（共性问题/成员趋势对比），**UI 与生成骨架不变**，仅替换数据源适配层。
  - **服务端定时（远期，需 P2-01/relay cron）**：relay 侧每月 1 日定时生成简报快照并下发；本轮**不引入** relay cron，仅预留调用契约。
- **框架选型**：**不引入新框架**。复用现有客户端原生 JS + 既有报告渲染原语（`rptRadar`/`conic-gradient`/进度条）+ 报告体系 V1.1 三段式骨架。转化钩子复用 `FHES_SKU` 现有 980 元服务 SKU 入口。
- **医疗红线**：简报仅呈现「建议就医方向」，不诊断不开方；如触及 PHQ-9 第 9 题阳性，**强制**转介 400-161-9995。
- **PIPL**：户主仅见家庭汇总；未授权成员数据不出现；儿童报告去标签化、去病理化；转化钩子不泄露他成员明细。

---

## 2. 文件列表及相对路径（相对包根）

> 【设计建议】以下为**建议新增/修改文件**。因单文件架构，业务代码最终内联进真源；标注「触发资产闸」者须纳入体积评估；「不触发」为纯配置/文档类。

| # | 文件（相对包根 `E:/…/询易宝小程序-数据包/`） | 动作 | 触发资产闸 | 说明 |
|---|---|---|---|---|
| F-01 | `publish-client-v412/fhes-workspace.html` | 修改 | ✅ | 真源：新增「月度简报」tab + 生成/渲染逻辑内联（预估 ≤2KB） |
| F-02 | `fhes-workspace.html` / `publish-client/fhes-workspace.html` / `publish-personal/family.html` / `publish-personal/index.html` / `web-client/family.html` | 修改（cp -p 同步） | ✅ | 5 副本字节全等、CRLF 纯 |
| F-03 | `src/client/modules/monthlyBrief.js`（设计意图，待 P2-01 分包后外置） | 新增 | ❌（当前内联 F-01） | 简报生成 + 三段式渲染模块；分包就绪前内联真源 |
| F-04 | `docs/FHES_阶段二_月度简报_转化钩子文案_V1.0.md` | 新增 | ❌ | 980 元钩子文案（过渡内联，待 P0-02 热更） |
| F-05 | `_preflight_local133.js` | 修改（后续轮） | ❌ | 新增锚点：简报 tab 存在 / 三段式骨架 G1–G6 / 钩子文案常量 |
| F-06 | `_verify_online_v506.js` | 不改 | ❌ | 保持 402/402 绿（硬不变量） |

> ⚠️ 严禁：`web-client/index.html`（487B stub）、`publish-client/index.html`（陈旧入口）、`_sync_all92.js`（C-4 铁律绝不运行）、`fhes-data.*.js`（冻结资产 353,088B）。

---

## 3. 数据结构与接口

### 3.1 fid 字段契约（阶段二对 P0-01 的具体期望）

> 【实证事实 + 设计建议】P0-01 尚未定稿，本设计**明确声明**阶段二需要的 fid 接口的最小契约，供 P0-01 落地时对齐：

| 需求 | 期望的 fid 接口 | 过渡实现（fid 未就绪） |
|---|---|---|
| 家庭聚合数据源 | 读 `wb_fhes_fid_<fid>_weekly`（周表 25 项家庭级快照）+ `wb_fhes_fid_<fid>_gate`（Gate 27 题） | **单成员视图**：读本人 `wb_fhes_u_<uid>_*` 周 Pulse + 六维活感特征 |
| 成员列表 | 读 `wb_fhes_fid_<fid>_member_<mid>`（含 `relation`/`status`） | 仅本人（单成员） |
| 授权校验 | 经 `wb_fhes_fid_<fid>_consent` 的 `consent_status` | 本人数据默认可看 |
| 家庭指数 | 读 `wb_fhes_fid_<fid>_index`（famIndex 历史快照） | 用本人综合分替代 |

### 3.2 本地数据结构（JSON 示例）

```json
{
  "briefId": "MB-<uid|fid>-<YYYY-MM>",
  "scope": "single-member | family",
  "ownerUid": "<uid>",
  "fid": "<fid|null>",
  "period": { "year": 2026, "month": 11 },
  "trend": [
    { "memberId": "m1", "name": "张之千", "indexNow": 94, "indexPrev": 88, "delta": 6 }
  ],
  "commonIssues": [
    { "domain": "睡眠", "hitMembers": 2, "totalMembers": 3, "severity": "medium" }
  ],
  "actions": [
    { "priority": 1, "text": "本周安排 2 次睡前放松练习", "windowDays": 7 }
  ],
  "conversionHook": { "sku": "980元服务", "visible": true },
  "generatedAt": 1762540800000,
  "version": "V1.0"
}
```

### 3.3 Mermaid 类图

```mermaid
classDiagram
    class MonthlyBrief {
        +string briefId
        +'single-member'|'family' scope
        +string ownerUid
        +string fid
        +Period period
        +TrendPoint[] trend
        +CommonIssue[] commonIssues
        +ActionItem[] actions
        +ConversionHook conversionHook
        +number generatedAt
        +buildSingleMember(uid) MonthlyBrief
        +buildFamily(fid) MonthlyBrief
        +renderThreePart() string
    }
    class TrendPoint {
        +string memberId
        +string name
        +number indexNow
        +number indexPrev
        +number delta
    }
    class CommonIssue {
        +string domain
        +number hitMembers
        +number totalMembers
        +'low'|'medium'|'high' severity
    }
    class ActionItem {
        +number priority
        +string text
        +number windowDays
    }
    class FidAdapter {
        +readFamilyWeekly(fid) object
        +readMemberList(fid) object[]
        +readConsent(fid) object
        +readSingleMember(uid) object
    }
    class ReportRenderer {
        +threePartSkeleton(data) string
        +renderRadar() svg
    }
    MonthlyBrief "1" *-- "many" TrendPoint : 趋势对比
    MonthlyBrief "1" *-- "many" CommonIssue : 共性问题
    MonthlyBrief "1" *-- "many" ActionItem : 行动建议
    MonthlyBrief ..> FidAdapter : 取数(过渡=单成员)
    MonthlyBrief ..> ReportRenderer : 三段式渲染
    FidAdapter ..> P0_01_fid : wb_fhes_fid_*
```

---

## 4. 程序调用流程

### 4.1 月度简报生成与展示（时序图）

```mermaid
sequenceDiagram
    participant U as 用户(主理人/成员)
    participant C as 客户端 fhes-workspace.html
    participant A as MonthlyBrief 模块
    participant F as FidAdapter(过渡=单成员)
    participant R as ReportRenderer(三段式)
    participant L as localStorage(月度标记)
    participant S as SKU/转化钩子

    U->>C: 打开「月度简报」tab
    C->>L: 读取本月标记 MB-*-YYYY-MM
    alt 未生成 or 手动「重新生成」
        C->>A: buildBrief(ownerUid, fid?)
        A->>F: readSingleMember(uid) / readFamilyWeekly(fid)
        F-->>A: 周Pulse+六维活感 / 家庭聚合
        A->>A: 计算 trend / commonIssues / actions(3条)
        A->>R: threePartSkeleton(data)
        R-->>A: 综述→解读→总结 HTML(图>表>文)
        A->>S: 取 980元 钩子文案(内联/待P0-02)
        A-->>C: 简报 HTML + 钩子
        C->>L: 写本月标记
    end
    C-->>U: 渲染三段式简报 + 转化钩子
    U->>C: 点击钩子
    C->>S: 跳转 980元 SKU 购买(复用P0-03)
```

> 说明：**fid 未就绪时** `FidAdapter.readFamilyWeekly` 降级为 `readSingleMember`，scope=single-member；fid 就绪后切换 scope=family，UI 不变（无返工）。

---

## 5. 任务列表（有序 T01–T04）

> ⛔ 以下为**后续工程师/QA 轮**任务；本轮架构师阶段仅产出本文档。依赖链 T01→T02→T03→T04。

| 任务 ID | 类别 | 任务名 | 源文件 | 依赖 | 优先级 | 验收标准 |
|---|---|---|---|---|---|---|
| **T01** | 数据适配层 | 实现 `FidAdapter` 单成员视图 + fid 读取契约桩（scope 可切） | F-01（内联）/ F-03 | — | P0 | ① 单成员视图可用；② fid 就绪后能无缝切 family（仅改数据源）；③ 零破坏既有 `u_` 键 |
| **T02** | 生成逻辑 | 月度简报生成器（trend/commonIssues/3 行动建议）+ 季报升级分支 | F-01 / F-03 | T01 | P0 | ① 当月数据→简报页链路通；② 趋势对比渲染；③ 季报逻辑（连续会员）骨架就位 |
| **T03** | 呈现层 | 三段式简报 UI + 转化钩子 + 手动「重新生成」 | F-01 / F-04 | T02 | P0 | ① 复用报告体系 V1.1 三段式（G1–G6 门禁）；② 980 元钩子展示；③ 医疗红线/PIPL 校验 |
| **T04** | 集成+门禁 | 5 副本同步 + 资产闸/CRLF/门禁验证 + 埋点接入 | F-01~F-02 / F-05 | T01,T02,T03 | P0 | ① 6 副本字节全等+CRLF纯；② 资产闸 ≤1,850,000B（余量≥140KB）；③ `_preflight_local133.js` 新锚点通过；④ 钩子点击接 `ev()` 埋点 |

```mermaid
graph LR
  T01["T01 数据适配层<br/>P0"] --> T02["T02 生成逻辑<br/>P0"]
  T02 --> T03["T03 三段式UI+钩子<br/>P0"]
  T03 --> T04["T04 集成+门禁+资产闸<br/>P0"]
```

---

## 6. 依赖包 / 外部服务列表

> 【实证事实】客户端为双端单文件 HTML，**不引入 npm 包**；所有能力复用既有真源函数。

| 依赖 | 类型 | 状态 | 用途 |
|---|---|---|---|
| 既有报告渲染原语（`rptRadar`/`svgRadar6`/`conic-gradient`/`ixBar`） | 内部函数 | ✅ 已落地 | 三段式图形 |
| `FHES_SKU`（48 项，含 980 元服务） | 内部常量 | ✅ 已落地 | 转化钩子数据源 |
| `ev()` / `fhes_events` | 内部+云端 | ✅ 已上线 | 简报打开率/转化埋点 |
| **P0-01 fid 键族** | 云端键族 | 🔄 进行中 | 家庭级聚合（fid 就绪后） |
| **P0-02 配置中心** | 服务端配置下发 | ⏳ 未启动 | 简报模板/钩子文案热更（过渡内联） |
| **P1-04 通知模块** | 推送通道 | ⚠️ 部分 | 简报推送（过渡站内+手动） |

---

## 7. 共享知识（跨文件约定）

> 本阶段与阶段三/四/五共享以下约定（统一写入各阶段设计）：

1. **三段式骨架铁律**：所有报告/简报/纪要/年报均遵循 `综述→解读→总结`；图:表:文 配比 9:1:0 / 7:2:1 / 5:1:4；综述段 ≤120 字且无 `<table>`（报告规则 V1.1 §2）。
2. **fid 适配层统一**：各阶段均通过 `FidAdapter` 取数；**过渡期为单成员视图，fid 就绪后切 family 视图，UI 不变**。禁止各阶段各自硬编码家庭聚合。
3. **医疗红线**：仅「建议就医方向」，不诊断不开方；PHQ-9 第9题阳性 → 强制转介 **400-161-9995**（统一常量 `MEDICAL_HOTLINE`）。
4. **PIPL**：户主仅见汇总；未授权成员数据不出现；儿童去标签化/去病理化；转化钩子不泄露他成员明细。
5. **资产闸铁律**：单文件 HTML，新增 JS 控制在 ~2KB 量级；版本戳保持 **V5.0.26**；CRLF 纯；六副本字节全等；绝不运行 `_sync_all92.js`。
6. **转化钩子指向**：一律指向现有 `FHES_SKU` 既有 SKU（980 元服务 / 长辈安康 9800 元），不新建支付。

---

## 8. 待明确事项（待 fid / 配置中心 / 通知模块定稿）

> 下列须主理人/相关模块定稿后方能闭合，本设计已给出过渡实现，不阻塞开工：

| # | 待定项 | 影响 | 过渡方案 | 谁定稿 |
|---|---|---|---|---|
| O-01 | fid 家庭聚合键族最终命名与字段（P0-01 §3.2/§6 Q2/Q6） | 家庭级共性问题/趋势 | 单成员视图 | P0-01 + 主理人 |
| O-02 | 简报发送渠道与频次（站内/短信/微信） | 推送能力 | 客户端内简报页+手动 | P1-04 + 主理人 |
| O-03 | 季报是否默认开启 / 仅连续会员 | 季报范围 | 连续会员专享骨架 | 主理人 |
| O-04 | 转化钩子折扣力度与时效 | 钩子文案 | 内联固定文案（待 P0-02 热更） | P0-02 + 主理人 |
| O-05 | 对未授权成员是否展示「引导授权」 | 合规边界 | 不展示明细，仅占位 | PIPL + 主理人 |
| O-06 | 简报打开率/转化埋点事件命名 | 报表口径 | 先 `localStorage` 计数，后接 `ev()` | P1-03 |

---

## 9. 与 P0-01 / P0-02 / P2-01 / P1-02 / P1-04 接口契约

| 上游模块 | 契约点（本设计声明） | 状态 |
|---|---|---|
| **P0-01 fid** | 读 `wb_fhes_fid_<fid>_weekly` / `_gate` / `_member_<mid>` / `_consent` / `_index`；过渡读 `wb_fhes_u_<uid>_*` | 🔄 进行中；本设计仅声明最小读取契约 |
| **P0-02 配置中心** | 简报模板/钩子文案经 `CFG` 可下发 schema 读取（键空间 `brief.template` / `brief.hookCopy`）；过渡=内联常量 | ⏳ 未启动；过渡内联 |
| **P2-01 分包** | 模块 `monthlyBrief.js` 外置为子包（需 P2-01 架构裁决）；当前内联真源 | ⏳ 未启动；当前内联 |
| **P1-02 运营后台** | 简报打开率/转化数据经 `fhes_events` 上报，后台只读展示（不另写） | ⏳ 未启动 |
| **P1-04 通知** | 简报生成后调用 `notify(ownerUid, 'inapp', briefReady)`；过渡=客户端内提示 | ⚠️ 部分；仅 inapp |

---

*本设计为阶段二（家庭月度简报）架构增量设计唯一交付物，不含任何代码改动、部署或上线动作。所有依赖状态引用自已落盘实证文档；fid/配置中心/通知模块接口以「最小契约 + 过渡实现」声明，待相关模块定稿后无缝升级。*
