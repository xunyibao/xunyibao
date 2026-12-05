# FHES 阶段 B「G1 / G2 / G3」增量架构设计 V1.0

> **文档编号**：XYG-FW-STAGEB-ARCH / **V1.0**　**日期**：2026-11-11　**状态**：✅ 增量架构设计定稿（权威对账底稿的设计输入）
> **上位文档**：`docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`（§4 / §5 G1·G2·G3 / §6 D-1·D-2·D-3 / §7 阶段 B）、`docs/FHES_P0-01_实现权威对账底稿_V1.0.md`
> **真根（唯一权威）**：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`，下文所有路径均相对真根
> **取证性质**：✅ 全程只读（磁盘 Grep/Read + SDK 反解 + 既有云库内省记录 + 线上 GET 实证记录）。**零代码改动、零云库写入、零 DDL/DML、零 GRANT/POLICY、零部署、零发布闸整跑**
> **授权边界**：D-1 已裁决「启动完整实施轮」，但授权止于「出 PRD / 设计 / 底稿」；工程师动码须等权威对账底稿落盘，部署须另轮当轮显式授权。本文不授权任何实施动作。
> **SLOGAN**：询健康之道，祐生命之光

---

## 0. 一句话结论与推荐选型

> **推荐「relay 中转（同云权威归户）」：把 fid 归户的权威写入点放在 `fhes-relay-svc`（lrDReX 侧），由 relay 复用既有 `fhes_relay_store` 的 `collection/key/data` KV 模型新增 `fid_*` 集合并扩展 `rebuildFrom` 白名单；顾问端 `fhes_visits` 写仍走 SDK 直连 lrDReX（同云、无需中转），只需完成「会话 JWT 化 + snap 注入 `advisor_id`」；绝不新增跨云凭证、绝不顾问端直写 6QA9X、绝不动 6 副本。**
>
> 决定性依据（本轮新取证）：客户端 `fhes-workspace.html:18405` 与顾问端 `app.js:6493` 的 `API_BASE` **同为** `https://xunyibao-advisor-workbench.app.workbuddy.host`；`pushSelfCloud()`（`:18944-18960`）把含 `wb_fhes_fid_<fid>_*` 的 `selfData` blob 经 `POST /api/user/:id` → `server.js:362-363` → `pUpsert('users',…)` → `cloudUpsert('fhes_relay_store',…)`（`:36-39`）落到 **lrDReX**。即 **fid 键族的云端副本本来就在顾问云**，G1「云端归户」不是「把数据从 6QA9X 搬到 lrDReX」，而是「把已在 lrDReX 的、按 uid 分散的 selfData blob 提升为按 fid 的权威归户结构」。因此真正的「跨云」不是数据搬运，而是 **顾问端（lrDReX JWT）无法读写客户端 6QA9X 的结构化表**；解决方式是让顾问端不碰 6QA9X，而非打通两云。

**三条链路影响面结论**：T94 巡访 / P2-02 归因 / email_queue **零改动、零污染**；新增端点只写独立 `fid_*` 集合，明确禁止写 `fhes_relay_events`、`email_queue`、`notifications`、`productcodes`，并禁止调用 `notify_send()`（避免触发 ACTIVE 的 Agent Mail 每小时真实外发副作用 N5）。

---

## 1. 取证基准 · 已实证约束（不得推翻的地基）

| # | 已实证事实 | 真源坐标 / 证据 |
|---|---|---|
| C-01 | 两云不互通、不可直读：`6QA9X`(xunyibao-family-health) 与 `lrDReX`(xunyibao-advisor-workbench) | V2.0 §8.3；`fhes-workspace.html:15785-15795`；`app.js:10489-10500` |
| C-02 | 客户端 `fhesCloud()` 按 `location.hostname` 自适应，**仅** `xunyibao-family-health` 域绑 6QA9X，其余域返回 `null` | `fhes-workspace.html:15789-15792`（`publishableKey:'wbpk_6QA9X…'`） |
| C-03 | 顾问端 `fhesCloudCons()` **固定**绑 lrDReX，配置仅有 `endpoint / oauthRelayBaseUrl / publishableKey`（anon），无用户 JWT 参数 | `app.js:10489-10500`（`publishableKey:'wbpk_lrDReX…'`） |
| C-04 | 平台 SDK `getSession()` 返回 `{data:{accessToken,refreshToken,expiresAt,user}}`；取 token 正确路径 `s.data.accessToken`（**非** `s.data.session.access_token`） | SDK `getSession(){return S(await this.sessions.ensure())}`；`consAcctBoot()` `app.js:10949-10952` 用 `d.session||d` 兼容 |
| C-05 | lrDReX `fhes_visits` 三策略已落：`fhes_visits_advisor_owner`(authenticated, FOR ALL, `USING/WITH CHECK advisor_id=auth.uid()`)、`fhes_visits_family_read`(SELECT, `family_id<>'' AND family_id=coalesce(auth.jwt()->>'family_id','')`)、`fhes_visits_service_all`(service_role true)；anon 已 REVOKE | `docs/FHES_lrDReX_fhes_visits_RLS收紧_对账与回滚_V1.0_2026-11-10.sql:15-21` |
| C-06 | `GRANT` + `POLICY` 是两道门；线上 `POST fhes_visits`（anon）→ 401 `DATABASE_42501`，**根因 = 未 GRANT anon**，探针零落库（count=0） | 同上 `:27-34`；V2.0 §3.2 |
| C-07 | lrDReX `auth.uid()` 返回 **text**、`auth.jwt()` 返回 **jsonb** | team-lead 派单已实证；`.sql:18-20` |
| C-08 | 6QA9X 全 6 表 RLS 已收口：`profiles/quick_life_results` 用 `owner_id\|id = auth.uid()`（列 text）；三张全局表只读；`fhes_events` 全锁仅 service_role | V2.0 §2 / §3.2 / §8 |
| C-09 | 客户端 6 副本须字节全等、纯 CRLF；改顾问端 `app.js` 须刷 6 处锁 | V2.0 §3.1、§7；`contract_points.json:54`、`_preflight_consultant_src.js:23`、`_verify_advisor_slot.js:78-82` ZERO_REG 自指闭环、三副本字节数 |
| C-10 | relay 仍用 `x-wb-webapp-access-key` + `CLOUD_KEY`(publishableKey/anon) 直写；其余 9 表策略全 `ALL using=true` | `server.js:15-19, 26-34`；`.sql:23-25` |
| C-11 | `fhes_visits` 骨架 =「默认拒绝」而非「按身份放行」；**不得当作 T94 巡访云端写入已恢复**（N2 空窗保留） | V2.0 §8.1 |
| C-12 | `fhes_visits` 0 行；本地主源 `fhes_visits_local` + `pending_sync` 队列不丢；`consVisitSyncPending()` 在 boot/online 自动消费 | `.sql:12`；`app.js:7495 / 7549 / 7555 / 7590 / 7597 / 7602` |

**本轮新增取证（决定设计走向，均只读）**

| # | 新发现 | 坐标 |
|---|---|---|
| N-01 | **客户端与顾问端 `API_BASE` 同为 lrDReX 域**，两端 `/api/*` 均带 `?sharecode=VKBTMFSNEY` | `fhes-workspace.html:18405-18410`；`app.js:6493-6498` |
| N-02 | **`selfData`（含 `wb_fhes_fid_<fid>_*`）经 relay 落 lrDReX `fhes_relay_store.users`**，非 6QA9X | `fhes-workspace.html:18684-18694 / 18944-18960`；`server.js:362-363 / 36-39 / 51-62` |
| N-03 | SDK `createWorkBuddyCloud` 构造时 `database = et(cfg, createCloudFetch(cfg, () => auth.getAccessToken()))`；`createCloudFetch` **恒设** `x-wb-webapp-access-key: publishableKey`，且**仅当** `!headers.has('Authorization')` 时注入 `Authorization: Bearer <accessToken>` | SDK（minified）：`we(r,e)`、`se.constructor` |
| N-04 | `auth` 模块自身使用 `anonymousTokenProvider`（恒返回 `undefined`），故登录/刷新端点只带 publishableKey；database/storage/llm 才带用户 JWT | SDK：`oe=a(()=>Promise.resolve(void 0),"anonymousTokenProvider")`、`this.auth=new D(e,we(e,oe),…)` |
| N-05 | `getAccessToken() = (await sessions.ensure())?.accessToken`；`sessions.ensure()` 从 PKCE store 读会话，`isExpiring`（阈值 90s）自动 `refreshOnce` | SDK：`ce.ensure()` / `refreshOnce()` / `isExpiring()` |
| N-06 | SDK **无** `setSession` / `app_metadata` / `claims` / 自定义 token hook（全文 0 命中）；`user_metadata` 仅 1 处且只用于解析 `/v1/user/me` 响应（`Fe()`）；`createWorkBuddyCloud(config)` 仅接受 `endpoint/oauthRelayBaseUrl/publishableKey/fetch/storage` | SDK 全文 71,891 B / 7 行 minified，`je(r)` freeze 四字段 |
| N-07 | `rebuildFrom()` 只加载 8 类 collection（users/submits/books/assess/overrides/override_hist/notifications/productcodes/rolecodes/email_queue/transfers）+ `fhes_relay_events`；**新增 collection 若不扩展白名单，relay 重启即丢**（T94 已踩 `redeems` 坑） | `server.js:49-66`；`docs/FHES_T94_..._V1.0.md:29` |
| N-08 | `visitCreate` 已写 `advisor_id`（`window.CONS_ACCT.uid \|\| opt.advisor_id \|\| ''`），`family_id` 恒 `''`；`consVisitCloudUpsert` 的 `snap` 是 `v` 深拷贝，不注入任何列 | `app.js:7665-7678`；`app.js:7560-7563 / 7585` |
| N-09 | `fhes_visits` 现 schema 为 **14 列**（`visit_id/owner_id/family_id/advisor_id/kind/plan_at/exec_at/status/note/linked_consult/gps_lat/gps_lng/created_at/updated_at`），**无 `test_id` 列** | `app.js:7665-7678`；T94 §一 #3、`.sql:11` |
| N-10 | `visitWriteBackToFamily` 全库**零调用点**；`consVisitFinish` 仅在核销成功后 `done(...)` | `app.js:7988-7992`；`app.js:7718 / 7734-7738 / 7828` |
| N-11 | 6 副本清单与顾问端 3 副本清单、6 处锁常量当前值 | `docs/FHES_P0-03_云端核销与防复用_增量设计_V20261108.md:43,344-358`；`contract_points.json:54`；`_preflight_consultant_src.js:23`；`_verify_advisor_slot.js:78-82` |

---

# Part A · 系统设计

## 2. Implementation Approach（难点 · 选型 · 架构模式）

### 2.1 四个核心技术难点

1. **跨云「伪命题」**：G1/A1 被描述为「跨云写入」，但实证（N-01/N-02）表明家庭数据副本本就在 lrDReX。真正难点是**双云 JWT 互不识别**：顾问端持有的是 lrDReX 签发的 JWT，6QA9X 的 `profiles/quick_life_results` 策略 `= auth.uid()` 只认 6QA9X 的 `sub`；且 6QA9X `fhes_events` 仅 service_role。→ 结论：**不做跨云打通，做单云权威归户**。
2. **anon → authenticated 的迁移不能靠「换 key」**：SDK 机制（N-03/N-04/N-05）证明 `fhesCloudCons()` 的配置无需改，只要会话有效，`database` 请求自动带 JWT。难点在于「写入前必须 await 会话」与「`advisor_id` 必须取 JWT `sub` 而非本地态」。
3. **`family_id` claim 不可得**：SDK 无自定义 claim / token hook（N-06），而 `fhes_visits_family_read` 依赖 `auth.jwt()->>'family_id'`。难点是给出**不依赖 claim 亦可落地**的可见性方案，且不能把安全边界退到前端。
4. **零 DDL 约束下的数据模型**：本轮禁止 DDL，但 G1 需要「集合/表 + 成员授权矩阵 + 可见性」。难点是用既有 `fhes_relay_store` KV 模型表达关系化语义，且必须修掉 `rebuildFrom` 白名单（N-07）否则重启丢数据。

### 2.2 框架 / 库选型（含理由）

| 层 | 选型 | 理由 |
|---|---|---|
| 客户端 / 顾问端运行时 | **原生 ES5-ish JS + 单文件 HTML**（现状，不引入构建期框架） | 真源为 1.78 MB 单文件、6 副本字节全等 + 纯 CRLF + 精确字符串门禁（402 锚点）；引入任何框架都会触发 6 副本重建 + 资产闸 + 四戳互锁，成本与风险不成比例 |
| 云 SDK | **`workbuddy-cloud-sdk.js`（本地随发布件，零 npm 依赖）** | 已提供 `auth.getSession()/refreshSession()`、`database.from().upsert()/select()`、`createCloudFetch` 自动 JWT 注入；不需要替换或包装 |
| 服务端 | **Node.js 原生 `http` + 全局 `fetch`（server.js 现状，「纯 HTTP，无第三方依赖」）** | `server.js:1` 明确零依赖；新增端点沿用 `readBody/send/pUpsert/cloudUpsert`，不引入 Express/ORM |
| 存储 | **`fhes_relay_store` 的 `collection/key/data` KV（现状）→ 阶段 B 新增 `fid_*` 集合；远期可选关系表** | 零 DDL、复用 `pUpsert`/`cloudUpsert`/`rebuildFrom`；关系表需 DDL 授权轮，拆到 S4 |
| 鉴权 | **平台 auth（OTP/Password/OIDC）+ PostgREST RLS（GRANT + POLICY 两道门）** | 已落地骨架；不再自建鉴权 |
| 测试 | **Node 内置 `crypto`/`assert` + headless Chromium `page.route` 拦截（T91 口径）** | 沿用既有门禁与变异验证体系，零新增包 |

### 2.3 架构模式

- **分层**：`Presentation（客户端 6 副本 / 顾问端 3 副本）` → `Application Service（顾问端 consVisit* / 客户端 fid* 键族）` → `Bridge（fhes-relay-svc，唯一跨端权威写入点）` → `Data（lrDReX：fhes_relay_store + fhes_visits；6QA9X：结构化表，顾问端不触达）`。
- **模式**：**Bridge + Repository + Policy Guard**。relay 作 Bridge/Repository（屏蔽 KV 与关系表差异）；RLS 作 Policy Guard（权威安全边界）；前端 `fidConsentGate()`（`fhes-workspace.html:951`）仅作 UI 判定与审计留痕，**不作安全边界**（P0-01 §4.6 已定「客户端判定 + 留痕，服务端 P2-03 RLS 兜底」）。
- **一致性**：LWW + 逐键 kts 仲裁（`arbitratePush/arbitratePull`，`:18868 / :18908`）沿用；归户写入采用 **`ref` 幂等**（沿用 T94 `POST /api/productcode/redeem` 的 `_m.refs` 范式），避免重试产生重复归户。
- **失败模型**：**本地主源不丢 + pending 队列 + boot/online 自动消费**（`app.js:7495/7549/7602`），与既有 T91 去静默吞错改造一致。

---

## 3. File List（相对真根）

> 图例：`[只读]` 本轮不改动；`[设计新增]` 本文产物；`[实施·待授权]` 未来工程师改动（本文不执行）；`[锁]` 改动会触发刷新。

| 路径 | 角色 | 本轮 | 触发面 |
|---|---|---|---|
| `docs/FHES_阶段B_G1G2G3_增量架构设计_V1.0_2026-11-11.md` | 本文（权威对账底稿设计输入） | `[设计新增]` | — |
| `docs/FHES_阶段B_G1G2G3_class-diagram.mermaid` | 类图抽取件 | `[设计新增]` | — |
| `docs/FHES_阶段B_G1G2G3_sequence-diagram.mermaid` | 时序图抽取件 | `[设计新增]` | — |
| `docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md` | 上位 | `[只读]` | — |
| `docs/FHES_P0-01_实现权威对账底稿_V1.0.md` | 上位 | `[只读]` | — |
| `docs/FHES_lrDReX_fhes_visits_RLS收紧_对账与回滚_V1.0_2026-11-10.sql` | RLS 骨架 + 回滚脚本 | `[只读]` | 云端策略层（S4，须授权） |
| `docs/_work_a17_evidence.md` | JWT 探针历史证据（含 SOP） | `[只读]`→追加证据 | — |
| `docs/FHES_T94_ref幂等与巡访产品码_权威对账底稿_V1.0.md` | ref 幂等 / 巡访产品码范式 | `[只读]` | — |
| `publish-client-v412/fhes-workspace.html` | **客户端真源** | `[只读]` | **6 副本重建**（S3 可选） |
| `fhes-workspace.html` / `publish-client/fhes-workspace.html` / `publish-personal/family.html` / `publish-personal/index.html` / `web-client/family.html` | 客户端 5 副本 | `[只读]` | `cp -p` 同步（S3 可选） |
| `src/consultant/app.js` | **顾问端真源** | `[只读]` | **3 副本重建 + 6 处锁刷新**（S2） |
| `publish-consultant/fhes-consultant-platform.html` / `publish-advisor/index.html` / `fhes-relay-svc/public/index.html` | 顾问端 3 副本 | `[只读]` | 字节全等 + 纯 CRLF（S2） |
| `contract_points.json:54` | md5 锁 `consultant_md5_lock.expectMd5` | `[锁]` | S2 |
| `_preflight_consultant_src.js:23` | `ONLINE_MD5` | `[锁]` | S2 |
| `_verify_advisor_slot.js:78-82` | ZERO_REG 四行（含自指闭环） | `[锁]` | S2 |
| `fhes-relay-svc/server.js` | relay 主源（687 行 / 43,287 B / 纯 CRLF） | `[只读]` | **仅 relay 侧**（S1，零副本零锁） |
| `fhes-relay-svc/data.json` | 容灾备份 | `[只读]` | — |
| `fhes-relay-svc/public/workbuddy-cloud-sdk.js` 等同族 SDK | 平台 SDK | `[只读]` | — |
| `_rebuild_cons_p202.js` / `_recover_consultant_src.js` / `_inject_fbin_all.js` | 顾问端重建链 | `[只读]` | S2 调用 |
| `_work_t94/_t94_gate2.js` | 6 处锁刷新范式（自指闭环顺序） | `[只读]` | S2 参照 |
| `docs/_verify_stageB_fid_bridge.js` / `docs/_verify_stageB_jwt_probe.js` / `docs/_work_stageB_qa_report.md` | 新增验证脚本 / 报告 | `[实施·待授权]` | S2 / S4 |

---

## 4. Data Structures and Interfaces（classDiagram）

> 完整可渲染版本见 `docs/FHES_阶段B_G1G2G3_class-diagram.mermaid`。

