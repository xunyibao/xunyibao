# FHES #9 跨账户治理 · 权威对账底稿 V1.0（2026-11-13）

> **文档编号**：XYG-FW-ASMT-09　**V1.0**　**日期**：2026-11-13　**状态**：✅ 三路只读审计交叉校准 + 上位阶段B底稿对齐 + 待决决策登记
> **上位文档**：`docs/FHES_阶段B_权威对账底稿_V1.0_2026-11-11.md`（本件继承其 D-1/D-2/D-5/D-7/D-10 裁决，并据 2026-11-13 三路代码实测**重映射坐标、收窄范围**；阶段B底稿保留为历史快照）
> **本件性质**：#9 跨账户治理（G1 云端归户 / G2 回写 / G3 隔离闭环）的**权威对账底稿**，是工程师动码前置（SOP：底稿落盘 → 工程师实现 → QA 变异 → 主理人当轮显式授权部署 → 线上取证）
> **取证性质**：全程只读（磁盘 Read + Grep + 线上 RLS 列表 + 云库 SELECT）；本件**不改任何代码 / 门禁 / 云库 / 部署件**
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 一句话结论

- **G2（回写）/ G3②（advisor_id 注入）/ 档1 同步部署 均已落地**：`fhes-relay-svc/public/index.html` 中 `visitWriteBackToFamily(:8621)` 已是完整实现（惰性，等 G1 提供 `family_id` 才生效），`advisor_id` 注入 `:8192` 已就位，`fhesCloudCons(:11152)` 按 D-5/D-10 决策**保持 anon 不变**，经 relay `server.js` `/api/fid/*` 走 client-JWT 代理写。
- **#9 真正剩余工作量集中在 G1（云端归户接通）+ G3③④（family_id 注入 + claim 降级 + fhes_visits 真实 JWT 闭环）**：G1 客户端 `saveToFid(:23493)` 仍是 no-op 桩（按 **D-5 不拔除**），归户须改由客户端→relay `/api/fid/*` 接通；G3④ 已被 **D-7 裁决缩小到仅 `fhes_visits` 一张表**，其余 9 表归 N1（已放宽锁定，本轮零裸 DDL、不打断）。
- **坐标需重映射**：阶段B底稿引用的 `src/consultant/app.js` 在 2026-11-13 真源已被合并为 `fhes-relay-svc/public/index.html`（11-13 代码审计实测 `src/consultant/app.js` 不存在），本件一律以当前真源坐标为准。
- **授权边界**：D-1 已授权「启动完整实施轮」，授权范围止于「出底稿/PRD/设计」；**工程师动码须等本件落盘**，且**部署（客户端 6QA9X + 顾问端 lrDReX）仍须另轮当轮显式授权**。

---

## 1. 当前真实状态校准（代码实测，非记忆）

### 1.1 真源坐标映射（2026-11-13 实测）

| 角色 | 真源文件 | 说明 |
|---|---|---|
| 客户端（6 副本真源） | `publish-client-v412/fhes-workspace.html` | 1,805,502 B / V5.0.34 / 纯 CRLF；6 副本字节全等 |
| 顾问端前端（真源） | `fhes-relay-svc/public/index.html` | 阶段B底稿称 `src/consultant/app.js` 已不存在，实际合并于此；md5 `a58938067…` / ~960,499B |
| 顾问端后端（relay 服务） | `fhes-relay-svc/server.js` | `RELAY_VERSION=1.1.7`；含 `/api/fid/*` 端点族（client-JWT 代理写） |
| 客户端 5 同步副本 | 根 `fhes-workspace.html` / `publish-client/` / `publish-personal/{family,index}.html` / `web-client/family.html` | 受 `contract_points.json` 等价/字节断言约束 |

### 1.2 G1 / G2 / G3 现状总表

