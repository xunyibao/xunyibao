# FHES 34 项 × X/Y/Z 全格位关联 · Excel 与模型云落地本地验收回执

- 日期：2026-12-23（03:0x）　编制：星衡　性质：**本地实施验收（未部署上线，线上指纹零改）**
- 主理人指令：「授权好了，接着动 Excel 和模型」
- 依据底稿：`FHES_34项异常特征_XYZ三轴全覆盖关联分析_20261223.md`（§三主表 / §五折算表 / §6.1 / §6.2 / §七.3 / §八接口清单）
- 取证源：线上 CLI `d4d3a5d3` / 2,513,190 B（`CH_MODEL_RULES_SEED` 34 条、`GATE_DIMS`、`LIUGEN_MAP`、`HUNPO_34_MAP`、`HUNPO_CHAIN_MAP`、`CHAIN6`、`QW_TO_SPEC_TRUTH`）；34 项逐行与定稿底稿 §三主表交叉核对 **0 差异**

---

## 一、两份落地成果

| 层 | 对象 | 改动 | 指纹 |
|---|---|---|---|
| Excel | `FHES_三视角立方体_角度字段题目总表_V1.5_2026-12-23.xlsx` | 以 V1.4 为基线字节复制，**仅新增 1 个 sheet**`99_34项XYZ全格位关联`（34 行 × 18 列，每行 1 S 码，列含 X/Y/Z 三轴落点真源＋等级＋证据口径＋是否进评分＋归属判定）；既有 **44 sheet 逐单元格全等** | 45 sheet（原 44 + 新 1） |
| 模型云 | `fhes-model-svc/xyzmap.js`（新增只读口径常量） | `XYZMAP/1.0`：`X_WORD_TO_GATE`（18 词→六维键＋依据）、`X_WORD_FLAT`、`X_FOLD_RESULT`（7→26 唯一项，六维计次 qi11/xing8/shen7/shi3/chang3/kong3）、`S28_LIUGEN_CANDIDATE`、`Z8_CARRIER`（8 条承载分工）、`QW_EXPLAIN_SUPPLEMENT`（20 项解释补充候选）、`COVERAGE`（102/102） | `a98b7049` / 6,311 B / 纯 CRLF 130-0-0 |
| 模型云 | `fhes-model-svc/server.js` | 两处最小锚点补丁：① `require('./xyzmap')` 挂载（行尾加 1 行）；② `/v1/model/version` 增 `xyzmapVersion:xyzmap.VERSION,xyzmapLoaded:!!xyzmap.X_WORD_TO_GATE` | `1fc7656a` → `265771a0` / 36,675 B / 纯 CRLF 598-0-0 |
| 模型云 | `fhes-model-svc/model-manifest.json` | 增 `"xyzmapVer": "XYZMAP/1.0"`（纯 LF 保持原风格） | `5e6af811` → `2f13426b` / 336 B |

**零改件（逐字节全等）**：`actions.js d08af67a`、`kernel.js 5ae90138`、`prompts.js 88a46266`、`concepts.js 24f45e9b`、`surveys.json`、`rag/`；`CH_MODEL_RULES_SEED` / `LIUGEN_MAP` / `HUNPO_34_MAP` / `QW_TO_SPEC_TRUTH` 一行不动；评分内核与算法零改。

---

## 二、口径边界（守铁律）

- **算法不动**：新增 `xyzmap.js` 为纯只读证据归集/解释口径字典，不进评分主链、不进 seed、不改 GATE/六主链/三套六指数权重。
- **A1/A2/A3 沿用零推翻**：C 级 8 条 X 轴留白、layer 22 值、sevenPou 4/34 均不改；S28 仅登记六根补测候选（参照 S19 `ear:p1`/`mind:p1`）待主理人确认，不进 `LIUGEN_MAP`。
- **Z8 明确「不用补十维」**：S11/S13/S16/S17/S18/S19/S31/S34 由关系链/六链/X+Y 承接，登记于 `Z8_CARRIER`，硬塞会破坏 Z 轴定义。
- **QW 20 项仅解释补充候选**：不改进数评分权重。
- **Q5 两套独立**：Y 轴六根（能力）与身心觉察（显化）不混算；不对客展示体系坐标名。
- 免责尾句逐字「仅为生活方式自我观察参考，不构成医学或心理诊断。」；红线词 0。

---

## 三、验收清单（全绿）

| 项 | 结果 |
|---|---|
| 34 项逐行与底稿 §三主表交叉核对 | 0 差异；34/34 连续、18 个 3/3、16 个 2/3、0 个 0/3 |
| Excel 既有 44 sheet 逐单元格全等 | 差异 `[]`；新增 sheet 34/34、红线词 0、免责逐字 |
| 模型云行尾零漂移 | server.js 纯 CRLF 597→598、裸LF 0/裸CR 0；xyzmap.js 纯 CRLF 130-0-0 |
| `node --check` 语法 | server.js / xyzmap.js 均 OK |
| `xyzmap.js` 模块加载 | `XYZMAP/1.0`；18 词、折算唯一 26 项、S28、Z8 8 条、QW 20 项、COVERAGE 102/102 |
| `/v1/model/version` 真运行回显（本地临时端口 + `x-fhes-model-key`） | HTTP 200；`xyzmapVersion:XYZMAP/1.0`、`xyzmapLoaded:true`；`conceptVersion:CONCEPT/1.0`、`actionsVersion:ACT/1.1`、`algo:FHES_SIX_SYSTEM/v1`、`ragVersion:RAG/1.0` |
| 变异反证（改坏 `xyzmapVersion` 回显） | 回显变 `MUTANT_BROKEN`，断言捕获真实失败 `true`（非假绿）；变异副本已清理 |
| 逆向重放逐字节回基线 | server.js → `1fc7656a`、manifest → `5e6af811`，与 `.xyzmap_baseline_20261223/` 全等 |
| 红线词 / 免责逐字 | 红线词 0；免责逐字一致 |
| 线上指纹零改 | CLI `d4d3a5d3` 等现行线上态未触碰 |

---

## 四、回退点与部署状态

- 回退点：`.xyzmap_baseline_20261223/`（`server.js`=`1fc7656a`、`model-manifest.json`=`5e6af811`，逐字节等于改前态）；删 `xyzmap.js` + 还原两文件即全回退。
- **部署状态：本次仅本地落地与验收，未部署上线**。模型云线上仍 `server.js 1fc7656a` / manifest `5e6af811`（无 xyzmap）；CLI/ADV/relay 线上指纹全不变。上线部署须主理人单独显式授权（届时按模型云独立应用整目录部署 + `/v1/model/version` 线上两轮 cmp 取证）。
