# FHES 34 项机制 · specArcPush 采集落点 · 上线回执

| 项 | 值 |
|---|---|
| 日期 | 2026-12-09 01:07 +0800 |
| 授权 | 主理人「先上新链取证，把 ① 授权了」 |
| 链接 | https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY |
| 性质 | 已上新链并逐字节取证；**未推 GitHub、未采真实样本** |
| 动码回执 | `FHES_34项机制_specArcPush采集落点_动码回执_20261209.md` |

---

## 1. 部署参数

| 项 | 值 |
|---|---|
| 目录 | `E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export` |
| language / entryHtml | static / index.html |
| appId | `wbapp_lrDReXkYidh0zgWetbmYVG`（询易宝顾问工作台） |
| domainPrefix | `xunyibao-advisor-workbench` |
| sharecode | `VKBTMFSNEY` |
| deploy 结果 | verified=true，deployedAs=web-page |

## 2. 线上逐字节取证

| 页 | HTTP | 体积 | 线上 md5 | 与本地 |
|---|---|---|---|---|
| 首页 `/?sharecode=VKBTMFSNEY` | 200 | 1,927,597 B | `1d07f6b9764a2f08671f469940b81626` | 全等 |
| 家庭页 `/family.html?sharecode=VKBTMFSNEY` | 200 | 1,927,597 B | `1d07f6b9764a2f08671f469940b81626` | 全等 |

覆盖前线上为 LLM 版 `ee6d45c4`（1,924,119 B）→ 当前 `1d07f6b9`（+3,478 B）。

## 3. 线上标记核验

采集落点标记全部在线：`data-mechanism:specarc`×2、`specArcKey`/`specArcLoad`/`specArcPush` 各 1、挂载调用 `try{specArcPush(mid,sid)}catch(e){}`×1、`_spec_arc_`×1、`S_BY_ID`×13。

既有成果未被覆盖：`data-path:core`×1、`mp-gate`×8、`data-llm-chat:v1`×1、`aiFactsSnapshot`/`aiSystemMsg`/`aiSanitize` 各 2、多轮签名 `fhesAiRequest(context,history)`×1、路径 4/5 标题、弹窗两个入口均在。

## 4. 旁链隔离

- 顾问端新云 health：`fhes-sync-bridge ok (cloud=on)`，HTTP 200，未受影响。
- 老链（6QA9X / family-health）未部署、未触碰。
- `publish-personal` 本地 `ec651ffc` 未上老链。

## 5. 上线后状态与后续

**当前线上**：`1d07f6b9`（路径 1-3 + P1 + LLM 聊天 + specArc 采集落点全量在链）。

**待办**（需授权/业务动作）：
1. 顾问组织 3–5 人 × 3 时点 × 28 天真实样本（AI 无法代做，采集已自动落 `u_<uid>_spec_arc_<mid>`）
2. 样本到位后串联 `specArcLoad` → `classifyTransition` → `evaluateGate` 跑真实 G1–G4
3. 通过后推 GitHub（HEAD 仍停在 `4bc6f457`，采集落点本轮未入库）

**提醒**：采集字段为体系内体感信号/severity/时点术语，非病因病机；快照存本地 localStorage，raw 分不进客户视图；采集本身计入本地存储（≤40 条/成员），不产生 LLM 调用、不计账户积分。

---
*回执生成：2026-12-09 01:07 +0800。线上逐字节取证自真实 HTTP 响应，非本地推断。*