```mermaid
classDiagram
    class CloudSession {
        +string accessToken
        +string refreshToken
        +number expiresAt
        +CloudUser user
        +getSession() SessionResult
        +refreshSession() SessionResult
        +getAccessToken() string
    }
    class CloudUser {
        +string id
        +string name
        +string phone
        +boolean isAnonymous
    }
    class FidFamily {
        +string fid
        +string name
        +string familyType
        +string ownerUid
        +string createdAt
        +string plan
        +number expires
        +number memberCount
        +number updatedAt
    }
    class FidMember {
        +string fid
        +string mid
        +string uid
        +string role
        +string relation
        +string status
        +string consentStatus
        +boolean visible
        +boolean proxyAllowed
        +string joinedAt
    }
    class FidAclEntry {
        +string fid
        +string subjectRole
        +string subjectUid
        +string dataDomain
        +string action
        +boolean allowed
        +boolean consentRequired
        +string grantedBy
        +number at
    }
    class FidShareBind {
        +string fid
        +string shareCode
        +string ownerId
        +number boundAt
    }
    class VisitRecord {
        +string visit_id
        +string owner_id
        +string family_id
        +string advisor_id
        +string kind
        +string plan_at
        +string exec_at
        +string status
        +string note
        +string linked_consult
        +number gps_lat
        +number gps_lng
        +string created_at
        +string updated_at
    }
    class FidVisitLink {
        +string visitId
        +string fid
        +string mid
        +string advisorId
        +string ref
        +number linkedAt
    }
    class RelayStoreRow {
        +string collection
        +string key
        +json data
        +string updated_at
    }
    class ConsAuthService {
        +fhesAuthCons() AuthModule
        +awaitSession() CloudSession
        +jwtUid() string
        +isExpiring(s) boolean
    }
    class ConsVisitCloudUpsert {
        +upsert(v) Promise
        +buildSnap(v, session, fidResolver) VisitRecord
        +enqueue(vid, task) Promise
        +pendingAdd(vid) void
        +syncPending() boolean
    }
    class VisitWriteBackService {
        +writeBack(vid) void
        +resolveFid(ownerId) string
        +linkVisitToFamily(v, fid) FidVisitLink
    }
    class FidRegistryService {
        +upsertFamily(fid, meta) RelayStoreRow
        +upsertMember(fid, mid, data) RelayStoreRow
        +bindShare(fid, code) RelayStoreRow
        +putAcl(fid, entry) RelayStoreRow
        +linkVisit(ref, payload) RelayStoreRow
        +resolveFidByOwner(ownerId) string
        +rebuildFrom(store, events) void
    }
    class RlsPolicyGuard {
        +advisorOwnerPolicy() string
        +familyReadPolicy() string
        +serviceAllPolicy() string
        +grantGate() string
        +evaluate(role, snap) boolean
    }
    class JwtProbeHarness {
        +probeOwnWrite(jwt) ProbeResult
        +probeOwnRead(jwt) ProbeResult
        +probeForeignWrite(jwt) ProbeResult
        +probeForeignRead(jwt) ProbeResult
        +probeAnon() ProbeResult
        +mutateAndAssertRed() boolean
        +cleanupProbeRows() void
        +assertZeroPollution(before, after) boolean
    }
    class ProbeResult {
        +string caseId
        +number httpStatus
        +string dbCode
        +boolean passed
        +string note
    }

    CloudSession "1" --> "1" CloudUser : carries
    FidFamily "1" *-- "0..*" FidMember : contains
    FidFamily "1" *-- "0..*" FidAclEntry : governedBy
    FidFamily "1" *-- "0..*" FidShareBind : mappedBy
    FidFamily "1" *-- "0..*" FidVisitLink : aggregates
    FidVisitLink "1" --> "1" VisitRecord : links
    FidMember "1" --> "0..*" FidAclEntry : subjectOf
    RelayStoreRow "1" ..> FidFamily : persistedAs
    RelayStoreRow "1" ..> FidMember : persistedAs
    RelayStoreRow "1" ..> FidAclEntry : persistedAs
    RelayStoreRow "1" ..> FidVisitLink : persistedAs
    ConsAuthService "1" --> "1" CloudSession : reads
    ConsVisitCloudUpsert "1" --> "1" ConsAuthService : requires JWT
    ConsVisitCloudUpsert "1" --> "1" VisitRecord : buildsSnap
    VisitWriteBackService "1" --> "1" ConsVisitCloudUpsert : triggers
    VisitWriteBackService "1" --> "1" FidRegistryService : resolveFid
    FidRegistryService "1" --> "1" RelayStoreRow : writes
    ConsVisitCloudUpsert "1" ..> RlsPolicyGuard : checkedBy
    JwtProbeHarness "1" ..> RlsPolicyGuard : verifies
    JwtProbeHarness "1" ..> ProbeResult : produces
```

---

## 5. Program Call Flow（sequenceDiagram）

> 完整可渲染版本见 `docs/FHES_阶段B_G1G2G3_sequence-diagram.mermaid`。

```mermaid
sequenceDiagram
    autonumber
    participant U as 顾问端浏览器
    participant C as 客户端浏览器
    participant SDK as WorkBuddyCloud SDK
    participant AU as 平台 Auth (lrDReX)
    participant DB as lrDReX REST (fhes_visits)
    participant RL as fhes-relay-svc
    participant KV as fhes_relay_store (lrDReX)
    participant RLS as RLS Policy Guard
    participant QA as JWT 探针 Harness
    participant CAS as ConsAuthService

    Note over U,KV: 初始化 / 会话恢复（现状代码，本轮不改）
    U->>SDK: fhesCloudCons() -> createWorkBuddyCloud(publishableKey)
    SDK->>SDK: auth = D(cfg, createCloudFetch(cfg, anonymousTokenProvider))
    SDK->>SDK: database = et(cfg, createCloudFetch(cfg, ()=>auth.getAccessToken()))
    U->>AU: consAcctBoot() -> auth.getSession()
    AU-->>U: {data:{accessToken, refreshToken, expiresAt, user}}
    U->>U: CONS_ACCT.uid = data.user.id
    RL->>KV: boot() -> cloudLoad() -> rebuildFrom(store, events)
    Note right of RL: 新增 fid_* 集合必须扩展 rebuildFrom 白名单(N-07)

    Note over C,KV: G1 云端归户（推荐 relay 中转·同云权威）
    C->>C: selfCloudData() 采集 wb_fhes_fid_<fid>_* + u_<uid>_*
    C->>RL: POST /api/user/:id {selfData:{ts,data,kts}} ?sharecode=...
    RL->>KV: pUpsert('users', uid, selfData) -> cloudUpsert
    C->>RL: POST /api/fid/family {ref, fid, meta} (新增·幂等)
    RL->>KV: pUpsert('fid_family', fid, meta)
    C->>RL: POST /api/fid/member {ref, fid, mid, member}
    RL->>KV: pUpsert('fid_member', fid::mid, member)
    C->>RL: POST /api/fid/acl {ref, fid, matrix[]}
    RL->>KV: pUpsert('fid_acl', fid::role::domain::action, entry)
    C->>RL: POST /api/fid/share {ref, fid, shareCode}
    RL->>KV: pUpsert('fid_share', shareCode, {fid})
    RL-->>C: {ok:1, idempotent:false}

    Note over U,DB: G3 顾问端 JWT 化 + snap 注入（S2）
    U->>U: visitCreate(opt) / visitSetStatus / consVisitSaveNote
    U->>U: consVisitCloudUpsert(v) -> _consVisitEnqueue(vid, task)
    U->>CAS: awaitSession() -> getSession()
    CAS->>SDK: auth.getSession() (ensure 自动 refresh)
    SDK-->>CAS: {data:{accessToken, user:{id}}}
    alt 无会话 / token 取不到 / 过期
        CAS-->>U: null
        U->>U: _consVisitPendingAdd(vid) + 明确提示（不降级 anon 写）
    else 会话有效
        U->>U: snap[0].advisor_id = session.user.id (JWT sub)
        U->>U: snap[0].family_id = resolveFid(v.owner_id) (权威映射)
        U->>SDK: db.upsert(snap)
        SDK->>SDK: createCloudFetch: set x-wb-webapp-access-key + Authorization Bearer <JWT>
        SDK->>DB: POST fhes_visits (authenticated)
        DB->>RLS: 门1 GRANT(authenticated) / 门2 POLICY advisor_owner
        RLS-->>DB: WITH CHECK advisor_id = auth.uid() 命中
        DB-->>U: 201 / _consVisitPendingRemove(vid)
    end

    Note over U,KV: G2 回写 visitWriteBackToFamily（S2，零 6 副本）
    U->>U: consVisitFinish(vid) 核销成功后触发
    U->>U: visitWriteBackToFamily(vid)（当前空实现，补调用点）
    U->>RL: POST /api/fid/visit-link {ref:'visit:'+visit_id, visit_id, fid, mid, note}
    RL->>RL: 校验 advisor 归属 + consent_status 授权矩阵
    RL->>KV: pUpsert('fid_visit_link', visit_id, link)
    RL-->>U: {ok:1}
    Note right of RL: 禁止写 fhes_relay_events / email_queue / notifications / productcodes

    Note over QA,DB: 真实 JWT 探针（S5·主理人当轮授权）
    QA->>AU: 取既有已登录会话 JWT_A / JWT_B（禁触发 OTP 短信）
    QA->>DB: P0 own-write (advisor_id=uid_A, family_id=fid_A) Bearer JWT_A
    DB-->>QA: 201 (own 通)
    QA->>DB: P1 own-read ?family_id=eq.fid_A Bearer JWT_A
    DB-->>QA: 200 含 own 行
    QA->>DB: P2 foreign-write (advisor_id=uid_B) Bearer JWT_A
    DB-->>QA: 42501 (WITH CHECK 恒 false·变异真红)
    QA->>DB: P3 foreign-read Bearer JWT_B / family_id='' 旧行
    DB-->>QA: 0 行或 42501（静默空须显式断言，防假绿）
    QA->>DB: P4 anon 仅 publishableKey
    DB-->>QA: 42501 (GRANT 门对照)
    QA->>DB: DELETE ?visit_id=eq.fid_probe_* Bearer own JWT
    DB-->>QA: 204 -> GET 复验 []（零残留）
    QA->>RL: 前后只读快照 /api/health, /api/acq, /api/email_queue, /api/productcode/verify
    RL-->>QA: 逐值相等（探针零污染）
```

---

## 6. Anything UNCLEAR（假设与开放项）

- **A-1（假设）**：`auth.uid()` 与 `CloudSession.user.id`（JWT `sub`）严格为同一 text 值。依据：SDK `Dt()` 由 session payload 的 `sub` 生成 `user.id`；`consAcctBoot()`/`consAfterLogin()` 均把 `u.id` 写入 `CONS_ACCT.uid`。**须由真实 JWT 探针 P0 实测确认**（若不等，须改 `advisor_id` 来源）。
- **A-2（假设）**：`fhes_visits` 以 `visit_id` 为 upsert 冲突列 / 主键。依据：`consVisitCloudUpsert` 用 `db.upsert(snap)` 且 `visit_id` 为业务唯一键。**须只读内省确认**，否则探针 `DELETE ?visit_id=eq.…` 可能失效。
- **A-3（假设）**：`auth.jwt()` 中默认无 `family_id` claim（故 `fhes_visits_family_read` 恒不命中）。依据：SDK 无 claim 注入（N-06）。**须解码一份真实 JWT 确认**（探针前置）。
- **A-4（假设）**：本轮不改客户端真源 `publish-client-v412/fhes-workspace.html`（`saveToFid` 桩保持 `fid_not_ready`），归户全放 relay 侧，从而**零 6 副本重建**。此为成本收敛建议，**须主理人裁决 O-1**。
- **A-5（假设）**：新增 `/api/fid/*` 端点由浏览器跨域调用时，`server.js:214-219` 的 `Access-Control-Allow-Headers: 'Content-Type'` 不含自定义头；故**不引入新自定义请求头**，鉴权沿用既有 `?sharecode=` 与 body 内 `ref`，或由服务端内部触发，避免 CORS 预检改造。
- **A-6（开放）**：`family_id` 单值语义无法表达「一人多家庭」（P0-01 Q13 已定「家庭间隔离、不互通」）。本设计以成员关系多行 + 显式 `fid` 参数为准，不依赖单值 claim。

---

# 设计要点逐项答复（team-lead 指定 7 项）

## 7. ① 跨云写入通道选型

### 7.1 三方案比较矩阵

| 维度 | **方案 A · relay 中转（同云权威归户）** ⭐推荐 | 方案 B · 顾问端直写 6QA9X | 方案 C · 双写本地镜像 |
|---|---|---|---|
| 可行性 | ✅ 高。relay 已持 lrDReX 写入凭证（`server.js:15-19,26-34`），新增 `fid_*` collection 零新凭证 | ❌ **不可行** | 🟡 仅过渡 |
| 双云 JWT | 不触碰 6QA9X，顾问端仍是 lrDReX JWT | 顾问端 JWT 由 lrDReX 签发，6QA9X `auth.uid()` 不认；6QA9X 全 6 表 RLS 已收口、`fhes_events` 仅 service_role → 必然 42501 | 不涉及云端 |
| 与 SEP-01 云分离裁决 | ✅ 一致（客户端 6QA9X 保持独立） | ❌ **违反**「客户端 fhesCloud() 只绑 6QA9X、顾问端固定 lrDReX」的既有裁决 | 一致但无云端闭环 |
| 数据权威 | ✅ 单一权威（relay `fid_*`），消除 selfData 按 uid 多副本的歧义 | 双权威（6QA9X + lrDReX），冲突无仲裁 | ❌ 无权威，跨设备/跨端必然不一致 |
| 新增凭证 / service_role | 零新增；前端仍只有 publishableKey + 用户 JWT | 需 6QA9X 凭证进顾问端 → **安全边界破口** | 零 |
| DDL / GRANT / POLICY | 零（复用 KV） | 需 6QA9X 新表 + 策略 | 零 |
| 副本 / 锁成本 | **零 6 副本、零 6 处锁**（S1 仅 relay 侧） | 顾问端 + 客户端双端重建 | 双端本地改动，仍触发 6 副本 + 3 副本 |
| 对线上活跃链路影响 | 可控且可开关（`FID_BRIDGE_ENABLED`） | 直接打断 T94 / P2-02 / email_queue 风险 | 无云端写，但 G1 目标不达成 |
| 主要代价 | ① 必须扩展 `rebuildFrom` 白名单（N-07）；② 新增端点须幂等 `ref`；③ 可见性过渡期落在 relay 服务端（见 §10.4） | 不可接受 | 不满足 G1/D-1「云端归户」验收 |

### 7.2 推荐：**方案 A · relay 中转（同云权威归户）**

**架构定稿**：

```
客户端(6QA9X 域) ──/api/* + ?sharecode──┐
                                        ├─→ fhes-relay-svc (lrDReX 域) ─→ fhes_relay_store.fid_*  ← 唯一权威
顾问端(lrDReX 域) ──/api/* + ?sharecode──┘         │
        │                                          └─→ (禁止写) fhes_relay_events / email_queue / notifications / productcodes
        └─ SDK 直连 lrDReX REST ─→ fhes_visits（带 Bearer JWT，RLS 三策略）
客户端 SDK 直连 6QA9X ─→ profiles/quick_life_results/fhes_events（顾问端 0 触达）
```

三条硬规则：
1. **归户写入只经 relay**：`POST /api/fid/{family|member|acl|share|visit-link}`，body 带 `ref` 幂等键（沿用 T94 `_m.refs` 范式），`server.js` 用 `pUpsert` 落 `fhes_relay_store` 新 collection，并在 `freshDB()`/`rebuildFrom()` 增加对应集合（**N-07 必改点**）。
2. **`fhes_visits` 写不中转**：顾问端 SDK 直连 lrDReX（同云），避免把巡访写入塞进 relay 造成 T94 链路改造与 `pending_sync` 语义漂移。
3. **6QA9X 零触达**：顾问端不建第二个 cloud handle、不读 6QA9X、不新增任何 6QA9X 凭证。

### 7.3 对三条既有链路的影响面（逐条）

| 链路 | 现状写路径 | 推荐方案下的影响 | 硬约束（防止污染） |
|---|---|---|---|
| **T94 巡访** | ① `consVisitCloudUpsert` → SDK 直写 `lrDReX.fhes_visits`（`app.js:7560-7601`）；② `consVisitRedeem` → `POST /api/productcode/redeem` → `fhes_relay_store.productcodes`（`server.js:429-494`）；③ `dispatch_visit12` 幂等派发（`server.js:456-482`） | **仅 ① 需改造**（JWT 化 + snap 注入，见 §8/§9）；②③ **零改动**。新增 `visit-link` 端点不改 redeem 匹配键 `['order','phone','code','kind']`、不动 `refs`、不动 D-1 严格化分支 | 归户事件**不得**写 `fhes_relay_events`；正式码 `VISIT12-20261109-001` 的 `used_count` 探针前后必须不变（T94 §四「线上零消耗取证铁律」） |
| **P2-02 归因** | 客户端 `ev()` → `POST /api/events` → `fhes_relay_events`（`server.js:378-392`）；顾问端 `GET /api/acq` → `aggregateAcq()` + `byChannel`（`server.js:183-211,269-279`） | **零改动**。新增端点完全独立，`aggregateAcq` 的 `events` 入参不含归户事件 | `/api/acq?code=…` 的 `byChannel` / `total` / `uniqueUsers` 探针前后逐值相等；归户 `ref` 不得复用 `boundCode` 语义 |
| **email_queue** | `notify_send('email')` 入队 `fhes_relay_store.email_queue`（`server.js:159-176`）；`GET /api/email_queue?status=pending`（`:336-343`）；Agent Mail 每小时自动化真实外发（N5）；`POST /api/email_queue/sent` 回写（`:581-589`） | **零改动**。新增端点**禁止调用 `notify_send()`**，禁止写 `email_queue` / `notifications` | 探针前后 `GET /api/email_queue?status=pending` 长度相等（当前 0）；任何归户/探针动作不得产生 `status:'pending'` 行，否则会触发真实外发副作用 |

**结论**：推荐方案把影响面收敛到「relay 单文件新增一段 + 顾问端 `app.js` 四处」，**T94/P2-02/email_queue 三条活跃链路零改动、零污染**；这也是相对方案 B/C 的决定性优势。

---

## 8. ② 顾问端 JWT 化改造点

### 8.1 机制定性（本轮 SDK 反解的核心结论）

> **「JWT 化」不是换 key，而是「保证写入前存在有效会话」。`fhesCloudCons()` 的 config 一字不改。**

`createWorkBuddyCloud(cfg)` 构造 `se` 时：
```js
this.auth     = new D(e, we(e, oe), {storage});                 // auth 端点：anonymousTokenProvider，恒不带用户 JWT
let s         = we(e, () => this.auth.getAccessToken());        // database/storage/llm：会话 token provider
this.database = et(e, s);
```
`we(r,e)` = `createCloudFetch`：
```js
async (t,s) => {
  let n = new Headers(s?.headers);
  n.set('x-wb-webapp-access-key', r.publishableKey);           // 恒设 anon 网关头
  if (!n.has('Authorization')) {
    let i = await e();                                         // getSession token
    i && n.set('Authorization', `Bearer ${i}`);                // 有会话才注入
  }
  return r.fetch(t, {...s, headers:n});
}
```
- `getAccessToken() = (await this.sessions.ensure())?.accessToken`；`ensure()` 从 PKCE session store 读会话，`isExpiring`（<90s）自动 `refreshOnce()`。
- ⇒ **有会话**：`c.database.from('fhes_visits').upsert()` 自动带 `Authorization: Bearer <用户JWT>` → PostgREST 角色 `authenticated`；**无会话**：只带 publishableKey → `anon`（正是当前 42501 的根因，C-06）。

### 8.2 精确改造点（顾问端 `src/consultant/app.js`）

| # | 位置 | 改动 | 理由 |
|---|---|---|---|
| J-1 | `consAcctBoot()` `:10947-10953` | 在 `getSession().then` 内**同时缓存 `d.accessToken` / `d.expiresAt` / `d.user.id`** 到 `window.CONS_ACCT`（新字段 `jwtUid` / `jwtExp`），保持 `s.uid=u.id` 不变 | 现有代码只取 `u.id`，写链无 token 快照；SDK 内部 `ensure()` 有 inflight 去重，缓存仅为诊断/判空，不作为安全凭证 |
| J-2 | `consVisitCloudUpsert(v)` `:7568-7600`（`task` 内、`db[op](snap)` 之前） | 新增 `await` 会话门：`var s = await consAwaitSession()`；取 `s.data.accessToken` + `s.data.user.id`。**取不到则 `_consVisitPendingAdd(vid)` + 明确提示并 `return`，绝不发 anon 写** | 避免无会话时落到 anon 被 42501 并污染失败日志；与 T91「去静默吞错」一致 |
| J-3 | 同上 | `snap[0].advisor_id = s.data.user.id`（**强制覆盖** `v.advisor_id`） | RLS 比较 `auth.uid()`（JWT `sub`），必须同源；`v.advisor_id` 来自 `window.CONS_ACCT.uid`（`visitCreate :7669`）是本地业务态，可为 `''`/陈旧/前端可伪造 |
| J-4 | `visitCreate` `:7662-7682` | `family_id` 由 `''` 改为 `resolveFid(opt.owner_id)`（见 §9/§10）；`advisor_id` 保留现有赋值但**最终以 J-3 覆盖为准** | 双保险：本地对象可读，云端以会话为准 |
| J-5 | `visitWriteBackToFamily` `:7988-7992` + `consVisitFinish` `:7734-7754` | 空实现补调用点：核销成功后触发归户；函数体改为 `if(!v.family_id) return;` → 解析 + `POST /api/fid/visit-link` | G2 落地；当前全库零调用点（N-10） |
| J-6 | **不改** `fhesCloudCons()` `:10489-10500` | config 保持 `publishableKey` 单例缓存 `window.FHES_CLOUD_C` | SDK 自动注入 JWT；改 config 反而可能破坏 `createCloudFetch` 语义 |

