# FHES B2 · `ruleCfgSummary` 可读性增强 实施对账底稿 V1.0

- 日期：2026-11-10
- 范围：顾问端 lrDReX（advisor-workbench）单端；**零客户端改动**
- 授权：主理人本轮「需 B2 ruleCfgSummary 可读性增强 → 须单独授权 + 顾问端 lrDReX redeploy（会刷新 consultant_md5_lock）」
- 状态：**已闭环** —— 本地改造 + 重建 + 3 副本同步 + 门禁全绿 + 功能验证全绿 + 主理人当轮授权 redeploy + CDN 穿透取证 MATCH=YES + `/api/*` 复核 + 发布闸复跑 GREEN（2026-11-10）

---

## 1. 需求与定性

B2（P0-02 配置中心 RULE_LOG 留痕）在真源基线 `src/consultant/app.js`（`00d0b1a8`）**本已接通**（见 `docs/_work_b2_impl_V1.0.md`、`_work_b2_test_rulelog.js` 12/12 PASS）。

本次增强针对的是**留痕可读性缺陷**，非「接通」：

| 缺陷 | 基线实现 | 后果 |
|---|---|---|
| `algoDiff(a,b)` 恒返回空 | 对整体对象做 `String(a)===String(b)`；权重分支取 `a[x]/b[x]`（错层级，恒 undefined） | 全局写 `RULE_LOG.to` 恒为「无变化」 |
| `from` 为占位串 | `from:'FHES_ALGO_CFG(旧)'` / `from:key+'(旧)'` | 无法看出改了什么 |

增强目标：`from`/`to` 呈现字段级可读「键: 旧 → 新」摘要。

---

## 2. 关键决策：只移植最小增量，不拉取发散副本

| 项 | 结论 |
|---|---|
| 发散副本 `_bak_swap_p202/src/consultant/app.js`（`c225ef11`） | **不整体拉取**。其 RULE_LOG 区行号 ~9024–9110，与真源 ~9663–10021 结构性错位，且携带 rolecodes / R-CONS-VISIT 巡访 / 云端产品主数据 / fid 归户等未授权特性；整体拉回会击穿 `consultant_md5_lock` 并触发非本轮范围的顾问端 redeploy。 |
| 移植方式 | 从该副本**只抽取** `ruleCfgSummary(cfg)` 函数体（9026–9041，仅依赖 `ALGO_DEF` + `ALGO_W_KEYS`），再在**真源真实函数结构**上重锚 5 处接线编辑。 |
| 结果 | 顾问端功能集合零扩张，仅新增 1 个纯函数 + 改 5 行留痕文案/签名。 |

---

## 3. 真源改动清单（`src/consultant/app.js`）

| # | 位置 | 改动 |
|---|---|---|
| 1 | `algoSave()` 之前 | 新增 `ruleCfgSummary(cfg)` 纯函数（默认值判定、六维权重 `w.*` 差异、标量字段差异，输出 `键: 旧 → 新`，无差异记「默认值」）；**不改既有 `algoDiff`** |
| 2 | `algoSave()` 入口 | 新增 `var _ruleFrom=JSON.parse(JSON.stringify(ALGO_CS));`（保存前快照，仅成功分支使用） |
| 3 | `algoSave()` 成功分支 | `writeRuleLog` 的 `from` 由 `FHES_ALGO_CFG(旧)` → `ruleCfgSummary(_ruleFrom)`；`to` 由 `(d.length?d.join('；'):'无变化')` → `ruleCfgSummary(ALGO_CS)` |
| 4 | `algoSaveTo()` 签名 | `algoSaveTo(key,cfg,msg)` → `algoSaveTo(key,cfg,msg,fromTxt)`（第 4 形参可选，向后兼容） |
| 5 | `algoSaveTo()` ALGO_LOG | `from:''` → `from:(fromTxt||'')` |
| 6 | `algoSaveTo()` RULE_LOG | `from:key+'(旧)'` → `from:(fromTxt||'—')` |

- 编辑后：`886,590 B` / `<TOKEN_REDACTED>`（原 `885,591 B` / `00d0b1a8…`），+999 B。
- 失败分支（`apiPost` 返回 null/undefined → return false）**不记留痕**，保持不变。

---

## 4. 重建与三副本同源

