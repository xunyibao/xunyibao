# FHES 下一波 · 升级部署与取证 · 权威实施规格（V1.0 · 2026-11-13）

> 本件为 #228 综合三线只读取证（D6 网关 / #225 双端缺失盘点 / #226 四支 Console 探针）+ 两项主理人裁决（升 V5.0.30 / 顾问端幂等重部署）的**唯一权威实施底稿**。代码为权威源；本件不替代 `docs/` 内既有裁定书，仅收敛本轮动作面。
> 真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（先 cd E:，禁工作区相对路径）。
> 配套活文件哈希（真盘，md5 / 字节）：
> - `d6_gateway_forensics.out` = `<TOKEN_REDACTED>` / 45,366B（#227）
> - `upgrade_scope.out` = `<TOKEN_REDACTED>` / 37,829B（#225，含 §9 勘误）
> - `console_probes_final.out` = `<TOKEN_REDACTED>` / 74,613B（#226 v1.5）

---

## §0 授权与范围

- 主理人当轮显式指令：「本次需要升级了，客户端和顾问端都要升级部署，需要取证就取证，需要重写缺失页面或功能就重写」。
- 点名项：D5 真实 6QA9X JWT 端到端（1 次 DeepSeek 计费）／D6 403 网关成因与双 sharecode 口径／D7 客户端重部署／L0·L2 两支 Console 探针／顾问端 G9-A 线上正向真出文复验。
- 两项裁决（AskUserQuestion 全取推荐，已落盘 MEMORY §7）：
  1. **客户端升 V5.0.30**（推翻 #224 V1.1 §15「不升版」）。
  2. **顾问端幂等重部署 + 复验**（⛔ 不改 `server.js`/`package.json`、不升 relay 1.1.8）。
- 边界：真实 JWT 正向取证（D5/G9-A/L0/L2）按 **B 方法铁律**只能主理人本人在浏览器 DevTools Console 执行；助手只备探针、判读输出，token 不出浏览器。

---

## §1 两轮裁决对照

| 项 | #224 V1.1 §15 原裁决 | 本轮（§0 授权）裁决 | 落点 |
|----|----------------------|--------------------|------|
| 客户端版本 | 不升 V5.0.30 / 归档待命 | **升 V5.0.30** | §3 四戳 + 指纹 + 契约点 |
| 顾问端 | — | **幂等重部署 + 复验，不动码** | §4 |
| 字段名修复 :18409 | 仅归档 | **落地（V5.0.30 内一并改）** | §3 S7 |
| 重写缺失页/功能 | 授权但本轮不动用 | 双端均无真缺失，不动用 | #225 §2 |

---

## §2 三线只读取证结论摘要

### 2.1 D6 网关成因（#227，已结案）
- 9 组入口矩阵 + CDN cb1/cb2 穿透：仅 `?sharecode=KZGFZR2XWI` 返回 200 / 1,795,816B / `63cee143…`（与本地 6 副本逐字节一致）；无码与 `VKBTMFSNEY` 均 403 / 3,111B / 「链接不完整」。
- 成因＝**平台网关分享链接准入态**（非应用回归、非未部署、非 CDN 缓存）。
- 结论：**D5 取证已可行，零部署依赖，无需「先恢复 403」**。

### 2.2 双端缺失盘点（#225，已结案）
- 双端均无真页面/功能缺失；「重写缺失页面或功能」授权本轮不触发。
- 客户端唯一实质缺陷＝ `publish-client-v412/fhes-workspace.html:18409` 字段名（见 §3 S7）。
- 顾问端幂等重部署**无需任何代码/版本戳改动**；精确改动面见 §3（客户端）/ §4（顾问端）。

### 2.3 四支 Console 探针（#226 v1.5，已备料）
- D5（6QA9X 页 `?sharecode=KZGFZR2XWI` → `/api/client-ai?sharecode=VKBTMFSNEY`，1 次计费）
- G9-A（lrDReX 页 `/api/ai`，1 次计费）
- L0（阶段 0 零写，原文逐字 `75ea1f01…`/12,087B）
- L2（阶段 1 own 写，原文逐字 `b33242d0…`/9,209B，`RUN_PHASE_B` 默认 false）
- Node 自检 [PASS]×25 / [FAIL]×0；无 `eyJ` 字面量、无真实 JWT、无占位符。
- 机制性裁定（§9.4）：双值分用不调和；D5 无需恢复入口；`200≠按钮可用`；preflight 204≠鉴权通过≠200 真出文。

---

## §3 客户端升级改动面（S1→S7，精确坐标）

> 真源：`publish-client-v412/fhes-workspace.html`（当前 `63cee143…`/1,795,816B / 纯 CRLF / bareLF=0）。
> 改动后须：6 副本字节全等、纯 CRLF、单文件 ≤1,850,000B（当前余量 54,184B，+20B 字段修复后余 54,164B）。