> 取 token 的**唯一正确路径**：`fhesAuthCons().getSession()` → `r.data.accessToken`、`r.data.user.id`（C-04）。**禁止** `r.data.session.access_token`（该结构不存在，历史文档误记）；**禁止**自行 `JSON.parse(atob(token.split('.')[1]))` 取 `sub` 作为业务来源（仅允许探针解码做断言）。

### 8.3 anon → authenticated 迁移路径（分阶段、可回退）

```
S1-a  仅观察：consAcctBoot 扩展缓存（J-1），写入链不变 → 仍 anon / 42501 / pending 队列不丢（现状保持）
S1-b  会话门上线（J-2）：无会话不再发 anon 写，直接降级 pending（42501 数量下降，但 own 写仍不通）
S2    snap 注入（J-3/J-4）+ 部署 → authenticated + WITH CHECK 命中 → own 写 201
S5    真实 JWT 探针 P0..P4 验证 own 通 / foreign 42501 / anon 42501
```
- **幂等与不丢**：每一阶段失败都落 `_consVisitPendingAdd(vid)`（`app.js:7549/7555/7590/7597`），本地 `fhes_visits_local` 主源不丢，`consVisitSyncPending()`（`:7602`）在 boot/online 自动消费（visit-sync-eng 已补触发点）。
- **回退**：S1-b/S2 任一阶段异常，撤掉会话门与 snap 注入即回到「anon 被 42501 打回 + 本地不丢」的**当前已实证安全态**；`fhes_visits` 骨架 SQL 自带回滚脚本（`.sql:45-52`），但**不得回退到 `USING(true)`**（会破坏隔离），除非主理人显式裁决。

### 8.4 失败降级矩阵

| 失败场景 | 期望行为 | 禁止行为 |
|---|---|---|
| 无 session / `getSession()` 抛错 / `accessToken` 为空 | `_consVisitPendingAdd(vid)` + UI 明确提示「未登录，巡访已本地留存」 | ❌ 降级用 anon 写（必 42501） |
| token 临近过期 | SDK `ensure()` 自动 `refreshOnce()`；前端只需 `await getSession()` | ❌ 自行缓存/复用过期 token 到 localStorage |
| `401` / `42501` / 网络错 | 落 pending + 记录 `err.message` 到 `redeem_note`/日志（沿用去静默吞错） | ❌ 静默吞错、❌ 标记 `done` |
| `resolveFid()` 无映射 | 保持 `family_id=''`，**仍允许 own 写**（advisor_owner 策略不依赖 family_id），归户留待后续补链 | ❌ 强行塞任意 fid（越权挂别家） |
| relay `/api/fid/*` 不可用 | 归户写落本地待同步队列，`fhes_visits` 写不受影响 | ❌ 阻塞巡访主流程 |

### 8.5 安全边界：前端绝不接触 service_role key

- **前端可持有**：`publishableKey`（`wbpk_lrDReX…`，anon 网关头 `x-wb-webapp-access-key`）+ **用户自己的** `accessToken`（`authenticated`）。二者均由平台下发、随会话生命周期由 SDK 的 PKCE session store 管理。
- **前端绝不持有**：`service_role` key / `CLOUD_KEY` 的服务端变体 / 任何 `rolbypassrls=true` 凭证。`fhes_visits_service_all`（service_role true）对前端**不可达**，仅用于云端管理面与隔离环境兜底清理。
- **代码级红线**：`app.js` 与 6/3 副本中不得出现 `service_role`、`wbsk_`、`bypassrls` 字样；`createCloudFetch` 只允许注入 `Bearer <用户 accessToken>`；探针若需 service_role 清理，必须在**主理人授权的隔离环境 / 服务端**执行，不得写进任何发布件。
- **relay 侧**：`server.js:16` 的 `CLOUD_KEY` 当前也是 publishableKey（anon），其地位是「服务端持有的网关头」，与前端 SDK 同源但属于服务端环境变量；N1/D-2 的凭证迁移设计（零 DDL）单独推进，本文不涉及。

---

## 9. ③ `consVisitCloudUpsert` 的 snap 注入位置、字段来源与「WITH CHECK 恒 false」

### 9.1 精确代码位置

`src/consultant/app.js:7560-7601`：
```js
7560 function consVisitCloudUpsert(v){
7561   var vid=(v&&v.visit_id!=null)?String(v.visit_id):'';
7562   var snap;
7563   try{ snap=[JSON.parse(JSON.stringify(v))]; }        // ←【注入点 A】snap 构造，深拷贝 v，无任何列注入
7564   catch(e){ ... _consVisitPendingAdd(vid); return; }
7568   var task=function(){
7570     var c=fhesCloudCons();
7575     var db=c.database.from('fhes_visits');
7580     var op=typeof db.upsert==='function'?'upsert':(...);
7585     var p=db[op](snap);                                // ←【写入点 B】snap 原样落库
7586     ...
7600   return _consVisitEnqueue(vid, task);
```
**注入落点**：在 **L7563 之后、`var task=function(){` 之前**（或在 `task` 内 L7585 之前的会话门之后），对 `snap[0]` 补列：
```js
// 伪代码（设计规格，非实现）
snap[0].advisor_id = session.data.user.id;      // JWT sub，覆盖 v.advisor_id
snap[0].family_id  = resolveFid(v.owner_id);    // 权威 fid 映射；无映射保持 ''
```
> 选择「L7563 之后、task 之前」而非「task 内」的理由：`_consVisitEnqueue` 是**同 vid 串行化**（`app.js:7530-7559`），把会话 await 放进 `task` 会拉长串行链；但会话 token 必须新鲜，故**最终实现建议放在 `task` 内、`db[op]` 之前**（会话门），而 `family_id` 的静态解析可在 L7563 后完成。本文在 §8.2 J-2/J-3 采用「task 内会话门」口径，二者不矛盾：**字段注入的唯一硬要求是「在 L7585 `db[op](snap)` 之前完成」**。

### 9.2 字段来源

| 字段 | 当前来源 | 设计来源（必须） | 依据 |
|---|---|---|---|
| `advisor_id` | `visitCreate :7669` → `window.CONS_ACCT.uid \|\| opt.advisor_id \|\| ''`；`snap` 深拷贝该值 | **`getSession().data.user.id`（JWT `sub` = `auth.uid()` text）** | `fhes_visits_advisor_owner` 的 `WITH CHECK (advisor_id = auth.uid())`；`CONS_ACCT.uid` 是本地态（未登录/会话未恢复时 `''`、前端可伪造），不可作安全凭证 |
| `family_id` | `visitCreate :7668` 恒 `''` | **`resolveFid(v.owner_id)`**：由 G1 权威映射（`fid_share` 共享码→fid、`fid_member.uid`/`owner_id`→fid、`fid_family.ownerUid`）解析；**不接受前端任意传参** | `fhes_visits_family_read` 要求 `family_id<>''`；跨家庭隔离（P0-01 Q13/H2）要求 fid 归属必须服务端裁定 |

> `family_id` 的解析链必须落在 **relay 服务端**（`/api/fid/resolve?ownerId=…` 或写入时由 `fid_share`/`fid_member` 反查），前端只传 `owner_id`（客户 accountId）。理由：若由前端传 `fid`，顾问可挂任意家庭 → 越权读。

### 9.3 为什么当前 `WITH CHECK` 恒 false（四道门逐层）

当前骨架的**唯一可写策略**是 `fhes_visits_advisor_owner`（`FOR ALL TO authenticated`，`USING/WITH CHECK advisor_id = auth.uid()`）；`fhes_visits_family_read` 是 **SELECT-only**，`fhes_visits_service_all` 仅 service_role。故写入必须同时通过：

| 门 | 判据 | 当前结果 | 证据 |
|---|---|---|---|
| **门 0 · GRANT** | `REVOKE ALL ON fhes_visits FROM anon` 已执行 | 顾问端 `fhesCloudCons()` 无会话 → `createCloudFetch` 拿不到 accessToken → 只带 publishableKey → **anon 角色** → 直接 42501，**请求根本到不了 POLICY 求值** | `.sql:16 / :27-34`；N-03；V2.0 §3.2「线上 401 DATABASE_42501」 |
| **门 1 · 角色** | 三策略全部 `TO authenticated` | 即使恢复 anon GRANT，anon 无匹配策略 → RLS 默认拒绝 | `.sql:17-21` |
| **门 2 · WITH CHECK 表达式** | `advisor_id = auth.uid()` | 带上 JWT 后 `auth.uid()` = 登录 uid（text）；而 `snap[0].advisor_id` 为 `''` 或本地 `CONS_ACCT.uid`，**与 JWT `sub` 不一致 / 为空** → 表达式恒 false → INSERT/UPDATE 全拒 | `.sql:18`；`app.js:7563/7668-7669` |
| **门 3 · family_read 不兜底** | `family_read` 是 `FOR SELECT`，且 `family_id<>''` | `family_id` 恒 `''` → 永不命中、**不报错静默空**；它不提供任何写权限 | `.sql:19-20`；`.sql:40-41`「当前恒不命中、不报错」 |

⇒ **结论**：当前骨架是「默认拒绝」（C-11），不是「按身份放行」。要打通 own 写，必须**同时**完成 (a) 会话 JWT 化（跨过门 0/1）与 (b) `snap` 注入 `advisor_id = session.user.id`（跨过门 2）；`family_id` 只影响门 3 的读可见性，不影响 own 写，故 `resolveFid` 无映射时保持 `''` 是安全的（不阻塞 G3 主链路）。

> ⚠️ 附带纠偏：`docs/_work_a17_evidence.md:93` 的探针 SOP 建议写 `test_id='a17_probe_<时间戳>'`，但 `fhes_visits` 现 schema **14 列、无 `test_id`**（N-09）。照抄会产生 `42703 undefined column`。本设计探针统一用 **`visit_id` 前缀 `fid_probe_<ts>_<rand>`** 作可归零标记（见 §11）。

---

## 10. ④ JWT 中 `family_id` claim 的签发/注入路径与替代方案

### 10.1 现状依赖

`fhes_visits_family_read`：
```sql
USING (family_id <> '' AND family_id = coalesce(auth.jwt() ->> 'family_id',''))
```
即要求 JWT payload 含自定义 claim `family_id`（`auth.jwt()` 返回 jsonb，C-07）。

### 10.2 平台能力实测（本轮只读反解）

- `workbuddy-cloud-sdk.js`（publish-advisor 版，71,891 B / 7 行 minified）全文：`setSession` **0**、`app_metadata` **0**、`claims` **0**、自定义 token hook **0**；`user_metadata` 仅 **1** 处且只用于 `Fe()` 解析 `/v1/user/me` 的响应体。
- `Dt()`（session payload → user）只取 `sub / name / avatar_url / is_anonymous`，保留 `raw`；`je(r)` 把配置 freeze 为 `{endpoint, oauthRelayBaseUrl, publishableKey, fetch}`。
- ⇒ **前端无法自行签发或注入 `family_id` claim**；JWT 由云端 `/v1/token`、`/v1/signin` 与 OAuth relay 签发，claim 集合由平台 auth 服务决定。

### 10.3 若平台支持自定义 claim：签发/注入路径

1. 在**云端 auth 配置侧**（Custom Access Token Hook / JWT template，管理员在云控制台或 DB auth schema 的 hook 配置）注册一个签发钩子：按 `uid` 反查 `fid_member` 或 `fid_family.ownerUid`，把 `family_id` 写入 JWT payload。钩子必须**服务端受控**，禁止由 `user_metadata` 用户自改。
2. 顾问端登录（`verifyOtp` → `consAfterLogin` `app.js:10581-10586`）或会话恢复（`consAcctBoot`）时自然获得带 claim 的 JWT。
3. **成员变更家庭 / 授权变更时必须 `auth.refreshSession()`**（SDK `sessions.forceRefresh()`），否则旧 token 在有效期内仍是旧 `family_id`。需在 `switchFamily`、邀请接受、撤回授权等事件挂刷新钩子。
4. 探针前置：解码一份真实 JWT，断言 `family_id` claim 存在且值等于权威映射。

**代价 / 风险**：① 平台是否开放该能力**未实证**（须主理人向平台核实，O-2）；② claim 是**单值**，无法表达一人多家庭（P0-01 Q13 已定家庭间不互通，A-6）；③ token 有效期内 claim 陈旧 → 需刷新联动；④ 每次授权变更要多一次刷新往返。

### 10.4 若平台不支持自定义 claim：可落地替代方案（含代价）

| 方案 | 做法 | 代价 | 评价 |
|---|---|---|---|
| **C · relay 服务端权威映射 + 应用层强制过滤（推荐·短期过渡，零 DDL）** | `fhes_visits` 的写/读归属仍由 `advisor_owner` RLS 裁定；跨家庭可见性由 relay `/api/fid/*` 按 `uid→fid` 权威映射强制过滤后返回，前端只传 `owner_id`、绝不接受 `fid` 参数直查；所有过滤命中写 `fid_audit` 留痕 | ① 可见性从 RLS 层退到**服务端应用层**（不是前端），安全边界仍在服务端；② 需要 `fid_member`/`fid_share` 映射准确；③ 需在 S4 补 RLS 固化 | ✅ **零 DDL、零 claim、可与 S1/S2 同轮落地**；符合 P0-01 §4.6「客户端判定+留痕，服务端兜底」，只是兜底暂由 relay 承担 |
| **A · 成员关系表 + RLS 子查询（推荐·中期目标，需 DDL 授权轮）** | 新建 `fhes_family_members(fid, uid, role, status, consent_status)`，把 `family_read` 改为 `USING (family_id<>'' AND EXISTS (SELECT 1 FROM fhes_family_members m WHERE m.fid=fhes_visits.family_id AND m.uid=auth.uid() AND m.status='active'))`，**claim 完全不需要** | ① 新增表 + 该表自身 GRANT/POLICY（须 DDL 授权轮，本设计禁止执行）；② 每次 SELECT 多一次子查询（需 `(uid,fid)` 索引）；③ 成员/授权变更须双写归户表与关系表，需幂等；④ 要改现有 `fhes_visits_family_read`（云端策略变更，须主理人当轮授权） | ✅ 最正统：可见性回到 RLS 层、支持一人多家庭多行、不依赖平台能力；拆到 **S4 / N1(D-2) 独立轮** |
| **B · `user_metadata.family_id`** | 若平台把 `user_metadata` 透进 JWT，改用 `auth.jwt()->'user_metadata'->>'family_id'` | ① **未实证**；② `user_metadata` 通常用户可自改 → 可越权挂任意 fid，**不安全**；③ 仍需服务端 hook 管控写入 | ⚠️ 仅作探针解码的候选，不作为生产方案 |
| **D · 前端过滤** | 顾问端按 fid 过滤展示 | 前端判定可绕过，违反 P0-01 §4.6 与 C-11 安全口径 | ❌ **否决** |

**定稿路线**：**短期 C（零 DDL，随阶段 B 一起交付）→ 中期 A（RLS 子查询，随 N1/D-2 授权轮固化）**；`B` 仅在探针里解码验证一次以确认平台能力；`D` 明确禁止。这样 G1/G2/G3 不被「等平台 claim」阻塞，同时不把安全边界退到前端。

---

## 11. ⑤ fid 云端归户数据模型

### 11.1 集合 / 表（两种形态，本轮取形态 1）

> **形态 1（零 DDL，本轮采用）**：复用 `fhes_relay_store(collection, key, data, updated_at)`（`server.js:36-39`），新增 5 个 collection。`key` 用 `::` 复合串，`data` 为 JSON。
>
> **形态 2（关系表，S4 授权轮可选）**：`fhes_families` / `fhes_family_members` / `fhes_family_acl` / `fhes_visit_family_links` / `fhes_family_audit`，配 GRANT+POLICY。本文不设计 DDL，仅登记为演进方向。

| collection | key | data 主要字段 | 对应本地键 / 上位模型 |
|---|---|---|---|
| `fid_family` | `fid` | `fid,name,familyType,ownerUid,createdAt,plan,expires,sessions,memberCount,updatedAt` | `wb_fhes_fid_<fid>_meta`（`fidMirror :954`）；P0-01 §3.1.4 |
| `fid_member` | `fid::mid` | `fid,mid,uid,role,relation,gender,age,status,consentStatus,visible,proxyAllowed,joinedAt,updatedAt` | `wb_fhes_fid_<fid>_member_<mid>`（`:943`）；§3.1.3 |
| `fid_acl` | `fid::subjectRole::dataDomain::action` | `fid,subjectRole,subjectUid,dataDomain(D1–D8),action(R/W/M),allowed,consentRequired,grantedBy,at` | `wb_fhes_fid_<fid>_consent`（`:944`）+ P0-01 §3.3.5 矩阵 |
| `fid_share` | `shareCode` | `fid,shareCode,ownerId,boundAt` | `fidShareKey/fidShareBind`（`:948-949`）；Q7 过渡双通道 |
| `fid_visit_link` | `visit_id` | `visitId,fid,mid,advisorId,ref,note,linkedAt` | G2 `visitWriteBackToFamily`（`:7988`） |
| `fid_audit` | `fid::ts::rand` | `fid,action,mid,by,at,detail` | `fidAuditKey/fidAudit`（`:945/:953`）；B2/B3 三场景不删轨迹 |

**N-07 硬约束**：`server.js:49-66` 的 `rebuildFrom()` 必须**同步扩展**上述 6 个 collection（并在 `freshDB()` `:21-23` 增加对应空集合），否则 relay 重启后归户数据全部丢失——T94 §二.2 的 `pUpsert('redeems',…)` 正是这个坑（`redeems` 不在白名单，重启即失效）。

### 11.2 键（保持既有键族，零重命名）

- 前缀 `FID_PREFIX = 'wb_fhes_fid_'`（`fhes-workspace.html:940`），统一 `wb_fhes_fid_<fid>_*`（D-08 已裁决）。
- 子键：`_meta / _member_<mid> / _consent / _auditlog / _index / _shares / _report / _gate / _gatehist / _gatedraft / _weekly`（`:942-948, 952, 6032, 6036, 6102, 16160`）。
- `fid` 复用 `FG-` + 全平台唯一性校验（`newFamilyGroup :1391`，Q2 已裁决）。
- **零丢失不变量 H1/X3**：`u_<uid>_*` 个人键一字不动；`isSyncKey`（`:957`）已含 `FID_PREFIX`，同步白名单无需改动（D-09 已解）。
- 云端 `fid` 与本地 `fid` **同值同义**，relay 只做「按 fid 聚合 + 按 uid 授权」，不改写键名。

### 11.3 成员授权矩阵落库形态

把 P0-01 §3.3.5「角色 × 数据域(D1–D8) × 动作(读/写/授权管理)」矩阵**从文档表格落成行级 ACL**（`fid_acl` 每个 `(fid, subjectRole, dataDomain, action)` 一行），而不是硬编码 if/else：

| 字段 | 语义 |
|---|---|
| `subjectRole` | `R1 personal / R2 owner / R2 member / R3 entrepreneur / R4 advisor` |
| `dataDomain` | `D1 家庭档案 … D8 授权留痕`（§3.3.5 列） |
| `action` | `R` 读 / `W` 写 / `M` 授权管理 |
| `allowed` | 布尔；R3 默认 `false`，R4 全部 `⚠ 经授权` |
| `consentRequired` | 布尔；`consentStatus` 为**唯一裁定**（§3.3.5 注） |
| `grantedBy` / `at` | 授权人 + 时间戳，写 `fid_audit` |

**关键口径**：矩阵中 **R4 advisor 的 D1–D8 全部是「读⚠(经授权)」，无任何写权限**。因此 G2 `visitWriteBackToFamily` 把巡访纪实挂到家庭成员，必须：① 经 `consentStatus` 授权判定；② 写 `fid_audit` 留痕；③ **不得**静默写或绕过授权。撤回遵循冻结语义（`doWithdrawFamilyConsent :2080`），**不删轨迹**（B2 判据）。

