# FHES P2-02 获客增长工具与渠道归因 — 实施底稿（V1.0）

> 文档编号：XYG-FW-P202 ｜ 镜像 P1-06 / P2-03 七节结构
> 状态：**🟢 已实现·待部署**（代码已落地；部署须主理人当轮显式授权）
> 依赖：P1-03 埋点报表（已 ✅ 实施定稿，fhes_events 双写通路 + 漏斗聚合可用）；SEP-01（已上线，客户端数据落 6QA9X）；relay 桥（已闭环，纯 HTTP + data.json 存储，不持有任何云端客户端）

---

## 0. 背景与目标

顾问邀请码绑定已落地（`qtAcctBind`/`qtAcctState().boundCode`，6 位 `consultant_code` → `profiles.bound_consultant_id`），但**获客归因缺失**：无法按顾问维度统计「带来了多少绑定 / 多少转化」，也无渠道/活动/裂变工具。本方案做 **MVP**：以现有顾问邀请码为锚，先把「每次行为事件」归因到绑定顾问，再给顾问端一张轻量获客看板。渠道/活动/UTM 归因、裂变分佣作后续增量（不在本期）。

**目标（MVP）**
1. 客户端：每次 `ev()` 行为事件自动携带 `boundCode`（绑定顾问邀请码）+ `channel`（默认 `advisor_invite`），零 schema 变更。
2. 客户端：绑定成功瞬间发一枚独立 `bind_consultant` 事件，供「按顾问统计绑定数」。
3. 顾问端：经 relay 桥读归属事件（客户端主动 PUSH 到 relay `/api/events`，relay 在自身 data.json 按 `boundCode` 聚合），按本顾问 `consultant_code` 过滤聚合，渲染「获客看板」（绑定数 / 自查数 / 转化数）。
4. 门禁：新增 P2-02 契约点（归因 payload 注入 + relay 获客端点），防御性回归。

---

## 1. 范围

**本期包含（MVP）**
- 客户端 `ev()` 中心化注入 `boundCode`+`channel`（覆盖全部 7+1 个事件站点）。
- `bind_consultant` 事件（绑定成功时）。
- relay 新增 `/api/events`（接收客户端 PUSH 的归属事件）+ `/api/acq` 端点（服务端在其自身 data.json 内按 `boundCode` 聚合）。
- 顾问端 `renderAdvisorAcqBoard()` 看板卡（读 `/api/acq`）。
- 契约点 + 变异验证。

**本期不含（后续增量）**
- 渠道/活动/UTM 多维归因（需 URL 参数 / 落地页 / 活动码体系）。
- 裂变分享得奖励（邀请码用于「邀新用户得奖励」而非仅「绑顾问」）+ 分佣规则（归 P1-01 N6 / 后续轮）。
- 获客漏斗看板的跨顾问排行榜、趋势图（依赖更多历史数据积累）。

---

## 2. 现状证据（真实代码锚点·非凭空设计）

所有结论来自真源 `publish-client-v412/fhes-workspace.html` 与 `src/consultant/app.js`：

| 事实 | 锚点 | 代码 |
|---|---|---|
| 邀请码绑定主逻辑 | `qtAcctBind` | `fhes-workspace.html:16507` |
| 绑定写入 | `profiles.update({bound_consultant_id:row.id})` | `fhes-workspace.html:16518` |
| 会话态持有 boundCode | `qtAcctState().boundCode` | `fhes-workspace.html:16339` |
| 启动回载绑定 | `qtAcctMaybeLoadBind` | `fhes-workspace.html:16533` |
| 行为事件入口 | `ev(code,payload)` | `fhes-workspace.html:22730` |
| 双写 fhes_events | `_trackFlush` → `fhes_events.insert` | `fhes-workspace.html:22732` |
| 漏斗聚合（云端） | `fhesFunnelAggCloud` | `fhes-workspace.html:22756` |
| 顾问邀请码生成 | `profiles.upsert({…,consultant_code:a.code})` | `src/consultant/app.js:9834` |
| 事件站点（须归因） | `comply_block`/`p_book`×2/`report_view`/`selfcheck_start`/`selfcheck_done`/`p_click`/`p_expo` | `:4713 / :7975 / :8124 / :12809 / :14519 / :17693 / :17700` + `trackObserveProducts:22733` |

**关键判定**
- `fhes_events` 表列 `{code,t,uid_hash,payload,sys,created_at}`（`payload` 为 JSONB）。**`boundCode`/`channel` 仅需作为 `payload` 内的键**，无需改表结构、无需改 `fhes_events_schema` 契约点。
- `ev()` 当前不读 `qtAcctState()`，故 `boundCode` 不会自动进入 payload —— 这是本期核心改动点。
- 顾问端在 lrDReX，客户端事件在 6QA9X，跨云不可直读 → 顾问看板必须经 relay（§4.2）。