| 编号 | 文件 / 坐标 | 当前（old） | 改后（new） | 说明 |
|------|------------|-------------|-------------|------|
| S1 | `fhes-workspace.html:292` | `FHES 客户端 V5.0.29` | `FHES 客户端 V5.0.30` | 四戳① 展示版本 |
| S2 | `fhes-workspace.html:488` | `version: 'V5.0.29',` | `version: 'V5.0.30',` | 四戳②（带空格） |
| S3 | `fhes-workspace.html:500` | `var FHES_CHANGELOG='V5.0.29 ① 阶段C 相位3 …` | 前插 `V5.0.30 ① 客户端 G9-B AI 解读字段名修复（fhesAiUserToken 取 sess.accessToken\|\|sess.access_token 驼峰兼容，解除 token 恒空 0 次 fetch 空转）；四戳升 V5.0.30。; ` 后接原 V5.0.29 整段 | 四戳③ 变更日志（仅前插，保留旧条目） |
| S4 | `fhes-workspace.html:7443` | `version:'V5.0.29',` | `version:'V5.0.30',` | 四戳④（无空格） |
| S5 | `fhes_sku_fingerprint.json:2` | `"version": "V5.0.29"` | `"version": "V5.0.30"` | md5 字段**不动**（`bf561b9e…`，基于 canonical SKU 不含版本戳） |
| S6 | `contract_points.json:62` | `"cmd": "node _preflight_local133.js V5.0.29"` | `"cmd": "node _preflight_local133.js V5.0.30"` | 等长替换（8→8 字符），size 仍 9834 |
| S7 | `fhes-workspace.html:18409` | `var tok=(sess&&sess.access_token)\|\|'';` | `var tok=(sess&&(sess.accessToken\|\|sess.access_token))\|\|'';` | 字段名修复（单副本 +20B） |

### 3.1 硬联动（五处同号，任一漏改即红）
1. 真源四戳 S1–S4 全 `V5.0.30`；
2. `fhes_sku_fingerprint.json:2` version = `V5.0.30`（S5）；
3. `contract_points.json:18-23` `version_source_matches_fingerprint`（`required:true`）引用指纹文件 → 真源版本须与指纹一致；
4. `contract_points.json:62` cmd `V5.0.30`（S6）；
5. `_verify_cloud_sep.js:108` 断言 `src.indexOf("version:'V5.0.30'") >= 0`。

### 3.2 改 cp.json 必刷自指锁
- 改 S6 后 `contract_points.json` md5 变更（size 不变 = 9834B）。
- `_verify_advisor_slot.js:82` ZERO_REG 第 4 项 `['contract_points.json',9834,'<TOKEN_REDACTED>']` 须回写为**新 md5**。
- ⛔ 注释旧值一律 stale，只认常量字面量；改完须重新 `md5sum` 真盘核验。

### 3.3 _verify_cloud_sep.js 改动
- `:108`：`T('⑧ 版本戳已升 V5.0.29…', src.indexOf("version:'V5.0.29'") >= 0);` → `…V5.0.30…`, `src.indexOf("version:'V5.0.30'") >= 0`。
- `:26` `SRC` 指向真源不变；`:41` `MAX_BYTES=1850000` 不变。

### 3.4 6 副本同步（⛔ 禁跑 _sync_all92.js）
- 编辑真源后，手动逐字拷贝真源至其余 5 副本路径，保持字节全等 + 纯 CRLF：
  - `publish-client/fhes-workspace.html`
  - `fhes-workspace.html`（包根）
  - `publish-personal/family.html`
  - `publish-personal/index.html`
  - `web-client/family.html`
- ⛔ **绝不触碰 5 个非 6 副本历史/壳件**（含可能的 487B 跳转壳），不得误同步/误部署。

---

## §4 顾问端幂等重部署 + 复验（不动码）

- 部署源：`fhes-relay-svc/` → lrDReX（`xunyibao-advisor-workbench.app.workbuddy.host`）。
- **本轮零代码改动**：`server.js` `RELAY_VERSION='1.1.7'`、`package.json` `"version":"1.1.7"` 保持；不升 1.1.8。
- 幂等重部署＝同一份 1.1.7 源重新部署 + 线上逐字节/health/CORS/负向守卫复验：
  - 根页 200 / 960,499B / `a5893806…` 与本地逐字节全等；
  - `/api/health` 200 `cloud=on`；
  - CORS preflight 204 且 `Access-Control-Allow-Headers: Content-Type, x-fhes-user-token`；
  - 伪造 token→401 `invalid session`、无 token→401 `missing x-fhes-user-token`。
- 3 副本锁（cp.json:54 / `_verify_advisor_slot.js:80-81` `a5893806…`/960,499B）本轮不变。

---

## §5 双 sharecode 分用铁律（不调和）

