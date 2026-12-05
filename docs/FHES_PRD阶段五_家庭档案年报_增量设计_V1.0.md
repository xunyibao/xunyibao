# FHES 阶段五 · 家庭档案年报 —— 增量架构设计 V1.0

> **文档编号**：XYG-FW-DES-PH5　**版本**：V1.0　**日期**：2026-11-08
> **归属**：深圳市询祐阁管理顾问有限公司
> **上游输入**：`FHES_PRD阶段五_家庭档案年报_增量PRD_V1.0.md`（PM 已起草）；`FHES_P0-01_fid家庭数据模型与迁移方案_V20261103.md`；`FHES_后续方案上线就绪度评估与落地设计_V1.0.md`；`FHES双端报告体系打通_规则报告V1.1.md`
> **本设计性质**：⛔ **仅架构增量设计，不修改任何代码、不部署、不发布、不上线**。所有「现状」均经只读实证；所有「设计」均为工程师/QA 后续轮输入。

---

## 0. 依赖与约束基线（只读实证）

> 【实证事实】

| 依赖项 | 当前状态 | 对本阶段影响 | 来源 |
|---|---|---|---|
| **fid 主数据（P0-01 / P1-06）** | 🔄 本团队进行中（草稿；`FHES_SKU`/主数据导出 ✅ 已落地，但家庭键族未定稿） | 档案归属家庭键、全年趋势聚合需 fid；过渡＝**单成员档案（localStorage）** | P0-01 §3.2 / 阶段五 PRD §3 |
| **P0-02 配置中心** | ⏳ 未启动（`CFG` 仅算法温度） | 年报/摘要模板需**内联硬编码**过渡 | 就绪度 §2 D1 |
| **P1-04 通知模块** | ⚠️ 部分（站内 inapp 已通） | 摘要推送/年报送达过渡＝**站内+手动** | 就绪度 §4.3 |
| **报告体系 V1.1** | ✅ 已落地（三段式骨架） | 就医摘要/年报生成复用 | 报告规则 V1.1 |
| **资产闸** | 1,707,435 B / 上限 1,850,000 B，**余量 142,565 B** | 单文件 HTML，无分包；新增 JS ≤ ~2KB | P0-03 §0 |
| **PIPL** | 主理人 L2 维护；成员本人录入/授权；顾问只读汇总；儿童仅监护人可见；医生摘要去标识化 | 档案/摘要权限硬约束 | 阶段五 PRD §6 / GAP §六 |

---

## 1. 实现方案与框架选型

> 【设计建议】

- **架构模式**：新增「家庭档案」页（按成员录入病史/用药/过敏/确诊）+ 「就医摘要生成器」+ 「家庭年报生成器」，内联进 `fhes-workspace.html` 真源。
- **数据归属（fid 优先）**：
  - fid 就绪：档案写 `wb_fhes_fid_<fid>_member_<mid>`（成员级，挂家庭下）+ 家庭级汇总快照；**未授权成员数据不入库明细**（PIPL）。
  - 过渡：单成员档案存 `localStorage`（本人键），fid 就绪后归户；模板内联。
- **就医摘要**：一键生成《给医生看的健康摘要》，**去标识化**（医生为接收方，不含姓名/手机号等直接标识符；含生理指标/用药/过敏警示，去病理化表述）。
- **家庭年报**：自然年时间窗（1/1–12/31）聚合全年趋势 + 改善成果 + 里程碑（情感交付）；复用报告体系 V1.1 三段式。
- **医疗红线边界**：摘要/年报仅给「建议就医方向」，不诊断不开方；如含用药/过敏警示须标注「非医疗处方、仅供参考」，PHQ-9 第9题阳性强制转介 400-161-9995（O-03 待定边界）。

---

## 2. 文件列表及相对路径（相对包根）