| 项 | 阶段B底稿记载 | 2026-11-13 实测坐标 | 状态 |
|---|---|---|---|
| **G1-①** `saveToFid` 云端归户 | no-op 桩（V2.0 §4 B1） | `fhes-workspace.html:23493` 返回 `fid_not_ready`；调用点 `:23668` 传 `fid=null` | ⚠️ **待接通**（按 D-5 不拔除桩，归户改走 relay `/api/fid/*`） |
| **G1-②** `fhesFidMemberBind` / `fhesFidElderBind` | TODO 无实现 | `:22870` 仅 TODO 注释；`:22869` `fhesFidElderBind` 空桩 `return;` | ⚠️ **待实装归户**（复用语 `fid*` 键族 `:947–957`） |
| **G1-③** relay `/api/fid/*` 端点 | 待建设 | `server.js:1012–1040` + `:348 fidCloudProxy`（client-JWT 代理写 + `:339 fidAccessibleBy` 防越权） | ✅ **已就绪（云端半边）** |
| **G1-④** §4.2/4.3/4.4/4.5 递延 | 递延 P1 | 现状测绘/迁移方案记载：FAMILY_TYPE 枚举 / 共享码→fid 映射 / 周表 fid 归属 / 顾问端家庭视图重建 均待建 | ⚠️ **待设计定稿**（本轮可只做最小可闭环子集） |
| **G2** `visitWriteBackToFamily` | 阶段B底稿 `app.js:7992` 已落地 | `public/index.html:8621–8644` 完整实现；调用点 `:8374`；`family_id` 取 `v.family_id\|\|''`（`:8624`） | ✅ **已落地（惰性）**——待 G1 提供 `family_id` 即激活 |
| **G2 上游** `visitCreate` family_id | `app.js:7668` 恒空 | `public/index.html:8293–8311` `family_id:(opt.family_id\|_ofid\|'')`，`_ofid=pickSelfFid(client.selfData)` `:8296` | ⚠️ 恒空，根因 = G1 未归户 → `selfData` 无 fid |
| **G3①** `fhesCloudCons` JWT | 档1 决定保持 anon | `public/index.html:11152–11163` 仅 `publishableKey(anon)`，无 JWT | ✅ **按 D-5/D-10 保持 anon**（visits 写经 relay server.js client-JWT 代理，不依赖此直写） |
| **G3②** snap 注入 `advisor_id` | 档1 已落地 | `public/index.html:8192–8195` `snap[0].advisor_id=_sid;` | ✅ **已落地（DONE）** |
| **G3③** fid 归户 `family_id` + JWT claim | 待档2 | `:8300` 注入点已就位（待 G1 数据）；JWT `family_id` claim 全仓**零注入点**（claim 只能靠平台 OAuth Hook，能力未证实） | ⚠️ family_id 待 G1；claim → **降级为 relay 服务端强制过滤 + `fid_audit` 留痕**（阶段B底稿 O-2 备选，中期） |
| **G3④** 其余 9 表 RLS | 全 `ALL(true)`+anon 全 DML | N1 放宽锁定已执行：`fhes_relay_store`/`fhes_relay_events`/`fhes_relay_probe2` 保留 anon；`fhes_events`/`fhes_data_overrides`/`fhes_data_override_history` 已锁；`profiles`/`quick_life_results`/`fhes_fbin_deep_bank` 出 scope | ✅ **D-7 裁决：本轮仅 `fhes_visits` 闭环，其余归 N1 零 DDL** |

### 1.3 `fhes_visits` RLS 真值（G3 本轮唯一需闭环的表）

- 已落三策略（`fhes_visits_advisor_owner` / `fhes_visits_family_read` / `fhes_visits_service_all`）+ `REVOKE ALL ... FROM anon`（来源：`FHES_lrDReX_fhes_visits_RLS收紧_对账与回滚_V1.0_2026-11-10.sql`）。
- **42501 空窗根因**：顾问端直写路径曾用 anon `fhesCloudCons` → `advisor_id=auth.uid()` 恒空 → `WITH CHECK` 失败。现 visits 写经 relay `server.js` client-JWT 代理（`verifyUserSession` + `fidCloudProxy`）携带真实用户 JWT，故 `advisor_id`/`family_id` 两列须在 JWT 化后由真实值填充。
- **骨架 ≠ 闭环**：两列当前落库空串，`WITH CHECK` 实际恒 false，须 4 前置补齐（G3①/②/③/④）才生效。
- **真值复核铁律**：任何 DDL/GRANT/POLICY 变更前，先用 `pg_class.relrowsecurity` + `pg_policies` + `information_schema.role_table_grants` 取真值，**禁信 `db_describe_table.RLSOn`**（不可靠）。

---

## 2. G1 云端归户（B1）—— #9 核心剩余工作

### 2.1 已具备（不需重写）
- 本地键族 `FID_PREFIX(:945)` + `fidMetaKey/fidMemberKey/fidConsentKey/fidAuditKey/fidIndexKey/fidShareKey/fidReportKey(:947–957)` 已就绪。
- `fidMirror(fm)`（`:959`）已实装：经 `_syncWrite` 落本地 + 随 `selfCloudData` 上云。
- relay `server.js` `/api/fid/`（`:1012` `{resolve,family,member,...}`）client-JWT 代理写 + `fidAccessibleBy` 防越权已就绪。