### 11.4 可见性过滤执行点：**RLS 层为权威 + relay 服务端为过渡 + 前端仅 UI**（理由）

| 层 | 职责 | 本轮状态 | 理由 |
|---|---|---|---|
| **RLS（权威安全边界）** | `fhes_visits` 三策略裁定行级读写 | ✅ 已落地骨架；`family_read` 因 claim 不可用暂不命中 | P0-01 §4.6 已定「服务端 P2-03 RLS 兜底」；前端判定可被 localStorage/JS 绕过，**不能作安全边界** |
| **relay 服务端（过渡期执行点）** | 按 `uid→fid` 权威映射强制过滤 `fid_*` 读；禁止客户端直传 `fid` 查询 | 🆕 本轮新增（方案 C） | claim 不可得（N-06），若等平台能力会阻塞 D-1 已授权的阶段 B；过滤放在**服务端**仍满足「服务端兜底」口径 |
| **客户端（UI + 留痕）** | `fidConsentGate()`（`:951`）/ `consentVisible()` 做展示判定 + `fidAudit` 留痕 | ✅ 现状 | 与 §3.3.5 矩阵一致；提升体验、可审计，但不承担安全 |
| **顾问端（消费方）** | 只读 relay 返回的已过滤视图 + `fhes_visits` own 行 | 🆕 G3 | 顾问端 R4 默认无写权，避免双端权限膨胀 |

**明确否决**：把可见性放到前端（方案 D）；把 `fid` 作为客户端可任意指定的查询参数（越权读别家）。

---

## 12. ⑥ 真实 JWT 探针设计

### 12.1 前置条件（缺一不启动，沿用 A17 §③ SOP）

1. **主理人当轮显式授权**；优先隔离测试云 / `RELAY_CLOUD_ENABLED=false` 镜像；对 lrDReX 实测须授权。
2. **绝不触发 OTP 短信**：用既有已登录会话的有效 JWT 或受控令牌端点；⛔ 禁 `fhesAuth().sendOtp()` / `authSmsSend`。
3. **写路径不带 sharecode**：`Authorization: Bearer <JWT>` 直连 `/.cloud/database/rest`；`?sharecode=VKBTMFSNEY` 仅用于 GET 探针经分享网关，二者互斥（避免 `PGRST100`）。
4. **探针行可即时归零**：标记用 `visit_id` 前缀 `fid_probe_<ts>_<rand>`（**不用不存在的 `test_id` 列**，N-09）；先只读内省确认 `visit_id` 为 upsert 冲突列（A-2）。
5. **探针零污染清单**先取快照（见 12.4）。

### 12.2 用例矩阵（own 通 / foreign 42501 / 变异真红）

| 用例 | 凭证 | snap / 查询 | 期望 | 判定 |
|---|---|---|---|---|
| **P0 own-write** | JWT_A (`uid_A`) | `advisor_id=uid_A`, `family_id=fid_A`, `visit_id=fid_probe_…` | `201` | ✅ own 通；验证门 0/1/2 全过 |
| **P1 own-read** | JWT_A | `GET fhes_visits?visit_id=eq.<probe>` | `200` 含该行 | ✅ USING 命中 |
| **P1b family-read** | JWT_A（claim 或成员关系就绪时） | `GET ?family_id=eq.fid_A` | `200` 含 own 行 | 🟡 当前 claim 不可用 → 期望 **0 行**，须显式断言「静默空不是假绿」 |
| **P2 foreign-write** | JWT_A | `advisor_id=uid_B`（≠ `auth.uid()`） | **`42501`** | ✅ WITH CHECK 恒 false·**变异真红** |
| **P2b empty-owner-write** | JWT_A | `advisor_id=''` | `42501` | ✅ 空归属真红（对应 §9.3 门 2） |
| **P3 foreign-read** | JWT_B | 读 `uid_A` 的探针行 | `0 行` 或 `42501` | ✅ 跨顾问隔离 |
| **P4 anon 对照** | 仅 publishableKey，无 `Authorization` | 同 P0 snap | `42501` | ✅ GRANT 门对照（C-06） |
| **P5 own-update / delete** | JWT_A | `upsert` 同 `visit_id` 改 `note` → `DELETE` | `200/201` → `204` | ✅ 完整 CRUD + 零残留 |

### 12.3 变异真红（mutation，防假绿）

| 变异操作 | 期望探针转红 | 检测目标 |
|---|---|---|
| 移除 `snap[0].advisor_id` 注入（回到现状） | **P0 由 201 → 42501 真红** | 证明注入是 own 写的必要因 |
| 把 `fhes_visits_advisor_owner` 的 `WITH CHECK` 改为 `true`（或 DROP 策略） | **P2 由 42501 → 201 假绿被捕获** | 证明策略未被削弱 |
| 恢复 `GRANT … TO anon` | **P4 由 42501 → 201 假绿被捕获** | 证明两道门仍闭合 |
| 把 `family_id` 从 `''` 改为任意他家 fid | **P3 仍须拒绝** | 证明无越权挂别家 |

> 变异验证必须在**隔离子集**执行，⛔ 禁整跑 `fhes_release_gate.js`（N6：整跑会真实云写 + `DELETE fhes_relay_events` 整表删）。

### 12.4 零残留自清理 + 探针零污染

**自清理**（`finally` 必执行）：
```
DELETE fhes_visits?visit_id=eq.fid_probe_<ts>_<rand>   Bearer own JWT   → 204
GET    同条件                                          → 200 []
兜底：隔离环境用 service_role（仅服务端/授权环境）删除任何残留行，再 GET 复验 count 不变
```
**零污染断言**（跑前 / 跑后逐值相等，只读）：

| 只读快照 | 期望不变 |
|---|---|
| `GET /api/health` | `200 fhes-sync-bridge ok (cloud=on)` |
| `GET /api/acq?code=<正式码>` | `byChannel` / `total` / `uniqueUsers` 逐值相等（P2-02 归因零污染） |
| `GET /api/email_queue?status=pending` | 长度相等（当前 0；**绝不能产生 pending 行**，否则触发 Agent Mail 真实外发 N5） |
| `GET /api/productcode/verify?code=VISIT12-20261109-001&kind=phone` | `used_count` 不变、`status=active`（正式码零消耗） |
| `fhes_visits` count | 回到跑前值（当前 0） |
| `fhes_relay_events` 行数 / `notifications` 行数 | 不变 |

**探针禁止写**：`fhes_relay_events`、`email_queue`、`notifications`、`productcodes`、`transfers`；禁止调用 `notify_send()`；禁止任何 `productcode/redeem`（真实扣次）。

**探针形态**：优先 headless Chromium + `page.route` 拦截 `fhes_visits` 写请求并本地 fulfill（T91 口径 `forwardedVisitWrites=0`、0 pageerror / 0 console.error / 0 个 ≥400）；REST 序列用 Node 原生 `fetch` 带 `Bearer`，`?sharecode` 互斥。A17(b) 阶段 2 的探针骨架可复用（任务 #151）。

---

## 13. ⑦ 分阶段实施顺序与可回滚点

> **D-1 裁决：G1 → G2 → G3 必须串行**（同触 `fhes-workspace.html` + `app.js` + 两云 RLS）；禁止并行多实现轮；⛔ 不整跑发布闸，用「预检 68/68 + A/B 零退化 + CDN 取证」替代。

### 13.1 阶段表（含触发面标注）

| 阶段 | 内容 | **触发 6 副本重建** | **触发 3 副本重建** | **触发 6 处锁刷新** | **仅 relay 侧** | 授权 |
|---|---|---|---|---|---|---|
| **S0** | 本文 + PM 增量 PRD + **权威对账底稿定稿**（工程师动码前置） | ❌ | ❌ | ❌ | ❌ | D-1 已授权（止于文档） |
| **S1** | **relay 归户通道**：`server.js` 新增 `POST /api/fid/*`（`ref` 幂等）+ `freshDB()`/`rebuildFrom()` 白名单扩展 + `FID_BRIDGE_ENABLED` 开关；隔离子集变异（`RELAY_CLOUD_ENABLED=false`） | ❌ | ❌ | ❌ | ✅ **单文件 `fhes-relay-svc/server.js`** | 底稿落盘后 |
| **S2** | **顾问端 JWT 化 + snap 注入 + G2 回写**：`src/consultant/app.js` 四处（J-1/J-2/J-3/J-4/J-5）→ `_rebuild_cons_p202.js` 重建 → 3 副本 `cp -p` 字节全等纯 CRLF → 刷 6 处锁 → QA 变异 | ❌ | ✅ | ✅ | ❌ | 主理人当轮授权部署 |
| **S3（可选·建议本轮不启动）** | **客户端 6 副本接通**：`publish-client-v412/fhes-workspace.html` 的 `saveToFid`（`:23366-23371`）桩 + `fidMirror` 对齐 → `cp -p` 同步 5 副本 → 资产闸 ≤1,850,000 B + V5.0.27 四戳互锁 + preflight 68/68 | ✅ | ❌ | ❌（但触发客户端门禁/四戳） | ❌ | **须裁决 O-1** |
| **S4** | **云端策略层**：`fhes_visits_family_read` 改成员关系表子查询（方案 A）；9 表分层收紧（N1/D-2 独立设计，零 DDL 直到评审通过）；关系表建立 | ❌ | ❌ | ❌ | ❌（云端） | 单独 DDL 授权轮 |
| **S5** | **真实 JWT 探针 + 线上取证**：P0–P5 + 变异真红 + 零残留自清理 + 零污染断言；CDN 穿透取证带 `?sharecode=VKBTMFSNEY` | ❌ | ❌ | ❌ | ❌ | 主理人当轮显式授权 |

### 13.2 6 副本 / 3 副本 / 6 处锁精确清单

**客户端 6 副本**（真源 + 5 副本，`cp -p`，字节全等 + 纯 CRLF）：
```
publish-client-v412/fhes-workspace.html   ← 真源
fhes-workspace.html                        （包根）
publish-client/fhes-workspace.html
publish-personal/family.html
publish-personal/index.html
web-client/family.html
```
⛔ `web-client/index.html`（stub）、`publish-client/index.html`（陈旧入口）不在 6 副本族；⛔ 禁跑 `_sync_all92.js`；⛔ 冻结资产 `fhes-data.*.js` 不改。

**顾问端 3 副本**（947,494 B / `ebb9ae88…`，纯 CRLF）：
```
publish-consultant/fhes-consultant-platform.html
publish-advisor/index.html
fhes-relay-svc/public/index.html
```

**6 处锁**（改 `app.js` 必须按 `_t94_gate2.js` 的**自指闭环顺序**刷新）：
| # | 文件:行 | 常量 | 当前值 |
|---|---|---|---|
| 1 | `contract_points.json:54` | `consultant_md5_lock.expectMd5` | `<TOKEN_REDACTED>` |
| 2 | `_preflight_consultant_src.js:23` | `ONLINE_MD5` | `<TOKEN_REDACTED>` |
| 3 | `_verify_advisor_slot.js:78-82` ZERO_REG 行 1 | `src/consultant/app.js` | `886590 / <TOKEN_REDACTED>` |
| 4 | ZERO_REG 行 2 | `publish-consultant/fhes-consultant-platform.html` | `947494 / ebb9ae88…` |
| 5 | ZERO_REG 行 3 | `fhes-relay-svc/public/index.html` | `947494 / ebb9ae88…` |
| 6 | ZERO_REG 行 4（**自指闭环**） | `contract_points.json` | `9834 / <TOKEN_REDACTED>` |

> 顺序铁律：**先改 `contract_points.json` → 实时算其新 md5/字节数 → 再写回 ZERO_REG 第 4 行**，否则自指闭环校验必红。`contract_points.json` / 门禁脚本 / 文档纯 LF；`app.js` / 三份 HTML / `server.js` 纯 CRLF。

### 13.3 可回滚点

| 阶段 | 回滚动作 | 回滚后安全态 |
|---|---|---|
| **S1** | 关 `FID_BRIDGE_ENABLED=false`（默认 false，灰度开关）；删除新增 `fid_*` collection 行；`freshDB()/rebuildFrom()` 白名单复原 | 回到当前 relay（`39f4e189` 行为等价），T94/P2-02/email_queue 零影响；`data.json` 容灾备份不动 |
| **S2** | 回滚包 `_bak_stageB_predeploy/`：复原 `app.js` 四处 → `_rebuild_cons_p202.js` 重建 3 副本 → 按自指闭环回刷 6 处锁 → QA A/B 零退化 | 回到「anon 被 42501 打回 + 本地 `fhes_visits_local` 不丢」的**已实证安全态**（C-11/C-12）；⛔ 不用 `.sql:45-52` 回退到 `USING(true)` |
| **S3** | 从改前快照 `cp -p` 回写 6 副本 + 版本戳/四戳/门禁常量复原 + 资产闸复核 | 客户端回到 `43491b68 / 1,785,396 B` |
| **S4** | 逐条 `DROP POLICY` / `DROP TABLE`（管理员角色），复验 `fhes_visits count` 不变 | 回到三策略骨架 |
| **S5** | 探针天然自清理；异常残留用授权隔离环境的 service_role 删除并 GET 复验 `[]` | 云表行数 / 队列 / 产品码 `used_count` 全部回到跑前 |

### 13.4 触发面一句话总结

> **S1 只需 relay 侧（`server.js` 单文件），零 6 副本、零 3 副本、零 6 处锁；S2 必触发 3 副本重建 + 6 处锁刷新；S3（建议本轮不启动）才触发 6 副本重建；S4/S5 不触发任何副本或锁。** 这是推荐方案相对「顾问端直写 6QA9X / 双写本地镜像」的最大工程成本优势。

---

# Part B · 任务分解

## 14. Required Packages

> 本项目为**零新增第三方依赖**的增量改造（`server.js:1` 明确「纯 HTTP，无第三方依赖」）。以下为实现/验证所需运行时与既有件，**均不新增 npm 包**：

```
- (无新增) 生产运行时：Node.js >= 18（全局 fetch）/ 浏览器原生 ES5-ish JS
- workbuddy-cloud-sdk.js（本地随发布件，平台下发，非 npm）：auth.getSession / refreshSession / database.from / createCloudFetch 自动 JWT 注入
- Node 内置 http / fs / path / crypto / assert：relay 端点、md5、CRLF、门禁断言
- headless Chromium + page.route（既有 T91/browser-probe 骨架，仅 S5 探针期复用）：线上零写取证
- 既有门禁脚本（只读复跑）：_preflight_local133.js(68/68) / _verify_online_v506.js(402/402) / _verify_advisor_slot.js(24/24) / _preflight_consultant_src.js(5/5)
- 既有构建链（只读调用）：_rebuild_cons_p202.js / _recover_consultant_src.js / _inject_fbin_all.js
```

## 15. Task List（按依赖排序 · ≤5 任务 · 按层次分组）

| Task ID | Task Name | Source Files | Dependencies | Priority |
|---|---|---|---|---|
| **T01** | **阶段 B 契约基线与技术设施**（设计/底稿/开关/契约点/依赖声明，全部一个任务） | `docs/FHES_阶段B_G1G2G3_增量架构设计_V1.0_2026-11-11.md`（本件）、`docs/FHES_阶段B_G1G2G3_权威对账底稿_V1.0.md`（PM/lead 待产）、`docs/FHES_阶段B_G1G2G3_class-diagram.mermaid`、`docs/FHES_阶段B_G1G2G3_sequence-diagram.mermaid`、`fhes-relay-svc/server.js`（`FID_BRIDGE_ENABLED` 开关声明 + `freshDB()/rebuildFrom()` 契约点登记）、`contract_points.json`（新增契约点登记，只读不改 md5）、`docs/_work_stageB_dep_check.js`（依赖/基线预检声明） | 无 | **P0** |
| **T02** | **relay 归户通道（零副本 / 零锁 / 零 DDL）** | `fhes-relay-svc/server.js`（`POST /api/fid/{family,member,acl,share,visit-link,resolve}` + `ref` 幂等 + 6 个 `fid_*` collection 白名单扩展）、`fhes-relay-svc/data.json`（容灾形态说明，不写入）、`docs/_verify_stageB_fid_bridge.js`（隔离子集变异，`RELAY_CLOUD_ENABLED=false`）、`docs/_work_stageB_relay_probe.js`（三条链路污染快照） | T01 | **P0** |
| **T03** | **顾问端 JWT 化 + snap 注入 + G2 回写（3 副本重建 + 6 处锁刷新）** | `src/consultant/app.js`（J-1 `:10947` / J-2·J-3 `:7560-7601` / J-4 `:7662` / J-5 `:7988`+`:7734`）、`_rebuild_cons_p202.js`、`publish-consultant/fhes-consultant-platform.html`、`publish-advisor/index.html`、`fhes-relay-svc/public/index.html`、`contract_points.json:54`、`_preflight_consultant_src.js:23`、`_verify_advisor_slot.js:78-82` | T02（D-1 串行） | **P0** |
| **T04** | **QA 真实 JWT 探针 + 变异验证 + 门禁 A/B 零退化** | `docs/_verify_stageB_jwt_probe.js`（P0–P5 + 变异真红 + 零残留 + 零污染）、`docs/_work_a17_evidence.md`（追加 JWT 面实证）、`docs/_work_stageB_qa_report.md`（独立报告）、`_preflight_local133.js` / `_verify_online_v506.js` / `_verify_advisor_slot.js`（只读复跑，禁止整跑 `fhes_release_gate.js`） | T03 | **P0** |
| **T05** | **可选切片与上线收口（须裁决后启动）**：S3 客户端 6 副本接通 + S4 云端策略层 + 主理人授权部署与 CDN 取证 | `publish-client-v412/fhes-workspace.html`（`saveToFid :23366-23371`）+ 5 副本、`docs/FHES_lrDReX_fhes_visits_RLS收紧_对账与回滚_V1.0_2026-11-10.sql`（策略改造，仅授权轮）、版本戳四戳互锁文件、`docs/_work_stageB_online_evidence.md` | T04 + **O-1/O-2/O-3/O-4/O-5 裁决** | **P1**（默认不启动） |

> 分组原则符合硬限制：≤5 任务；每任务 ≥3 个相关文件；T01 为「配置 + 入口 + 依赖声明」型基础设施；按层次（契约→relay→顾问端→QA→可选）分组，不按单文件拆分。

## 16. Shared Knowledge（工程师横切共识）

