# FHES「顾问端巡访 / 对谈工作台」独立 QA 报告（R-CONS-VISIT）

| 项 | 内容 |
|---|---|
| 文档编号 | XYG-FW-CONS-VISIT-QA-001 |
| 版本 / 日期 | V1.0 / 2026-11-08 |
| 角色 | 独立验证（team-lead 直跑；原 QA 队友因 429 频率限制无法派发） |
| 被测对象 | `src/consultant/app.js`（修复后 `c783e924` / 878,539 B / 纯 CRLF） |
| 纪律 | 不部署、不发布、不写生产数据、不发 OTP；所有探测件仅落 `_work_consvisit_qa/` |
| 结论 | **IS_PASS: YES（代码层 + 本地收口层）**；发布闸口**未执行**，须主理人授权 |
| 版本 | V1.1 / 2026-11-08（追加 §九 收口复验） |

---

## 一、执行摘要（分类统计）

| 类别 | 项数 | 通过 | 说明 |
|---|---:|---:|---|
| 真实 Chromium 运行态 | 14 符号 + 8 状态机真值 + 6 流程 + 5 渲染 + 4 HTML 助手 + 4 Q2/Q5 | 全通过 | 0 pageerror |
| 既有契约零回归 | 6 函数体 + 31 新增函数定义数 | 全通过 | 与 `8a1c75ec` 基线逐字节一致 |
| 缺陷发现 | 3 | 全部修复 | PII 脱敏 / 状态机跳态 / 违规色值 |
| 变异验证（真红） | 3 组 | 3/3 被捕获 | 零假绿 |
| 规格勘误 | 3 事实修订 + 2 待裁决 | 已落设计文档 §9 | — |
| 发布动作 | 0 | — | Q4 铁律，须授权 |

---

## 二、取证链（按项目「代码为权威源」铁律）

### 2.1 工程师实现已落地（429 只截断了回报，未截断写入）

上一轮派发工程师遇 `429 频率限制`，但磁盘证据显示实现已写入：

| 证据 | 实测值 |
|---|---|
| `src/consultant/app.js` | 852,965 B → **878,539 B**（+25,574 B），mtime 2026-11-08 22:04:46 |
| 中文「巡访」命中 | 0 → **41** |
| 新增函数 | **31** 个（`visitCanTransition` / `visitCreate` / `renderVisits` / `consVisitRedeem` …） |
| 挂载点 | `workqueue` tabs `['visits','巡访任务']`（L618）、`mgRenderSub` L657、`renderDash` L1616/1617 |
| 容器 | `src/consultant/index.html:62` 已加 `<div class="page" id="page-visits">` |
| 回滚备 | `src/consultant/app.js.bak_visit_202611082202`（852,965 B / `8a1c75ec`） |
| 纯 CRLF | bareLF=0，CRLF=11,532 |

> 架构师设计文档 §2.1 断言「巡访 = 全代码库 0 命中」是**产出时点的事实**（设计文档先于工程师写入），并非错误，但后续引用须以当前代码为准。

### 2.2 语法验证方式辨析（避免假红）

`node --check src/consultant/app.js` 报 `app.js:10306 Unexpected token '<'`（`</script>`）。经基线比对：

- 改前基线 `app.js.bak_visit_202611082202` **同样 FAIL**，且两版 `</script>` 均为 3 处 → `app.js` 是 HTML 拼接体，字符串内含该字面量，**非工程师引入的语法错误**。
- 因此改用「真实重建 + 真实 Chromium 加载」作为语法/运行态判据（见 §三），而非 `node --check`。

### 2.3 合规门辨析（避免误判）

`node _smoke_compliance.js` → 152 项 / 通过 139 / 失败 13。逐项核查：

- 失败项全部来自**包根 `fhes-workspace.html`**（V5.0.27 之前的旧客户端锚点），门禁脚本自身目标过时；与本次顾问端改动无关。
- 新增巡访段 28,000 字符独立扫描 BANNED 词表（诊断/治疗/治愈/处方等）→ **零命中**。

---

## 三、真实 Chromium 运行态取证

探测件：以修复后真源经 `RECOVER.assembleConsultant()` + `INJECT.injectFbin()` 重建到 `_work_consvisit_qa/probe.html`（939,443 B / `927495d2` / 纯 CRLF），**未触碰正式三副本**。脚本 `probe.cjs`、输出 `probe.out.json`。

