# FHES 8 点温度 · temp8Algo 多算法版本并存 · 专项实施规格（待授权）

> 状态：**仅规格，不实施、不碰线上**。主理人授权后再按本规格逐项启动。
> 日期：2026-12-19
> 前置：温度上云阶段二全部收官——当前线上态 **M1 + M2 + ①同意链 + ②跨端云历史 + ③灰度框架**；CLI `8c8b0e24` / ADV `158a84a4` / relay `8360aeae` / model `311c1ea2`。
> 缘起：③规格 §3.2 明确「模型云据此选算法版本（本轮只实现单版本，多版本并存为后续留接口）」；③上线回执 §8 明确「后续如需多算法版本并存（temp8Algo 多版本），按版本头 `x-fhes-temp8-algo` 预留接口另立规格」。本规格即落地该预留。

---

## 〇、现状取证（逐字节，非推测）

| 项 | 代码事实（文件:行） | 判定 |
|---|---|---|
| relay 版本头 | `_publish_relay_newcloud/server.js:3023-3024` 注释 `__FHES_TEMP8_ALGO_HEADER_V1__`，`fhesModelProxy(..., {'x-fhes-temp8-algo':'TEMP8/1.0'})` | 版本头**硬编码写死**，无选择逻辑 |
| 代理透传能力 | 同文件 `:689-695` `fhesModelProxy` 以 `Object.assign({...}, extraHeaders)` 透传任意头 | 版本头**确能到达模型云**，通道无问题 |
| 模型云 evaluate | `fhes-model-svc/server.js:272-285` 直接 `temp8.score(...)`，出参 `algo:'TEMP8/1.0'` | **完全不读** `x-fhes-temp8-algo`，出参硬编码 |
| 模型云 version | 同文件 `:264-269` `/v1/model/version` 回 `temp8Algo:'TEMP8/1.0'` | 硬编码，无"可用版本列表" |
| 模型云 session | 同文件 `:287-311` 白名单 `[id,ts,durationSec,isReferenceOnly,readings,scores,report]`，写入不含版本字段 | 历史会话**无法追溯由哪个版本算出** |
| 内核 | `fhes-model-svc/temp8-core.js`（`50918d37`）`score(session)` 出参无 `algo`、无版本入参，仅一套 `W={A:.4,G:.3,T:.3}` | 单一算法实现，非注册表结构 |
| 灰度端点 | relay `:1713` `/api/model/gray` 回 `temp8:{...,algo:'TEMP8/1.0',...}` | 硬编码，与实际生效版本无联动 |
| 灰度配置 | `_publish_relay_newcloud/fhes_model_gray.json` = `{mode:ratio,ratio:100,whitelist:[]}`（`609d2b06`） | 仅一个放量 ratio，无版本维度 |

**核心判定**：版本头目前是「单向空转」——relay 注入、模型云忽略。要实现多算法版本并存，需接通三处：**模型云版本注册表 + relay 版本选择器 + 历史版本标记**，且全程守住「v1 内核逐字不动、模型云零身份、未知版本不静默降级」。

---

## 一、目标与边界

1. **目标**：建立「算法版本注册表 → 按客户分流选版本 → 出参/历史回带实际版本」的闭环，使未来温度算法升级可新旧并存、逐档切流、结果可追溯，而**不改动 TEMP8/1.0 内核本身**。
2. **边界**：
   - 本轮**只搭框架**，不定义新算法本体。当前仅 `TEMP8/1.0` 一个实现；v2 具体公式另案。框架上线后行为须与现状逐字节等价（默认仍全走 v1）。
   - **v1 内核 `temp8-core.js`（`50918d37`）逐字不动**，作为注册表的 `TEMP8/1.0` 实现。
   - 模型云零身份铁律不变：`FORBID=[name,phone,cid,mid,uid,memberId,email,client,consultant]` 一hit 即 400；版本头是匿名元数据，不含身份。
   - 34 项评估 / 六系统 / 题库 / 提示词 / manifest / DB（users7/events9）零改；任何部署另行授权。

---

## 二、设计（推荐口径）

### 2.1 模型云：版本注册表 + 版本路由（核心）

1. **注册表**（`fhes-model-svc/server.js` 顶部，紧邻 `let temp8 = require('./temp8-core')`）：
   ```js
   var TEMP8_ALGOS = Object.freeze({ 'TEMP8/1.0': temp8 }); // 新增版本在此登记，v1 内核逐字不动
   var TEMP8_ALGO_DEFAULT = 'TEMP8/1.0';
   function t8AlgoOf(req){
     var h = (req.headers && req.headers['x-fhes-temp8-algo']) || '';
     return h ? String(h) : TEMP8_ALGO_DEFAULT;
   }
   ```
   - `Object.freeze` 防运行时篡改；注册表是唯一版本真源。