```
1. 两云隔离：6QA9X(客户端) 与 lrDReX(顾问端) 不互通、不可直读；顾问端 0 触达 6QA9X。
2. API 约定：relay 全部 /api/* 走 API_BASE='https://xunyibao-advisor-workbench.app.workbuddy.host' 且带 ?sharecode=VKBTMFSNEY；
   server.js 用 req.url.split('?')[0] 取 pathname，带 query 不影响路由。响应沿用 {ok:1,...}/{err:...} 既有形态，不引入新包装。
3. CORS：server.js:214-219 的 Access-Control-Allow-Headers 仅 'Content-Type' → 新增端点禁止引入新自定义请求头，鉴权走 ?sharecode + body.ref。
4. 会话/JWT：getSession() 返回 {data:{accessToken,refreshToken,expiresAt,user}}；token = data.accessToken；
   uid = data.user.id（= JWT sub = auth.uid() text）。SDK createCloudFetch 自动注入 Bearer，前端不得手拼 Authorization。
5. 安全边界：前端只有 publishableKey(anon 网关头) + 用户 JWT；service_role 绝不进任何发布件/副本；
   fhes_visits_service_all 仅云端管理面与隔离探针兜底可达。
6. 幂等：所有新增写用 ref（沿用 T94 _m.refs 范式）；visit-link 的 ref='visit:'+visit_id。
7. 存储：fhes_relay_store(collection,key,data,updated_at)；新增 collection 必须同步扩展 freshDB()/rebuildFrom()（否则重启即丢）。
8. 日期/时间：ISO 8601 UTC（new Date().toISOString()）；本地业务时间戳沿用 Date.now() 毫秒（既有语义，不改）。
9. 副本与换行：客户端 6 副本 / 顾问端 3 副本字节全等、纯 CRLF(bareLF=0)；contract_points.json 与门禁脚本/文档纯 LF；
   ⛔ 禁跑 _sync_all92.js；⛔ 冻结资产 fhes-data.*.js 不改；资产闸 ≤1,850,000 B；版本戳 V5.0.27 四戳互锁。
10. 6 处锁刷新顺序：先改 contract_points.json → 算其新 md5/字节 → 再写回 _verify_advisor_slot.js ZERO_REG（自指闭环）。
11. 失败模型：本地主源 fhes_visits_local 不丢 + _consVisitPendingAdd + boot/online 自动消费；绝不降级 anon 写、绝不静默吞错。
12. 污染红线：归户/探针禁止写 fhes_relay_events / email_queue / notifications / productcodes / transfers；禁止调用 notify_send()；
    正式码 VISIT12-20261109-001 的 used_count 零消耗；探针 visit_id 用 fid_probe_* 前缀（表无 test_id 列）。
13. 验收替代：⛔ 禁整跑 fhes_release_gate.js（会真实云写 + DELETE fhes_relay_events 整表删）；
    用「预检 68/68 + A/B 零退化 + 隔离子集变异真红 + CDN 穿透取证」。
14. 文档口径：代码为权威源；本文所有坐标为 V5.0.27 当前磁盘实测，若实现时行号漂移以函数名为准并回写底稿。
15. 埋点红线（PRD NF-2 / P1-03 §C4·§P5）：fid_ / wb_fhes_fid_<fid>_* 键族不进埋点；埋点维持个人级 u_<uid>_；
    前端埋点不得携带 fid / family_id / member_id / 姓名 / 手机 / 账号；payload 仅行为语义 + hashUid 脱敏。
16. 硬不变量（PRD NF-6）：合规门 154/154、_verify_online_v506.js 402/402、门禁预检 68/68；
    线上取证一律带 ?sharecode=VKBTMFSNEY（含 /api/*）。
```

## 17. Task Dependency Graph

```mermaid
graph TD
    T01["T01 阶段B契约基线与技术设施 P0"]
    T02["T02 relay 归户通道 P0<br/>零副本/零锁/零DDL"]
    T03["T03 顾问端 JWT化+snap注入+G2回写 P0<br/>3副本重建+6处锁刷新"]
    T04["T04 QA 真实JWT探针+变异验证 P0"]
    T05["T05 可选切片与上线收口 P1<br/>须O-1..O-5裁决"]
    GATE{"主理人裁决闸门<br/>D-1 串行 / 部署当轮授权"}

    T01 --> T02
    T02 --> T03
    T03 --> T04
    T04 --> T05
    T01 -.设计输入.-> GATE
    GATE -.授权后启动.-> T05

    style T01 fill:#E0F2FE,stroke:#0284C7
    style T02 fill:#DCFCE7,stroke:#16A34A
    style T03 fill:#FEF3C7,stroke:#D97706
    style T04 fill:#FCE7F3,stroke:#DB2777
    style T05 fill:#F1F5F9,stroke:#94A3B8,stroke-dasharray: 5 5
    style GATE fill:#FEE2E2,stroke:#DC2626
```

> 说明：D-1 已裁决「G1→G2→G3 必须串行」，故 T02→T03→T04 为**业务硬约束的线性链**，非设计缺陷；T01 作为唯一无依赖根节点，其余任务的设计输入均可直接回溯 T01，尽量降低耦合。T05 默认不启动。

---

## 18. 必须由主理人裁决的开放项

| # | 开放项 | 建议 | 影响 |
|---|---|---|---|
| **O-1** | **S3 是否启动**：本轮是否动客户端真源 `fhes-workspace.html`（接通 `saveToFid` 桩）？ | **建议不启动**：归户全放 relay 侧，零 6 副本重建、零资产闸/四戳风险；`saveToFid` 保持 `fid_not_ready` no-op | 启动则触发 6 副本 `cp -p` + 版本戳四戳 + 客户端门禁，成本与风险显著上升 |
| **O-2** | **平台是否支持自定义 `family_id` claim / Access Token Hook**？若不支持，选 C（zero-DDL 过渡）还是直接 A（成员关系表 + RLS 子查询，需 DDL 轮）？ | **建议 C 过渡 → A 中期**；先做一次真实 JWT 解码探针确认能力 | 决定 `fhes_visits_family_read` 是否需在阶段 B 内改造 |
| **O-3** | **`fhes_visits_family_read` 策略改造是否纳入阶段 B**？ | **建议不纳入**，随 N1/D-2 独立授权轮（D-2 已裁决「零 DDL」） | 纳入则需云端 POLICY 变更授权，违反 D-2 当前边界 |
| **O-4** | **探针 JWT 来源**：是否允许使用既有已登录会话（不触发 OTP 短信）？若线上无有效会话，是否提供受控令牌端点或授权一次性登录？ | **建议用既有会话**；⛔ 绝不触发 OTP 短信（A17 铁律） | 无可用会话则 S5 无法启动，需在实现轮前解决 |
| **O-5** | **relay 侧改动授权**：`server.js` 新增端点会改变 relay 指纹（`39f4e189`/43,287 B），是否允许本轮改该文件？relay 部署是否需另轮显式授权？ | **建议允许改文件（零副本零锁）**，部署仍按 D-1「另轮当轮显式授权」 | 决定 S1 能否动码 |
| **O-6** | **`advisor_id` 权威口径确认**：`auth.uid()` 是否严格等于 `session.user.id`（JWT `sub`，text）？`fhes_visits.visit_id` 是否为主键/upsert 冲突列？ | **建议由 P0 探针 + 只读内省实测确认**（A-1/A-2） | 若不等，须改 `advisor_id` 来源；若 `visit_id` 非冲突列，探针 DELETE 需换锚 |
| **O-7** | **N1（其余 9 表收紧）与阶段 B 的边界**再次确认：本文不含任何 DDL/GRANT/POLICY 变更 | 确认 | 防止实现轮越界执行云端变更 |
| **O-8** | **一人多家庭（Q13）下 `family_id` 语义**：单值 claim 无法表达多 fid | **建议以成员关系多行为准**（方案 A），过渡期 relay 按显式 `fid` + `uid` 成员关系裁定 | 影响可见性矩阵与探针 P1b 期望 |
| **O-9** | 底稿「跨云 / fid 落点」口径是否按 V2.0 §8.4「代码为权威源」采用本文 N-01/N-02 + §21 新证据（fid 键族经 relay 落 lrDReX、顾问端 0 触达 6QA9X）？ | **建议采用**；若 relay 实际挂第三应用请提供事实复核 | 影响 PRD F5/§6 与 G1 归户数据面定性 |
| **O-10** | 通道实现形态选**档 1**（复用 `POST /api/user/:id` selfData 兄弟键：零新增端点、零 relay 改动、过渡期服务端强制过滤例外）还是同期上**档 2**（新增 `fid_*` 权威集合 + `rebuildFrom` 白名单）？ | **建议档 1 本轮落地、档 2 随 S4/N1 授权轮** | 决定 S1 是否改 `server.js`、是否需登记过渡期安全边界例外 |
| **O-11** | `quick_life_results` 双列语义（§22.3）是否纳为 N1 收紧前的**硬前置只读取证项**？ | **建议纳入**（两列填充率 / 空值率 / `share_` 占比 + 两云同名表数据源定性） | 不纳入则未来收紧 USING/WITH CHECK 会漏数据或恒 false |

---

## 19. 铁律复核声明

> ✅ 本文**未改任何代码 / 门禁 / 契约点 / 云库 / 部署件**；未执行任何 DDL、DML、GRANT、POLICY；未部署；未整跑发布闸；未触发 OTP 短信 / 站内通知 / 邮件外发；未消耗任何产品码。
> ✅ 全程只读取证；所有结论可由所列 `文件:行号` 独立复核。
> ✅ 本文为「权威对账底稿」的**设计输入**；工程师动码须等底稿落盘，部署须主理人另轮当轮显式授权。
> ✅ 与 V2.0 §6 三项裁决一致：D-1 启动实施轮（止于文档阶段）、D-2 零 DDL、D-3 P0-02 收口（G4 销项，本文不涉及）。
> ⚠️ 本文**不推翻**任何已实证约束（§1 C-01…C-12）；对 `docs/_work_a17_evidence.md:93` 探针 SOP 的 `test_id` 偏差仅作**纠偏标注**（N-09），不修改历史文档。

---

## 20. 与《阶段 B G1/G2/G3 增量 PRD V1.0》（fid-pm，2026-11-11）的对齐

> PM 已并行产出 `docs/FHES_阶段B_G1G2G3_增量PRD_V1.0_2026-11-11.md`（47,483 B）。本文作为其**下游架构设计**，逐项核对如下。PRD §0 已明确「实现路径 / 键族内部拼接 / 跨云通道选型 / JWT 签发方式归架构师」，故本文**不改写 PRD 的产品口径与验收标准**，仅在**事实层、范围层、可行性层**标注差异并升级为主理人裁决项。

### 20.1 需求覆盖映射（PRD → 本文）

| PRD 需求 | 本文承接位置 |
|---|---|
| R-01 云端 fid 归户模型 + fid 唯一性 | §11.1 集合/表、§11.2 键（`FG-` + `newFamilyGroup` 唯一性）、§7.2 权威写入点 |
| R-02 四项递延分项（FAMILY_TYPE / 共享码↔fid / 周表归属 / 顾问端家庭视图） | §20.3 |
| R-03 成员授权矩阵 + 可见性分级 L0~L4 + 跨成员判定点 | §11.3（矩阵落 `fid_acl` 行级 ACL）、§11.4（执行点分层）、§20.3 |
| R-04 跨端迁移 + 冲突合并（按 id / 按 at 并集，禁整体 LWW）+ 零丢失回滚 | §2.3（LWW + 逐键 kts + `policyOf` merge/snapshot）、§11.2（H1/X3 零丢失）、§13.3 回滚点 |
| R-05 G2 回写契约（幂等 / 失败可观测） | §8.2 J-5、§11.1 `fid_visit_link`、§13.1 S2、`ref='visit:'+visit_id` 沿用 T94 |
| R-06 G3 四项前置（JWT 化 / snap 注入 / family_id + claim / 探针） | §8（JWT 化）、§9（snap 注入与 WITH CHECK）、§10（claim 与替代）、§12（探针） |
| R-07 非功能红线全套 | §8.5（service_role 边界）、§12.4（探针零污染/零真实写）、§16 Shared Knowledge 15/16、§19 铁律 |
| AC-G3 own 通 / foreign 42501 / 变异真红 | §12.2 用例矩阵 P0–P5、§12.3 变异真红 |
| US-7 其余 9 表不因本轮被打断 | §7.3 三条链路零改动、§13.1 S4 单独授权轮、D-2 零 DDL |

### 20.2 三处必须对齐的差异（**已升级为主理人裁决项**）

| # | PRD 表述 | 本文实证 / 设计 | 处理建议 |
|---|---|---|---|
| **Δ-1（事实层）** | F5 / §6 / §5.3 L1：「家庭端 fid 键族经 `fhesCloud()`（**6QA9X**）落盘，G2 本质是跨云写入」「云端按 `family_id` claim 放行」 | **N-01/N-02 代码实证**：`fhes-workspace.html:18405` 与 `app.js:6493` 的 `API_BASE` 同为 lrDReX 域；`pushSelfCloud()`（`:18944-18960`）把含 `wb_fhes_fid_<fid>_*` 的 `selfData` 经 `POST /api/user/:id` → `server.js:362-363` → `pUpsert('users')` → `fhes_relay_store`（**lrDReX**）。`fhesCloud()` 仅用于 `profiles/quick_life_results/fhes_fbin_deep_bank/fhes_events` 等 SDK 直连表（`:15826/:15986/:16208/:22376/:7071`）。`saveToFid` 桩注释（`:23368`）写「经 fhesCloud 写入」是**未实现的意图**，该函数当前恒返回 `fid_not_ready`、从未执行。**两云不互通仍成立（C-01 不推翻）**，但「跨云」的实质是「顾问端 lrDReX JWT 无法读写 6QA9X 结构化表」，而非「fid 数据需要从 6QA9X 搬到 lrDReX」 | 按 V2.0 §8.4「代码为权威源」**以代码实证为准**；建议 PM 在权威对账底稿阶段更正 F5/§6 表述为「双云 JWT 互不识别，顾问端 0 触达 6QA9X」，并保留「两云不互通」结论。**新增 O-9 请主理人裁定口径** |
| **Δ-2（范围层）** | R-01 / PG-1 / US-1 / AC-G1-02 列为 **P0**：「`saveToFid` 去桩、不再返回 `fid_not_ready`」 | 该桩位于**客户端真源** `publish-client-v412/fhes-workspace.html:23366-23371`，改它必然触发 **6 副本 `cp -p` 重建 + 资产闸 + V5.0.27 四戳互锁 + 客户端门禁**。本文 §13.1 把它列为 **S3（可选、建议本轮不启动）**，归户能力先由 relay `fid_*` 集合承接，以零 6 副本成本完成 G1 数据面 | **O-1 升级为「与 PRD P0 冲突」项**：① 若主理人坚持 PRD P0 → 启动 S3，接受 6 副本全链成本；② 若采纳本文建议 → 请 PM 把 AC-G1-02 的验收口径改为「归户能力由 relay `fid_*` 权威集合提供并可写可读」，`saveToFid` 去桩顺延。**须主理人裁决，不得由架构师自行替换产品验收标准** |
| **Δ-3（可行性层）** | R-06 / §7 ③ / §5.3 L1：「JWT **须带**可被 `auth.jwt()->>'family_id'` 读取的 claim」 | **N-06 实证**：SDK 全文无 `claims` / `app_metadata` / `setSession` / 自定义 token hook；`createWorkBuddyCloud(config)` 只接受 4 个字段 → **前端无法签发或注入 claim**，是否可由云端 auth hook 签发**尚未实证** | **O-2 升级为「PRD 硬验收前置」项**：本文给出零 DDL 过渡方案 C（relay 服务端权威映射强制过滤）→ 中期方案 A（成员关系表 + RLS 子查询，claim 完全不需要）。若主理人坚持 claim 路线，须先向平台核实能力，阶段 B 可能被阻塞 |

### 20.3 递延四项 / 可见性分级 / 合并规则的承接位置

| PRD 项 | 本文落点 |
|---|---|
| FAMILY_TYPE 枚举（§4.2） | `fid_family.familyType`（§11.1），沿用 P0-01 Q3「新建独立枚举、不复用 `AGE_GROUP_META`」 |
| 共享码 ↔ fid 映射（§4.3 / Q7） | `fid_share` collection（key=`shareCode`）+ 本地 `fidShareKey/fidShareBind`（`fhes-workspace.html:948-949`）；过渡双通道保留 `wecLookup` |
| 周表 fid 归属（§4.4 / Q6） | `wb_fhes_fid_<fid>_weekly`（`:16160`），`isSyncKey`（`:957`）已含 `FID_PREFIX`，**同步白名单无需改动**（D-09 已解）；家庭级一份为默认 |
| 顾问端家庭视图重建（§4.5） | §11.4：顾问端只读 **relay 已过滤视图** + `fhes_visits` own 行；PRD §2 补充坐标指出的 `app.js:4116-4130 / 6545-6577 / 7114-7118` 过渡占位，升级为权威归户视图（实现轮细化，本文不改其代码） |
| 可见性分级 L0~L4（§5.3） | 落到 `fid_acl` 的 `(subjectRole, dataDomain, action, allowed, consentRequired)` 行（§11.3）+ `fid_consent` 的 `consentStatus` 唯一裁定；L1「云端按 claim 放行」按 Δ-1/Δ-3 改由 §11.4 分层执行点承接 |
| 冲突合并（按 id / 按 at 并集，禁整体 LWW） | §2.3：沿用 `policyOf`（`fhes-workspace.html:960`）的 `merge`（`KEYS.family`）/ `snapshot`（`_rpt_`/`_asmsnap_`）/ `lww` 三态 + 逐键 kts 仲裁（`arbitratePush/Pull`）；`_famMergeGroup`（`:2734`）已保留 checkins/reportsHistory 按 id 并集语义。**具体按 at 去重规则属实现轮细化，须在权威对账底稿中固化** |
| 撤回/退出/解散三场景零删除轨迹 | `fid_audit` + `doWithdrawFamilyConsent`（`:2080`）冻结语义；§11.3 明确 R4 advisor 无任何 fid 域写权限，归户写须经授权 + 留痕 |

### 20.4 结论

> 本文与 PRD 在**产品目标、验收红线、G1→G2→G3 串行、零代码/零云写/零部署边界**上完全一致；差异集中在 3 处，均已升级为主理人裁决（O-1 / O-2 / **新增 O-9**），并已同步 fid-pm 与 team-lead。**在裁决回收前，权威对账底稿不得把 Δ-1 的错误落点、Δ-2 的 6 副本范围、Δ-3 的 claim 硬前置写成既定事实。**

**新增开放项 O-9**：阶段 B 权威对账底稿的「跨云 / fid 落点」口径，是否按 V2.0 §8.4「代码为权威源」采用本文 N-01/N-02 实证（fid 键族经 relay 落 lrDReX、顾问端 0 触达 6QA9X）？建议采用；若主理人另有云端部署事实（例如 relay 实际挂载在第三应用），请提供以复核。

### 20.5 与《N1 relay 凭证迁移设计 V1.0》（relay-cred-design / 任务 #157）的边界核查

> 该件与阶段 B 并行但不重叠（其 §0 已声明）。本文完成后做了一次只读交叉核查，**结论：互补一致，无冲突**，但有 1 处作用面边界须在权威对账底稿中写清。

| 维度 | N1 设计 | 本文 | 判定 |
|---|---|---|---|
| relay 凭证目标态 | 路径 A：relay 服务端独占 `service_role`（`rolbypassrls=true`），前端仅持 anon `publishableKey` | §7.2 推荐 relay 侧为唯一权威写入点；§8.5 service_role 绝不进前端 | ✅ 一致，且 N1 强化了本设计的凭证安全论证 |
| 前端边界 | `app.js:10496` publishableKey 保持原值不变；任何 service_role 写进前端 = 致命违规；建议加静态泄漏扫描 | §8.5 同口径 | ✅ 一致 |
| 活跃链路 | 「先切凭证、后收紧」，否则打断 T94 / P2-02 / email_queue；email_queue 与 ACTIVE Agent Mail 耦合 | §7.3 三条链路零改动零污染；§12.4 禁止产生 pending 行 | ✅ 一致 |
| 与 G3 的闸门 | `fhes_visits` / `profiles` / `quick_life_results` / `fhes_fbin_deep_bank` 的最终 anon 收紧须待阶段 B G3 完成后另轮授权；路径 C（用户 JWT）为 G3 后续目标 | §13.1 S4 单独授权轮、O-3/O-7 零 DDL 边界 | ✅ 一致 |
| **作用面边界（须写清）** | §3.5「前端写统一走 `/api/*` 代理、anon 仅保留窄读」针对的是 **`fhes_relay_store` / `fhes_relay_events` 等 9 张枢纽表** | §7.2 硬规则 2：**`fhes_visits` 写不经 relay 中转**，由顾问端 SDK 带用户 JWT 直连 lrDReX，交 RLS 三策略裁定 | ⚠️ **不矛盾但须区分**：`fhes_visits` 的「真实 JWT 直连写」是 **G3 的验收对象**（own 通 / foreign 42501 必须在 JWT 直连下由 RLS 裁定，§12.2 P0–P4），**不得**改成 relay 代理，否则探针失去意义；N1 的「只读+代理」不适用于该表 |

**顺序兼容性**：本文 S1 新增 `fid_*` collection 沿用现有 `x-wb-webapp-access-key` + publishableKey(anon)（`server.js:15-19,26-34`），**零凭证改动**；N1 的 S2 才切 service_role，且切换只改环境变量（`CLOUD_KEY` / 鉴权头），`cloudReq`/`cloudUpsert`/`pUpsert` 代码形态不变 ⇒ **S1 与凭证迁移无先后硬依赖**。若主理人裁决「先切凭证、后落 S1」，本文 S1 设计无需修改；反之亦然。**共同红线**：service_role key 只存在于 relay 服务端环境变量，绝不进入 `app.js` / 6 副本 / 3 副本 / `data.json` / 日志 / git。

