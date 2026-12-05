# FHES 阶段 B · 四路底稿汇总与裁决请求（V1.0 · 2026-11-11）

> **文档编号**：XYG-FW-STGB-02 / **V1.1**　**状态**：✅ D-4~D-9 裁决已回收 · **新增 D-10 待裁决**（架构补交两档实现形态，见 §4.1）
> **上位文档**：`docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`（§6 三项裁决、§7 阶段 B）
> **主理人裁决（2026-11-11）**：D-1 启动完整实施轮、D-2 先做凭证迁移设计（零 DDL）、D-3 P0-02 视为闭环
> **取证性质**：四路 worker + lead 独立复核，全程只读；**零代码改动 / 零门禁 / 零云库写入 / 零 DDL / 零部署**
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 一句话结论

四路底稿齐备且经 lead 独立复核了架构侧的决定性反证。但 **PRD 与架构设计在事实层 / 范围层 / 可行性层有 3 处冲突**，架构另列 9 项开放项，须先裁决才能定稿权威对账底稿。

**D-4~D-9 已裁决并全部采纳推荐项**：采用代码实证（fid 键族实际落 lrDReX relay，不是 6QA9X）、**不启动 S3**（不动客户端 6 副本）、claim 走 **C→A**、G3 闭环范围**仅限 `fhes_visits`**。这四条把阶段 B 从「跨云搬运 + 6 副本重建 + 等平台 claim」降级为「relay 侧归户 + 顾问端会话门」。

⚠️ **架构随后补交 N-10 证据**（relay 代理通道已在线运行），把实现形态细化为「两档」，并因此与 D-6 的「服务端强制过滤」产生落差 → **新增唯一待裁决点 D-10，详见 §4.1**。裁决回收前，PM 的 V1.1 回写已紧急暂停、权威对账底稿不写定稿、工程师不动码。

---

## 1. 四路交付物清单

| 路 | 交付物（相对真根） | 规模 | 核心结论 | 约束复核 |
|---|---|---|---|---|
| `fid-pm` | `docs/FHES_阶段B_G1G2G3_增量PRD_V1.0_2026-11-11.md` | 47,483 B / 373 行 / 13 章 | US-1~7、R-01~10、角色×数据域×动作授权矩阵、可见性 L0~L4、G2 回写契约（13 字段 + 6 类幂等）、33 条 AC（每条含「验收断言 / 变异手法 / 期望真红 / 假绿防线」） | 只写文档 |
| `fid-arch` | `docs/FHES_阶段B_G1G2G3_增量架构设计_V1.0_2026-11-11.md`<br>`docs/FHES_阶段B_G1G2G3_class-diagram.mermaid`<br>`docs/FHES_阶段B_G1G2G3_sequence-diagram.mermaid` | ~82 KB / 20 章（含 §20.5 与 N1 交叉核查） | 推荐「relay 中转（同云权威归户）」；SDK 反解证明 JWT 化不改配置、claim 前端不可注入；T01–T05 任务分解 + 6 副本/3 副本/6 处锁清单 + P0–P5 探针与回滚 | 只写文档 |
| `relay-cred-design` | `docs/FHES_N1_relay凭证迁移设计_V1.0_2026-11-11.md` | 386 行 | relay 服务端独占 `service_role`；5 步迁移 S1→S5；顾问端 4 张直连表挡在 G3 闸门后；最高风险＝凭证未切先 `REVOKE anon` | 零 DDL/GRANT/POLICY |
| `n3-forensics` | `_work_audit/n3_cloud_forensics_2026-11-11.md` | 34,886 B / md5 `2a695e13…` | N3 结案：两项均非异常、无需修复 | 云库仅 `mode=read` |

> N3 报告 worker 初落 C 盘工作区，已复制归位真根 `_work_audit/`（与 `audit-cloud-report.md` 同目录），并按补充信息更新为修订版，md5 两处一致。

---

## 2. 决定性事实修正（lead 独立复核，非转述 worker）

> 按 V2.0 §8.4「代码为权威源」，我对架构反证逐条做了独立 Grep / 源码提取，**全部成立**。