---

## 3. 差距清单（继承自就绪度文档 §4.7.1 + 代码复核补充）

1. `ev()` payload 不含 `boundCode`/`channel` → 事件无法归因到顾问。
2. 无「绑定时刻」独立事件 → 绑定数只能间接推（难精确）。
3. `fhesFunnelAggCloud` 按 `payload.pk/pos/recPks/reason` 聚合，**不按 `payload.boundCode` 分组** → 无按顾问维度统计。
4. 顾问端无获客看板 UI，且无跨云读取 6QA9X 事件的能力（除既有 relay 桥）。
5. 无渠道/活动/UTM 归因框架（后续增量）。

---

## 4. 设计与实现

### 4.1 客户端：中心化归因注入（真源 `publish-client-v412/fhes-workspace.html`）

**改动 A — `ev()` 自动携带归属（改 `fhes-workspace.html:22730`）**

在 `ev()` 内、`payload=payload||{}` 之后插入：

```js
// P2-02 归因注入：行为事件自动归属到绑定顾问（零 schema 变更）
var _bc=''; try{ if(typeof qtAcctState==='function'){ var _st=qtAcctState(); if(_st&&_st.boundCode)_bc=_st.boundCode; } }catch(e){}
if(_bc && !payload.boundCode) payload.boundCode=_bc;
if(!payload.channel) payload.channel=(window.FHES_TRACK_CHANNEL||'advisor_invite');
```

- 覆盖全部事件站点（含 `p_expo`），无需逐站改。
- 若某事件显式传了 `boundCode`/`channel`（未来渠道归因）则不覆盖。
- 未绑定（`_bc===''`）时 `boundCode` 留空，事件仍正常记录（不归因，符合「未绑顾问」现实）。

**改动 B — 绑定成功发独立事件（改 `qtAcctBind` `fhes-workspace.html:16520` 后）**

在 `st.boundId=row.id;st.boundCode=code;` 之后追加：

```js
try{ ev('bind_consultant',{boundCode:code,channel:(window.FHES_TRACK_CHANNEL||'advisor_invite')}); }catch(e){}
```

- `bind_consultant` 须在 `FHES_EVENT_CODES`（`:22725`）登记：`bind_consultant:'绑定顾问'`。
- 用于精确统计「每顾问带来的绑定数」（区别于转化数）。

### 4.2 顾问端：获客看板（经 relay 读归属事件）

**改动 C — relay 新增 `/api/events` + `/api/acq` 端点（`fhes-relay-svc/server.js`）**

relay 是纯 HTTP 服务（data.json 存储），**不持有任何云端客户端**（§7 relay 架构）。归属事件由客户端主动 PUSH 而来。新增：

```
POST /api/events?sharecode=VKBTMFSNEY   {events:[{code,t,uid_hash,payload:{boundCode,...},sys,...}]}
  → 客户端 _trackFlush 把带 boundCode 的归属事件 PUSH 到此处，relay 写入自身 data.json 的 DB.events
GET  /api/acq?code=<consultant_code>&sharecode=VKBTMFSNEY
  → relay 在自身 DB.events 内 WHERE payload.boundCode = code 过滤聚合
  → 聚合：bind_consultant 计数 / selfcheck_done 计数 / p_book 计数 / report_view 计数
  → 返回 JSON {code, total, binds, selfchecks, books, reports, uniqueUsers, days}
```
- 新增纯函数 `aggregateAcq(events, code)`（按 `payload.boundCode` 过滤聚合），由 POST `/api/events` 累积、`GET /api/acq` 调用；全程在 relay 自身 data.json 内完成，绕开跨云 exact-Origin 限制（客户端把归属事件 PUSH 进 relay，而非 relay 直查 6QA9X）。
- share-gate：lrDReX 全请求须带 `?sharecode=VKBTMFSNEY`（含 `/api/*`），沿用既有 `_relayUrl()` 机制。

**改动 D — 顾问端看板渲染（`src/consultant/app.js` + `publish-advisor/index.html`）**

- 新增 `renderAdvisorAcqBoard(containerId)`：读本顾问 `consultant_code`（登录态 `a.code`，见 `:9834`）→ `apiGet('/api/acq?code='+encodeURIComponent(myCode))` → 渲染卡片（绑定数 / 自查数 / 预约数 / 报告数）。
- 在顾问工作台首页挂载一个容器（如「我的获客」卡片）。
- 失败降级：relay 不可达时显示「获客数据暂不可读」，不抛未捕获异常（对齐 P1-03 报表降级风格）。

