# FHES · Wave C 独立权威对账底稿 V1.0（2026-11-12）

> **上位**：`docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md`（V1.0，续轮已裁定 D-A/D-B/D-I 等口径）、`docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md`（V1.0，重点 §2.2/§2.3/S0′/S1–S12/D-A~D-K/§4.3 门禁子集）、`docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md`（V1.0，PASS）。
> **本底稿性质**：**实现轮前置规格**。严格**只读真根 + 零改动**——零代码、零门禁脚本改动、零云库写、零部署、零真源/副本字节改写。所有坐标以**本轮真码实测**为准（取证时点 2026-11-12，md5sum + wc -c 二进制 Buffer）。
> **交付声明（三重隔离）**：**本底稿 ≠ 实现授权 ≠ 部署授权**。本文供「工程师实现 → QA 变异验证 → 主理人当轮显式授权部署 → 线上取证」SOP 的第一环使用；任何动码、刷锁、重建副本、部署均须主理人**另轮独立显式授权**。
> **铁律**：**代码为权威源**；指纹一律 `md5sum` + `wc -c`（二进制 Buffer），⛔ 禁用 Python 文本模式 `len(s)`；⛔ 禁跑 `_sync_all92.js`、`_build.js`(CLI)、`fhes_release_gate.js`；⛔ 禁改 `fhes-data.*.js`；带 hash 外部资产内容不可变。
> **真根**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（下文相对路径均以此为根）。
> **活文档引用约定**：PRD / 架构稿 / QA 报告为仍在演进的活文档；按 C.7 治理，本底稿**只引「路径 + 版本 + 章节名」，不锁其 md5/字节/行数**。需要其指纹时**当场重取真盘**。本底稿内锁定的 6 副本 / 6 锁 / 真源指纹是**静态真源证据**，按铁律必须落证。
> ⚠️ **G4 销项**：按续轮裁定 **D-A 维持 D-3 销项** + C1「不建独立运营后台」双红线 ⇒ 本底稿**不含 G4 实现**，仅在第 ④ 节列其撤销裁决点。

---

## ① 概述与授权边界

### 1.1 本底稿覆盖两项（G4 销项不写）
- **A. G10 阶段 0/1**：唯一「无部署授权点」的项，零线上改动；产出基线快照 + 漂移实证 + 影子门禁规格 + 验证命令。
- **B. G9 顾问端 `advisor_note` 草稿位**：标注 **N1 凭证迁移轮阻断**；本底稿 G9 段为「设计预研级」，实际动码须待 N1 闭环后另轮授权。

### 1.2 已裁定口径（续轮 AskUserQuestion 全取推荐，落盘于 PRD/架构稿）
| 决策项 | 裁定 | 落点 |
|---|---|---|
| **D-A** G4 是否重立 | **① 维持 D-3 销项**（不实现） | PRD/架构稿 §5 决策项 |
| **D-B** G9 接入端 | **① 顾问端 `advisor_note` 草稿位**（6 锁 + 3 副本） | 架构稿 §2.2 |
| **D-C** relay `/api/ai` 鉴权 | **① 本轮不动**（保持 server.js 指纹、免 3 门禁）→ 随 N1 | 架构稿 D-C |
| **D-D** 是否启动实现轮 | **本轮一律不启动**；建议先 G10（零改动） | 架构稿 D-D |
| **D-I** G10 漂移处置 | **① 以部署真源为唯一影子基准、源码模块化另立**（推荐，零改动） | 架构稿 §2.3.6 / D-I |
| **D-G** G10 阶段 2/3 | **暂不启动**（切部署源 / 退役 `_sync_all92.js`） | V2.0:160 |
| **D-J** G9 LLM_KEY 凭证 | **② `relay_llm_key` 文件兜底**（仿 `loadNotifySecret()`） | 架构稿 D-J / §2.2.3-bis |
| **D-K** `/api/ai` 鉴权 | **① 随 N1 凭证迁移轮统一补** | 架构稿 D-K |

