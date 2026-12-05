# 角色登录与资质识别 V5.0.7 · 施工口径冻结 v2（对齐 PRD 定稿）

> ⚠️ **历史口径 · 已被 V5.0.41 追认（2026-11-17）**：本文件记录 V5.0.7 当时状态，保留作历史留档，**不作现状依据**。现行口径以 `docs/FHES_产品码与角色码模块_文档升版追认声明_V5.0.41_V1.0.md` 及 V5.0.41 真码为准：本文 §3.2 真值表「30 天保鲜」已废止改统一 300s、§10 R-2 同步废止；表 A 绑定免码放行已取消（须先 redeem 写表 B）；客户端写表 B 仍保留（整表读改写 + 跨设备稳定键）。

> 依据：`docs/PRD_角色登录与资质识别_V5.0.7.md`（642 行，AC-01~AC-41，R1–R6 已裁定）
> 关系：**本文件逐条覆盖** `docs/DESIGN_角色登录与资质识别_V5.0.7.md`（下称"设计 v1"）中与 PRD 冲突的章节。冲突时**以本文件为准**，其次 PRD，最后设计 v1。
> 产生原因：设计 v1 成稿于 PRD 定稿之前，在 **表名 / 函数契约 / 落地方式 / 本地键 / TTL** 五处与 PRD 分叉；且 PRD 自身存在 6 处内部矛盾（见 §7），本文件给出**可实现裁定**。

---

## §1 命名冻结（覆盖设计 v1 §2.2 全部函数名与 §2.5）

| 概念 | 冻结名 | 与设计 v1 的差异 |
|---|---|---|
| 码域内存镜像 | `ROLE_GRANT_MEM` | 字段改为 PRD §4.4 结构（见 §3） |
| 唯一码域判定 | `roleGrantOf(role)`，`role ∈ 'personal'\|'family'\|'entrepreneur'\|'advisor'` | ✅ 一致（新增 `'personal'` 恒 true） |
| 拉取 | `roleGrantPull(force)` | ✅ 一致 |
| 兑换 | `roleCodeRedeem(rawRole, rawCode)` | ✅ 一致 |
| 码规范化 / 格式校验 | `roleCodeNorm(s)` / `roleCodeFormatOk(code)` | ✅ 一致，**正则改 PRD 版**（见 §5） |
| L2/L3 可见 | `canShowLevel('L2'\|'L3')`（既有函数，读取侧取并集） | ✅ 一致 |
| L4 可见 | `canShowSvc()`（既有函数） | ✅ 一致 |
| 首登弹窗/提交 | `openRolePickModal(force)` / `rolePickSave()` | ✅ |
| 码弹窗/提交 | `openRoleCodeModal(role)` / `roleCodeSubmit()` | ✅ |
| 切换条/切角色 | `renderRoleSwitchBar()` / `roleSwitchTo(role)` | ✅ |
| 授权状态卡 | `renderRoleGrantPanel()` | ⚠️ 取代 `roleIntentCardHtml()` 的展示位（设计 v1 只说"新增"，实际是**替换**） |
| 收回提示 | `roleRevokeNotice()` | ✅ |
| 登出清理 | `roleLogoutCleanup()` | ✅ |
| 导航属性 | `data-role` | ⚠️ 设计 v1 用 `data-role` 但改法是"追加分支"；PRD 要求**主遍历 `[data-role]`**，见 §6 |
| 本地键（**四个，不多不少**） | `fhes_role_pick_<uid>` / `fhes_role_landing_<uid>` / `fhes_role_cache_<uid>` / `fhes_role_rev_seen_<uid>` | ⚠️ 设计 v1 原本四个；team-lead 首轮裁为三个后**又裁定恢复第四个**（"同族一致比少数服从多数重要"）→ 四个键**统一不带 `wb_fhes_` 前缀、统一不进 B6 同步域** |

**⛔ 明令禁止的平行函数**（PRD §2.5 硬约束）：`roleVisible(L)` / `canRoleSvc()` / `canShowRole()` 一律**不得**出现。
> 注：`pm-v507` 的消息里提到"对外只暴露 `roleVisible` 与 `canRoleSvc`"——与 PRD §2.5 正文相反，**以 PRD 正文为准**（已回报）。

**⛔ 设计 v1 中作废的函数**：`roleGrantPost`（客户端不再写授予表）、`roleLevelUnion`、`roleMirrorApply`（逻辑并入 `roleGrantPull`）、`renderRoleWorkspace`（不新增专属页）、`rolePickDone`/`saveRolePick`（并入 `rolePickSave` + `fhes_role_pick_<uid>` 读写）。

---

## §2 云端两表（覆盖设计 v1 §1.2/§1.3/§1.4）

### 2.1 表 A `fhes_role_codes`（码表，⚠️ 仅顾问端写，客户端 GET 只读）

```json
{ "id":"fhes_role_codes", "kind":"role_codes", "ver":<单调+1>, "at":<ts>,
  "map": { "H-FAM-01": {
    "code":"H-FAM-01", "role":"family|entrepreneur|advisor",
    "status":"active|disabled|exhausted",
    "boundUid":"<uid>|''", "boundPhone":"<11位>|''",
    "issuedAt":<ts>, "issuedBy":"<顾问名/工号>",
    "validTo":<ts>|0, "maxUses":<int>, "usedCount":<int>, "note":"≤80字"
  } } }
```

