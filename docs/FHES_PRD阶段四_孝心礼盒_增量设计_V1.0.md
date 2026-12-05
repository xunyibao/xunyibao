# FHES 阶段四 · 孝心礼盒（长辈安康订阅） —— 增量架构设计 V1.0

> **文档编号**：XYG-FW-DES-PH4　**版本**：V1.0　**日期**：2026-11-08
> **归属**：深圳市询祐阁管理顾问有限公司
> **上游输入**：`FHES_PRD阶段四_孝心礼盒_增量PRD_V1.0.md`（PM 已起草）；`FHES_发码中心_实现对账底稿_V1.0_20261106.md`（L10087 长辈安康 SKU）；`FHES_P0-03_云端核销与防复用_增量设计_V20261108.md`；`FHES_P0-01_fid家庭数据模型与迁移方案_V20261103.md`；`FHES_后续方案上线就绪度评估与落地设计_V1.0.md`；`FHES双端报告体系打通_规则报告V1.1.md`
> **本设计性质**：⛔ **仅架构增量设计，不修改任何代码、不部署、不发布、不上线**。所有「现状」均经只读实证；所有「设计」均为工程师/QA 后续轮输入。

---

## 0. 依赖与约束基线（只读实证）

> 【实证事实】

| 依赖项 | 当前状态 | 对本阶段影响 | 来源 |
|---|---|---|---|
| **P0-03 交易闭环** | ✅ 已部署（产品码＝已付费凭证；`POST /api/productcode/redeem` 原子核销+防复用） | **支付/核销基础层已解封**，可直接走购买→开通 | P0-03 云端核销设计 §3.1 |
| **发码中心 L10087 长辈安康** | ✅ 已落地 SKU（9800 元/年，`FHES_SKU` 含此品类） | 孝心礼盒＝长辈安康的营销包装；SKU 已定义 | 发码底稿 §2.2 / PRD 阶段四 §3 |
| **长辈周报生成** | ✅ 已落地（报告体系规则可复用） | 周报内容复用报告模块 | 阶段四 PRD §3 |
| **fid 父母侧开通** | 🔄 进行中（父母侧绑定家庭键待 P0-01） | 父母侧开通过渡＝**本机授权开通** | P0-01 §3.4 / 阶段四 PRD §3 |
| **P1-04 通知模块** | ⏳ 未启动（站内 inapp 已通，sms=pending_sms 待通道） | 周报自动发送过渡＝**站内+手动转发** | 就绪度 §4.3 |
| **P1-02 运营后台** | ⏳ 未启动（巡访任务日历/派发待建） | 巡访派发过渡＝**顾问端手工排期** | 就绪度 §4.1 |
| **资产闸** | 1,707,435 B / 上限 1,850,000 B，**余量 142,565 B** | 单文件 HTML，无分包；新增 JS ≤ ~2KB | P0-03 §0 |
| **医疗红线** | 仅给建议就医方向；PHQ-9 第9题阳性强制转介 400-161-9995 | 周报/巡访内容红线 | GAP §六 / 各 PRD §6 |

> ⚠️ **关键前提**：阶段四的「购买+开通链路」已可走 P0-03，是四阶段中**唯一不被交易闭环阻塞**的阶段；其真正阻塞在 **P1-04（周报发送）** 与 **P1-02（巡访派发）**，本设计以过渡实现解阻塞。

---

## 1. 实现方案与框架选型

> 【设计建议】

- **架构模式**：新增「孝心礼盒」购买页 + 「长辈开通」流程 + 「长辈周报」生成器（内联进真源）；顾问端新增「巡访任务」工作台（手工排期过渡）。
- **购买与核销**：子女在客户端选 `FHES_SKU` 中**长辈安康 9800/年**（L10087）→ 发码中心出产品码（已支持）→ 子女持码在客户端 `activateVerify` → 调 `/api/productcode/redeem` 原子核销，**核销成功即视为购买完成 + 父母侧开通触发**。
  - 复用既有 `activateVerify`（10613–10643）+ `/api/productcode/redeem`，**不新建端点/不新建支付**。
