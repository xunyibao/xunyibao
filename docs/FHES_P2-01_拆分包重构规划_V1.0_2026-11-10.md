# FHES 询易宝 · P2-01 前端分包架构（拆分包·大型重构）重构规划文档

- **文档版本**：V1.0（设计-only，本轮不写业务代码、不部署、不触碰任何线上字节）
- **产出日期**：2026-11-10
- **作者/角色**：FHES 询易宝项目架构师（team lead）
- **决策背景**：主理人已拍板 Q-03 走「拆分包（大型重构）」方向（放弃维持单文件原状）。
- **真根（已确认可达）**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（Git Bash 下 `/e/...` 同义）。
- **配套实证底稿（前车之鉴）**：`_work_assetsplit/FINAL_REPORT.out`（2026-11-08，`assetsplit-eng` 阶段B STOP 实证）——本规划第 1.6 节直接引用其结论，避免重复踩坑。

> 本文档所有文件尺寸、行数、md5 片段均为本次摸底真实测得，非估计。

---

## 0. 决策摘要（TL;DR）

1. **拆分包必须在「源码/构建层」完成，部署层必须保留「单文件形态」**。既往 `_work_assetsplit` 已实证：任何「新增外部 JS/CSS 文件」的多文件部署路线，都会被两条门禁铁律结构性卡死（见 1.6 / 5.1），在「禁改门禁」前提下不可上线。
2. 推荐形态：**`src/client`、`src/consultant` 源码拆分为 ESM 模块（按 FHES_ARCH.layers 划层 + T87 过渡块切分）→ 构建期用保形（byte-preserving）管线重新拼回与现状逐字节等价的单文件 HTML → 6 副本/四戳/资产闸/consultant_md5_lock/双云/冻结资产全部 unchanged**。
3. 构建工具选型：**Rollup（或沿用并扩展 `_build.js` 范式）以「拼接保持原字节」为目标**，禁用 terser/minify/注释剥离/引号改写/换行改写。Vite 可作为开发期 dev-server 与模块图可视化，但**产物必须经过自定义保形插件输出**，不得直接采用 Vite 默认打包。
4. 落地顺序：**先建构建链 + 影子产物对照门禁（零线上改动）→ 再切部署源 → 最后退役 `_sync_all92.js`**。任何导致产物字节变化的改动，必须同步触发 6 副本重算 + 四戳刷新 + consultant_md5_lock 六处常量刷新协议。
5. 三大关键决策点见第 5.3 节。

---

## 1. 现状结构剖析

### 1.1 双端单文件部署拓扑（实测）

| 端 | 真源 | 部署/副本形态 | 实测尺寸 | 换行 |
|---|---|---|---|---|
| 客户端 | `publish-client-v412/fhes-workspace.html` | 6 副本字节全等（见下） | **1,784,069 B** | 纯 CRLF（CR=23,607 行 / bareLF=0） |
| 顾问端 | `src/consultant/app.js` | 构建链 → `publish-consultant/fhes-consultant-platform.html` + `fhes-relay-svc/public/index.html` | `app.js`=886,590 B；两副本各 947,494 B（注入后+CRLF） | 纯 CRLF |
| relay | `fhes-relay-svc/server.js`（`fhes-relay-svc/public/index.html` 为顾问第三同源副本） | Node http-service | `server.js`=43,287 B | — |

**客户端 6 副本（本次实测全部 `md5` 全等、1,784,069 B、bareLF=0）**：
- `publish-client-v412/fhes-workspace.html`（真源）
- `publish-client/fhes-workspace.html`
- `fhes-workspace.html`（包根）
- `publish-personal/family.html`
- `publish-personal/index.html`
- `web-client/family.html`

> 注：`_sync_all92.js` 历史口径里还列了 `deploy-client/`、`deploy/`、`web-client/index.html` 等共 13 份，但当前真根下可见的 6 份家庭版副本已实测全等。个人版第二条产线（`fhes-personal.html` 等）本规划暂不纳入重构范围（属 VP1.0 独立产线）。

### 1.2 客户端单文件内模块边界（实测）