| 约束 | 内容 |
|---|---|
| `status` 取值 | **共 4 值**：`active` / `disabled` / `exhausted` / **`revoked`**。⛔ 仍**无** `'expired'`（派生，见下行） |
| `revoked` | **终态不可逆**，附带 `revokedAt` / `revokedBy` 两个审计字段。**这是「收回」的唯一写入面**（见 §3.4）——顾问端已按此实现（`fhes-consultant-platform.html` L5506–L5519） |
| `disabled` vs `revoked` | `disabled` 可恢复为 `active`（临时停用）；`revoked` 不可恢复（收回，须重新发码） |
| `expired` | **派生态**：`validTo>0 && now>validTo`。两侧（客户端/顾问端）必须用同一派生式，绝不落库 |
| `boundUid`/`boundPhone` | **至少一项非空**，发放时必填。这是"一人一码"的唯一锚 |
| `maxUses`/`usedCount` | **纯审计字段**，客户端不得据其授予角色，只做纵深防御（§5-E14） |
| `map` 规模 | ≤ 500 码 |

### 2.2 表 B `fhes_role_grants`（授予表，⚠️ 顾问端不写；**客户端当前在写，待裁定**，见 §3.4.3）

```json
{ "id":"fhes_role_grants", "kind":"role_grants", "ver":<单调+1>, "at":<ts>,
  "map": { "<uid>": {
    "family":{ "state":"granted|revoked", "code":"H-FAM-01", "at":<ts>, "by":"<顾问>", "note":"" },
    "entrepreneur":{ ... }, "advisor":{ ... }
  } } }
```

| 约束 | 内容 |
|---|---|
| `state` 取值 | `granted` / `revoked`；`revoked` 为**终态不可逆** |
| 并行持有 | `map[uid]` 下三角色各自独立一条 ⇒ 天然支持并行、天然支持"只收回一个" |
| 留档 | 同一码字符串**不得**复用于另一绑定对象 |
| **V5.0.7 写者** | 顾问端：**零**（`fhes-consultant-platform.html` L5107 明确不写）。客户端：**当前实现仍在写**（L10680 `roleGrantPost`），与 PRD 零写冲突 → **按 §3.4.3 出路 A 删除**。放行判定**不依赖**本表（表 A 为唯一权威，L10575–L10579 前置否决），故删写不影响"收回即关" |

### 2.3 ⛔ 客户端零写入（覆盖设计 v1 §1.5 的"客户端自兑写授予"）

| 写者 | 表 |
|---|---|
| 顾问端 | **仅表 A**（发码 / 停用 / 恢复 / 置用尽 / 收回全部落在表 A 的 `status` 与 `ver`） |
| 客户端 | **只 GET `/api/all`**，不 POST 任何 `fhes_role_*` 键 —— **`fhes_role_grants` 同样禁止 POST**（⚠️ 当前实现违反此条，L10680，按 §3.4.3-A 删除） |

**门禁**：客户端全文不得出现 `apiPost('/api/submit/fhes_role_codes'`。
> ⚠️ PRD §2.5 L165 的断言字面写成了 `fhes_role_codess`（**双 s 笔误**），照抄会得到一条永远为真的假绿断言。请 QA 用正确单数拼写，见 `_GATE_DEBT.md` D-05。

---

## §3 `ROLE_GRANT_MEM` 结构与 `roleGrantOf` 判定算法（★本节为最关键裁定）

### 3.1 结构（字段名**维持** `sessionOk`/`lastPullOk`，⛔ 不得改名）

```js
var ROLE_GRANT_TTL = 300000;   // 四角色统一 300 s（主理人 2026-10-29 二次裁定：收回时效优先于离线体验）
var ROLE_GRANT_MEM = {
  sessionOk:false,             // 本会话是否曾成功拉取一次：只升不降，随进程重置；★ 参与放行
  lastPullOk:false,            // 最近一次拉取是否成功：**仅 UI**，⛔ 不参与放行
  fetchedAt:0,                 // 上次成功拉取时刻（TTL 判定用）
  why:'',                      // 'offline'|'stale'|'err'|''
  roles:{ personal:true, family:false, entrepreneur:false, advisor:false },
  byCode:{}                    // {role: code}，仅 UI 展示
};
```

| 字段强制约束 | 内容 |
|---|---|
| 零持久化 | ⛔ 不得写 localStorage / sessionStorage / indexedDB / document.cookie。刷新即失效 |
| ⛔ **禁止改名** | **不得**改成 `confirmed`/`checkedAt`。`SVC_GRANT_MEM.confirmed` 的语义是「云端已确认授权结果」，与这里「本会话拉取成功过」**不同义却同名**，维护者极易把「拉取成功」误读为「授权仍有效」，从而在码被收回时仍认为通过 → 重新打开收回失效的洞（详见 §3.4.4 留痕） |
| `sessionOk` | 只由 `roleGrantPull` **成功**置 `true`；**失败不得回置 `false`**（"只升不降"），否则一次网络抖动就把已确认用户踢下线 |
| `lastPullOk` | 只供 UI 展示"最近一次同步状态"，⛔ 任何 `granted` 判定都不得读它 |
| `roles` | 唯一被 `roleGrantOf` 消费的字段 |
| 测试可见性 | `window.__roleCodeMem()` 暴露**只读快照**，⛔ 不暴露写入口（AC 前缀约定） |

### 3.2 `roleGrantOf(role)` 判定算法（**主理人定稿六步，顺序即优先级，⛔ 不得调整**）

前置于判定主体的四道门（沿用，不改语义）：

```
A. role==='personal'                       → {granted:true, why:'ok', hadCode:false}
B. !curUser().id                           → {granted:false, why:'nouid', hadCode:false}
C. MEM.sessionOk!==true                    → {granted:false, why:'offline', hadCode:false}
D. now-MEM.fetchedAt > ROLE_GRANT_TTL      → {granted:false, why:'stale', hadCode:false}
```

**判定主体（六步，定稿）：**