| # | 断言 | 真源坐标 | 独立验证结果 |
|---|---|---|---|
| N-01 | 客户端 `API_BASE` 指向 **lrDReX**（顾问端/relay 域），非 6QA9X | `publish-client-v412/fhes-workspace.html:18405` | ✅ `var API_BASE='https://xunyibao-advisor-workbench.app.workbuddy.host';`；`:18407` `_relayUrl()` 自动附 sharecode |
| N-02 | fid 键族经 `pushSelfCloud()` → `POST /api/user/:id` → relay `pUpsert('users')` → **`fhes_relay_store`（lrDReX）** | `fhes-workspace.html:18944-18960`、`:6031`、`fhes-relay-svc/server.js:363` | ✅ `:18957` `apiPost('/api/user/'+u.id,{id:u.id,selfData:{ts,data:ar.merged,kts}})`；`:6031` 注释「家庭级云键统一 `wb_fhes_fid_<fid>_` 族（D-09 已纳入同步白名单，上云零丢失）」；`server.js:363` `pUpsert('users', m[1], …)` |
| N-02b | `saveToFid` 桩注释「经 fhesCloud 写入」是**未实现的意图** | `fhes-workspace.html:23364-23370` | ✅ 注释确写「经 fhesCloud 写入 `wb_fhes_fid_<fid>_member_<mid>`（过渡期不调用）」，函数体恒返回 `fid_not_ready`。→ PM 的「fid 落 6QA9X」源于读了这层注释桩，**不是凭空**，但按代码权威应让位实际链路 |
| N-03/04/05 | SDK 自动注入用户 JWT：`createCloudFetch` 恒设 `x-wb-webapp-access-key: publishableKey`，仅当无 `Authorization` 时注入 `Bearer <用户 JWT>`；`getAccessToken()=(await sessions.ensure())?.accessToken`，过期自动 refresh | `publish-client-v412/workbuddy-cloud-sdk.js`（71,891 B） | ✅ 原文片段：`n.set(be,r.publishableKey),!n.has("Authorization")&&(i=await e(),i&&n.set("Authorization",\`Bearer ${i}\`))`；`getAccessToken(){return(await this.sessions.ensure())?.accessToken}`。⇒ **JWT 化不是换 key，`fhesCloudCons()` 配置一字不改**，只要写入前会话有效即自动落 `authenticated`；当前 42501 根因是「无会话 → anon」 |
| N-06 | SDK 无自定义 claim 能力 | 同上 | ✅ `claims` **0 命中**、`setSession` **0 命中**；config 仅接受 4 字段 ⇒ 前端无法注入 `family_id` claim |
| N-07 | 新增 `fid_*` collection 必须同步扩展 `freshDB()`/`rebuildFrom()` 白名单，否则 relay 重启即丢 | `server.js:21 / :49 / :673` | ✅ 三处均存在；`:673` `rebuildFrom(r.store, r.events)` 为 boot 恢复入口。T94 的 `redeems` 已踩此坑 |
| N-09 | `fhes_visits` 无 `test_id` 列，旧探针 SOP 照抄会 42703 | `_work_a17_evidence.md:93` | ✅ 架构已纠偏为 `fid_probe_*` 前缀 `visit_id`，历史文档仅标注、不改写 |
| **N-10**（架构补交） | 顾问端 fid 快照 **100% 来自 relay `DB.users[uid].selfData`**，且「`GET /api/all` → 只改目标 selfData 兄弟键 → `POST /api/user/:id`」回写范式**已在线上运行**；`users` 已在 `rebuildFrom` 白名单 | `app.js:6543-6545 / :6572-6574 / :7114-7118 / :7157 / :4116-4135 / :6751-6753 / :6774-6776 / :6992 / :6735`；`server.js:22 / :52 / :363` | ✅ lead 独立 Grep 全数命中：`:6543-6545` 注释「随 selfData 上云」「`DB.users[uid].selfData.data[...]`」「家庭级云键统一 `wb_fhes_fid_<fid>_*`（客户端已落地，随 selfData 上云）」；`:6735` 注释「零桥改动，客户端 `pullSelfCloud` 天然落地」；`server.js:22` `freshDB()` 含 `users:{}`、`:52` `if(r.collection==='users') DB.users[r.key]=r.data`。⇒ **relay 代理通道已存在且在线**，G1/G2 是「接上并结构化」而非新建通道，档 1「零 relay 代码改动」成立 |

