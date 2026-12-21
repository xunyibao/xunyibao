# FHES 补 all shadow 修复 · 部署闸口对账回执（2026-12-21）

> 星衡。授权：主理人「补 all shadow + CLI static 部署」。落盘后执行部署。

## 1. 改动（仅 CLI 一处）
页面加载 shadow 自动跑处（`:5105`）补 `shadow('all',mid,'A')`，使 `all~me~A` 权威缓存写入，修复报告卡 `diag('all',...)` 查 key 未命中导致答题后绿条复现。服务端零改（模型云原生支持 `system='all'`，`kernel.diag('all',...)` 含全 systems）。

## 2. 指纹对账
| 槽位 | 部署前 | 部署源 | 判定 |
|---|---|---|---|
| CLI | `1ada4a5c`/2,419,202B | `c59e941e`/2,419,225B (+23) | 改动态 ✓ |
| ADV | `5964be4c` | `5964be4c` | 零改 ✓ |
| relay | `1c0a9a1c` | `1c0a9a1c` | 零改 ✓ |
| 灰度 | `609d2b06` | `609d2b06` | 零改 ✓ |
| model | `98cf2882` | `98cf2882` | 零改 ✓ |

## 3. 行尾保真
CLI 裸LF 60 / 裸CR 76 / CRLF 5745，与基线完全一致（原地增词 +23B，无行尾变化）。逐行 diff 仅 1 处 opcode，为预期 shadow('all') 补跑。

## 4. 线上基线
CLI 线上 `1ada4a5c`、`shadow('all',mid,'A')` count=0（未上线，对账基点正确）；health `fhes-sync-bridge ok (cloud=on)`。

## 5. 本地验收
- `_all_shadow_fix_verify.js`（桩在文档加载前注入，验证页面 setInterval 自动跑注入行）：修复态 7/0；变异体（回退点无注入）4/0，T1「未写 all~me~A」+ gate「查 all 未命中」被精准捕获。
- 既有回归：绿条重试兜底 7/0、签署绿条双修 13/0、CORS 预检 7/0，零退化。

## 6. 部署参数
CLI static / entryHtml=index.html / domainPrefix=xunyibao-advisor-workbench / userAskedToPublish=true。回退点 `.all_shadow_fix_baseline_20261221/`（四端，CLI `1ada4a5c`）。

## 7. 部署后取证口径
线上 md5/字节全等 `c59e941e`、`shadow('all',mid,'A')` 在线、三端零改、consent 预检 204 / 无 token POST 401、health cloud=on。
