# FHES 权威源裁决：真源与副本对齐 V1.0（2026-12-04）

- 角色：只读取证（`src-authority-judge`），任务 #1125
- 范围：6QA9X 客户端（family-health 域 / sharecode `KZGFZR2XWI`）权威源认定、两条产线（`fhes-workspace.html` 家主页线 / `fhes-personal.html` 个人版线）关系、真源与副本对齐方向
- 方法：`md5sum` + `wc -c` + Node `Buffer` 逐字节统计（CRLF / loneLF / 末字节）；**未使用** `JS string.length` / `Python len(str)` 计算中文 UTF-8 字节；门禁脚本仅以只读方式运行
- 写盘声明：**未改任何源码、副本、门禁、部署件**；本文件是唯一新增交付物

---

## 0. 一句话裁决

**6QA9X 的权威源是 `publish-personal/fhes-workspace.html` = `<TOKEN_REDACTED>` / 1,849,396 B（2026-12-04 D4a 上线态）。**
根 `fhes-workspace.html`（`3c74c9eb…` / 1,849,964 B）是**已作废的陈旧副本**，不是真源；`fhes-personal.html`（`a6051f87…` / 1,441,439 B）是**已废弃 VP1.0 个人版产线的残留构建产物**，从未做过 6QA9X 的部署源。
因此「根真源与副本对齐」的正确方向是 **以 `publish-personal/` 的 8303f0df 反向回填上游副本**，而不是把 `publish-personal/` 回滚到根。

---

## 1. 结论表（每份文件的权威归属与目标指纹）

| 文件 | 当前 md5（前 8） | 当前字节 | 权威归属 | 目标指纹 | 处置 |
|---|---|---|---|---|---|
| `publish-personal/fhes-workspace.html` | `8303f0df` | 1,849,396 | **6QA9X 唯一权威源（事实源 + 部署源）** | 保持 `8303f0df…` / 1,849,396 | **保留，冻结** |
| `publish-personal/index.html` | `8303f0df` | 1,849,396 | 线上入口（`.genie` entryHtml）；= 权威源逐字节 | 保持 `8303f0df…` / 1,849,396 | **保留，冻结** |
| `publish-personal/family.html` | `8303f0df` | 1,849,396 | 权威源的部署同名件；= 权威源逐字节 | 保持 `8303f0df…` / 1,849,396 | **保留，冻结** |
| `fhes-personal.html`（包根） | `a6051f87` | 1,441,439 | 历史产物：VP1.0 个人版 `assemble('src/client',personal)` 残留 | 保持 `a6051f87…` / 1,441,439 | **保留为档案，⛔ 勿同步进 publish-personal** |
| `fhes-workspace.html`（包根） | `3c74c9eb` | 1,849,964 | 陈旧可读副本（Dec-1 旧 IA） | → `8303f0df…` / **1,849,396** | 待授权：从权威源 `cp -p` 回填 |
| `publish-client-v412/fhes-workspace.html` | `3c74c9eb` | 1,849,964 | 旧「 documented 真源」（V5.0.7 口径），现已停滞 | → `8303f0df…` / **1,849,396** | 待授权：回填并改写门禁口径 |
| `publish-client/fhes-workspace.html` | `3c74c9eb` | 1,849,964 | 陈旧可读副本 | → `8303f0df…` / **1,849,396** | 待授权：回填 |
| `web-client/family.html` | `52eb20bc` | 1,849,923 | 6QA9X 客户端**源槽位**（非部署源），应与部署件同字节 | → `8303f0df…` / **1,849,396** | 待授权：回填（解除 `_verify_webclient_slot.js` ① 红灯） |
| `web-client/index.html` | `4eec77cc` | 487 | 同源跳转 stub（`./family.html`），确实属于 6QA9X 槽位 | 保持 `4eec77cc…` / 487 | 保留 |
| `publish-client/index.html` | `f7ed5bab` | 1,474,869 | 旧 V3.9.118「AI 工作台」残留，**不在 6QA9X 权威链** | 无（不参与对齐） | 列为待清理，勿误当副本覆盖 |
| `.bck_pre_personal_fhes-workspace.html` | `c787c095` | 1,444,758 | V4.13 黄金快照（Oct-7 家庭版零回归基线） | 保持 | 档案保留 |

