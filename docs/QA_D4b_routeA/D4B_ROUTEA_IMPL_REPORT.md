# D4b 路线A（客户旅程进度顾问端可见）本地实施报告

- 日期：2026-12-04
- 实施人：d4b-impl-eng
- 范围：路线A 轻量补展示 / 个人 uid 轨 / 只改顾问端 `src/consultant/app.js`
- 状态：**本地真源已改 + 四副本已同步重建 + QA 全绿；未部署、未碰线上、未刷门禁锁、未 git commit**

## 1. 基线与备份

| 项 | 值 |
|---|---|
| 改前 `src/consultant/app.js` | MD5 `<TOKEN_REDACTED>` / 998,695 B（与派单一致） |
| 备份目录 | `_bak_d4b_routeA_20261204_010100/`（含真源、4 份 HTML 副本、contract_points.json、_preflight_consultant_src.js、_verify_advisor_slot.js） |
| 改前门禁基线 | `_preflight_consultant_src.js` 5/5；`_verify_advisor_slot.js` 24/24（ALL_PASS） |

## 2. 改动文件与行号（改后）

| 文件 | 行号 | 内容 |
|---|---|---|
| `src/consultant/app.js` | 1292-1294 | 注释 + `var SELF_JOURNEY_RE=/^wb_fhes_u_.+?_journey_(.+)$/;` |
| 同上 | 1295-1322 | `pickSelfJourney(sd)`：空 sd 返回 `{}`；坏 JSON 跳过；按 mid 分桶并规范化 `{updatedAt,stages:[{id,period,goal,done,doneTs,status,actions:[{text,done,doneTs}]}]}`；整体 try/catch 降级 |
| 同上 | 8356-8360 | `syncAll()` 已有客户分支：`up.cloudJourney=_cJny`（try/catch 包裹） |
| 同上 | 8386 | `syncAll()` 新建客户分支：`cloudJourney:pickSelfJourney(u.selfData)` |
| 同上 | 4300-4340 | 只读展示 helper：`d4bJourneySafeText` / `d4bJourneyLabel` / `d4bJourneyTime` / `consJourneyProgressHtml`（整体 try/catch） |
| 同上 | 4369 | `renderDeliverables()` 合规提示行之前挂载 `try{h+=consJourneyProgressHtml(cid)}catch(e){}` |

展示区选的是「服务交付」页 `renderDeliverables()`（权威底稿 §4.3 指定落点），未动 `journeySvcCard()`、未动任何既有交互。

## 3. old/new 串摘要（Buffer 字节级定点替换）

| # | old 锚点（唯一命中 1 次） | new 摘要 |
|---|---|---|
| R1 | `out[mt[1]].push(rec);…var SELF_CONSENT_RE=…` | 在其间插入 `SELF_JOURNEY_RE` + `pickSelfJourney` |
| R2 | `_cDlv=pickSelfDeliverables…consDlvUpsert(u.id,_cDlv);` | 末尾追加 `try{var _cJny=pickSelfJourney(u.selfData); if(Object.keys(_cJny).length)up.cloudJourney=_cJny;}catch(e){}` |
| R3 | `cloudRptConsent:…\n cloudAsmt:_newAsmt,…` | 两行间插入 `cloudJourney:pickSelfJourney(u.selfData),` |
| R4 | `function renderDeliverables(){` | 前置四个只读展示 helper |
| R5 | 合规提示行 `h+='<div …合规：…</div></div></div>';` | 前置 `try{h+=consJourneyProgressHtml(cid)}catch(e){}` |

实施器：`docs/QA_D4b_routeA/_impl_d4b_routeA.js`（先 dry-run 五处命中数全为 1、CRLF-only=true，再 `--apply`）。中文一律 UTF-8 Buffer，未用 `string.length`/`len(str)` 计字节。

## 4. 指纹与字节增量