### 4.3 数据模型（无 schema 变更）

- `fhes_events.payload` 新增可选键 `boundCode`(string) / `channel`(string)。既有行无此键，聚合时按「缺失即不归属」处理，向后兼容。
- `profiles` 不变（`consultant_code` 已是顾问锚，`bound_consultant_id` 已是客户→顾问链接）。

---

## 5. 验证（变异证非假绿）

**脚本 1 `_verify_p2_02_attr.js`（required 契约点）**
- vm 抽取真源 `ev()`，构造无 boundCode 的 payload，断言输出 `payload.boundCode` 自动等于 `qtAcctState().boundCode`（mock 态）、`channel` 默认 `advisor_invite`。
- 变异 M1：删除注入块 → 断言失败（证非假绿）。
- 变异 M2：把默认 channel 写死 `''` → 断言失败。

**脚本 2 `_verify_p2_02_acq_relay.js`（required 契约点）**
- 纯本地：抽取 relay `aggregateAcq` 纯函数 + 隔离临时目录拉起真实 relay 做 HTTP 集成（POST `/api/events` → GET `/api/acq`），喂受控数据集（含 boundCode 的 events），断言按顾问分组计数正确（bind/selfcheck/book/report）。
- 变异：把 `boundCode` 过滤条件删掉 → 跨顾问串数，断言失败。

**既有门禁**：跑 `fhes_release_gate.js`，P2-02 两点须 PASS；`cloud_separation`/`webclient_slot_ready` 须 GREEN；`sep01_live_proof` 在部署前因「本地构建 ≠ 线上部署」而 RED，部署上线后复验转 GREEN。

---

## 6. 契约点（`contract_points.json` 新增）

```json
{
  "key": "p2_02_attr_payload",
  "scheme": "P2-02",
  "type": "scriptPass",
  "cmd": "node _verify_p2_02_attr.js",
  "required": true,
  "note": "P2-02 归因注入防御性回归：ev() 自动注入 boundCode+channel，变异证非假绿"
},
{
  "key": "p2_02_acq_relay",
  "scheme": "P2-02",
  "type": "scriptPass",
  "cmd": "node _verify_p2_02_acq_relay.js",
  "required": true,
  "note": "P2-02 顾问端获客聚合（relay /api/acq 内核）变异验证，按 boundCode 分组计数正确"
}
```

`fhes_events_schema` 契约点**无需改**（payload 内新增键不触碰列结构；若要加强可加 `payload` 含 `boundCode` 软校验，作可选）。

---

## 7. 部署清单（均须经主理人当轮显式授权）

1. **客户端** → 6QA9X：`publish-client-v412/fhes-workspace.html` 改真源 → 四副本同步（`cp -p`）+ `_minify_css_only.js` 重生 `publish-personal/family.html` → 部署 `xunyibao-family-health`（appId 6QA9X，domainPrefix 固定）。参数铁律同 SEP-01。
2. **顾问端** → lrDReX：`src/consultant/app.js` 改 → `_build.js`+`_inject_fbin_all.js`+CRLF → `publish-advisor/index.html` → 拷 `fhes-relay-svc/public/` → 部署 lrDReX（须 `?sharecode=VKBTMFSNEY`）。
3. **relay 服务端** → 同 lrDReX 沙盒（`fhes-relay-svc/server.js` 加 `/api/events` + `/api/acq`），随顾问端部署一并生效。
4. 部署后复跑 `fhes_release_gate.js` + 线上取证（客户端事件带 boundCode 落 6QA9X；顾问端看板经 relay 读到本顾问数据）。

---

## 8. 风险与遗留

- **跨云依赖**：顾问看板强依赖 relay 桥（relay 不可达则看板降级）。relay `data.json` 落沙盒重部署清零的既有遗留（§7 遗留①）可能影响聚合历史连续性，本期仅统计「现存 DB.events」，不回溯。
- **未绑定用户**：`boundCode` 为空，不归属任何顾问 —— 属预期（客户未绑顾问）。
- **channel 单一**：本期 `channel` 恒为 `advisor_invite`；渠道/活动多维归因为后续增量（需 URL `?ch=`/活动码体系）。
- **分佣**：裂变奖励不在本期（归 P1-01 N6 / 后续轮）。
- **PII**：`boundCode` 是顾问邀请码（非客户 PII），`uid_hash` 仍 `hashUid` 脱敏，合规可接受（同 P1-03 D-1 口径）。

---

*落款：设计定稿 2026-11-05 ｜ 待主理人授权实现 → QA 变异验证 → 授权部署*
