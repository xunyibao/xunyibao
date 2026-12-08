# FHES 34 项机制 · specArcPush 采集落点 · 动码回执

| 项 | 值 |
|---|---|
| 日期 | 2026-12-09 00:46 +0800 |
| 授权 | 主理人「先做①，把 specArcPush() 动码采集出来」 |
| 性质 | 真源动码（已嵌入 4 份 HTML）；**未部署、未推 GitHub、未采真实样本** |
| 上位文档 | `E:\FHES\01_理论\FHES_34项诱发机制_纵向数据补齐方案_V1_20261209.md` §3.2 |
| 备份 | `_bak_specarc_20261209_004237`（relay/personal 各 index+family，md5 全等，可整目录回滚） |

---

## 1. 指纹变更

| 文件 | 覆盖前 | 覆盖后 | 体积 |
|---|---|---|---|
| `_publish_relay_oldcloud_export/index.html` | `ee6d45c4` | **`1d07f6b9`** | 1,927,597 B |
| `_publish_relay_oldcloud_export/family.html` | `ee6d45c4` | **`1d07f6b9`** | 1,927,597 B |
| `publish-personal/index.html` | `3adf3488` | **`ec651ffc`** | 1,927,549 B |
| `publish-personal/family.html` | `3adf3488` | **`ec651ffc`** | 1,927,549 B |

relay 与 personal 仅新云 key 固有差异（48 B）；CRLF 25453 行保真，diff **+66 / −0，2 hunks**。

## 2. 动码内容（仅此一处挂载 + 3 个函数）

**新增函数**（插入 `memberSpec` 之后）：
- `specArcKey(mid)` → `PREFIX+'u_'+u.id+'_spec_arc_'+mid`（沿用 specKey 命名风格）
- `specArcLoad(mid)` → try/catch 读数组，非数组回落 `[]`
- `specArcPush(mid,sid)` → 采集一条 severity 时点快照

**快照字段**（对齐 `classifyTransition()` 输入契约）：
| 字段 | 来源 | 口径 |
|---|---|---|
| `ts` | `Date.now()` | 同日合并保留当日首次 ts 作时点锚 |
| `sid` | 触发专项 | 原样 |
| `sev` | `S_BY_ID` 全 34 键 + `specSeverity(mid,sid)` | 映射成 S01–S34；缺失不填 0 |
| `weak.gate` | `gateHistory(fid)` 最近条 `dims` | `{shi:score,…}` |
| `weak.imbalanced` | 同上 `dims.score<50` | 沿用 `gateScore` 既有低分口径 |
| `weak.top2` | 同上 `top2` | 低分两维 |
| `layer` | `layerScore(mid)` | `{scores,imbalanced}` |
| `src` | `quizState.phase` 原样 | 不臆造 post |

**挂载点**：`finishSpec()` 内 `save(k,spec)` 之后 `try{specArcPush(mid,sid)}catch(e){}`，失败静默不阻断专项完成。

**两处实现决策（动码中自查纠正，非弱化断言）**：
1. `src` 原计划写 `pre/post`，但 `finishSpec` 只处理前置专项、`phase` 实为 `core`/完整问卷——改为原样记录 `phase`，无 phase 回落 `pre`。
2. 40 条上限冲突：`finishSpec` 每完成一个专项即触发，34 项同日会挤爆上限、早期快照被冲掉 → 采用**同日合并**（同日刷新数据字段、累积 sev、保留首次 ts；跨日才新增），使相邻间隔真实反映 28 天时点，不制造同日零间隔假点。
3. 冒烟发现 `last.ts=ts` 刷新会让间隔漂移 1 小时（27天23h），已改为保留当日首次 ts 并从备份整目录重做，非放宽断言。

## 3. 校验（全绿）

| 闸口 | 结果 |
|---|---|
| 静态回归 4/4 | CRLF 纯、diff +66/−0/2 hunks、医疗词 0、`finishSpec` 除调用行外逐字节、17 个引擎/计分函数逐字节、`node --check` 6/6 |
| 标记落地 | `specArcKey/specArcLoad/specArcPush` 各 1、调用 1、`data-mechanism:specarc` 2（函数+调用注释） |
| 行为冒烟 | **17/17**：ts/sid/src/sev(S码映射)/weak.gate/imbalanced/top2/layer 全字段、同日合并、跨日新增、失败降级、40 截断、与 `classifyTransition` 串联判 C |
| 实现层真变异 | **4/4 捕获 + 基准回退绿**：MV1 S码映射失效、MV2 失衡阈值失效、MV3 同日合并失效、MV4 截断失效 |
| 四包回归 | 路径 1-3 21/21、P1 24/24、BCD 24/24、包 A 12/12 |
| 既有模块 | LLM 25/25、classify 22/22、gate 15/15 |

## 4. 明确不动（逐字节）

- 12 个解锁引擎函数体 + `specSeverity`/`gateScore`/`layerScore`/`liugenScore`（共 17 个）逐字节一致
- 题库、计分、存档既有语义、`saveCalls`（采集写是新增的独立键，不改任何既有写档）
- relay `server.js`、云服务、老链（6QA9X）、顾问端（新云 `xunyibao-test`）
- 包 A 导航、包 BCD 弹窗、路径 1-3、P1 角色卡、LLM 聊天全部既有成果

## 5. 闸口与后续

**当前**：线上仍为 LLM 版 `ee6d45c4`，本次动码未部署。

**待授权**（逐项）：
1. 上新链（部署 `_publish_relay_oldcloud_export`，参数同前：appId `wbapp_lrDReXkYidh0zgWetbmYVG` / domainPrefix `xunyibao-advisor-workbench`）→ 线上逐字节取证
2. 顾问组织 3–5 人 × 3 时点 × 28 天真实样本（业务动作，AI 无法代做）
3. 样本到位后串联 `specArcLoad` → `classifyTransition` → `evaluateGate` 跑真实 G1–G4
4. 通过后才谈推 GitHub / 报告呈现层

**边界**：采集字段均为体系内「体感信号/severity/时点」术语，非病因病机；raw 分不进客户视图；`COMORBID` 不进任何判据（D3①）；不推处方（A10）。

---
*回执生成：2026-12-09 00:46 +0800。取证自真源逐字实读，两层变异零假绿口径。*