`publish-client-v412/fhes-workspace.html` 内 `<script>` 结构（第 475–23309 行附近）：
- **外部脚本（4 个，顺序固定）**：`fhes-data.28a5157fbb2c.js`、`fhes-rs-framework.e997d3503072.js`、`fhes-rx-shelf.7c4e1a9b3f2d.js?v=36d86c1f`、`workbuddy-cloud-sdk.js`（第 475–478 行）。
- **内联 `<script>` 块共 6 段**：
  - 块0（≈22,118 行）：主逻辑，开篇即 `var FHES_ARCH = {...}`（`version:'V5.0.27'`，`metrics.bytes=1,533,546`，`functions=1338`，`dupFuncBodies=0`）。其 `layers` 字段是**现有模块边界的权威清单**：
    - `data`：静态数据 SKU/推荐/痛点/题库/聚类（`FHES_SKU@6483`、`FHES_REC_MATRIX@6532`、`FHES_PAIN_MAP@6540`、`ITEM_CLUSTER@6572`、`WY_RAW@11337`）
    - `product`：产品主数据/SKU视图/方案书/推荐（`fhesSkuView`、`renderProducts`、`specReportShow`、`fhesRecByTier`）
    - `customer`：客户档案/引导/会员/家庭/仪表盘（`showBasicInfoView`、`renderMine`、`renderDashboard`、`fhesPainRec`）
    - `render`：视图与报告渲染（含自查引擎）（`renderLeiFlow`、`renderTanweiResult`、`buildClientReport`、`renderQuizPreview`）
    - `logic`：评估/合规/计算（`evalLeiTierText`、`evalBandMin`、`fhesComplyGate`、`plainLeiLevelOf`）
  - 块1：空壳（2 行）—— 历史残留，应并入构建链清理项。
  - 块2（≈169 行）：`/* 阶段四 孝心礼盒 / 长辈安康订阅 T87 */`（`fhesIsElderProduct` 等）。
  - 块3（≈218 行）：`/* 阶段二家庭月度简报 T87续 */`（`FHES_BRIEF_SKU` 等）。
  - 块4（≈320 行）：`/* 阶段三 家庭会议陪跑 T87续 */`（IIFE 封装）。
  - 块5（≈297 行）：`/* 阶段五 家庭档案年报 T87 Stage5 */`（IIFE 封装）。
- **变体机制**：`FAMILY-ONLY` / `PERSONAL-ONLY` 标记对（`_build.js` 构建期物理裁剪），家庭版剥 `PERSONAL-ONLY`、个人版剥 `FAMILY-ONLY`（见 1.4）。
- **四戳互锁载体**：页脚 `FHES 客户端 Vx.y.z`、`FHES_ARCH.version`、`REPORT_BASELINE.version`、`FHES_CHANGELOG`（见 1.5）。

### 1.3 外部脚本依赖（4 个，均为冻结/半冻结）

| 文件 | 尺寸 | 状态 | 重构约束 |
|---|---|---|---|
| `fhes-data.28a5157fbb2c.js` | 353,088 B | **md5 冻结（禁改）** | 任何改动击穿 402 门禁与契约点；分包**不得触碰** |
| `fhes-rs-framework.e997d3503072.js` | 24,644 B | 半冻结（文件名带 hash） | 保持独立外部引用，不内联 |
| `fhes-rx-shelf.7c4e1a9b3f2d.js` | 85,188 B | 半冻结（带 `?v=36d86c1f`） | 保持独立外部引用，不内联 |
| `workbuddy-cloud-sdk.js` | 71,891 B | 同源自托管（V5.0.17 由 jsdelivr→本地） | 保持独立外部引用；双云访问须 `?sharecode=VKBTMFSNEY` |

> 关键：**这 4 个外部脚本与内联主逻辑之间通过全局变量/全局函数耦合**（如 `fhesCloud()`、`DIS_LIB_RAW`/`disParseGroups` 顶层即时引用、`GATE_Q.forEach` 顶层即时执行——见 1.6）。分包时绝不能把内联逻辑改成「先 `import` 再顶层执行」的 ESM 时序，否则会产生 TDZ/未定义 pageerror。

### 1.4 构建 / 同步脚本职责矩阵（实测）