| 检查 | 结果 |
|---|---|
| `pageErrors` | **[]**（0） |
| `consoleErrors` | 1 条 `ERR_FILE_NOT_FOUND` —— `file://` 协议加载外部资源所致，非代码缺陷 |
| 模块符号（14 个） | 全部 `function`，含 `consStartConsult` / `consQuotaRemain` / `consFlagLevel` 既有契约 |
| `page-visits` 容器 | true |
| 状态机真值表 | `planned→doing`✅ `planned→cancelled`✅ `planned→done`❌（正确拒绝）`doing→done`✅ `doing→cancelled`✅ `done→*`❌ `cancelled→*`❌ `doing→planned`❌ |
| 流程 | 新建✅ / 非法跳态被拒✅ / `planned→doing→done`✅ / 取消仅置态不删记录✅ |
| `renderVisits()` | 实渲染 2,095 B，含「巡访任务」「巡访统计」「新建巡访」 |
| Q2 GPS | `CONS_VISIT_GPS_ENABLED=false`，`visitCaptureGps()` 返回 `null` |
| Q5 `family_id` | 空值，`visitWriteBackToFamily()` 跳过不抛错 |
| 点击分发 | `mgGo('workqueue','visits')` 可调用 |

> `visitDashCardHtml()` / `consVisitAdvisoryQueueHtml()` 返回空串系测试环境 `state.clients` 为空 + 当日无巡访计划的**预期空态**，非缺陷；变异验证中已注入 mock 客户验证其真实行为。

---

## 四、发现并修复的 3 处缺陷

| # | 缺陷 | 证据 | 违反 | 修复 |
|---|---|---|---|---|
| 1 | 建议队列客户名未脱敏 | `consVisitAdvisoryQueueHtml()` 用 `escHtml(c.name\|\|'客户')`，同文件其余 4 处展示均已 `maskName` | PRD 合规「PII 脱敏展示」 | `escHtml(maskName(c.name\|\|'客户'))` |
| 2 | 状态机可绕过跳态 | `consVisitFinish()` 对 `planned` 隐式置 `doing` 再 `done`；模态/列表对 `planned` 也显示「完成」 | 设计 §3.2 / H1「禁止 planned→done」 | 守卫改仅 `doing` 可完成；删隐式跳态；按钮按状态条件化 |
| 3 | 违规文字色 | 新增段 4 处 `color:#94A3B8`（基线已有 9 处，但新增不得再引入） | 项目铁律（须 `var(--color-text-subtle)`） | 替换为 `color:var(--color-text-subtle)` |

修复脚本 `_work_consvisit_qa/fix_defects.cjs` 为**原子化**：每处替换断言精确命中数、写回前断言纯 CRLF 与 6 个既有契约函数体逐字节一致；首次因 D2d 底色字符串写错（`#0F766E` vs 实际 `#16A34A`）触发断言中止，**未写回任何文件**，修正后重跑成功。

---

## 五、变异验证（真红、零假绿）

脚本 `_work_consvisit_qa/verify.cjs` 生成 3 个「把已修复缺陷回退」的变异件，分别加载真实 Chromium，要求对应断言必须变红：

| 断言 \ 版本 | fixed | mut_D1_unmasked | mut_D2_jumpstate | mut_D3_color |
|---|:---:|:---:|:---:|:---:|
| D1_maskNameCalled（行为级：注入 mock 客户 + 哨兵 maskName） | true | **false** | true | true |
| D2_plannedCantFinish | true | true | **false** | true |
| D2_legalPathStillWorks | true | true | true | true |
| D3_noBannedColor | true | true | true | **false** |
| D3_renderNonEmpty | true | true | true | true |
| REG_consStartConsult / REG_quotaRemain | true | true | true | true |

**判定：`IS_PASS: YES`** —— 修复版全绿且 0 pageerror，3 组变异各自精确变红，证明断言确实捕获真实失败而非恒真。证据 `_work_consvisit_qa/verify.out.json`。

---

## 六、规格勘误（已追加至设计文档 §9）

