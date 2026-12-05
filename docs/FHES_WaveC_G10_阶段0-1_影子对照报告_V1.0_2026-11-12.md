# FHES · Wave C · G10 阶段 0/1 影子对照报告 V1.0（2026-11-12）

> **上位**：`docs/FHES_WaveC_独立权威对账底稿_V1.0_2026-11-12.md`（§2 G10 阶段 0/1 规格）、`docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md`、`docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md`。
> **授权边界**：主理人 2026-11-12 续轮授权 **D-D 实现轮启动**，本轮落地 **G10 阶段 0/1 只读对照实操**（建议项）。本对照为 **唯一无部署授权点项**：零线上改动，产物只落 `docs/` + 隔离目录 `_work_wavec_shadow/`；**未切部署源**（切部署源属阶段 2，须 D-G 另轮授权）；**本对照 ≠ 部署授权**。
> **铁律**：指纹一律 `md5sum` + `wc -c`（二进制 Buffer）；⛔ 禁跑 `_build.js` CLI / `_sync_all92.js` / `fhes_release_gate.js`；⛔ 禁改 `fhes-data.*.js`；带 hash 外部资产不可变。
> **真根**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（取证时点 2026-11-12）。

---

## ① 执行摘要

| 门禁 | 判据 | 结果 |
|---|---|---|
| **S0′** 漂移登记 | `assemble(src/client,household)` ≠ 真源 ⇒ 记录漂移，判「已登记」不判红 | ✅ PASS（324,098B / 22,596B 已登记） |
| **S1** 字节等价（基准=真源） | 影子产物 md5 == `2935af18…` 且字节相等 | ✅ PASS |
| **S2** 6 副本等价 | 5 对 `cmp -s` 全 OK | ✅ PASS（6 副本全等） |
| **S3** 纯 CRLF | CR=23,620 / LF=23,620 / bareLF=0 | ✅ PASS |
| **S4** 资产闸 | bytes ≤ 1,850,000（实测 1,791,818） | ✅ PASS（余量 58,182B） |
| **S5** 四戳同号 | `V5.0.29` 四处同号、旧戳零残留 | ✅ PASS |
| **S6** 6 锁基线一致 | cp.json:54 / _preflight:23 / _verify:79-82 维持 `e9d8d203…` 绿灯态 | ✅ PASS |
| **S11** 禁跑 CLI | 未执行 `node _build.js` / `runBuild()` | ✅ PASS |
| **S12** 基准裁决前置 | D-I 已裁定「部署真源基准」 | ✅ PASS |

**结论：阶段 0/1 全部适用门禁 PASS；零线上改动、零部署。**

---

## ② S0′ 漂移实证（read-only `require().assemble()`，零写盘复现）

| 对象 | bytes | md5 |
|---|---|---|
| `assemble(src/client, household)` | 1,467,720 | `<TOKEN_REDACTED>` |
| `assemble(src/client, personal)` | 1,441,439 | `<TOKEN_REDACTED>` |
| `assemble(src/consultant, none)` | 935,044 | `<TOKEN_REDACTED>` |
| **部署真源** `publish-client-v412/fhes-workspace.html` | **1,791,818** | `<TOKEN_REDACTED>` |

- 客户端漂移 = 1,791,818 − 1,467,720 = **324,098 B**（household）；另 `fhes-personal.html`（包根）恰等于 `assemble(src/client, personal)` 1,441,439B / `a6051f87…`，实证「旧 `runBuild()` 产物残留于包根 + household 真源随后被单独二进制编辑」的分叉画像，漂移限于 household 链路。
- 顾问端漂移 = 957,640 − 935,044 = **22,596 B**。
- 结论：`src/client` 三段（mtime 均 2026-11-03）**不是当前部署件构建输入**，P2-01 §4「逐字节等价」前提不成立；`src/client/app.js` 与陈旧 `/api/ai` 调用属 11-03 陈旧分叉，不在部署链路（与 PRD R-G9-4 同口径）。

---

## ③ S1–S6 / S11 实测（真盘取证）