### 2.2 待实现（最小可闭环子集，建议本轮范围）
1. **客户端→relay 归户接通**：在合适时机（家庭成员绑定 / 自查落库 / 授权确认）调用 `server.js /api/fid/member` 等端点，把本地 `fid*` 明细经 client-JWT 落到 relay 云端。注意 `saveToFid(:23493)` 按 **D-5 不拔除**（保留 no-op 桩），归户改由新增「relay 归户调用」承接，避免与 D-5 冲突（O-1 待主理人最终确认是否保留双通道）。
2. **`fhesFidElderBind` / `fhesFidMemberBind` 实装**：替换 `:22869` 空桩，复用 `:947–957` 键族，触发上面的 relay 归户调用。
3. **consent 云侧 backstop**：`server.js` 全仓 Grep `consent|WITHDRAWN|遮挡` **零命中** → 客户端 `fidConsentGate(:956)` 仅为本地遮挡，云侧无 backstop。G3 须补（RLS 策略或 relay 中间件，见 §5 决策点 3）。
4. **§4.2/4.3/4.4/4.5 递延**：本轮建议只做「最小归户闭环」，**不强行补全** FAMILY_TYPE 枚举 / 共享码映射 / 周表归属 / 顾问端家庭视图重建（列为挂起，待 G1 PRD 设计定稿轮）。

---

## 3. G2 回写（A1）—— 已落地，数据驱动激活

- 实现体 `public/index.html:8621–8644` 已完整：取 visit → `apiGet('/api/all')` 取客户端云账户 → 写 `wb_fhes_fid_<fid>_visit_<vid>` 到其 `selfData`（幂等键 + `writeRuleLog`）。
- 调用点 `:8374`（收尾成功 `visitSetStatus(vid,'done')`）。
- **激活条件**：G1 归户后 `client.selfData` 带真实 fid → `visitCreate:8296` `_ofid=pickSelfFid(selfData)` 取到 fid → `family_id` 非空 → 回写落点有归属。
- **结论**：G2 本轮**零代码改动**，验证为主（幂等键 + 回写通道 + own 通 / foreign 42501 变异真红）。

---

## 4. G3 隔离闭环（A2）—— 4 前置精确处置

| # | 前置 | 本轮处置（据 D-5/D-7/O-2） | 状态 |
|---|---|---|---|
| ① | `fhesCloudCons` 未带用户 JWT | **保持 anon**（平台 OAuth Hook 能力未证实）；visits 写入经 relay `server.js` client-JWT 代理，不依赖 `fhesCloudCons` 直写 | ✅ 已就位 |
| ② | snap 未注入 `advisor_id` | `:8192–8195` 已注入 | ✅ DONE |
| ③ | fid 归户未注入 `family_id`+JWT claim | `family_id` 注入点 `:8300` 待 G1 数据；JWT `family_id` claim → **降级为 relay 服务端强制过滤 + `fid_audit` 留痕**（中期，O-2 备选） | ⚠️ 待 G1 + relay 服务端补 |
| ④ | 其余 9 表 `ALL(true)`+anon | **D-7 裁决：本轮仅 `fhes_visits` 闭环**；其余 9 表归 N1（已放宽锁定）零裸 DDL | ✅ 零回归、不打断 |

**G3 本轮最小动作** = 让 `fhes_visits` 在真实 JWT（relay 代理携带）下 own 通 / foreign 42501 变异真红；并补 relay 服务端 `family_id` 强制过滤 + `fid_audit` 留痕（替代平台 claim）。

---

## 5. 需主理人裁决的未决决策点

| # | 决策点 | 选项 / 建议 | 影响 |
|---|---|---|---|
| 1 | 平台 OAuth Hook / JWT claim 能力是否证实？ | A. 证实 → 可做 `fhesCloudCons` JWT 化（中期）；B. **未证实 → 保持 anon + relay 代理 + 服务端过滤**（阶段B底稿 O-2 备选，推荐） | 决定 G3①/③ 方案 |
| 2 | 客户端→relay fid 归户**触发时机** | A. 家庭成员绑定动作；B. 自查落库时；C. 授权确认弹窗 | 决定 G1 接通的 UI 挂载点 |
| 3 | consent 云侧 backstop 设计 | A. `fhes_fid_*` 表加 RLS 策略（需 DDL 授权轮）；B. **relay 中间件 `fidAccessibleBy` 扩展**（零 DDL，推荐） | 决定 G3 云侧遮挡实现路径 |
| 4 | D-7 是否确认「本轮仅 `fhes_visits` 闭环、9 表归 N1」 | 确认（推荐）/ 调整 | 决定 G3④ 范围 |
| 5 | G1 §4.2/4.3/4.4/4.5 是否纳入本轮 | A. **仅最小归户闭环**（推荐）；B. 全量补全（需 G1 PRD 设计定稿轮） | 决定 #9 工作量与风险面 |
| 6 | 双部署授权 | 客户端 6QA9X（`?sharecode=KZGFZR2XWI`）+ 顾问端 lrDReX（`?sharecode=VKBTMFSNEY`）均须**另轮当轮显式授权** | 部署闸口 |

