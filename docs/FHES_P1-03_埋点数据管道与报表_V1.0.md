# 埋点数据管道与报表（V1.0 · 实施定稿 · 代码已落地·已闭环验证与归档）

> **文档编号**：XYG-FW-P103
> **版本**：V1.0　**日期**：2026-11-05（2026-11-05 15:40 据 SEP-01 后真源实读核验修订）
> **状态**：✅ 实施定稿（代码全量落地 + `fhes_events` 表就绪于 6QA9X + 契约点 PASS；§5 第 1–4 项闭环验证已主理人授权执行并通过，见 §5 实测结论）
> **归属**：深圳市询祐阁管理顾问有限公司
> **上位文档**：《FHES 框架补齐任务书 V1.0》P1-03、《后续 8 方案上线就绪度评估与落地设计 V1.0》（XYG-FW-ASMT-01 §4.2）
> **配套文档**：《文档代码对账规范与发布闸口 V1.0》（P2-03）、《主数据管理与 SKU 导出 V1.0》（P1-06）、《SEP-01 客户端云分离_实施规格与实测 V1.0》
> **主送**：架构 / 工程 / QA
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 一句话结论

「独立 `fhes_events` 表 + 只读漏斗报表」**代码已全量落地于客户端真源**（注册表 / 双写 / 云端聚合 / 报表挂载均到位，行号见 §4），且 SEP-01 客户端云分离后 `fhesCloud()` 在 `family-health` 域绑定 **6QA9X**，而 `fhes_events` 表本就建于 6QA9X → **双写与云端聚合已端到端可达**（不再依赖 VAhX 额度）。P2-03 契约点 `fhes_events_schema` 已随 SEP-01 由 WARN 转正为 **PASS**。

✅ **闭环工作已全数完成**（2026-11-05 主理人授权执行 §5 第 1–4 项）：① 云端实证双写真实落 6QA9X `fhes_events`（uid_hash 为 hashUid 哈希非明文）+ quick_life_results 双写另一半成功；② 真实 `fhesFunnelAggCloud()` 六段计数精确命中（100/30/30/20/10/10/5）；③ 3 组变异测试全 MUTATION_OK（证非假绿）；④ 文档升 ✅ 实施定稿并落款实测结论。详见 §5 实测结论。

> 本方案不新建后台/ETL；服务端聚合仅做只读查询聚合，不做定时管道。

---

## 1. 背景与现状

### 1.1 缺口出处（实测）
| # | 缺口 | 出处 |
|---|---|---|
| G1 | 行为事件无独立 schema（混用 `quick_life_results`） | ASMT-01 §4.2.1 |
| G2 | 无服务端聚合/管道（仅客户端 `fhesFunnelAgg`） | ASMT-01 §4.2.1 |
| G3 | 无报表 UI（P1-02 后台未建） | ASMT-01 §4.2.1 |
| G4 | 事件码未固化登记 | ASMT-01 §4.2.3 |

### 1.2 现状证据（实测真源代码 + 云端）
| # | 事项 | 现状 | 出处 |
|---|---|---|---|
| E1 | 采集入口 `ev()` | 缓冲 localStorage，`_trackFlush` 触发上云；未登记码软告警 | 真源 @22730 |
| E2 | 云端 DB 基座 `fhesCloud()` | 部署在 `family-health` 域时绑定 6QA9X，insert/select 双向可用（SEP-01 改绑） | 真源 @16297 |
| E3 | 漏斗聚合 `fhesFunnelAgg()` | 客户端 6 段转化 | 真源 @22719 |
| E4 | 曝光跟踪 `trackObserveProducts()` | IntersectionObserver→`p_expo` | 真源 @22718 |
| E5 | 隐私脱敏 `hashUid()` | 盐 `fhes_salt_v48` | 真源 @22715 |
| E6 | `fhes_events` 表 | 已建于 6QA9X，列 `{code,t,uid_hash,payload,sys,created_at}`，契约点 PASS | `contract_points.json` / `_verify_fhes_events_schema.js` |
| E7 | 双写 | `_trackFlush` 同时写 `quick_life_results` 与 `fhes_events` | 真源 @22731 / @22732 |
| E8 | 云端漏斗 `fhesFunnelAggCloud()` | select `fhes_events` 聚合六段转化 | 真源 @22756 / @22760 |
| E9 | 报表渲染 `renderCloudFunnelReport()` | 异步拉取→渲染只读漏斗卡 | 真源 @22781 / @22784 |
| E10 | 报表挂载 | 打卡页 `fhesCloudFunnelCard` 容器 + 调用 | 真源 @18235 / @18238 |