**客户端 6 副本**（全部 `<TOKEN_REDACTED>` / 1,791,818 B / CR=23,620 / LF=23,620 / bareLF=0）

| 路径 | md5 | bytes | bareLF |
|---|---|---|---|
| `publish-client-v412/fhes-workspace.html`（真源） | `2935af18…` | 1,791,818 | 0 |
| `publish-client/fhes-workspace.html` | `2935af18…` | 1,791,818 | 0 |
| `fhes-workspace.html` | `2935af18…` | 1,791,818 | 0 |
| `publish-personal/family.html` | `2935af18…` | 1,791,818 | 0 |
| `publish-personal/index.html` | `2935af18…` | 1,791,818 | 0 |
| `web-client/family.html`（stub，绝不作部署源） | `2935af18…` | 1,791,818 | 0 |

- **S2**：5 对 `cmp -s` 全部 OK（6 副本逐字节全等）。
- **S4**：资产闸 1,791,818 ≤ 1,850,000，余量 58,182B。
- **S5**：四戳 `V5.0.29` 位于 `:292` / `:488` / `:500` / `:7443`，四处同号、旧戳零残留。

**顾问端 3 副本**（全部 `<TOKEN_REDACTED>` / 957,640 B，2 对 `cmp -s` 全 OK）
- `publish-consultant/fhes-consultant-platform.html` / `fhes-relay-svc/public/index.html` / `publish-advisor/index.html`。

**S6 6 锁**（绿灯态，G10 阶段 0/1 须保持不变）
- `contract_points.json:54` → `"expectMd5": "<TOKEN_REDACTED>"`
- `_preflight_consultant_src.js:23` → `const ONLINE_MD5 = '<TOKEN_REDACTED>';`
- `_verify_advisor_slot.js:79-82` → ZERO_REG 四元组：`['src/consultant/app.js', 896736, '708acc6c…']` / `['publish-consultant/…html', 957640, 'e9d8d203…']` / `['fhes-relay-svc/public/index.html', 957640, 'e9d8d203…']` / `['contract_points.json', 9834, 'c46c9a53…']`

**S11 禁跑 CLI 审计**：本会话仅 `require('./_build.js').assemble()` 只读对照；未执行 `node _build.js` / `runBuild()` CLI（写盘保护：`_build.js:251 if (require.main === module) runBuild();` 仅在 CLI 入口触发，require 不触发）。

---

## ④ 影子产物说明

- 隔离目录 `_work_wavec_shadow/fhes-workspace.shadow.html` = 部署真源 `publish-client-v412/fhes-workspace.html` 的**逐字节副本**（md5 `2935af18…` 一致）。
- 阶段 0/1 决策为「**以部署真源为唯一影子基准、零改动 `src/client`**」（D-I 已裁定），故阶段 0/1 尚无「保形拼接」实际构建；影子产物即真源本身，用于验证门禁 S1–S6 在隔离环境下可复跑、且真源本身处于绿灯态。
- 阶段 2（切部署源 / 退役 `_sync_all92.js`，须 D-G 另轮授权）才会引入真实拼接产物，届时 S7–S10 针对拼接件补跑。

---

## ⑤ 门禁子集说明（S7–S10 / S12）

| 门禁 | 阶段 0/1 处理 | 理由 |
|---|---|---|
| **S7** sku 契约点 | 递延 | 面向「保形拼接」切分点；阶段 0/1 影子=真源，切分点未变，待阶段 2 拼接时补跑 `fhes_sku_export.js --check` |
| **S8** 预检静态子集 | 递延（不触发线上探针） | `_preflight_local133.js` / `_verify_online_v506.js` 整跑可能触发线上探针 / 整跑发布闸，阶段 0/1 不触发，待阶段 2 切部署源前以纯静态子集跑 |
| **S9** 顶层引用保序 | ✅ PASS（继承） | 影子=真源逐字节副本，`DIS_LIB_RAW` / `GATE_Q` 全局时序与已上线真源一致，无 ESM 化 TDZ 风险 |
| **S10** 语法+变异自检 | 适用项递延 | HTML 非 JS，`node --check` 不适用；变异沙箱针对拼接器退化（换行转 LF → S3 必红），待阶段 2 拼接器落地时补 |
| **S12** 基准裁决前置 | ✅ PASS | D-I 已裁定「部署真源基准」，阶段 1 可启动 |

