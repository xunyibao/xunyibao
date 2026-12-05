# FHES 阶段 B · G1/G2/G3「fid 云端归户 + 完整 RLS 闭环」增量 PRD V1.1

| 项 | 内容 |
|---|---|
| 文档编号 | XYG-PR-STAGEB-FID-RLS-001 |
| 版本 / 日期 | V1.1 / 2026-11-11（V1.0 保留不删不改） |
| 代号 | 阶段 B（G1 云端归户 / G2 巡访回写 / G3 完整 RLS 闭环） |
| 归属 | 深圳市询祐阁管理顾问有限公司 |
| 作者 | 许清楚（产品经理 / fid-pm） |
| 状态 | ✅ 已按主理人 2026-11-11 回收的 **D-4 / D-5 / D-6 / D-7** 四项裁决完成回写，并据 **D-10**（档 1 本轮 + 档 2 中期）定稿；供权威对账底稿定稿使用 |
| 真根（唯一权威） | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（下称 PKG，下列路径均相对 PKG，操作先落 E: 盘） |
| 上位文档 | ① `docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`（状态口径，§5 G1/G2/G3、§6 裁决、§7 阶段 B）<br>② `docs/FHES_P0-01_实现权威对账底稿_V1.0.md`（§4.1~4.7 已做/递延分项边界）<br>③ `docs/FHES_P0-01_fid家庭数据模型_增量PRD_V20261103.md`<br>④ `docs/FHES_P0-01_fid家庭数据模型与迁移方案_V20261103.md`（§3.2.3 合并/§3.3.5 矩阵/§4.1 键族）<br>⑤ `docs/FHES_顾问端巡访对谈工作台_增量PRD_V1.0.md` / `…_增量设计_V1.0.md`（§6.1 fhes_visits DDL）<br>⑥ `docs/FHES_T94_ref幂等与巡访产品码_权威对账底稿_V1.0.md`（ref 幂等/串行写链）<br>⑦ `docs/FHES_lrDReX_fhes_visits_RLS收紧_对账与回滚_V1.0_2026-11-10.sql`（三策略骨架 + 4 项前置）<br>⑧ `docs/FHES_阶段B_G1G2G3_增量架构设计_V1.0_2026-11-11.md`（§20 三处差异 / §21 五问定解 / N-01~N-11 实证） |
| 证据基准 | 全程只读取证：真源 `publish-client-v412/fhes-workspace.html`（`43491b68` / 1,785,396B）、顾问端 `src/consultant/app.js`、relay `fhes-relay-svc/server.js`、docs 对账底稿；零代码改动、零门禁改动、零云库写入、零部署。<br>D-4 落点复核另见 `fhes-workspace.html:18405/18944-18960`、`app.js:6493`、`server.js:3/14-16/362-363`、`publish-advisor/workbuddy-cloud-sdk.js`（71,891B / SDK 无 claim 能力） |
| 性质 | **增量 PRD**，仅定义「要什么 / 怎么验收 / 谁拍板」；不写代码实现方案（归架构师），不修改任何 `.js/.html/.json` 源、门禁常量、云库、部署件。V1.1 同：仅文档回写 |
| 授权链 | **D-1**（启动完整实施轮，授权止于「出 PRD / 设计 / 底稿」）；**D-2**（N1 零 DDL）；**D-3**（P0-02 收口）；**D-4**（采用代码实证 fid 落 lrDReX）；**D-5**（不启动 S3、去桩顺延）；**D-6**（C→A 路线、claim 降中期）；**D-7**（G3 仅限 `fhes_visits`）。工程师动码须等权威对账底稿落盘；**部署仍须另轮当轮显式授权** |
| SLOGAN | 询健康之道，祐生命之光 |

---

## 变更记录（V1.1 · 相对 V1.0）

> **基线**：V1.0（`docs/FHES_阶段B_G1G2G3_增量PRD_V1.0_2026-11-11.md`，47,483 B）**保留不删不改**；本版仅按主理人 2026-11-11 回收的 D-4 / D-5 / D-6 / D-7 四项裁决回写，**未自行解释裁决、未增删产品目标、未改动红线**。
> **配套**：架构设计 V1.0 §20（Δ-1 事实层 / Δ-2 范围层 / Δ-3 可行性层）、§21（五问定解）、§1 N-01~N-11 代码实证；fid-pm 已完成 Δ-1 / Δ-3 / O-9 独立复核并回报 team-lead。

### A. 四项裁决 → 回写位置（逐条对应）