---

## 2. 目标与范围

### 2.1 目标（本期可验收）
| # | 目标 | 验收口径 |
|---|---|---|
| O1 | 独立 `fhes_events` 表（云端 6QA9X） | 表存在且含 `code/t/uid_hash/payload/sys/created_at`；`_trackFlush` 双写成功落库 |
| O2 | 双写向后兼容 | `quick_life_results` 既有写入不变；`fhes_events` 写入失败仅告警、不阻断 |
| O3 | 事件命名空间注册表 | `FHES_EVENT_CODES` 登记 12 码；`ev()` 未登记码软告警 |
| O4 | 只读漏斗报表 | `fhesFunnelAggCloud()` 上云聚合 + `renderCloudFunnelReport()` 渲染（只读），云端不可用时回退本机漏斗 |
| O5 | 隐私契约 | `uid` 落库前必经 `hashUid()`（盐 `fhes_salt_v48`），禁明文 |
| O6 | P2-03 对账接入 | `contract_points.json` 含 `fhes_events_schema` 契约点（已 required + PASS） |

### 2.2 明确不做
| # | 不做项 | 理由 |
|---|---|---|
| N1 | 后端 ETL/定时聚合任务 | MVP 只读查询聚合即可 |
| N2 | 运营后台/看板鉴权体系 | 归 P1-02 运营后台 |
| N3 | 改既有采集行为 | 仅增独立落库 + 只读视图 |
| N4 | 事件重放/回溯管道 | 超出 MVP |
| N5 | 删除 `quick_life_results` 行为写入 | 向后兼容保留 |

---

## 3. 设计正文

### 3.1 独立 `fhes_events` 表 schema（云端 6QA9X）
| 列 | 类型 | 说明 |
|---|---|---|
| `id` | bigint/uuid | 主键 |
| `code` | text | 事件码（∈ `FHES_EVENT_CODES`） |
| `t` | int | 相对基准秒数（`window._evBaseT` 起算） |
| `uid_hash` | text | `hashUid(uid)` 脱敏值，禁明文 |
| `payload` | jsonb | 事件载荷（`pk/pos/why/band_*/reason`） |
| `sys` | text | 常量 `'behavior'` |
| `created_at` | timestamptz | 落库时间戳 |

- 表结构版本指纹：`fhes_events@1`（P2-03 契约点基线）。
- 建表已在 6QA9X 完成（SEP-01 期），RLS + 授权 + 读写策略就位；**无需新增建表动作**。

### 3.2 `_trackFlush` 双写
真源 @22731 写 `quick_life_results`；@22732 紧随其后写 `fhes_events`（同 `toSend` 批次，try/catch 隔离）：
```js
try{
  var _evRows = toSend.map(function(r){
    return {code:r[0], t:r[1], uid_hash:r[2], payload:(r[3]||{}), sys:'behavior', created_at:new Date().toISOString()};
  });
  cl.database.from('fhes_events').insert(_evRows).then(function(res){
    if(res&&res.error)console.warn('fhes_events 留存失败',res.error);
  }).catch(function(e){ console.warn('fhes_events 留存异常',e); });
}catch(e){}
```
- 与 `quick_life_results` 写入平行；`fhes_events` 异常被吞，主链路不受影响。
- 表未建/权限不足 → 报错→catch 告警→既有路径正常降级。