| 脚本 | 职责 | 重构期定位 |
|---|---|---|
| `_build.js` | **单一事实源 assemble 管线**：`src/<端>/index.html`+`styles.css`+`app.js` 经 `@@STYLE@@`/`@@SCRIPT@@` 占位**纯字符串拼接**（不 minify/不格式化/不改换行）；支持 FAMILY-ONLY/PERSONAL-ONLY 变体裁剪；产物体积闸 `DEFAULT_MAX_BYTES=1,850,000`；BODYMAP_URI data-URI 注入。 | **被替换/扩展为模块感知保形拼接** |
| `_variant_tokens.js` | 变体 token 全表（household/personal 逐字节等价约束） | 保留 |
| `_inject_fbin_all.js` | 顾问端 7 步确定性注入（种子题库 fallback、横幅、一键下发）；纯函数 `injectFbin(html, seed)`，CLI/require 双模式 | 保留（顾问端管线一环） |
| `_recover_consultant_src.js` | 顾问端反解/重建：`reverseFbin`（线上真品撤销 7 步注入）、`assembleConsultant`（复用 `_build.js`）、`recover`（线上真品→反解→写回 `src/consultant` 三段） | 保留，须适配新模块化真源 |
| `_preflight_consultant_src.js` | 顾问端源漂移预检：双断言 A（源构建==线上反解基线 LF 逐字节）、B（真实注入后 md5==`ONLINE_MD5`）；锁定 `ONLINE_MD5` | 保留，是 consultant_md5_lock 的一环 |
| `_rebuild_cons_p202.js` | 顾问端本地重建：`assembleConsultant`→`injectFbin`→CRLF 归一→写 `publish-consultant` | 保留 |
| `_minify_css_only.js` | 仅压缩 `<style>` 内 CSS（去注释/折叠空白），不碰 JS | 禁用为默认步骤（破坏精确锚点），仅作可选探针 |
| `_sync_all92.js` | 把构建产物同步到 13 份部署副本并逐份 MD5 校验；⛔ **主理人明示禁跑**（会覆写 487B stub→门禁红）；只做副本同步不做发布 | **P2 最后阶段才考虑退役/重写**，本轮绝不运行 |
| `_verify_online_v506.js` / `_preflight_local133.js` / `fhes_release_gate.js` | 线上/本地门禁与权威发布闸口（含资产闸、四戳、6 副本等价、契约点） | 保留为**影子对照门禁**基准 |

### 1.5 硬部署约束清单（任何重构方案 MUST 尊重，否则不可上线）

1. **6 副本字节全等**：客户端 6 份（1.1）须 `md5` 全等、尺寸 1,784,069 B、bareLF=0。任何构建输出须可被逐字节复制到 6 目录且不变。
2. **CRLF 纯**：产物 bareLF=0（纯 `\r\n`）。`_recover_consultant_src.js`/`_preflight_consultant_src.js` 的 `isPureCRLF` 断言即此铁律。`_work_assetsplit` 实证：terser 最保守档把 23,260 个 CRLF 降为 481 个 → 直接违规。
3. **资产闸上限 1,850,000 B**：`_build.js` `DEFAULT_MAX_BYTES` 与 `_verify_online_v506.js` `ASSET_CAP` 与 `fhes_release_gate.js` **三处口径一致**（`⑭` 断言）。当前 family.html 落点已逼近上限，余量须监控。
4. **四戳互锁**：客户端四戳（`FHES 客户端 Vx.y.z` / `FHES_ARCH.version` / `REPORT_BASELINE.version` / `FHES_CHANGELOG`）须同号、旧戳零残留；顾问端同理（`FHES 顾问工作台 Vx.y.z`）。`_verify_online_v506.js` ⑱ 与 `_preflight_local133` 断言。
5. **consultant_md5_lock（顾问端 3 副本字节全等 + 6 处门禁常量，含 ZERO_REG 自指闭环）**：
   - 3 副本：`src/consultant/app.js`(886,590B) + `publish-consultant/fhes-consultant-platform.html`(947,494B) + `fhes-relay-svc/public/index.html`(947,494B) 字节全等。
   - **6 处门禁常量**（本次实测）：
     - ① `contract_points.json:54` `expectMd5`（契约点）
     - ② `_preflight_consultant_src.js:23` `ONLINE_MD5`（`<TOKEN_REDACTED>`）
     - ③④⑤⑥ `_verify_advisor_slot.js:78-82` `ZERO_REG` 四行：`['src/consultant/app.js',886590,'1f24b844…']`、`['publish-consultant/...',947494,'ebb9ae88…']`、`['fhes-relay-svc/public/index.html',947494,'ebb9ae88…']`、`['contract_points.json',9834,'e12e9b4d…']`
   - **ZERO_REG 自指闭环**：`contract_points.json` 内嵌自身 md5/字节数；改该 JSON 后其 md5 变 → 须「先改 JSON → 算新 md5 → 再写回 ZERO_REG 第④行」。一次收敛，旧值零残留（见 `_work_assetsplit` 与多份对账底稿的反复提醒）。
