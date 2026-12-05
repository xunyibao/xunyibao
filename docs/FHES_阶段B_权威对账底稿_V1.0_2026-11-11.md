# FHES 阶段 B 权威对账底稿 V1.0（G1 / G2 / G3 根因基座）

> **文档编号**：XYG-FW-ASMT-04 / **V1.0**　**日期**：2026-11-11　**状态**：✅ 代码实测校准 + 档1 改造核验 + 待执行清单定稿
> **上位文档**：`docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`（本件取代其 §4 A1/A2 坐标与 §5 G1/G2/G3/N1 状态口径；V2.0 保留为历史快照）
> **本件性质**：阶段 B（D-1 已裁决「启动完整实施轮」）的**权威对账底稿**，是工程师动码前置（SOP：底稿落盘 → 工程师实现 → QA 变异 → 主理人当轮显式授权部署 → 线上取证）
> **取证性质**：全程只读（磁盘 Read + Grep + 线上 RLS 列表 + 云库 SELECT）；本件**不改任何代码 / 门禁 / 云库 / 部署件**
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 一句话结论

- **档1（D-10 定义的第一实施轮）的代码改造已全部落地于 `src/consultant/app.js`**：会话门、snap 注入 `advisor_id`、补 `visitWriteBackToFamily` 调用点均已在源码（含实现体），`fhesCloudCons()` 按决策保持 publishableKey(anon) 不变。剩余仅「同步 3 副本 + 刷 6 锁 + 主理人授权部署 + 线上取证」四步，零代码改动。
- **档2（D-10 定义的中期轮）仍待实现**：`family_id` 注入 + SDK JWT 化（让 RLS `auth.uid()` 等于真实顾问）+ 跨云写回（`visitWriteBackToFamily` 经 relay 代理落 6QA9X 家庭成员 `selfData`）。
- **G1 PRD（fid 云端归户 + 成员授权矩阵 + 可见性 + 跨端迁移）与增量架构设计（跨云通道）仍待设计定稿**——这是阶段 B 真正的设计基座，未在源码侧展开。
- **N1（lrDReX RLS）已按「放宽锁定」裁决执行 S3′（2026-11-11 本轮回溯）**：4 张配置/空表收为只读/全锁；relay 两表 + `fhes_relay_probe2` 保留 anon；`profiles`/`quick_life_results` 出 scope。原「全 9 表收紧」口径被本裁决取代。
- **V2.0 §4 的 A1/A2 坐标已过时**：档案记载 `visitWriteBackToFamily` 为空实现、snap 无注入，但实测源码已落地，须以本件为准（代码为权威源）。

---

## 1. 当前真实状态校准（代码实测，非记忆）

### 1.1 档1 四处改造核验（真源 `src/consultant/app.js`，行号以当前磁盘为准）

| # | 改造点（D-10 档1） | 真源坐标 | 实测状态 |
|---|---|---|---|
| ① | 会话门（云写前强制校验已登录会话） | `app.js:7586-7587`：`if(!_sid){..._consVisitPendingAdd(vid); return;}` | ✅ 已落地（无 `session.user.id` 则推入待同步队列） |
| ② | snap 注入 `advisor_id` | `app.js:7585-7588`：`var _sid=...session.user.id; snap[0].advisor_id=_sid;` 带「G3 RLS」注释 | ✅ 已落地（列值注入，但 RLS 仍按 anon `auth.uid()` 校验 → 见 §5 闭环缺口） |
| ③ | 补 `visitWriteBackToFamily` 调用点 | `app.js:7746`：`visitWriteBackToFamily(vid); /* 档1：成功收尾经 relay 代理回写家庭成员 selfData（幂等键） */` | ✅ 已落地（位于 `visitSetStatus(vid,'done')` 收尾分支） |
| ③-impl | 回写实现体（V2.0 记为空实现，已更正） | `app.js:7992-8005+`：`visitWriteBackToFamily(vid)` 含幂等键 `wb_fhes_fid_<fid>_visit_<vid>` + payload + `session.user.id` 取 `aid` | ✅ 已落地（非空实现） |
| ④ | `fhesCloudCons()` 保持 anon（档1 不改） | `app.js:10513-10520`：`publishableKey:'wbpk_lrDReXkYidh0zgWetbmYVG_e043KRaQ9iuHZ3R6cMfo1vZeRgnrZQ7r'`（无用户 JWT） | ✅ 按决策未改 |