### 2.1 对既有口径的影响（须在权威底稿中更正）

- **不推翻**：「6QA9X 与 lrDReX 两云不互通、不可直读」依然成立。
- **须更正**：跨云的实质不是「fid 数据从 6QA9X 搬到 lrDReX」，而是「**顾问端 lrDReX 的用户 JWT 无法读写 6QA9X 的结构化表**」。
- **G1 重新定义**：云端归户 = 把**已在 lrDReX** 的按 uid 分散 `selfData` blob，提升为按 fid 的权威归户结构；不是跨云搬运。
- **G3 大幅降本**：「顾问端 JWT 化」由「改造 `fhesCloudCons()`」降级为「写入前确保会话有效 + snap 注入 `advisor_id`」。
- 影响面：V2.0 §4 B1、PRD §6.1 / §5.3 L1 / §10 / §12 / §11 三处 AC。⚠️ **边界澄清**：派单 F5「两云不可直读 / A1 本质是跨云写入」**不动、未被推翻**；PRD 中「fid 键落 6QA9X」是 PM 自行推断的落点（PM 已主动澄清），**不是主理人已确认事实**，故本次是「修正下游推断」而非「推翻上游口径」。

---

## 3. PRD ↔ 架构设计三处差异（裁定建议）

| # | 层 | PRD 表述 | 架构实证 / 设计 | **裁定建议** |
|---|---|---|---|---|
| **Δ-1** | 事实 | 「fid 键经 `fhesCloud()` 落 **6QA9X**」（**PM 自行推断的落点**）；G2 本质是跨云写入；云端按 `family_id` claim 放行 | N-01/N-02：fid 经 relay 落 **lrDReX**；`saveToFid` 桩注释是未实现意图 | ✅ **采用代码实证**（D-4）。请 PM 更正 §6.1 落点与 §5.3 L1 等**自行推断处**；派单 F5「两云不可直读 / A1 本质是跨云写入」**不动** |
| **Δ-2** | 范围 | `saveToFid` 去桩列为 **P0**（AC-G1-02） | 桩在客户端真源，改它必然触发 **6 副本重建 + 资产闸 + V5.0.27 四戳 + 客户端门禁**；架构列为 S3 可选，归户能力先由 relay `fid_*` 集合承接 | ✅ **不启动 S3**（D-5）。请 PM 把 AC-G1-02 验收口径改为「归户能力由 relay `fid_*` 权威集合提供、可写可读」，去桩顺延。**产品验收标准不得由架构师自行替换，须主理人裁决** |
| **Δ-3** | 可行性 | JWT **须带**可被 `auth.jwt()->>'family_id'` 读取的 claim（硬验收） | N-06：SDK 无 claim hook，前端不可注入；平台 Access Token Hook 能力未实证 | ✅ **C→A 路线**（D-6）：短期方案 C（relay 服务端权威映射 + 应用层强制过滤，零 DDL、可与阶段 B 同轮）→ 中期方案 A（成员关系表 + RLS 子查询，claim 完全不需要，随 N1/D-2 授权轮）。请 PM 把 claim 从「硬前置」降为「中期目标」 |

> 架构 §20.4 明确：**在裁决回收前，权威对账底稿不得把 Δ-1 的错误落点、Δ-2 的 6 副本范围、Δ-3 的 claim 硬前置写成既定事实。**

### 3.1 PM 独立复核补充（2026-11-11，非采信架构）

PM 对三处差异做了**独立只读取证复核**（不是照单接受架构结论），结论已并入本件：