### 1.3 上位文档引用（不锁指纹）
- `docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md` — V1.0，含续轮裁定；三项结论与本底稿一致。
- `docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md` — V1.0；关键章节：§2.2（G9）、§2.3（G10）、S0′/S1–S12、§4.3 门禁子集、D-A~D-K 决策项、R-AI-3/R-13 风险。
- `docs/FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md` — V1.0，PASS（仅只读取证 + 本地隔离子集级，⚠️ ≠ 线上放行 / 部署授权）。

---

## ② G10 阶段 0/1（唯一无部署授权点项 · 零线上改动）

### 2.1 基线快照（真码实测 · 取证时点 2026-11-12）

**客户端 6 副本（全部 `<TOKEN_REDACTED>` / 1,791,818 B / CR=LF=23,620 / bareLF=0）**

| 路径 | md5 | bytes | CR | LF | bareLF |
|---|---|---|---|---|---|
| `publish-client-v412/fhes-workspace.html`（真源） | `<TOKEN_REDACTED>` | 1,791,818 | 23,620 | 23,620 | 0 |
| `publish-client/fhes-workspace.html` | `<TOKEN_REDACTED>` | 1,791,818 | 23,620 | 23,620 | 0 |
| `fhes-workspace.html` | `<TOKEN_REDACTED>` | 1,791,818 | 23,620 | 23,620 | 0 |
| `publish-personal/family.html` | `<TOKEN_REDACTED>` | 1,791,818 | 23,620 | 23,620 | 0 |
| `publish-personal/index.html` | `<TOKEN_REDACTED>` | 1,791,818 | 23,620 | 23,620 | 0 |
| `web-client/family.html`（stub，绝不作部署源） | `<TOKEN_REDACTED>` | 1,791,818 | 23,620 | 23,620 | 0 |

- **四戳**（真源 `publish-client-v412/fhes-workspace.html`）：`:292` `FHES 客户端 V5.0.29`、`:488` `version: 'V5.0.29'`、`:500` `FHES_CHANGELOG='V5.0.29 …'`、`:7443` `version:'V5.0.29'` —— 四处同号、旧戳零残留。
- **资产闸**：`ASSET_CAP = 1,850,000 B`；当前 1,791,818 B；**余量 58,182 B**（断言 S4 上界）。

**顾问端 3 副本（全部 `<TOKEN_REDACTED>` / 957,640 B）**

| 路径 | md5 | bytes |
|---|---|---|
| `publish-consultant/fhes-consultant-platform.html` | `<TOKEN_REDACTED>` | 957,640 |
| `fhes-relay-svc/public/index.html` | `<TOKEN_REDACTED>` | 957,640 |
| `publish-advisor/index.html`（纯静态，绝不作部署源） | `<TOKEN_REDACTED>` | 957,640 |

**6 锁常量（绿灯光态，G10 阶段 0/1 须保持不变）**

| 锁点 | 文件:行 | 真值 |
|---|---|---|
| 副本期望 md5 | `contract_points.json:54` | `"expectMd5": "<TOKEN_REDACTED>"` |
| 线上真品 md5 | `_preflight_consultant_src.js:23` | `const ONLINE_MD5 = '<TOKEN_REDACTED>';` |
| ZERO_REG 自指（4 元组） | `_verify_advisor_slot.js:79-82` | `['src/consultant/app.js', 896736, '<TOKEN_REDACTED>']` / `['publish-consultant/…html', 957640, 'e9d8d203…']` / `['fhes-relay-svc/public/index.html', 957640, 'e9d8d203…']` / `['contract_points.json', 9834, '<TOKEN_REDACTED>']` |

**相关源/索引指纹（供对照）**：`src/consultant/app.js` = `<TOKEN_REDACTED>` / 896,736 B；`contract_points.json` = `<TOKEN_REDACTED>` / 9,834 B；`_preflight_consultant_src.js` = `<TOKEN_REDACTED>` / 4,243 B；`_verify_advisor_slot.js` = `<TOKEN_REDACTED>` / 15,645 B。

### 2.2 324,098B 漂移实证记录（零写盘复现）

> ⚠️ 这是本项最大坑：P2-01 附录 B 基线值为 11-10 旧态（自标「待阶段0填充」），**阶段 0 第一动作必须重取真值**，否则 S1/S5/S6 必红。

