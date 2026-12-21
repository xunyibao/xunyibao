# FHES 补 all shadow 修复 · 专项实施规格（2026-12-21）

> 状态：主理人已授权「补 all shadow + CLI static 部署」。星衡排障：真机规律 → key 不匹配坐实 → 最小改动 → 验收/变异 → 部署取证。

## 1. 根因规律与证据（真机 + 探针交叉坐实）

主理人真机规律：**刷新进来绿条消失，答几道题后再看又出现**。本地真机 CDP 探针 `_gate_key_probe.js` 抓到：

| 环节 | 代码 | 实际 key |
|---|---|---|
| shadow 自动跑（页面加载） | `shadow('personal', algoCurMid(), 'A')`（`:5105`） | `personal~me~A` |
| 报告卡渲染查权威 | `diag('all', midOf(), curModel)`（cardHtml）→ gate 用 `[system,mid,model]` 组 key（`:5014`） | `all~me~A` |

探针实测：刷新后 `__FHES_MODEL_AUTHORITATIVE`/`__FHES_MODEL_SHADOW` 只有 `personal~me~A`；一旦走 `diag()`（默认 system='all'），gate 查 `all~me~A` → `auth:false sh:false blocked:true`。

**因果链**：刷新 → shadow 写 `personal~me~A`、报告卡初次渲染命中 shadow 兜底 → 无绿条；答题 → `quizState.memberId`/报告卡 `cardHtml()` 重渲染 → `diag('all', mid, 'A')` → gate 查 `all~me~A`（或答题后新 mid）→ 该 key 从未被 shadow 写过 → `notice()` 重插绿条。

**服务端零改且支持**：模型云 `fhes-model-svc/server.js:355-366` 明确 `system = body.system || 'all'`，`kernel.diag('all',...)` 返回含 `systems.personal` 等全部维度；灰度 ratio=100。gate 判 `a.systems` 成立即可。**纯前端 shadow 覆盖遗漏，与云端/鉴权/灰度/token 无关。**

## 2. 修复方案（仅 CLI 一处，其余三端零改）

在页面加载的 shadow 自动跑处（`:5105`），补跑一次 `shadow('all', mid, 'A')`，使 `all~me~A` 权威缓存写入：

- 原：`if(h){ try{var mid=(typeof algoCurMid==='function')?algoCurMid():'me'; shadow('personal',mid,'A');}catch(e){} clearInterval(t); }`
- 新：`if(h){ try{var mid=(typeof algoCurMid==='function')?algoCurMid():'me'; shadow('personal',mid,'A'); shadow('all',mid,'A');}catch(e){} clearInterval(t); }`

保留上一轮的 shadow 兜底（`__FHES_GATE_SHADOW_FALLBACK_V1__` / `__FHES_DIAG_SHADOW_FALLBACK_V1__`）与 force 重跑（`__FHES_SHADOW_FORCE_V1__`），零退化。

## 3. 字节与行尾约束
- 部署源 `_publish_relay_oldcloud_export/index.html` 当前 `1ada4a5c` / 2,419,202B。
- 行尾：CRLF 5745 / 裸LF 60 / 裸CR 76（混合行尾，bytes 层注入）。
- 锚点唯一（count=1）；原地增词不新增行 → 裸LF/裸CR/CRLF 均不变、体积 +N。逐行 diff 仅 1 处预期变化。

## 4. 验收口径
1. 页面加载后 `__FHES_MODEL_AUTHORITATIVE['all~me~A']` 与 `['personal~me~A']` 均有值。
2. 报告卡 `diag('all','me','A')` 命中 → gate 返回 `{ok:true}`，不插绿条。
3. 服务端降级（`degraded:true`）→ shadow 不写 → gate 仍 blocked（不假绿）。
4. 既有回归：绿条重试兜底 7/0、签署绿条双修 13/0、签署query 8/0、CORS 7/0 零退化。

变异：去掉补跑 → 断言 1/2 失败被捕获（零假绿）。

## 5. 部署与回退
- 部署：CLI static / entryHtml=index.html / domainPrefix=xunyibao-advisor-workbench，一次部署（已授权）。
- 回退点：`.all_shadow_fix_baseline_20261221/`（四端全文）。
- 线上取证：md5/字节全等、注入在线、`all~me~A` 逻辑在线、三端零改、鉴权/CORS 不退化、health。