字节实测补充（Node Buffer）：权威源 CRLF=24,515、loneLF=0、末字节 `0x0D`；根 `3c74c9eb` CRLF=24,548、loneLF=0、末字节 `0x0D`；`web-client/family.html` CRLF=24,547。三者均为纯 CRLF，无行尾污染。

---

## 2. 四问裁决

### Q1｜6QA9X 真正权威源是哪一个？

**裁决：`publish-personal/fhes-workspace.html`（8303f0df）。** 四重证据：

1. **部署链实证**：`.wbapp_6QA9X2U5Kqo9y3DJ62Ehxf.genie` 明写 `name: 询易宝 · 家庭端` / `localDir: …/publish-personal` / `entryHtml: index.html`。线上入口就是 `publish-personal/index.html`，而它与 `fhes-workspace.html`、`family.html` 三者 md5 全等（均 8303f0df）。
2. **实施链实证**：`docs/FHES干预旅程实施规格_工程派单_V1.0_2026-12-03.md:11` 明写「真源 = …/publish-personal/fhes-workspace.html（下称 H）」；`_work_journey/_journey_apply.js:18-19,181` 的 `BASE` / `TARGET` 直指该文件，`writeFileSync` 只写它。
3. **QA 链实证**：`_work_d4a/QA_D4A_REPORT.md:8-9` 三副本 md5 全等 8303f0df；`docs/QA_D4b_routeA/QA_D4b_ROUTEA_VERIFY_REPORT.md:94,137` 明确「8303f0df 系 D4a 新值，非 D4b 漂移」。
4. **根文件被判废**：`docs/FHES_D4aD4b_双向可见_权威对账底稿_V1.0_2026-12-04.md:156` 原文——「`fhes-workspace.html` 指纹 `3c74c9eb…`/1,849,964 B（**记忆中已作废旧版**）」；同稿 §0 表以 `8284fce2…`/1,849,396 B（8303f0df 的 D4a 前态）为真源。

`fhes-personal.html` 不是权威源：`docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md:121` 实证它「恰等于 `assemble('src/client',personal)` 产物，且**不在 §1.2 六副本内**」，是「旧 `runBuild()` 产物残留于包根 + household 真源随后被单独二进制编辑」的分叉残留；`docs/FHES_P0-01_fid家庭数据模型_现状测绘_V20261103.md:54` 进一步证明 `src/` 已停更。它从未成为 6QA9X 的部署源。

### Q2｜为什么 publish-personal 里放的是 fhes-workspace.html 而不是 fhes-personal.html？

**裁决：历史演变 + 目录名惯性，不是随意命名混乱。** 时间线：