**复现命令（纯函数 `require`，不触发 `runBuild()`，零写盘）**
```bash
cd "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
node -e '
const b=require("./_build.js");
const fs=require("fs"),c=require("crypto");
const md5=s=>c.createHash("md5").update(Buffer.from(s,"utf8")).digest("hex");
for(const t of b.TARGETS){
  const h=b.assemble(t.dir,t);
  console.log("assemble("+t.dir+",variant="+(t.variant||"none")+") => bytes="+Buffer.byteLength(h,"utf8")+" md5="+md5(h));
}
const real=fs.readFileSync("publish-client-v412/fhes-workspace.html");
console.log("DEPLOY_SRC => bytes="+real.length+" md5="+c.createHash("md5").update(real).digest("hex"));
'
```

**实测结果（本轮取证）**
| 对象 | bytes | md5 |
|---|---|---|
| `assemble(src/client, household)` | 1,467,720 | `<TOKEN_REDACTED>` |
| `assemble(src/client, personal)` | 1,441,439 | `<TOKEN_REDACTED>` |
| `assemble(src/consultant, none)` | 935,044 | `<TOKEN_REDACTED>` |
| **部署真源** `publish-client-v412/fhes-workspace.html` | **1,791,818** | `<TOKEN_REDACTED>` |

- **客户端漂移** = 1,791,818 − 1,467,720 = **324,098 B**（household）；另 `fhes-personal.html`（包根）恰等于 `assemble(src/client, personal)` 1,441,439 B / `a6051f87…`，实证「旧 `runBuild()` 产物残留于包根 + household 真源随后被单独二进制编辑」的分叉画像，**漂移限于 household 链路**。
- **顾问端漂移** = 957,640 − 935,044 = **22,596 B**。
- **结论**：`src/client` 三段（mtime 均 2026-11-03）**不是当前部署件构建输入**，P2-01 §4「逐字节等价」前提不成立；`src/client/app.js` 与 `src/client/app.js:3763-3776` 陈旧 `/api/ai` 调用均属 **11-03 陈旧分叉**，不在部署链路（PRD R-G9-4 同口径）。

**写盘保护复核（⛔ 禁跑 CLI）**
- `_build.js:236 function runBuild()`、`:244 fs.writeFileSync(outPath, html, 'utf8')`、`TARGETS`（`:15-18`）定义输出 `fhes-workspace.html` / `fhes-personal.html` / `fhes-consultant-platform.html` 三真源。
- `_build.js:251 if (require.main === module) runBuild();` —— 误跑 `node _build.js` 即覆盖 **3 真源**（真实回归）。
- `_build.js:252 module.exports = { assemble, runBuild, DEFAULT_MAX_BYTES, TARGETS }` —— `require()` 调 `assemble` 为纯函数，已实测零写盘。
- ⇒ **S11（新增）**：⛔ 禁跑 `node _build.js` / `runBuild()` CLI；只允许 `require('./_build.js').assemble()` 只读对照。

### 2.3 影子对照门禁脚本规格（S0′ / S1–S12）

**输入 / 基准 / 闸门**
- 输入：隔离目录 `_work_wavec_shadow/` 内「保形拼接」产物（只写隔离目录，不进任何发布链）。
- **唯一比对基准 = 部署真源 `publish-client-v412/fhes-workspace.html`（1,791,818 B / `2935af18…`）**；⛔ 绝不以 `src/client` 三段为基准。
- 放行闸门：S1–S12 全绿 ⇒ 落 `docs/` 影子对照报告；**仍不切部署源**（阶段 2 须另轮授权 D-G）。