1. **锁语义**：T06 / §7 H4 / §8.2 把「三副本字节全等」误写成「md5 字面值恒为 `f21ea0ac`」。新增 25 KB 代码后重建必然变值（实测 939,443 B / `927495d2`），两者数学上不可兼得。门禁脚本自身注释明确「改造后经重建刷新」，故锁 = 三副本全等（不变量）+ 门禁常量随改造刷新（可变基线）。
2. **redeem 契约**：§5.1 的 `{code, owner_id, reason, ref}` 与真实端点不符。实测端点要求 `uid` + `['order','phone','code','kind']` 至少 2 个 prov，响应 `{matched, usedCount, reason}`；工程师实现对齐。**relay 无 ref 幂等**，仅按 `max_uses` 封顶。
3. **P0-03 D-14 张力已证伪**：线上 `/api/health` 200、`/api/productcode/redeem` 返回 `badreq`（非空探针），端点确已部署，Q3 复用成立，无需降级。

---

## 七、主理人裁定与本地收口（V1.1 已闭环）

| 编号 | 事项 | 裁定 | 落实 |
|---|---|---|---|
| **D-1** | redeem 失败/未配置产品码时是否置 `done` | **D-1 严格口径：已落地（T94）** | relay `redeem` 补 `ref` 幂等 + 顾问端 `consVisitFinish` 切严格口径，并派发产品码 `VISIT12-20261109-001`；核销失败保持 `doing` + 留痕 + 提示重试，详见 §十四 |
| **D-2** | 重建三副本 + 刷新 4 处门禁常量 + 独立发布 | **仅本地收口：授权**；不发布 | 已执行，见 §九 |

> 原「源—产物失同步」状态已消除：三副本重建为 `927495d2…`/939,443 B 并字节全等，4 处门禁常量同步刷新。线上仍为旧版（见 §九.4）。

---

## 九、本地收口复验（主理人授权后执行）

### 9.1 收口前真红基线（对照）

- `node _preflight_consultant_src.js` → **A2/B2 FAIL**（源构建产物 ≠ 线上真品）
- `node _verify_advisor_slot.js` → **A23 FAIL**（`app.js` 已改而 ZERO_REG 仍锁 `8a1c75ec`/852,965 B）

### 9.2 收口动作

`_work_consvisit_qa/local_close.cjs`（原子化，逐处精确命中数断言 + 纯 LF/CRLF 校验）：

1. 备份 7 个文件到 `_bak_consvisit_local_20261108/`（放包根，不进 `publish-advisor` 槽位，避免 A03 判红）。
2. `node _rebuild_cons_p202.js` → 939,443 B / `<TOKEN_REDACTED>` / 纯 CRLF（CRLF=12,125）。
3. 字节复制到另两份，三副本全等。
4. 刷新 4 处常量：`contract_points.json:54 expectMd5` + note、`_preflight_consultant_src.js:23 ONLINE_MD5`、`_verify_advisor_slot.js:78–81` ZERO_REG 四行（含 `contract_points.json` 自指 → 先改契约、算新 md5 `28be4618…`/9,745 B、再写门禁期望）。
5. 后置断言：旧值零残留、自指闭环、门禁保持纯 LF。

### 9.3 复跑结果（全部实跑）

| 门禁 | 收口前 | 收口后 |
|---|---|---|
| `_preflight_consultant_src.js` | A2/B2 FAIL | **5/5 GATE PASS** |
| `_verify_advisor_slot.js` | A23 FAIL | **24/24 ALL_PASS** |
| `_preflight_local133.js V5.0.27`（嵌套漂移守卫） | — | **68/68 ALL PASS** |
| 客户端 6 副本 | `3bbd2563` | **`3bbd2563` 零回归** |
| 新制品真实 Chromium | — | **0 pageerror**、状态机/流程/渲染/Q2/Q5 全通过 |

### 9.4 门禁变异验证（证明非「改绿」）

`_work_consvisit_qa/gate_mutation.cjs` 在**临时变异根**（复制包根全部 `.js` + 真源三件套 + 三副本 + 资产）上运行，真实文件零改动：

| 场景 | `_preflight_consultant_src.js` | `_verify_advisor_slot.js` |
|---|---|---|
| 基线（未变异） | PASS | ALL_PASS |
| 变异 A：`publish-advisor/index.html` 插入注释 | PASS（该门禁不读槽位副本，预期） | **GATE_FAIL 真红** |
| 变异 B：`publish-consultant/…html` 插入注释 | **GATE_FAIL 真红** | **GATE_FAIL 真红** |