| 裁决 | 主理人结论（逐字要点） | 本文回写位置 |
|---|---|---|
| **D-4** 采用代码实证 | fid 键族经 relay 落 lrDReX、顾问端 0 触达 6QA9X；「两云不互通」**不推翻**，跨云内涵改为「顾问端 lrDReX JWT 无法读写 6QA9X 结构化表」；**派单 F5 不动**（V1.0「fid 落 6QA9X」为 PM 自行推断的落点，非主理人口径） | §6.1 落点段、§10「云端」/「双云口径」行、§1 Programming Language 括注、AC-G2-01 口径、AC-G1-04 坐标加注 |
| **D-5** 不启动 S3 | `saveToFid` 去桩顺延，归户能力全部由 relay `fid_*` 权威集合承接；零 6 副本重建 / 零资产闸 / 零四戳；AC-G1-02 改为「归户能力由 relay `fid_*` 权威集合提供且可写可读」；R-01 / PG-1 / US-1 去掉「必须去桩」P0 硬断言 | AC-G1-02、R-01、PG-1、US-1、§5.1 可验收②、§9 新增 X-9、§12 O-1 |
| **D-6** C→A 路线 | 短期方案 C（relay 服务端权威映射 + 应用层强制过滤，零 DDL、与阶段 B 同轮）→ 中期方案 A（成员关系表 + RLS 子查询，随 N1/D-2 授权轮）；claim 从「硬验收前置」**降为中期目标**；产品目标保留「跨家庭隔离真实生效 own 通 / foreign 42501 + 安全边界在服务端 + 留痕」三条，方案 C 须能保住；一人多家庭按成员关系多行裁定 | §5.3 L1、§7③、§10「G3 依赖」、R-06、AC-G3-03、§12 O-2 |
| **D-7** G3 仅限 `fhes_visits` | 其余 9 表归 N1 另案、`fhes_visits_family_read` 策略改造随 N1/D-2 独立授权轮；验收 = own 通 / foreign 42501 + 活跃链路零回归；§7 前置④「其余 9 表全放开」改为「本轮不触碰、归 N1」，消除与 D-2「零 DDL」张力 | §7④、§7③ 附带、§10「串行约束」、§12 O-3 加注、AC-G3-05 保持 |
| **D-10** 档 1 本轮 + 档 2 中期 | 归户载体定为档 1（relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*`，零独立 `fid_*` collection、零新增端点、零 relay 改动）；D-6「安全边界在服务端」对 G1 归户 blob 不成立（server.js:268 `/api/all` 全量裸返已实证），隔离退客户端 `fidConsentGate()` UI 判定 + `fid_audit` 留痕并登记「过渡期安全边界例外（随档 2/N1 关闭）」；`fhes_visits` 三策略 RLS 仍在服务端（G3 不打折）；O-12 裁定 AC 锚点由 fid-pm 定稿（与 fid-arch 复核） | AC-G1-02、AC-G3-03、R-01、PG-1、US-1、§5.1②、X-9、§5.3 L1、§7③、§12 O-2（Tier-2→Tier-1 措辞回写） |

### B. 8 处须回写清单（逐条闭合）

| # | 位置 | V1.0 表述 | V1.1 表述（按裁决） | 裁决 |
|---|---|---|---|---|
| 1 | §6.1 落点 | 「家庭端 fid 键族经 `fhesCloud()`（6QA9X）落盘…G2 本质是跨云写入/跨云映射」 | 「fid 键族经 relay 落 lrDReX、顾问端 0 触达 6QA9X；G2 = 同云权威归户 + 双云 JWT 互不识别」 | D-4 |
| 2 | §5.3 L1 | 「云端按 `family_id` claim 放行」 | 「短期 relay 服务端权威映射强制过滤（方案 C）；中期成员关系表 + RLS 子查询（方案 A）」 | D-6 |
| 3 | §10 依赖 | 「6QA9X 家庭端 fid 键族落盘通道 / JWT claim 签发方 / 跨云三选一 / 同触 `fhes-workspace.html`」 | 落点更正为 lrDReX `fhes_relay_store.users`；claim 降中期；双云口径精确化；本轮不动客户端 6 副本 | D-4 / D-5 / D-6 / D-7 |
| 4 | §12 O-1 | 「跨云写入通道四选一 / 默认本地镜像过渡」 | 「D-5：不启动 S3、去桩顺延、归户由 relay `fid_*` 权威集合承接、零 6 副本」 | D-5 |
| 5 | §12 O-2 | 「claim 由谁签发 / 默认单值 claim」 | 「D-6：C→A 路线、claim 降中期目标、前端不签发、一人多家庭按成员关系多行」 | D-6 |
| 6 | §11 AC-G1-02 | 「`saveToFid(fid,mid,data)` 返回 `{ok:true}` 且键可读」 | 「归户能力由 relay `fid_*` 权威集合提供且可写可读；去桩按 D-5 顺延、本轮不验收」 | D-5 |
| 7 | §11 AC-G2-01 | 覆盖「回写调用点」（隐含跨云写入语义） | 明确「同云权威归户 + 双云 JWT 互不识别，非跨云搬运」 | D-4 |
| 8 | §11 AC-G3-03 | 「JWT `family_id` claim 命中 `fhes_visits_family_read`」 | 「去掉 claim 硬前置；改为 relay 服务端强制过滤 + `fid_audit` 留痕 + 真实 JWT 直连探针」 | D-6 |

### C. 明确「不得改动」项复核

| 项 | 状态 |
|---|---|
| §2 F5（两云不可直读 / A1 本质是跨云写入的既有事实描述） | ✅ 逐字保留（含 F1~F6 与补充坐标段） |
| §8 红线 NF-1~NF-6 | ✅ 逐字保留 |
| §3 三个产品目标的正交性 / 目标名 / 可验收口径 | ✅ 保留；PG-1 仅去掉「去桩」这一**实现锚点**的 P0 硬断言（D-5 明文要求），目标框架不动 |
| §9 既有 X-1~X-8 | ✅ 逐字保留；仅新增 X-9（D-5 顺延说明，裁决明文允许「新增 D-5 顺延说明除外」） |
| AC-G1-04 判据 | ✅ 逐字保留；仅在第 6 列加注 `fhes-workspace.html:18944-18960` / `server.js:363` 坐标（正向印证 N-02） |
| §11.0「真红零假绿」判定标准、33 条 AC 的判据结构 | ✅ 逐字保留；仅改写 3 条 AC 口径（AC-G1-02 / AC-G2-01 / AC-G3-03），**AC 总数仍 33 条** |

> **AC 计数**：AC-G1-01~16（16）+ AC-G2-01~06（6）+ AC-G3-01~05（5）+ AC-NF-01~06（6）= **33 条**，与 V1.0 一致。

---

## 0. 一句话结论与增量边界

**结论**：B1 本地脚手架 + P0-01 缺口补全已部署，但 `saveToFid` 仍是 `fid_not_ready` no-op 桩（D-5 裁决本轮顺延）、顾问端 `visitWriteBackToFamily` 是空实现、lrDReX `fhes_visits` 只是「默认拒绝」骨架而非「按身份放行」。本轮要交付的是 **G1 云端归户与授权/可见性/迁移闭环 → G2 巡访按 fid 挂家庭成员 → G3 真实 JWT 下 own 通 / foreign 42501 的完整 RLS 闭环**，三者**必须串行**、一次性出底稿再动码。D-4 / D-5 / D-6 / D-7 已于 2026-11-11 裁决，本 V1.1 据此回写。

> **增量边界声明**
> - 本文只写 **产品目标 / 用户故事 / 可验收标准 / 契约口径 / 红线 / 依赖 / 验收清单 / 开放问题**；实现路径、键族内部拼接、跨云通道选型、JWT 签发方式归架构师。
> - ⛔ 不改任何代码 / 门禁 / 云库 / 部署件；⛔ 不跑 `_sync_all92.js`；⛔ 不整跑 `fhes_release_gate.js`；⛔ 不部署。
> - 已确认事实（§2）按 team-lead 口径**原样承接，不重复推翻、不凭空改写**；本文仅补充可回溯的代码坐标以便 QA 转用例。
> - V1.1 **仅按四项裁决回写**；V1.0 全文另档保留，不删不改、不覆盖。

---

## 1. 项目信息

| 字段 | 值 |
|---|---|
| **Language** | 中文（与用户需求一致） |
| **Programming Language** | 既有技术栈，本轮不引入新框架：客户端真源单文件 HTML 内联 ES5/ES6（`publish-client-v412/fhes-workspace.html`，V5.0.27，1,785,396B，纯 CRLF）；顾问端 `src/consultant/app.js`（纯 CRLF）；relay `fhes-relay-svc/server.js`（Node.js，纯 CRLF）；双云 PostgREST + RLS（**6QA9X 家庭端 / lrDReX 顾问端，两云不互通**）；localStorage 本地镜像。<br>〔D-4 括注〕fid 键族经 relay `/api/*` 落 lrDReX `fhes_relay_store`，顾问端 0 触达 6QA9X；`fhesCloud()`（6QA9X）仅承载 SDK 直连结构化表，详见 §6.1。<br>⛔ 项目为既有单文件部署架构、非新建工程，**不采用** Vite/React/MUI/Tailwind 脚手架；不改版本戳（保持 V5.0.27，四戳互锁） |
| **Project Name** | `fhes_stage_b_fid_cloud_rls` |
| **原始需求复述** | 为 FHES 阶段 B「G1/G2/G3 fid 云端归户 + 完整 RLS 闭环」实现轮产出一份增量 PRD，供架构设计与权威对账底稿使用；覆盖用户故事与可验收标准（归户/授权矩阵/可见性分级/跨端迁移/冲突合并）、G2 回写契约、非功能与红线、本轮不做边界、依赖与验收清单（可直接转 QA 变异用例、含「真红零假绿」判据）；只写一份文档，不动码、不动门禁、不动云库、不部署 |
| **七项裁决承接** | **D-1** 启动完整实施轮（当前=权威对账底稿阶段）；**D-3** P0-02 视为闭环（运营级配置中心不做，G4 销项）；**D-2** N1 其余 9 表只出凭证迁移设计、零 DDL；**D-4** 采用代码实证（fid 经 relay 落 lrDReX、F5 不动）；**D-5** 不启动 S3（去桩顺延、归户由 relay `fid_*` 承接）；**D-6** C→A 路线（claim 降中期、产品目标三条保留）；**D-7** G3 仅限 `fhes_visits`（9 表归 N1）。另：C1 独立运营后台不做、永久不设折扣、不走预付卡 |

---

## 2. 已确认事实基线（原样承接，不推翻、不改写）

| # | 已确认事实 | 可回溯坐标 |
|---|---|---|
| F1 | B1 本地脚手架 + P0-01 缺口补全**已部署**：客户端线上 `43491b68` / 1,785,396B；但 `saveToFid` 仍返回 `{ok:false, reason:'fid_not_ready'}`（no-op 桩）；顾问端 `src/consultant/app.js` 的 fid 键族 0 命中 | `fhes-workspace.html:23366-23370`；`:22814`/`:23097` 另有两处 `fid_not_ready` 兜底；`:23541` 调用点 `fhesFamilyArchive.saveToFid(null,uid,arc)` |
| F2 | P0-01 底稿 **§4.2 / §4.3 / §4.4 / §4.5 递延 P1**：FAMILY_TYPE 枚举新建、共享码→fid 映射、周表 fid 归属、顾问端家庭视图重建 | `FHES_P0-01_实现权威对账底稿_V1.0.md` §4；本轮将四项由「递延」升为 G1 的 P0 范围 |
| F3 | A1 `visitWriteBackToFamily` 为空实现：仅 `if(!v.family_id) return;` + 注释，**全库零调用点**；`family_id:''` 恒空 | `app.js:7987-7992`；`app.js:7668`（`visitCreate` 恒写 `family_id:''`）；`app.js:7669`（`advisor_id` 有来源 `CONS_ACCT.uid`） |
| F4 | lrDReX `fhes_visits` 三条 RLS 策略已落地并 `REVOKE anon`；顾问端仍用 `publishableKey(anon)`、snap 无 `advisor_id`/`family_id` 注入 → 云端写入被 **42501** 打回；本地 `fhes_visits_local` 主源不丢、`pending_sync` 留痕、云表 0 行 | `FHES_lrDReX_fhes_visits_RLS收紧…sql:14-34`；`app.js:10489-10496`（`wbpk_lrDReX…`）；`app.js:7560-7601`（snap 深拷贝、无归属注入）；`app.js:7495/7501`（local 主源 + pending 队列） |
| F5 | **两云不互通**：6QA9X（家庭端）与 lrDReX（顾问端）不可直读；**A1 / G2 本质是跨云写入**，本地镜像只能过渡 | 对账 V2.0 §8.3；`FHES_SEP-01_客户端云分离_实施规格与实测_V1.0.md` §2（T2 跨应用直读 `access_denied`） |
| F6 | 主理人 2026-11-11 裁决：**D-1** 启动完整实施轮；**D-3** P0-02 视为闭环（运营级配置中心不做）；**C1** 独立运营后台不做；**永久不设折扣**；**不走预付卡** | 对账 V2.0 §6 / §6.1 / §5 ⚪ |

> **补充坐标（不改变上述结论）**：顾问端已存在 **过渡期只读**的 fid 快照占位（`app.js:4116-4130` 读 `wb_fhes_fid_<fid>_meta/member/consent/report`，未归户时显示「本家庭尚未归户」；`app.js:6545-6577` `SELF_FID_RE=/^wb_fhes_fid_(.+?)_/`；`app.js:7114-7118` `pickSelfFidData`）。它是「读占位」，**不是** fid 归户写入 / `family_id` 绑定 / 授权闭环，与 F1「fid 键族 0 命中」的口径（功能级归户 0）不冲突；G1 仍需把这层占位升级为权威归户视图。

---

## 3. 产品定义

### 3.1 Product Goals（3 个正交目标，每条以「可验证」结尾）

| # | 目标 | 正交性 | 可验收口径 |
|---|---|---|---|
| **PG-1 归户** | 建立「个人 → 家庭 → 成员」两级云端归户模型：`fid` 成为家庭数据的唯一归属标识，归户能力由 relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*` 键族承接，档 1 零独立 `fid_*` collection（过渡期安全边界例外随档 2/N1 关闭；`saveToFid` 去桩按 D-5 顺延，不作为本轮 P0 硬断言），四项递延分项（F2）闭环 | 管「数据属于谁」 | 固定种子回归：`u_<uid>_*` 逐字节零丢失 + `wb_fhes_fid_<fid>_*` 可写可读可跨端；顾问端按 fid 聚合的成员数 = 客户端家庭组去重人数，**可验证** |
| **PG-2 授权与可见** | 成员授权矩阵（角色 × 数据域 × 动作）+ 数据可见性分级 + 冲突合并规则成文并**强制校验**，跨家庭 / 未授权读取一律拒绝 | 管「谁能看什么」 | `fid_A` 成员读 `fid_B` 键返回空/拒绝；`unrecorded`（无记录）按「须显式授权」处理；撤回/退出/解散三场景零删除轨迹，**可验证** |
| **PG-3 闭环** | 巡访记录按 fid 挂到家庭成员（G2），并在**真实用户 JWT** 下完成 lrDReX `fhes_visits` 的完整 RLS 隔离闭环（G3），同时不破坏本地主源与线上活跃链路 | 管「跨端写入如何被隔离地放行」 | 真实 JWT 探针：`own` 可读可写 / `foreign` 或空归属 → 42501（变异真红）；回写按 `visit_id` 幂等、失败可观测；三副本字节全等 + 门禁 A/B 零退化，**可验证** |

### 3.2 User Stories（7 条，格式 As a…I want…so that…；验收标准见 §5 / §6 / §7 / §11）

| ID | 用户故事 | 一句话验收 |
|---|---|---|
| **US-1** | As a 家庭主理人，I want 创建家庭并把成员归户到唯一 `fid`，so that 家庭数据的归属清晰、可治理 | 生成唯一 fid；成员 `mid` 挂 `fid`；归户能力由 relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*` 键族提供且可写可读，档 1 零独立 `fid_*` collection（过渡期安全边界例外随档 2/N1 关闭；`saveToFid` 去桩按 D-5 顺延，本轮不验收） |
| **US-2** | As a 家庭主理人/成员，I want 按「角色 × 数据域 × 动作」明确谁能读/写/管，so that 授权可书面化、可对账 | 矩阵每个 ⚠ 格以 `consent_status` 为唯一裁定；跨成员读取路径全部过判定点 |
| **US-3** | As a 家庭成员，I want 看到「谁能看到我的什么」并随时撤回，so that 隐私可控且不丢数据 | 可见性分级 L0~L4 可展示；撤回→脱敏/冻结、零删除、auditlog 留痕 |
| **US-4** | As a 已有本地数据的老用户，I want 旧本地键平滑迁移到 fid 键族，so that 跨设备/跨端不串号、零丢失 | 迁移前 dump `u_*` → 迁移后逐字节一致；回滚快照可用 |
| **US-5** | As a 多设备用户，I want 家庭打卡/复测历史按 id 合并而非整体覆盖，so that 云端副本不丢 | `checkins/reportsHistory` 按 id 并集、`logs/history` 按 at 去重并集，禁整体 LWW |
| **US-6** | As a 顾问，I want 巡访纪实按 `family_id` + 成员授权挂到家庭档案，so that 家庭视图能看到连续服务轨迹 | `visitWriteBackToFamily` 有真实实现与调用点；`visit_id` 幂等、重复回写不新增轨迹；失败留痕 |
| **US-7** | As a 平台/合规，I want 顾问端用真实 JWT 且 `own` 通 / `foreign` 42501，so that 「骨架≠闭环」被消除 | 三策略在真实 JWT 下按身份放行；anon 仍 42501；其余 9 表不因本轮被打断 |

---

## 4. 需求池（P0 / P1 / P2）

> P0 = 本轮必须（G1→G2→G3 串行闭环）；P1 = 应做（本轮可定口径、落地视预算）；P2 = 本轮不做（转 §9 边界）。

| ID | 优先级 | 需求 | 归属 | 依赖 | 验收要点 |
|---|---|---|---|---|---|
| R-01 | **P0** | 云端 fid 归户模型 + `fid` 唯一性（归户能力由 relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*` 键族承接，档 1 零独立 `fid_*` collection，过渡期安全边界例外随档 2/N1 关闭；`saveToFid` 去桩按 D-5 顺延，不作 P0 硬断言） | G1 | 底稿落盘 | PG-1 / US-1 / AC-G1-01~04 |
| R-02 | **P0** | 四项递延分项转 P0：FAMILY_TYPE 枚举 / 共享码↔fid 映射 / 周表 fid 归属 / 顾问端家庭视图重建 | G1 | R-01 | AC-G1-05~08 |
| R-03 | **P0** | 成员授权矩阵（角色 × 数据域 × 动作）+ 可见性分级 L0~L4 + 跨成员读取判定点 | G1 | R-01 | PG-2 / AC-G1-09~12 |
| R-04 | **P0** | 跨端迁移（旧本地键 → fid）+ 冲突合并规则（按 id / 按 at 并集，禁 LWW）+ 零丢失回滚 | G1 | R-01 | US-4/5 / AC-G1-13~16 |
| R-05 | **P0** | G2 回写契约：`fhes_visits` → 家庭成员挂载、幂等、失败可观测 | G2 | **G1** | §6 / AC-G2-01~06 |
| R-06 | **P0** | G3 四项前置：JWT 化 / snap 注入 `advisor_id` / `family_id` 注入 + 服务端权威过滤（短期方案 C；claim 降中期方案 A）/ 真实 JWT 探针 | G3 | **G1** | §7 / AC-G3-01~05 |
| R-07 | **P0** | 非功能红线全套（§8）：探针零真实写、埋点零 PII、术语逐处核对、部署授权、禁整跑发布闸 | 全程 | — | AC-NF-01~06 |
| R-08 | **P1** | 顾问端 fid 视图的「未授权域显式遮挡」交互细化、家庭指数历史快照可视化 | G1 | R-02 | 口径定，代码视预算 |
| R-09 | **P1** | 周→月汇入口径（X8，理论侧给口径后才可验收） | G1 | 理论口径 | 本轮仅搭数据落点，不实现业务规则 |
| R-10 | **P2** | P2-01 拆分包 / 运营级配置中心 / C1 独立后台 / AI 候选解释 / 渠道 UI | — | — | **本轮不做**，见 §9 |

---

## 5. 用户故事与可验收标准（五大主题）

### 5.1 家庭成员归户

- **键族**（承接 P0-01 迁移方案 §4.1，本轮不改命名）：个人云键 `wb_fhes_u_<uid>_*`（零丢失不变量）；家庭云键 `wb_fhes_fid_<fid>_*`（`_meta` / `_member_<mid>` / `_consent` / `_auditlog` / `_gate` / `_weekly` / `_report` / `_index` / `_shares`）；设备全局 6 键**不上云**。
- **归户规则**：`fid` 全平台唯一（`FG-` + owner 哈希 + 时间 + 随机，碰撞重抽）；每成员独占 `mid`；成员状态机 `active → exited / frozen → tombstone`（冻结/退出/解散均**不删轨迹**）；一人多家庭默认**家庭间隔离不互通**（D-6：按成员关系多行裁定）。
- **可验收**：① 新建家庭生成唯一 fid；② 归户能力由 relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*` 键族提供且可写可读，档 1 零独立 `fid_*` collection（过渡期安全边界例外随档 2/N1 关闭；`saveToFid` 去桩按 D-5 顺延，本轮不验收）；③ `u_*` 逐字节零丢失；④ 顾问端 `renderFamily`/`pickSelfFid*` 以 fid 为主索引聚合，成员数 = 客户端去重人数。

### 5.2 成员授权矩阵（角色 × 数据域 × 动作）

> 承接 P0-01 PRD §3.5 / 迁移方案 §3.3.5，**本轮不新增角色、不放宽 ⛔ 默认项**。动作：读 / 写 / 授权管理。单元格：✅ 允许 ｜ ⚠️ 经授权（`consent_status` 唯一裁定）｜ ⛔ 禁止 ｜ — 不适用。

| 角色＼数据域 | D1 家庭档案 | D2 成员基础 | D3 成员敏感(REF) | D4 家庭 Gate | D5 家庭周表 | D6 家庭报告 | D7 成员个人测评 | D8 授权/留痕 |
|---|---|---|---|---|---|---|---|---|
| **R1 personal** | — | 本人✅ | 本人✅ | — | — | — | 本人✅ | 本人✅ |
| **R2 owner 主理人** | 读✅写✅管✅ | 读✅写⚠(本人/代答) | 读⚠(仅已开REF) 管✅ | 读✅写✅ | 读✅写✅ | 读✅写✅ | 读⚠(仅已开REF) 写⚠(代答) | 读✅管✅ |
| **R2 member 成员** | 读✅ | 本人✅写✅ | 本人✅写✅(开关) | 读✅ | 读✅ | 读✅ | 本人✅ | 本人✅管(自己的) |
| **R3 entrepreneur** | ⛔(默认) | ⛔(默认) | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ | ⛔ |
| **R4 advisor 顾问** | 读⚠(经授权) | 读⚠(经授权) | 读⚠(仅授权REF) | 读⚠(经授权) | 读⚠(经授权) | 读⚠(经 rptConsent) | 读⚠(经授权) | 读⚠(审计) |

- **`consent_status` 四值**：`granted` 已授权 / `partial` 部分授权（仅已开 REF 子域）/ `withdrawn` 已撤回（脱敏冻结、不删）/ `unrecorded` 未授权【第四值】——**无记录 ≠ 已授权**，默认「须显式授权」。
- **REF-1~5 独立开关**：基础体质（身高/体重/腰围/臀围/孕况/BMI/WHR/WHtR）、三魂七魄、家道叙事、探微明细、个人报告原文；各自可随时撤回。
- **可验收**：每个 ⚠ 格在跨成员读取路径（含顾问端下钻）都有 `fidConsentGate` 类判定点；`unrecorded`  attempted 读返回拒绝/空；矩阵评审签字后冻结。

### 5.3 数据可见性分级

| 级别 | 名称 | 覆盖范围 | 谁可见 | 云端对应（G3） |
|---|---|---|---|---|
| **L0** | 本人私有 | `wb_fhes_u_<uid>_*`、成员个人测评 D7、探微明细 | 仅本人；主理人/顾问均不可见 | 不进 fid 键族、不进埋点 |
| **L1** | 家庭内可见 | `fid` 家庭级快照：`_meta/_gate/_weekly/_report/_index` | 家庭内 active 成员（读），owner 写 | **短期（档 1 过渡期，D-6）**：归户键族落 `DB.users[uid].selfData` 兄弟键（零独立 `fid_*` collection、零 relay 改动），跨家庭可见性由客户端 `fidConsentGate()` UI 判定 + `fid_audit` 留痕，并显式登记「过渡期安全边界例外」（随档 2/N1 关闭）。**中期（方案 A，随 N1/D-2）**：成员关系表 + RLS 子查询，支持一人多家庭多行。`family_id` claim 由硬验收前置**降为中期目标** |
| **L2** | 授权可见 | D2 成员基础 / D3 REF 敏感 | 本人 + 已单独授权方（`granted/partial` + 对应 REF 开关） | 须 `consent_status` 判定点 |
| **L3** | 顾问授权可见 | R4 顾问可下钻的数据域 | 仅经授权顾问，`advisor_id` 与 `family_id` 双键匹配 | `fhes_visits_advisor_owner` / `fhes_visits_family_read`（后者策略改造本轮不触碰、随 N1/D-2，D-7） |
| **L4** | 冻结/脱敏 | `withdrawn` / `exited` / `tombstone` | 仅审计（脱敏/冻结视图），**不删除轨迹** | auditlog 结构化留痕 |

- **默认 = L0**；升级到 L2/L3 须显式授权；撤回降为 L4 不降为「删除」。
- **可验收**：构造 `fid_A` 成员读 `fid_B` 的 L1~L3 键 → 返回空/拒绝；构造 `withdrawn` 域 → 无删除、有 auditlog；本轮 G3 的 `fhes_visits` RLS 须保住「own 通 / foreign 42501 + 留痕」并在 PostgREST 服务端裁定；G1 归户 blob 的「安全边界在服务端」退为档 1 过渡期客户端 `fidConsentGate()` 判定例外（随档 2/N1 关闭），不得误读为「整个产品无服务端安全边界」。

### 5.4 跨端迁移（旧本地键 → fid）

| 旧键（现状） | 新键（目标） | 迁移动作 | 不变量 |
|---|---|---|---|
| `u_<uid>_family.group` | `wb_fhes_fid_<fid>_meta` | 抽取家庭信息，原 `u_` 处留引用 | `u_*` 逐字节一致 |
| `fam_<fid>_member_<mid>` / `fhes_gate_f_<fid>` | `wb_fhes_fid_<fid>_member_<mid>` / `_gate` | 统一前缀纳入 fid 族 | 保留原值 |
| `wb_fhes_weekly_energy`（设备全局 25 项） | `wb_fhes_fid_<fid>_weekly` | 改 fid 键 + 进同步白名单 | 家庭级一份（Q6 默认） |
| 4 套散字段 `rptConsent`/`familyConsentAt`/`biConsentAt`/`proxyAllowed` | `wb_fhes_fid_<fid>_consent` | 收敛统一层，`unrecorded` 兜底 | 语义不丢失 |
| ≤50 条自由文本 LWW `logs` | `wb_fhes_fid_<fid>_auditlog` | 结构化事件 + 按 at 去重并集 | 不删历史 |

- **流程**：全量导出 → 逐项迁移 → 固定种子回归比对 → 失败回灌回滚快照；`fidMigrateOnce` 幂等（重复执行不产生第二份）。
- **跨端同步雷区**：`selfCloudData`/`arbitratePush`/`arbitratePull`/`_syncPrefix` 前缀白名单须纳入 `wb_fhes_fid_<fid>_`（否则 fid 键整段丢弃）；设备全局 6 键保持不上云。
- **可验收**：迁移前后 `u_*` 逐字节一致；fid 键随 `selfData` 上云且可 `GET /api/all` 读回；换设备后家庭快照不丢。

### 5.5 冲突合并规则

> 承接迁移方案 §3.2.3（D-09 / D-11）。**⛔ 禁止整体 LWW（A 覆盖 B）**，否则云端副本必丢、威胁零丢失不变量。

| 数据类 | 合并规则 | 冲突裁决 | 禁止 |
|---|---|---|---|
| `checkins` / `reportsHistory` | **按 id 并集**（upsert by id，保留较新 `at`） | 同 id 取 `at` 较新者，双方条目都保留 | 整组覆盖 |
| `logs` / `history` / `auditlog` | **按 at 去重并集** | 同 `at` 去重，其余全保留 | 截断 ≤50 条 |
| `meta` / `consent` | 字段级 `at` 较新者胜 | `withdrawn` **优先**（冻结不可被云端旧 `granted` 覆盖） | 用旧授权复活已撤回域 |
| G2 巡访回写 | **按 `visit_id` upsert**（详见 §6） | 同一 `visit_id` 串行写链，不新增第二条 | 乱序并发覆盖 |
| 撤回/退出/解散 | 冻结优先于合并 | 任何合并不得产生物理删除 | `null` 掉字段 |

- **可验收**：双端各写不同 id 的打卡 → 合并后两端条目都在；同一 `visit_id` 三次异步 upsert 后云端终态 = 本地终态（T92/T94 串行链口径）。

### 5.6 UI Design Draft（基础布局，仅描述功能，不重写既有逻辑）

```
┌─ 客户端·家庭视图（以 fid 为主索引）───────────────────┐
│ 家庭：<fid>  类型：<FAMILY_TYPE>  主理人：<owner uid>   │
│ 成员：[本人✅][父⚠已授权2域][子🔒未授权]  [邀请/管理] │
│ 家庭级快照：Gate 27题 | 周表25项 | 报告 | 指数(有历史) │
│ 我的可见性：L0 本人私有 / L2 已授权域 / L4 已冻结域    │
└──────────────────────────────────────────────────────┘
┌─ 顾问端·家庭视图（过渡占位升级为权威归户）────────────┐
│ 家庭 <fid>：成员 N 人（=客户端去重人数）  [按授权过滤] │
│  ├ 家庭档案 L1（经授权）   ├ 成员下钻 L2（已开REF）   │
│  └ 巡访轨迹 L3：V… 电话/上门 · done · 已归户 [幂等]   │
│  未授权域：显式遮挡 ▒▒▒（不显示、不占位报错）         │
└──────────────────────────────────────────────────────┘
```
> 沿用既有 `card / card-h / card-b` 样式；不新增导航组、不改 `applyNavVisibility` 门禁语义；本 PRD 不产出高保真视觉稿。

---

## 6. G2 回写契约（`visitWriteBackToFamily` / `fhes_visits` → 家庭成员）

### 6.1 契约定位

- **现状**：`app.js:7987-7992` 为占位空实现（`if(!v.family_id) return;`），**全库零调用点**；`visitCreate` `app.js:7668` 恒写 `family_id:''`。
- **本轮契约**：G1 就绪后，巡访记录须按 **`fid` + `mid`** 挂到家庭成员档案，且**先经成员授权**（R-CONS-VISIT Q5 已裁定「fid 就绪后回写、回写前需成员授权」）。
- **落点与跨云口径（D-4 裁决）**：fid 键族经 relay 落 **lrDReX**（`fhes-workspace.html:18944-18960` `pushSelfCloud()` → `POST /api/user/:id` → `server.js:363` → `pUpsert('users')` → `fhes_relay_store`；`rebuildFrom` `:52` 载回 `DB.users`），顾问端 **0 触达 6QA9X**；`fhesCloud()`（`fhes-workspace.html:15785-15795`，6QA9X）仅用于 `profiles` / `quick_life_results` / `fhes_events` / `fhes_fbin_deep_bank` 等 SDK 直连结构化表，`saveToFid` 桩注释（`:23368`）「经 fhesCloud 写入」为**未实现意图**、函数恒返回 `fid_not_ready`。**两云不互通（F5）不推翻**；跨云内涵精确化为「**顾问端 lrDReX JWT 无法读写 6QA9X 结构化表**」。因此 G2 是 **同云权威归户 + 双云 JWT 互不识别**，**而非「fid 数据从 6QA9X 搬到 lrDReX」**。通道实现归架构师（架构设计 §21 档 1：复用既有 `GET /api/all` → 改 `selfData` 兄弟键 → `POST /api/user/:id`，零新增端点；档 2 为中期授权轮）。本地 `fhes_visits_local` 主源只能过渡，不得当作闭环。

### 6.2 字段清单（源 = `fhes_visits` DDL，见巡访增量设计 §3.1 + `visitCreate app.js:7665-7679`）

| 字段 | 类型 | 回写角色 | 是否进家庭档案 | 约束 |
|---|---|---|---|---|
| `visit_id` | text PK | **幂等键 / 挂载唯一键** | ✅（作为轨迹 id） | 与 T94 `ref:'visit:'+visit_id` 同口径 |
| `family_id` | text（默认 `''`） | **归户主键**（= `fid`） | ✅ | G1 注入后非空；空值一律跳过且留痕，不得静默 |
| `owner_id` | text not null | 客户 `accountId` → `mid` 映射 | ✅（映射为成员槽位） | 过渡键保留，不删除 |
| `advisor_id` | text not null | 执行顾问 | ✅（元数据） | 须 = 登录 JWT `auth.uid()`（G3 前置②） |
| `kind` | `phone`/`onsite` | 纪实类型 | ✅ | 不改变 `consVisitRedeem` 的 `kind:'phone'` 固定口径 |
| `plan_at` / `exec_at` | timestamp | 时间轴 | ✅ | ISO 字符串 |
| `status` | `planned/doing/done/cancelled` | 状态机 | ✅ | `planned→doing→done` 合法；`planned→done` 拒；终态不回流 |
| `note` | text | **纪实正文** | ✅（脱敏后） | 过合规词表、禁医疗化、**PII 脱敏**（`maskName/maskPhone`） |
| `linked_consult` | text | 关联对谈 id | ✅（可选） | — |
| `gps_lat` / `gps_lng` | double / null | 位置 | ⛔ 不进 | Q2 已裁定默认不采集（`CONS_VISIT_GPS_ENABLED=false`） |
| `created_at` / `updated_at` | timestamp | 审计 / 合并裁决 | ✅ | `updated_at` 单调，冲突取较新 |
| `redeem_note` 等核销字段 | — | 核销留痕 | ⛔ 不进家庭档案 | 属 P0-03 交易域，不混入归户 |

> **挂载键口径（产品级）**：`wb_fhes_fid_<fid>_member_<mid>_visit_<visit_id>` 或等价的家庭档案 `fid` 子键；**以 `fid` 定位家庭、以 `owner_id→mid` 定位成员、以 `visit_id` 定位单条轨迹**。键的最终拼接由架构师定稿，本文只约束「三键齐备且唯一」。

### 6.3 幂等与重复回写语义

| 场景 | 语义 | 判据 |
|---|---|---|
| 首次回写 | 按三键插入一条轨迹 | 家庭档案出现 1 条、内容 = 脱敏后 `note` |
| **同一 `visit_id` 重复回写**（网络重试 / 状态更新 / 再次点完成） | **upsert 覆盖，不新增第二条、不重复计数** | `count(visit_id)=1`；`created_at` 不变、`updated_at` 变 |
| 状态机变更触发回写 | `doing→done` 回写更新状态；`done/cancelled` 终态不回流 | 终态再回写被拒或 no-op，不产生新轨迹 |
| 并发同 `visit_id` | 沿用 `_consVisitEnqueue`（`app.js:7540-7559`）**串行写链**，前一笔 settle 后才发下一笔 | 云端终态 = 本地终态（无 `last=planned` 乱序覆盖） |
| 撤回授权后回写 | 停止新回写，**已有轨迹保留**（L4 冻结，不删） | 无删除操作；auditlog 留「回写冻结」事件 |
| 与 T94 `ref` 幂等关系 | `visit_id` 是**同一业务幂等根**：核销用 `ref='visit:'+visit_id`，归户回写用 `visit_id`；两者不得各自另立序号 | 同一 `visit_id` 核销仅扣 1 次、归户仅 1 条 |

### 6.4 失败可观测性

- **主源不丢**：`localStorage 'fhes_visits_local'`（`app.js:7495`）为权威主源，任何云写失败先落本地、后重试。
- **待同步队列**：`fhes_visits_pending_sync`（`app.js:7501`）仅存**去重 `visit_id` 字符串（零 PII）**；失败即 `_consVisitPendingAdd`，成功即 `_consVisitPendingRemove`；`consVisitSyncPending()` boot 两分支 + `online` 事件已补触发点（T91）。
- **零静默**：所有失败路径必须 `console.warn`（禁止空 `catch` / 空 `.catch`），42501 / `cloud-unavailable` / `neterr` 分类留痕；**云表 0 行不得被误判为写入成功**。
- **状态与提示**：核销未成功（D-1 严格口径）时 `status` 保持 `doing`、写 `redeem_note`、给出重试提示；归户回写失败不影响巡访主流程，但须在顾问端可见「待同步 N 条」。
- **可验收**：注入云写失败 → 本地记录仍在、pending 队列含该 `visit_id`、控制台有 warn、无 PII 落队列；恢复网络 → 自动消费、队列清空、云端恰 1 行。

---

## 7. G3 完整 RLS 闭环的产品验收口径（四项前置）

> lrDReX `fhes_visits` 三策略骨架（已落地）：`fhes_visits_advisor_owner`（FOR ALL TO authenticated, `advisor_id = auth.uid()`）、`fhes_visits_family_read`（FOR SELECT TO authenticated, `family_id <> '' AND family_id = coalesce(auth.jwt()->>'family_id','')`）、`fhes_visits_service_all`（service_role）、`REVOKE ALL … FROM anon`。**骨架 = 默认拒绝 ≠ 按身份放行**。

| 前置 | 产品要求（本 PRD 只写「要什么」） | 可验收 |
|---|---|---|
| ① JWT 化 | `fhesCloudCons()` 从 `publishableKey(anon)`（`app.js:10489-10496`）改为携带**真实用户 JWT**；anon 写入仍恒 42501 | `own` 通 / anon 42501 |
| ② snap 注入 `advisor_id` | `consVisitCloudUpsert` 的 `snap`（`app.js:7563/7575-7585`）须注入 `advisor_id = 登录 uid`，否则 `WITH CHECK` 恒 false | 非空且与 `auth.uid()` 一致 |
| ③ `family_id` + 可见性放行（**D-6**） | G1 归户后 `visitCreate` 的 `family_id` 由 `''` 改为真实 `fid`；**claim 由「硬验收前置」降为中期目标**：短期走档 1 过渡期方案（归户键族落 `DB.users[uid].selfData` 兄弟键、跨家庭可见性由客户端 `fidConsentGate()` UI 判定 + `fid_audit` 留痕，显式登记「过渡期安全边界例外」随档 2/N1 关闭，零 DDL、零 relay 改动），中期走方案 A（成员关系表 + RLS 子查询，随 N1/D-2 授权轮）；一人多家庭按成员关系多行裁定；前端不签发 claim（SDK 无该能力） | family 视角可读 own 家庭轨迹；foreign / 未授权 fid 被客户端 `fidConsentGate()` 判定拦截并写 `fid_audit` 留痕（G3 的 `fhes_visits` RLS 仍在 PostgREST 服务端裁定，`family_read` 因 claim 降中期暂不命中）；真实 JWT 直连探针 `own` 通。产品目标：own 通 / foreign 42501 + 留痕由 `fhes_visits` RLS 在服务端保住；G1 归户 blob 的「安全边界在服务端」本轮退为过渡期客户端判定例外（随档 2/N1 关闭），不得误读为「整个 G3 无服务端安全边界」 |
| ④ 其余 9 表（**D-7**） | **本轮不触碰**，归 N1 / D-2 独立授权轮（零 DDL）；`fhes_visits_family_read` 策略改造亦随 N1/D-2；本轮 G3「完整 RLS 闭环」**仅限 `fhes_visits` 一张表**，消除与 D-2「零 DDL」的张力 | own 通 / foreign 42501 + 活跃链路零回归（线上 GET 仍 200、T94 / P2-02 / email_queue 不中断）；与 D-2「零 DDL」无张力 |

- **真实 JWT 探针判据**（A17(b) 骨架）：`own` 可读可写；`foreign`（他顾问/他家庭）或空归属 → `42501`；去掉任一前置的变异件必须精确变红（§11 AC-G3）。
- **N2 空窗恢复**：G3 同轮恢复巡访云端写入并做线上写入取证；**取证探针零真实写云库**（§8）。

---

## 8. 非功能与红线（每轮复用，本轮强制）

| # | 红线 | 具体要求 | 违反后果 |
|---|---|---|---|
| **NF-1** | **探针零真实写云库** | 线上取证用 headless Chromium `page.route` 拦截 `fhes_visits` 及 `/api/*` 写请求并本地 fulfill，`forwardedVisitWrites=0`；零 INSERT/UPDATE/DELETE、零核销、零产品码消耗；正式 12 次码 `VISIT12-20261109-001` **只做只读存在性校验**，不得用于 redeem 实证（用一次性 QA 影子码或本地 relay） | 真实污染云库 / 消耗额度，验收作废 |
| **NF-2** | **埋点红线（不得记录 PII）** | `fid_`/`wb_fhes_fid_<fid>_*` 键族**不进埋点**；埋点保持个人级 `u_<uid>_`；前端埋点**不得携带家庭关联**（不得出现 `fid`/`family_id`/`member_id`/姓名/手机/账号）；payload 仅行为语义字段、`hashUid` 已脱敏（P1-03 §C4/§P5）；G1/G2/G3 新增任何埋点须先过此红线 | PIPL 违规，一票否决 |
| **NF-3** | **合规术语「测察练调陪证」逐处核对** | 遵循非医疗口径：筛查→识别、亚健康→身心耗损、症状→信号、体检→医学检查、修复→复原/涵养、调理→调衡、诊断→评估；禁「治愈/治疗/疗法/确诊/处方/折扣」等受限词。**逐处核对、⛔ 禁草率全局替换**；N9「折扣」文案残留落在带 hash 的冻结外部资产上，**不并入本轮**（另轮单独决策，须换文件名/查询串 + 全套门禁） | 合规门 154/154 变红 |
| **NF-4** | **部署须当轮显式授权** | D-1 授权止于「出 PRD / 设计 / 底稿」；**工程师动码须等权威对账底稿落盘**；任何部署/发布/上线须主理人**另轮单独**显式授权，不得随其他发布顺带上线 | 越权上线 |
| **NF-5** | **禁整跑 `fhes_release_gate.js`** | 整跑会真实云写 + `DELETE fhes_relay_events` 整表删；用「预检 68/68 + A/B 零退化 + 隔离子集变异（`RELAY_CLOUD_ENABLED=false`）+ CDN 取证」替代；⛔ 同步禁跑 `_sync_all92.js`、⛔ 禁改冻结资产 `fhes-data.*.js`（`bd0d5f9e`/353,088B） | 打断线上活跃链路 |
| **NF-6** | **通用质量闸** | 6 副本字节全等 + 纯 CRLF（`bareLF=0`）；资产闸 ≤ 1,850,000 B；版本戳 V5.0.27 四戳互锁；线上取证一律带 `?sharecode=VKBTMFSNEY`（含 `/api/*`）；合规门 154/154；`_verify_online_v506.js` 402/402 硬不变量 | 门禁退化 |

---

## 9. 明确「本轮不做」边界

| # | 不做项 | 依据 / 去向 |
|---|---|---|
| **X-1** | **P2-01 拆分包** | Q-03 决策已定，阶段 0/1（零线上改动）可与阶段 B 并行但不属本轮；阶段 2/3（切部署源 / 退役 `_sync_all92.js`）暂不启动。见对账 V2.0 §5 G10 / §7 阶段 D |
| **X-2** | **运营级配置中心（P0-02 / G4）** | **D-3 已裁决「视为闭环」**（验收取「(a) 算法参数热更已闭环」），G4 销项、N7 一并销项；本轮不另起运营级统一 schema / 单一控制台实现轮 |
| **X-3** | **C1 独立运营后台** | 阶段二 B §2 裁定「无数据面必成空壳」，已裁决不做；既有面板 + `GET /api/all` 即视图 |
| **X-4** | **AI 候选解释（C3 / G9）业务接入** | relay `/api/ai` 通用端点已具备，但前端 0 调用；本轮不接入 `genCandidateExplanation`、不新增模型依赖、不写 `advisor_note` 草稿位 |
| **X-5** | **渠道 UI（C5 / G5 渠道分布卡 + UTM 多维）** | 服务端 `aggregateAcq` + `byChannel` 已闭环；改顾问端 `app.js` → 刷 6 处锁 → 授权部署属阶段 C，本轮不做 |
| **X-6** | **其余 9 表 RLS 逐表收紧（N1）** | **D-2 已裁决「先做 relay 凭证迁移设计、零 DDL」**；与阶段 B 并行出设计，不落任何 GRANT/POLICY，避免打断 T94 / P2-02 / email_queue |
| **X-7** | 折扣热更 / 预付卡 / 真实短信 / 巡访 GPS / 周→月汇入业务规则 / 家庭级 AI 语料 | 四条裁决①④⑤ 已枪毙或默认关；X8 待理论口径；家庭级 AI 语料另稿 |
| **X-8** | 版本戳升版 / 门禁常量改动 / 任何部署 | 保持 V5.0.27；四处 md5 锁与磁盘逐项 MATCH，仅文档记载值刷新；部署 NF-4 另轮授权 |
| **X-9** | **`saveToFid` 去桩（客户端 S3）** | **D-5 已裁决「不启动 S3」**：去桩顺延，归户能力全部由 relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*` 键族承接（档 1 零独立 `fid_*` collection，过渡期安全边界例外随档 2/N1 关闭）；改客户端真源必触发 6 副本 `cp -p` + 资产闸 + V5.0.27 四戳互锁 + 客户端门禁，本轮**零 6 副本重建 / 零资产闸 / 零四戳**。AC-G1-02 已按此改写，R-01 / PG-1 / US-1 去掉「必须去桩」P0 硬断言（归户能力目标不变、仅换实现锚点） |

---

## 10. 依赖清单

| 类别 | 依赖项 | 状态 / 前置关系 |
|---|---|---|
| **文档链（铁律）** | 本 PRD V1.1 → **架构增量设计 V1.0 §21**（fid 云端归户模型 + 同云归户通道档 1/档 2）→ **权威对账底稿定稿** → 工程师动码 → QA 变异 → 主理人授权部署 → 线上取证 | 对账 V2.0 §7 阶段 B；**底稿落盘是动码硬前置** |
| **串行约束** | **G1 → G2 → G3 必须串行**（同触顾问端 `app.js` + relay `server.js` + lrDReX `fhes_visits` RLS），禁止并行多实现轮；一次性出底稿再动码；**D-5：本轮不动客户端 6 副本**（归户能力全放 relay 侧） | 对账 V2.0 §5 组1 建议 / §7 ⛔ / D-5 |
| **G1 内部** | 四项递延分项（FAMILY_TYPE / 共享码↔fid 映射 / 周表 fid 归属 / 顾问端家庭视图重建）+ 授权矩阵 + 可见性分级 + 迁移/合并 | F2，本轮由 P1 升 P0 |
| **G2 依赖** | **G1（fid 就绪、成员授权判定点就绪）**；`visitWriteBackToFamily` 调用点须新增（现零调用）；`visit_id` 幂等根；通道按架构设计 §21 档 1（复用既有通道、零新增端点） | F3 / §6 / O-5 已定解 |
| **G3 依赖** | **G1**（`family_id` 注入 + `uid→fid` 权威映射）+ 独立评估（JWT 化不打断活跃链路）；A17(b) 真实 JWT 探针骨架；**claim 降为中期目标（D-6）** | F4 / §7 |
| **云端** | lrDReX `fhes_visits` 三策略 + REVOKE anon（骨架已落地）；**fid 键族经 relay 落 lrDReX `fhes_relay_store.users`（D-4）**，顾问端 0 触达 6QA9X；6QA9X 仅承载 SDK 直连结构化表 | F5（不动）/ D-4；架构设计 §21 档 1 |
| **双云口径** | **两云不互通（F5 不动）**；跨云内涵 = 顾问端 lrDReX JWT 无法读写 6QA9X 结构化表；G2 = **同云权威归户 + 双云 JWT 互不识别**（非跨云搬运）；通道按架构设计 §21 档 1（本轮，复用既有通道零新增端点）/ 档 2（中期 `fid_*` 权威集合） | D-4；对账 V2.0 §8.3 / SEP-01 §2；原 O-1 已裁决 |
| **本地既有能力（复用，不重写）** | `fhes_visits_local` 主源、`fhes_visits_pending_sync` 队列、`_consVisitEnqueue` 串行链、`consVisitSyncPending` 触发点、T94 `ref` 幂等 + D-1 严格口径 | `app.js:7495-7601` / T94 底稿 |
| **凭证约束** | relay `server.js` 现用 `x-wb-webapp-access-key`(anon) 直写 `fhes_relay_store/events`；D-2 先出凭证迁移设计、**零 DDL** | 对账 V2.0 §5 N1 |
| **门禁/锁** | `_preflight_local133.js V5.0.27` 68/68、`_verify_advisor_slot.js` 24/24、`_preflight_consultant_src.js` 5/5、`_verify_online_v506.js` 402/402、合规门 154/154；`contract_points.json:54` / `_preflight_consultant_src.js:23` / ZERO_REG 四行 md5 锁 | 对账 V2.0 §3.1 / §7 |
| **冻结基线** | 客户端 `43491b68`/1,785,396B、顾问端 `ebb9ae88`/947,494B、relay `39f4e189`/43,287B、V5.0.27 | 对账 V2.0 §3.1 |
| **QA 能力** | 隔离子集变异（`RELAY_CLOUD_ENABLED=false`）、真实 JWT 登录探针（<PHONE_REDACTED>）、headless Chromium `page.route` 拦截、`_work_consvisit_qa/verify.cjs` 变异框架 | T94 / 巡访独立 QA 报告 §5/§9/§12 |

---

## 11. 验收清单（可直接转 QA 变异用例，含「真红零假绿」判据）

### 11.0 「真红零假绿」判定标准（QA 转换前置）

| 概念 | 定义 | 判据 |
|---|---|---|
| **真红** | 向已修复实现注入**单一确定缺陷**（变异件），对应用例必须**精确转红**，红集合非空 | 每个变异 ≥1 条断言 FAIL |
| **零假绿** | ① 基线（未变异）**全绿**；② 每个变异件均被至少一个断言捕获（**逃逸数 = 0**）；③ 不同变异件的红集合**两两不完全相同**（证明断言非恒真 / 非恒假）；④ 恢复件 `RESTORED/FIXED_AGAIN` 复绿 | 参照巡访 QA 报告 §12.2「四组红集合两两不同 ⇒ 真红、零假绿」 |
| **禁「改绿」** | ⛔ 禁止用「删变异」或「放宽断言」消红；SEP-01 M1 漏检教训：**修的是断言（补配对校验），不是删变异** | 变异手法与断言同时冻结，评审可复核 |
| **零污染** | 变异只在临时副本 / 临时变异根运行，真源与 6 副本逐字节零污染（MUT-19 口径） | `md5` 前后一致 |
| **线上取证** | headless Chromium `page.route` 拦截云写本地 fulfill，`forwardedVisitWrites=0`；0 pageerror / 0 console.error / 0 个 ≥400（T91 口径） | AC-NF-01 |

### 11.1 验收用例表

| 用例 ID | 覆盖 | 验收断言（机器可判定） | 变异手法（造红） | 期望「真红」表现 | 假绿防线 / 反向对照 |
|---|---|---|---|---|---|
| **AC-G1-01** | 归户唯一性 | 新建 2 家庭 → `fid` 不相等；同 `fid` 重抽 ≤12 次收敛 | 抹掉 `newFamilyGroup` 唯一性/哈希 → 固定 `FG-`+时间 | 两家庭 fid 撞车、串数据 → FAIL | 恢复后 2 fid 不同；基线全绿 |
| **AC-G1-02** | 归户能力（档 1 云端归户副本） | 归户能力由 relay lrDReX 的 `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_visit_<visit_id>`（档 1 零独立 `fid_*` collection）提供且可写可读：经 `POST /api/user/:id` 写入后，`GET /api/all` 可读回该兄弟键、值与写入一致；`saveToFid` 去桩按 D-5 顺延、本轮不验收 | 去掉兄弟键写入 / 返回假成功但兄弟键未落盘 | 云端 `selfData` 无该 `fid` 键 / `GET /api/all` 读回空 → FAIL | 检查「返回值 + 实际落盘」双断言，防恒真 |
| **AC-G1-03** | 零丢失（H1） | 迁移前 dump 全量 `u_*` → 迁移后**逐字节一致** | 迁移时向任一 `u_<uid>_*` 写入 `joinedAt` 或改写值 | dump 比对差异 → FAIL | 回滚快照回灌后复绿 |
| **AC-G1-04** | fid 键上云 | `selfCloudData` 采集含 `wb_fhes_fid_<fid>_*`；`GET /api/all` 可读回 | 从 `_syncPrefix` 白名单移除 `FID_PREFIX` | fid 键整段丢弃、云端无 → FAIL | 恢复白名单复绿（D-09）；**坐标加注（V1.1/D-4，判据不变）**：`fhes-workspace.html:18944-18960`（`pushSelfCloud`）、`server.js:363`（`POST /api/user/:id` → `pUpsert('users')`），正向印证 N-02「fid 副本经 relay 落 lrDReX」 |
| **AC-G1-05** | FAMILY_TYPE | `fidMetaKey(fid).type` 可读写独立枚举，≠ `AGE_GROUP_META` | 复用 `AGE_GROUP_META` 冒充 | 类型值语义错位 → FAIL | 断言枚举来源独立 |
| **AC-G1-06** | 共享码↔fid 映射 | `fid_shares` 索引键去重绑定；顾问端按 fid 聚合多账号成员 | 去掉 `fidShareBind` / 去重 | 同一码重复绑定、成员数膨胀 → FAIL | 去重数组断言 |
| **AC-G1-07** | 周表 fid 归属 | 25 项落 `wb_fhes_fid_<fid>_weekly`（家庭级一份）、进同步 | 保持 `wb_fhes_weekly_energy` 设备全局键 | 换设备丢失 / 键名不符 → FAIL | 键名 + 跨端两份断言 |
| **AC-G1-08** | 顾问端家庭视图 | `renderFamily` 按 fid 聚合，成员数 = 客户端去重人数；`SELF_FID_RE` 认 `wb_fhes_fid_` | 正则去掉 `wb_fhes_fid_` 分支 | 聚合 0 条 / 人数不等 → FAIL | 注入 mock 客户防「空态恒绿」（巡访 QA §五注） |
| **AC-G1-09** | 授权矩阵 | 每个 ⚠ 格跨成员读取过 `fidConsentGate` 判定点 | 移除判定点（回到默认允许） | 未授权域被读到 → FAIL | 逐格断言，红集合按格区分 |
| **AC-G1-10** | 第四值语义 | `unrecorded` attempted 读 → 拒绝/空 | 把「无记录」当 `granted` | 越权可见 → FAIL | 与 `withdrawn` 变异红集合不同 |
| **AC-G1-11** | 可见性分级 / 跨家庭隔离 | `fid_A` 成员读 `fid_B` 的 L1~L3 → 空/拒绝 | 去掉跨家庭隔离判定 | 读到 fid_B → FAIL（42501/空断言） | own 家庭可读作为**正向对照**，防「恒拒绝假绿」 |
| **AC-G1-12** | 三场景不删轨迹 | 解散/退出/撤回后轨迹仍在、有 `fidAudit` 事件、零删除 | 恢复硬删字段（置 `null`） | 轨迹丢失 / 无留痕 → FAIL | `auditlog` 计数只增不减 |
| **AC-G1-13** | 冲突合并（按 id 并集） | 双端各写不同 id 的 `checkins` → 合并后条目都在 | 改回整体 LWW（A 覆盖 B） | 云端副本丢失 → FAIL | 两条目 id 可区分 |
| **AC-G1-14** | 冲突合并（按 at 去重） | `logs/history` 同 `at` 去重、其余全保留 | 截断 ≤50 条 | 历史丢失 → FAIL | 注入 >50 条 |
| **AC-G1-15** | 撤回优先于合并 | 云端旧 `granted` 不得复活已 `withdrawn` 域 | 合并时取较新 `at` 无视 withdrawn | 冻结域复活 → FAIL | 与 AC-G1-13 红集合不同 |
| **AC-G1-16** | 迁移幂等 + 回滚 | `fidMigrateOnce` 重复执行不产生第二份；失败回灌 `u_*` 不变 | 去掉幂等守卫 | 键重复 / 回滚破坏 → FAIL | 前后 md5 对照 |
| **AC-G2-01** | 回写调用点 · 同云权威归户 | `visitWriteBackToFamily` 有真实实现**且有调用点**（现零调用）；归户口径为**同云权威归户 + 双云 JWT 互不识别**（D-4），非「跨云搬运」 | 保持空实现 `if(!family_id) return;` | 家庭档案 0 条轨迹 → FAIL | 断言「调用次数 >0」而非仅函数存在；并断言落点为 lrDReX（非 6QA9X），防恒真 |
| **AC-G2-02** | 三键挂载 | 轨迹按 `fid` + `owner_id→mid` + `visit_id` 定位；`family_id` 非空 | `visitCreate` 恒写 `family_id:''` | 回写跳过 / 挂错家庭 → FAIL | own 家庭命中 + foreign 不命中双断言 |
| **AC-G2-03** | 幂等 / 重复回写 | 同 `visit_id` 回写 3 次 → `count=1`，`created_at` 不变 | 去掉 `visit_id` upsert 改 append | 出现 3 条 / 重复计数 → FAIL | 与 T94 `ref` 幂等联验 |
| **AC-G2-04** | 串行链 / 终态 | 同 id 三次异步 upsert 云端终态 = 本地 `done`；`planned→done` 被拒 | 去掉 `_consVisitEnqueue` 串行 | `last=planned` 乱序覆盖 → FAIL（T92 同型） | in-flight 峰值断言 |
| **AC-G2-05** | 失败可观测 | 注入云写失败 → 本地主源在、pending 含 `vid`、有 `console.warn`、队列零 PII | 空 `catch` / 不写 pending / 队列写入 PII | 静默吞错 / 误报成功 → FAIL | 三路断言（本地/队列/日志）红集合可区分 |
| **AC-G2-06** | 自动消费 + L4 冻结 | 恢复网络 → `consVisitSyncPending` 消费、队列清空、云端恰 1 行；`withdrawn` 后停止新回写但轨迹保留 | 去掉 `online` 触发点 / 撤回后删轨迹 | 队列不清 / 轨迹被删 → FAIL | 撤回前后轨迹计数不变 |
| **AC-G3-01** | ① JWT 化 | 真实 JWT `own` 写入通；anon（publishableKey）写入恒 42501 | 保持 `publishableKey(anon)` | own 也 42501 → FAIL | anon 42501 为**反向对照**，防「恒通假绿」 |
| **AC-G3-02** | ② `advisor_id` 注入 | snap 的 `advisor_id` 非空且 = `auth.uid()` | snap 不注入（保持深拷贝空串） | `WITH CHECK` 恒 false → 42501 → FAIL | 与 AC-G3-01 红集合不同 |
| **AC-G3-03** | ③ `family_id` + 过渡期隔离 | `family_id` = 真实 `fid`；**过渡期**：`fhes_visits` 三策略 RLS 为权威安全边界（`advisor_owner` 按 `auth.uid()` 裁定、`family_read` 因 claim 降中期暂不命中），跨家庭可见性由客户端 `fidConsentGate()` UI 判定 + `fid_audit` 留痕，foreign / 未授权 fid 读返回空或 42501；**服务端按 `uid→fid` 强制过滤随档 2 补齐，本轮显式登记为「过渡期安全边界例外」**；真实 JWT 直连探针 `own` 通（不依赖 claim，claim 降中期） | 去掉客户端 `fidConsentGate()` 判定点 / `family_id:''` | foreign 或未授权 fid 被读到 / 无留痕 → FAIL | own 家庭可读正向对照 + 过滤命中留痕计数；与 AC-G3-04 红集合不同 |
| **AC-G3-04** | foreign 隔离（**核心变异真红**） | 他顾问 / 他家庭 / 空归属 → `42501` | 把 `advisor_owner` 策略改回 `USING(true)` | foreign 读到 200 → FAIL | own 通 + foreign 42501 **成对**断言，防单侧恒真 |
| **AC-G3-05** | ④ 活跃链路零回归 | `fhes_relay_store/events` anon GET 200；T94 / P2-02 / email_queue 不中断；线上 GET 带 `?sharecode=VKBTMFSNEY` | 顺手收紧其余 9 表 / 落 DDL | GET 非 200 / 链路断 → FAIL | 与 D-2「零 DDL」联验 |
| **AC-NF-01** | 探针零真实写 | `forwardedVisitWrites=0`；云表 count 不变；正式码 `used_count` 不被取证消耗；0 pageerror / 0 console.error / 0 个 ≥400 | 放行 1 个云写请求 / 用正式 12 次码做 redeem 实证 | 云表 +1 / 次数被扣 → FAIL | 影子码 vs 正式码区分断言 |
| **AC-NF-02** | 埋点零 PII / 无家庭关联 | 埋点 payload 不含 `fid`/`family_id`/`member_id`/姓名/手机；`fid_` 键族不进 `ev()` | 在 `ev()` payload 注入 `family_id` | 红线断言 FAIL | 全量事件扫描，非抽样 |
| **AC-NF-03** | 合规术语逐处核对 | 新增/改动文案零 BANNED 词；「测察练调陪证」映射逐处一致；N9 折扣文案本轮不动 | 插入受限词 / 全局替换术语 | 合规门 154/154 变红 → FAIL | 逐文件 diff 核对，禁全局替换 |
| **AC-NF-04** | 部署授权 | 底稿未落盘不动码；无当轮显式授权不部署 | 底稿未落盘即改真源 / 顺带上线 | 授权闸 FAIL | 授权记录可追溯 |
| **AC-NF-05** | 禁整跑发布闸 | 不运行 `fhes_release_gate.js` 整跑 / `_sync_all92.js`；用预检 68/68 + A/B 零退化 + CDN 取证替代 | 整跑导致 `DELETE fhes_relay_events` | 整表删 / 真实云写 → FAIL | 命令白名单审计 |
| **AC-NF-06** | 通用质量闸 | 6 副本字节全等 + 纯 CRLF（`bareLF=0`）；资产闸 ≤1,850,000B；V5.0.27 四戳互锁；`_verify_online_v506.js` 402/402 | 三副本插入注释 / 改版本戳 | 门禁 `GATE_FAIL` 真红 → FAIL | 基线全绿 + 临时变异根零污染 |

> **QA 转换说明**：每行「变异手法」即一条待生成的变异件（`mut/<id>/app.js` 或临时变异根），「期望真红」即该变异件的 `IS_PASS: NO` 判据；按 §11.0 汇总 `MUTATION_OK` 须满足「基线全绿 + N 组各自精确变红 + 红集合两两不同 + RESTORED 复绿 + 逃逸数 0」。参照 `_work_consvisit_qa/verify.cjs`、`mutate_visit_sync.js`（20/20 MUTATION_OK）、`gate_mutation.cjs` 的既有框架。

---

## 12. 开放问题（D-4~D-7 已裁决闭环）

> **裁决状态（2026-11-11）**：O-1 / O-2 已按 **D-5 / D-6** 裁决回写（下表对应行）；**O-3 由 D-7 确认 V1.0 默认口径成立**（G3 仅限 `fhes_visits`、9 表归 N1）；**O-4 / O-5 由架构设计 V1.0 §21 定解、采纳 V1.0 默认处置**（O-4 复用同一 `FG-…` fid、禁用 PII 关联键；O-5 共用 `visit_id` 业务根 / 三处独立持久化 / 不新增端点，且有 `app.js:6543-6545 / 7114-7118 / 6751-6753 / 6768` 代码铁证）。故 §12 五问**均已闭环，不再作为开放问题下传**；下表保留原文以便对账追溯。

| # | 问题 | 建议拍板方 | 不拍板时的默认处置（不阻塞出底稿） |
|---|---|---|---|
| **O-1**（D-5 / D-10 已裁决） | ~~跨云写入通道四选一~~ → **S3 是否启动 / 归户能力落点** | 主理人（D-5 / D-10 已闭环） | ✅ **不启动 S3（D-5）+ 档 1 本轮（D-10）**：`saveToFid` 去桩顺延；**本轮归户能力由 relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*` 承接（档 1，零独立 `fid_*` collection）**，档 2 中期才由 `fid_*` 权威集合承接；零 6 副本重建 / 零资产闸 / 零四戳。AC-G1-02 已改为「归户能力由 relay lrDReX `DB.users[uid].selfData` 兄弟键提供且可写可读」；R-01 / PG-1 / US-1 去掉「必须去桩」P0 硬断言。通道形态按架构设计 §21 档 1（本轮复用既有通道、零新增端点）/ 档 2（中期 `fid_*` 权威集合） |
| **O-2**（D-6 已裁决 / D-10 定稿） | ~~JWT `family_id` claim 由谁签发~~ → **claim 硬前置是否可行** | 主理人（D-6 / D-10） | ✅ **C→A 路线（档 1 过渡期 + 档 2 中期）**：短期档 1 过渡期（归户键族落 `DB.users[uid].selfData` 兄弟键、跨家庭可见性由客户端 `fidConsentGate()` UI 判定 + `fid_audit` 留痕，显式登记「过渡期安全边界例外」随档 2/N1 关闭，零 DDL、零 relay 改动）→ 中期方案 A（成员关系表 + RLS 子查询，随 N1/D-2 授权轮）。claim 从硬验收前置**降为中期目标**；产品目标中 own 通 / foreign 42501 + 留痕由 `fhes_visits` RLS 在服务端保住，G1 归户 blob 的「安全边界在服务端」本轮退为过渡期客户端判定例外；一人多家庭按成员关系多行裁定；前端不签发 claim（SDK 无该能力） |
| **O-3** | **G3「完整 RLS 闭环」范围口径**：§7 前置④「其余 9 表 `ALL using=true` + anon 全 DML GRANT」与 **D-2「先出凭证迁移设计、零 DDL」** 存在边界张力——本轮「完整闭环」是否**仅限 `fhes_visits` 一张表**（其余 9 表按 D-2 另案），还是须连带 9 表？ | 主理人 | 默认**仅限 `fhes_visits` 完整闭环 + 零回归**（AC-G3-05 守住活跃链路）；9 表逐表收紧归 N1 独立设计课题，不并入本轮验收 —— **D-7 已确认该默认口径成立** |
| **O-4** | **`fid` 与 `family_id` 是否同一标识**：`fhes_visits.family_id` 直接复用客户端 `fid`（`FG-…`）还是另立顾问端家庭 id + 映射表？两云不互通下如何保证同一家庭两端一致、且不引入 PII？ | 架构师 + 产品 | 默认**复用同一 `fid` 字符串**（不新增 id 体系），经共享码↔fid 映射（§4.3）过渡；禁止用手机号/姓名做跨云关联键 —— 架构设计 §21 定解并采纳 |
| **O-5** | **G2 幂等根与 T94 `ref` 是否共用一套状态**：归户回写用 `visit_id`、核销用 `ref='visit:'+visit_id`，两者是否合并为单一幂等状态机（跨云时状态存哪朵云）？ | 架构师 | 默认**共用同一 `visit_id` 业务根但各自独立持久化**（核销状态留 lrDReX relay、归户状态留家庭端 fid 键），不跨云共享状态、不新增端点 —— 架构设计 §21 定解并采纳，且有 `app.js:6543-6545 / 7114-7118 / 6751-6753 / 6768` 既有回写范式铁证 |

---

## 13. 变更记录与文档纪律

| 版本 | 日期 | 说明 |
|---|---|---|
| V1.0 | 2026-11-11 | 初版增量 PRD：承接 D-1/D-2/D-3 裁决与 team-lead 已确认事实，覆盖 G1 归户/授权/可见性/迁移/合并、G2 回写契约、G3 四项前置、非功能红线、本轮不做边界、依赖清单、可直接转变异用例的验收清单（真红零假绿）、5 条开放问题。**保留不删不改** |
| V1.1 | 2026-11-11 | 按主理人回收的 **D-4 / D-5 / D-6 / D-7** 四项裁决回写 8 处（§6.1 落点 / §5.3 L1 / §10 依赖 / §12 O-1,O-2 / §11 AC-G1-02,AC-G2-01,AC-G3-03）；同步 D-5 去桩顺延措辞（R-01 / PG-1 / US-1 / §5.1② / §9 新增 X-9）、D-7 §7 前置④、AC-G1-04 坐标加注、开头新增《变更记录（V1.1 · 相对 V1.0）》。**再据 D-10（档 1 本轮 + 档 2 中期）定稿**：将 AC-G1-02 / AC-G3-03 与 R-01 / PG-1 / US-1 / §5.1② / X-9 / §5.3 L1 / §7③ / §12 O-2 的 Tier-2（独立 `fid_*` collection / relay 服务端强制过滤）措辞回写为档 1 表述（兄弟键 `wb_fhes_fid_<fid>_*`、`fidConsentGate()` 过渡期例外），并登记「过渡期安全边界例外随档 2/N1 关闭」。**§2 F5 / §8 红线 / §11.0 / §3 目标框架 / §9 既有 X-1~X-8 / AC-G1-04 / D-4 落点口径逐字保留**；AC 总数仍 33 条 |
| V1.1.1 | 2026-11-11 | O-1 默认处置对齐 D-10 档 1 表述：本轮归户能力由 relay lrDReX `DB.users[uid].selfData` 兄弟键 `wb_fhes_fid_<fid>_*` 承接（档 1，零独立 `fid_*` collection），档 2 中期才由 `fid_*` 权威集合承接；消除与 AC-G1-02 的 Tier-2 残留措辞。其余段落未动，AC 仍 33 条，受保护段 md5 不变 |

> **文档纪律**：本文为产品需求文档，仅定义「要什么 / 怎么验收 / 谁拍板」；**未包含任何代码实现方案，未修改任何代码 / 门禁常量 / 云库 / 部署件**，未运行 `_sync_all92.js`、未整跑 `fhes_release_gate.js`、未部署。所有事实性结论可回溯至 §2 代码坐标与「上位文档」清单；**代码为权威源**，文档与代码不一致时以代码为准并升级文档。实现代理须基于本文 + 架构增量设计产出**独立权威对账底稿**，底稿落盘后方可动码；部署须主理人另轮当轮显式授权。

---

*品牌口径：询健康之道，祐生命之光。*