---

## 21. 补充章节 A · PM 增量 PRD §12 五问（O-1~O-5）逐条定解

> 回应 team-lead「逐条给推荐解 + 理由 + 代价，并标注哪几条须主理人裁决」。PRD §12 原文见 `docs/FHES_阶段B_G1G2G3_增量PRD_V1.0_2026-11-11.md:351-359`。
> **本轮新增的决定性证据（先列，因其改变 O-1/O-5 的实现形态）**：
> - `app.js:6543-6545` 注释：「客户端成员存在 localStorage 键 `wb_fhes_u_<uid>_family`，**随 selfData 上云**：`DB.users[uid].selfData.data[...]` = JSON 字符串」「P0-01 顾问端 fid 主索引…家庭级云键统一为 `wb_fhes_fid_<fid>_*`（D-08/Q6 客户端已落地，**随 selfData 上云**）」。
> - `app.js:7114-7118` `pickSelfFidData(u.selfData)` → `up.fidData`；`:7157` `fidData:cFidData`；`:4116-4135` 家庭级快照读 `selC.fidData` / `selC.selfData`；`:6547` `SELF_FID_RE=/^wb_fhes_fid_(.+?)_/`。
> - `app.js:6751-6753 / :6774-6776 / :6986-6992`：顾问端**已在用**「`GET /api/all` → 只改目标 selfData 兄弟键 → `POST /api/user/:id`」回写范式；`:6768` 注释明确「**零桥改动，客户端 `pullSelfCloud` 天然落地**」。
> ⇒ **顾问端现有 fid 快照 100% 来自 relay `DB.users[uid].selfData`，从未直读 6QA9X**；这是 §20.2 Δ-1 的**代码级独立铁证**，也证明「relay 代理」通道**已经存在并在线上运行**，G1/G2 是「接上并结构化」而非「新建跨云通道」。

| PM 编号 | 推荐解（架构定稿） | 理由 | 代价 / 风险 | 裁决 |
|---|---|---|---|---|
| **O-1 跨云写入通道** | **relay 代理（经 `/api/*`，归户权威以 `fid` 键族为准）**。四选一排除：同源 iframe 读代理 ❌（需跨应用嵌入 + 6QA9X 会话/OIDC + 6 副本改造；SEP-01 §2 已实证「T2 跨应用直读 `access_denied`」）；service_role 单向投影 ❌（N1 已裁定 service_role **仅 relay 服务端独占**、绝不投影到 6QA9X；且需 DDL + 新凭证，违反 D-2 零 DDL）；本地镜像过渡 🟡（仅过渡，**不满足 D-1「云端归户」验收 PG-1/H2 跨端可验证**）。**明确：6QA9X 与 lrDReX 不互通、不可直读；A1/G2 回写必须经 relay 代理，不假设可直连**（本文 §7.2 / §22.1）。 | 两云 JWT 互不识别（6QA9X 全 6 表 RLS 已收口、`fhes_events` 仅 service_role）；N-01/N-02 + 上方新证据证明 fid 数据副本本就经 relay 落 lrDReX；与 SEP-01 云分离裁决一致；三条活跃链路零改动 | 见 **§21.1 两档**：档 1 零新增端点但 selfData 按 uid 分片、无服务端按 fid 强制过滤；档 2 需新增 collection + `rebuildFrom` 白名单扩展 | **须主理人裁决**（与本文 O-1 合并：是否启动 S3 客户端去桩） |
| **O-2 `family_id` claim** | **不由前端签发**；短期 **方案 C**（relay 服务端按 `owner_id→fid` 权威反查 + 应用层强制过滤，零 DDL/零 claim）→ 中期 **方案 A**（`fhes_family_members` 关系表 + RLS `EXISTS` 子查询，**claim 完全不需要**），即本文 §10.4 路线。**多家庭顾问：否决数组 claim**，改「成员关系多行 + 显式当前服务 `fid` 参数」 | N-06：SDK 全文无 `claims`/`app_metadata`/`setSession`/自定义 token hook，`createWorkBuddyCloud(config)` 只接受 4 字段 ⇒ 前端无法签发；PM 默认「单值 claim = 当前服务家庭 fid」在无平台 hook 下不可落地；数组 claim 需把 `auth.jwt()->>'family_id'` 改成 `?|`/`ANY`，且 token 陈旧风险更大；与 P0-01 Q13「家庭间隔离不互通」一致 | C：可见性落在服务端应用层（非 RLS），需 `fid_member`/`fid_share` 映射准确 + `fid_audit` 留痕；A：需 DDL 授权轮、成员表双写幂等、`(uid,fid)` 索引、改 `fhes_visits_family_read` | **须主理人裁决**（平台是否支持 Access Token Hook；选 C 还是直接 A）＝本文 O-2 |
| **O-3 G3「完整 RLS 闭环」范围** | **仅限 `fhes_visits` 一张表完整闭环 + 三条活跃链路零回归**；其余 9 表按 D-2 归 N1 另案、零 DDL | V2.0 §5 N1 明确「须先解 relay 凭证，否则打断 T94/P2-02/email_queue」；N1 §4.2 已把 4 张顾问端直连表列为「G3 协同闸门」不并入其 5 步；本文 §7.3 已证归户端点对三条链路零影响；与 PM 默认、AC-G3-05 一致 | 收紧延后，短期 9 表仍 `ALL using=true` + anon 全 DML GRANT（现状风险不扩大、也不消除） | **须主理人裁决**（team-lead 已表示单独提给主理人）＝本文 O-3/O-7 |
| **O-4 `fid` 与 `family_id` 是否同一标识** | **复用同一 `fid`（`FG-…`），不另立顾问端家庭 id**；`family_id` 由 relay 权威 `resolveFid(owner_id)` 注入、**不接受前端传参**；共享码↔fid 映射（`fid_share`）过渡；**禁用手机号/姓名/账号/uid 明文做跨云关联键**（PIPL + PM NF-2 埋点零 PII） | `fid` 已全平台唯一（Q2/D-08）、`wb_fhes_fid_<fid>_*` 已统一；另立 id 在两云不互通下需双向映射且无法保证一致。一致性靠「**单一权威生成点 = 客户端 `newFamilyGroup`（`fhes-workspace.html:1391`）+ 全局唯一性校验**，relay `fid_family` 与本地 `selfData` 均为其副本，顾问端只读不生成」 | `fid` 不可变；成员变更需维护 `fid_member`；档 1 下多 uid 副本无服务端冲突裁决（档 2 解决） | **架构定解，不须裁决**（但与 O-9 口径相关） |
| **O-5 G2 幂等根与 T94 `ref`** | **共用同一 `visit_id` 业务根、各自独立持久化、不跨云共享状态**（与 PM 默认一致）。三处精确落点：① 核销 → `fhes_relay_store.productcodes[code].refs`，幂等键 `ref='visit:'+visit_id`（T94 已落地，重启不丢）；② 归户回写 → `DB.users[uid].selfData.data['wb_fhes_fid_<fid>_visit_<visit_id>']` 兄弟键，键名天然幂等，**落家庭端 fid 键、经 relay 代理存 lrDReX users 集合**；③ 巡访行 → `fhes_visits`，`visit_id` 为 upsert 冲突列 | 新增证据证明 PM「**不新增端点**」默认**成立且更优**：顾问端 `:6751-6753` 已有零桥改动回写范式，客户端 `pullSelfCloud`（`fhes-workspace.html:18962-18972`）天然落地。三者同一业务根、三处独立状态，无分布式事务 | 三处状态靠「本地主源不丢 + pending 队列 + boot/online 自动消费」最终一致；重复回写由键名幂等；**档 1 无服务端按 fid 强制过滤**（见 §21.1 过渡期例外） | **须主理人裁决**：档 1（不新增端点）vs 档 2（新增权威集合）＝新增 **O-10**。**O-5 本身为架构定解** |

### 21.1 通道实现形态「两档」——对 §7.2 硬规则 1 / §11.1 形态 1 / §13.1 S1 / Part B T02 的增量修正

> ⚠️ **本节为最新裁定，与上述章节「新增 `/api/fid/*` 端点」表述冲突处以本节为准**；**选型结论不变**（仍是「relay 代理中转」，§0 / §7 全部有效），只是把「必须新增端点」细化为「优先复用既有通道」。

| 维度 | **档 1（推荐 · 本轮）复用既有 `selfData` 兄弟键** | **档 2（中期 · 授权轮）新增 `fid_*` 权威集合** |
|---|---|---|
| 写入通道 | `apiPost('/api/user/:id', {selfData:…})`（顾问端 `:6751-6753` 既有范式），只改目标键、禁整体覆盖 | `POST /api/fid/{family,member,acl,share,visit-link,resolve}`（`ref` 幂等） |
| relay `server.js` | **零改动**（`users` 集合已在 `rebuildFrom` 白名单 `server.js:51-62`，N-07 坑自动规避） | 需新增端点 + `freshDB()`/`rebuildFrom()` 白名单扩展（N-07 必改点） |
| 触发面 | **仅顾问端 `app.js` 四处** → 3 副本重建 + 6 处锁刷新；**零 6 副本、零 relay 改动** | 同左 + relay 单文件（零副本零锁） |
| 归户权威 | ❌ `selfData` 按 **uid 分片**，同 fid 数据散落多个成员 blob，无服务端裁决 | ✅ 按 **fid** 单一权威，`fid_family`/`fid_member`/`fid_acl` 关系化 |
| 可见性过滤 | ⚠️ **过渡期例外**：relay 只透传 blob，无法服务端按 fid 强制过滤 ⇒ 由客户端 `fidConsentGate()`（`fhes-workspace.html:951`）UI 判定 + `fid_audit` 留痕，**安全边界弱于档 2** | ✅ relay 服务端按 `uid→fid` 权威映射强制过滤（§11.4） |
| 体积 | 受 `SELF_SIZE_HARD=1,000,000`（`fhes-workspace.html:18683`）约束 | 独立集合，不受 selfData blob 上限 |
| 适用 | **G1/G2/G3 本轮最小切片**，与 PM O-1/O-5 默认（本地主源 + pending 过渡、归户真源留家庭端、不新增端点）完全对齐 | G3 稳定后的 S4 / N1 授权轮，解决权威性与服务端授权 |

**§11.4 的口径补充**：档 1 下「relay 服务端强制过滤」暂不成立，故过渡期安全边界 = **RLS（fhes_visits 三策略，权威）+ 客户端 UI 判定与留痕**，并在底稿显式标注「服务端按 fid 强制过滤随档 2 补齐」；**绝不把安全边界放到前端而不标注**（避免与 §11.4「前端不作安全边界」口径冲突 —— 档 1 是**已知并登记的过渡期例外**，须主理人知情）。

### 21.2 本节新增 / 升级的裁决项（并入 §18 清单）

| 编号 | 内容 | 建议 |
|---|---|---|
| **O-10** | 通道实现形态选**档 1**（零新增端点 / 零 relay 改动 / 过渡期安全边界例外）还是**同期上档 2**（新增权威集合 + 服务端强制过滤）？ | **建议档 1 本轮落地、档 2 随 S4/N1 授权轮**；若主理人要求「服务端强制过滤必须与 G3 同轮」，则须接受 relay 端点 + `rebuildFrom` 改动 |
| **O-1（升级）** | 与 PRD R-01 P0「`saveToFid` 去桩」冲突，是否启动 S3 客户端 6 副本？ | 建议不启动（档 1 已可让归户能力落地） |
| **O-2 / O-3（升级）** | claim 平台能力与 G3 范围 | 见 §18 / §21 表格 |
| **O-4 / O-5** | 架构定解，不须裁决 | 按本文执行 |

---

## 22. 补充章节 B · N1 ↔ 阶段 B G3 协同闸门与接口边界

> 回应 team-lead 三条交叉要求与 relay-cred-design 的接口对齐消息。N1 参照 `docs/FHES_N1_relay凭证迁移设计_V1.0_2026-11-11.md`（§3.5 / §4.2 / §4.5 / §180 / §341 / §357）。

### 22.1 写入方图谱 · 两云隔离 · A1 回写通道

| 写入方 | 通道 | 目标 | 凭证 |
|---|---|---|---|
| 客户端（family-health 域） | `fhesCloud()` SDK **直连** | 6QA9X 结构化表：`profiles` / `quick_life_results` / `fhes_events` / `fhes_fbin_deep_bank` 等（`fhes-workspace.html:15785-15795, 15826, 15986, 16208, 22376`） | publishableKey 6QA9X + 用户 JWT（SDK 自动注入） |
| 客户端 / 顾问端 | `apiGet/apiPost('/api/*')` → relay（`API_BASE` **同为 lrDReX 域** + `?sharecode=VKBTMFSNEY`） | relay → `fhes_relay_store`（`users`/`productcodes`/`email_queue`/…）与 `fhes_relay_events`（`server.js:36-47, 362-392`） | relay 服务端 `x-wb-webapp-access-key` + CLOUD_KEY（anon；N1 目标态 service_role 独占） |
| 顾问端 | `fhesCloudCons()` SDK **直连** | lrDReX **仅 4 张表**：`profiles`（`:10584` upsert）、`fhes_visits`（`:7575` upsert）、`quick_life_results`（`:10594/:10632/:11588` 读）、`fhes_fbin_deep_bank`（`:5251` 读） | publishableKey lrDReX；**G3 后加用户 JWT**（config 不变） |

- **两云不互通**：顾问端 **0 触达 6QA9X**；客户端 **不直连 lrDReX 任何表**（全部经 relay `/api/*` 间接写）；A1/G2 回写**经 relay 代理**（档 1 `POST /api/user/:id` selfData 兄弟键 / 档 2 `POST /api/fid/visit-link`），**不假设可直连**（正面回应 team-lead「不要假设可直连」）。
- **Δ-1 铁证补强**：`app.js:6543-6545 / 7114-7118 / 4116-4135 / 6751-6753` 证明顾问端 fid 快照数据源是 relay `DB.users[uid].selfData`，非 6QA9X SDK（详见 §21 前置证据）。PM PRD §2 补充坐标指出的「过渡期只读 fid 快照占位」**正是这条 relay 链路的消费者**，本文 §20.3 已承接为「升级为权威归户视图」。
- 与 relay-cred-design 的第 3 点（写入方图谱）**完全一致**；N1 的枢纽 2 表与本文档 2 的 `fid_*` 集合同在 `fhes_relay_store`，故档 2 必须与 N1 的 `REVOKE anon` 顺序协同（先切 service_role，后收紧）。

### 22.2 顾问端 4 表目标态（G3 协同闸门之后 · **本轮不执行**）

> ⛔ **本轮不 REVOKE、不 DROP POLICY、不把这 4 表收紧写进执行范围**（对齐 N1 §4.2/§4.5/§180、D-2 零 DDL、本文 §13.1 S4 另轮授权）。提前收紧会复现 `fhes_visits` 线上 42501 空窗并打断顾问端登录 / 我的客户 / 题库（N1 §357 R4）。

| 表 | 现状 | **目标态主选 B-2（JWT 化）** | B-1（代理化）评价 |
|---|---|---|---|
| `fhes_visits` | 三策略骨架 + REVOKE anon（默认拒绝） | G3 完成后 `authenticated` + `advisor_id = auth.uid()` 按身份放行；**JWT 直连写是 G3 验收对象**（§12.2 P0–P4 own 通 / foreign 42501），**不得改成 relay 代理**，否则真实 JWT 探针失去意义 | ❌ 否决 |
| `profiles` | anon 全放开 | JWT 化后 `id = auth.uid()`，与 6QA9X 已收口同口径（`fhes-workspace.html:15986` 客户端 upsert、`app.js:10584` 顾问端 upsert 均以 uid 为 id） | 🟡 可选，非必要 |
| `quick_life_results` | anon 全放开 | JWT 化后须**先解 §22.3 双列语义**，不能简单套 `owner_id = auth.uid()` | 🟡 可作只读代理备选，但需新增端点 + 改顾问端 + 刷 6 处锁，成本高于 B-2 |
| `fhes_fbin_deep_bank` | anon 全放开（全局只读题库） | 保持只读；随 N1 授权轮统一收口 | 🟡 可选 |

**顺序**：G3 完成（S2 顾问端 JWT 化 + S5 真实 JWT 探针通过）→ **N1 授权轮** → 4 表最终收紧，另轮授权。N1 的 S1–S5 与本文 S1/S2 **无先后硬依赖**（凭证切换只改环境变量，`cloudReq`/`cloudUpsert` 形态不变，见 §20.5）。

### 22.3 `quick_life_results` 归属列语义定性（正面回应 team-lead 第 2 点）

| 列 | 填充来源（客户端真源） | 值形态 | 恒有值 | 顾问端读点 | 客户端读点 |
|---|---|---|---|---|---|
| `owner_id` | 登录时 `_acct.uid`；**未登录时 `'share_'+_sk.key`** | uid 或 **`share_xxx` 派生串** | ✅ | `:10632` `.eq('owner_id', ownerId)` 档案钻取 | `:16208` `.eq('owner_id', a.uid)`（**6QA9X 同名表**） |
| `consultant_id` | **仅当** `_acct && _acct.uid && _acct.boundId` 才附加，值 = `_acct.boundId`（由 `profiles.bound_consultant_id` 读回，`fhes-workspace.html:16019-16021`） | 顾问 uid | ❌ **条件填充，历史行大量缺列** | `:10594` / `:11588` `.eq('consultant_id', a.uid)` 我的客户列表 | — |

- 写入点四处同范式：`fhes-workspace.html:6049-6051 / 8333-8335 / 16599-16601 / 21777-21779`（rec 构造 + 条件追加 `consultant_id`）；经 `cloudRecSync`（`:15823-15831`）写 6QA9X `quick_life_results`。
- **定性结论：两列语义不同、不可统一**。`owner_id` 是数据主体且含**非 uid 形态**（`share_` 前缀），`consultant_id` 是绑定关系且**条件填充**。
- **对 RLS 的直接影响（team-lead 关切）**：若收紧为单一 `USING (owner_id = auth.uid())` ⇒ ① 顾问端「我的客户」按 `consultant_id` 的读全部断；② `owner_id='share_xxx'` 行永不匹配 `auth.uid()`（恒 false）。若收紧为 `consultant_id = auth.uid()` ⇒ 未绑定 / 未登录产生的行（列缺失）恒漏。⇒ **必须双列 OR + 空值兜底**，且须先只读统计两列填充率、`share_` 占比与空值率，否则 USING/WITH CHECK 漏数据或恒 false。
- **本文处置**：**G3 本轮不对该表设计/收紧任何 RLS 表达式**（属 N1 G3 协同闸门之后）。在权威对账底稿登记为 **N1 收紧前的硬前置只读取证项**：① 两列填充率 / 空值率 / `share_` 占比；② **lrDReX 侧 `quick_life_results` 与 6QA9X 同名表的数据源与行数定性**（两云不互通、同名表勿假定同源）；③ 顾问端 `consultant_id=a.uid` 与客户端写入的 `boundId` 是否同一 id 体系。此为 **O-11**。
- ⚠️ 注意区分：6QA9X 的 `quick_life_results` 已按 `owner_id = auth.uid()` 收口（C-08），lrDReX 的这张仍是 `ALL using=true`；**两条口径不可互相套用**。

### 22.4 凭证模型与顾问端 JWT 化不冲突（正面回应 team-lead 第 3 点）