2. **evaluate 版本路由**（`:272-285` 改造）：读 `t8AlgoOf(req)` → 查表 → `impl.score(...)` → 出参 `algo:` 用**注册表实际命中的 key**（不再硬编码）。
   - **未知版本 → `400 err('UNKNOWN_TEMP8_ALGO', ...)`，不静默降级 v1**（防假绿：算法版本错配必须显式暴露）。是否允许配置 fallback 见 D1。
3. **session 记录版本**（`:287-311` 改造）：白名单新增匿名字段 `algo`；写入时若请求带版本头且注册表存在则记入，否则记 `TEMP8_ALGO_DEFAULT`。**历史旧记录无 `algo` 字段 → GET 时按 default 解释**，向后兼容。
4. **GET 回带版本**（`:313-325` 改造）：白名单加 `algo`，只读回源带回版本标记。
5. **version 口径**（`:264-269` 改造）：`temp8Algo` 取自 `TEMP8_ALGO_DEFAULT`，增 `temp8Algos:Object.keys(TEMP8_ALGOS)`（暴露可用版本，供运维核对）。

### 2.2 relay：版本选择器（可配置分流）

1. **新增独立配置** `_publish_relay_newcloud/fhes_temp8_algo.json`（新文件，纳入备份/回退）：
   ```json
   { "default":"TEMP8/1.0", "routes":[{"algo":"TEMP8/2.0","ratio":0,"ckWhitelist":[]}] }
   ```
   - `routes` 按 `hash(customer_key) % 100 < ratio` 命中（沿用 `fhesGrayHit` 的稳定 hash 口径）；`ckWhitelist` 为客户键定点灰度。
   - **上线初值 routes 为空 / ratio=0 → 全走 `TEMP8/1.0`，与现状逐字节等价**（这是零回归底线）。
2. **选择器**（relay `:3023-3024` 改造）：新增 `t8SelectAlgo(_ck)` 返回实际版本；注入头由硬编码改为 `{'x-fhes-temp8-algo': t8SelectAlgo(_ck)}`。
3. **审计**（`:3039` 的 `__p3Audit('temp8_access', ...)`）增 `algo` 字段，记录本次实际版本。
4. **灰度端点**（`:1713`）`temp8.algo` 由硬编码改为配置 `default`，并回带 `routes` 摘要（便于核对当前分流策略）——不改既有 ratio/whitelist 字段。

### 2.3 历史可追溯（跨端一致）

- 模型云 session JSONL 每条带 `algo`；relay `GET /api/temp8/history` 出参 session 带 `algo`（透传模型云 GET 白名单结果）。
- 前端历史/报告**可选**显示版本角标（如 `TEMP8/1.0`），复用既有区块、不新增图表算法；是否做见 D5。

---

## 三、契约

| 位置 | 契约 |
|---|---|
| 模型云 `POST /v1/temp8/evaluate` | 头 `x-fhes-temp8-algo`（缺省=default）；出参 `{score, algo:<实际版本>, source:'model-cloud'}`；未知版本 `400 UNKNOWN_TEMP8_ALGO` |
| 模型云 `POST /v1/temp8/session` | 白名单增 `algo`（匿名）；写入记录版本；身份 `FORBID` 400 不变 |
| 模型云 `GET /v1/temp8/session?id=` | 白名单增 `algo`；旧记录无该字段按 default 解释 |
| 模型云 `GET /v1/model/version` | `temp8Algo=<default>`、新增 `temp8Algos:[...]` |
| relay `GET /api/model/gray` | `temp8:{mode,ratio,algo:<default>,algoRoutes:[...],hits,misses}`，既有字段不动 |
| relay `POST /api/model/temp8/evaluate\|session` | 注入头改实际选中版本；审计增 `algo`；出参沿用 `source:'relay',grayHit`，可选回带 `algo` |
| relay `GET /api/temp8/history` | session 出参带 `algo`；鉴权/越权 403 不变 |
| 配置 | 新文件 `fhes_temp8_algo.json`：`{default,routes:[{algo,ratio,ckWhitelist}]}` |

---

## 四、验收（防假绿，变异须精确 FAIL）