6. **禁改 `fhes-data.*.js`**（冻结 md5）；**禁跑 `_sync_all92.js`**。
7. **双云分离**：客户端→`6QA9X`（publish-personal/ 等）、顾问端/relay→`lrDReX`（fhes-relay-svc/）；访问须 `?sharecode=VKBTMFSNEY`（见 `publish-personal/index.html`、`fhes-relay-svc/server.js` 的 sharecode 映射）。分包后的引用路径/CDN 在双云下须保持同源可达。

### 1.6 既往探索 `_work_assetsplit` 实证结论（**关键前车之鉴**）

`assetsplit-eng` 于 2026-11-08 对「资产闸 JS terser 压缩 / 数据外置」做了真实验证，结论 **阶段B STOP，不落地**，真源/6 副本/门禁/冻结资产全程零改动。核心结论（与本规划强相关）：

- **terser 路线不可行（门禁铁律限制，非技术）**：即使 `compress:false/mangle:false`，terser 仍重排 token（单引号→双引号、去空格、整段塌缩单行），CRLF 从 23,260 降至 481；门禁 295 条精确 `indexOf` 字面量断言中 87+ 条因空白失效，preflight 49/65、v506 58 条锚点红。仅省 ~129 KB，性价比负。
- **数据外置路线（新增外部 `fhes-workspace-data.*.js`）被两条门禁铁律结构性卡死**：
  - **[B1] `fhes_release_gate.js` 契约点 `sku_fingerprint_md5`**（`fhes_sku_export.js --check` 用 `html.indexOf("var FHES_SKU = {")` 抽指纹）：外置 `FHES_SKU` → 契约点红（18/0/0 → 17/1/0）。
  - **[B2] `_verify_webclient_slot.js` ⑥「槽位无多余文件」白名单**仅允 `index.html`/`family.html`/5 个 ASSETS；铁律又要求「新增外部文件须复制到全部 6 目录」→ 放则 ⑥ 红，不放则 web-client 引用缺失（功能缺口）。
  - 叠加 `fhes_release_gate.js`（权威发布闸口 18/0/0）后，**当前可落地 = 0 B**。
- **功能等价性风险**：48 条全集里 `DIS_LIB_RAW`、`GATE_Q` 存在顶层即时引用（`var DISEASE_GROUPS=disParseGroups(DIS_LIB_RAW);`、`GATE_Q.forEach(...)`），外置产生真实 `pageerror`（已实证），必须永远留在 HTML。
- **内容片段锚点风险**：门禁按中文文案/数组片段断言（`SKU_PAIN_MAP`、`FHES_CHANGELOG`、`TW_LIGHT_POINTS` 等），「按标识符名词边界无引用」不足以判定安全。

> **本规划据此收敛**：P2-01 的「拆分包」必须界定为**源码模块化 + 等价单文件输出**，而不是部署态多文件拆分。多文件部署路线在现有 5+ 处门禁铁律下无解，除非主理人显式放宽门禁（见 5.1/5.3）。

---

## 2. 拆分包目标架构

### 2.1 目标形态定义