1. **N1「前端写统一走 `/api/*` 代理」的作用面 = relay 枢纽 2 表**（`fhes_relay_store` / `fhes_relay_events`）。这两张表前端**本来就不直写**（客户端/顾问端均经 `apiPost`），故 N1 目标态与现状一致、**零冲突**；本文不规划这两张表的 RLS（§20.5 零重叠）。
2. **带用户 JWT 后是否仍需保留 anon 直连读降级通道**：
   - SDK 机制（N-03）：`createCloudFetch` **恒设** `x-wb-webapp-access-key: publishableKey`（网关 access key），**仅当会话有效**才注入 `Authorization: Bearer <用户 JWT>`。⇒ DB 角色由 `Authorization` 决定：会话有效 = `authenticated`；会话缺失/过期 = `anon`。**publishableKey 永不替换**（更不替换为 service_role），`fhesCloudCons()` config 一字不改（§8.1/§8.2 J-6）。
   - 「降级通道」**不是设计出来的**，而是「现状 4 表 anon 全放开 + SDK 会话缺失」的自然行为：会话失效时 `profiles`/`quick_life_results`/`fhes_fbin_deep_bank` 的读与 upsert 仍按现状可用（N1 本轮不收紧），而 `fhes_visits` 写被 42501 → 落 `_consVisitPendingAdd` 队列 + 本地主源不丢（§8.4）。**这是过渡期有意的可用性兜底，不是安全设计**，须在底稿标注。
   - **与「前端不再直写云表」不冲突，但分阶段**：G3 阶段 `fhes_visits` 的 JWT 直连写是**验收对象**（B-2 主选）必须保留；N1 的「前端不再直写」指枢纽表。待 G3 完成 + N1 授权轮把 4 表收紧到 `authenticated` 后，anon 降级**自然消失**（会话失效即拒绝并落 pending 队列）。
3. **硬红线**：`service_role` 只在 relay 服务端环境变量；`app.js:10496` publishableKey 保持原值；任何把 service_role 写进前端 = 致命违规（N1 §3.5-4 与本文 §8.5 一致）。建议执行轮加静态泄漏扫描（扫描 6 副本 + 顾问端 + relay 源码）。

### 22.5 本轮范围边界声明（与 N1 的接口）

- ✅ **本轮**：`fhes_visits` 骨架放行（顾问端 JWT 化 + snap 注入 `advisor_id`/`family_id`）、fid 归户通道（档 1）、真实 JWT 探针、顾问端 `app.js` 四处改造与 3 副本/6 处锁。
- ⛔ **本轮不**：`REVOKE`/`GRANT`/`CREATE POLICY`/`DROP POLICY` 任何表；规划 `fhes_relay_store`/`fhes_relay_events` 的 RLS（N1 独占）；执行任何 DDL/DML；收紧 4 张顾问端直连表；部署；整跑发布闸。
- **接口契约**：**G3 完成（own 通 / foreign 42501 变异真红 + 零残留）是 N1 第 5 项「顾问端 4 表最终收紧」的前置闸门**，须另轮当轮显式授权；N1 的 S1–S5 凭证迁移与本文 S1/S2 可并行、无先后硬依赖。

---

## 23. 补充章节 C · 裁决回收（D-4~D-7）后的增量对账与新发现冲突

> ⛔ **状态护栏（team-lead 紧急暂停指令 · 本节生效前提，2026-11-11 补记）**：`docs/FHES_阶段B_G1G2G3_增量PRD_V1.1_2026-11-11.md` 已由 fid-pm **冻结为「非定稿草稿 / 待 O-10 作废重回写」**（V1.0 未动）。据此：
> ① 本节 §23.1 / §23.4 中一切对 V1.1 文本的逐字引用，**仅为「冲突发现过程」的取证快照**，不构成对 V1.1 定稿状态的背书；**不得写入权威对账底稿，不得作为 §20 / §21 对齐结论的依据**。
> ② **D-4~D-7 四项裁决本身不变**；但其落地措辞（**AC-G1-02 / AC-G2-01 / AC-G3-03 / §6.1 落点**）须待 **O-10（档 1 vs 档 2）** 裁决回收后，由 **fid-pm 一次性重回写**，架构侧不参与改稿、不改 PRD。
> ③ 本节核心结论「**档 1 / 档 2 不可同时成立**」是**纯架构层结论**，独立于 V1.1 是否定稿——它正是 team-lead 新增 O-10 的依据，故予保留；§23.5 的 AC 建议措辞**仅供参考、待裁决后由 PM 定稿**，验收标准变更权仍在主理人。
> ④ 自本护栏起**停止**对 V1.1 的一切复核 / 对齐动作；已按 fid-pm 撤回请求**停止** AC-G1-02 / AC-G2-01 / AC-G3-03 三条锚点的自洽复核，**未据 V1.1 写入权威对账底稿、未改 §20 / §21**。
> ⑤ 本节 §23.3 的 O-11 交叉证据、§23.2 的边界澄清均**不依赖 V1.1**，来自 fid-pm / relay-cred-design 的独立只读取证回执，继续有效。

> **触发**：fid-pm 独立复核回执（Δ-1 / Δ-3 成立、O-9 无翻盘证据、8 处回写清单）、relay-cred-design 的 O-11 交叉证据回执；以及磁盘上 `docs/FHES_阶段B_G1G2G3_增量PRD_V1.1_2026-11-11.md`（**59,666 B / 420 行，2026-11-11 00:42**）已落盘、共享任务 #160 处于 in_progress。
> ⛔ **时序订正（fid-pm 交叉回执，覆盖本节初稿推断）**：初稿由「V1.1 已落盘 + #160 in_progress」推出「**D-4~D-7 已回收派发、裁决前待命阶段结束**」——**前半段属实、后半段已被后续指令覆盖，该推断作废**。准确状态：team-lead 已下发【紧急：暂停 V1.1 回写，勿落盘定稿】，以本文补交的 **O-10 代码实证**为由要求「保留草稿、不要报告完成、不要删、等精确回写口径，此前零改动」；**#160 已从 completed 回退为 in_progress，属「冻结态」而非「可执行态」**；V1.1 **不进入权威对账底稿口径**，仍为零改动静默待命。⇒ **本节标题「裁决回收」应理解为「裁决结论已知、落地口径未定」，不得读作「已可执行」**。
> **本节仅追加**，不改写 §0~§22 任何既有结论；零代码 / 零门禁 / 零契约点 / 零云库 / 零 DDL-DML-GRANT-POLICY / 零部署 / 零发布闸整跑 / 零 PRD 改动。遵循项目「不批量重写历史文档」口径（同 relay-cred-design 的「末尾补录章节」做法）。
> ⚠️ **优先级声明（避免权威对账底稿读到矛盾建议）**：凡 §18 清单、§21.2、§21.1 中关于 **O-10「建议档 1 本轮」**、O-1 / O-2 / O-3 / O-7 / O-9「仍须裁决」的表述，均为**裁决回收前**口径；**D-4~D-7 闭环状态以 §23.1 为准，O-10 档位与 AC 锚点口径以 §23.4 / §23.5 为准**。此声明与 §21.1「冲突处以 §21.1 为准」同体例、为更晚增量。

### 23.1 D-4~D-7 与本文开放项的闭环对照

| 裁决 | 主理人裁决结论（**D-4~D-7 本身**，不依赖 V1.1 定稿状态） | 本文对应开放项 | 状态 |
|---|---|---|---|
| **D-4** | 采用代码实证；fid 键族经 relay 落 lrDReX、顾问端 0 触达 6QA9X；「两云不互通」**不推翻**；**派单 F5 不动** | **O-9** | ✅ 闭环，与 N-01 / N-02 / §21 前置铁证一致 |
| **D-5** | 不启动 S3；`saveToFid` 去桩顺延；归户能力**全部由 relay `fid_*` 权威集合承接**；AC-G1-02 改写 | **O-1** | ✅ 主结论闭环（本文 §13.1 S3「建议不启动」被采纳）；⚠️ **「`fid_*` 权威集合」措辞引出 §23.4 冲突** |
| **D-6** | **C→A 路线**；短期方案 C（relay 服务端权威映射 + 应用层强制过滤，零 DDL、**与阶段 B 同轮**）→ 中期方案 A；claim 从硬验收前置**降为中期目标**；产品目标三条须全部保住 | **O-2** | ✅ 路线闭环（= 本文 §10.4 定稿路线 / §21 O-2）；⚠️ **「方案 C 同轮」隐含档 2，见 §23.4** |
| **D-7** | G3「完整 RLS 闭环」**仅限 `fhes_visits` 一张表**；其余 9 表归 N1 / D-2；`fhes_visits_family_read` 策略改造随 N1/D-2 | **O-3 / O-7** | ✅ 闭环，与 §21 O-3 / §22.5 / §13.1 S4 一致 |

**未被 D-4~D-7 覆盖、仍须裁决**：O-4（探针 JWT 来源，⛔ 绝不触发 OTP）、O-5（relay `server.js` 指纹 `39f4e189` / 43,287 B 变更授权）、O-6（`advisor_id` 是否严格 = `auth.uid()`、`visit_id` 是否 upsert 冲突列）、O-8（一人多家庭，D-6「成员关系多行」已部分闭环）、**O-10（档 1 vs 档 2 → 本节升级为 P0 必裁）**、O-11（N1 收紧前硬前置，relay-cred-design 已纳入其 §8.2 / §6 第 10 项 / §7 R9）、**O-12（本节新增）**。

### 23.2 fid-pm「边界澄清」采纳（**请务必带进底稿**）

1. **两类表述必须分开，不得混写**（fid-pm 明确「避免写成推翻主理人已确认事实」）：
   - ① team-lead 派单 **F5 原文**「两云不可直读；A1 本质是跨云写入」＝**已确认事实，逐字不动**（V1.1 §0 C 表已确认 §2 F5 逐字保留；本文 §19「不推翻 §1 C-01…C-12」同口径）。
   - ② 「家庭端 fid 键族经 `fhesCloud()`（**6QA9X**）落盘」＝ **PRD V1.0 自行推断的落点表述**，**不是主理人口径**。
   - ⇒ **Δ-1 的性质是「PRD 自行推断表述的事实层更正」，不是「推翻主理人已确认事实」**。本文 §20.2 Δ-1 处理建议列、§19 铁律声明与本澄清一致；**权威对账底稿须沿用此二分**，不得把 D-4 记成「推翻 C-01 / F5」。
2. **「A1 本质是跨云写入」的内涵精确化**：采纳 fid-pm 建议，表述为「**顾问端 lrDReX JWT 无法读写 6QA9X 结构化表**」，**不**写成「fid 数据需从 6QA9X 搬到 lrDReX」。本文 §20.2 Δ-1（「跨云实质是…而非…」）、§21 O-1 / §22.1（「同云权威归户 + 双云 JWT 互不识别」）与 V1.1 §0 A 表 D-4 / AC-G2-01「非跨云搬运」完全一致。
3. **C-01 适用边界推论：采纳，但标注「推论级 · 未实证 · 供主理人复核」**，不改 §1 C-01 条目、不新建 C-13、不推翻 C-01。
   - 推论内容：C-01「两云不互通」的适用边界是 **SDK 直连结构化表**（SEP-01 T2 实证「带 Origin 的 SDK 直读被拒」，坐标 `fhes-workspace.html:15785-15795` / `app.js:10489-10500`）；relay `/api/*` 是两端**共用同一 lrDReX 应用域**的 HTTP 通道（`API_BASE` 同为 `https://xunyibao-advisor-workbench.app.workbuddy.host` + `?sharecode=VKBTMFSNEY`，`fhes-workspace.html:18405-18410` / `app.js:6493-6498`），由 **relay 服务端**以 `x-wb-webapp-access-key + CLOUD_KEY` 访问 `fhes_relay_store`（`server.js:15-19, 26-34, 36-39`），**不是浏览器 SDK 直连 lrDReX 云表**，故不受 T2 的 Origin 拒绝约束。
   - **架构侧复核结论**：该推论与本文 **§22.1 写入方图谱自洽**（客户端不直连 lrDReX 任何表，全部经 relay `/api/*` 间接写），并恰好解释「G2 回写可在 relay 侧同云完成、无需真的跨云搬运」，与 D-4 / Δ-1 自洽。但保留两条限定：① 它是**推论**，本轮未做线上 Origin 对照实证，**不得写成「已实证」**；② 它**不削弱 C-01**——浏览器持 6QA9X publishableKey 仍不能凭此读写 lrDReX 结构化表，反之亦然；relay 通道可用性来自**服务端凭证与网关**，不是来自「两云互通」。
   - 建议落点：并入 §20.2 Δ-1 处理建议列，作为「双云 JWT 互不识别」的通道级注解。

### 23.3 relay-cred-design O-11 交叉证据采纳

- **采纳为其 §4.4 修正后 O-11 ②「两云同名表数据源定性」的基线引文**（该证据系其本轮 mode=read 实测 + 既有 `audit-cloud-report.md` §3.1）：

| 云 | `quick_life_results` 行数 | 策略 | GRANT |
|---|---|---|---|
| **lrDReX** | **0 行** | `qlr_all ALL using=true` | anon 全 DML GRANT |
| **6QA9X** | **4,698 行** | `qlr_owner_all`（`owner_id = auth.uid()`）**已收口** | 已收口 |

⇒ 实证「**两云不同源、勿假定同源**」，与本文 §22.3 ⚠️「6QA9X 已按 `owner_id = auth.uid()` 收口、lrDReX 仍 `ALL using=true`，两条口径不可互相套用」完全一致，**加强** O-11 必要性；也正面支持 §22.3「单列 `owner_id = auth.uid()` 会断『我的客户』且 `share_` 行恒 false / 单列 `consultant_id = auth.uid()` 会漏未绑定行」的定性。

- **新增 O-11 ④**（采纳 relay-cred-design 建议，登记为**只读取证项、不预设结论**）：定性 6QA9X 收口后 `owner_id = 'share_xxx'` 行的现状 —— ① 是否仍存在；② 是否历史遗留（收口前写入）；③ 是否被 `owner_id = auth.uid()` 的 42501 挡住；④ 是否发生过数据迁移 / 清洗。该结论**直接决定** lrDReX 目标策略能否复用 6QA9X 口径，以及本文 §22.2 B-2 主选下 `quick_life_results` 复合策略（双列 OR + 空值兜底）该怎么写。
- **边界重申**：O-11 全部为**只读取证**，本轮零 DDL / 零 GRANT / 零 POLICY / 零 DML；4 张顾问端直连表最终收紧仍是 **G3 完成后的 N1 授权轮**（§22.2 / §22.5）。
- 亦确认其三点边界（G3 闸门主选 **B-2**、枢纽 2 表 `fhes_relay_store` / `fhes_relay_events` **零重叠**、写入方图谱采纳）与本文 §20.5 / §22.1 双向一致；其「**档 2 在 `fhes_relay_store` 新增 `fid_*` collection 须排在 relay 切 `service_role` 之后**」（§8.3 / §4.1）并入本文 §20.5 顺序兼容性，成为 §23.4 路径 A 的闸门顺序。

### 23.4 ⚠️【关键 · 新发现】D-5 / D-6 验收锚点与 §21.1「档 1 本轮」不可同时成立

**问题陈述**：D-5 / D-6 的**裁决结论本身**（「归户能力由 relay `fid_*` 权威集合承接」「方案 C 与阶段 B 同轮」）与「档 1 零新增端点 / 零 relay 改动」之间存在**不可同时成立**的矛盾；**O-10（档 1 vs 档 2）未被 D-4~D-7 覆盖**。下表 V1.1 逐字引用**仅为取证快照（见本节状态护栏①），不构成对冻结草稿的背书，不得写入权威对账底稿**；结论本身不依赖 V1.1 定稿状态：

| 来源 | 逐字要点 | 隐含档位 |
|---|---|---|
| V1.1 §0 A 表 D-5 / §9 X-9 / R-01 / PG-1 / US-1 / §5.1② | 「归户能力**全部由 relay `fid_*` 权威集合承接**」 | **档 2**（独立 collection） |
| V1.1 §11 **AC-G1-02** | 「写入 `fid_*` 集合后可读回…；变异：去掉 `fid_*` 权威集合写入 / **集合无行** → FAIL」 | **档 2**（要求可枚举「集合行」） |
| V1.1 §0 A 表 D-6 / §7③ / §11 **AC-G3-03** | 「短期方案 C：**relay 服务端按 `uid→fid` 权威映射强制过滤**，零 DDL、**与阶段 B 同轮**；变异：去掉服务端强制过滤 → FAIL」 | **档 2**（方案 C 本体即 `/api/fid/*`） |
| 本文 **§10.4 方案 C** | 「跨家庭可见性由 **relay `/api/fid/*`** 按 `uid→fid` 权威映射强制过滤后返回」 | **档 2** |
| V1.1 **§12 O-1**（D-5 行） | 「通道形态按架构设计 §21 **档 1（本轮复用既有通道、零新增端点）/ 档 2（中期 `fid_*` 权威集合）**」 | **档 1 本轮** |
| V1.1 **§12 O-5** / §10「G2 依赖」/ §10「云端」 | 「**不新增端点**」「通道按架构设计 §21 档 1（复用既有通道、零新增端点）」「fid 键族经 relay 落 lrDReX **`fhes_relay_store.users`**」 | **档 1**（`users` 集合，**非** `fid_*`） |
| 本文 **§21.1 档 1** | 「relay `server.js` **零改动**」「归户轨迹落 `DB.users[uid].selfData.data['wb_fhes_fid_<fid>_visit_<visit_id>']`」「⚠️ **relay 只透传 blob，无法服务端按 fid 强制过滤** ⇒ 客户端 `fidConsentGate()` UI + `fid_audit` 留痕，**过渡期安全边界例外**」 | **档 1** |

**结论（四条）**：

1. **D-5 + D-6 联合隐含「本轮须上档 2」**：AC-G1-02 要求「`fid_*` 集合有行可读回」、AC-G3-03 要求「relay 服务端强制过滤 / 方案 C 同轮」，二者在档 1（零新增端点，relay 仅透传 `users.selfData` blob）下**均无实现载体**。方案 C 本体（§10.4）就是 `/api/fid/*` 端点，即档 2。
2. 但 V1.1 §12 O-1 / O-5 / §10 仍写「档 1 本轮 · 零新增端点 · 零 relay 改动」；fid-pm 裁决前回执亦确认「归户轨迹落兄弟键、天然幂等、零新增端点、零 relay `server.js` 改动、档 1/档 2 两档划分认同」。⇒ **V1.1 内部 §10/§12 与 §0/§9/§11 自相矛盾**。
3. **若按档 1 实现而 QA 按 AC-G1-02 / AC-G3-03 现有措辞转用例** ⇒ ① 找不到 `fid_*` 集合（数据在 `users.selfData` blob 内），AC-G1-02 **恒 FAIL**；② 无服务端过滤逻辑可「去掉」，AC-G3-03 变异手法**无法构造** ⇒ 违反 PRD §11.0「真红零假绿」判据结构，产生**假绿 / 用例不可执行**。
4. **若按档 2 实现** ⇒ 与 O-5「不新增端点」、§12 O-1「档 1 本轮」冲突；且 relay `server.js` 改动触发本文 **O-5**（指纹 `39f4e189` / 43,287 B 变更授权）与 D-1「部署另轮当轮显式授权」。

**两个可选裁决路径（须主理人拍板，本文不自行裁定）**：

| | **路径 A · 本轮上档 2** | **路径 B · 本轮维持档 1** |
|---|---|---|
| **满足** | AC-G1-02 / AC-G3-03 现有措辞**可直接用**；D-6「方案 C 同轮 + 产品目标三条全保住」**不打折**；零 DDL（`fid_*` 是既有 `fhes_relay_store` 的 KV collection，非新表） | O-5「零新增端点 / 零 relay 改动」；V1.1 §12 O-1 / O-5；fid-pm 裁决前口径；S1 最小切片（仅顾问端 `app.js` 四处 → 3 副本 + 6 处锁） |
| **代价** | ① relay `server.js` 改动 → **O-5 指纹授权** + `rebuildFrom()` / `freshDB()` 白名单扩展（**N-07 必改点**，T94 `redeems` 重启即丢的坑）；② 新增 `/api/fid/*` 端点 → 与 N1「**先切 service_role、后收紧**」顺序协同（relay-cred-design §8.3 已登记「档 2 新增 `fid_*` collection 须排在 relay 切 service_role 之后」）；③ 改动面从「仅顾问端 `app.js`」扩到「顾问端 + relay 单文件」；④ 部署仍须另轮当轮显式授权（D-1） | ① 必须回写 AC-G1-02 / AC-G3-03 锚点措辞（见 §23.5）并同步 R-01 / PG-1 / US-1 / §5.1② / X-9；② **D-6「安全边界在服务端」无法完全保住**——档 1 下按 fid 的过滤退到客户端 `fidConsentGate()` UI + `fid_audit` 留痕，`fhes_visits` 三策略 RLS 仍是权威边界，但「relay 服务端按 `uid→fid` 强制过滤」不成立 ⇒ 须主理人**明确接受「过渡期安全边界例外」或改判 D-6 三条目标之一** |
| **本文建议** | **倾向路径 A**：D-6 明文要求「方案 C 与阶段 B 同轮 + 三条产品目标全保住」，而方案 C 本体即档 2；路径 A 是唯一不打折满足裁决的实现形态 | 仅在「主理人明确接受过渡期安全边界降级 + 回写 2 条 AC + 同步 5 处措辞」时可选 |

