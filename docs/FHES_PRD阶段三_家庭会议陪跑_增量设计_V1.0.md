# FHES 阶段三 · 家庭会议陪跑 —— 增量架构设计 V1.0

> **文档编号**：XYG-FW-DES-PH3　**版本**：V1.0　**日期**：2026-11-08
> **归属**：深圳市询祐阁管理顾问有限公司
> **上游输入**：`FHES_PRD阶段三_家庭会议陪跑_增量PRD_V1.0.md`（PM 已起草）；`FHES_P0-01_fid家庭数据模型与迁移方案_V20261103.md`；`FHES_P0-03_云端核销与防复用_增量设计_V20261108.md`；`FHES_后续方案上线就绪度评估与落地设计_V1.0.md`；`FHES双端报告体系打通_规则报告V1.1.md`
> **本设计性质**：⛔ **仅架构增量设计，不修改任何代码、不部署、不发布、不上线**。所有「现状」均经只读实证；所有「设计」均为工程师/QA 后续轮输入。

---

## 0. 依赖与约束基线（只读实证）

> 【实证事实】

| 依赖项 | 当前状态 | 对本阶段影响 | 来源 |
|---|---|---|---|
| **face2face 预约能力** | ✅ 已落地（预约入口、额度查询、对谈记录） | 直接复用，做预约 MVP | 阶段三 PRD §3 |
| **P0-03 交易闭环** | ✅ 已部署（`POST /api/productcode/redeem` 原子核销 + 防复用；产品码＝已付费凭证） | 对谈额度/服务凭证可载于产品码；核销即购买完成 | P0-03 云端核销设计 §3.1 |
| **P0-01 fid 家庭共识数据** | 🔄 本团队进行中（草稿，未过评审） | 共识纪要需读取家庭共识视图数据；过渡＝**单成员/本机共识草稿** | P0-01 §3.5 / 阶段三 PRD §3 |
| **P1-02 运营后台** | ⏳ 未启动（0% UI，依赖 P0-02+P0-03） | 额度核销、对谈记录、巡访派发的服务端闭环待建；过渡＝**顾问端手工/本机** | 就绪度 §4.1 |
| **报告体系 V1.1** | ✅ 已落地（三段式骨架） | 共识纪要生成复用报告模块规则 | 报告规则 V1.1 |
| **资产闸** | 1,707,435 B / 上限 1,850,000 B，**余量 142,565 B** | 单文件 HTML，无分包；新增 JS 须 ≤ ~2KB | P0-03 §0 |
| **通知 P1-04** | ⚠️ 部分（站内 inapp 已通） | 会议纪要送达过渡＝站内+手动 | 就绪度 §4.3 |

---

## 1. 实现方案与框架选型

> 【设计建议】

- **架构模式**：复用既有 `face2face` 预约模块 + 新增「家庭会议陪跑」入口与「家庭共识纪要生成器」；内联进 `fhes-workspace.html` 真源。
- **对谈额度载体**：采用 **P0-03 产品码**作为「对谈额度/服务凭证」载体——购买后得产品码，激活（redeem）即核销一次额度；超额按次由顾问端发码（复用发码中心 `productcodes` 表，`kind='role'` 或专门 `kind='consult'`）。
  - 复用 `POST /api/productcode/redeem`（入参 `{order,phone,code,kind,uid}`，服务端 re-verify + 原子递增 `used_count` + 写 `redeems`），**不新建端点**。
- **共识纪要生成**：复用报告体系 V1.1 三段式（综述→解读→总结）；数据源＝家庭共识视图（fid 就绪后）或本机共识草稿（过渡）。
- **过渡实现（P1-02 未启动）**：预约走 `face2face`；额度核销/纪要先**顾问端手工 + 本机归档**，后台就绪后接入（接口契约见 §9）。
- **医疗红线 / PIPL**：纪要仅给建议方向；未授权成员数据不出现；共识需成员确认（PIPL）。

---

## 2. 文件列表及相对路径（相对包根）

| # | 文件（相对包根） | 动作 | 触发资产闸 | 说明 |
|---|---|---|---|---|
| F-01 | `publish-client-v412/fhes-workspace.html` | 修改 | ✅ | 真源：新增「家庭会议陪跑」入口 + 共识纪要生成器（预估 ≤2KB） |
| F-02 | 5 副本（同阶段二 F-02） | 修改（cp -p） | ✅ | 字节全等、CRLF 纯 |
| F-03 | `src/client/modules/familyMeeting.js`（设计意图，待 P2-01 外置） | 新增 | ❌（内联） | 预约桥接 + 纪要生成；分包前内联 |
| F-04 | `src/consultant/app.js` | 修改（顾问端） | ❌（顾问端独立资产闸） | 对谈工作台：预约列表/额度核销/纪要签署入口 |
| F-05 | `_preflight_local133.js` / `_verify_online_v506.js` | 修改/不改 | ❌ | 新增锚点（纪要三段式 G1–G6）；v506 保持 402/402 |

> 严禁同阶段二（stub / 陈旧入口 / `_sync_all92.js` / `fhes-data.*.js`）。