---

## ⑥ 结论与下一步

- **阶段 0/1 全绿**：漂移已登记（324,098B / 22,596B），门禁 S0′/S1/S2/S3/S4/S5/S6/S11/S12 PASS；产物只落 `docs/` + 隔离目录，**零线上改动、零部署、零云写、零门禁改动**。
- **未切部署源**：阶段 2（切部署源 / 退役 `_sync_all92.js`）须 **D-G 另轮显式授权**，不在本轮范围。
- **G9 仍挂起**：顾问端 `advisor_note` 草稿位动码须待 **N1 凭证迁移轮**（补 `relay_llm_key` 文件兜底 + `/api/ai` 鉴权）闭环后另轮授权。
- **下一步建议**：若主理人授权，可进入阶段 1（保形拼接器设计与最小验证），仍属 G10 阶段 0/1 后续、无部署授权点；阶段 2 切部署源前须先 D-G 授权并完成 S7–S10 补跑。

---

## ⑦ 复现命令（全部只读）

```bash
R="E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
# S0' 漂移（纯函数 require，零写盘）
node -e 'const b=require("./_build.js");const fs=require("fs"),c=require("crypto");const md5=s=>c.createHash("md5").update(Buffer.from(s,"utf8")).digest("hex");for(const t of b.TARGETS){const h=b.assemble(t.dir,t);console.log("assemble("+t.dir+",variant="+(t.variant||"none")+") => bytes="+Buffer.byteLength(h,"utf8")+" md5="+md5(h));}const real=fs.readFileSync("publish-client-v412/fhes-workspace.html");console.log("DEPLOY_SRC => bytes="+real.length+" md5="+c.createHash("md5").update(real).digest("hex"));'
# S1-S6 + S11
for f in publish-client-v412/fhes-workspace.html publish-client/fhes-workspace.html fhes-workspace.html publish-personal/family.html publish-personal/index.html web-client/family.html; do printf '%s %s %s CR=%s LF=%s bareLF=%s\n' "$f" "$(md5sum "$R/$f"|cut -d' ' -f1)" "$(wc -c < "$R/$f")" "$(tr -cd '\r' < "$R/$f"|wc -c)" "$(tr -cd '\n' < "$R/$f"|wc -c)" "$(( $(tr -cd '\n' < "$R/$f"|wc -c) - $(tr -cd '\r' < "$R/$f"|wc -c) ))"; done
SRC="$R/publish-client-v412/fhes-workspace.html"; for f in publish-client/fhes-workspace.html fhes-workspace.html publish-personal/family.html publish-personal/index.html web-client/family.html; do cmp -s "$SRC" "$R/$f" && echo "cmp OK: $f"; done
for f in fhes-relay-svc/public/index.html publish-advisor/index.html; do cmp -s "$R/publish-consultant/fhes-consultant-platform.html" "$R/$f" && echo "cmp OK: $f"; done
sed -n '54p' "$R/contract_points.json"; sed -n '23p' "$R/_preflight_consultant_src.js"; sed -n '79,82p' "$R/_verify_advisor_slot.js"
echo "assets=$(wc -c < "$R/publish-client-v412/fhes-workspace.html") cap=1850000"
grep -n "V5.0.29" "$R/publish-client-v412/fhes-workspace.html" | head -4 | cut -c1-70
md5sum "$R/_work_wavec_shadow/fhes-workspace.shadow.html" "$SRC"
```

> **收尾声明**：本对照 ≠ 实现授权 ≠ 部署授权。G10 阶段 0/1 为唯一无部署授权点项，本轮零代码 / 零门禁 / 零云写 / 零部署；阶段 2 切部署源须 D-G 另轮授权；G9 动码须待 N1 闭环后另轮授权。