| 项 | PM 复核结论 | 处置 |
|---|---|---|
| Δ-1 | **成立并接受更正**。但澄清「fid 落 6QA9X」是 PM 自己加的落点，不是派单给的已确认事实；派单 F5「两云不可直读 / A1 本质是跨云写入」不动。「跨云」内涵应改为「顾问端 lrDReX JWT 无法读写 6QA9X 结构化表」 | 已写入 §2.1 边界澄清与 §3 Δ-1 |
| Δ-2 | **不自行改 P0 验收标准**（产品验收标准不得由 PM 或架构师自行替换）。已备好 8 处回写清单（§6.1 / §5.3 L1 / §10 / §12 O-1,O-2 / §11 AC-G1-02、AC-G2-01、AC-G3-03），**待裁决后一次性出 V1.1** | 升为 D-5 |
| Δ-3 | **成立**。PM 把产品目标收敛为「跨家庭隔离真实生效 own 通 / foreign 42501 + 安全边界在服务端 + 留痕」，claim 只是实现手段；方案 C 保住这三点即可接受 | 升为 D-6 建议依据 |
| O-9 | **复核无翻盘证据**：`server.js:3/14-16` 明示 relay 属 lrDReX；`fhes-relay-svc/` 内无 `.genie` / `.env` / 第三应用部署件；该 endpoint 字面量只出现在 relay + 两端 HTML + 门禁脚本 | 建议 D-4 采用代码实证 |
| AC-G1-04 | 「`selfCloudData` 含 fid 键 + `GET /api/all` 读回」**正向印证 N-02**，建议保留并加注坐标 | 保留，不随 Δ-1 删除 |

§2 F5 / §8 红线 / §9 边界 / §3 目标 / AC-G1-04 **均不动**。PRD V1.0 保持原样；lead 已指令 PM **裁决前不出 V1.0a 勘误附录**（避免版本碎片化与二次返工），待裁决回收后一次性回写 V1.1。

---

## 4. 统一编号裁决清单（消歧 PM-O-x 与 ARCH-O-x）

> 两套 worker 各自用了 `O-1…` 编号但内容不同，极易串项。此处统一重编为 **D-4~D-9**，后续底稿只认本表编号。

| 编号 | 决策点 | 选项 | **建议** | 来源 |
|---|---|---|---|---|
| **D-4** | 阶段 B 底稿「跨云 / fid 落点」口径是否采用架构 N-01/N-02 代码实证？ | ① 采用（fid 键族经 relay 落 lrDReX、顾问端 0 触达 6QA9X，两云不互通不推翻） ② 维持 PRD 的 6QA9X 落点 | **① 采用** | ARCH O-9 / Δ-1 |
| **D-5** | S3 是否启动（客户端真源 `saveToFid` 去桩 + 6 副本重建）？ | ① 不启动，归户全放 relay 侧 ② 启动，按 PRD P0 走 6 副本全链 | **① 不启动**（零 6 副本 / 零资产闸 / 零四戳风险）；请 PM 同步调整 AC-G1-02 | ARCH O-1 / Δ-2；PM AC-G1-02 |
| **D-6** | `family_id` claim 路线？ | ① C→A（零 DDL 过渡 → 中期成员关系表 + RLS 子查询） ② 坚持 claim 硬验收，先向平台核实 Access Token Hook | **① C→A**，避免阶段 B 被「等 claim」阻塞；一人多家庭按成员关系多行裁定 | ARCH O-2/O-8 / Δ-3；PM O-2/O-4 |
| **D-7** | G3「完整 RLS 闭环」范围？ | ① 仅限 `fhes_visits` + 活跃链路零回归，其余 9 表归 N1 ② 本轮一并收紧 9 表 | **① 仅限 `fhes_visits`**，与 D-2「零 DDL」一致；`fhes_visits_family_read` 改造随 N1/D-2 独立授权轮 | PM O-3；ARCH O-3/O-7 |
| **D-8** | relay `server.js` 改动与部署授权 | ① 允许改文件（零副本零锁），部署另轮当轮显式授权 ② 本轮连文件也不动 | **① 允许改文件**；relay 指纹 `39f4e189`/43,287 B 将变化，但**不触 6 副本 / 3 副本 / 6 处锁**。部署仍须另轮授权 | ARCH O-5 |
| **D-9** | 真实 JWT 探针的令牌来源 | ① 复用既有已登录会话，⛔ 绝不触发 OTP 短信 ② 授权一次性登录取新令牌 | **① 复用既有会话**（A17 实证已建立 `<PHONE_REDACTED>` 账户的登录方式）；线上无有效会话时先解决，不擅自发短信 | ARCH O-4；诊断铁律 |