```
1. 无表B记录 且 无表A绑定命中                        ⇒ {granted:false, why:'none', hadCode:false}
2. 表B[uid].code 指向的 表A[code] 存在 且 status!=='active'
                                                     ⇒ {granted:false, why:'revoked', hadCode:B.code}
   ★ 这一步必须在任何 granted 判定之前，且对表B 已授予用户同样生效
3. 表B[uid].state==='revoked'                        ⇒ {granted:false, why:'revoked', hadCode:B.code}
4. 表B[uid].state==='granted'
   且 其 code 在表A 中 status==='active' ∧ 未过期 ∧ 次数未用尽
                                                     ⇒ {granted:true, why:'ok', code:B.code}
5. 表A 绑定命中（无表B记录时）：role 匹配 ∧ status==='active' ∧ 未过期 ∧ 次数未用尽
   ∧ (boundUid===uid ∨ boundPhone===本人手机)        ⇒ {granted:true, why:'ok', code:A.code}
6. 其余                                              ⇒ {granted:false, why:'none', hadCode:false}
```

> **核心原则（一句话）**：**表 A 的 `status` 是一票否决权，位阶高于表 B 的 `state`。** 码表是收回的唯一手段，任何路径都不能绕过它。
> **为什么必须定这个序**：顾问端收回动的是表 A 的 `status`；若第 4 步的 `granted` 能在表 A 之外独立放行，收回后用户会在第 4 步直接通过、永远走不到表 A 检查 ⇒ 收回失效。这正是「收回后 L4 仍放行」那个洞的变体。
> **补充（不改变授予结论）**：若表 B 记录指向的码在表 A 中**已不存在**，第 2 步不命中、第 4 步也不命中 ⇒ 落空到第 6 步 `why:'none'`；实现若按"无码即收回"返回 `why:'revoked'` 亦可，⛔ 但一律不得返回 `granted:true`。

**为什么这样能同时满足三条**：

| AC | 满足方式 |
|---|---|
| AC-05/06/07（兑换即时生效） | 顾问端发放时就把 `boundUid`/`boundPhone` 写死 ⇒ 客户端只看表 A 即可解锁，**无需任何写** |
| AC-20（无记录 ≠ 通过） | 表 A 无命中且表 B 无记录 ⇒ `why:'none'`，`granted:false` |
| AC-22 / AC-31 / AC-32（收回即关） | 顾问端把表 A 该码 `status` 改为 `revoked`（终态） ⇒ 第 7 步 `status==='active'` 不成立 ⇒ 落空；表 B 在 V5.0.7 为空表，第 5/6 步均不命中。表 B 的 `revoked` 位保留为**纵深防御**：将来若启用写入，第 5 步优于一切 |
| AC-33（两域独立） | 码域走本函数，数据门槛走 `fhesLevelState()`，互不写对方 |
| E10/E11（L4 双通道 OR） | `canShowSvc() = 既有 SVC 镜像 || roleGrantOf('advisor').granted` |

**`hadCode` 语义**：`true` 表示"这个人曾经/现在有码凭据"（表 A 命中或表 B 有记录），供 `renderRoleGrantPanel` 区分"从未发放"与"曾发放但已收回"。⛔ 与 `granted` 严格正交，不得用 `granted` 表达"曾有"。

### 3.3 TTL 300 s 下的体验兜底（必做，否则用户 5 分钟掉级）

`roleGrantPull` 的**必触发点**（PRD §4.4 五处，全部要接）：
1. `enterApp()` 内（`force=true`）
2. 进入「我的 → 角色与授权」
3. `roleCodeRedeem()` 内部先 `roleGrantPull(true)`
4. **`visibilitychange` 且距上次 > TTL**
5. 「立即重试」按钮

**另加一条（建议，不改 PRD）**：`renderMine()` 已有 `svcGrantPull()` 首行范式，`roleGrantPull(false)` 挂在同一处（受 TTL 与 `_pmAllCache` 5 s 去抖双重约束），使长会话用户在工作台停留时自动续期。

---

## §3.4 ★★「收回」的唯一真相源，与一条差点复现缺陷一的事故链（2026-10-29 追加，基于已落地代码逐行复核）

### 3.4.1 事实（两侧真源实测，非推演）

| 侧 | 行 | 事实 |
|---|---|---|
| 顾问端 | L5107 注释 | 「⛔ 顾问端不写 `fhes_role_grants`（写方属客户端，避免双写冲突）；收回动作只改 `fhes_role_codes` 的 `status`」 |
| 顾问端 | L5506–L5519 `roleCodesStatusChange` | 收回 = 表 A `status='revoked'` + `revokedAt`/`revokedBy`，且 `revoked` 为终态不可逆（L5512） |
| 客户端 | `roleGrantPost` L10647–L10687（POST 在 **L10680**）；`roleGrantOf` 的表 A 前置否决在 **L10575–L10579** | 兑换时**写表 B** `state:'granted'` 并 `apiPost('/api/submit/fhes_role_grants', …)`；但判定前先查表 A `status`，非 active 即收回 |

### 3.4.2 事故链（**已被客户端 L10575–L10579 阻断**，此段保留为回归靶标）

```
兑换 → 客户端写 表B[uid] = {state:'granted', code:'H-FAM-01'}
顾问端收回 → 只改 表A['H-FAM-01'].status = 'revoked'   （表B 原封不动）
客户端下次 pull → 若第6步直接判 B.state==='granted' 就放行 ⇒ 收回被短路，永久放行
```

**实测：客户端已加前置否决，本条不成立**。`roleGrantOf` L10575–L10579 在「表 B 判定」之前先查表 A：

```js
// 2 ★ 最高否决位：表A 的 status 非 active ⇒ 一律收回，对表B 已授予用户同样生效
if(g&&g.code){ var gc=codes[g.code];
  if(gc&&gc.status!=='active')return {granted:false,why:'revoked',code:'',at:0,hadCode:(g.code||'')}; }
```