- 重建命令：`node _rebuild_cons_p202.js`（`assembleConsultant()` → `injectFbin(seed)` → CRLF 归一 → 写 `publish-consultant/fhes-consultant-platform.html`）。
- 新产物：**`947,494 B` / `<TOKEN_REDACTED>`**（原 `946,495 B` / `<TOKEN_REDACTED>`），+999 B，与源码增量一致。
- CRLF 纯：`hasCRLF=true / hasBareLF=false`；`ruleCfgSummary` 命中 2 处。
- `cp -p` 同步三副本，全部 `947,494 B` / `7bf80f03…`：

| 副本 | 用途 |
|---|---|
| `publish-consultant/fhes-consultant-platform.html` | 顾问真源 / `consultant_md5_lock` target |
| `publish-advisor/index.html` | 顾问槽位 |
| `fhes-relay-svc/public/index.html` | **lrDReX redeploy 部署源**（http-service 静态根） |

- 回滚备份：`_bak_b2_rulecfg_20261110/`（3 份 `.bak`，均为部署前 `d6847109` 态）。

---

## 5. 锁常量刷新（6 处，含 ZERO_REG 自指闭环）

| 文件 | 行 | 旧 → 新 |
|---|---|---|
| `contract_points.json` | 54 | `consultant_md5_lock.expectMd5`: `d6847109…` → `7bf80f03…` |
| `_preflight_consultant_src.js` | 23 | `ONLINE_MD5`: `d6847109…` → `7bf80f03…` |
| `_verify_advisor_slot.js` | 79 | `src/consultant/app.js`: `885591/00d0b1a8…` → `886590/cb667b12…` |
| `_verify_advisor_slot.js` | 80 | `publish-consultant/…`: `946495/d6847109…` → `947494/7bf80f03…` |
| `_verify_advisor_slot.js` | 81 | `fhes-relay-svc/public/index.html`: 同上 |
| `_verify_advisor_slot.js` | 82 | `contract_points.json`: `9834/03780309…` → `9834/<TOKEN_REDACTED>` |

> **自指闭环**：编辑 `contract_points.json:54` 后其自身 md5 变化（等长替换，字节数仍 9834），须「先改后算回写」到 A23 的 ZERO_REG 数组。已复算并回写；`_verify_advisor_slot.js` 自身不在 ZERO_REG 内，一次收敛。旧值残留检查：三个文件均 CLEAN。

---

## 6. 验证结果（本地，全部真实可复跑）

| 验证 | 命令 | 结果 |
|---|---|---|
| 顾问端源漂移预检 | `node _preflight_consultant_src.js` | **5/5 PASS**（A1/A2 源构建 == 线上真品反解基线；B1/B2/B3 注入复现 + md5 锁定） |
| 顾问槽位门禁 | `node _verify_advisor_slot.js` | **24/24 PASS ALL_PASS**（A04/A04b 三副本逐字节一致；A20 CRLF 纯；A23 零回归 4 项全一致） |
| 发布闸 | `node fhes_release_gate.js` | **18/18 GATE GREEN ✅**（`consultant_md5_lock current=expect=7bf80f03`；`sep01_live_proof` 仍 PASS） |
| B2 增强功能验证（新） | `node docs/_work_b2_test_rulecfgs.js` | **35/35 PASS**，含**变异自检真红** |
| B2 基线回归 | `node docs/_work_b2_test_rulelog.js` | **12/12 PASS**（无回归） |
| 上一轮 B3 客户端线上 | CDN 穿透 | `a29a3333…` / 1,784,069 B，**MATCH=YES**（未受影响） |

### 6.1 功能验证要点（非静态橡皮章）

- 抽取真源真实函数体（`extractFn` 括号配平，规避单文件体裸 `</script>`）+ 真实 `ALGO_DEF`/`ALGO_W_KEYS` 常量，在 vm 沙箱执行。
- `ruleCfgSummary(ALGO_DEF)` = 「默认值」；`(null)` 走防御分支；改动 `floor 0.1→0.15` 输出 `floor: 0.1 → 0.15`。
- **对照增强价值**：旧 `algoDiff(ALGO_DEF, changed)` 恒返回 `[]`（旧版 RULE_LOG.to 恒「无变化」）；新摘要非空。
- 端到端驱动 `algoSave()`：RULE_LOG 条目 `from`/`to` 均为字段级摘要（非占位串 / 非「无变化」），`who=TEST_ADVISOR`，持久化 `localStorage['fhes_rule_log']`。
- 端到端驱动 `algoSaveTo()`：`fromTxt` 透传到 RULE_LOG + ALGO_LOG；未传时 `from='—'` 保持向后兼容；`apiPost` 返回 null 时返回 false 且**不写留痕**。
- **变异自检**：把 `ruleCfgSummary` 退化为恒返回「默认值」，同一断言正确判红（`mutantSummary=默认值`），证明断言捕获真实失败（真红、零假绿）。