- **2026-10-07（VP1.0 立项）**：`docs/ARCH_询易宝个人版_增量_20261007.md:285-287,857-859` 设计的确实是「个人版第二产线」——`fhes-personal.html` → `publish-personal/fhes-personal.html` + `index.html` + `web-personal/` + `deploy-personal/`；`_sync_all92.js:4,28-32` 至今仍保留这一声明。
- **但个人版从未上线**：`.workbuddy/memory/MEMORY.md:14`「个人版尚未上线」、`:64` 待办「个人版独立应用待用户创建后 deploy」；`docs/FHES_P2-01_拆分包重构规划_V1.0_2026-11-10.md:42` 把它定性为「VP1.0 独立产线，暂不纳入重构」。
- **部署槽位约束促成目录复用**：`MEMORY.md:8` 记录「1 个 conversationId 严格绑定 1 个 appId」「沙箱单一绑定」；6QA9X 家庭端属另一会话。于是现成的 `publish-personal/` 目录被复用为 6QA9X 家庭端的静态站部署源——`.genie` 名称「询易宝 · 家庭端」即铁证。
- **产物内涵随之替换**：2026-10-24 起文档口径统一为「真源 `publish-client-v412/fhes-workspace.html` → 包根 + `publish-client/` → `publish-personal/family.html`（CSS-only min）」（`MEMORY.md:69`、`docs/FHES_B6_跨设备一致性_增量设计_V20261024.md:253,473`）；`publish-personal/index.html` 自 2026-11-07 起承载「全量 app」（`_verify_cloud_sep.js:180-191`、`contract_points.json:80`）。
- **2026-12-03/04 完成替换闭环**：工程派单直接以 `publish-personal/fhes-workspace.html` 为真源施工，三个同名 HTML 全等 8303f0df。原始 `fhes-personal.html` 从发布目录消失，只剩包根档案副本。

结论：**目录名 `publish-personal` 是 VP1.0 遗留外壳，内容早已是家庭版 6QA9X 客户端。** 把它理解为「个人版产线」会直接导致误同步。

### Q3｜「根真源与副本对齐」的正确方向与目标映射

**正确方向 = 以 `publish-personal/` 的 8303f0df 为源，向上游副本做前向回填；⛔ 禁止反向回滚。**

| 方向 | 具体映射 | 判定 |
|---|---|---|
| ✅ 正确 | `publish-personal/fhes-workspace.html`(8303f0df) → 包根 `fhes-workspace.html`、`publish-client-v412/fhes-workspace.html`、`publish-client/fhes-workspace.html`、`web-client/family.html` 全部回填为 8303f0df / 1,849,396 B | 保住线上功能，门禁 ①/㉑/㉗ 转绿 |
| ⛔ 错误 | 把 `publish-personal/{fhes-workspace,family,index}.html` 回滚为 8303→3c74c9eb / 1,849,964 B 以迁就旧门禁 | 线上回退旧 IA，见 §5 |
| ⛔ 严禁 | 跑 `_sync_all92.js` | 会用 `a6051f87`（个人版）覆盖 `publish-personal/index.html`，并用陈旧根件覆盖 `web-client/index.html`（`docs/V4.60.3_实现规格_顾问端外置数据管理.md:273`） |
| ⛔ 严禁 | 跑 `node _build.js` CLI | `runBuild()` 会用停更 `src/` 产物覆盖三个真源（`docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md:358,502` / S11） |

对齐后需同步刷新两处口径（本次不改，仅列出）：
- `_verify_cloud_sep.js:26`：把 `SRC` 从 `publish-client-v412/fhes-workspace.html` 改为 `publish-personal/fhes-workspace.html`（或保留四副本比对但期望值改为 8303f0df）。
- `contract_points.json:9,19,37,174` 的 `source` 字段、`:80,104` 注释中的陈旧指纹 `57885800`。
- 注：`_verify_cloud_sep.js` 另一红灯「㉗ 顾问端 `fhesCloudCons()` 已绑 lrDReX」与本对齐**无关**——顾问端现绑新云 `wbpk_VTpCS5dkUaWmo6a6m2t7S9`（`src/consultant/app.js:11854`），是门禁注释滞后，不应借本轮对齐顺手改掉。

### Q4｜web-client 槽位属于哪条产线？两门禁期望什么？