**断言表（可执行）**
| # | 断言 | 判据 | 只读命令 |
|---|---|---|---|
| S0′ | 漂移登记 | `assemble(src/client,household)` md5 ≠ 真源 ⇒ 记录漂移 324,098B / 22,596B，**判「基线漂移已登记」不判红** | 见 §2.2 命令 |
| S1 | 字节等价（基准=真源） | `md5sum(shadow) === 2935af18…` 且 `wc -c` 相等 | `md5sum` + `wc -c` + `cmp` |
| S2 | 6 副本等价 | 影子产物可逐字节复制 6 份而不变（模拟，不写 6 目录） | `cmp` 6 次 |
| S3 | 纯 CRLF | `CR=23,620 / LF=23,620 / bareLF=0 / bareCR=0` | `tr -cd` + `wc -c` |
| S4 | 资产闸 | `bytes ≤ 1,850,000`（当前 1,791,818） | `wc -c` |
| S5 | 四戳同号 | `FHES 客户端 V5.0.29` / `FHES_ARCH.version` / `REPORT_BASELINE.version` / `FHES_CHANGELOG` 四处同号、旧戳零残留 | 只读 `grep -n` |
| S6 | 6 锁基线一致 | `cp.json:54` / `_preflight:23` / `_verify:79-82` **保持 `e9d8d203…` 绿灯态不变** | 只读 `sed -n` |
| S7 | sku 契约点 | `fhes_sku_export.js --check <shadow>` ⇒ `sku_fingerprint_md5` PASS（切分点不落 `var FHES_SKU = {` 内部） | `node fhes_sku_export.js --check` |
| S8 | 预检静态子集 | 只读跑 `_preflight_local133.js` / `_verify_online_v506.js` 静态子集（不触发线上探针 / 不整跑发布闸） | `node _preflight_local133.js --dry-run` 等 |
| S9 | 顶层引用保序 | `DIS_LIB_RAW` / `GATE_Q` 仍在同一全局时序（防 ESM 化 TDZ/pageerror） | 只读 `grep -n` |
| S10 | 语法 + 变异自检 | `node --check` 影子脚本；vm 沙箱变异（拼接器退化「换行转 LF」→ 断言 S3 必红） | `node --check` + vm |
| S11 | ⛔ 禁跑 CLI | `node _build.js` / `runBuild()` 未被执行 | 审计调用链 |
| S12 | 基准裁决前置 | D-I 已裁定「部署真源基准」⇒ 阶段 1 可启动 | 裁决记录 |

**精确验证命令清单（可直接复制，全部只读）**
```bash
R="E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
# —— 6 副本 md5/bytes/CRLF ——
for f in publish-client-v412/fhes-workspace.html publish-client/fhes-workspace.html fhes-workspace.html publish-personal/family.html publish-personal/index.html web-client/family.html; do
  printf '%s %s %s CR=%s LF=%s bareLF=%s\n' "$f" "$(md5sum "$R/$f"|cut -d' ' -f1)" "$(wc -c < "$R/$f")" "$(tr -cd '\r' < "$R/$f"|wc -c)" "$(tr -cd '\n' < "$R/$f"|wc -c)" "$(( $(tr -cd '\n' < "$R/$f"|wc -c) - $(tr -cd '\r' < "$R/$f"|wc -c) ))"
done
# —— 6 副本 5 对逐字节全等 ——
SRC="$R/publish-client-v412/fhes-workspace.html"
for f in publish-client/fhes-workspace.html fhes-workspace.html publish-personal/family.html publish-personal/index.html web-client/family.html; do
  cmp -s "$SRC" "$R/$f" && echo "cmp OK: $f"
done
# —— 3 副本 3 对逐字节全等 ——
for f in fhes-relay-svc/public/index.html publish-advisor/index.html; do
  cmp -s "$R/publish-consultant/fhes-consultant-platform.html" "$R/$f" && echo "cmp OK: $f"
done
# —— 6 锁对照（只读） ——
sed -n '54p' "$R/contract_points.json"
sed -n '23p' "$R/_preflight_consultant_src.js"
sed -n '79,82p' "$R/_verify_advisor_slot.js"
# —— 资产闸 / 四戳 ——
echo "assets=$(wc -c < "$R/publish-client-v412/fhes-workspace.html") cap=1850000"
grep -n "V5.0.29" "$R/publish-client-v412/fhes-workspace.html" | head -4 | cut -c1-60
# —— 影子产物对照（S1） ——
md5sum "$R/_work_wavec_shadow/fhes-workspace.shadow.html" "$SRC"
# —— 门禁排除项（绝不纳入） ——
#   _verify_deadcode.js / _check_dom_nesting.js 面向 11-03 陈旧分叉 src/client，纳入会产假红灯
```