- **父母侧开通（过渡）**：fid 未就绪时，父母侧以**本机授权开通**（子女在本人设备绑定父母档案 + 父母知情同意），生成 `elderProfile` 本机记录；fid 就绪后归户到 `wb_fhes_fid_<fid>_member_<mid>`。
- **长辈周报**：复用报告体系 V1.1 三段式，按周生成 → 经 P1-04（过渡站内+手动）发子女。
- **巡访**：顾问端「巡访任务」工作台，每月 1 次（全年 12 次）电话巡访 + 复测提醒 + 每周《长辈周报》发送 + 异常直拨子女（P1-02 未启动，顾问端手工排期过渡）。
- **医疗红线**：周报/巡访仅给建议就医方向；PHQ-9 第9题阳性强制转介 400-161-9995。

---

## 2. 文件列表及相对路径（相对包根）

| # | 文件（相对包根） | 动作 | 触发资产闸 | 说明 |
|---|---|---|---|---|
| F-01 | `publish-client-v412/fhes-workspace.html` | 修改 | ✅ | 真源：新增「孝心礼盒」购买页 + 父母侧开通 + 长辈周报生成器（预估 ≤2KB） |
| F-02 | 5 副本（同阶段二 F-02） | 修改（cp -p） | ✅ | 字节全等、CRLF 纯 |
| F-03 | `src/client/modules/filialGift.js`（设计意图，待 P2-01 外置） | 新增 | ❌（内联） | 购买/开通/周报逻辑；分包前内联 |
| F-04 | `src/consultant/app.js` | 修改（顾问端） | ❌ | 巡访任务工作台（手工排期）+ 周报发送入口 |
| F-05 | `_preflight_local133.js` | 修改（后续轮） | ❌ | 新增锚点：礼盒页/SKU 引用 L10087/周报三段式 |

> 严禁同阶段二（stub / 陈旧入口 / `_sync_all92.js` / `fhes-data.*.js`）。

---

## 3. 数据结构与接口

### 3.1 孝心礼盒 × P0-03 产品码契约（本设计声明）

> 【实证事实 + 设计建议】

- **SKU 绑定**：孝心礼盒＝`FHES_SKU` 中「长辈安康 9800 元/年」项（发码底稿 L10087 已落地），`price:'¥9800/年'`，`tier:3`。
- **产品码**：发码中心出码（复用 `productcodes` 表，`kind='product'`，`product_id=L10087`），虚拟订单号 `VX-` 前缀（发码底稿 P2）。
- **核销即开通**：子女 `activateVerify` → `/api/productcode/redeem`（`kind='product'`）→ `used_count+1` + 写 `redeems`；客户端据回包 `resolved.product_id` 识别为长辈安康 → 触发「父母侧开通」流程。
- **错误码全集**：`notfound/revoked/notyet/expired/used/nouid/badreq`（P0-03 一致）。

### 3.2 本地数据结构（JSON 示例）

```json
{
  "giftId": "GIFT-<childUid>-<ts>",
  "sku": "L10087",
  "skuName": "长辈安康 9800元/年",
  "order": "VX-20261108-XXXX",
  "code": "<product_code>",
  "childUid": "<uid>",
  "elderProfile": {
    "name": "张父",
    "relation": "父",
    "consentAt": 1762540800000,
    "bindingMode": "local | fid"
  },
  "subscription": {
    "activatedAt": 1762540800000,
    "expiresAt": 1794076800000,
    "visitQuotaPerMonth": 12
  },
  "weeklyReport": {
    "lastGeneratedAt": 1762137600000,
    "delivery": "inapp | pending_sms"
  },
  "version": "V1.0"
}
```

### 3.3 Mermaid 类图

