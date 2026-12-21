# FHES 补 all shadow 修复 · 部署上线取证回执（2026-12-21）

> 星衡。授权：主理人「补 all shadow + CLI static 部署」。本回执记录规律→根因→改动→验收→上线取证闭环。

## 1. 规律与根因（真机规律 + CDP 探针交叉坐实）
主理人规律：**刷新进来绿条消失，答几道题后再看又出现**。探针 `_gate_key_probe.js` 坐实：

| 环节 | 代码 | key |
|---|---|---|
| shadow 自动跑 | `shadow('personal', algoCurMid(), 'A')`（`:5105`） | `personal~me~A` |
| 报告卡渲染查权威 | `diag('all', midOf(), curModel)`（cardHtml）→ gate `[system,mid,model]`（`:5014`） | `all~me~A` |

因果：刷新 → shadow 写 `personal~me~A`、报告卡初渲染命中兜底 → 无绿条；答题 → `quizState.memberId` 变化 + cardHtml 重渲染 → `diag('all',mid,'A')` → gate 查 `all~me~A`（从未被 shadow 写）→ `notice()` 重插绿条。探针实测刷新后仅有 `personal~me~A`，走 `diag()` 默认 all 时 gate `blocked:true`。**服务端零改**：模型云 `system='all'` 原生支持（`kernel.diag('all',...)` 含全 systems），灰度 ratio=100、鉴权正常。纯前端 shadow 覆盖遗漏。

## 2. 改动（仅 CLI 一处，+23B）
`:5105` 补跑 `shadow('all',mid,'A')`，使 `all~me~A` 权威缓存写入。上轮 shadow 兜底 + force 重跑三处标记全保留。行尾保真（裸LF60/裸CR76/CRLF5745 全不变），逐行 diff 仅 1 处。md5 `1ada4a5c` → **`c59e941e`** / 2,419,225B。

## 3. 本地验收（零假绿）
- `_all_shadow_fix_verify.js`：桩在文档加载前注入，验证页面 `setInterval` **自动跑**注入行（非手动调）。修复态 7/0（T1 页面自动写 all~me~A + personal~me~A、T2 gate/diag 查 all 命中真实数据、T3 降级不假绿）。
- 变异体（回退点无注入）4/0：T1「页面未写 all~me~A」（auth 只有 personal）+ gate「查 all 未命中 blocked:true」被精准捕获，精确复现答题后故障。
- 既有回归：绿条重试兜底 7/0、签署绿条双修 13/0、CORS 预检 7/0，零退化。

## 4. 部署与线上取证
- CLI static / entryHtml=index.html / domainPrefix=xunyibao-advisor-workbench 一次 `verified:true`，沙箱 `bf417f7e…` 复用、链接不变、`deployedAs:web-page`。
- **线上逐字节铁证**：LIVE md5 `c59e941e`/2,419,225B，SRC 同，`BYTE_IDENTICAL=True`；`shadow('all',mid,'A')` online=1，上轮三标记各=1。
- **三端零改**：ADV `5964be4c`、relay `1c0a9a1c`、灰度 `609d2b06`、model `98cf2882`。
- **不退化**：consent 预检 `204`、无 token 业务 POST `401`、health `fhes-sync-bridge ok (cloud=on)`。

## 5. 分享链接与管理
https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY

发布的应用请前往「设置—数据管理—应用」中管理。

## 6. 回退点与产物
- 回退点 `.all_shadow_fix_baseline_20261221/`（四端全文，CLI `1ada4a5c`）。
- 规格 `FHES_补all_shadow修复_专项实施规格_待授权_20261221.md`、闸口 `FHES_补all_shadow修复_部署闸口对账回执_20261221.md`。
- 注入 `FHES_补all_shadow修复_注入.py`、验收 `_all_shadow_fix_verify.js`、探针 `_gate_key_probe.js`。

## 7. 待主理人真机确认
**Ctrl+F5 强刷**后：刷新进来无绿条，**答几道题后再看仍无绿条**（因为 `all~me~A` 权威缓存已在页面加载时写入，报告卡查 all 命中）。若答题切到非本人成员后仍复现（新 mid 的 `all~<mid>~A` 未 shadow），把 `__FHES_MODEL_AUTHORITATIVE` keys 与 NET diagnose 行贴回，据实定位，不猜不改码。