**结论**：档1 的代码形态已存在于真源；部署前缺口是「构建/同步到 3 副本 + 刷锁 + 授权」，不是编码。

### 1.2 N1（lrDReX RLS）S3′ 执行后现状（2026-11-11，本轮回溯）

| 表 | 策略现状（S3′ 后） | 说明 |
|---|---|---|
| `fhes_data_overrides` | `fdov_ro`（SELECT only, anon+authenticated） | ✅ 收为只读，anon 写已 REVOKE |
| `fhes_data_override_history` | `fdovh_ro`（SELECT only） | ✅ 同上 |
| `fhes_fbin_deep_bank` | `fbin_ro`（SELECT only） | ✅ 单行 JSON 文档，只读 |
| `fhes_events` | 无策略（RLS on → 默认拒绝，全锁） | ✅ 对齐 6QA9X 同款 |
| `fhes_relay_store` / `fhes_relay_events` | `store_all` / `events_all`（ALL, using=true） | ✅ **保留 anon**（relay 主源 / P2-02 写） |
| `fhes_relay_probe2` | `probe2_all`（ALL, true） | ✅ 保留 anon（预检有 1 行，按授权项「有则保留 anon 写」） |
| `fhes_visits` | 3 策略（service_all / family_read / advisor_owner）+ anon 无 GRANT | 前序轮已落地 |
| `profiles` / `quick_life_results` | `prof_all` / `qlr_all`（ALL, true） | 出 scope，未动（防误伤顾问端 anon 写用户数据） |

**N1 放宽版实质完成**；原「全 9 表收紧」口径被本裁决取代。

### 1.3 指纹 / 版本 / 锁（线上+磁盘双重实测，2026-11-11）

| 对象 | md5 / 字节 | 副本 | 判定 |
|---|---|---|---|
| 客户端 6QA9X | `43491b68` / 1,785,396 B | 6 份全等 / 纯 CRLF | 当前线上权威态 |
| 顾问端 lrDReX | `ebb9ae88` / 947,494 B | 3 份全等 | ⚠️ 待档1 同步后刷新（见 §4） |
| relay | `39f4e189` / 43,287 B / 687 行 | — | MATCH |
| 版本戳 | **V5.0.27**（真源 L292/L488/L7443、SKU L2、门禁 L62 四戳互锁） | — | 统一 |
| 门禁 4 处锁 | `contract_points.json:54` / `_preflight_consultant_src.js:23` / `_verify_advisor_slot.js` ZERO_REG `L79-82` 均 = `ebb9ae88`/947494；cp.json 自身 `e12e9b4d`/9834B | — | 逐项 MATCH（档1 同步后须重算刷新） |

---

## 2. G1 PRD（fid 云端归户 + 成员授权矩阵 + 可见性 + 跨端迁移）— 待设计定稿

> 本节为**设计项**，不在源码侧展开；目的是在工程师实现 G1 前冻结需求边界。判定均来自真码实测。

### 2.1 精确缺口（V2.0 §4 B1 校准）
- `fhes-workspace.html:23366-23370` `saveToFid` 仍返回 `fid_not_ready` no-op 桩（本地脚手架未接云端）。
- `app.js:7668/7672` `visitCreate` 中 `family_id:''` 恒空（注释「Q5 fid 就绪后补」）。
- 顾问端**功能级归户 0**：`app.js:4116-4130`（读 `wb_fhes_fid_*`）、`:6545-6577`（`SELF_FID_RE`）、`:7114-7118`（`pickSelfFidData`）为过渡期只读快照占位，未归户显示空态。
- P0-01 实施轮已部署（`43491b68`）补齐本地 §4.1/4.6/4.7，但 §4.2/4.3/4.4/4.5 递延 P1：云端归户 / 成员授权 / 可见性 / 跨端迁移未闭环。