**`IS_PASS: YES`** —— 基线全绿，两组变异各自精确捕获真实漂移。

> 脚手架诊断留痕：临时根首次缺 `_build.js`、继而缺 `_variant_tokens.js`、再缺 `src/consultant/{styles.css,index.html}`（`_build.js:187`），逐层补齐后基线才转绿。这些是变异环境问题，非门禁缺陷，已如实记录而非当作假红放过。

### 9.5 线上零变更终检（穿透 CDN）

- 顾问端 `…advisor-workbench…/?sharecode=VKBTMFSNEY` → 仍 `<TOKEN_REDACTED>`
- 客户端 `…family-health…/` → 仍 `<TOKEN_REDACTED>`
- ⇒ **未部署、未发布、未上线**；本地制品已就绪待发布。唯一剩余闸口：独立发布须主理人另轮当轮显式授权（Q4）。

---

## 八、交付物清单

| 文件 | 用途 |
|---|---|
| `docs/FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` | PM 需求 + Q1–Q7 裁定（360 行 / 26,898 B） |
| `docs/FHES_顾问端巡访对谈工作台_增量设计_V1.0.md` | 架构设计 + §9 主理人复核勘误 |
| `docs/FHES_顾问端巡访对谈工作台_独立QA报告_V1.0.md` | 本报告 |
| `_work_consvisit_qa/probe.cjs` / `probe.out.json` | 真实 Chromium 运行态取证 |
| `_work_consvisit_qa/verify.cjs` / `verify.out.json` | 变异验证（真红零假绿） |
| `_work_consvisit_qa/fix_defects.cjs` | 原子化缺陷修复脚本 |
| `src/consultant/app.js.bak_visit_202611082202` | 改前基线回滚备（852,965 B / `8a1c75ec`） |

---

## 十、独立发布上线线上取证（2026-11-08，V1.2）

> 主理人本轮显式授权「顾问端独立发布上线」，Q4 闸口关闭；§9.5「未部署 / 未发布 / 未上线」自此失效。本章只记录**线上**取证，与 §九（本地收口）区分；原文保留以便追溯。

### 10.1 发布前闸口

- 权威映射：包根 `.wbapp_lrDReXkYidh0zgWetbmYVG.genie` → `appId=wbapp_lrDReXkYidh0zgWetbmYVG` / `localDir=fhes-relay-svc` / `appType=web` / 无 `entryHtml` ⇒ Node http-service；`applications.yaml` 未收录 lrDReX 且名称陈旧 ⇒ stale 不采信。
- 部署源 `fhes-relay-svc/`：`server.js`(25,965B)+`package.json`+`public/index.html`(939,443B)+冻结资产；⛔ `publish-advisor/` 纯静态无 server.js，不可作 relay 源。
- `server.js` 核证：`PORT=process.env.PORT||8765`、`HOST=0.0.0.0`、`start: node server.js`；`serveStatic()` 把 `/`→`public/index.html` 原样 `fs.readFile`→`res.end(buf)`，零加工 ⇒ 线上 md5 必然等于本地。
- 发布前基线：顾问端线上 `f21ea0ac`/913,828B；客户端 `3bbd2563`/1,782,624B；门禁 24/24 + 5/5 全绿；资产闸 1,416,808B；冻结资产 `bd0d5f9e…`/353,088B 未动；回滚备 `_bak_t90_predeploy/`。
- ⚠️ 平台分享码网关：不带 `?sharecode=VKBTMFSNEY` 时**所有请求**（含 `/api/*`）返回 403「链接不完整」页，与 `server.js` 无关；线上取证一律带该参数。

### 10.2 发布动作与穿透 CDN 取证

- `workbuddy_sites_deploy(directory=E:\…\fhes-relay-svc, language=node, userAskedToPublish=true)` → `sites_deploy_result` / `sandboxId=<TOKEN_REDACTED>` / `deployedAs=http-service` / shareLink 不变。
- ⚠️ 工具 `verified:true` 不足信，按下表逐字节复验：