- **归属**：`web-client/` 属于 **6QA9X 家庭端产线的源槽位**（`contract_points.json:104` 原文：「部署源为 `publish-personal/`（index.html=全量 app），`web-client/` 仅作源槽位」），不是 VP1.0 个人版产线。`web-client/index.html` 的 487 B 同源 stub（`./family.html`，无顾问域残留）是 SEP-01 刻意保留的门禁取样点。
- **`_verify_webclient_slot.js`**：断言 ① `web-client/family.html` **字节等于 `publish-personal/family.html`**（`:18-19,41,75-86`）；④ 11 个同源资产 md5 与 `publish-personal/` 对齐；⑤ 资产闸 ≤1,850,000 B。实测当前 PASS=37 / FAIL=1，**唯一红灯就是 ①**（slot `52eb20bc` vs ref `8303f0df`）。即：它期望 `web-client/family.html` 前向对齐到 8303f0df。
- **`_verify_cloud_sep.js`**：把 `SRC = publish-client-v412/fhes-workspace.html` 当真源（`:26`），要求 `publish-personal/{fhes-workspace,family,index}.html` 与真源逐字节等价（`:27-33,164-191`）。实测 28/31，三红灯：㉑.4、㉗ 部署入口（都因 8303f0df ≠ 3c74c9eb）、以及无关的顾问端 lrDReX 断言。它期望的是**旧拓扑**；在 D4a 之后其「真源」定义已滞后，不能按字面回滚迁就。
- 两门禁共同指向：`publish-personal/` 是权威源/`deploy ref`，`web-client/` 是待对齐槽位。

---

## 3. 修正建议（按执行顺序，均需授权）

1. **冻结权威源**：将 `publish-personal/fhes-workspace.html` / `index.html` / `family.html` 三位一体锁定为 `8303f0df…` / 1,849,396 B / CRLF 24,515 / loneLF 0 / 末 `0x0D`，不得再以包根或 `publish-client-v412/` 覆盖。
2. **前向回填四份陈旧副本**（`cp -p`，逐份 md5+字节复核）：
   - `fhes-workspace.html`：3c74c9eb → 8303f0df（1,849,964 → 1,849,396 B）
   - `publish-client-v412/fhes-workspace.html`：同上
   - `publish-client/fhes-workspace.html`：同上
   - `web-client/family.html`：52eb20bc → 8303f0df（1,849,923 → 1,849,396 B）
3. **不参与对齐**：`fhes-personal.html`（档案）、`web-client/index.html`（stub）、`publish-client/index.html`（旧 V3.9.118 残留，另行清理）、`.bck_pre_personal_*`（黄金快照）。
4. **刷新门禁口径**（单独一轮，带变异验证）：按 Q3 列出的 `_verify_cloud_sep.js` 与 `contract_points.json` 位置改「真源」定义与注释指纹；刷新后必须复跑 `fhes_release_gate` / `cloud_separation` / `webclient_slot_ready` / `sep01_live_proof`，并做非假绿变异。
5. **顾问端红灯单列**：`fhesCloudCons()` 已换绑新云，`_verify_cloud_sep.js:196-198` 的 lrDReX 断言独立订正，勿混入本轮。
6. **长期正解**：在文档与脚本中显式声明「6QA9X 真源 = `publish-personal/fhes-workspace.html`；`publish-personal/` 是历史目录名，现为家庭端部署源」，消灭「根=真源」的误导口径。

---

## 4. 风险警示（贸然对齐会回退什么）