---

## 3. 数据结构与接口

### 3.1 对谈额度 × P0-03 产品码契约（本设计声明）

> 【实证事实 + 设计建议】对谈额度以产品码承载：

| 档位（PRD-002 §2.3） | 年额度 | 产品码载体 |
|---|---|---|
| 档1 | 2 次/年 | 1 张 `max_uses=2` 产品码 |
| 档2 | 4 次/年 | 1 张 `max_uses=4` 产品码 |
| 档3 | 全年 | `max_uses=0`（不限次）产品码 |

- 核销：`POST /api/productcode/redeem`，`kind='consult'`（或复用 `role`）；服务端原子递增 `used_count`，超 `max_uses` 返回 `reason:'used'`。
- 错误码：`notfound/revoked/notyet/expired/used/nouid/badreq`（与 P0-03 一致）。

### 3.2 本地数据结构（JSON 示例）

```json
{
  "meetingId": "MT-<fid|uid>-<ts>",
  "fid": "<fid|null>",
  "bookingRef": "<face2face_ref>",
  "consultantUid": "<uid>",
  "attendees": ["m1","m2"],
  "quotaCode": "<product_code>",
  "quotaUsed": 1,
  "minutes": {
    "summary": "全家就睡眠节律达成共识：22:30 前就寝",
    "consensusPoints": [
      { "topic": "睡眠", "decision": "统一熄灯时间", "owner": "m1", "windowDays": 14 }
    ],
    "signatures": [ { "memberId": "m1", "signedAt": 1762540800000 } ]
  },
  "generatedAt": 1762540800000,
  "version": "V1.0"
}
```

### 3.3 Mermaid 类图

```mermaid
classDiagram
    class FamilyMeeting {
        +string meetingId
        +string fid
        +string bookingRef
        +string consultantUid
        +string[] attendees
        +string quotaCode
        +number quotaUsed
        +Minutes minutes
        +bookViaFace2face() string
        +consumeQuota(code, uid) json
        +generateMinutes() string
    }
    class Minutes {
        +string summary
        +ConsensusPoint[] consensusPoints
        +Signature[] signatures
    }
    class ConsensusPoint {
        +string topic
        +string decision
        +string owner
        +number windowDays
    }
    class Signature {
        +string memberId
        +number signedAt
    }
    class QuotaRedeem {
        +redeem(code, uid) json
    }
    class Face2faceBridge {
        +book(uid, fid) string
        +listAppointments(uid) object[]
    }
    class FidConsensusView {
        +readConsensus(fid) object
        +readSingleMember(uid) object
    }
    FamilyMeeting "1" *-- "1" Minutes : 纪要
    Minutes "1" *-- "many" ConsensusPoint
    Minutes "1" *-- "many" Signature
    FamilyMeeting ..> QuotaRedeem : P0-03 redeem
    FamilyMeeting ..> Face2faceBridge : 预约
    FamilyMeeting ..> FidConsensusView : 取共识数据(过渡=单成员)
    QuotaRedeem ..> P0_03_redeem : POST /api/productcode/redeem
```

---

## 4. 程序调用流程

```mermaid
sequenceDiagram
    participant U as 主理人/顾问
    participant C as 客户端/顾问端
    participant M as FamilyMeeting 模块
    participant F2F as face2face 预约
    participant Q as QuotaRedeem(P0-03)
    participant R as relay /api/productcode/redeem
    participant CV as FidConsensusView
    participant RR as ReportRenderer(三段式)

    U->>C: 发起「家庭会议陪跑」预约
    C->>M: bookViaFace2face(fid?)
    M->>F2F: book(uid, fid)
    F2F-->>M: bookingRef
    U->>C: 会议结束，生成纪要
    C->>M: generateMinutes()
    M->>CV: readConsensus(fid) / readSingleMember(uid)
    CV-->>M: 家庭共识视图 / 单成员草稿
    M->>R: threePartSkeleton(consensus)
    R-->>M: 综述→解读→总结 纪要HTML
    U->>C: 核销一次对谈额度
    C->>Q: redeem(quotaCode, uid)
    Q->>R: POST /api/productcode/redeem
    R-->>Q: {ok:1, matched:true, usedCount}
    Q-->>C: 额度-1，归档纪要
    C-->>U: 纪要展示 + 成员签署(PIPL)
```

---

## 5. 任务列表（有序 T01–T04）

