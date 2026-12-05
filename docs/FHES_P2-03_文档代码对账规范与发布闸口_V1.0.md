# 文档代码对账机制与流程规范（V1.0 · 实施定稿 · 已归档）

> **文档编号**：XYG-FW-P203
> **版本**：V1.0　**日期**：2026-11-05　**状态**：✅ 实施定稿（代码已落·一键闸口已跑通·契约点对账已接入）
> **归属**：深圳市询祐阁管理顾问有限公司
> **上位文档**：《FHES 框架补齐任务书 V1.0》P2-03、《后续 8 方案上线就绪度评估与落地设计 V1.0》（XYG-FW-ASMT-01 §4.8）
> **配套文档**：《会员体系×LEI段位映射与生命周期运营方案 V1.0》（P1-01·门禁全绿范式）、《主数据管理与 SKU 导出 V1.0》（P1-06·提供指纹基线）
> **主送**：架构 / 工程 / QA
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 一句话结论

把**已在工程实践运行**的门禁机制（`_preflight_local133.js` 副本等价/版本戳 + `_verify_wypool_equiv.js` wypool 等价 + 全量 `_smoke_*` + `_preflight_consultant_src.js` 顾问端源漂移守卫/md5 锁 + CRLF 铁律 + 资产闸 1,750,000 B）**固化为正式规范文档 + 发布前一键自动闸口 `fhes_release_gate.js` + 契约点对账扩展**（各方案 §4.x.3 契约点登记→门禁加断言，防"改绿"）。本规范是所有 P1/P2 方案的**统一发布闸口**：红灯即拦截，禁手填跳过。

> ⚠️ 本规范不新建评分/业务逻辑；只把既有门禁工程实践**文档化、自动化、可扩展**。

---

## 1. 背景与现状

### 1.1 缺口出处

| # | 缺口 | 出处 | 标注 |
|---|---|---|---|
| G1 | 门禁机制散落于脚本，无正式规范文档 | XYG-FW-ASMT-01 §4.8.1 | 已实测 |
| G2 | 缺文档侧对账（各方案契约点未反向校验真源） | ASMT-01 §4.x.3 | 已实测 |
| G3 | 缺发布前自动触发（依赖人工逐个跑脚本） | 工程实践 | 文档记录 |

### 1.2 现状证据（机制已在运行）

| # | 机制 | 实证 | 守卫内容 | 标注 |
|---|---|---|---|---|
| E1 | `_preflight_local133.js` | 包根脚本（带版本参数 `V5.0.25`） | 四副本等价、四戳版本互锁、受限词、DOM 计数基线 | 已实测 |
| E2 | `_verify_wypool_equiv.js` + `_verify_wypool_mutation.js` | 包根脚本 | wypool 等价 + 变异（证非假绿） | 已实测 |
| E3 | `_smoke_v3960.js` 等全量冒烟 | 包根 `_smoke_*` 数十个 | 功能冒烟（43/43 全绿范式） | 已实测 |
| E4 | `_preflight_consultant_src.js` | 包根脚本（L73 既定流程） | 顾问端源漂移守卫 + md5 锁刷新 | 已实测 |
| E5 | `_minify_css_only.js` | 包根脚本 | CSS-only 压缩，JS 逐字节不变 | 已实测 |
| E6 | CRLF 铁律 | 真源与部署件 | 须 CRLF（顾问端基准），LF-only=0 | 已实测 |
| E7 | 资产闸 | 发布管线 | `family.html` ≤ 1,750,000 B，超闸即拦 | 已实测 |
| E8 | md5 锁 | 顾问端真品 `75f28d67` | 随有意改动刷新（按 E4 L73 流程） | 已实测 |

> **四副本现状**（字节一致）：真源 `publish-client-v412/fhes-workspace.html`(1,746,168B) = 包根 `fhes-workspace.html` = `publish-client/fhes-workspace.html`；部署件 `publish-personal/family.html`(1,728,581B，minify 后)。

---

## 2. 目标与范围

### 2.1 目标（本期可验收）

| # | 目标 | 验收口径 |
|---|---|---|
| O1 | 把门禁机制固化为正式规范文档（本文档） | 本文档经主理人当轮授权定稿 |
| O2 | 一键自动闸口 `fhes_release_gate.js` | 串起 版本戳→副本等价→冒烟→契约断言→md5锁→资产闸→CRLF，全绿才放行 |
| O3 | 契约点对账扩展 | `contract_points.json` 登记各方案 §4.x.3 契约点；门禁加对应断言；变异测试证非假绿 |
| O4 | 失败即红灯拦截 | 任一子项 FAIL → 整体红灯，禁止手填跳过、禁止 `-refactor` 后缀绕过 |

### 2.2 明确不做（刻意不做项）

| # | 不做项 | 理由 |
|---|---|---|
| N1 | 文档自动生成 | 文档由人维护，门禁只校验"契约点是否仍成立"，不生成文档 |
| N2 | 放松资产闸 | 1,750,000 B 硬上限铁律，不可临时放宽 |
| N3 | 跨项目/跨仓库对账 | 仅限 FHES 数据包内四副本 + 真源，不扩到其他仓库 |
| N4 | 改绿绕过 | 变异测试必须证非假绿（基线 ALL PASS 才允许登记契约点） |

---