| 误操作 | 直接后果 |
|---|---|
| 把 `publish-personal/` 回滚到根 `3c74c9eb` | ① 家主页丢 `homeSubJourney` 容器（2→0）与「画像与报告」入口（1→0），回到「趋势中心 / 健康画像总览」旧 IA；② 干预旅程一级子页消失；③ D4a「顾问服务进程与内容」卡丢失，外置件从 `fhes-journey.b57a69ce.js`（37,979 B）退回 `d46189b6.js`（32,560 B）或无旅程；④ 线上已上线的 8303f0df 被覆盖为旧版，`sep01_live_proof` 动态比对将抓到线上回退。 |
| 让旧门禁「转绿」为目标 | 当前 `_verify_cloud_sep.js` ㉑/㉗ 与 `_verify_webclient_slot.js` ① 的红，本质是**门禁拓扑滞后**，不是线上产物错。按字面把产物回滚到 3c74c9eb 可让两门禁假绿，但会把线上新 IA 一起回退——这是最危险的假绿陷阱。 |
| 跑 `_sync_all92.js` | 用 `fhes-personal.html`（a6051f87 / 1,441,439 B）覆盖 `publish-personal/index.html`（线上入口），用陈旧根件覆盖 `web-client/index.html`；线上直接变成旧个人版。 |
| 跑 `node _build.js` CLI | `runBuild():236-249` 用停更 `src/` 产物覆盖 `fhes-workspace.html` / `fhes-personal.html` / `fhes-consultant-platform.html` 三真源，造成真实回归。 |
| 把 `publish-client/index.html`（f7ed5bab）当副本同步 | 该文件是 V3.9.118「AI 工作台」旧件，与 6QA9X 无关；误将其当作权威副本会引入第三套 HTML。 |
| 忽略资产闸余量 | 权威源 1,849,396 B 距 1,850,000 B 闸仅余 **604 B**；任何新增 UI/逻辑必须走外置件，主 HTML 只做 Buffer 定点替换。 |

---

## 5. 证据链（文件 + 行号 + 日志）

### 5.1 指纹实测（本轮只读取证）
- `md5sum` + `wc -c`：根 `fhes-workspace.html` = `<TOKEN_REDACTED>` / 1,849,964；`fhes-personal.html` = `<TOKEN_REDACTED>` / 1,441,439；`publish-personal/{fhes-workspace,family,index}.html` 三者均 `<TOKEN_REDACTED>` / 1,849,396；`web-client/family.html` = `<TOKEN_REDACTED>` / 1,849,923；`publish-client-v412` 与 `publish-client` 的 `fhes-workspace.html` 均 3c74c9eb / 1,849,964；`publish-client/index.html` = `<TOKEN_REDACTED>` / 1,474,869。
- Node Buffer 行尾统计：权威源 CRLF 24,515 / loneLF 0 / last 0x0D；根 CRLF 24,548；web-client CRLF 24,547。
- 目录存在性：`deploy-client/`、`deploy/`、`deploy-personal/`、`web-personal/` **均不存在**——`_sync_all92.js` 声明的 13 副本拓扑早已名存实亡。

### 5.2 部署与真源声明
- `.wbapp_6QA9X2U5Kqo9y3DJ62Ehxf.genie:1-5`（appId / 家庭端 / localDir=publish-personal / entryHtml=index.html）
- `docs/FHES干预旅程实施规格_工程派单_V1.0_2026-12-03.md:11-15`（真源=publish-personal/fhes-workspace.html；基线 84830307/1,849,143；Buffer 定点替换 + 三副本 cp -p）
- `_work_journey/_journey_apply.js:18-19,181`（BASE=TARGET=publish-personal/fhes-workspace.html，唯一 writeFileSync）
- `docs/FHES_D4aD4b_双向可见_权威对账底稿_V1.0_2026-12-04.md:13,110,156`（§0 真源 8284fce2/1,849,396；禁 `_sync_all92.js`、6 副本 cp -p；§10.4 根 3c74c9eb「已作废旧版」）
- `_work_d4a/QA_D4A_REPORT.md:7-9`（1,849,396 B；三副本 8303f0df；CRLF）
- `docs/QA_D4b_routeA/QA_D4b_ROUTEA_VERIFY_REPORT.md:94,137`（8303f0df 系 D4a 新值）
- `_qa_journey/QA_REPORT.md:16,122`（8284fce2 为 D4a 前态权威指纹）