- `KZGFZR2XWI` = **6QA9X 客户端页正式入口**（D6 实测 `/`、`/family.html`、`/index.html` 三路径全 200 / 1,795,816B / `63cee143…`）。
- `VKBTMFSNEY` = **lrDReX relay `/api/*` 网关准入码** + 客户端真源 `:18405 RELAY_SHARECODE` 硬编码常量（relay 内 `server.js:28-29` 第二云常量）。
- ⛔ 两值作用域不同、不互相替代、不擅自调和；误把 `VKBTMFSNEY` 当 6QA9X 页准入码 ⇒ 重部署后页面 403 打不开。

---

## §6 禁跑清单 / 5 非副本 / 资产闸

- **禁跑 7 项**：`_sync_all92.js`（覆盖 487B 跳转壳）、`fhes_release_gate.js`（`:76-81` execSync 含 `DELETE fhes_relay_events` 整表删 + 真实云写）、`_verify_relay_cloud.js:102`、`_verify_online_sep01.js:189`、`_g9b_apply.js:51`、`fhes_sku_export.js` 非 `--check`、`_verify_p1_03_events_probe.js`（契约点描述级）。
- **5 个非 6 副本历史/壳件**：禁误同步/误部署（具体路径以实际目录为准，不在 §3.4 六副本之列者一律不碰）。
- **资产闸**：单部署产物 HTML ≤1,850,000B；客户端当前 1,795,816B，S7 后 +20B = 1,795,836B，余量 **54,164B**（充裕）。门禁文案「≤1,750,000B」为 stale，实判断常量 `1850000` 正确。

---

## §7 取证顺序与 B 方法边界

| 步骤 | 内容 | 执行方 | 计费 | 判据 |
|------|------|--------|------|------|
| D6 | 网关成因（已结案 #227） | 助手（只读 GET/HEAD/OPTIONS） | 0 | 见 §2.1 |
| D5 | 6QA9X 页 `?sharecode=KZGFZR2XWI` → `/api/client-ai?sharecode=VKBTMFSNEY` | **主理人 Console** | 1× DeepSeek | `status===200 && !json.unavailable && typeof json.text==='string' && json.text.trim().length>0` |
| G9-A | lrDReX 页 `/api/ai` | **主理人 Console** | 1× DeepSeek | 同上 |
| L0 | 阶段 0 零写（原文逐字 `75ea1f01…`） | **主理人 Console** | 0 | 9 组 O0–O8 全零写，RLS 拒绝按 `[401,403]`+body 关键词双判定 |
| L2 | 阶段 1 own 写（`RUN_PHASE_B` 默认 false，DRY-RUN） | **主理人 Console** | 0（默认） | DELETE 必带 `?fid=eq.` + finally 幂等兜底 |
| D7 | 客户端 6QA9X 重部署 | 主理人授权 / 部署机制 | 0 | 见 §4 复验口径（客户端侧） |

- ⛔ 严禁页面 `apiPost()`（retries=3 会多次计费），探针一律原生 fetch。
- `aud` 含 6QA9X 不能作硬判据（GoTrue 常为 `authenticated`），改以执行域 hostname + `expired===false` 判定；跨域 `headers.get('ACAO')` 预期 `null` 不作判据。
- L0/L2 在顾问端同源执行，不受 6QA9X 403 影响。

---

## §8 实施门禁与回滚

- 改码后须跑（隔离子集，非整跑 `fhes_release_gate.js`）：
  - `node _verify_cloud_sep.js`（§3.1 五处 + 资产闸）
  - `node _verify_advisor_slot.js`（ZERO_REG 4 项，含刷新的 cp.json md5）
  - `node _preflight_local133.js V5.0.30`（cp.json:62 指向）
  - 6 副本 `md5sum` 全等 + `bareLF=0` 校验。
- 反向字节证明：除声明改动（S1–S7 + S5/S6 + :108 + :82）外，其余字节零漂移。
- 回滚：保留 `_bak_l1_20261113/`、`_bak_l3_20261113/`；本轮客户端改动可凭真源 Edit 逆操作 + 6 副本重同步回退至 `63cee143…`。

---

## §9 交付物与待主理人动作

### 9.1 本轮交付物
- #228 本件（权威实施底稿）
- #229 客户端实现：真源 + 6 副本 V5.0.30 + `:18409` 字段修复 + 指纹/cp.json/cloud_sep/自指锁 五处联动
- 顾问端幂等重部署复验回执（部署后由门禁/负向守卫出具）

### 9.2 待主理人动作（B 方法不可代理）
1. 用 `console_probes_final.out` v1.5 四段探针，在浏览器 Console 执行 D5 / G9-A / L0 / L2，贴回输出。
2. 授权触发生产部署（客户端 6QA9X `publish-personal/`、顾问端 lrDReX 幂等重部署），取得部署回执。
3. 复测 6QA9X 403 入口（`?sharecode=KZGFZR2XWI` 应 200）。

> ⚠️ 助手不得代跑真实 JWT 正向步骤、不得索取/留存 token；所有「真出文」结论以主理人 Console 输出为准。