### 2.4 阶段 0/1 明确不做（⛔）
| 禁止动作 | 理由 |
|---|---|
| **不切部署源**（`publish-personal/`→6QA9X 等） | 阶段 0/1 产品只落 `docs/` + 隔离目录；切部署源属阶段 2，须 D-G 另轮授权 |
| **不退役 `_sync_all92.js`** | 风险高（V2.0:160），阶段 2/3 暂不启动 |
| **不碰客户端 6 副本 / 6 锁 / 四戳 / 资产闸** | 零线上改动边界（架构稿 §2.3.2 判定标准：「线上改动=进入部署源/副本/门禁常量/云库的写」） |
| ⛔ 禁跑 `_sync_all92.js`、⛔ 禁整跑 `fhes_release_gate.js`（`:14/:20/:58` 无条件 `execSync`，18 契约点含真实云写 + `DELETE fhes_relay_events` 整表删）、⛔ 禁跑 `node _build.js` / `runBuild()` CLI | 见 §2.2 写盘保护 |
| ⛔ 禁改 `fhes-data.*.js`（冻结 `bd0d5f9e…`/353,088B）、⛔ `color:#94A3B8`（用 `var(--color-text-subtle)`）、带 hash 外部资产不可变 | 铁律 |

---

## ③ G9 顾问端 `advisor_note` 草稿位（⚠️ 标注 N1 阻断）

> **本底稿 G9 段为「设计预研级」**：按 D-D/G9 实际动码须待 **N1 凭证迁移轮闭环**后另轮授权。本节的改动清单 / 门禁供「N1 闭环后实现轮」引用，本轮**不执行**。

### 3.1 真码坐标（真值实测）

**`advisor_note` 读写位置（`src/consultant/app.js`）**
| 行 | 用途 |
|---|---|
| `:10401` | 展示：`if(c.advisor_note&&String(c.advisor_note).trim()){h+='<div …>'+escHtml(c.advisor_note)+…}` |
| `:10514` | 编辑：`'<div …><textarea id="advNoteTa" …>'+escHtml(c.advisor_note\|\|'')+'</textarea></div>'` |
| `:10522` | 写回：`if(ta)c.advisor_note=(ta.value\|\|'');` |

**`genCandidateExplanation` 真值**：`src/consultant/app.js` 内 `grep -n "genCandidateExplanation"` **0 命中**；relay 无独立端点，仅有通用 chat 端点 `/api/ai`（`server.js:908-929`）。⇒ **G9 的「候选解释生成」实际落点 = 前端本地组装 prompt → `apiPost('/api/ai',{text:prompt})` → 解析 `{text}` / `{unavailable}`**（架构稿 §2.2.3 契约）。部署真源前端 `/api/ai` 调用 **0 命中**，所谓「前端已有调用」是 `src/client/app.js:3763-3776` 的 11-03 陈旧分叉，绝不可启用。

**6 锁点 + 3 副本路径**（见 §2.1，G9 改 `app.js` 必然触发 6 锁刷新 + 3 副本逐字节重建）
- 3 副本：`publish-consultant/fhes-consultant-platform.html`、`fhes-relay-svc/public/index.html`、`publish-advisor/index.html`（重建时逐字节全等，`_rebuild_cons_p202.js` 链路：`assembleConsultant`→`injectFbin`→CRLF 归一）。⛔ 不用 `publish-advisor/` / `web-client/` 作部署源。

**⚠️ 两 P0 硬前置（未闭合 ⇒ G9 不得动码）**
| 前置 | 真码缺口 | 既有可复用范式 |
|---|---|---|
| **P0-① `LLM_KEY` 注入通道** | `server.js:909` 仅 `process.env.LLM_KEY \|\| ''`；部署工具 `workbuddy_sites_deploy` 无法传 env（`server.js:251` 注释自述），**无文件兜底** ⇒ 线上恒 `{unavailable:true}`，功能不可用 | `server.js:251-260 loadNotifySecret()`：「优先 `process.env.RELAY_NOTIFY_SECRET` → 兜底本地文件 `relay_notify_secret` / `.relay_notify_secret`」；D-J 裁定 `relay_llm_key` 文件兜底 |
| **P0-② `/api/ai` 鉴权** | `server.js:908` `/api/ai` 路由段直接处理，**不在** `:478/:525/:592/:802/:835` 任一鉴权分支（`checkNotifyAuth`/`verifyUserSession`）；且 `server.js:402` 全局 `Access-Control-Allow-Origin: '*'` | 三流底稿 §11.6 R5 同源；建议随 N1 统一补（D-K） |