且 L10583–L10588 要求表 B 的 `granted` 必须过 `roleCodeUsable()`（`status==='active'` ∧ 未过期 ∧ 未用尽）；L10585 连「表 A 里已找不到该码」也判 `revoked`。**这条链现在是安全的**，team-lead 首轮指出的缺陷一没有在数据面重演。

> ⛔ 但它是**一行之差**的安全：任何人把 L10575–L10579 删掉、或把 L10583 的 `roleCodeUsable` 前置条件去掉，收回立刻失效。故 **G-39 必须保留为回归靶标**，即使当前为绿。

### 3.4.3 剩余的真问题：表 B 的唯一写者是客户端（与 PRD 冲突，待裁定）

| 侧 | 事实 |
|---|---|
| 客户端 | `roleGrantPost`（L10647–L10687）兑换时 `apiPost('/api/submit/fhes_role_grants', …)`（L10680），随后 `roleGrantConfirm` 反复强拉直到镜像出现该授予（L10689–） |
| 顾问端 | 明确不写表 B（L5107），且「使用记录」卡**只读表 B**（`roleCodesGrantRows(d.grants)`，L5202 / L5404） |
| 冲突 | ① 违反 PRD §2.5/§4.5「客户端零写」与 G-33；② 但删掉写侧，「使用记录」卡就没有数据源 |

**两条出路（默认走 A，需主理人一句话）**：

- **A（默认，推荐）**：客户端**彻底删除** `roleGrantPost` / `roleGrantConfirm` 的写与写后确认；「使用记录」改由**表 A 派生**——表 A 每条码已有 `boundUid` / `boundPhone` / `usedCount` / `issuedAt` / `status`，足以渲染"谁在用哪个码、何时发、是否收回"，**零新增字段**。代价：顾问端 `roleCodesGrantRows` 改成遍历 `d.codes`（约 15 行），需重开 #99 一次。
- **B（最小改动）**：保留客户端写表 B，把 PRD「零写」**显式降级为"零写放行凭据"**（因放行已完全锚在表 A，表 B 仅作使用流水）。代价：G-33 要改成"不含 `fhes_role_codes` 的 POST"（放行已不受影响），并在 PRD 偏差台账登记一条；**风险**是表 B 的 `ver` 由客户端单方递增，将来顾问端若要写表 B 会产生版本仲裁冲突。

→ **选定前，工程师按 A 施工**（A 不会产生返工：删代码比加代码安全，且 A 是 PRD 原文）。

> 副作用（可接受）：表 B 空 ⇒ `why` 永远不会是 `'revoked'`，收回后表现为 `why:'none'`。若需 UI 区分「从未发放」与「曾收回」，用 `fhes_role_cache_<uid>` 里的 `revSeen`（第 4 键）记录"曾命中过但当前落空"的 code，**不得**为此回写云端。

> 门禁：**G-39**（新增）——构造「表 A 该码 `status='revoked'`、表 B 该 uid 该角色 `state='granted'`」的镜像，断言 `roleGrantOf(role).granted === false`。这条专打 §3.4.2 的短路，且**在表 B 为空时也必须能跑**（用 `__roleCodeMem()` 注入只读快照的测试入口或直接构造 MEM，不得引入生产写入口）。

---

## §4 落地方式（覆盖设计 v1 §2.1 [B]/[E] 与 §2.2 #16、#10）

### 4.1 ⛔ 不新增子页签、不新增 tab、不新增路由

设计 v1 的 `#homeSubRole` 容器 + `HOME_SUB_MAP.role='homeSubRole'` + `HOME_SUB_ALIAS.workspace` + `renderRoleWorkspace()` **全部作废**（PRD §8.1-b R1 裁定：维持页内定位，独立页"客户价值增量为零"且会打断五副本同步链）。

**事实依据（实测）**：三个工作台由 `renderMine()` 在 **L4189–L4216** 依次插到「我的」页 `#mineFamily` 之后，是同一 `dashboard` tab 内的三个 div：`#l2Workbench`(L4194) / `#l3Workbench`(L4204) / `#svcWorkbench`(L4214)。`switchTab()` 只有 4 个 tab。

### 4.2 `roleSwitchTo(role)` 标准实现序列（PRD §8.1 逐字）

```js
function roleSwitchTo(role){
  var map={family:'l2Workbench',entrepreneur:'l3Workbench',advisor:'svcWorkbench'};
  var anchor=map[role]||'l2Workbench';
  try{ switchTab('dashboard'); }catch(e){}          // 既有，幂等
  try{ switchHomeSub('mine'); }catch(e){}           // 既有，幂等
  try{ renderMine(); }catch(e){}                    // 触发三工作台 outerHTML 替换
  var el=null; try{ el=document.getElementById(anchor); }catch(e){}
  if(el&&el.scrollIntoView){ try{ el.scrollIntoView({block:'start',behavior:'smooth'}); }catch(e){} }
  saveRoleLanding({tab:'dashboard',sub:'mine',anchor:anchor,role:role,at:Date.now()});
  try{ showToast('已切换到'+roleLabel(role)+'工作台'); }catch(e){}
}
```

### 4.3 三条可观测结果（PRD §8.1-b O1/O2/O3，QA 必按此实现）

| 量 | 判定 | 通过条件 |
|---|---|---|
| O1 | `document.getElementById(anchor)` | 非 `null` 且 `offsetHeight > 0` |
| O2 | `getBoundingClientRect()` | `top >= -8 && top <= innerHeight*0.5` |
| O3 | `window.scrollY` | `> 0` 且与 O2 一致；**例外**：`role` 对应锚点是页面内最靠前元素时（L2 且无 L3/L4），降级为 `>= 0` |

> ⛔ O3 不得直接删除（否则 L4 定位失效无法被发现）；必须显式写"最靠前元素"分支。

### 4.4 记住上次页（PRD §8.2）