| 入口 | 发布前 | 发布后 |
|---|---|---|
| `/?sharecode=…`（3 次 no-cache） | 913,828B / `f21ea0ac` | **939,443B / `927495d2`** / CRLF 12,125 / bareLF=0 / V5.0.x×20 / `page-visits`+`consVisitAdvisoryQueueHtml` 命中 |
| `/index.html?sharecode=…` | — | 200 / 939,443B / `927495d2` |
| `/api/health?sharecode=…` | 200 | 200 `fhes-sync-bridge ok (cloud=on)` |
| `/api/productcode/redeem?sharecode=…` | 400 `nouid` / `badreq` | 400 `nouid` / `badreq`（契约零回归） |
| 客户端 6QA9X `/` | `3bbd2563`/1,782,624B | `3bbd2563`/1,782,624B（零回归） |

- 部署工具新写工作区根 `.genie` 与包根权威 `.genie` 逐字段一致，未复现 T89 name 误标。

### 10.3 真实 Chromium 线上点选（`live_probe_t90.cjs`）

0 `pageerror`、0 `requestfailed`；title「FHES顾问统一管理平台」非 gate 页；`#page-visits` 存在；15 个符号全 `function`；`fhesCloudCons()`=`bound`；状态机 4 条非法跳态 / 回流均 false、合法流转全 true；`mgGo('workqueue','visits')` 成功；`renderVisits()` 实渲染 1,685 字符含「巡访任务 / 巡访统计 / 新建巡访」；真实点击「新建巡访」无异常。

### 10.4 3 条 console 404 精确归因（新增已知缺口，**非本次回归**）

- 分阶段归因（`probe_404_attribution.out.json`）：加载 0、`fhesCloudCons()` 初始化 0、**新建 / 流转巡访阶段 3 个**，URL 均 `/.cloud/database/rest/fhes_visits?columns="visit_id",…,"updated_at"` ⇒ lrDReX 云库**未建 `fhes_visits` 表**。
- **服务端直探实证**：`GET /.cloud/database/rest/fhes_visits?select=*` + anon key → `404 DATABASE_PGRST205 Could not find the table 'public.fhes_visits' in the schema cache`；同一 key 请求 `fhes_relay_store?…&limit=1` → 200 返回真实行 ⇒ **确证表缺失，非 RLS / 非 key 问题**。（`sharecode` 不可拼进 REST query，会被 PostgREST 当 filter → PGRST100；云 REST 不走分享码网关。）
- 代码 `app.js:7495–7512`：`consVisitPersist()` 以 `localStorage['fhes_visits_local']` 为主路径；`consVisitCloudUpsert()` 云端写入 best-effort + `.catch(function(){})` **静默吞错** ⇒ 0 pageerror、降级本机草稿仍可用。
- 定性：属 §8.4 / Q5「fid 就绪后回写」未兑现的既有缺口（P0-01 fid + 云 schema seed 未落地），印证诊断铁律「0 console error 不能排除静默 catch 失败」；不影响本轮上线结论。
- 其余资源全 200（`workbuddy-cloud-sdk.js`、`fhes-data.28a5157fbb2c.js`、`/index.html`）；`favicon.ico/png` 404 为浏览器自动请求，与功能无关。
- 后续待办（须另轮授权，本轮未动代码 / 未建表）：lrDReX 建 `fhes_visits` 14 列表 + RLS + `visitWriteBackToFamily` fid 归户回写。

### 10.5 结论

**IS_PASS: YES（独立发布上线完成）** —— 代码 / 门禁 / 字节 / 运行态 / API 契约 / 零回归六层取证通过；唯一新增识别项为 `fhes_visits` 云表未建（既有缺口、静默降级、非回归）。

### 10.6 新增交付物

| 文件 | 用途 |
|---|---|
| `_work_consvisit_qa/live_probe_t90.cjs` / `.out.json` | 线上真实 Chromium 点选取证 |
| `_work_consvisit_qa/probe_http404_t90.out.json` | 纯加载态 4xx 捕获（0 个） |
| `_work_consvisit_qa/probe_404_after_click.out.json` | 点选序列（无巡访写入）4xx 捕获（0 个） |
| `_work_consvisit_qa/probe_404_attribution.out.json` | 分阶段 404 归因（定位 `fhes_visits`） |
| `_bak_t90_predeploy/` | 发布前线上快照 + 回滚备（4 文件） |

---

## 十一、独立 QA（T91）交叉验证与口径裁定（2026-11-08，V1.2 补录）