| 任务 ID | 类别 | 任务名 | 源文件 | 依赖 | 优先级 | 验收标准 |
|---|---|---|---|---|---|---|
| **T01** | 预约桥接 | 复用 `face2face` + 新增「家庭会议陪跑」入口 + 额度码承载契约（`kind='consult'`） | F-01 / F-04 | — | P0 | ① 预约转化闭环可达；② 额度码经 P0-03 redeem 核销；③ 超次返回 `used` |
| **T02** | 共识数据适配 | `FidConsensusView` 单成员/本机草稿 + fid 契约桩 | F-01 / F-03 | T01 | P0 | ① 过渡本机共识草稿可用；② fid 就绪切家庭共识视图，UI 不变 |
| **T03** | 纪要生成器 | 三段式共识纪要生成 + 成员签署（PIPL） | F-01 / F-03 | T02 | P0 | ① 复用报告体系 V1.1 三段式（G1–G6）；② 成员确认/签署留痕；③ 未授权成员数据不出现 |
| **T04** | 集成+门禁 | 5 副本同步 + 资产闸/CRLF/门禁 + 顾问端工作台钩子 | F-01~F-05 | T01,T02,T03 | P0 | ① 6 副本字节全等+CRLF纯；② 资产闸余量≥140KB；③ 纪要三段式锚点通过；④ 顾问端 `renderFamily` 可挂纪要入口 |

```mermaid
graph LR
  T01["T01 预约桥接+额度码<br/>P0"] --> T02["T02 共识数据适配<br/>P0"]
  T02 --> T03["T03 纪要生成器+签署<br/>P0"]
  T03 --> T04["T04 集成+门禁+资产闸<br/>P0"]
```

---

## 6. 依赖包 / 外部服务列表

| 依赖 | 类型 | 状态 | 用途 |
|---|---|---|---|
| `face2face` 预约模块 | 内部函数 | ✅ 已落地 | 预约/额度查询/对谈记录 |
| **P0-03 `/api/productcode/redeem`** | relay 端点 | ✅ 已部署 | 额度核销原子递增 |
| 报告渲染原语 | 内部函数 | ✅ 已落地 | 纪要三段式 |
| `fhes_relay_store` `redeems` 集合 | 云端集合 | ✅ 已上线 | 核销审计 |
| **P0-01 fid 共识视图** | 云端键族 | 🔄 进行中 | 家庭共识数据 |
| **P1-02 运营后台** | 服务端闭环 | ⏳ 未启动 | 额度核销/记录/派发（过渡手工） |

---

## 7. 共享知识（跨文件约定）

> 同阶段二 §7（三段式骨架 / fid 适配层统一 / 医疗红线 400-161-9995 / PIPL / 资产闸铁律 V5.0.26 / 转化钩子指向既有 SKU）。补充本阶段特有：

7. **对谈额度统一载于 P0-03 产品码**：所有「额度/服务凭证」一律走 `productcodes` 表 + `/api/productcode/redeem`，禁止各阶段自建额度计数；`kind` 取值建议 `consult`（对谈）/ `role`（权益）/ `product`（商品），由发码中心统一。
8. **纪要签署 PIPL 硬约束**：共识纪要须成员显式签署（`signatures[]`）；未参会/未授权成员不出现其明细；儿童由监护人代签。

---

## 8. 待明确事项（待 fid / 配置中心 / 通知模块定稿）

| # | 待定项 | 影响 | 过渡方案 | 谁定稿 |
|---|---|---|---|---|
| O-01 | 对谈额度是否写入系统 + 超次按次定价 | 额度核销口径 | 产品码 `max_uses` 表达，超次发新码 | 主理人 + P0-03 |
| O-02 | 共识纪要模板与签署流程（电子签/顾问代签） | 纪要法律效力 | 本机签署留痕，fid 后归档 | 主理人 + 合规 |
| O-03 | 会议陪跑是否计入对谈额度 / 单独计费 | 计费模型 | 计入额度（过渡手工） | 主理人 |
| O-04 | 纪要是否对未参会成员可见 | PIPL 边界 | 不可见其明细 | PIPL + 主理人 |
| O-05 | fid 家庭共识视图字段（P0-01 §3.5） | 纪要数据源 | 单成员/本机草稿 | P0-01 |

---

## 9. 与 P0-01 / P0-02 / P2-01 / P1-02 / P1-04 接口契约

| 上游模块 | 契约点（本设计声明） | 状态 |
|---|---|---|
| **P0-01 fid** | 读 `wb_fhes_fid_<fid>_consensus`（家庭共识视图，待 P0-01 定义）；过渡读本机草稿 | 🔄 进行中 |
| **P0-02 配置中心** | 纪要模板/对谈话术经 `CFG` 可下发（键 `meeting.template`）；过渡内联 | ⏳ 未启动 |
| **P2-01 分包** | `familyMeeting.js` 外置子包（待 P2-01 裁决）；当前内联 | ⏳ 未启动 |
| **P1-02 运营后台** | 额度核销记录/对谈记录/纪要经 `redeems` + 本机归档上报，后台只读；不另写 | ⏳ 未启动 |
| **P1-04 通知** | 纪要产出调用 `notify(attendees, 'inapp', minutesReady)`；过渡站内+手动 | ⚠️ 部分 |
| **P0-03 交易闭环** | 复用 `/api/productcode/redeem`（`kind='consult'`）；错误码全集复用 | ✅ 已部署 |

---

*本设计为阶段三（家庭会议陪跑）架构增量设计唯一交付物，不含代码改动/部署/上线。fid/配置中心/通知/运营后台接口以「最小契约 + 过渡实现」声明，待相关模块定稿后无缝升级。*