### 4.1 裁决回收结果与新增裁决项 D-10（2026-11-11）

**已回收**：主理人采纳全部推荐项 —— D-4 采用代码实证 / D-5 不启动 S3 / D-6 C→A / D-7 仅限 `fhes_visits`。D-8（允许改 relay `server.js`、部署另轮授权）与 D-9（复用既有已登录会话、⛔ 禁 OTP 短信）无异议按建议执行。

⚠️ **但架构随后补交的 N-10 证据使 D-6 / D-8 的措辞出现新的实质冲突，须追加唯一决策点 D-10**：

| 编号 | 决策点 | 选项 | **建议** |
|---|---|---|---|
| **D-10** | 通道实现形态：**档 1**（复用既有 `selfData` 兄弟键，零新增端点、零 relay 代码改动）还是**本轮同期上档 2**（新增 `/api/fid/*` + 6 个 `fid_*` 权威集合 + `freshDB()`/`rebuildFrom()` 白名单扩展）？ | ① 档 1 本轮落地、档 2 随 S4/N1 授权轮 ② 本轮同期上档 2 | **① 档 1**（改动面最小；但须接受下述过渡期安全边界例外） |

**冲突要点（必须知情后裁决）**
1. **档 1 成立依据 = §2 N-10**：顾问端 fid 快照 100% 来自 relay `DB.users[uid].selfData`；`GET /api/all → 只改目标兄弟键 → POST /api/user/:id` 已在 `app.js:6753/6776/6992` 线上运行；`users` 已在白名单（`server.js:22/:52`），**自动规避 N-07 重启丢失坑**。归户轨迹落 `wb_fhes_fid_<fid>_visit_<visit_id>` 兄弟键，键名天然幂等，客户端 `pullSelfCloud` 天然落地。
2. **档 1 的代价**：`selfData` 按 **uid 分片**（非按 fid 单一权威）、**无服务端按 fid 强制过滤**、受 `SELF_SIZE_HARD=1,000,000` 约束 ⇒ 过渡期安全边界 = **`fhes_visits` 三策略 RLS（权威）+ 客户端 `fidConsentGate()` UI 判定与 `fid_audit` 留痕**，「服务端强制过滤」随档 2 补齐。**这与 D-6 裁决的「方案 C：relay 服务端权威映射 + 应用层强制过滤」有落差**，架构 §21.1 明确要求登记为「已知并主理人知情的过渡期例外」，绝不无声把安全边界退到前端。
3. **档 2 才能同轮落地 D-6 方案 C**，但需改 `fhes-relay-svc/server.js`（指纹 `39f4e189`/43,287 B 变化）、新增端点与白名单扩展，改动面更大。⚠️ **N1 设计交付后评审补录（§8.3）追加硬约束**：档 2 在 `fhes_relay_store` 新增 `fid_*` collection 的写入**必须排在 N1 S2「relay 切 service_role」之后**（S4 收紧后 anon 已无权写该表）；「档 1」零新增 collection、**与 N1 五步解耦**。⇒ 选档 2 等于把阶段 B 与 N1 授权轮强耦合，进一步强化档 1 的成本/风险优势。
4. **两档均不触 6 副本**：档 1 触发面最小（仅顾问端 `app.js` 四处 → 3 副本重建 + 6 处锁刷新）；档 2 再加 relay 单文件（零副本零锁）。
5. 已紧急暂停 PM 的 V1.1 回写（其原指令写的是「relay `fid_*` 权威集合」，档 1 下该表述失效），**裁决回收后再给一次性精确口径**。