- 键 `fhes_role_landing_<uid>`，结构 `{tab:'dashboard', sub:'mine', anchor:'l2Workbench', role:'L2', at:<ts>}`
- 写入：`switchTab()`/`switchHomeSub()` 成功后 + `scrollIntoView` 完成后补写 `anchor`
- 恢复优先级（R6）：① `at` 在 24h 内 **且** 该 `anchor` 对应角色当前仍可见 → 跳它 ② 否则 → §8.1 角色默认锚点，多角色取 **`L4 > L3 > L2`** ③ L1 → `dashboard/main`
- 失效清理：`anchor` 不可见 → 静默降级 + **清除该 `anchor` 字段**（AC-26）

### 4.5 切换条（PRD §8.3）

| 项 | 要求 |
|---|---|
| 位置 | `homeSubNav`（HTML L443）**正上方**，宽 100%，高度 ≤ 44px |
| 渲染条件 | 持有 **≥2** 个角色才显示；仅 1 个不显示；L1-only 不显示（AC-24：`#roleSwitchBar` 不存在） |
| 文案 | 收起「当前角色：家庭健康主理人 ▾」；展开列全部持有角色，当前项带 `✓` |
| 禁止 | ⛔ 不列未持有角色为可点击项 |
| 声明 | 展开面板底部一行「角色由企业线下核实后授权，仅用于角色解锁」 |

---

## §5 异常流对照表（PRD §5 E1–E14 ↔ 本设计实现点）

| 编号 | 场景 | 客户端实现点 | 判定顺序位置 |
|---|---|---|---|
| E1 | 码不存在 | `roleCodeRedeem` 表 A 查无 | 校验第 1 步（不泄露码表信息） |
| E2 | 前缀与角色不符 | `roleCodeFormatOk` 解析出前缀后立即比对（**不联网**） | 校验第 0 步 |
| E3 | 格式非法 | `^H-(FAM\|BIZ\|SVC)-[A-Z0-9]{1,12}$`（**PRD 版，覆盖设计 v1 的 `^[A-Z]{1,3}-[A-Z]{2,6}-\d{2,3}$`**） | 校验第 0 步 |
| E4 | 已绑定他人 | `boundUid!==uid && boundPhone!==本人手机` | 校验第 4 步 |
| E5 | 码不可用（**四变体独立文案**） | `disabled` / `revoked`(见表B否决) / `expired`(派生) / `exhausted` | 各自独立分支，⛔ 不得合并为一句 |
| E6 | 离线/不可达 | `!navigator.onLine \|\| !cloudReady()` 或 5 s 超时或返回 null | `confirmed=false` → `why:'offline'/'timeout'` |
| E7 | 结构异常 | 无 `fhes_role_codes.map` 或类型不符 | `confirmed=true` 但全 `why:'err'`；⛔ 不得"无记录=通过" |
| E8 | 重复同码 | `roles[role]===true && byCode[role]===code` | 幂等 `ok_idempotent` |
| E9 | 连续失败风控 | 24h 内 fail ≥5 | 本地冷却 10 min，`fhes_role_pick_<uid>.failAt`（**不新增第 4 键**） |
| E10 | 码通过但 SVC 已收回 | OR 语义 | `canShowSvc()=true`，无提示 |
| E11 | SVC 授权但码已收回 | OR 语义 | `canShowSvc()=true`；卡片显示「码已收回 · 顾问授权有效」 |
| E12 | 校验中重复提交 | 按钮 disabled + 丢弃 | `roleCodeSubmit` 入口布尔锁 |
| E13 | 切账号 | `roleLogoutCleanup()` 清零 `ROLE_GRANT_MEM` | `doLogout` L1348 前插入 |
| E14 | 计数疑似超限（**纵深防御**） | `maxUses>0 && usedCount>=maxUses` 且 `status==='active'` → 拒绝 | 注释必须写明「纵深防御·非权威判定」全文（PRD §4.3 逐字） |

**E5 的四个文案**（逐字，AC-13~16 断言）：
- `disabled` → 「该角色授权已停用，请联系企业恢复」
- `revoked` → 「该角色授权已收回」
- `expired` → 「该角色授权已到期，请联系企业续发」
- `exhausted` → 「该角色授权可用次数已用完」

---

## §6 既有函数改法（覆盖设计 v1 §3.3，对齐 PRD §6.3 六个行号）

| 行号 | 函数 | 改法 | 与设计 v1 差异 |
|---|---|---|---|
| **L10111–10117** | `recomputeUnlock()` | **一字不改**（含 `s.L4=canShowSvc(); saveFhesLevel(s);`）。`s.L4` 语义降级为"最近一次镜像结果"，**不参与判定** | ⚠️ 设计 v1 也说不改，此处强调**含 L10115–10116 原样**（PRD H2） |
| **L10119** | `canShowLevel(L)` | `if(L==='L4')return false;` **保持**；`'L2'` → `!!s.L2 \|\| !!(s.manual&&s.manual.L2) \|\| roleGrantOf('family').granted`；`'L3'` → 同构 `entrepreneur`；未知 L → `false` | ✅ 一致 |
| **L10207** | `curLevel()` | `canShowSvc()?'L4':canShowLevel('L3')?'L3':canShowLevel('L2')?'L2':'L1'` | ✅ 一致 |
| **L10215** | `applyNavVisibility()` | **主遍历 `[data-role]`**（`role∈personal/family/entrepreneur/advisor/SVC`）；`personal`→`canShowLevel` 恒 true；`SVC`→`canShowSvc()`；其余→`canShowLevel(角色映射)`；**存量 `data-level` 保留兼容但本轮不再新增** | ⚠️ 设计 v1 只"追加 data-role 分支"，PRD 要求主遍历 |
| **L10269** | `renderSvcConsole()` | 保持 `canShowSvc()` 自门禁，无需改名 | ✅ |
| **L10381/10384** | `renderL2FamilyWorkbench()` | **新增自门禁** `if(!canShowLevel('L2'))return '';`（替换现 L10384 的 `if(!fhesLevelState().L2)return '';`） | ⚠️ 设计 v1 只说"改门禁表达式"，PRD 明确"现在无自门禁/靠外层"→ 实为**修正** |
| **L10514** | `renderL3EntrepreneurWorkbench()` | 已用 `canShowLevel('L3')`，✅ 不改 | ✅ |