### 3.3 事件命名空间注册表 `FHES_EVENT_CODES`
12 个实测事件码（真源 @22725 登记，`ev()` @22730 入口软守卫）：
| 事件码 | 语义 | 调用点 @ |
|---|---|---|
| `p_expo` | 产品曝光 | 22718 |
| `p_click` | 产品点击 | 17688 |
| `p_book` | 预约提交 | 7975 / 17695 |
| `p_conf` | 产品确认(track) | 17721 |
| `p_done` | 产品完成(track) | 17722 |
| `selfcheck_start` | 自查开始 | 12809 |
| `selfcheck_done` | 自查完成 | 14519 |
| `report_view` | 报告查看 | 8124 |
| `comply_block` | 合规拦截 | 4713 |
| `tw_item_focus` | 探微题聚焦 | 12941 |
| `tw_item_done` | 探微题完成 | 12960 |
| `tw_done` | 探微完成 | 14520 |

- `ev(code,payload)` 入口若 `!FHES_EVENT_CODES[code]` → `console.warn('[ev] 未登记事件码: '+code)`（**仅告警、不阻断**，保证既有码及历史数据不丢）。

### 3.4 只读漏斗报表（上云聚合）
- `fhesFunnelAggCloud()`（@22756）：`cl.database.from('fhes_events').select('code,payload')` 拉全量事件（**无 per-user 过滤 → 全局漏斗**，见 §6 D-1），按码映射六段转化：
  - `p_expo`→`catalog_expo`；`selfcheck_done`→`selfcheck_done`（并派生 `selfcheck_start`）；`report_view`→`report_view`；`p_click`/`p_book`→`buy_click`（MVP 以 `p_book` 近似 `book_submit`）；`comply_block`→`blockByReason(medical/family)`。
  - 返回结构与 `fhesFunnelAgg()` 一致（`M` 数组：pk/name/steps/rates/blockByReason），便于复用渲染。
- `renderCloudFunnelReport(containerId)`（@22781）：异步拉取 → 渲染"全局转化漏斗（云端·只读）"卡（每段计数 + 转化率条）。
- 挂载（@18235 容器 + @18238 调用）：打卡页 `fhesCloudFunnelCard`，`try/catch` 包裹、fire-and-forget。
- 优雅回退：云端不可用/表未建 → 捕获异常 → 卡片显示"云端漏斗暂不可用，显示本机漏斗"并回退 `fhesFunnelAgg()` 本机结果。
- 只读：报表函数无任何写操作。

> 注（MVP 简化）：本机漏斗的 `book_submit` 来自 `booksOf()`（本地预约），云端全局漏斗无对等事件，MVP 以 `p_book` 事件近似 `book_submit`。待后续 bookings 独立事件化再精确对齐。

### 3.5 隐私契约（硬约束）
- `uid` 落 `fhes_events` 前**必经** `hashUid()`（盐 `fhes_salt_v48`），与 `quick_life_results` 的 `customer_key` 一致。
- 禁止任何明文用户标识（手机号/微信 openid/姓名）进入 `payload` 或 `uid_hash` 原始值。
- `payload` 仅承载行为语义字段（`pk/pos/why/band_*/reason`），不含 PII。

### 3.6 与 P2-03 对账
- 契约点 `fhes_events_schema`（`type:scriptPass`，`cmd: node _verify_fhes_events_schema.js`）：校验 `fhes_events` 表存在且列集合 = `{code,t,uid_hash,payload,sys,created_at}`，结构指纹 `fhes_events@1`。
- 现状：已登记 `contract_points.json`，随 SEP-01 改绑 6QA9X 由 WARN 转 **PASS**，`required:true`；配套 `_verify_events_schema_mutation.py` 5 组变异 `MUTATION_OK`（M5 以云端 `DATABASE_42703 column does not exist` 证明真查云端而非静态假绿）。

---

## 4. 代码已落地核验（权威对账 · 2026-11-05 15:40 真源实读）

> 下列为真源 `publish-client-v412/fhes-workspace.html` 实读核验，证明「设计 ↔ 代码」一致，非凭空声明。