**O-11（架构定解，无需裁决，登记为 N1 硬前置只读取证项）**：`quick_life_results` 的 `owner_id`（数据主体，含 `share_xxx` 派生串、恒有值）与 `consultant_id`（绑定关系、条件填充、历史行大量缺列）**语义不同、不可统一**。lead 已独立 Grep 复核 `app.js:10594/10632/11588` 双列并存。N1 收紧前须只读取证：① 两列填充率 / 空值率 / `share_` 占比；② lrDReX 与 6QA9X 同名表的数据源与行数定性（**两云不互通、同名表勿假定同源**；6QA9X 侧已按 `owner_id=auth.uid()` 收口，不可互套）；③ 顾问端 `consultant_id=a.uid` 与客户端写入的 `boundId` 是否同一 id 体系。否则简单套 `owner_id=auth.uid()` 会断「我的客户」列表、并使 `share_xxx` 行恒 false。**N1 设计 §8 补录提供的实测交叉证据**：lrDReX `quick_life_results` **0 行** / `qlr_all ALL(true)` / anon 全 DML；6QA9X 同名表 **4698 行** / 已 `qlr_owner_all`（`owner_id=auth.uid()`）收口 ⇒ **两云同名表不同源已实证**，可作为 O-11 的基线引文，两条 RLS 口径不可互套。N1 授权清单已新增第 10 项「O-11 两列填充率只读取证」、风险登记新增 R9（误套归属列致漏数据或恒 false）。

**无需裁决、但实现轮必须实测**（列为验收闸门，不占决策位）：
- `auth.uid()` 是否严格等于 `session.user.id`（JWT `sub`, text）、`visit_id` 是否为 upsert 冲突列 —— P0 探针 + 只读内省实测（ARCH O-6）。
- `N-07` `freshDB()`/`rebuildFrom()` 白名单扩展，必须与新增 `fid_*` collection 同轮落地并做重启恢复验证。
- N-09 探针用 `fid_probe_*` 前缀 `visit_id`，禁用旧 SOP 的 `test_id`。

---

## 5. 裁决后权威对账底稿的编写口径

### 5.1 可写成既定事实
- 四路交付物清单与路径、N3 结案结论、N1 五步迁移设计（**仅设计，非执行**）。
- §2 全部 7 条代码实证（含 SDK 片段原文）与 §2.1 的四条口径更正。
- 现有指纹：客户端 `43491b68`/1,785,396 B、顾问端 `ebb9ae88`/947,494 B、relay `39f4e189`/43,287 B、门禁 4 处锁 MATCH。

### 5.2 必须按裁决结果写入
- D-4 决定「fid 落点 / 跨云」表述与 PRD F5/§6 的更正范围。
- D-5 决定 S3 是否在 T01–T05 任务分解中保留、AC-G1-02 如何改写、是否编入 6 副本/四戳/资产闸成本。
- D-6 决定 claim 相关 AC 是「硬前置」还是「中期目标」，以及方案 C 的服务端过滤是否作为本轮验收项。
- D-7 决定 G3 验收边界与 9 表归属，防止实现轮越界执行云端变更。
- **D-10 决定 S1 的实现形态**：档 1（§5.1 的 N-10 证据 + 零 relay 改动 + 过渡期安全边界例外登记）或档 2（relay 新增端点与 `fid_*` 权威集合，D-6 方案 C 同轮到位）。**裁决前不得把「relay `fid_*` 权威集合」写成既定事实**（PM 回写指令已据此暂停）。

### 5.3 两条作用面边界（架构 §20.5 补充，底稿须显式区分）
1. **N1 §3.5**「前端写统一走 `/api/*` 代理、anon 仅保留窄读」针对的是 `fhes_relay_store` / `fhes_relay_events` 等 **9 张枢纽表**。
2. **`fhes_visits` 顾问端「带用户 JWT 的 SDK 直连写」是 G3 的验收对象**（own 通 / foreign 42501 必须在真实 JWT 直连下由 RLS 三策略裁定，探针 P0–P4），**不得改成 relay 代理**，否则真实 JWT 探针失去意义。
3. 顺序兼容：S1 新增 `fid_*` collection 沿用现有 anon 凭证、零凭证改动；N1 的 S2 才切 `service_role` 且只改环境变量 ⇒ **S1 与凭证迁移无先后硬依赖**。