**`data-role` 取值映射（冻结）**

| `data-role` | 判定 |
|---|---|
| `personal` | 恒 `true`（L1 免核验） |
| `family` | `canShowLevel('L2')` |
| `entrepreneur` | `canShowLevel('L3')` |
| `advisor` | `canShowLevel('L3')` 或 `canShowSvc()`（L4 台入口） |
| `SVC` | `canShowSvc()`（L4 专属标识，`SVC_*` 铁律） |

---

## §7 PRD 内部矛盾清单（需 PM/主理人一句话裁定；本文件已给默认裁定）

| # | 矛盾点 | 冲突两处 | **本文件默认裁定** |
|---|---|---|---|
| **X-1** | 「收回」作用在哪张表 | §4.1「码表**没有** `revoked`；收回不作用在码上」 vs §5 E5 把 `revoked` 列为**码**状态、E11 说"持码已收回" | 按 §4.1：`revoked` 只存在于**表 B**。E5 的 `revoked` 变体 = **表 B 否决**（实现见 §3.2 第 5 步） |
| **X-2** | 码状态词表 `active` vs `issued` | §4.1/§4.3 用 `active`；AC-05/AC-15 用 `issued` | 统一 `active`；`issued` 视为同义历史笔误 |
| **X-3** | 收款方：兑换是否需要「请求键」 | §4.3「客户端只写 `fhes_role_codes` 之外的独立请求键」 vs §2.5「客户端不得 POST `fhes_role_codes`」+ §4.3「无独立使用日志表」 | **本期不实现请求键**。理由：§3.2 算法下兑换是纯读操作，无需请求；多一个可写域 = 多一个后门面 |
| **X-4** | 「使用记录」由谁写 | §8.4 页2「该键由客户端写」 vs §2.3「客户端零写」+ §4.3「不新建第三张表」 | 页 2 = **发放与授予台账**（读表 A 的 `boundPhone`/`usedCount`/`note` + 表 B 的 `code`/`at`/`by`/`state`），**无客户端写入** |
| **X-5** | 首登标记载体 | §3.1 A2/A4a/A5「写 `evStore().roleIntent` / `roleGateSkipAt`」 vs §7.1「⛔ 不再往 `evStore()` 加字段，标记载体 = `fhes_role_pick_<uid>`」 | 按 §7.1（带 ⛔ 的硬约束优先）。AC-02/04 里的 `evStore().roleIntent` / `roleGateSkipAt` 断言需改为读 `fhes_role_pick_<uid>` |
| **X-6** | AC-27① 「`canShowLevel(` 调用点 = 1（仅定义处）」 | 若为 1，则 `applyNavVisibility`/`renderL3` 都无法调用 → 功能不成立 | 改为「= 既有基线数 + 0（**不新增调用点**）」。当前基线实测：定义 1 处 + 调用 4 处（L10215 / L10269? 无 / L10384 待改 / L10514 / L10210 `roleSkuAllowed` 间接）。QA 以改前快照计数为准 |
| **X-7** | PM 口头口径 vs PRD 正文 | 消息："只暴露 `roleVisible`/`canRoleSvc`；唯一新键 `fhes_last_page_<uid>`；表名 `fhes_role_code`/`fhes_role_code_use`；首登复用 `evStore`；页2 客户端可写" | **一律以 PRD 正文为准**（§2.5 禁平行函数、三键、`fhes_role_codes`/`fhes_role_grants`、`fhes_role_pick_<uid>`）。已回报 PM/主理人 |

---

## §8 顾问端视图（覆盖设计 v1 §5）

PRD §8.4 与设计 v1 的差异**全部按 PRD**：

| 维度 | 设计 v1 | **冻结（PRD §8.4）** |
|---|---|---|
| NAV id | `rolecodes` | **`rolecode`** |
| 归组 | 「产品与系统」 | **「客户与评估」** → `{g:'客户与评估',ids:['clients','basecond','stageguide','journey','assess','rolecode']}` |
| 页面结构 | 单页四卡 | **合并页双 Tab**：`MERGED.rolecode={tabs:[['codes','码发放与状态'],['uselog','使用记录']],def:'codes'}` |
| 容器 | `page-rolecodes` | `<div class="page" id="page-rolecode"><div class="mg-bar" id="mgbar-rolecode"></div><div class="page" id="page-codes"></div><div class="page" id="page-uselog"></div></div>` |
| 权限 | `rolecodes:1` | **`rolecode:1`**，仍须插在 `PAGE_PERM` 的 `basecond:0` **之前**（`_smoke_v39123_basecond.js:96` 正则约束） |
| 随机码生成器 | 有 | **本期不做**（PRD §11 明确排除）；码值手填 |
| L4 发码 | 无特殊 | **强制顶部提示「L4 须完成资质线下核实并经双人复核后方可发放」+ 「已核实」复选框，未勾选禁用提交** |

**⚠️ 已发生的偏离（eng-cons-v507 已写入真源，需回退）**：顾问端真源当前已出现
`<div class="page" id="page-rolecodes"></div>`（L539）与 `NAV_GROUPS` 的 `'rolecodes'`（L1176）。
按 §8 需改为 `rolecode` + 移入「客户与评估」组 + 换成合并页双 Tab 结构。
> 附带好处：移出「产品与系统」组后，`_smoke_v3990_ui.js:131` 的精确串断言**不会再被本次改动多破坏一条**（该项 V5.0.6 已红，见 `_GATE_DEBT.md` D-01）。