```
                ┌──────────────── 源码层（模块化，可维护） ───────────────┐
                │  src/client/                                           │
                │   ├─ index.html        (模板 + @@STYLE@@/@@SCRIPT@@ 占位)│
                │   ├─ styles.css                                         │
                │   ├─ modules/                                           │
                │   │   ├─ data/      (FHES_SKU / REC_MATRIX / PAIN_MAP …)│
                │   │   ├─ product/   (fhesSkuView / renderProducts …)    │
                │   │   ├─ customer/  (renderMine / renderDashboard …)    │
                │   │   ├─ render/    (renderLeiFlow / buildClientReport …)│
                │   │   ├─ logic/     (evalLeiTierText / fhesComplyGate …)│
                │   │   └─ t87/       (Stage2/3/4/5 过渡块，独立文件)      │
                │   └─ entry.js      (按现状顺序拼接，保留全局耦合时序)    │
                └────────────────────────────────────────────────────────┘
                                      │  Rollup 「保形拼接」插件
                                      ▼
                ┌──────────────── 产物层（与现状逐字节等价） ──────────────┐
                │  fhes-workspace.html  (单文件：4 外部 script + 6 内联块)  │
                │  → 复制到 6 副本（md5 全等 / 纯 CRLF / ≤1,850,000B）      │
                └────────────────────────────────────────────────────────┘
```

- **源码层**：把现状 1.78MB 单文件的 5 个内联逻辑块（块0~5）按其自然边界拆成 ESM 模块；`FHES_ARCH.layers` 的 5 层 + T87 的 4 个过渡块（块2~5）成为一级目录。
- **产物层**：构建链把模块**按现状字节原样拼接**回单文件，**输出与当前真源逐字节等价**（由影子对照门禁证明）。
- **部署层**：完全不变（仍是 6 副本单文件 + 4 外部脚本）。双云、`sharecode`、冻结 `fhes-data` 全部 unchanged。

### 2.2 建议包 / 模块划分（映射现状边界）

| 新模块（目录） | 来源（现状锚点） | 剥离要点 |
|---|---|---|
| `modules/data/` | 块0 `data` 层（`FHES_SKU@6483`、`FHES_REC_MATRIX@6532`、`FHES_PAIN_MAP@6540`、`ITEM_CLUSTER@6572`、`WY_RAW@11337`、`FHES_CHANGELOG`、`LAYER_META`、`PRODUCT_LAYER`、`BC_ITEM_*` 等） | 含 `DIS_LIB_RAW`/`GATE_Q` 等**顶层即时引用**数据，**必须保留在同一全局时序**，不得改为 ESM 顶层 `import` 后同步执行（见 1.6 风险） |
| `modules/product/` | `fhesSkuView`、`renderProducts`、`specReportShow`、`fhesRecByTier` | 与 `data` 通过全局变量耦合 |
| `modules/customer/` | `showBasicInfoView`、`renderMine`、`renderDashboard`、`fhesPainRec` | 家庭/会员/仪表盘聚合 |
| `modules/render/` | `renderLeiFlow`、`renderTanweiResult`、`buildClientReport`、`renderQuizPreview`、`_qbank` | 自查引擎 + 报告渲染 |
| `modules/logic/` | `evalLeiTierText`、`evalBandMin`、`fhesComplyGate`、`plainLeiLevelOf` | 评估/合规/计算纯函数，优先类型化 |
| `modules/t87/` | 块2~5（孝心礼盒/家庭月度简报/家庭会议陪跑/家庭档案年报，均为独立函数或 IIFE） | 已是「独立兄弟块」，剥离成本最低、收益最高 |
| `entry.js` | 块0 主逻辑剩余 + 模块 import 顺序 | **关键**：import 顺序与全局变量声明时序须与现状一致，避免破坏顶层耦合 |

> 顾问端 `src/consultant/` 同步做同源模块化（其 `app.js` 886,590B 已是经 `_recover_consultant_src.js` 反解出的三段之一），须保证 `assembleConsultant`/`reverseFbin`/`injectFbin` 链路对新模块结构仍产出 947,494B 等价字节。

### 2.3 构建工具选型与「保形输出」方案

**推荐：Rollup + 自定义「保形拼接（byte-preserving concat）」插件**，理由：
- Rollup 的 tree-shaking/作用域隔离/类型友好（配 TS）能真正改善可维护性（P2-01 的核心诉求）。
- 但**禁用 Rollup 默认的代码转换**：关闭 `treeshake` 高风险项、禁用 terser/minify、关闭注释剥离、保持引号与空白原样、保持 CRLF。即 Rollup 在这里只当「有序拼接器 + 模块图校验器」，不产出「优化后字节」。
- 自定义插件在 `generateBundle` 阶段把各模块按 `entry.js` 声明的顺序**原文字符串拼接**为单段 `<script>`，再注入模板 `@@SCRIPT@@`；CSS 同理注入 `@@STYLE@@`。输出再经 `isPureCRLF` 校验。