### 5.3 门禁期望与当前状态（本轮只读实跑）
- `node _verify_webclient_slot.js` → `PASS=37 FAIL=1`，失败仅「① 槽位真身与 publish-personal/family.html 字节一致 [slot=52eb20bc ref=8303f0df]」，退出码 1。
- `node _verify_cloud_sep.js` → `total 31 / pass 28 / fail 3`：㉑.4（8303f0df vs 真源）、㉗ 部署入口（8303f0df vs 3c74c9eb）、㉗ 顾问端 lrDReX；退出码 1。
- `_verify_webclient_slot.js:18-19,41,75-86,121-137,139-143`（DEPLOY_REF=publish-personal；资产校验清单；闸值）
- `_verify_cloud_sep.js:26-33,164-191,196-198`（SRC=publish-client-v412；COPIES；㉗ 部署入口硬锁；顾问端断言）
- `contract_points.json:9,19,37`（source=publish-client-v412）、`:28,45`（family.html 资产闸/CRLF）、`:75-80,91-96,99-104`（三门禁注册与「部署源=publish-personal、web-client 仅源槽位」注释）

### 5.4 历史演变证据
- `docs/ARCH_询易宝个人版_增量_20261007.md:281,285-287,857-859,995`（VP1.0 个人版第二产线设计；fhes-personal.html → publish-personal 三副本）
- `_sync_all92.js:4-8,21-37`（13 副本 PAIRS；个人版 4 份、家庭版 5 份、顾问端 4 份；已陈旧）
- `docs/V4.60.3_实现规格_顾问端外置数据管理.md:273`（`_sync_all92.js` PAIRS 已陈旧，会覆写 publish-personal/index.html 与 web-client）
- `.workbuddy/memory/MEMORY.md:8,14,64,68-69`（单会话单 appId；个人版未上线；V5.0.7 客户端真源 publish-client-v412；四副本同步链、禁 `_sync_all92.js`）
- `docs/FHES_P2-01_拆分包重构规划_V1.0_2026-11-10.md:42`（个人版产线暂不纳入）
- `docs/FHES_WaveC_增量PRD_V1.0_2026-11-12.md:121`（fhes-personal.html = a6051f87/1,441,439 = `assemble('src/client',personal)` 残留，不在六副本内）
- `docs/FHES_P0-01_fid家庭数据模型_现状测绘_V20261103.md:54`（`_build.js` TARGETS 仍指向 `src/`，但 `src/` 已停更）
- `docs/FHES_WaveC_增量架构设计_V1.0_2026-11-12.md:358,502`（S11/R-14：禁跑 `_build.js` CLI，防覆盖三真源）
- `src/consultant/app.js:11854`（`fhesCloudCons()` 现绑 `wbpk_VTpCS5dkUaWmo6a6m2t7S9`，证明 `_verify_cloud_sep.js` ㉗ lrDReX 断言滞后）

---

## 附录：历史指纹链（便于后续对账）

| 时点 | md5（前 8） | 字节 | 说明 |
|---|---|---|---|
| 2026-10-07 | `c787c095` | 1,444,758 | V4.13 家庭版黄金快照（`.bck_pre_personal_fhes-workspace.html`） |
| 2026-10-07 基线 | `7c4883bc` | 1,419,723 | VP1.0 个人版当时实测（MEMORY.md:16）；个人版未上线 |
| 后续残留 | `a6051f87` | 1,441,439 | 包根 `fhes-personal.html` 当前值 = `assemble('src/client',personal)` 停更产物 |
| 2026-12-01 02:04 | `3c74c9eb` | 1,849,964 | 包根 / publish-client-v412 最后同步态（旧 IA，已作废） |
| 2026-12-03 13:58 | `84830307` | 1,849,143 | 干预旅程实施前基线（派单 §0） |
| 2026-12-03 15:39 | `82c36356` | 1,849,396 | 旅程 Round1 |
| 2026-12-03 15:50 | `8284fce2` | 1,849,396 | 旅程 Round2 定稿（外置件 d46189b6） |
| 2026-12-04 01:03 | `8303f0df` | 1,849,396 | **D4a 最终态 / 线上权威源**（外置件 b57a69ce） |