| # | 文件（相对包根） | 动作 | 触发资产闸 | 说明 |
|---|---|---|---|---|
| F-01 | `publish-client-v412/fhes-workspace.html` | 修改 | ✅ | 真源：新增「家庭档案」页 + 摘要生成器 + 年报生成器（预估 ≤2KB） |
| F-02 | 5 副本（同阶段二 F-02） | 修改（cp -p） | ✅ | 字节全等、CRLF 纯 |
| F-03 | `src/client/modules/familyArchive.js`（设计意图，待 P2-01 外置） | 新增 | ❌（内联） | 档案/摘要/年报逻辑；分包前内联 |
| F-04 | `_preflight_local133.js` | 修改（后续轮） | ❌ | 新增锚点：档案页/摘要三段式/年报三段式 G1–G6 |
| F-05 | `_verify_online_v506.js` | 不改 | ❌ | 保持 402/402 绿（硬不变量） |

> 严禁同阶段二（stub / 陈旧入口 / `_sync_all92.js` / `fhes-data.*.js`）。

---

## 3. 数据结构与接口

### 3.1 fid 字段契约（阶段五对 P0-01 的具体期望）

> 【实证事实 + 设计建议】

| 需求 | 期望的 fid 接口 | 过渡实现（fid 未就绪） |
|---|---|---|
| 档案归属 | 写 `wb_fhes_fid_<fid>_member_<mid>`（含 `relation`/`status`/`consent_status`） | 单成员 `localStorage`（本人键） |
| 家庭汇总快照 | 读 `wb_fhes_fid_<fid>_meta` / `_report` | 单成员聚合 |
| 全年趋势聚合 | 读 `wb_fhes_fid_<fid>_index`（famIndex 历史快照） + 各成员周 Pulse | 单成员历史 |
| 授权校验 | 读 `wb_fhes_fid_<fid>_consent`（`consent_status`） | 本人默认可录，未授权不入库明细 |

### 3.2 本地数据结构（JSON 示例）

```json
{
  "archive": {
    "fid": "<fid|null>",
    "memberId": "m1",
    "medicalHistory": [ { "system": "心血管", "note": "高血压史", "confirmedBy": "XX医院" } ],
    "medications": [ { "name": "氨氯地平", "dose": "5mg qd" } ],
    "allergies": [ { "name": "青霉素", "severity": "high" } ],
    "diagnosis": [ { "name": "2型糖尿病", "at": 1700000000000 } ],
    "consentStatus": "granted | unrecorded",
    "updatedAt": 1762540800000
  },
  "summary": {
    "deidentified": true,
    "forDoctor": true,
    "sections": [ "用药", "过敏警示", "近期指标趋势" ],
    "generatedAt": 1762540800000
  },
  "annualReport": {
    "year": 2026,
    "windowStart": 1769884800000,
    "windowEnd": 1801344000000,
    "trend": [ { "memberId": "m1", "indexStart": 80, "indexEnd": 94 } ],
    "milestones": [ "长辈安稳过冬", "全家睡眠改善" ],
    "generatedAt": 1801344000000
  },
  "version": "V1.0"
}
```

### 3.3 Mermaid 类图

```mermaid
classDiagram
    class FamilyArchive {
        +string fid
        +string memberId
        +MedicalRecord[] medicalHistory
        +Medication[] medications
        +Allergy[] allergies
        +Diagnosis[] diagnosis
        +'granted'|'unrecorded' consentStatus
        +number updatedAt
        +saveLocal(uid) void
        +saveToFid(fid, mid) void
        +buildSummary() object
        +buildAnnualReport(year) object
    }
    class MedicalRecord {
        +string system
        +string note
        +string confirmedBy
    }
    class Medication {
        +string name
        +string dose
    }
    class Allergy {
        +string name
        +'low'|'medium'|'high' severity
    }
    class DoctorSummary {
        +boolean deidentified
        +boolean forDoctor
        +string[] sections
    }
    class AnnualReport {
        +number year
        +number windowStart
        +number windowEnd
        +TrendPoint[] trend
        +string[] milestones
    }
    class FidArchiveStore {
        +writeMember(fid, mid, data) void
        +readConsent(fid) object
    }
    FamilyArchive "1" *-- "many" MedicalRecord
    FamilyArchive "1" *-- "many" Medication
    FamilyArchive "1" *-- "many" Allergy
    FamilyArchive "1" *-- "many" Diagnosis
    FamilyArchive ..> DoctorSummary : 就医摘要
    FamilyArchive ..> AnnualReport : 家庭年报
    FamilyArchive ..> FidArchiveStore : 归户(fid就绪)
    FidArchiveStore ..> P0_01_fid : wb_fhes_fid_<fid>_member_<mid>
```