| 文件 | 改前 | 改后 | 增量 |
|---|---|---|---|
| `src/consultant/app.js` | `eaaa908d…` / 998,695 B | `<TOKEN_REDACTED>` / 1,003,411 B | +4,716 B |
| 顾问端 HTML（四副本） | `816c57f3…` / 1,060,588 B | `<TOKEN_REDACTED>` / 1,065,304 B | +4,716 B |

真源与 HTML 均为纯 CRLF（bareLF=0）。

## 5. 四副本与重建

执行链：`src/consultant/app.js` 单改 → `node _rebuild_cons_p202.js`（A1 纯 CRLF=true；inject 纯 LF=true；final 纯 CRLF=true）→ `cp -p` 同步四副本：

1. `publish-consultant/fhes-consultant-platform.html`（重建直出）
2. `fhes-relay-svc/public/index.html`
3. `publish-advisor/index.html`
4. `_publish_relay_newcloud/public/index.html`

四份实测全等：MD5 均 `fbd11263…`、1,065,304 B。禁改项复验：`_publish_relay_newcloud/server.js`=`1cd8d7a7…`（未变）；`publish-personal/fhes-journey.d46189b6.js`=`d46189b6…`（未变）；未碰 relay、客户端、data.json、station.svc。

## 6. 门禁锁状态（有意不刷新）

依权威底稿 §145-146「改后 ZERO_REG 锁旧指纹、ONLINE_MD5 锁线上旧值 → 红是未部署正确态，禁提前刷锁」，本轮**不刷** `_verify_advisor_slot.js` ZERO_REG、`_preflight_consultant_src.js` ONLINE_MD5、`contract_points.json` consultant_md5_lock。

改动后门禁实测（预期红，非回归）：
- `_preflight_consultant_src.js`：4/5，仅 B3 红（线上真品 md5 仍锁 `816c57f3…`）；A1/A2/B1/B2 全绿，源构建链自洽。
- `_verify_advisor_slot.js`：23/24，仅 A23 红（ZERO_REG 锁旧指纹）；其余 23 项全绿。
- 部署取证全绿后另轮统一刷锁（需主理人显式授权）。

## 7. QA 自测

脚本：`docs/QA_D4b_routeA/qa_d4b_routeA.js`（vm 沙箱抽取真源函数，只读，不写真源）；变异器：`docs/QA_D4b_routeA/_mutation_d4b_routeA.js`（OS 临时目录隔离副本）。

- 控制组 C1-C8：**8/8 PASS**（静态锚点、空态、合法键解析、人的语言展示、XSS 转义、坏 JSON、工具名/分值过滤、未选客户不渲染）
- OLD 反向测试：移除解析函数体 → **TRUE_RED**（C3/C4/C5/C7 转红），OLD_RED=1/1
- 变异 M1-M6（改正则 / 改分桶 / 改空态文案 / 改 raw 输出 / 去挂载 / 去合规过滤）：**6/6 TRUE_RED**
- **FALSE_GREEN = 0**，BUILD_FAIL = 0，VERDICT=ALL_TRUE_RED · QA_PASS

## 8. 未决风险 / 待授权

1. **部署与刷锁未授权**：本轮本地态；上线须另轮显式授权，部署后逐字节取证并统一刷三处锁。
2. **entNid≠cloudUid 风险**（底稿 §10.2）：若客户端旅程键未进 selfData 白名单，顾问端仍显示「客户尚未同步旅程进度」；正则已兼容任意 uid 段，但需线上以真实客户数据确认。
3. **客户端主 HTML 指纹既有漂移**：`publish-personal/fhes-workspace.html` 实测 `8303f0df…`/1,849,396 B，与底稿 `8284fce2…` 不一致；本轮未触碰客户端，属既有状态，另轮核对。
4. 家庭 fid 轨本期未做（派单明确另轮）。

## 9. 铁律复核

- 零新增采集、relay 零改、未改 server.js、未碰 data.json、未建回执签署对象、未改 station.svc。
- 只改顾问端真源 + 其构建产物四副本；备份先行；每 old 串命中 1 次；先 dry-run 后 apply。
- 未部署、未碰线上、未 git commit（项目根非 git 仓库）。