**备选（更保守）：扩展 `_build.js` 范式**——把 `src/client/app.js` 改为由若干 `__PART__` 片段文件组成，`_build.js` 仍做纯字符串拼接（现状已是纯拼接、不破坏 CRLF/锚点）。优点：零引入新工具链风险、与现状字节纪律天然兼容；缺点：得不到 Rollup 的模块图/类型检查收益，只是「物理拆文件」。

**Vite 的定位**：仅作开发期 dev-server / HMR / 模块可视化。Vite 的 `build` 默认输出**不可用**（会破坏 CRLF 与精确锚点）；必须通过 Rollup 自定义插件覆盖输出形态。

> ⚠️ 无论选哪条：**产物必须能经「影子对照门禁」证明与现状 1,784,069B 逐字节等价**，否则即视为构建链未达标。

### 2.4 多文件部署方案（对比用，本规划不推荐，强约束下不可行）

若主理人未来选择「多文件部署（CDN/本地分片）」，须同步演化门禁（见 5.1）：
- 新增外部 `fhes-workspace-data.<hash>.js`（放置 `data` 层），由 HTML 在 inline `<script>` 之前 `<script src=...>` 引入。
- 须放宽的门禁铁律：① `_verify_webclient_slot.js` ⑥ 白名单加入新文件且 6 目录同步；② `fhes_release_gate.js` 的 `sku_fingerprint_md5` 契约点改为接受外置 `FHES_SKU`（或允许刷新指纹）；③ `_verify_cloud_sep.js` 的 5 资产清单 + `DATA_MD5`/`DATA_BYTES` 口径同步；④ 双云 `6QA9X` 须托管该新文件并保 `?sharecode` 可达。
- 收益有限（实测最大净省 ~81 KB，且当前资产闸余量已紧），风险极高（402 精确断言 + 5+ 门禁铁律 + 双云同步）。**故本规划默认否决，仅在 5.3 决策点②请主理人裁定。**

---

## 3. 如何在不破坏硬约束下落地（逐条映射）

| 硬约束 | 落地保障措施 |
|---|---|
| 6 副本字节全等 | 构建链输出**单文件** → 复制 6 目录；新增「影子对照门禁」比对新输出与现状真源 md5，全等才允许切部署源。**不引入**任何部署态新文件（规避 `_verify_webclient_slot.js` ⑥）。 |
| CRLF 纯 | 保形插件输出强制 `\r\n`（`isPureCRLF` 断言）；禁用一切会改写换行的工具（terser/minify/JSX 转换）。 |
| 资产闸 ≤1,850,000B | 因输出字节等价，资产闸天然满足；仍须在流水线加 `ASSET_CAP` 断言（三处口径一致）。 |
| 四戳互锁 | 四戳来自源码字面量，模块化不改其值；构建链保留 `@@`/字面量原样；`preflight_local133` + `_verify_online_v506` ⑱ 回归绿。 |
| consultant_md5_lock（6 处常量 + ZERO_REG 自指） | 顾问端模块化后，`_recover_consultant_src.js`/`_preflight_consultant_src.js`/`_rebuild_cons_p202.js` 链路产出仍须 947,494B 等价；任何字节变化触发「6 处常量一次性同步刷新协议」（含 ZERO_REG 先改 cp.json→算 md5→写回的自指闭环）。 |
| 禁改 `fhes-data.*.js` | 分包**不触碰**该外部文件；其 4 个外部 script 引用顺序/文件名完全保持。 |
| 禁跑 `_sync_all92.js` | 本轮绝不运行；6 副本同步改用受控的「影子对照 + 人工/新脚本复制」，**退役放到最后阶段**（见 4.4）。 |
| 双云分离 + `?sharecode` | 产物形态不变 → 双云引用路径不变；新模块内不得硬编码与双云模型冲突的绝对 URL。 |

---