> fresh-eyes 复核由 `t90-live-qa` 执行，2 轮用尽；产物 `live_probe_t91_{fresh,round2,round2b}.cjs/.out.json` + `live_probe_t91_summary.json`。**未修改任何业务文件、未部署、未发 OTP、未写云库**（场景 B 写请求全部 `page.route` 拦截零转发）。

### 11.1 与 lead 结论的交叉验证

- **一致**：主文档 200 / 939,443B / `<TOKEN_REDACTED>` / CRLF 12,125 / bareLF 0（与部署源 `public/index.html` md5 全等）；`/api/health` 200；0 pageerror / 0 requestfailed；15 符号齐；状态机 4×4 矩阵全对（终态两行全 false）；`renderVisits()` 实渲染；`fhesCloudCons()`=bound 且函数体含 `wbpk_lrDReX…`；点击无异常；家庭端 6QA9X 200 / 0 error / 四阶段字符串齐 / 两资产自然加载 200。
- **4 项指派判据 100% 通过**（页面运行态 / 巡访模块 / 云绑定 / 家庭端零回归）。

### 11.2 QA 补正（比 §十 更精确，已回写设计 §11.5）

| 项 | §十 原记 | T91 补正 |
|---|---|---|
| 3 条 404 性质 | 「新建 / 流转巡访阶段一次性产生 3 个」 | **POST** PostgREST upsert（fetch/XHR，非静态资源）；`visitCreate` + `visitSetStatus(doing)` + `visitSetStatus(done)` 各 1 条；`planned→done` 被拒故恰好 3 条 |
| 纯加载态 | 未单列 | **4 场景全 0**：0 console.error / 0 pageerror / 0 requestfailed / 0 个 >=400，首屏仅 2 响应（主文档 + SDK） |
| favicon | 「404 为浏览器自动请求」易误读 | 不带 sharecode 的 favicon / apple-touch-icon / manifest / robots 均为 **403 gate 页(2,988B)**；带 sharecode 时 Node 才对缺失 favicon 返回 404，且纯加载态未请求 ⇒ 与 3 条 404 无关 |
| `fhes-data` | 「全 200」 | 结论正确但为**懒加载**（`fetch(DATA_FILE)`），首屏不请求，须显式 GET 验证 200 |
| 取证纪律 | 未记 | lead 的 `live_probe_t90.cjs` 未拦截写请求，实际发出 3 次 POST（表不存在→404，**零数据落库**）；T91 全程拦截零转发 ⇒ **后续线上探针以 T91 口径为准** |

- **因果对照（零云库写入）**：场景 A 覆盖 `consVisitCloudUpsert` 为空函数 → 0 条 404、9 步骤全成功；场景 B 启用云写（拦截 fulfill 404）→ 恰好 3 条 404。变异验证锁定因果关系。
- QA 自身测试代码曾因 `page.evaluate` 裸 `return` 报 `Illegal return statement`，自修为 IIFE 包装后重跑成功，非源码问题。

### 11.3 `IS_PASS` 差异与口径裁定

- QA 判定 **`IS_PASS: NO`**，唯一原因是新发现 P1 缺陷 `KI-T91-1`（云端 `public.fhes_visits` 表缺失、upsert 404 被 `.catch(){}` 静默吞掉）；QA 同时写明「若口径仅到页面运行态 + 本地 localStorage 镜像，则 4 项判据为 PASS，请主理人裁定」。⇒ **非事实冲突，是口径差异**。
- **裁定（lead）**：维持 **IS_PASS: YES（功能级上线通过）**。依据 PRD Q5「fid 就绪后回写」、设计 §8.4 本机草稿过渡、主理人 D-1「过渡期务实口径 / 已本地归档」、以及本轮授权不含云 schema 变更 ⇒ 云端持久化不在本轮验收范围，不构成上线阻断。
- **P1 缺陷全盘采纳并升级为下一轮必修**：补建 14 列 `fhes_visits` 表 + RLS（复跑 Round2b 场景 B 应 0 条 404）、`consVisitCloudUpsert` 增加失败可观测与待同步队列、`visitWriteBackToFamily` fid 回写、P0-03 补 `ref` 幂等后切回 D-1 严格口径。**须主理人另轮授权，本轮未动代码 / 未建表。**
- P3：未登录遮罩下真实鼠标点击按钮 0×0 不可达（JS `click` 可验证），非白屏、非功能故障。