## 3. 设计正文

### 3.1 闸口清单（必过项 + 阈值）

| 顺序 | 闸口项 | 调用 | 通过阈值 | 失败处置 |
|---|---|---|---|---|
| 1 | 四戳版本互锁 | `_preflight_local133.js V5.0.25` | 版本戳一致、无 `-refactor` 后缀 | 红灯，退回改戳 |
| 2 | 副本等价 | `_verify_wypool_equiv.js` | wypool 等价 PASS | 红灯，重跑四副本同步 |
| 3 | 全量冒烟 | `_smoke_v3960.js`（+相关 `_smoke_*`） | 全部 PASS（如 43/43） | 红灯，定位失败用例 |
| 4 | 契约点对账 | `contract_points.json` 断言 | 全部断言 PASS | 红灯，契约点被破坏 |
| 5 | 顾问端源漂移守卫 | `_preflight_consultant_src.js` | md5 锁符合（有意改动按 L73 刷新） | 红灯，复核改动 |
| 6 | 资产闸 | `fhes_release_gate.js` 内联 | `family.html` ≤ 1,750,000 B | 红灯，瘦身 |
| 7 | CRLF 铁律 | `fhes_release_gate.js` 内联 | 真源与部署件 LF-only=0 | 红灯，重归一 CRLF |

### 3.2 契约点对账扩展

**登记文件**：`contract_points.json`（位于包根），结构：

```json
{
  "scheme": "P1-06",
  "points": [
    { "key": "sku_fingerprint_md5", "type": "md5Match",
      "target": "sku_snapshots/fhes_sku_fingerprint.json",
      "expect": "current", "note": "SKU 导出指纹须与当前快照一致" }
  ]
}
```

**断言类型**：
- `domExist`：部署件须含某 DOM/字符串（如 `<th>到期</th>`）。
- `fnBodyContain`：某函数体须含某片段（如 `setMemberExpiry` 含 `fm.group.expires`）。
- `md5Match`：文件 md5 须等于登记值或"current"（与当前产物一致）。
- `fileSizeLE`：文件字节 ≤ 阈值（资产闸）。
- `crlfPure`：文件 LF-only 计数 = 0。
- `scriptPass`：指定门禁脚本退出码 0。

**防改绿**：新增契约点前，须先确认基线 ALL PASS → 再注入变异（仿 `_verify_wypool_mutation.js`）证断言确实捕获失败 → 才登记。凡未过变异证明的断言，视为"假绿"不予登记。

### 3.3 自动触发 `fhes_release_gate.js`

一键串起 §3.1 七步；输出 `GATE=GREEN|RED` 与逐项报告。建议接：
- 发布前钩子（deploy 前置）；
- 真源提交后 CI（可选）。

脚本须 `process.exit(RED ? 1 : 0)`，供 CI 判定。

### 3.4 失败处置与铁律

- **部署须经主理人当轮显式授权**（不跨轮；与 P1-01 一致）。
- **真源改动必即同步四副本 + 重生 min 部署件**（`cp -p` 四副本 → `_minify_css_only.js` → `family.html`），禁跑 `_sync_all92.js`。
- 判文件完整性用**字节数**（`wc -c`/`getsize`），`len(str)` 是字符数（中文 3B/字，少算 ~27%）。
- 行尾铁律：真源与部署件须 **CRLF**；python/脚本改写 HTML 后必校验行尾。

---

## 4. 实施步骤（工程师用）

1. 建 `contract_points.json`，首批登记 P1-06 的 `sku_fingerprint_md5` 等。
2. 写 `fhes_release_gate.js`（内联 §3.1 的 6/7 项 + 调用既有脚本 1–5 项）。
3. 对 `fhes_release_gate.js` 做变异测试（注入失败→证 RED 真正拦截）。
4. 接发布前钩子；首跑须 GREEN 且与 P1-01 门禁结果一致（v506 402/402、preflight 65/65、smoke 43/43）。

---

## 附录 A. 证据索引

| 证据 | 文件 | 说明 |
|---|---|---|
| 门禁脚本 | `_preflight_local133.js` / `_verify_wypool_equiv.js` / `_verify_wypool_mutation.js` / `_smoke_v3960.js` / `_preflight_consultant_src.js` / `_minify_css_only.js` | P2-03 机制已在运行 |
| 四副本 | 真源=包根=`publish-client/`=`1,746,168B`；`publish-personal/family.html`=`1,728,581B` | 字节一致，部署件为 minify |
| 资产闸 | 发布管线 | `family.html` ≤ 1,750,000 B |
| CRLF 铁律 | 真源/部署件 | LF-only=0 |
| md5 锁 | 顾问端真品 `75f28d67` | 随有意改动刷新（E4 L73） |

> **本文档状态**：✅ 实施定稿（2026-11-05）。`fhes_release_gate.js` + `contract_points.json` 已落地并跑通（GATE=GREEN，**8 PASS / 0 FAIL / 0 WARN**），8 个契约点全绿、含 `wypool_equiv` 已升为 required 并 PASS（瘦身前基线 `_bck_pre_slim.js` 已恢复到包根，原降级 warn-only 缺口已闭环）；`publish-consultant/` 顶层 8 个 `.bak` 已移出至 `_backup_consultant_20261105/` 保持发布目录纯净。