| 设计方案 | 真源落地 | 状态 |
|---|---|---|
| `FHES_EVENT_CODES` 注册表 + `ev()` 软告警 | @22725 定义 / @22730 入口告警 | ✅ |
| `_trackFlush` 双写 `fhes_events` | @22731 `quick_life_results` / @22732 `fhes_events` | ✅ |
| `fhesFunnelAggCloud()` 上云聚合 | @22756 函数 / @22760 select | ✅（六段映射 @22767–22775 实读确认） |
| `renderCloudFunnelReport()` 渲染 | @22781 函数 / @22784 调用 | ✅ |
| 打卡页挂载 `fhesCloudFunnelCard` | @18235 容器 / @18238 调用 | ✅ |
| 四副本同步 + minify 重生 | 历史提交（P1-03 部分实现轮）已 `cp -p` + `_minify_css_only` | ✅ |
| 资产闸 | `family.html` 1,734,231B ≤ 1,750,000B（部分实现轮测定） | ✅ |

**已证实 / 待证实**：
- ✅ 代码完整、契约点 PASS、表在 6QA9X、CRLF 纯、资产闸达标。
- ✅ 运行时双写真实落 6QA9X 的 `fhes_events`（云端探针证实 insert→select 回查命中、`uid_hash`=hashUid 哈希非明文）→ §5 实测①。
- ✅ `fhesFunnelAggCloud` 对已知分布漏斗计数正确（六段精确命中）→ §5 实测②。

---

## 5. 闭环清单（工程师 / QA 用 · 已于 2026-11-05 主理人授权执行并闭环）

### 实测结论（2026-11-05 16:02 起，主理人当轮显式授权）

1. ✅ **【工程师·已完成】双写实证**：云端探针以客户端 SDK（`publishableKey`，等同运行时 `fhesCloud()`）向 6QA9X `fhes_events` insert 精确 `_evRows` 行 → select 回查命中 1 行、`uid_hash`=`hvcssh`（=hashUid 哈希，非明文）；`quick_life_results`（双写另一半）同写成功。**结论：双写端到端可达。**
2. ✅ **【QA·已完成】漏斗计数验证**：因 `fhes_events` RLS 禁 DELETE（42501），改用受控内存数据集注入真实 `fhesFunnelAggCloud()` 的云读取返回（零污染、确定性），六段断言全中：catalog_expo=100 / selfcheck_start=30 / selfcheck_done=30 / report_view=20 / buy_click=10 / book_submit=10 / comply_block.medical=5。**结论：聚合逻辑正确。**（云读取通路另由本项 ① 的 select 成功 + `fhes_events_schema` 契约独立证明。）
3. ✅ **【QA·已完成】变异测试（3 组 · 全 MUTATION_OK，证非假绿）**：
   - M1 未登记事件码 → `ev('xxx')` 仅 `console.warn`、缓冲仍入、不崩；退化变异体（未登记即抛且不入缓冲）使同断言失败 ✅。
   - M2 `fhes_events` 写失败 → 主链路 `quick_life_results` 仍落库、不抛异常；退化变异体（fhes_events 失败即中止主链路）使断言失败 ✅。
   - M3 云读取全失败 → `renderCloudFunnelReport` 回退"云端漏斗暂不可用，显示本机漏斗"、不抛未捕获异常；退化变异体（空结果不回退）使断言失败 ✅。
4. ✅ **【工程师·已完成】优雅降级复核**：`renderCloudFunnelReport` 在云读取失败时显示"云端漏斗暂不可用，显示本机漏斗"且不抛未捕获异常（由 M3 覆盖验证）。
5. ~~**【主理人】开放决策确认（§6 D-1）**：确认"全局漏斗" vs "仅本人漏斗"取舍；若选后者，工程师补 `.eq('uid_hash', hashUid(curUser().id))` 并补对应变异。~~ ✅ **已完成（2026-11-05 15:53）：主理人定夺＝全局漏斗，不补 per-user 过滤，无新增代码、无新增变异。**
6. ✅ **【归档·已完成】文档升 ✅ 实施定稿**：状态已由 📋 实现底稿 → ✅ 实施定稿；`contract_points.json` 中 `fhes_events_schema` 维持 required+PASS；落款补闭环日期 2026-11-05 与实测结论（见上）。

