# 主数据管理与 SKU 导出（V1.0 · 实施定稿 · 已归档）

> **文档编号**：XYG-FW-P106
> **版本**：V1.0　**日期**：2026-11-05　**状态**：✅ 实施定稿（代码已落·首份指纹基线已产出·已接入 P2-03 闸口）
> **归属**：深圳市询祐阁管理顾问有限公司
> **上位文档**：《FHES 框架补齐任务书 V1.0》P1-06、《后续 8 方案上线就绪度评估与落地设计 V1.0》（XYG-FW-ASMT-01 §4.5）
> **配套文档**：《文档代码对账规范与发布闸口 V1.0》（P2-03·消费本方案指纹作对账基线）
> **主送**：架构 / 工程 / QA
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 一句话结论

以 **`FHES_SKU`（48 项）为唯一事实源**，已构建 `fhes_sku_export.js`：导出 **JSON/CSV** + 附 **MD5 指纹 + 四戳版本 + 导出时间**，生成**版本快照**落 `sku_snapshots/`，并产出 `fhes_sku_fingerprint.json` 供 **P2-03 闸口比对**。⛔ 导出**只读派生**，不回写真源、不建后台、不做 SKU 编辑 UI。✅ 首份指纹 `<TOKEN_REDACTED>`（V5.0.25 / 48 项）已产出并接入 P2-03 `contract_points.json` 作为对账基线。

> ⚠️ 本方案是 P2-03 对账基线的**数据供给方**：先有指纹，P2-03 才能比对。二者为第一梯队首批、互为基线。

---

## 1. 背景与现状

### 1.1 缺口出处

| # | 缺口 | 出处 | 标注 |
|---|---|---|---|
| G1 | 导出/MD5 函数缺失（`exportSku/downloadSku/导出SKU` 命中=0） | XYG-FW-ASMT-01 §4.5.1 | 已实测 |
| G2 | 主数据无外部版本快照（改代码即变，无快照） | 工程实践 | 已实测 |
| G3 | 缺文档↔代码主数据对账基线（呼应 P2-03） | ASMT-01 §4.5.3 | 已实测 |

### 1.2 现状证据

| # | 事项 | 现状 | 出处 | 标注 |
|---|---|---|---|---|
| E1 | `FHES_SKU` 主数据 | 48 项，产品库/专项 SKU 体系完备（命中 9+） | 客户端真源 | 已实测 |
| E2 | 云端 DB | `fhesCloud()` 已接通，可作版本库存储 | 客户端 @22717 | 已实测 |
| E3 | 四副本一致性 | 真源=包根=`publish-client/`=`1,746,168B` | 实测 | 已实测 |
| E4 | 版本戳 | 四戳纯版本串（当前 **V5.0.25**），由 `_preflight_local133.js` 校验 | 实测 | 已实测 |

---

## 2. 目标与范围

### 2.1 目标（本期可验收）

| # | 目标 | 验收口径 |
|---|---|---|
| O1 | 导出脚本 `fhes_sku_export.js` | 读真源 `FHES_SKU` → 输出 JSON + CSV，不报错 |
| O2 | 附 MD5 指纹 + 版本 + 导出时间 | JSON 含 `md5/version/exportedAt/count`；md5 对规范化 JSON 计算 |
| O3 | 版本快照落 `sku_snapshots/` | 文件名含 `V5.0.25_<md5前8>.json`；可归档回溯 |
| O4 | 产出指纹文件供 P2-03 比对 | `fhes_sku_fingerprint.json` 被 `contract_points.json` 登记 |
| O5 | 导出时机 | 真源稳定后、发布前跑；随四副本同步完成 |

### 2.2 明确不做（刻意不做项）

| # | 不做项 | 理由 |
|---|---|---|
| N1 | 回写真源 | `FHES_SKU` 唯一事实源，导出只读派生 |
| N2 | 建管理后台 | 归 P1-02 运营后台 |
| N3 | SKU 编辑 UI | 本期只导出，不编辑 |
| N4 | 改动 `FHES_SKU` 结构 | 仅读取；结构变更归数据治理轮 |

---

## 3. 设计正文

### 3.1 事实源契约

- `FHES_SKU` 为唯一事实源；导出工具**只读取**，不修改、不新增字段。
- 导出在四副本同步完成、minify 重生后跑（保证读到的真源即线上事实源）。

### 3.2 导出格式与指纹

**JSON schema**：

```json
{
  "version": "V5.0.25",
  "exportedAt": "2026-11-05T00:00:00+08:00",
  "md5": "<对规范化 JSON 的 md5>",
  "count": 48,
  "skus": [
    { "id": "B01", "name": "...", "cat": "...", "price": "...", "...": "..." }
  ]
}
```

- **规范化**：key 按字典序排序后序列化，确保同数据同 md5（与字段顺序无关）。
- **md5 计算**：对规范化 JSON 字符串做 md5（二进制安全，避免中文 3B/字误差）。
- **CSV**：`id,name,cat,price,...` 扁平表，供人工核对。

### 3.3 快照与对账

- 快照路径：`sku_snapshots/FHES_SKU_V5.0.25_<md5前8>.json`（每次导出产生新快照，天然版本历史）。
- 指纹文件：`fhes_sku_fingerprint.json`（当前版本 + md5），供 P2-03 门禁读取。
- **P2-03 对接**：在 `contract_points.json` 登记 `sku_fingerprint_md5`（`type: md5Match`，`target: fhes_sku_fingerprint.json`，`expect: current`）——每次发布前比对"当前导出指纹"与"闸口登记的当前指纹"，不一致即红灯（说明主数据被改但未重新导出/登记）。

### 3.4 与四副本 / 发布的关系

- 导出在四副本 `cp -p` 同步、且 `family.html` 经 `_minify_css_only.js` 重生之后跑。
- 快照随发布归档；版本号随四戳版本递增。
- 资产闸不受影响（导出物在 `sku_snapshots/`，不计入 `family.html` 体积）。

---

## 4. 实施步骤（工程师用）

1. 写 `fhes_sku_export.js`：从真源抽取 `FHES_SKU`（函数体抽取，保字节一致）→ 规范化 → 算 md5 → 写 JSON/CSV/指纹。
2. 首次运行产出 `sku_snapshots/FHES_SKU_V5.0.25_<md5>.json` + `fhes_sku_fingerprint.json`。
3. 在 `contract_points.json` 登记 `sku_fingerprint_md5`（先变异证非假绿）。
4. 接 `fhes_release_gate.js`：发布前自动重跑导出并比对指纹。
5. QA：变异测试（改 `FHES_SKU` 一项→导出 md5 变→P2-03 红灯），证非假绿。

---

## 附录 A. 证据索引

| 证据 | 文件 @行 | 说明 |
|---|---|---|
| `FHES_SKU` 主数据 | 客户端真源（命中 9+） | 48 项事实源 |
| 云端 DB 基座 | 客户端 @22717 `fhesCloud().database.from(...)` | 可作版本库 |
| 四副本一致 | 真源=包根=`publish-client/`=1,746,168B | 导出读真源即线上事实 |
| 版本戳 | `_preflight_local133.js` 校验 | 当前 V5.0.25 |
| 导出函数缺失 | `exportSku/downloadSku/导出SKU`=0 | G1 实证 |

> **本文档状态**：✅ 实施定稿（2026-11-05）。`fhes_sku_export.js` 已落地，首份指纹 `<TOKEN_REDACTED>`（V5.0.25 / 48 项）已产出，并登记入 P2-03 `contract_points.json` 作为对账基线。
