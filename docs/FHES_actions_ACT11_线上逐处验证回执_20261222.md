# FHES actions.js `ACT/1.1` 线上逐处验证回执

日期：2026-12-22　编制：星衡　依据：主理人「actions.js 的 ACT/1.1 也做线上验证」

## 一、范围

针对模型云唯一变更文件 `actions.js`（本地 `d08af67aee7a809cc82eae8960c94352`/56,515B，纯 CRLF94）做专门的线上内容级验证，不止版本回显：版本/digest/计数/分布、68 案例与 34 规则逐条全等、digest 独立复算、L1 溯源锚点合法性、L2 保守口径、34 项 sid 双向零差集、引擎主链、两轮稳定、改前态排除。

## 二、线上验证（`verify_actions_act11_live.js` = PASS 10 / FAIL 0）

| # | 检查 | 结果 |
|---|---|---|
| 1 | `/v1/actions/version` 全字段 | `ACT/1.1` / `6bd12d82e2f6605d` / 68 案例 / 34 规则 / `A7B19C42` |
| 2 | 排除改前态 | 非 `ACT/1.0` / `aeb486d1` / 34 |
| 3 | `/v1/actions/cases` 两轮稳定 | 排除随机 `traceId` 后 `data` 逐字节一致（52,967B） |
| 4 | 逐条全等本地 | 线上 `cases(68)`/`rules(34)`/`version`/`digest` 与本地 `require('./actions.js')` stable JSON 全等 |
| 5 | digest 独立复算 | `sha16(stable({cases,rules}))`（键序排序、无空格、UTF-8）= `6bd12d82e2f6605d`，与声明一致 |
| 6 | L1 溯源锚点 | L1 34 条全挂 `surveyRef`；L1 去重锚点 69、全量 101；全部匹配 `SPEC:<sid>-[HMLG]<n>` 且 sid 属 34 项合法专项 |
| 7 | L2 保守口径 | L2 34 条全 `C`/`state:'draft'`/`enabled:false`，免责逐字「仅为生活方式自我观察参考，不构成医学或心理诊断。」，对客文本（scene/action/freq）零红线词，`surveyRef` 非空 |
| 8 | 边界与专项映射 | `CH_ME_BAN_BOTH` 与「不构成医学或心理诊断」锚点在；线上 34 项 sid 与 `fhes-data.28a5157fbb2c.js` 的 `window.SPEC_SHEETS` 34 专项双向零差集 |
| 9 | 引擎主链 | `/v1/actions/recommend` 4 组异常输入（单异常/多异常/未知 sid/空）逐字段 = 本地 `actions.recommend` |
| 10 | 三方一致 | 本地权威 digest 复算 = 线上 `/cases` 复算 = `/version` 回显 = `6bd12d82e2f6605d` |

## 三、说明

- 首轮 2 项 FAIL 均为脚本构造问题：整包比对含随机 `traceId`（改为比 `data`）、`fhes-data` 全文件正则误纳入 `SPEC_SHEETS` 之外的 `workpressure`（改为限定 `window.SPEC_SHEETS` 区段，恰好 34 项）；线上内容无差异，修正后 10/0。
- 本回执仅线上只读验证，未改线上文件、未新增部署。
- 线上入口：`https://fhes-model-svc.app.workbuddy.host/?sharecode=M4RPGIZME6`（带 `x-fhes-model-key`）