```mermaid
classDiagram
    class FilialGift {
        +string giftId
        +string sku
        +string order
        +string code
        +string childUid
        +ElderProfile elderProfile
        +Subscription subscription
        +WeeklyReport weeklyReport
        +purchase(sku) string
        +activateAndOpen(code, uid) json
        +generateWeeklyReport() string
    }
    class ElderProfile {
        +string name
        +string relation
        +number consentAt
        +'local'|'fid' bindingMode
    }
    class Subscription {
        +number activatedAt
        +number expiresAt
        +number visitQuotaPerMonth
    }
    class WeeklyReport {
        +number lastGeneratedAt
        +'inapp'|'pending_sms' delivery
    }
    class ActivateVerify {
        +activateVerify()
    }
    class QuotaRedeem {
        +redeem(code, uid) json
    }
    class AdvisorVisitBoard {
        +scheduleVisits(elder, n) object[]
        +flagAbnormal(report) void
    }
    FilialGift "1" *-- "1" ElderProfile
    FilialGift "1" *-- "1" Subscription
    FilialGift "1" *-- "1" WeeklyReport
    FilialGift ..> ActivateVerify : 复用(既有的)
    ActivateVerify ..> QuotaRedeem : P0-03 redeem
    FilialGift ..> AdvisorVisitBoard : 巡访派发(过渡手工)
    QuotaRedeem ..> P0_03_redeem : POST /api/productcode/redeem
```

---

## 4. 程序调用流程

```mermaid
sequenceDiagram
    participant C as 子女(客户端)
    participant G as FilialGift 模块
    participant AV as activateVerify(既有)
    participant R as relay /api/productcode/redeem
    participant E as ElderProfile(本机/过渡)
    participant WR as 长辈周报生成器
    participant A as 顾问端巡访工作台
    participant N as P1-04 通知(过渡inapp)

    C->>G: 购买「长辈安康 9800/年」(L10087)
    G->>G: 跳发码中心出码/填码(已支持)
    C->>AV: activateVerify(order,phone,code)
    AV->>R: GET verify → POST redeem
    R-->>AV: {ok:1, matched:true, resolved:{product_id:L10087}}
    AV-->>G: 核销成功
    G->>E: 父母侧开通(本机授权过渡)
    E-->>G: elderProfile 建立
    G->>G: 创建 subscription(9800/年,12次/年)
    Note over G,A: 每周定时
    G->>WR: generateWeeklyReport()
    WR-->>N: 周报发子女(过渡 inapp+手动)
    A->>A: 顾问手工排期 12次/年巡访
    WR-->>A: 异常→直拨子女(医疗红线)
```

---

## 5. 任务列表（有序 T01–T04）

| 任务 ID | 类别 | 任务名 | 源文件 | 依赖 | 优先级 | 验收标准 |
|---|---|---|---|---|---|---|
| **T01** | 购买+核销 | 「孝心礼盒」购买页 + 复用 P0-03 redeem 核销即开通（绑定 L10087） | F-01 / F-03 | — | P0 | ① 选 L10087→出码→redeem 核销成功；② 回包识别 product_id 触发开通；③ 超次 `used` 拦截 |
| **T02** | 父母侧开通 | `ElderProfile` 本机授权开通 + fid 契约桩（过渡=本机） | F-01 / F-03 | T01 | P0 | ① 父母知情同意留痕；② fid 就绪归户 `wb_fhes_fid_<fid>_member_<mid>`；③ PIPL 合规 |
| **T03** | 长辈周报 | 三段式周报生成 + 送达（过渡 inapp+手动） | F-01 / F-03 | T02 | P0 | ① 复用报告体系 V1.1 三段式；② 医疗红线校验（PHQ-9 第9题→400-161-9995）；③ 送达标记 |
| **T04** | 巡访+集成 | 顾问端巡访工作台（手工排期）+ 5 副本同步 + 资产闸/CRLF/门禁 | F-01~F-05 | T01,T02,T03 | P0 | ① 巡访任务可排期 12次/年（每月 1 次）；② 6 副本字节全等+CRLF纯；③ 资产闸余量≥140KB；④ 异常直拨子女链路 |

```mermaid
graph LR
  T01["T01 购买+核销即开通<br/>P0"] --> T02["T02 父母侧开通<br/>P0"]
  T02 --> T03["T03 长辈周报+送达<br/>P0"]
  T03 --> T04["T04 巡访+集成+资产闸<br/>P0"]
```

---

## 6. 依赖包 / 外部服务列表