## 4. 迁移分阶段路线

### 阶段 0 · 基线固化（前置，不写代码）
- 锁定现状真源 md5（1,784,069B）、6 副本 md5 表、顾问端三副本与 ZERO_REG、ASSET_CAP、四戳值，写入规划附录作为「对照基线快照」。
- 确立「影子对照门禁」脚本：输入「新构建链输出」与「现状真源」，断言 ① 字节全等（或受控差异清单）② 6 副本等价 ③ CRLF 纯 ④ 资产闸 ⑤ 四戳 ⑥ consultant_md5_lock 基线。

### 阶段 1 · 建构建链 + 影子产物对照（零线上改动）
- 在 `src/client/modules/` 下按 2.2 落地模块（先 `t87/` 四个过渡块——剥离成本最低、风险最小）。
- 实现 Rollup 保形插件（或扩展 `_build.js`），输出单文件。
- 跑「影子对照门禁」：目标是新输出与现状 **逐字节等价（md5 全等）**。未达等价前绝不动任何线上文件。
- 顾问端同步在 `src/consultant/modules/` 做同源模块化，跑 `_preflight_consultant_src.js` 双断言保持绿。

### 阶段 2 · 切部署源（受控、可回滚）
- 仅当阶段 1 影子对照 **全绿（含 6 副本等价 + consultant_md5_lock 基线一致）** 后，才把新构建链设为默认 `_build.js` 替代。
- 用受控脚本（**非** `_sync_all92.js`）将新产物复制到 6 目录，逐份 MD5 复核。
- 双云 `6QA9X`/`lrDReX` 走既有发布授权流程，保持 `?sharecode=VKBTMFSNEY`。
- 保留上一版真源与 6 副本快照，准备一键回滚。

### 阶段 3 · 退役旧同步脚本（收口）
- 用新构建链内置的「多副本一致性 + 门禁」替代 `_sync_all92.js` 的职责，经主理人授权后**归档** `_sync_all92.js`（不直接删除，留 `_bak_` 以备审计）。
- 抽离 1.2 节「块1 空壳」等历史残留。
- 输出本轮「重构对账底稿」（仿 `FHES_*_实施对账底稿_*` 体例），固化新模块边界与门禁基线。

> 各阶段均以「影子对照门禁全绿」为放行闸门；任一阶段若产生非受控字节变化，立即回退到上一阶段快照。

---

## 5. 风险与决策请求

### 5.1 主要风险
- **R1 保形拼接破坏精确锚点**：即使「纯拼接」，若模块切分点落在门禁 `indexOf` 字面量内部（如把 `var FHES_SKU = {` 切开），会击穿 `sku_fingerprint_md5` 契约点。缓解：切分边界只选函数/块级边界（`t87/` 优先），并在影子对照中重点校验 `fhes_sku_export.js --check`。
- **R2 顶层耦合时序**：`DIS_LIB_RAW`/`GATE_Q` 等顶层即时引用（1.6）若被 ESM 化打断时序 → 真实 pageerror。缓解：data 层保持「先声明后顶层调用」的全局时序，必要时仅物理拆文件不改执行模型。
- **R3 资产闸余量收紧**：当前 family.html 已逼近 1.85MB；若模块化引入任何包装代码（IIFE/import 胶水）会越过资产闸。缓解：保形插件零胶水输出；阶段 1 即加 `ASSET_CAP` 断言。
- **R4 顾问端门禁连锁**：顾问端任何字节变化须一次性刷新 6 处常量（含 ZERO_REG 自指闭环），漏一项即门禁红。缓解：复用既有 `_preflight_consultant_src.js`/`_verify_advisor_slot.js` 作为刷新校验。
- **R5 多文件部署的诱惑**：若中途改主意走 2.4 多文件路线，将触发 5+ 门禁铁律放宽，成本与风险陡增（已实证 STOP）。须在决策点②明确拒绝或显式授权演化门禁。

### 5.2 不建议做的（红线）
- 不跑 `_sync_all92.js`；不改用 terser/minify 默认；不把 `fhes-data.*.js` 内联或改动；不引入部署态新文件（除非决策点②批准并同步演化门禁）；不改动双云/sharecode 模型。