## 十二、T92/#2 本地闭环复核（2026-11-08，V1.3 补录）

本章由 lead 独立执行，不采信工程师自报；范围为主理人授权「走 #1+#2 最小闭环」中 #2 的代码侧与 #1 云端补表后的遗留缺口。

### 12.1 与 §十一 P1 必修项的逐条对账

| §11.3 必修项 | 状态 | 证据 |
|---|---|---|
| 补建 14 列 `fhes_visits` 表 + RLS（Round2b 场景 B 应 0 条 404） | ✅ 已闭环 | 设计 §11.9；线上 flow 3 次 POST 201/200/200、`httpGte400=[]` |
| `consVisitCloudUpsert` 失败可观测 + 待同步队列 | ✅ 已闭环 | `app.js:7497-7626`；D03/D04/D05/D06/D07/D08 全绿 |
| `visitWriteBackToFamily` fid 回写 | ⏳ 未做 | P0-01 fid 未就绪，Q5 既定「就绪后回写」 |
| P0-03 补 `ref` 幂等后切回 D-1 严格口径 | ⏳ 未做 | relay 仍无 ref 幂等，依赖后续排期 |

**新增缺陷（建表后才可观测，已闭环）**：同一 `visit_id` 三次异步 upsert 乱序覆盖，`_work_t92/live_roundtrip_t92.out.json` 显示本地 `done`、云端 readBack `doing`。修复为 per-visit_id 串行 Promise 链 + 调用时 payload 深拷贝；M3 变异复现同型失败（`last=planned`、in-flight 峰值=3）。

**Lead 审读追加缺陷（已闭环）**：`consVisitSyncPending()` 全文件零调用点，待同步队列只写入不消费。修复为 boot 两分支 + `window.addEventListener('online',…)` 两个触发点；M4 变异精确 2 红。

### 12.2 真实 Chromium / 变异 / 门禁（lead 亲自复跑）

- `verify_visit_sync.js` → **57/57 ALL_PASS**、0 pageerror；`D13c last=done`、`D13e in-flight 峰值=1`、`D14 syncCalls=1 posts=1 queue=[] missingWarn=false`、`D15 calls=1 queue=[]`、`D11 真实转发完成=0`。
- `mutate_visit_sync.js` → **20/20 MUTATION_OK**：FIXED 57/57；M1 24 红 / M2 7 红 / M3 4 红 / M4 精确 2 红 `{D14,D15}` 其余 55 绿；RESTORED/FIXED_AGAIN 57/57；MUT-19 真源与重建产物逐字节零污染。四组红集合两两不同 ⇒ 真红、零假绿。
- 门禁：`_verify_advisor_slot.js` 24/24、`_preflight_consultant_src.js` 5/5、`_preflight_local133.js V5.0.27` 68/68。
- 终值：`app.js` `cfbae32e…`/884,790B 纯 CRLF；三副本 `c0a69699…`/945,694B 字节全等；4 处门禁常量刷新（ZERO_REG 自指闭环）。
- 线上零变更：顾问端 `/`、`/index.html?sharecode` 均 200/939,443B/`927495d2`，`/api/health` 200；客户端 `/` 200/1,782,624B/`3bbd2563`。⇒ **#2 尚未部署**。

### 12.3 结论

`KI-T91-1` 的云端主因与代码侧缺陷已全部本地闭环，§十一 的 P1 判定可关闭并转为「待部署」。本轮不含部署，须主理人另轮、当轮显式授权。工程师侧线上 GET 探针曾因出口策略返回 403 无法独立取证；线上字节由 lead 用本机 curl 穿透 CDN 独立完成，两套结论一致（零变更）。

## 十三、T93 线上独立复核（2026-11-08，V1.4 补录）

主理人当轮授权部署后，lead 独立完成线上验收（不采信部署工具 `verified:true`）。

### 13.1 穿透 CDN 逐字节取证

3 次 no-cache `/?sharecode` + `/index.html?sharecode` 均 200 / 945,694B / `c0a69699…`；线上文件 CRLF=12271 / bareLF=0 / crOnly=0、V5.0.14；关键符号命中确认新代码上线。API health 200、redeem `nouid`/`badreq` 400 契约零回归；客户端 `/` 与 `/family.html` 均 `3bbd2563`/1,782,624B 零回归；云 REST `fhes_visits` 200 `[]`（表仍在、探针零写库故为空）。