### 2.2 设计边界（待 PM/Arch 定稿）
- **成员授权矩阵**：家庭 owner ↔ 成员 ↔ 顾问 三方的读/写/可见性三元组；归户键 `family_id` 落 `fhes_visits` 与 6QA9X 家庭成员 `selfData`。
- **可见性**：顾问仅见其 `advisor_id` 归属 + 授权 `family_id` 范围；跨家庭默认拒绝（RLS `family_id=coalesce(auth.jwt()->>'family_id','')`）。
- **跨端迁移**：6QA9X↔lrDReX **不直读**（见 §3）；fid 归户以「relay 代理 + 幂等键」为唯一写入通道。
- **埋点红线**：fid 写回不得触发真实产品码消耗 / 真实云写副作用（探针须 `page.route` 拦截）。

---

## 3. 增量架构设计（跨云通道选型）— 待设计定稿

- **约束**：6QA9X（客户端云）与 lrDReX（顾问/relay 云）**不互通、不可直读**（working-memory 铁律）。
- **写入通道**：`visitWriteBackToFamily` → relay `/api/*`（已具备）→ 落 6QA9X 家庭成员 `selfData`，幂等键 `wb_fhes_fid_<fid>_visit_<vid>`（见 `app.js:7997`）。
- **JWT 化（档2）**：`fhesCloudCons()` 须改为携带用户 JWT（或 relay 凭证），使 RLS `auth.uid()` 等于真实顾问/家庭成员，否则 snap 注入的 `advisor_id` 列值无法过 WITH CHECK（仍 42501）。
- **选型待定**：JWT 来源是「顾问端登录态注入 SDK」还是「relay 服务端代签」——D-2/N1 凭证议题已部分解决（放宽版），档2 须据此定稿通道。

---

## 4. 档1 剩余执行清单（零代码改动，待主理人授权）

| 步 | 动作 | 产物 / 验收 | 授权 |
|---|---|---|---|
| 4.1 | 构建/同步 `src/consultant/app.js` → `publish-consultant/fhes-consultant-platform.html` + 其余 2 副本 | 3 副本字节全等 + 纯 CRLF（bareLF=0） | 需授权 |
| 4.2 | 刷新 4 处锁：`contract_points.json:54`、`_preflight_consultant_src.js:23`、`_verify_advisor_slot.js` ZERO_REG `L79-82`、3 副本字节数 | 全部重算为新生效 md5/字节（含 cp.json 自身 `e12e9b4d`→新值） | 随 4.3 |
| 4.3 | 主理人当轮显式授权部署 → lrDReX | 线上 `?sharecode=VKBTMFSNEY` 200，md5 刷新 | 需授权 |
| 4.4 | 线上取证（零真实写、零产品码消耗、零核销） | `consVisitCloudUpsert` 走真实会话 → 验证 `advisor_id` 写入 + `pending_sync` 留痕 | 随 4.3 |

> ⛔ 禁整跑 `fhes_release_gate.js`；用「预检 + A/B 零退化 + CDN 取证」替代。⛔ 禁改 `fhes-data.*.js`（`bd0d5f9e`/353,088B）。

---

## 5. 档2 改造点（待实现 + 设计定稿后动码）