> 验证脚本（留存包根，可重跑）：`_verify_p1_03_events_probe.js`（项 1–2，GATE GREEN 11/11）、`_pw_p1_03_events_mutation.js`（项 3，GATE GREEN 3/3 MUTATION_OK）。探针残留行由服务级 SQL（绕过 fhes_events 的 RLS 禁 DELETE）精确清理，生产数据零污染。
> **门禁接入（2026-11-05）**：两者已注册为 `fhes_release_gate.js` / `contract_points.json` 常驻契约点，构成 P1-03 防御性回归防线——`_pw_p1_03_events_mutation.js`→`p1_03_mutation_guard`（`required:true` 硬守，纯本地确定性）/`_verify_p1_03_events_probe.js`→`p1_03_cloud_probe`（`required:false` warn-only 云端烟雾，含哨兵码+幂等跳过防污染）。

---

## 6. 开放决策点

- **D-1 漏斗口径**：✅ **已定夺（2026-11-05 15:53 主理人授权）＝全局漏斗**。理由：当前实现读全量事件、`uid` 已 `hashUid` 不含 PII，合规可接受；本人口径（`.eq('uid_hash', hashUid(curUser().id))`）**不实施**。漏斗卡维持全局转化视图，无需补 per-user 过滤，亦无需新增对应变异。
- **D-2 报表位置**：当前挂打卡页 `fhesCloudFunnelCard`（@18235）。是否需独立"数据/报表"入口页，归 P1-02 后台范畴，本期不做。

---

## 附录 A. 证据索引

| 证据 | 文件 @行 | 说明 |
|---|---|---|
| 采集入口 `ev()` | 客户端 @22730 | 缓冲 + 软告警 + 触发上云 |
| 上云 `_trackFlush()` | 客户端 @22731 / @22732 | 双写 `quick_life_results` + `fhes_events` |
| 曝光 `trackObserveProducts()` | 客户端 @22718 | → `p_expo` |
| 漏斗 `fhesFunnelAgg()` | 客户端 @22719 | 客户端 6 段转化（上云复用） |
| 云端漏斗 `fhesFunnelAggCloud()` | 客户端 @22756 / @22760 | 上云聚合（六段映射 @22767–22775） |
| 报表渲染 `renderCloudFunnelReport()` | 客户端 @22781 / @22784 | 只读漏斗卡 |
| 漏斗卡挂载 | 客户端 @18235 / @18238 | `fhesCloudFunnelCard` |
| 脱敏 `hashUid()` | 客户端 @22715 | 盐 `fhes_salt_v48` |
| 云端 `fhesCloud()` | 客户端 @16297 | SEP-01 改绑 6QA9X |
| 事件码枚举 | 客户端 @22725 + 12 调用点 | 注册表 + 实测 |
| `fhes_events` 表 / 契约点 | 6QA9X + `contract_points.json` / `_verify_fhes_events_schema.js` | schema PASS |

---

> **本文档状态**：✅ **实施定稿**（2026-11-05 15:40 据 SEP-01 后真源核验修订；**D-1 于 15:53 定夺＝全局漏斗，已闭环无代码改动**；**§5 第 1–4 项闭环验证于 16:02 主理人授权执行并全数通过**：双写云端实证 PASS／`fhesFunnelAggCloud` 六段计数 PASS／3 组变异 MUTATION_OK／降级复核 PASS）。代码全量落地、表在 6QA9X、契约点 `fhes_events_schema` 维持 required+PASS。**闭环日期：2026-11-05。** 本轮验证涉及 6QA9X 云端写（双写实证探针）+ 服务级 SQL 清理残留探针行，均经主理人当轮显式授权；真源 HTML 未改动、未触发任何部署。
