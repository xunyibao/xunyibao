# FHES 34 项诱发机制 · evaluateGate() 实现回执

| 项 | 值 |
|---|---|
| 日期 | 2026-12-09 00:40 GMT+8 |
| 授权范围 | 主理人「先做 evaluateGate()，G1–G4 门禁一起跑」 |
| 性质 | **独立纯函数模块，落在工作区**；未嵌入真源 HTML、未动线上、未推 GitHub、未采集真实样本 |
| 规格依据 | `E:\FHES\01_理论\FHES_34项诱发机制_时序验证判据与变异测试_V1_20261209.md` §4/§6 |

---

## 1. 交付文件（工作区）

| 文件 | 用途 |
|---|---|
| `_mechanism_evaluate_gate.js` | 实现本体，UMD 模块 |
| `_mechanism_gate_smoke.js` | 行为冒烟 + 判定矩阵五行 + 输入变异（15 断言） |
| `_mechanism_gate_mutant.js` | **实现层真变异**：8 个 G1–G4 判据 bug 注入（11 断言） |

与上一轮 `classifyTransition` 三件套合计 **6 个模块文件**，均为工作区文件。

---

## 2. 接口

```js
evaluateGate(samples, cfg) → {
  gates: { G1, G2, G3, G4 },
  counts: { total, C, Q, R, N, anchorTotal/C/R, cStrict/cLoose,
            persons, pointsPerPerson, violationCount/Rate, ... },
  verdict: 'supported' | 'directional_hint' | 'criteria_invalid'
         | 'direction_rejected' | 'data_unusable',
  rationale: string
}
```

**输入契约**：`samples = [{K, S, grade:'A'|'B'|'C', personId, result: classifyTransition()}]`。`result.K/S` 必须与 sample 声明一致，否则剔除并计 `invalid_binding`。

**四门禁口径（严格分离，不可混算）**

| 门禁 | 口径 |
|---|---|
| G1 方向性 | **仅 A 级 7 锚点**（S01/02/04/17/20/23/31）：`C≥1 且 C>R`，且锚点样本≥2 |
| G2 时序性 | 全部 C 中**严格先变比例 100%**；用 `edges` 逐点验算 `kEdge<sEdge`，不信 reason 字符串；Q 不计入 C |
| G3 可证伪性 | **全样本**（含 B/C）`R≥1`；`R=0` 判 `criteria_invalid`，不得宣告成立 |
| G4 样本充足 | ≥3 人 × 每人≥3 有效点 × 间隔违规率 ≤1/3；违规样本不计有效点 |

**判定矩阵**（规格 §6 五行全部实现）：全通过→`supported`；G4不足→`directional_hint`；G3失败→`criteria_invalid`；G1失败→`direction_rejected`；间隔违规率高→`data_unusable`。

**隔离**：不读 `COMORBID`（D3① 硬隔离）；`supported` 的 rationale 明写"仅解释，不推处方（A10）"。

---

## 3. 校验结果（全绿）

| 层 | 结果 |
|---|---|
| `node --check` | 通过 |
| 行为冒烟 | **15/15 ALL_PASS**（矩阵五行 + G2 细节 + G1 口径 + 绑定一致性 + 4 输入变异） |
| 实现层真变异 | **11/11 ALL_PASS**（8 个判据 bug 注入全捕获 + 基准回退 3） |

**过程中三处自查纠正（未弱化断言）**：
1. **测试夹具违反输入契约**：`result.S` 恒为 `S01` 而 sample.S 是各锚点，导致 7 条被绑定校验剔除 → 修 S() 工厂让 result.S 跟随锚点（契约本身有效，是正确的防护）。
2. **冗余代码清理**：初版 `byPerson` 累加两次又重算，按字节行锚点替换为单一 `personPoints` 去重映射（185 行，语法通过）。
3. **两个变异算子是假绿**（本次最有价值的发现）：
   - MV6 原改 `g4` 内违规率项 → 被 verdict 层**独立前置闸** `if (violationRate > 阈值)` 短路，改不动 → 改打真正生效的前置闸。
   - MV7 原改 `supported` 条件丢 g3 → 被前置 `else if (g1 && !g3)` 短路，属**等价变异** → 改打真正生效的拦截分支。
   两处均**不是放宽断言**，而是把变异锚点移到真正决定 verdict 的代码；修正后全部捕获。这证明判定矩阵有多道冗余防护，是好事，但变异测试必须打在生效路径上。

---

## 4. 未做（边界）

- ❌ 未嵌入真源 `index.html`/`family.html`（`ee6d45c4`）；未部署、未推 GitHub
- ❌ 未实现采集落点 `specArcPush()`（前置是"补数据"授权）
- ❌ 未采集真实样本；未跑真实 G1–G4；未做四视口视觉复核
- ❌ 未改动 `classifyTransition`（上一轮模块保持原样）

---

## 5. 下一步闸口（需分别授权）

1. 采集落点动码：`finishSpec()` 一处追加 `specArcPush()` + 新历史键
2. 顾问组织 3–5 人 × 3 时点真实样本（业务动作，AI 不可代做）
3. 样本到位后，把真实 `arc` 串起 `classifyTransition → evaluateGate` 跑全量 G1–G4
4. `supported` 后才讨论嵌入真源 / 上新链 / 入库

---
*回执生成：2026-12-09。实现与测试均为工作区独立文件，未触碰任何生产资产。*