---

## 4. 程序调用流程

```mermaid
sequenceDiagram
    participant U as 成员/主理人
    participant C as 客户端 fhes-workspace.html
    participant A as FamilyArchive 模块
    participant S as 存储(FidStore/过渡localStorage)
    participant RR as ReportRenderer(三段式)
    participant N as P1-04 通知(过渡inapp)

    U->>C: 打开「家庭档案」页
    C->>A: 录入/编辑 病史/用药/过敏/确诊
    A->>S: saveLocal(uid) / saveToFid(fid, mid)
    S-->>A: 落库(未授权不入库明细)
    U->>C: 就医前→生成「给医生看的健康摘要」
    C->>A: buildSummary()
    A->>A: 去标识化 + 医疗红线校验
    A->>RR: threePartSkeleton(summary)
    RR-->>A: 综述→解读→总结 摘要HTML(去标识)
    A-->>C: 摘要展示 + 可复制/打印
    Note over C,N: 年终(自然年)
    U->>C: 生成「家庭年度健康年报」
    C->>A: buildAnnualReport(2026)
    A->>RR: threePartSkeleton(report)
    RR-->>A: 年报HTML(趋势+改善+里程碑)
    A->>N: notify(ownerUid,'inapp',annualReportReady)
```

---

## 5. 任务列表（有序 T01–T04）

| 任务 ID | 类别 | 任务名 | 源文件 | 依赖 | 优先级 | 验收标准 |
|---|---|---|---|---|---|---|
| **T01** | 档案数据层 | `FamilyArchive` 单成员档案（localStorage）+ fid 契约桩（过渡=单成员） | F-01 / F-03 | — | P0 | ① 病史/用药/过敏/确诊可录入；② 未授权成员不入库明细；③ fid 就绪无缝归户 |
| **T02** | 就医摘要 | 去标识化摘要生成器（三段式 + 医疗红线） | F-01 / F-03 | T01 | P0 | ① 一键生成；② 去标识化（医生接收方）；③ PHQ-9 第9题→400-161-9995 |
| **T03** | 家庭年报 | 自然年窗口年报生成器（趋势+改善+里程碑） | F-01 / F-03 | T01 | P0 | ① 年终一键生成；② 复用报告体系 V1.1 三段式（G1–G6）；③ 里程碑情感交付可选 |
| **T04** | 集成+门禁 | 5 副本同步 + 资产闸/CRLF/门禁 + 推送接入 | F-01~F-05 | T01,T02,T03 | P0 | ① 6 副本字节全等+CRLF纯；② 资产闸余量≥140KB；③ 摘要/年报三段式锚点通过；④ 推送接 P1-04（过渡 inapp） |

```mermaid
graph LR
  T01["T01 档案数据层<br/>P0"] --> T02["T02 就医摘要<br/>P0"]
  T01 --> T03["T03 家庭年报<br/>P0"]
  T02 --> T04["T04 集成+门禁+资产闸<br/>P0"]
  T03 --> T04
```

---

## 6. 依赖包 / 外部服务列表