> ⚠️ 无论选哪条，**均不影响** D-4（代码实证）、D-7（G3 范围）、§21.1「选型结论仍是 relay 代理中转」、§11.4「RLS 层为权威 / 前端不作安全边界」的定稿口径；只影响**通道实现档位**与 **2 条 AC 的锚点措辞**。
> 📌 **O-10 由「建议档 1 本轮」升级为 P0 必裁项**（并入 §18 清单，与 §21.2 同体例）；新增 **O-12**（见下）。

### 23.5 档位相关措辞备料（**非复核结论** · 应 fid-pm「裁决回收后一次性准确回写」备料请求）

> ⛔ **状态**：fid-pm 已撤回「三条 AC 锚点自洽复核」请求、V1.1 冻结为非定稿草稿。故本节**不再是对 V1.1 的复核意见**，仅为**从本文既有定稿正文（§21.1 / §11.1 / §11.4 / §10.4）摘录的备料**，供 **O-10 裁决回收后** fid-pm 一次性重回写时取用；**fid-pm 明确表示不据此改稿，架构侧亦不改 PRD、不写入权威对账底稿**。
> 以下为**路径 B（维持档 1）**下的建议措辞；**路径 A 下两条 AC 现有措辞可直接用、无需改动**。均为建议，**验收标准变更权仍在主理人**，架构师不自行替换。

**AC-G1-02 建议措辞**：
> 「归户能力由 relay 云端归户副本提供且可写可读：经 `POST /api/user/:id` 写入 `DB.users[uid].selfData.data['wb_fhes_fid_<fid>_visit_<visit_id>']` 兄弟键后，`GET /api/all` / `pullSelfCloud` 可读回、值与写入一致；`saveToFid` 去桩按 D-5 顺延、本轮不验收。」
> 变异手法改为「去掉兄弟键写入 / 返回假成功但 `GET /api/all` 读回为空」；真红改为「云端 `selfData` 无该 `fid` 键 / 读回空 → FAIL」；假绿防线保留「返回值 + 实际落盘双断言」。
> **理由**：档 1 下**不存在**独立 `fid_*` 集合，原文「集合无行」在机器上不可判定（会**恒 FAIL** 而非「变异才红」）。**同步项**：R-01 / PG-1 / US-1 / §5.1② / X-9 中「relay `fid_*` 权威集合」须改为「relay 云端归户副本（`fhes_relay_store.users.selfData` 的 `wb_fhes_fid_<fid>_*` 键族）」，否则 V1.1 §10「云端」与 AC-G1-02 仍自相矛盾。

**AC-G3-03 建议措辞**：
> 「`family_id` = 真实 `fid`；**过渡期**：`fhes_visits` 三策略 RLS 为权威安全边界（`advisor_owner` 按 `auth.uid()` 裁定、`family_read` 因 claim 降中期暂不命中），跨家庭可见性由客户端 `fidConsentGate()` UI 判定 + `fid_audit` 留痕，foreign / 未授权 fid 读返回空或 42501；**服务端按 `uid→fid` 强制过滤随档 2 补齐，本轮显式登记为「过渡期安全边界例外」**；真实 JWT 直连探针 `own` 通（不依赖 claim）。」
> 变异手法改为「去掉 `fidConsentGate()` 判定点 / `family_id:''`」；真红「foreign 或未授权 fid 被读到 / 无留痕 → FAIL」；保留「own 家庭可读正向对照 + 过滤命中留痕计数」。
> ⚠️ **产品侧须主理人确认**：D-6 明文「产品目标三条（own 通 / foreign 42501 + **安全边界在服务端** + 留痕）方案 C 须全部保住」。档 1 下 `fhes_visits` 的 RLS 确在服务端（PostgREST 层），可主张「安全边界仍在服务端」；但「relay 按 `uid→fid` 强制过滤」不成立。fid-pm 上轮已表示可接受「隔离效果达标 + **relay 服务端权威过滤** + `fid_audit` 留痕」判据——**「relay 服务端权威过滤」在档 1 下同样不成立**，须改用「**RLS 权威 + 过渡期例外登记**」口径。**这是 P0 验收标准变更，仍须主理人裁决。**

**新增 O-12**：AC-G1-02 / AC-G3-03（及 R-01 / PG-1 / US-1 / §5.1② / X-9）的锚点措辞**是否随 O-10 裁决联动回写 V1.1、由谁定稿**？
> **建议**：主理人**先裁 O-10（档位）** → 若路径 A，V1.1 现有措辞不动、仅补 O-5 relay 指纹授权；若路径 B，由 **fid-pm** 按本节一次性回写 V1.1 相应条目并同步 QA 用例，**架构侧只做复核、不改 PRD**；在裁决回收前 QA **不得**据 AC-G1-02 / AC-G3-03 现有措辞生成变异件。

### 23.6 铁律复核声明（本节）

> ✅ 本节仅追加设计文档文字；**未改任何代码 / 门禁 / 契约点 / 云库 / 部署件**；未执行任何 DDL、DML、GRANT、POLICY；未部署；未整跑发布闸；未触发 OTP 短信 / 站内通知 / 邮件外发；未消耗任何产品码；**未改动 PRD V1.0 / V1.1、N1 设计、两份 Mermaid 抽取件**。
> ✅ §23.3 的「0 行 / 4,698 行」系 **relay-cred-design 只读取证回执引文**，本文**未独立复跑**任何云端查询，亦未预设 6QA9X `share_` 行的结论。
> ✅ §23.2 的 C-01 适用边界明确标注为**推论级、未实证**，不写入 §1 取证基准表、不推翻 C-01 / F5。
> ✅ 在 **O-10 / O-12 裁决回收前**，权威对账底稿**不得**把「档 1 零新增端点」与「`fid_*` 权威集合 / relay 服务端强制过滤」**同时**写成既定事实。
> ✅ 本文仍是「权威对账底稿」的**设计输入**；工程师动码须等底稿落盘，部署须主理人另轮当轮显式授权（D-1）。

### 23.7 补记 · 路径 A 的凭证协同约束（relay-cred-design §8.5 交叉回执）

> 触发：relay-cred-design 已在其文档末尾追加 **§8.5** 标为条件分支（推荐凭证模型 / 最小 5 步 / 最高风险 / 5 步路径 / 文件绝对路径**全部不变**），并给出 4 条凭证视角辨析。**本节受 §23.6 铁律约束、同样零改动**；**仅在「路径 A · 本轮上档 2」成立时生效，路径 B 下 4 条全部零影响**；不预设 O-10 裁决、不改任何上文正文、不据 V1.1 写入底稿。

| # | relay-cred-design §8.5 辨析 | 架构侧复核 | 落点 |
|---|---|---|---|
| **1** | §4.1「先切凭证、后收紧」约束的是**收紧动作**（REVOKE / DROP / CREATE POLICY）；对「新增写入端点」真正的硬约束是 **端点生效时 relay 必须已持 `service_role` 凭证**——档 2 端点若在 S4 收紧后仍以 anon 写 `fid_*` collection 会命中 42501 ⇒ **档 2 部署生效不得早于 S2 凭证切换生效**；与 S2 合并同一次上线则天然满足 | ✅ **采纳，且据此对本文 §20.5 作限定性补记（见下）** | O-10 路径 A 上线顺序、O-5 授权范围 |
| **2** | S2 本身需改 relay 代码（引入 `RELAY_CLOUD_SERVICE_KEY` + `AUTH_MODE` 双活开关），档 2 也是 relay 代码改动；分两次＝两次权威底稿 + 两次部署授权 ⇒ 建议**合并「一次底稿、一次部署」**，但底稿须把两套改动面列全（凭证 + `/api/fid/*` 端点 + `rebuildFrom()`/`freshDB()` 白名单），防 T94 `redeems` 白名单遗漏重演 | ✅ 采纳；与本文 §13.1「一次性出底稿再动码」及 §11.1 **N-07 硬约束**一致 | 实现轮底稿改动面清单 |
| **3** | relay 指纹脱离 `39f4e189` / 43,287 B 触发其 §6-8 门禁与契约点刷新 + CDN 取证（＝本文 O-5），且须与 S5「全量收口验证」的指纹基线同步，**不可沿用旧指纹** | ✅ 采纳 | **O-5 授权范围扩容**（见下） |
| **4** | §4.1「秒级回退＝环境变量切回 `anon`」在档 2 已上线后，会把 `fid_*` collection 写入一并打回 42501（该表 anon 已无 GRANT）⇒ **回退演练必须覆盖档 2 新端点**，并把「端点回退后仍可用 / 或按预期降级」列为回退验收判据 | ✅ 采纳；补强本文 §13.3 可回滚点（原表未覆盖「新端点随凭证回退一并失效」） | §13.3 回退判据（实现轮细化） |

**⚠️ 对本文 §20.5「S1 与凭证迁移无先后硬依赖」的限定性补记**（遵守暂停指令，**不改 §20.5 正文**）：

> §20.5 原句：「本文 S1 新增 `fid_*` collection 沿用现有 `x-wb-webapp-access-key` + publishableKey(anon)（`server.js:15-19,26-34`），**零凭证改动**；N1 的 S2 才切 service_role…⇒ **S1 与凭证迁移无先后硬依赖**」。
>
> 该结论有一处**未标注的隐含前提**：S1 端点上线时 `fhes_relay_store` 的 **anon GRANT 仍在**。一旦 N1 的 S4 完成 `REVOKE anon`，任何仍以 anon 写 `fid_*` 的端点都会命中 42501（与 `fhes_visits` 线上 42501 同型）。故精确化为：
>
> **「S1 与凭证迁移无先后硬依赖」仅在『端点上线早于 S4 收紧、且当时 anon GRANT 未撤』的窗口内成立**；跨过 S4 收紧时点后，档 2 端点**必须已持 `service_role`**。与 §20.5 表述冲突时**以本补记为准**（同 §21.1 / §23 顶部优先级声明体例）。这不是推翻 §20.5，而是补齐其成立边界。

同时修正我此前给 relay-cred-design 的一句表述：原话「档 2 须排在 relay 切 `service_role` 之后」应精确为「**档 2 部署生效不得早于 S2 凭证切换生效**；与 S2 合并同一次上线即天然满足」，**而非**「必须排在收紧动作之后」——两句话作用面不同（前者约束端点凭证，后者约束 REVOKE/POLICY 动作）。

**O-5 授权范围扩容（提请主理人随 O-10 一并裁）**：原 O-5 仅问「是否允许改 `server.js`」；路径 A 下应扩为「是否允许 ① relay 代码改动（凭证 + `/api/fid/*` 端点 + `rebuildFrom()`/`freshDB()` 白名单）② 门禁 / 契约点刷新（新指纹，不可沿用 `39f4e189`）③ CDN 取证 ④ 与 S2 合并为**一次底稿 + 一次部署授权**」；部署仍按 D-1「另轮当轮显式授权」。

> 其余边界不变：档 2 若上，只落在 relay-cred-design §6-2（底稿+代码）/ §6-3（部署）前置，**不新增 N1 步**；三点边界（G3 闸门主选 B-2 / 枢纽 2 表零重叠 / 写入方图谱）不变。本节不裁定档位、不改上文正文、不据 V1.1 写入权威对账底稿。

### 23.8 补记 · 档 1「服务端无隔离判定点」的代码级铁证与产品侧影响面（fid-pm 交叉回执）

> 触发：fid-pm 两份回执（时序订正已并入本节触发段；本补记承接其 `server.js:268` + `app.js:6748-6753 / 6768 / 6772-6776` 链路闭合实证与产品侧备料）。**本节受 §23.6 铁律约束、同样零改动、末尾补录、不改上文正文、不预设 O-10 裁决、不据 V1.1 写入底稿**。

**① 架构侧独立复核（本轮只读取证，两处坐标逐字属实）**

| 坐标 | 实证内容 | 判定 |
|---|---|---|
| `fhes-relay-svc/server.js:268` | `if (method === 'GET' && url === '/api/all') { send(res, 200, DB); return; }`；`:255-266` 之前仅 `/api/health`、`/api/assess/clear`、`OPTIONS` 短路，**无鉴权中间件、无 uid/fid 参数解析、无任何过滤** | ✅ relay 对 `/api/all` 是**全量 DB 裸返** |
| `src/consultant/app.js:6748-6753` | `apiGet('/api/all').then(function(db){ var u=db&&db.users?(db.users[c.accountId]||db.users[c.phone]):null; … var nd=JSON.parse(JSON.stringify(u.selfData||{ts:0,data:{}})); nd.data[TRI_CKEY(c.accountId)]=…; apiPost('/api/user/'+c.accountId,{id:c.accountId,selfData:nd}); });` | ✅ **前端自行按 `accountId` 挑 uid**、只改目标兄弟键、回写 |
| `app.js:6768` / `:6772-6776` | 注释逐字「GET /api/all → 只改目标键 → POST，禁止整体覆盖」；`consTaskSync` 同型复刻 | ✅ 既有线上范式，非设计假设 |

**完整链路**：`server.js:268` **全量 DB 裸返（零过滤）** → 前端**自行挑 uid** → 只改目标兄弟键 → `POST /api/user/:id` 回写。⇒ 档 1 下**不仅「relay 按 `uid→fid` 强制过滤」不成立，连 uid 级裁剪也不在服务端**（由前端自觉完成）。这把本文 §21.1「`selfData` 按 uid 分片、无服务端按 fid 裁决」与 §23.5「须改用 RLS 权威 + 过渡期例外登记」**从设计论证升级为代码实证**，并印证「档 1 下『relay 服务端权威过滤』判据同样不成立」的更正（fid-pm 已确认接受）。

**② 两条必须守住、不得外推的边界（fid-pm 明确要求）**

- ① 这是**仅就 relay `server.js` + 顾问端 `app.js` 自身代码**的取证；**网关层（`x-wb-webapp-access-key` / workbuddy host）是否另有鉴权裁剪响应未实证**，与 §23.2 的 C-01 适用边界推论**同规格标注为「推论级、未实证」**，不写入 §1 取证基准表。
- ② `/api/all` 全量返回是**既有线上行为、非本轮引入的回归**；AC-G3-05 / AC-NF-01 要求活跃链路零回归 ⇒ 归属「**过渡期安全边界例外登记 + 归 N1**」，**不是本轮红线违约、不是本轮要修的项**。⚠️ **若主理人误读为「本轮须改 `/api/all`」，会直接撞 AC-G3-05 红灯**；本补记只作裁决知情材料，不构成任何改动建议。

**③ 产品侧含义（O-10 裁决必须知情，架构侧不自行裁定）**

- 档 1 下 fid 键族（`DB.users[uid].selfData`）的**跨家庭可见性隔离完全落在客户端 `fidConsentGate()` UI 判定 + `fid_audit` 留痕**，服务端无隔离判定点 ⇒ D-6 三条产品目标中「**安全边界在服务端**」对 **G1 归户数据**不成立；**`fhes_visits` 三策略 RLS 在 PostgREST 层仍成立、不打折**（G3 部分）。此区分须在底稿写清，避免把「G1 归户数据降级」误读为「整个 G3 无安全边界」。
- fid-pm 产品侧判断：仅靠客户端 UI 判定 + 留痕，严格说是「**读到了但记了日志**」，属**隔离目标降级而非达成**；若采纳路径 B，须在 PRD **§3 目标 / §8 红线显式登记「过渡期安全边界例外」及其关闭条件（随 N1 / 档 2 补齐）**，否则 §3 与 §8 不自洽。架构侧采纳此判断并转呈主理人，**不自行改 PRD、不自行降级验收标准**。

**④ 路径 A 与 D-5 不冲突（fid-pm 产品侧确认，补强 §23.4 路径 A）**

> D-5 的「**零 6 副本重建 / 零资产闸 / 零四戳**」约束针对的是**客户端真源 `publish-client-v412/fhes-workspace.html`**；**relay `server.js` 改动不触发它**。⇒ 路径 A（本轮上档 2）改 relay 单文件**与 D-5 不冲突**，且 D-6 三条目标全保住。本文 §23.4 路径 A 代价栏原写「改动面从仅顾问端 `app.js` 扩到顾问端 + relay 单文件」，此处补齐：**零 6 副本重建 / 零资产闸 / 零四戳在路径 A 下仍成立**；真正新增成本是 O-5 指纹授权、relay 部署另轮授权、N-07 白名单扩展与 S2 凭证顺序协同（§23.7）。

**⑤ 受影响位置清单（fid-pm 独立自查，与 §23.4 收敛结论一致，登记备查）**

| 档位侧 | V1.1 位置（fid-pm 逐字核过） |
|---|---|
| **隐含档 2** | `:30` D-5 变更记录、`:43/:45` AC 回写项、`:131` R-01、`:150` §5.1②、`:173` §5.3 L1、`:318` X-9、`:358` AC-G1-02、`:381` AC-G3-03、`:401` §12 O-1、`:402` §12 O-2 |
| **写死档 1** | `:329` §10 G2 依赖「档 1 复用既有通道、零新增端点」、`:331` 云端「落 `fhes_relay_store.users`」、`:332` 双云口径「档 1 本轮 / 档 2 中期」、`:405` §12 O-5「不新增端点」 |

⇒  fid-pm 的 A/B/C/D 四组自查与本文 §23.4「两条 AC 在档 1 下恒 FAIL / 变异手法不可构造 ⇒ 违反 §11.0 真红零假绿」**收敛一致**；**D-4 落点更正本身没问题**（`:331` 与 `:329` 与 §21.1 三段备料自洽），待 O-10 重写的是 **AC-G1-02 / AC-G3-03 隐含档 2 的锚点及其联动措辞**，**不是 D-4 落点口径**。

**⑥ 版本形态与 QA 闸门（fid-pm 立场，架构侧无异议，均归 team-lead 派发）**

- fid-pm 倾向**不新开 V1.2 / 勘误附录**：把冻结的 V1.1 作为待定稿草稿**直接重回写定稿、版本仍名 V1.1**、开头变更记录增补 O-10 / O-12 裁决行——与 team-lead「不先出 V1.0a，避免版本碎片化」同一逻辑，已一并请示。
- **QA 冻结令**：fid-pm 不越权直接向 QA 下冻结令（PM 不编排他人），已作为**需 team-lead 派发的风险闸门**写进上报；本文 §23.5 / O-12 已回报 team-lead，两边应对齐。架构侧同样**不直接向 QA 下令**。
- 备料状态：路径 A 需同步回写 V1.1 §10 三行（`:329/:331/:332`）、§12 O-1（`:401`）、§12 O-5（`:405`）、§13 变更记录（`:414`）为「本轮即档 2」；路径 B 需联动 R-01 / PG-1 / US-1 / §5.1② / X-9 共 5 处「`fid_*` 权威集合」→「relay 云端归户副本（`selfData` 的 `wb_fhes_fid_<fid>_*` 键族）」，以及 §5.3 L1 / §7③ / §12 O-2 的方案 C 表述 →「RLS 权威 + 过渡期例外登记」。**均为 O-10 裁决后由 fid-pm 一次性落笔，架构侧不改 PRD。**

> ⛔ 本节所有 V1.1 坐标引用**同为取证快照**（见 §23 顶部状态护栏①），不构成对冻结草稿的背书、不得写入权威对账底稿。

---

*文档结束 · XYG-FW-STAGEB-ARCH V1.0 · 2026-11-11（含 §21 / §22 / §23 补充章节；§23.7 凭证协同、§23.8 链路实证与产品侧影响面补记）· 询健康之道，祐生命之光*