1. **单版本零回归（底线）**：配置 routes 空 → evaluate/session/history/version/gray 全部出参与现状一致；`temp8-core.js` 指纹仍 `50918d37`；①②线上真机 16/0 不退化。
2. **版本路由正确**：临时注册一个测试实现（仅本地、不上线）→ 配置 ratio=100 → evaluate 出参 `algo` 命中测试版本；ratio=0 → 回 default；`ckWhitelist` 定点命中。
3. **未知版本拒绝**：发 `x-fhes-temp8-algo: TEMP8/9.9` → `400 UNKNOWN_TEMP8_ALGO`，**不得返回 v1 分数**（静默降级即判 FAIL）。
4. **缺省兼容**：不带版本头 → 走 default，出参 `algo:'TEMP8/1.0'`。
5. **历史可追溯**：session 写入带 `algo`，GET 回带同值；旧格式记录（无 algo）按 default 解释；身份字段仍 400。
6. **鉴权闸不退化**：evaluate/history 无/假 token `401`、model 无 key `403`。
7. **变异测试**：分别注掉①版本路由②未知拒绝③历史 algo 记录④relay 分流 → 对应断言精确 FAIL，零漏捕。
8. **零改底线**：kernel `5ae90138` / surveys `be30377f` / prompts `23f91c92` / manifest `42f1e150` / temp8-core `50918d37` / gray `609d2b06` 全匹配；会话库不被测试污染（测试用桩，写后清理）。

---

## 五、依赖、实施顺序与部署范围

```
模型云版本注册表（v1 登记为 TEMP8/1.0，接通 evaluate/session/version）
      ↓ 提供"模型云认版本"前提
relay 版本选择器（配置分流 + 注入真实版本 + 审计/灰度口径）
      ↓ 提供"分流可追溯"
（可选）前端历史版本角标
```

| 项 | 模型云 server.js | relay server.js | 新配置文件 | CLI HTML | ADV HTML |
|---|---|---|---|---|---|
| 版本注册表+路由+历史标记 | 改 | 零改 | — | 零改 | 零改 |
| 版本选择器+注入+口径 | 零改 | 改 | `fhes_temp8_algo.json` | 零改 | 零改 |
| 历史版本角标（D5） | 零改 | 零改 | — | 可选改 | 可选改 |

- 两项**全部本地实施 + 本地验收**先行，部署须逐项另行显式授权（延续 D6 纪律，建议 model → relay 两次）。
- 回退点：每项动手前建独立 baseline 目录；服务端改前 `cp -p` 备份；新配置文件纳入回退。
- 零改底线：`temp8-core.js` 逐字不动；34 项/六系统/题库/提示词/manifest/DB 不动。

---

## 六、需主理人拍板的决策点

| 编号 | 决策 | 推荐口径 | 备选 |
|---|---|---|---|
| **D1** | 未知版本头如何处理 | **`400 UNKNOWN_TEMP8_ALGO`，不静默降级**（算法错配必须显式暴露，防假绿） | 配置 fallback 降到 default + 告警（容错但掩盖错配） |
| **D2** | 版本选择配置 | **独立 `fhes_temp8_algo.json`**（default + routes 按 ck hash 分流），与放量 ratio 解耦 | 复用 `fhes_model_gray.json`（少一配置，但"放量闸"与"版本 A/B"语义混用、易误调） |
| **D3** | 历史会话是否记录 algo | **记录**（白名单加匿名 `algo`，可追溯版本），旧记录按 default 解释 | 不记录（省字段但无法追溯算法来源） |
| **D4** | v2 算法本体 | **本轮只搭框架，v2 另案**（当前无 v2 公式定义，避免凭空造算法） | 本轮同时定义 v2（需主理人先拍板新公式/权重） |
| **D5** | 前端是否显示版本角标 | **历史条目轻量显示**（复用既有区块、不新增图表算法） | 纯后端零改前端（最省，但客户看不到版本来源） |
| **D6** | 部署拆分与授权 | **分两次逐项授权部署**（model 先、relay 后，各带回退点） | 合并一次部署（回归面大） |
| **D7** | 版本切换对已存历史的影响 | **已存会话按其记录的 algo 解释，不重算**（历史即当时算法结果，保持可追溯） | 全量重算旧历史（改动既有数据，破坏可追溯，不推荐） |

**整体建议**：D1=400拒绝 / D2=独立配置 / D3=记录 / D4=只搭框架 / D5=轻量角标 / D6=分两次 / D7=不重算。按此口径，框架上线后**行为与现状完全等价**（默认全走 v1、配置空分流），风险集中在"注册表接通"这一处，且 v1 内核逐字不动。

---

## 七、明确不做

- 不改动 `TEMP8/1.0` 内核（`temp8-core.js` `50918d37` 逐字不动）；不凭空定义 v2 公式。
- 不静默降级未知版本（除非主理人改 D1 口径）。
- 不向模型云传任何身份字段（FORBID 闸不变）；不在配置中写真实客户身份（ckWhitelist 用 hash 或脱敏键）。
- 不改 34 项评估 / 六系统 / 题库 / 提示词 / manifest / DB；不做疗效表述、医疗诊断、独立 SKU、支付接入。
- 未授权的任何线上部署。