### 3.2 改动清单（实现轮引用 · 本轮不执行）

| # | 文件 / 动作 | 改动 | 约束 |
|---|---|---|---|
| 1 | `src/consultant/app.js` | ① 新增纯函数 `genCandidateExplanation(metricResult, evidence[])`：本地组装 prompt（不引入模型依赖）→ `apiPost('/api/ai',{text:prompt})` → 解析 `{text}`/`{unavailable}` → 包成契约 `{candidateText, candidateScore, evidence[], sensitive:bool, src:'ai'}`；② 在 `advNoteTa`（`:10514`）旁加「生成候选解释」按钮，结果先落**草稿预览区**（不直接写 `c.advisor_note`）；③ 「采用为草稿」才写 `advisor_note` 并标 `src:'ai'`；④ `sensitive` 为真渲染「参考解读，最终解释权留顾问」 | 纯 CRLF(bareLF=0)；⛔ 禁 `color:#94A3B8`；不新增 `<script src>`、不碰冻结外部资产、不新增模型依赖；**绝不直接改 `c.advisor_note` 定稿**（合规红线） |
| 2 | 6 锁（顺序硬约束） | **先改 `cp.json` → 实时算新 md5/字节 → 再回写 `_verify_advisor_slot.js:82` ZERO_REG 第 4 行**；`_preflight_consultant_src.js:23` 同步刷新；全部 6 常量一次收敛，旧值零残留 | 否则 A23 必红（架构稿 §2.2.3-#2） |
| 3 | 3 副本 | `publish-consultant/` / `fhes-relay-svc/public/` / `publish-advisor/` 重建**逐字节全等** | `_rebuild_cons_p202.js`；⛔ 不用二者作部署源 |
| 4 | relay `server.js`（**条件项 · 随 N1**） | **仅当 N1 闭环补 `LLM_KEY` 文件兜底 + `/api/ai` 鉴权时才改 `:908-929 / :909`** | 改则最小必跑 3 门禁（§3.4）+ `RELAY_VERSION` 戳 + lrDReX 另轮部署授权 |

**门禁脚本（改 `app.js` 时必跑）**：`_preflight_consultant_src.js`（5/5）、`_verify_advisor_slot.js`（24/24 A23 零回归）、B2 回归脚本（`docs/_work_b2_test_rulecfgs.js` / `_work_b2_test_rulelog.js` 防配置链路回归）、3 副本 `cmp` 三对 + `md5sum`+`wc -c`。

### 3.3 变异验证要点（vm 沙箱）
- **降级断言**：`LLM_KEY` 缺失时 `POST /api/ai` 须返回 `{unavailable:true, text:'AI 服务暂未配置'}`，前端 `genCandidateExplanation` 必须走「降级提示」分支、**不写定稿**、不抛未捕获异常。
- **不写定稿断言**：mock `apiPost('/api/ai')` 返回 `{text:'…'}` 时，仅落「草稿预览区」；断言 `c.advisor_note` 定稿值在「采用」按钮点击前**不变**。
- **合规红线断言**：`sensitive` 为真时渲染含「参考解读，最终解释权留顾问」字样；AI 输出**不得**直接定级/诊断。
- **6 锁守恒断言**：构建后 ZERO_REG 四元组 + `cp.json:54` + `_preflight:23` 全部收敛到新值，旧 `e9d8d203…`/旧 `708acc6c…` 零残留；`_verify_advisor_slot.js` A23 全绿。

### 3.4 ⚠️ N1 阻断声明（强制）
> **G9 段待 N1 凭证迁移轮闭环**：两 P0 前置（P0-① `LLM_KEY` 文件兜底、P0-② `/api/ai` 鉴权）未闭合前，**G9 不得动码**。二者会改 `server.js`，触发最小必跑 3 门禁（`_verify_p2_02_acq_relay.js`@8799、`_verify_p1_04_notification.js`@8801/8802、`_verify_relay_cloud.js`@受限）+ `RELAY_VERSION` 版本戳 + **lrDReX 另轮部署授权**，实际成本高于 §2.2.5 估算。本底稿 G9 段为「设计预研级」，**实际动码须待 N1 闭环后另轮授权**（D-D 显式授权实现轮）。