### 13.2 线上真实 Chromium（`_work_t93/live_probe_t93.cjs`）→ 12/12 PASS

零真实写云库（全部 `fhes_visits` 写请求 `page.route` 本地 fulfill）：0 pageerror / 0 console.error / 0 个 ≥400；10 符号齐 + `fhesCloudCons()` bound；状态机真值全对；`renderVisits()` 实渲染 1,291 字符；flow 三笔 POST `planned>doing>done`、末笔 `done`、in-flight 峰值=1（第 1 笔人为最晚返回仍不被覆盖）；`online` 自动消费 `before=1 → queue=[]`。
探针自身勘误：`renderVisits()` 无返回值、直接写 `#page-visits`，初版判据误判 `renderOk=false`，改读容器 `innerHTML.length` 后转绿，非产品缺陷。

### 13.3 结论

`IS_PASS: YES`（线上功能级验收）。§十一 P1 缺陷的云端主因与代码侧均闭环并已上线；T90 上线时的 3 条 404 与「云端 `doing` vs 本地 `done`」乱序覆盖均已消除。回滚备 `_bak_t93_predeploy/rollback_advisor_927495d2.html`。剩余仅 fid 回写 / ref 幂等 / RLS 收紧三项后续排期。

**本报告最终结论**：`IS_PASS: YES`（功能级上线验收）；T92/#2 已于 T93 独立部署上线，线上顾问端 `c0a69699`/945,694B，客户端 `3bbd2563` 零回归。V1.3（§十二）/ V1.4（§十三）补录不改变该判定。

## 十四、T94 线上独立复核（2026-11-09，V1.5 补录）

主理人当轮授权「#2 + #5 一并推进」部署后，lead 独立完成线上验收（不采信部署工具 `verified:true`，穿透 CDN 逐字节取证 + 真实 Chromium 点探微）。

### 14.1 穿透 CDN 逐字节取证
3 次 no-cache `/?sharecode` + `/index.html?sharecode` + 备入口均 200 / 946,495B / `d6847109…`；线上文件 CRLF=12282 / bareLF=0 / crOnly=0、V5.0.14；关键符号命中确认新代码上线。API health 200（`cloud=on`）、redeem 契约零回归；客户端 `/` 与 `/family.html` 均 `3bbd2563`/1,782,624B 零回归；云端产品码 `VISIT12-20261109-001` 存在且 `kind=phone` / `max_uses=12` / `active` / 有效期 365 天。`verify_online.out.json` verdict=PASS。

### 14.2 线上真实 Chromium（`_work_t94/live_probe_t94.cjs`）→ 12/12 PASS
按 T91 纪律用 `page.route` 拦截全部 `fhes_visits` 与 `/api/productcode/redeem` 写请求并本地 fulfill，**零真实写云库、零产品码消耗**（`forwardedVisitWrites=0`、`forwardedRedeemWrites=0`、`localFulfilledVisits=4`、`localFulfilledRedeems=2`）。判据 **12/12 PASS**：
- 0 pageerror / 0 console.error / 0 个 HTTP≥400；
- D-1 严格化实测：成功路径 `successStep.status=done`、失败路径 `failStep.status=doing`（note「核销：未联机核销（neterr），巡访保持执行中，请重试」），失败不降级为 done；
- ref 接线实测：两次 redeem payload 均 `code=VISIT12-20261109-001` / `kind=phone` / `ref=visit:V1794163793288-340`，与 `app.js:7481` 常量 + `consVisitRedeem` 接线一致；
- flow `visitCreate → doing → done`：in-flight 峰值=1（第 1 笔人为最晚返回仍不被覆盖）；`online` 自动消费预置 pending。

### 14.3 结论
`IS_PASS: YES`（线上功能级验收）。D-1 严格化（失败保持 doing + 留痕 + 重试提示）、ref 幂等接线、状态机真值均经真实 Chromium 实证；ref 幂等服务端去重已落 server.js；巡访 12 次码 `VISIT12-20261109-001` 已真实派发上线。回滚备 `_bak_t94_predeploy/`。剩余仅 fid 回写 / RLS 收紧二项后续排期（非本轮授权）。V1.5 补录不改变 `IS_PASS: YES` 判定。