### 5.3 三大关键决策请求（请主理人裁定）

1. **部署形态：保留单文件形态 vs 改为多文件部署**
   - 推荐：**保留单文件形态**，拆分包只在源码/构建层完成（2.1/2.3）。理由：多文件部署在现有门禁铁律下被结构性卡死（1.6 实证 0B 可落地）。
   - 若选多文件：须同步授权放宽 5+ 处门禁（2.4），并承担双云同步与新契约点成本。

2. **构建工具：Rollup「保形拼接」插件 vs 扩展 `_build.js` 范式**
   - 推荐：**Rollup + 自定义保形插件**（得模块图/类型化收益），但须严格禁用一切字节改写。
   - 备选：扩展 `_build.js`（零新链路风险，但无类型/模块图收益）。
   - 二者共同红线：**产物必须逐字节等价（影子对照门禁全绿）**。

3. **重构范围：客户端 + 顾问端是否同轮，门禁刷新协议是否授权自动化**
   - 推荐：客户端先行（阶段 1–3），顾问端同源模块化**同轮但后置**，复用既有 `_preflight`/`_verify_advisor_slot` 链路。
   - 请求授权：任何字节变化触发的「6 副本重算 + 四戳刷新 + consultant_md5_lock 六处常量（含 ZERO_REG 自指）一次性同步」协议，可否由新构建链在发布前自动生成待刷新清单（人工复核后落锁），而非手工逐处改。

---

## 附录 A · 关键文件索引（本次摸底实测）

- 真源（客户端）：`publish-client-v412/fhes-workspace.html`（1,784,069B，V5.0.27）
- 客户端 6 副本：`publish-client-v412/`、`publish-client/`、`fhes-workspace.html`、`publish-personal/family.html`、`publish-personal/index.html`、`web-client/family.html`
- 外部依赖：`fhes-data.28a5157fbb2c.js`(353,088B,冻结)、`fhes-rs-framework.e997d3503072.js`(24,644B)、`fhes-rx-shelf.7c4e1a9b3f2d.js`(85,188B)、`workbuddy-cloud-sdk.js`(71,891B)
- 构建链：`_build.js`、`_variant_tokens.js`、`_inject_fbin_all.js`、`_recover_consultant_src.js`、`_preflight_consultant_src.js`、`_rebuild_cons_p202.js`、`_minify_css_only.js`
- ⛔ 禁跑：`_sync_all92.js`
- 门禁/闸口：`_verify_online_v506.js`(ASSET_CAP=1,850,000 / 四戳⑱)、`_preflight_local133.js`、`fhes_release_gate.js`(契约点 sku_fingerprint_md5)、`_verify_webclient_slot.js`(⑥ 槽位白名单)、`_verify_advisor_slot.js`(ZERO_REG 自指闭环)
- 顾问端：真源 `src/consultant/app.js`(886,590B) → 副本 `publish-consultant/fhes-consultant-platform.html`(947,494B)、`fhes-relay-svc/public/index.html`(947,494B)；`contract_points.json`(9,834B)
- 双云：客户端→`6QA9X`（publish-personal/ 等）；顾问端/relay→`lrDReX`（fhes-relay-svc/）；`?sharecode=VKBTMFSNEY`
- 前车之鉴：`_work_assetsplit/FINAL_REPORT.out`（2026-11-08 阶段B STOP 实证）

## 附录 B · 对照基线快照（阶段 0 固化用）
| 项 | 值 |
|---|---|
| 客户端真源 md5/尺寸 | 待阶段0填充（本次实测 1,784,069B / bareLF=0 / 23,607 CR） |
| 6 副本 md5 全等 | 是（本次复核） |
| 顾问端三副本 | app.js 886,590B / 两 HTML 947,494B |
| ZERO_REG | app.js `1f24b844…` / publish-consultant `ebb9ae88…` / relay-public `ebb9ae88…` / cp.json `e12e9b4d…` |
| ONLINE_MD5 | `<TOKEN_REDACTED>` |
| ASSET_CAP | 1,850,000 |
| 四戳（客户端） | `FHES 客户端 V5.0.27` / `FHES_ARCH.version V5.0.27` / `REPORT_BASELINE.version` / `FHES_CHANGELOG V5.0.27` |