**`MERGED.rolecode` 追加位置**：`var MERGED={`（顾问端 L1174 附近）内，`rulesalgo:{...}` 之后。
**`switchPage` 分发**：`MERGED[id]` 分支已由 `if(MERGED[id])renderMerged(id);` 通用处理（L1425），**无需新增 else-if**；只需在 `mgRenderSub(id)`（L1192 附近）追加两行 `else if(id==='codes')renderRoleCodes(); else if(id==='uselog')renderRoleCodeUsages();`。

---

## §9 资产闸重估（覆盖设计 v1 §7；净增下降约 40%）

因两项简化，客户端净增显著下降：
- 撤回 `#homeSubRole` 子页 + `renderRoleWorkspace` + `HOME_SUB_MAP` 登记 + 切页分发：**−4,000 ~ −6,000 B**
- 撤回客户端写授予（`roleGrantPost` + 版本仲裁 + 失败重试）：**−2,500 ~ −3,500 B**

| 块 | 估算 |
|---|---|
| 规范化/格式/前缀校验 | 2,800 B |
| `roleGrantPull` + `_pmAllCache` 复用 + 两表解析 + `roleGrantOf` 八步 | 6,200 B |
| `roleCodeRedeem` + E1–E14 分支 | 5,400 B |
| 首登闸 + 两个弹窗（复用 `.ri-opt`/`.modal-actions`） | 7,800 B |
| 切换条 + 授权卡 + 收回空态 + 上次页 | 7,200 B |
| 六个既有函数改造 | 2,400 B |
| **客户端真源净增** | **≈ 31,800 B → 区间 22,000 – 32,000 B** |

部署产物（family.html，折算 0.90–0.95）：1,559,369 + 19,800–30,400 ⇒ **1,579,169 – 1,589,769**

| 口径 | 建议值 |
|---|---|
| `_build.js` / `_preflight_local133.js` / `_verify_online_v507.js` | **1,595,000 B**（上限 1,589,769 → 余 5,231 B）。若剥离后实测 ≤1,590,000 可定 1,590,000 |
| 顾问端 | 无闸（`src/consultant` 未设 maxBytes）；净增 ≈ 14,000–18,000 B（撤回随机码生成器 −2,500）→ 760,980 ⇒ **≈ 775,000–779,000 B** |

---

## §10 施工顺序修订（覆盖设计 v1 §9）

| 阶段 | 内容 | 与设计 v1 差异 |
|---|---|---|
| **P-1（立即）** | **回退已发生的偏离**：顾问端 `page-rolecodes`→`page-rolecode`、`NAV_GROUPS` 移组、`PAGE_PERM` 键名；客户端若已建 `#homeSubRole`/`HOME_SUB_MAP.role` 则一并撤回 | 新增 |
| P0 | PRD §7 六处矛盾裁定回执（本文件 §7 默认裁定即施工依据，不阻塞） | 改 |
| P1 | 顾问端（`rolecode` 双 Tab + 发码/停用/恢复/置用尽/收回 + 台账） | 改 |
| P2 | 客户端数据层 + 判定层（`ROLE_GRANT_MEM` / `roleGrantPull` / `roleGrantOf` / `roleCodeRedeem` / 六函数改造） | 一致 |
| P3 | 客户端闸 + UI（首登闸 / 两弹窗 / 切换条 / 授权卡 / 上次页 / 收回空态） | 改（无专属页） |
| P4 | 剥离 → 定闸（建议 1,595,000） | 数值改 |
| P5 | 四戳 V5.0.7 | 一致 |
| P6 | 副本同步（客户端 4 + 顾问端 3） | 一致 |
| P7 | 门禁 G-01~G-32 + 变异 | 一致 |

---

## §11 门禁断言增量（在 `_pw_v507_roleauth.js` 内追加 **7 条**，编号 G-33~G-39）

| 编号 | 断言 | 变异靶点 |
|---|---|---|
| G-33 | **客户端零写**：全文不含 `apiPost('/api/submit/fhes_role_codes'`（**单数拼写**），也不含 `apiPost('/api/submit/fhes_role_grants'` | 加一行客户端 POST（表 A 或表 B）→ 必红 |
| G-34 | **表 B 否决优先**：表 A 有 active 绑定码 + 表 B `state='revoked'` → `roleGrantOf().granted===false` | 把第 5 步移到第 7 步之后 → 必红 |
| G-35 | **`data-role` 主遍历**：`applyNavVisibility` 函数体含 `[data-role]` 选择器；`data-role="SVC"` 元素在 `canShowSvc()===false` 时 `display:none` | 改回只遍历 `[data-level]` → 必红 |
| G-36 | **无专属页**：客户端全文不含 `homeSubRole` / `HOME_SUB_MAP` 内无 `role:` 键 / 不存在 `renderRoleWorkspace` | 新增子页 → 必红 |
| G-37 | **四键约束**：客户端新增键仅 `fhes_role_pick_<uid>` / `fhes_role_landing_<uid>` / `fhes_role_cache_<uid>` / `fhes_role_rev_seen_<uid>` 四个；**均不含 `wb_fhes_` 前缀**；不含第 5 个 `fhes_role_*` 键 | 任一键改回 `wb_fhes_` 前缀（会混进 B6 同步域）或新增第 5 键 → 必红 |
| G-38 | **O1+O2+O3 页内定位**：`roleSwitchTo('family')` 后 `#l2Workbench` 存在且 `offsetHeight>0`、`rect.top` 在视口上半区、`scrollY>=0`（最靠前元素分支） | 删 `scrollIntoView` → O2 必红；删 `renderMine()` → O1 必红 |
| **G-39** | **收回不可被表 B 短路**：镜像 `表A['H-FAM-01'].status='revoked'` + `表B[uid].family={state:'granted',code:'H-FAM-01'}` → `roleGrantOf('family').granted === false`（专打 §3.4.2 事故链） | 把第 6 步写成「表 B granted 直接 return true」→ 必红。**此条在表 B 为空的生产态下也必须可执行**（构造 MEM 或测试入口注入，⛔ 不得为测试开生产写入口） |