---

## ④ 串行授权点清单（哪些需另轮显式授权）

| 授权点 | 触发 | 须主理人当轮显式授权 |
|---|---|---|
| **D-D 实现轮启动** | 任何 G10 阶段 0/1 实操 / G9 动码 | ✅ 本轮一律不启动；建议先 G10（零改动） |
| **G10 阶段 0/1 实操** | 跑 §2.3 验证命令、产基线快照 / 影子对照报告 | ✅ 仅写 `docs/` + 隔离目录，无部署授权点；但「执行」本身须 D-D 授权 |
| **G10 阶段 2/3（D-G）** | 切部署源 / 退役 `_sync_all92.js` | ⛔ 暂不启动（V2.0:160） |
| **G9 动码（D-B 已定端）** | 改 `app.js` / 刷 6 锁 / 重建 3 副本 | ✅ 须 D-D 授权 + 经 N1 前置闭合 |
| **G9 relay 改动（D-C）** | 补 `LLM_KEY` 兜底 / `/api/ai` 鉴权（随 N1） | ✅ 触发 3 门禁 + lrDReX 部署授权；D-C 裁定「本轮不动」 |
| **N1 凭证迁移轮** | `relay_llm_key` 文件兜底（D-J）+ `/api/ai` 鉴权（D-K） | ✅ 独立轮次，G9 阻断依赖 |
| **D-A 撤销 D-3 重立 G4** | 若重新立项运营级配置中心 | ⛔ 维持 D-3 销项；撤销须单独 SOP |
| **D-E N9 冻结资产文案** | `fhes-rx-shelf.7c4e1a9b3f2d.js:346-347` 折扣文案 | ⛔ 另轮单独决策，绝不并入本波 |
| **D-F 6QA9X 403 恢复** | 网关分享链接状态变化（WaveB §4.2） | ⛔ 本轮不擅自重部署 |

---

## ⑤ 回滚预案要点

| 项 | 回滚要点 |
|---|---|
| **G10 阶段 0/1** | 零线上改动：产物只落 `docs/` + 隔离目录 `_work_wavec_shadow/`；**无线上状态可回滚**。若影子对照全绿后决定不推进阶段 2，直接丢弃隔离目录即可，真源 / 6 副本 / 6 锁 / 四戳 / 资产闸**全程未动**（S6 断言已固化绿灯态）。 |
| **G9 顾问端（N1 闭环后实现轮）** | ① 改 `app.js` 前备份 `src/consultant/app.js`（旧 md5 `708acc6c…`/896,736B）；② 刷锁前备份 `contract_points.json`（旧 `c46c9a53…`/9,834B）、`_preflight_consultant_src.js`（旧 `e6fc435d…`/4,243B）、`_verify_advisor_slot.js`（旧 `9498de39…`/15,645B）的 6 锁常量值；③ 重建 3 副本前备份三份旧件（旧 `e9d8d203…`/957,640B）；④ 若 N1 改 `server.js`，备份 `server.js`（旧 `c10c4a46…`/72,604B）并 `RELAY_VERSION` 回退。回滚 = 还原备份 + 若已部署则 lrDReX 回退部署件 + CDN 穿透逐字节复核旧 md5 全等。 |
| **通用** | 所有回滚均须 `md5sum`+`wc -c` 复核还原件与基线 §2.1 一致；⛔ 不裸 `REVOKE anon` / 不裸改 DDL；`fhes_relay_store` 多集合 KV 总表 RLS 不可单收 `fid_*`；Agent Mail（FREQ=HOURLY）ACTIVE 自动化不得被真实触发。 |

---

> **收尾声明**：**本底稿 ≠ 实现授权 ≠ 部署授权**。本文为 Wave C 实施准备阶段的「独立权威对账底稿」，所有坐标以 2026-11-12 真码实测为准，本轮零代码 / 零门禁 / 零云写 / 零部署。**G9 段为设计预研级，待 N1 凭证迁移轮闭环后另轮授权方能动码**；G10 阶段 0/1 为唯一无部署授权点项，实操仍须 D-D 显式授权。所有实现 / QA / 部署授权点均未启动，等待主理人评审与后续轮次指令。