---

## 7. 部署前线上基线取证（2026-11-10）

| 项 | 值 |
|---|---|
| 线上 `index.html`（`?sharecode=VKBTMFSNEY`） | `946,495 B` / `<TOKEN_REDACTED>`（**旧态，尚未 redeploy**） |
| `/api/health` | HTTP 200 · `fhes-sync-bridge ok (cloud=on)` |
| `/api/productcode` | HTTP 200 · 产品码 `VISIT12-20261109-001` 在库（active / max_uses=12） |
| genie | `appId=wbapp_lrDReXkYidh0zgWetbmYVG`，`localDir=fhes-relay-svc`，`appType=web` |
| 部署形态 | `package.json main=server.js` / `start=node server.js`，`server.js:144 PUBLIC_DIR=public`、`/ → /index.html` → **http-service，非纯静态** |

---

## 8. 部署与线上取证（已完成·2026-11-10）

主理人当轮显式授权「授权并立即 redeploy」后执行：

| 项 | 值 |
|---|---|
| 部署源 | `fhes-relay-svc/`（http-service，`server.js` 服务 `public/index.html`） |
| appId | `wbapp_lrDReXkYidh0zgWetbmYVG` |
| 参数 | `language=node`、`startCmd=node server.js`、`userAskedToPublish=true`、`domainPrefix=xunyibao-advisor-workbench` |
| 返回 | `verified=true`、`deployedAs=http-service`、`sandboxId=<TOKEN_REDACTED>`（与既有 lrDReX sandbox 一致 → **覆盖既有 App，非新建副本**） |
| shareLink | `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY` |

### 8.1 CDN 穿透取证（三入口，全部 MATCH=YES）

| 入口 | size | md5 |
|---|---|---|
| `/?sharecode=VKBTMFSNEY` | 947,494 B | `<TOKEN_REDACTED>` |
| `/?sharecode=…&cb=<ts>` | 947,494 B | `7bf80f03…` |
| `/index.html?sharecode=…&cb=<ts>` | 947,494 B | `7bf80f03…` |

- 线上 `CRLF=12302 / bareLF=0 / bareCR=0` → **CRLF 纯**；`function ruleCfgSummary(` 已上线；旧占位 `from:'FHES_ALGO_CFG(旧)'` 已消失。
- 线上字节与本地三副本 **MATCH=YES**（`consultant_md5_lock` = `7bf80f03` 已刷新生效）。

### 8.2 `/api/*` 端点复核（一律带 sharecode）

| 端点 | HTTP | 说明 |
|---|---|---|
| `/api/health` | 200 | `fhes-sync-bridge ok (cloud=on)` |
| `/api/productcode` | 200 | `VISIT12-20261109-001` 仍在库 |
| `/api/notifications` | 200 | 通知存储在线 |
| `/api/acq?code=VISIT12-20261109-001` | 200 | 带合法 `code` 正常；空参返回 400 `code required` 属参数校验，非故障 |
| `/api/productcode/redeem`（空 body 探测） | 400 | `{"ok":0,"matched":false,"reason":"nouid"}` → **路由在线、D-1 严格化未漂移、零核销零消耗** |

### 8.3 部署后门禁与隔离复核

- `fhes_release_gate.js` 复跑：**18/18 GATE GREEN ✅**（`sep01_live_proof` 仍 PASS）。
- 三副本最终状态：`publish-consultant` / `publish-advisor` / `fhes-relay-svc/public` 全部 `7bf80f03…`。
- 客户端 6QA9X **未受影响**：线上仍 `1,784,069 B / <TOKEN_REDACTED>`（MATCH=YES）。
- 回滚件 `_bak_b2_rulecfg_20261110/` 齐备（3 份 `d6847109` 态 `.bak`）。

### 8.4 剩余待办

无本轮遗留。长期挂起项（非本轮范围）仍见 `docs/FHES_遗留问题与待处理清单_V1.0_2026-11-10.md`：`visitWriteBackToFamily` fid 回写、RLS 收紧、P0-02 订阅层折扣热更、P1-02 发码自动触发、预付卡合规裁决。