| 依赖 | 类型 | 状态 | 用途 |
|---|---|---|---|
| **P0-03 `/api/productcode/redeem`** | relay 端点 | ✅ 已部署 | 礼盒核销即开通 |
| `FHES_SKU` L10087 长辈安康 | 内部常量 | ✅ 已落地 | 礼盒 SKU 源 |
| 发码中心 `productcodes` 表 | 云端集合 | ✅ 已落地 | 出码/校验（虚拟订单 `VX-`） |
| 报告渲染原语 | 内部函数 | ✅ 已落地 | 周报三段式 |
| **P0-01 fid 父母侧** | 云端键族 | 🔄 进行中 | 父母归户 |
| **P1-04 通知** | 推送通道 | ⏳ 未启动 | 周报自动发送（过渡 inapp） |
| **P1-02 运营后台** | 服务端闭环 | ⏳ 未启动 | 巡访派发（过渡手工） |

---

## 7. 共享知识（跨文件约定）

> 同阶段二 §7（三段式骨架 / fid 适配层统一 / 医疗红线 400-161-9995 / PIPL / 资产闸铁律 V5.0.26 / 转化钩子指向既有 SKU）。本阶段补充：

9. **产品码＝付费凭证铁律（阶段四核心）**：所有「购买完成」一律以 P0-03 `redeem` 核销成功为唯一判据，客户端**不得**自建订单/支付状态；`redeems` 集合为权威审计源。
10. **父母侧开通 PIPL**：父母数据须本人知情同意（`consentAt` 留痕）；过渡本机授权，fid 后归户；子女仅见汇总级周报，不泄露父母探测明细。

---

## 8. 待明确事项（待 fid / 配置中心 / 通知模块定稿）

| # | 待定项 | 影响 | 过渡方案 | 谁定稿 |
|---|---|---|---|---|
| O-01 | 礼盒是否独立于「家族年度顾问 9800」（礼盒=长辈安康营销包装？） | SKU 关系 | 等同 L10087 营销包装 | 主理人 |
| O-02 | 巡访频次（12 次/年）与超次计费 | 巡访模型 | 固定 12 次/年（每月 1 次）手工；超次发新码补购 ¥199/次 | 主理人 + P1-02 |
| O-03 | 父母侧如何在无 fid 下开通（本机授权 vs 家庭绑定） | 开通方式 | 本机授权开通 | P0-01 + 主理人 |
| O-04 | 父亲节/母亲节营销自动化范围（礼盒页横幅/专属折扣码） | 营销 | 礼盒页静态横幅 | P0-02 + 主理人 |
| O-05 | 周报送达渠道（站内/短信/微信）与频次 | 送达 | 站内+手动转发 | P1-04 + 主理人 |

---

## 9. 与 P0-01 / P0-02 / P2-01 / P1-02 / P1-04 接口契约

| 上游模块 | 契约点（本设计声明） | 状态 |
|---|---|---|
| **P0-01 fid** | 父母侧归户 `wb_fhes_fid_<fid>_member_<mid>`（含 `relation`/`consent_status`）；过渡 `elderProfile` 本机 | 🔄 进行中 |
| **P0-02 配置中心** | 礼盒页横幅/折扣码经 `CFG` 可下发（键 `gift.banner`/`gift.promo`）；过渡内联 | ⏳ 未启动 |
| **P2-01 分包** | `filialGift.js` 外置子包（待 P2-01 裁决）；当前内联 | ⏳ 未启动 |
| **P1-02 运营后台** | 巡访任务/订阅/周报状态经顾问端上报，后台只读；不另写 | ⏳ 未启动 |
| **P1-04 通知** | 周报 `notify(childUid, 'inapp', weeklyReportReady)`；过渡站内+手动 | ⚠️ 部分 |
| **P0-03 交易闭环** | 复用 `/api/productcode/redeem`（`kind='product'`，`product_id=L10087`）；错误码全集复用 | ✅ 已部署 |

---

*本设计为阶段四（孝心礼盒）架构增量设计唯一交付物，不含代码改动/部署/上线。购买+开通链路基于已部署的 P0-03 解阻塞；周报发送/巡访派发以过渡实现解 P1-04/P1-02 阻塞；fid 接口以「最小契约+过渡实现」声明。*