---

## 6. 串行实施计划（G1→G2→G3，禁止并行多实现轮）

```
[阶段 B 档1 · 已完成并部署（继承 阶段B底稿 §4）]
  snap advisor_id 注入 / visitWriteBackToFamily 调用点 / fhesCloudCons 保持 anon / 3 副本同步
        ↓（已稳定）
[#9 实施轮 · 本件范围，须主理人确认 §5 裁决 + 授权动码]
  G1 归户接通（客户端→relay /api/fid/* + fhesFidElderBind 实装 + consent 云侧 backstop）
        ↓ G1 提供 family_id
  G2 数据驱动激活（零代码改动，验证为主）
        ↓ 并行
  G3③④ 闭环（family_id 注入 + relay 服务端过滤/审计 + fhes_visits 真实 JWT 实证）
        ↓ 门禁 + 影子验证
  双部署（6QA9X + lrDReX，另轮授权）
        ↓
  线上取证（B 方法：真实 JWT 探针，own 通 / foreign 42501 变异真红；零真实云写副作用）
```

**每阶段铁律**：底稿 → 动码 → 门禁（6 副本字节全等 + 纯 CRLF + cloud-sep/advisor-slot/preflight 子集全绿）→ 部署（另轮授权）。
**G10 C4 优先**：动码前先用阶段 0/1 构建链 + 影子门禁做零线上改动验证，影子全绿才放行（阶段 2/3 不启动）。

---

## 7. 风险清单（来自三路审计）

1. **文档坐标过时**：阶段B底稿称 `src/consultant/app.js`，真源已合并为 `fhes-relay-svc/public/index.html`；起草 PRD 时一律以本件 11-13 坐标为准。
2. **`saveToFid` 不拔除（D-5）**：归户改由 relay 承接，若 PRD 仍按「去桩 P0」写验收会与 D-5 冲突 → O-1 待主理人确认。
3. **`family_id` 恒空是 G2/G3 共同硬阻塞**：须先 G1 归户注入 + relay 服务端过滤，否则 RLS 收紧必 42501 打断 T94 写入。
4. **平台 JWT/claim 能力未证实（G3①）**：claim 只能靠平台 OAuth Hook；若不可行须走「relay 代理 + 服务端过滤」降级（O-2）。
5. **跨云不直读**：6QA9X↔lrDReX 不互通，G2 回写须走 relay 代理落 6QA9X，本地镜像仅过渡。
6. **9 表全放开不可与 N1 并行冒进**：`fhes_relay_store`/`fhes_relay_events` 裸 `REVOKE anon` 会断 T94/P2-02/email_queue（含 Agent Mail 每小时真实外发）→ D-7 已裁本轮不碰。
7. **"骨架≠闭环"误判**：`fhes_visits` 三策略仅是「默认拒绝」，在 `family_id` 注入 + 真实 JWT 前**不得当作已恢复**；N2 空窗随 G3 才恢复。
8. **串行铁律与双闸**：同触客户端单文件 + 顾问端 `public/index.html` + 两云 RLS，禁止并行；动码等本件落盘、部署另轮授权；禁整跑 `_sync_all92.js`、禁改 `fhes-data.*.js`、禁整跑 `fhes_release_gate.js`。
9. **裸改 DDL 红线**：`fhes_relay_store`/`fhes_relay_events` 严禁裸 `REVOKE anon`；`fhes_fid_*` 六表 DDL 为草稿，须主理人单独 DDL 授权轮方可执行。

---

## 8. 下一步

- **本件落盘即满足 D-1「先出底稿」**：#9 范围已从「全量 G1/G2/G3」收窄为「G1 归户接通 + G3③④ 闭环」（G2/G3②/档1 已落地）。
- **待主理人确认 §5 六项裁决**（尤其 D-5 双通道、claim 降级、consent 实现路径、D-7 范围），授权后起草增量 PRD 与实施。
- **优先 G10 C4 阶段 0/1 影子门禁零线上改动验证**，再动码。
- 动码须升版本戳（客户端 V5.0.34 → V5.0.35，四戳联动 + 6 副本 + 门禁子集 + 双部署授权）。

> ⛔ 本件为只读对账产物，不含任何代码/云库/部署改动。所有写操作须主理人另轮显式授权。