| # | 改造点 | 精确缺口 | 前置 |
|---|---|---|---|
| 5.1 | `fhesCloudCons()` JWT 化 | 现 `app.js:10513-10520` 仅 publishableKey(anon)；须按 §3 选型注入用户 JWT | §3 定稿 |
| 5.2 | `family_id` 归户注入 + JWT claim | `app.js:7668/7672` `family_id:''` 恒空；须从登录态/JWT claim 取 `family_id` | G1 |
| 5.3 | 跨云写回闭环 | `visitWriteBackToFamily`（`app.js:7992+`，已实现体）经 relay 代理落 6QA9X，须验证 6QA9X RLS（`prof_owner_all`/`qlr_owner_all` 已收口）放行 | 5.1 |
| 5.4 | G3 完整隔离闭环 4 前置收口 | ①JWT 化 ②snap advisor_id（档1 已做列值）③family_id+claim ④其余 9 表（已放宽：relay 2 + probe2 保留，profiles/qlr 出 scope） | 5.1/5.2 |
| 5.5 | N2 巡访云端写入 42501 空窗恢复 | 骨架落地后顾问端 anon upsert 被打回；档2 JWT 化后应为真实写入（own 通 / foreign 42501 变异真红） | 5.1 |

---

## 6. 阶段 B 裁决汇总（D-1~D-10）

| 裁决 | 状态 | 本件落实 |
|---|---|---|
| **D-1** 启动 G1/G2/G3 完整实施轮 | ✅ 已裁决（底稿阶段） | 本件即底稿阶段产物；工程师动码须等本件落盘 |
| **D-2** N1 仅设计零 DDL | 🔄 本轮回溯为「放宽 S3′ 已执行」 | §1.2 已落地（relay 表保留 anon，非全 9 表） |
| **D-3** P0-02 视为闭环 | ✅ 已裁决① | G4 销项；阶段 C 不再排 |
| **D-10** 档1 本轮 + 档2 中期 | ✅ 档1 代码已落地（§1.1） | 档1 待同步部署（§4）；档2 待设计（§5） |
| D-4~D-9 | 项目记忆记为「D-1~D-10 全裁决」 | 逐条细节未在本件独立复核；以工作记忆 + 代码为准 |

> 注：D-4~D-9 细节不在本件复核范围；若需补全，须另轮从工作记忆展开。

---

## 7. 验证与红线（每轮复用）

- 6 副本字节全等 + 纯 CRLF（bareLF=0）；资产闸 ≤ 1,850,000 B；版本戳 V5.0.27 四戳互锁。
- ⛔ 禁跑 `_sync_all92.js`；⛔ 禁改 `fhes-data.*.js`（`bd0d5f9e`/353,088B）；⛔ 禁整跑 `fhes_release_gate.js`。
- 线上取证一律带 `?sharecode=VKBTMFSNEY`（含 `/api/*`）；探针零真实写云库、零核销、零产品码消耗。
- `db_exec_sql` 三种 mode：`read`(只选)/`write`(DML)/`migrate`(管理员、绕 RLS，用于 DDL/GRANT/POLICY)；SDK `getSession()` 取 token 正确路径 `s.data.accessToken`。
- RLS 真值查 `pg_class.relrowsecurity` + `pg_policies`（勿信 `db_describe_table` 的 `RLSOn` 字段）。
- 合规术语「测察练调陪证」逐处核对，禁草率全局替换。

---

## 8. 下一步执行顺序

```
[阶段 B · 当前可立即推进]
  档1 同步部署（§4：构建3副本 → 刷6锁 → 主理人授权 → 线上取证）   ← 零代码改动，最高杠杆
        ↓ 稳定后
  档2 设计定稿（§3 跨云通道 + §5.1~5.5）→ 工程师实现 → QA 变异 → 授权部署
        ↓ 并行
  G1 PRD 设计定稿（§2）→ 成员授权矩阵 + 归户模型 → 工程师实现
[阶段 C · 阶段 B 稳定后]
  G5 渠道分布卡 UI+UTM / G6 礼盒触发线+频段 UI / ③-P2-3 申诉视图（均改顾问端→刷锁→授权部署）
[阶段 A · 可独立并行，低风险]
  G7（③-P2-1/2）+ N4（sms 死路径清理）+ ③-P2-4（relay 优先，隔离子集变异）
```

> **当前闸口**：档1 代码已就绪，唯一阻塞是「主理人授权同步+部署」（§4.3）。授权后即解锁阶段 B 第一可见进展；G1 PRD 与档2 设计定稿可并行启动，但工程师动码须等各自底稿/设计落盘。