---

## §12 设计 v1 逐条废止索引

| 设计 v1 章节 | 状态 |
|---|---|
| §1.2 `fhes_role_codes` 含 `revoked`/`validFrom` 字段 | ⚠️ **部分恢复** → 本文件 §2.1 + §3.4：`status:'revoked'` 恢复为**终态**（收回的唯一写入面），`validFrom` 允许写但客户端不消费 |
| §1.3 `fhes_role_grants` 含 `codeVer`/`src`/`ver` | ⚠️ 简化 → 本文件 §2.2（仅 `state/code/at/by/note`） |
| §1.5「客户端自兑写授予」+ 防伪等级声明 | ❌ 废止（客户端零写）→ 本文件 §2.3 |
| §2.2 #7 `roleGrantPost`、#16 `renderRoleWorkspace`、#9/#10 分键 | ❌ 废止 → 本文件 §1 |
| §2.4 骨架 (a0)/(a)/(b) 中 `sessionOk`/`lastPullOk`/`roleMirrorApply` | ❌ 废止 → 本文件 §3（`confirmed`/`checkedAt`/`why`） |
| §3.2 真值表 14/14b/15/15b/15c（30 天保鲜） | ❌ 废止 → 统一 300 s（本文件 §3.1） |
| §5 顾问端 `rolecodes` + 产品与系统组 + 单页四卡 | ❌ 废止 → 本文件 §8 |
| §7 资产闸 1,590,000 | ⚠️ 调整为 **1,595,000**（本文件 §9） |
| §10 R-1（客户端可伪造） | ⚠️ 降级为旁注：客户端零写后，伪造面收窄为「伪造 `/api/all` 响应」，仍属本地特征门 |
| §10 R-2（30 天） | ❌ 废止 → 300 s；**但 `confirmed`/`checkedAt`/失败语义三结构保留** |
| §10 R-3 / R-4 / R-5 | ✅ 不变 |
| §11 勘误 E-01~E-11 | ✅ 有效，另加 E-12~E-16（见下） |
| 其余（§0 地基核对、§4.1 文字时序、§6 冲突清单 6.1–6.17、§8 G-01~G-32） | ✅ 有效 |

**E-12 ~ E-16（本轮新增勘误）**

| # | 内容 |
|---|---|
| E-12 | 表名/状态值：码表 `fhes_role_codes` 允许 `status:'revoked'`（**终态**，收回的唯一写入面，§3.4）；仍无 `'expired'`（派生）。~~收回在表 B~~ → 收回在表 A |
| E-13 | 客户端零写入（含 `fhes_role_grants`）；授予判定 = 表 B `granted`（**必须依附表 A 仍 active**）∨ 表 A 绑定命中；表 B `revoked` 否决 |
| E-14 | 落地改页内定位，`#homeSubRole`/`renderRoleWorkspace` 作废 |
| E-15 | TTL 统一 300 s，30 天保鲜作废；`sessionOk`/`lastPullOk` → `confirmed`/`checkedAt`/`why` |
| E-16 | 顾问端页面 id **待定（复数 vs 单数）**：按 PRD 应为 `rolecode` + 「客户与评估」组 + 合并页双 Tab；但真源已按 **`rolecodes` + 产品与系统组 + 单页四卡** 落地（L539/L1167/L1176/L1378），team-lead 的口头口径亦为复数。**已请其一字确认**，确认后本行改单向结论 |
| E-17 | 本地键由三个恢复为**四个**（`fhes_role_rev_seen_<uid>` 回归），四键统一不带 `wb_fhes_` 前缀、不进 B6 同步域 → §1、G-37 |
| E-18 | 新增 §3.4 与 **G-39**：表 B 的 `granted` 不得单独放行，否则「收回」被短路，缺陷一在数据面重演 |

---

**冻结时间**：2026-10-29 ｜ **冻结人**：arch-v507 ｜ **下次变更条件**：PRD §7 矛盾裁定回执，或主理人对 X-1~X-7 下达不同结论

**修订记录**

| 时间 | 版本 | 变更 | 触发 |
|---|---|---|---|
| 2026-10-29 | v2.0 | 建文件，逐条覆盖设计 v1 的 6 处结构性分叉 + 裁定 PRD 7 处内部矛盾 | PRD 定稿 |
| 2026-10-29 | **v2.1** | ① TTL 按 PRD 定稿 300 s，30 天分支标废止；② 本地键 3→**4**（`fhes_role_rev_seen_` 恢复）；③ 码表 `status` 恢复 `revoked`（终态）；④ 表 B 明确「V5.0.7 内无写者」；⑤ **新增 §3.4 事故链**（表 B `granted` 短路导致收回永久失效）+ 第 6 步附条件；⑥ 新增 **G-39**，G-33/G-37 扩写 | ① 主理人「文档不压行 + 第 4 键保留」裁定；② 复核两侧真源已落地代码（顾问端 L5106–L5519、客户端 L10562–L10582）发现收回写入面与判定算法错位 |
| 2026-10-29 | **v2.2** | §3.4 按实测校正：客户端 L10575–L10579 **已**有表 A 前置否决，事故链**当前不成立**（降级为回归靶标，G-39 保留）；§3.4.3 改为真问题「表 B 唯一写者是客户端 vs PRD 零写」，给出 A/B 两条出路并**默认按 A 施工** | 复核 `roleGrantOf`（L10557–L10597）与 `roleGrantPost`（L10647–L10687）逐行 |