### 5.4 零改动红线（本轮 + 实现轮共同复用）
- 6 副本字节全等 + 纯 CRLF；资产闸 ≤ 1,850,000 B；V5.0.27 四戳互锁；改顾问端须刷 6 处锁（含 `contract_points.json` ZERO_REG 自指闭环）。
- ⛔ 禁跑 `_sync_all92.js`；禁改 `fhes-data.*.js`；⛔ 禁整跑 `fhes_release_gate.js`（会真实云写 + `DELETE fhes_relay_events` 整表删）。
- 线上取证一律带 `?sharecode=VKBTMFSNEY`（含 `/api/*`）；PostgREST REST 探测须去掉 sharecode 且必须带 `x-wb-webapp-access-key` 网关头。
- 探针零真实写云库 / 零产品码消耗 / 零 OTP 短信 / 零 `email_queue` 入队（ACTIVE 每小时 Agent Mail 会真实外发）。
- 合规术语「测察练调陪证」逐处核对，禁草率全局替换；N9 带 hash 冻结资产折扣文案不并入其它轮。

---

## 6. 下一步计划与闸口

```
【当前】本件汇总定稿（4 路底稿 + lead 独立复核）
   ↓
【闸口 1】主理人裁决 D-4 ~ D-9（✅ 已回收，全采纳推荐项）→ 剩 **D-10**（本件 §4.1，唯一新增决策点）
   ↓
【闸口 2】按裁决结果产出《阶段 B 权威对账底稿 V1.0》定稿
         · 更正 PRD 三处口径 / 固化 T01–T05 / 固化 P0–P5 探针与回滚
   ↓
【闸口 3】底稿落盘后才放行工程师动码（S1 relay 侧单文件 → S2 顾问端 3 副本+6 处锁 → S5 探针）
   ↓
【闸口 4】QA 隔离子集变异（真红零假绿）+ 预检 + A/B 零退化 + CDN 取证
   ↓
【闸口 5】主理人当轮显式授权部署 → 线上取证（零污染、自清理）
```

- **工程师本轮不动码、部署仍须另轮授权**（D-1 授权止于底稿阶段）。
- N1（D-2）保持「只出设计、零 DDL」；其执行须 §6 的九项另行授权。
- 阶段 0 余项：N8 历史文档 stale 标注（lead 后续处理）；N5 受控首跑**未触发**（真实外发副作用，须主理人知情后单独决定）。

---

## 7. 铁律复核声明

> ✅ 本件及四路底稿**未改任何代码 / 门禁 / 契约点 / 云库 / 部署件**；未执行任何 DDL、DML、GRANT、POLICY；未部署、未整跑发布闸、未触发 OTP / 通知 / 邮件外发、未消耗产品码。
> ✅ 全部结论可由所列 `文件:行号` 独立复核；架构与 N1 的交叉核查结论为「互补一致、无冲突」。
> ⚠️ 本件是《权威对账底稿》的**前置输入**，不是底稿本身；裁决回收前不得据本件放行实现。

---

> **D-10 已裁决（2026-11-11 续轮）**：**档 1 本轮 + 档 2 中期**。由此《阶段 B 权威对账底稿 V1.0》已落盘（`docs/FHES_阶段B_G1G2G3_权威对账底稿_V1.0_2026-11-11.md`）；fid-pm 正据此把冻结的 PRD V1.1（59,666B）回写为 Tier-1 定稿。**闸口 2/3 已闭合，待闸口 4/5（QA 变异 + 主理人当轮部署授权）**。⛔ 本轮（档 1）零云库/DDL、零 relay 改动、零客户端 6 副本重建；仅顾问端 `app.js` 4 处 → 3 副本 + 6 锁。