| 依赖 | 类型 | 状态 | 用途 |
|---|---|---|---|
| 报告渲染原语 | 内部函数 | ✅ 已落地 | 摘要/年报三段式 |
| `fhesCloud()` 云端 DB | 内部+云端 | ✅ 已接通 | fid 就绪后档案上云 |
| **P0-01 fid 键族** | 云端键族 | 🔄 进行中 | 档案主键/家庭聚合 |
| **P0-02 配置中心** | 服务端配置下发 | ⏳ 未启动 | 摘要/年报模板热更（过渡内联） |
| **P1-04 通知** | 推送通道 | ⚠️ 部分 | 摘要/年报送达（过渡 inapp） |

---

## 7. 共享知识（跨文件约定）

> 同阶段二 §7（三段式骨架 / fid 适配层统一 / 医疗红线 400-161-9995 / PIPL / 资产闸铁律 V5.0.26 / 转化钩子指向既有 SKU）。本阶段补充：

11. **档案归属 fid 主键铁律**：所有家庭档案以 `wb_fhes_fid_<fid>_` 为归属；过渡单成员 `localStorage` 仅本人键；**未授权成员数据绝不入库明细**（PIPL 硬约束）。
12. **就医摘要去标识化铁律**：摘要面向医生，须去除直接标识符（姓名/手机号/精确地址），保留生理指标与用药/过敏警示；表述去病理化、非医疗处方，标注「仅供参考」。

---

## 8. 待明确事项（待 fid / 配置中心 / 通知模块定稿）

| # | 待定项 | 影响 | 过渡方案 | 谁定稿 |
|---|---|---|---|---|
| O-01 | 档案由谁录入（主理人代录 vs 成员自录） | 录入入口 | 成员自录 + 主理人代录双入口 | 主理人 |
| O-02 | 病史 15 系统分类 + 家族 4 组（23 魔方整合）是否纳入 | 档案结构 | 先自由文本录入，结构待定 | 主理人 + 数据 |
| O-03 | 摘要是否含用药/过敏警示（医疗红线边界） | 红线边界 | 含警示但标注「非处方·仅供参考」 | 合规 + 主理人 |
| O-04 | 年报是否含里程碑「情感交付」 | 年报内容 | 可选里程碑模块 | 主理人 |
| O-05 | fid 家庭键族最终命名与字段（P0-01 §3.2） | 档案主键 | 单成员 localStorage | P0-01 + 主理人 |
| O-06 | 摘要/年报送达渠道（站内/短信/微信） | 送达 | 站内+手动转发 | P1-04 + 主理人 |

---

## 9. 与 P0-01 / P0-02 / P2-01 / P1-02 / P1-04 接口契约

| 上游模块 | 契约点（本设计声明） | 状态 |
|---|---|---|
| **P0-01 fid** | 写 `wb_fhes_fid_<fid>_member_<mid>`（病史/用药/过敏/确诊 + `consent_status`）；读 `wb_fhes_fid_<fid>_index` 做全年聚合；过渡 `localStorage` | 🔄 进行中 |
| **P0-02 配置中心** | 摘要/年报模板经 `CFG` 可下发（键 `archive.summaryTpl`/`archive.reportTpl`）；过渡内联 | ⏳ 未启动 |
| **P2-01 分包** | `familyArchive.js` 外置子包（待 P2-01 裁决）；当前内联 | ⏳ 未启动 |
| **P1-02 运营后台** | 档案/年报状态经 `fhesCloud` 上报，后台只读；不另写 | ⏳ 未启动 |
| **P1-04 通知** | 摘要 `notify(memberUid,'inapp',summaryReady)` / 年报 `notify(ownerUid,'inapp',annualReportReady)`；过渡站内+手动 | ⚠️ 部分 |

---

*本设计为阶段五（家庭档案年报）架构增量设计唯一交付物，不含代码改动/部署/上线。fid 主键/配置中心/通知接口以「最小契约 + 过渡实现」声明，待相关模块定稿后无缝升级。*
