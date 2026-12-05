# 角色登录与资质识别 · 技术设计（V5.0.7）

> 版本：V5.0.7 ｜ 状态：可施工 ｜ 作者：arch-v507 ｜ 依据：`E:\豆包\FHES角色登录与资质识别方案（修正版V2）.docx` + 主理人四项裁定 D1–D4
> 本文件是唯一交付物，**不含任何代码改动**。所有插入点均给「具体行号 + 前后文锚点字符串」，可直接定位。

---

## §0 地基核对（实测勘误 · 必读）

任务书给出的部分行号与真源实测存在 1–3 行偏移。以下为**逐行 grep 实测值**，施工一律以本表为准。

| 锚点 | 任务书行号 | **实测行号** | 锚点字符串（用于定位） |
|---|---|---|---|
| 客户端页脚版本 | 589 | **589** ✅ | `FHES 客户端 V5.0.6` |
| `FHES_ARCH.version` | 742 | **742** ✅ | `  version: 'V5.0.6',`（`var FHES_ARCH = {` @741） |
| `REPORT_BASELINE.version` | 7281 | **7398** ❌ | `var REPORT_BASELINE = {` @7397 / `  version:'V5.0.6',` @7398 |
| `FHES_CHANGELOG` | 754 | **754** ✅ | `var FHES_CHANGELOG='V5.0.6 …` |
| `enterApp` | 1352 | **1351** ❌ | `function enterApp(user){` |
| `doLogout` | 1345 | **1344** ❌ | `function doLogout(){` |
| `doLogin` | 1326 | **1326** ✅ | `function doLogin(){` |
| `fhesLevelState` | 10060 | **10060** ✅ | `function fhesLevelState(){` |
| `saveFhesLevel` | 10076 | **10073** ❌ | `function saveFhesLevel(s){` |
| `evStore` / `saveEvStore` | 10077/10085 | **10074 / 10082** ❌ | `function evStore(){` / `function saveEvStore(s){` |
| `L3_COMMIT_SALT` / `l3CommitSig` | 10087/10088 | **10086 / 10087** ❌ | `var L3_COMMIT_SALT='fhes_l3_commit_v1_8b3f';` |
| `validL3Commit` / `commitL3Intent` | 10094/10098 | **10093 / 10098** ✅后 | `function validL3Commit(c){` |
| `evalLevel2/3`、`recomputeUnlock` | 10109/10110/10111 | **10109 / 10110 / 10111** ✅ | 同名字面 |
| `canShowLevel` / `canShowSvc` | 10119/10120 | **10119 / 10120** ✅ | `function canShowLevel(L){` |
| `curLevel` / `lvlRank` | 10207/10205 | **10207 / 10206** ❌ | `function curLevel(){` |
| `applyNavVisibility` | 10212 | **10212** ✅ | `function applyNavVisibility(){` |
| `SVC_GRANT_MEM` | 10224 | **10224** ✅ | `var SVC_GRANT_MEM={granted:false,ver:0,by:'',at:0,confirmed:false,checkedAt:0};` |
| `svcGrantPull` | 10230 | **10227** ❌ | `function svcGrantPull(){` |
| `svcRequestAdvisor` 结束 | — | **10261** | `}`（其后 L10263 为 SVC 台 UI 段注释） |
| `renderMine` | 4162 | **4162** ✅ | `function renderMine(){`（首行 L4163 即 `svcGrantPull()`） |
| `renderMineL0L4` | 4341 | **4341** ✅ | `function renderMineL0L4(fm){` |
| `renderL2FamilyWorkbench` 门禁 | — | **10384** | `    if(!fhesLevelState().L2)return '';` |
| `renderL3EntrepreneurWorkbench` | 10490 | **10511** ❌ | `function renderL3EntrepreneurWorkbench(){` |
| `renderSvcConsole` | 10289 | **10267** ❌ | `function renderSvcConsole(){` |
| `HOME_SUB_MAP` / `HOME_SUB_ALIAS` | — | **5140 / 5142** | `var HOME_SUB_MAP={main:'homeSubMain',…}` |
| `switchHomeSub` | — | **5155** | `function switchHomeSub(sub){` |
| 顾问端页脚 | 500 | **500** ✅ | `FHES 顾问工作台 V5.0.6` |
| `NAV_ITEMS` 末项 | 1165 | **1165** ✅ | `{id:'fbinbank',n:'深度创业题库',…}`（L1166 为 `];`） |
| `NAV_GROUPS` | 1174 | **1170** ❌ | `var NAV_GROUPS=[`（L1171–1178 四组） |
| `PAGE_PERM` | 1375 | **1375** ✅ | `var PAGE_PERM={dash:0,…,basecond:0};` |
| `switchPage` | 1433 | **1418** ❌ | `function switchPage(id){` |
| `page-fbinbank` 容器 | 538 | **538** ✅ | `<div class="page" id="page-fbinbank"></div>` |
| FBIN 管理视图（同构基准） | 4969 | **4869–5098** | `var _FBIN_BANK_CACHE_KEY=…` → `function fbinBankImport(fileOrText){` |

**四副本/三副本实测（V5.0.6 基线，施工前后都要对账）**

| # | 文件 | 字节 | md5(前8) | 关系 |
|---|---|---|---|---|
| ① | `publish-client-v412/fhes-workspace.html` | 1,581,756 | `8e21bdd6` | **客户端真源（唯一可编辑）** |
| ② | `fhes-workspace.html`（包根） | 1,581,756 | `8e21bdd6` | ①的二进制副本 |
| ③ | `publish-client/fhes-workspace.html` | 1,581,756 | `8e21bdd6` | ①的二进制副本 |
| ④ | `publish-personal/family.html` | **1,559,369** | `ec26def0` | ①经 `node _minify_css_only.js`（CSS-only min + JS 注释剥离），**部署产物，资产闸唯一口径** |
| ⑤ | `publish-consultant/fhes-consultant-platform.html` | 760,980 | `2c49bfbf` | **顾问端真源** |
| ⑥ | `fhes-consultant-platform.html`（包根） | 760,980 | `2c49bfbf` | ⑤的副本 |
| ⑦ | `publish-personal/index.html` | 760,980 | `2c49bfbf` | ⑤的副本（个人版入口承载顾问端） |
| — | `fhes-data.28a5157fbb2c.js` | 353,088 | `bd0d5f9e` | **禁改** |

> ⛔ 施工纪律：**禁跑 `_build.js`**（`src/` 已与真源分叉，跑构建会把 V4.99–V5.0.6 全部改动回退）。真源编辑 → `cp` 逐字节同步 → 仅 ④ 走 `_minify_css_only.js`。

---

## §1 数据模型

### 1.1 为什么需要两张表（不是一张）

需求里两个动作语义不同，硬塞进一张表会产生写者冲突：

| 动作 | 写者 | 语义 | 落点 |
|---|---|---|---|
| **发码 / 停用 / 收回** | 仅顾问端 | 码是「机构资产」，一码可多人（后期随机码可设次数），收回应**一次性生效于所有持码人** | `fhes_role_codes` |
| **授予 / 撤销某人** | 客户端自兑 + 顾问端直授 | 授予是「个人凭据」，一人可并行持家庭+创业者+咨询师三张 | `fhes_role_grants` |

**「收回码 → 入口关闭」的实现机制（关键设计）**：客户端判定角色有效时是**双条件与**——

```
角色有效 = 授予记录存在且 state==='granted'
        ∧ 该授予所引用的码在码表中存在
        ∧ 码 status==='active'
        ∧ 未过有效期 ∧ 未超可用次数
        ∧ (码.boundUid 为空 ∨ 码.boundUid === 本人 uid)
```

因此顾问端把码置 `status='revoked'` 后，**无需逐用户回写授予表**，所有引用该码的客户端下次联网即自动关闭入口。这既满足「企业可收回码 → 对应入口关闭」，又避免 N 次写放大。授予表另承担两个职责：①审计（谁、何时、用哪张码）②单用户定向撤销（`state='revoked'`，用于「只踢某一个人」）。

### 1.2 表 `fhes_role_codes`（码表）

落点：`/api/submit/fhes_role_codes`，单 id 文档承载 map 数组（与 `fhes_product_master` / `fhes_fbin_deep_bank` 同构，**零 DDL**）。

| 字段 | 类型 | 必填 | 说明 | 规范化/约束 |
|---|---|---|---|---|
| `code` | string | ✔ | 码值，**主键**（map 的 key 也是它） | 大写、去首尾空格、全角破折号 `－—–` 归一为 `-`、剥离零宽字符；正则 `^[A-Z]{1,3}-[A-Z]{2,6}-\d{2,3}$` |
| `role` | enum | ✔ | `family` \| `entrepreneur` \| `advisor` | 只允许这三值；`personal` 不入表（L1 免码） |
| `status` | enum | ✔ | `active` \| `disabled` \| `revoked` | 只有 `active` 放行；`disabled`=暂停可恢复；`revoked`=终态不可复生（同码值不得复用） |
| `validFrom` | number | ✖ | 生效起（ms），空=立即 | `>=0` |
| `validTo` | number | ✖ | 失效止（ms），空=永久 | 有值时须 `> validFrom` |
| `maxUses` | number | ✔ | 可用次数，`0`=不限 | 整数 ≥0 |
| `usedCount` | number | ✔ | 已用次数 | 只由兑码事务 +1，单调不减 |
| `boundUid` | string | ✖ | 绑定单用户 uid（「一人一码」时填） | 非空时仅该 uid 可兑 |
| `issuedBy` | string | ✔ | 发码人（顾问端 `state.me.name`） | — |
| `note` | string | ✖ | 备注（企业名/批次） | ≤80 字；受 §6.11 受限词约束 |
| `ver` | number | ✔ | 单条版本戳（用于单条并发改） | 每次改 +1 |
| `at` | number | ✔ | 建档/最后改动时间（ms） | — |
| `revokedAt` | number\|null | ✖ | 收回时间 | `status==='revoked'` 时必填 |

文档级结构：

```json
{ "id":"fhes_role_codes", "kind":"role_codes", "ver":<整数>, "at":<ms>,
  "map": { "H-FAM-01": { …字段… }, "H-ENT-01": { … } } }
```

**去重规则**：map key = 规范化后的 `code`。写侧 `roleCodesSaveCloud()` 必须**先 GET 再写**（读-改-写 + `ver=cloudVer+1`，见 §5.3），并发时后写者覆盖、但码值相同即幂等。⛔ 禁止「本地拼 map 直接 POST」——会吞掉他人在同一时间发的码（V4.99.14 已踩过）。

### 1.3 表 `fhes_role_grants`（授予表）

落点：`/api/submit/fhes_role_grants`。**镜像 `fhes_advisor_grant` 的 map 形态**（`map[uid]` 为一级键），便于复用既有读法。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `map[uid].roles.family` | object | ✖ | `{ code, codeVer, state, src, at, by, ver }` |
| `map[uid].roles.entrepreneur` | object | ✖ | 同上 |
| `map[uid].roles.advisor` | object | ✖ | 同上；L4 码通道凭据 |
| `.state` | enum | ✔ | `granted` \| `revoked` |
| `.src` | enum | ✔ | `client_redeem`（客户端凭码自兑）\| `consultant`（顾问端直授） |
| `.code` | string | ✔ | 兑换所用码值（指向码表） |
| `.codeVer` | number | ✔ | 兑换时码表文档 `ver`，用于「码被改动过」审计 |
| `.at` / `.by` | number / string | ✔ | 授予时间 / 授予来源标识 |
| `.ver` | number | ✔ | 单条版本戳，每次状态变更 +1（严格单调，镜像 `consGrantAdvisor` 的 `nextVer` 写法） |
| 文档级 `ver` | number | ✔ | 整档版本戳；**客户端严格单调采信**（`cloudVer > 本地已见 ver` 才覆盖，镜像 `svcGrantPull` L10238） |

### 1.4 建议建表语句（真表方案，非必需）

本环境走 KV 文档语义即可，**无需 DDL**。若后续要切关系表（便于顾问端 SQL 查询与审计），参考：

```sql
-- 可选，V5.0.7 不执行
CREATE TABLE fhes_role_codes (
  code       text PRIMARY KEY,
  role       text NOT NULL CHECK (role IN ('family','entrepreneur','advisor')),
  status     text NOT NULL CHECK (status IN ('active','disabled','revoked')),
  valid_from bigint, valid_to bigint,
  max_uses   integer NOT NULL DEFAULT 1,
  used_count integer NOT NULL DEFAULT 0,
  bound_uid  text, issued_by text NOT NULL, note text,
  ver        integer NOT NULL DEFAULT 1,
  at         bigint NOT NULL, revoked_at bigint
);
CREATE TABLE fhes_role_grants (
  uid text NOT NULL, role text NOT NULL, code text NOT NULL REFERENCES fhes_role_codes(code),
  state text NOT NULL CHECK (state IN ('granted','revoked')),
  src text NOT NULL, code_ver integer NOT NULL,
  at bigint NOT NULL, by text, ver integer NOT NULL DEFAULT 1,
  PRIMARY KEY (uid, role)
);
```

**降级方案（= 本版主方案）**：不建表，`apiPost('/api/submit/<table>', {id,kind,map,ver,at})` 写、`apiGet('/api/all').submits[<table>]` 读。该语义已被 `fhes_product_master`（V4.99.14）与 `fhes_fbin_deep_bank`（V5.0.6）实证可用，且**整数版本戳仲裁**就是为此设计的。⛔ `cl.rpc()` 在本环境恒不 settle，**禁用**。

### 1.5 防伪等级声明（必须写进代码注释）

本环境**无服务端函数**，客户端对 `/api/submit/*` 的写入理论上可被伪造——这与 V5.0.3（`SVC_GRANT_MEM` 只 GET）、V5.0.4（`L3_COMMIT_SALT`）的既有共识一致：**本地特征门 + 云端可审计，非密码学权威**。本设计在此基础上做三点加固，**不降低已有档位**：

1. 码通道**不复用** `manual.L2/L3`、不复用 `evStore.l3Commit`，独立键域（避免又多一个自助放行面）；
2. 码表**只读**（客户端永不 POST `fhes_role_codes`），授予必须引用「云端当前仍为 active」的码——伪造授予会被码表状态否决；
3. L4 码通道与 `SVC_GRANT_MEM` 同为 **300s TTL + 必须在线核验**，⛔ 严禁 localStorage 直放行（D3 铁律）。

---

## §2 客户端新增模块设计

### 2.1 插入位置总览

| 段 | 插入锚点 | 内容 |
|---|---|---|
| **[A] HTML** | L452 `  </div>`（`homeSubNav` 结束）之后 | `#roleSwitchBar` 角色切换条容器 |
| **[B] HTML** | L606 `<div id="homeSubAxis" class="hidden"></div>` 之后 | `#homeSubRole` 专属工作台子页容器 |
| **[C] JS 常量+判定** | L10261 `}`（`svcRequestAdvisor` 结束）之后、L10263 段注释之前 | 全部新函数（见 2.2） |
| **[D] JS 改造** | 既有 6 处（见 §3.3） | 并集改造 |
| **[E] 路由** | L5140 `HOME_SUB_MAP` / L5142 `HOME_SUB_ALIAS` / L5155 `switchHomeSub` | 子页签登记与分发 |
| **[F] 挂载** | L1351 `enterApp` / L3740 `startOnboarding` / L4162 `renderMine` / L5772 `renderDashboard` / L1344 `doLogout` | 5 处各 1 行钩子 |

### 2.2 函数清单（名 / 签名 / 职责 / 插入行 / 调用方）

| # | 函数 | 签名 | 职责 | 插入锚点 | 调用方 |
|---|---|---|---|---|---|
| 1 | `roleCodeNorm` | `(s)→string` | 码规范化：`String` 化→剥零宽→全角破折号归一→`toUpperCase`→去所有空白→去首尾 `-` | C 段首位 | 3/4/14 |
| 2 | `roleCodeFormatOk` | `(code)→bool` | 格式预校验 `^[A-Z]{1,3}-[A-Z]{2,6}-\d{2,3}$`；不合格不发网络请求 | 紧随 1 | 4 |
| 3 | `ROLE_GRANT_MEM` + `roleMirrorReset` | 常量 / `()→void` | 内存权威镜像：`{ver,codesVer,fetchedAt,sessionOk,lastPullOk,codes:{},grants:{}}`。**`sessionOk`** = 「本 JS 会话是否曾成功拉到」——只由成功置 `true`，**失败不回翻**（这是 R-2 定论的关键：跨冷启动未拉成功 ⇒ false ⇒ 一律不可见）；**`lastPullOk`** 仅用于 UI 显示「最近一次拉取结果」，⛔ 不参与任何放行判定 | 紧随 2 | 1 次冷启动、登出 |
| 4 | `roleGrantPull` | `(force?)→Promise<mirror>` | ①**先吃 `_pmAllCache`**（L6515 `{db,at}`）：`!force && Date.now()-_pmAllCache.at<5000` 且 `db` 非空 → 直接复用，**不发请求**（避免冷启动第 4 路 `/api/all` 全量）；②否则 `apiGet('/api/all')` 并回写 `_pmAllCache`；③成功 → 填 `codes`/`grants`、`fetchedAt=Date.now()`、`sessionOk=true`、`lastPullOk=true`；④失败 → **仅** `lastPullOk=false`，`sessionOk`/`fetchedAt`/旧快照**一律不动** | 紧随 3 | `roleGateBoot`、`renderMine`、`renderRoleWorkspace`、`svcGrantPull` 同轮 |
| 5 | `roleGrantOf` | `(role)→{granted,code,at,hadCode,why}` | **唯一放行判定**，顺序：`sessionOk===true` → 快照保鲜 `now-fetchedAt<=ttl` → 角色条目 `state==='granted'` → 引用码 `status==='active'` → 有效期 → 次数 → `boundUid`。**收回态一律 `granted:false` + `why:'revoked'` + `hadCode:<原码>`**（⛔ 不得用 `granted` 表达"曾有"） | 紧随 4 | `canShowLevel`/`canShowSvc`/`curLevel`/UI |
| 6 | `roleLevelUnion` | `()→{L1,L2,L3,L4,src}` | 给 UI 用的并集视图（`L4` 仍只由 `canShowSvc()` 决定） | 紧随 5 | 切换条、专属状态卡 |
| 7 | `roleCodeRedeem` | `(rawRole,rawCode)→Promise<{ok,role,reason,msg}>` | 兑换事务：规范化→格式校验→**强制在线拉镜像（`force=true`，不吃缓存）**→逐项校验（存在 / 角色匹配 / `active` / 生效起 / 失效止 / 可用次数 / `boundUid`）→POST 授予→回填镜像 | 紧随 6 | `roleCodeSubmit`、`rolePickSave` |
| 8 | `roleGrantCacheWrite` | `()→void` | 仅写**展示缓存** `fhes_role_cache_<uid>`（⛔ 不参与放行；⛔ 不带 `wb_fhes_` 前缀 ⇒ 不入 B6 同步域） | 紧随 7 | 4 成功后 |
| 9 | `rolePickDone` / `saveRolePick` | `()→bool` / `(role)→void` | 首登判定；键 `fhes_role_pick_<uid>`=`{role,at,ver}`（⛔ 不带 `wb_fhes_` 前缀） | 紧随 8 | `roleGateBoot`、`startOnboarding` |
| 10 | `roleLandingKey` / `saveRoleLanding` / `roleLandingRestore` | — / `(sub)→void` / `()→sub` | 上次页记忆，键 `fhes_role_landing_<uid>`（⛔ 不带 `wb_fhes_` 前缀）；未知值回落 `main` | 紧随 9 | 11、15、`switchHomeSub` |
| 11 | `roleGateBoot` | `(user)→void` | 冷启动闸：pull → 未选角色弹选择闸 → 已选则恢复落地页 | 紧随 10 | `enterApp` L1375 |
| 12 | `openRolePickModal` / `rolePickSave` | `(force?)` / `()` | 角色选择弹窗（个人/家庭主理人/创业者/咨询师）；非个人项串联 13 | 紧随 11 | 11、切换条、`renderRoleGrantPanel` |
| 13 | `openRoleCodeModal` / `roleCodeSubmit` | `(role)` / `()` | **角色授权码**输入弹窗（文案严禁「验证码」） | 紧随 12 | 12、`renderRoleGrantPanel`、`openRoleIntentQuiz` advisor 分支 |
| 14 | `renderRoleSwitchBar` | `()→void` | 渲染 `#roleSwitchBar`：个人/家庭/创业者/咨询师 四 chip，态 = 当前/已授予/未授予/**已收回** | 紧随 13 | `renderDashboard`、11、`roleSwitchTo` |
| 15 | `roleSwitchTo` | `(role)→void` | 切角色：写 `fhes_role_pick_<uid>` → `switchHomeSub('role')` → `renderRoleWorkspace` | 紧随 14 | 切换条 onclick |
| 16 | `renderRoleWorkspace` | `()→string` | 专属工作台聚合：按 `roleLevelUnion()` 拼 L2/L3/SVC 三块（复用既有 `renderL2FamilyWorkbench`/`renderL3EntrepreneurWorkbench`/`renderSvcConsole`，**零重写**）+ 授权状态卡 | 紧随 15 | `switchHomeSub` role 分支 |
| 17 | `renderRoleGrantPanel` | `()→string` | 「我的」页角色授权状态卡（含兑码入口、收回提示、未授予引导） | 紧随 16 | `renderMine` L4228 后 |
| 18 | `roleRevokeNotice` | `()→void` | 收回态一次性提示（键 `fhes_role_rev_seen_<uid>` 存 `role:code` 指纹，防重复弹；⛔ 不带 `wb_fhes_` 前缀） | 紧随 17 | `renderRoleSwitchBar` |
| 19 | `roleLogoutCleanup` | `()→void` | 登出清内存镜像（`ROLE_GRANT_MEM.sessionOk=false` + `grants={}`）+ 清展示缓存（**保留** `role_pick`/`role_landing`，按 uid 分键不影响多账号） | 紧随 18 | `doLogout` L1348 前 |

### 2.3 fail-closed 清单（返回值 + 用户提示）

| 场景 | 触发点 | 返回 | 提示文案（已过受限词自检） |
|---|---|---|---|
| 离线兑换 | 7 `roleGrantPull` 失败/`!cloudReady()` | `{ok:false,reason:'offline'}` | 「网络不可用，角色授权码需要联网校验，请连网后重试。」 |
| 格式非法 | 2 预校验 | `{ok:false,reason:'format'}` | 「码格式不正确（示例：H-FAM-01）。」 |
| 码不存在 | 7 查码表 miss | `{ok:false,reason:'notfound'}` | 「未找到该角色授权码，请联系你的顾问核对。」 |
| 码非 active | 7 `status!=='active'` | `{ok:false,reason:'disabled'}` | 「该码已停用或已收回，对应入口已关闭。」 |
| 过期 / 超次 | 7 | `{ok:false,reason:'expired'}` | 「该码已过有效期或使用次数已用尽。」 |
| 他人绑定 | 7 `boundUid && boundUid!==uid` | `{ok:false,reason:'bound'}` | 「该码已绑定其他账户，请联系你的顾问。」 |
| **码已被收回** | 5 码表 `status!=='active'` | `{granted:false,why:'revoked',hadCode:<码>}` | 「你的『<角色名>』角色授权已被收回，对应入口已关闭。」（由 `roleRevokeNotice` 出，一次性） |
| 快照超出保鲜期 | 5 `roleGrantOf`，`now-fetchedAt>ttl` | `{granted:false,why:'stale'}` | 静默降级 + 卡内一行「角色授权待刷新，请保持联网」 |
| **跨冷启动未拉成功**（含冷启动首帧未初始化） | 5 `sessionOk!==true` | `{granted:false,why:'nopull'}` | 首帧不提示；连续 2 次拉取失败后卡内一行「未能连接云端，角色授权入口暂不可用」 |
| **L4 两份镜像都不可用** | 5（`advisor`，TTL 300s） | `{granted:false}` | `renderSvcConsole` 整块返回 `''`（自门禁，既有行为） |
| uid 缺失 | 1–19 全部 | 早返回 | 不提示 |

### 2.4 四个关键函数的逻辑骨架

**（a0）`roleGrantPull` —— 复用 `_pmAllCache`，`sessionOk` 只升不降**

```js
function roleGrantPull(force){
  var now=Date.now();
  // ① 5s 内复用既有全量缓存（_pmAllCache @L6515 `{db,at}`）→ 冷启动第 4 路 /api/all 归零
  if(!force && _pmAllCache && _pmAllCache.db && (now-_pmAllCache.at)<5000){
    return Promise.resolve(roleMirrorApply(_pmAllCache.db, false));
  }
  if(!cloudReady()){ ROLE_GRANT_MEM.lastPullOk=false; return Promise.resolve(ROLE_GRANT_MEM); }
  return apiGet('/api/all').then(function(db){
    if(db===null||db===undefined){ ROLE_GRANT_MEM.lastPullOk=false; return ROLE_GRANT_MEM; }
    _pmAllCache={db:db,at:Date.now()};              // 回写共享缓存，供 applyProductMaster 复用
    return roleMirrorApply(db, true);
  }).catch(function(){ ROLE_GRANT_MEM.lastPullOk=false; return ROLE_GRANT_MEM; });
}
function roleMirrorApply(db, fresh){
  var g=db&&db.submits&&db.submits['fhes_role_grants'], c=db&&db.submits&&db.submits['fhes_role_codes'];
  var u=curUser()||{};
  ROLE_GRANT_MEM.grants=(g&&g.map&&g.map[u.id]&&g.map[u.id].roles)||{};
  ROLE_GRANT_MEM.ver=(g&&typeof g.ver==='number')?g.ver:ROLE_GRANT_MEM.ver;
  ROLE_GRANT_MEM.codes=(c&&c.map&&typeof c.map==='object')?c.map:{};
  ROLE_GRANT_MEM.codesVer=(c&&typeof c.ver==='number')?c.ver:ROLE_GRANT_MEM.codesVer;
  if(fresh)ROLE_GRANT_MEM.fetchedAt=Date.now();
  ROLE_GRANT_MEM.sessionOk=true;                   // ★ 只升不降：后续失败不改写它
  ROLE_GRANT_MEM.lastPullOk=true;
  return ROLE_GRANT_MEM;
}
```

**（a）`roleCodeRedeem` —— 全路径 fail-closed**

```js
function roleCodeRedeem(rawRole, rawCode){
  // ⚠️ 防伪等级声明：本判定为「客户端本地特征门」，非服务端权威（同级 V5.0.4 L3_COMMIT_SALT）。
  var role=(rawRole==='family'||rawRole==='entrepreneur'||rawRole==='advisor')?rawRole:'';
  if(!role) return Promise.resolve({ok:false,reason:'role',msg:'未指定要激活的角色。'});
  var code=roleCodeNorm(rawCode);
  if(!roleCodeFormatOk(code)) return Promise.resolve({ok:false,reason:'format',msg:'码格式不正确（示例：H-FAM-01）。'});
  if(!cloudReady()) return Promise.resolve({ok:false,reason:'offline',msg:'网络不可用，角色授权码需要联网校验，请连网后重试。'});
  return roleGrantPull(true).then(function(m){          // ★ force：兑换必须现拉，不吃缓存
    if(!m||m.sessionOk!==true||m.lastPullOk!==true) return {ok:false,reason:'offline',msg:'网络不可用，角色授权码需要联网校验，请连网后重试。'};
    var c=(m.codes||{})[code];
    if(!c) return {ok:false,reason:'notfound',msg:'未找到该角色授权码，请联系你的顾问核对。'};
    var now=Date.now(), u=curUser()||{};
    if(c.role!==role) return {ok:false,reason:'role',msg:'该码不属于当前所选角色。'};
    if(c.status!=='active') return {ok:false,reason:'disabled',msg:'该码已停用或已收回，对应入口已关闭。'};
    if(c.validFrom&&now<c.validFrom) return {ok:false,reason:'expired',msg:'该码尚未生效。'};
    if(c.validTo&&now>c.validTo) return {ok:false,reason:'expired',msg:'该码已过有效期或使用次数已用尽。'};
    if(c.maxUses>0&&(Number(c.usedCount)||0)>=c.maxUses) return {ok:false,reason:'expired',msg:'该码已过有效期或使用次数已用尽。'};
    if(c.boundUid&&c.boundUid!==u.id) return {ok:false,reason:'bound',msg:'该码已绑定其他账户，请联系你的顾问。'};
    return roleGrantPost(u.id, role, code, m.codesVer);   // 仅通过全部校验后才写
  }).catch(function(){ return {ok:false,reason:'err',msg:'校验异常，请稍后重试。'}; });
}
```

**（b）`roleGrantOf` —— 唯一放行判定（canShowSvc 铁律的守卫）**

```js
var ROLE_TTL_SVC=300000, ROLE_TTL_ROLE=2592000000;   // L4:300,000 ms(对齐 SVC_GRANT_TTL) / L2·L3:2,592,000,000 ms = 会话内快照保鲜上限 30 天
function roleGrantOf(role){
  try{
    var m=ROLE_GRANT_MEM, u=curUser()||{};
    if(!m||!u.id) return {granted:false,why:'nouid',hadCode:''};
    if(m.sessionOk!==true) return {granted:false,why:'nopull',hadCode:''};   // ★ 跨冷启动未拉成功 ⇒ 一律不可见
    var ttl=(role==='advisor')?ROLE_TTL_SVC:ROLE_TTL_ROLE;
    if(!(Date.now()-(m.fetchedAt||0)<=ttl)) return {granted:false,why:'stale',hadCode:''};
    var g=(m.grants||{})[role]; if(!g||g.state!=='granted') return {granted:false,why:'none',hadCode:''};
    var c=(m.codes||{})[g.code];                                              // ★ 码表是最终权威
    if(!c||c.status!=='active') return {granted:false,why:'revoked',hadCode:g.code||''};  // ★ 收回 ⇒ granted:false
    if(c.validTo&&Date.now()>c.validTo) return {granted:false,why:'expired',hadCode:g.code||''};
    if(c.maxUses>0&&(Number(c.usedCount)||0)>=c.maxUses) return {granted:false,why:'expired',hadCode:g.code||''};
    if(c.boundUid&&c.boundUid!==u.id) return {granted:false,why:'bound',hadCode:''};
    return {granted:true,code:g.code,at:g.at,hadCode:g.code||'',why:'ok'};
  }catch(e){ return {granted:false,why:'err',hadCode:''}; }
}
```

**（c）`roleGateBoot` —— 挂 `enterApp` 尾部**

```js
function roleGateBoot(user){
  try{
    if(!user||!user.id) return;
    roleGrantPull(false).then(function(){
      try{ roleRevokeNotice(); }catch(e){}
      if(!rolePickDone()){ openRolePickModal(false); return; }   // 首登：角色选择闸
      var sub=roleLandingRestore();                               // 再次登录：直达上次页
      try{ switchTab('dashboard'); switchHomeSub(sub); }catch(e){}
      try{ renderRoleSwitchBar(); }catch(e){}
      try{ startOnboarding(); }catch(e){}                          // 闸放行后补跑引导
    }).catch(function(){ try{ renderRoleSwitchBar(); }catch(e){} });
  }catch(e){}
}
```

---

## §3 等级判定真值表

### 3.1 四通道定义

| 记号 | 含义 | 权威来源 | 离线行为 |
|---|---|---|---|
| **D** | 旧数据门槛（`evalLevel2`/`evalLevel3` 原式，含 `l3Commit` 签名） | localStorage `_fhes_evidence` + `L3_COMMIT_SALT` 校验 | 可用（本地判定） |
| **C** | 角色码授予（`roleGrantOf(role)`） | 云端 `fhes_role_grants` + `fhes_role_codes`（内存镜像） | **跨冷启动/重新登录未拉成功 ⇒ 不可见（fail-closed）**；会话内 pull 成功后断网 ⇒ L2·L3 快照保鲜 ≤30 天、L4 ≤300 s |
| **S** | `SVC_GRANT_MEM` 通道（原 `canShowSvc`） | 云端 `fhes_advisor_grant`（内存镜像） | **fail-closed**（300s TTL） |
| **R** | 码被收回（码表 `status!=='active'` 或授予 `state==='revoked'`） | 云端码表 | 仅在联网拉取后生效 |

### 3.2 完整真值表

`L1` 恒 true（新用户默认），故省略；下表列 L2/L3/L4 的判定结果。

| # | D(数据门槛) | C(码授予) | S(SVC) | R(收回) | L2 | L3 | L4 | 说明 |
|---|---|---|---|---|---|---|---|---|
| 1 | 无 | 无 | 无 | — | ✗ | ✗ | ✗ | 新用户默认 L1；个人页不展示高阶入口 |
| 2 | 无 | family | 无 | 否 | **✓** | ✗ | ✗ | L2 凭家庭类码，**不需数据门槛**（D1） |
| 3 | 无 | entrepreneur | 无 | 否 | ✗ | **✓** | ✗ | L3 与 L2 **并行、无先后**（D1 明确） |
| 4 | 无 | family+entrepreneur | 无 | 否 | **✓** | **✓** | ✗ | 可同时持有（需求明确） |
| 5 | 无 | advisor | 无 | 否 | ✗ | ✗ | **✓** | L4 走码通道（D3 通道一） |
| 6 | 无 | 无 | granted | 否 | ✗ | ✗ | **✓** | L4 走 SVC 通道（D3 通道二，既有） |
| 7 | 无 | advisor | granted | 否 | ✗ | ✗ | **✓** | 双通道 OR，任一通过即 L4 |
| 8 | L2 达标 | 无 | 无 | — | **✓** | ✗ | ✗ | 老用户原路径，**零回归** |
| 9 | L3 达标 | 无 | 无 | — | **✓** | **✓** | ✗ | 老用户原路径，**零回归** |
| 10 | L3 达标 | family | 无 | 否 | ✓ | ✓ | ✗ | 并集：数据路径 + 码路径共存不冲突 |
| 11 | 无 | family | 无 | **是** | **✗** | ✗ | ✗ | 收回 → `roleGrantOf` 返回 `why:'revoked'` → 入口关闭 |
| 12 | 无 | advisor | 无 | **是** | ✗ | ✗ | **✗** | 收回 → `canShowSvc()` 两路皆 false |
| 13 | L2 达标 | family | 无 | **是** | **✓** | ✗ | ✗ | ★ 已解锁老用户**不掉级**（D1）：D 路径仍成立 |
| 14 | 无 | family（**冷启动/重登，拉取失败**） | 无 | 未知 | **✗** | ✗ | ✗ | `sessionOk=false` → 一律不可见（R-2 定论：跨冷启动严格 fail-closed） |
| 14b | 无 | family（**冷启动/重登，拉取成功**） | 无 | 否 | **✓** | ✗ | ✗ | 正常授予态 |
| 15 | 无 | family（**会话内 pull 成功后断网 ≤30 天**） | 无 | 未知 | **✓** | ✗ | ✗ | 快照保鲜（`fetchedAt` 未超 30 天）；后续再 pull 失败**不回翻** `sessionOk` |
| 15b | 无 | family（会话内 pull 成功后断网 >30 天） | 无 | 未知 | **✗** | ✗ | ✗ | 超出保鲜上限 → `why:'stale'` |
| 15c | 无 | advisor（会话内 pull 成功后断网 >300 s） | 无 | 未知 | ✗ | ✗ | **✗** | L4 保鲜仅 300 s，需重新拉取 |
| 16 | 任意 | 任意 | 任意 | — | — | — | **✗** | ★ `canShowLevel('L4')` **恒 false**（V5.0.3 铁律，不改） |

### 3.3 既有函数改法（逐函数）

| 函数（行号） | 是否改 | 改法 | 向后兼容性 |
|---|---|---|---|
| `evalLevel2(ev)` **L10109** | **不改** | 保持「纯数据门槛（含签名 `l3Commit`）」语义 | ★ 关键：若在此并入码通道，`recomputeUnlock` 会把码授予**持久化进** `fhesLevelState`，收回后无法撤销（`s.L2` 永真）→ 违反「收回即关闭」。故码通道**只进判定层，不入持久层** |
| `evalLevel3(ev)` **L10110** | **不改** | 同上；其 `!!s.L2` 前置仅约束数据路径，码路径的「并行无先后」由 `canShowLevel('L3')` 承担 | 同上 |
| `recomputeUnlock()` **L10111** | **不改**（可选微调） | 保留 `s.L4=canShowSvc()`；`saveFhesLevel(s)` 只写数据路径标志位。码授予不落此键 → **不存在被覆盖问题** | 完全兼容；返回值 `s` 仍含 `L1..L4` |
| `canShowLevel(L)` **L10119** | **必改** | 见骨架 ①：L4 分支 `return false` **原样保留**；L2/L3 改为「`s[L]` ∨ `manual[L]` ∨ `roleGrantOf(role).granted`」；未知 L → `false`（比原来的 `!!s[L]` 更 fail-closed） | 签名不变；原有 `data-level="L2/L3"` 的 DOM 全部生效 |
| `canShowSvc()` **L10120** | **必改** | 见骨架 ②：`SVC 原式` **∨** `roleGrantOf('advisor').granted` | 见 3.4 铁律论证 |
| `curLevel()` **L10207** | **必改** | 见骨架 ③：改为经 `canShowLevel` 的等价链，去掉直接读 `s.L3/s.L2` | 返回枚举值域不变（`'L1'..'L4'`） |
| `applyNavVisibility()` **L10212** | **必改** | 追加 `data-role` 分支（见骨架 ④） | 现有 `data-level` 逻辑一行不动 |
| `renderL2FamilyWorkbench()` **L10384** | **必改（1 行）** | `if(!fhesLevelState().L2)return '';` → `if(!canShowLevel('L2'))return '';` | 否则凭码解锁用户的 L2 工作台不显示（双真相） |
| `renderL3EntrepreneurWorkbench()` **L10513** | 不改 | 已用 `if(!canShowLevel('L3'))return '';` | 自动生效 |
| `renderSvcConsole()` **L10269** | 不改 | 已用 `if(!canShowSvc())return '';` | 自动生效 |

**骨架 ① `canShowLevel`**

```js
function canShowLevel(L){
  var s=fhesLevelState();
  if(L==='L4')return false;                                    // ★ V5.0.3 铁律：L4 唯一入口是 canShowSvc
  if(L==='L2')return !!s.L2 || !!(s.manual&&s.manual.L2) || roleGrantOf('family').granted;
  if(L==='L3')return !!s.L3 || !!(s.manual&&s.manual.L3) || roleGrantOf('entrepreneur').granted;
  if(L==='L1')return true;
  return false;                                                // 未知层级 fail-closed
}
```

**骨架 ② `canShowSvc`（L4 双通道 OR）**

```js
function canShowSvc(){
  // ★ L4 唯一判定。⛔ 不读 localStorage；⛔ 不读 s.L4 / s.manual.L4。
  try{
    var m=SVC_GRANT_MEM;                                       // 通道一（原样保留）
    if(m&&m.confirmed===true&&m.granted===true&&(Date.now()-m.checkedAt<=SVC_GRANT_TTL))return true;
    var g=roleGrantOf('advisor');                              // 通道二：码通道（D3）
    if(g&&g.granted===true)return true;                        // roleGrantOf 内已强制 sessionOk + 300s 快照保鲜
    return false;
  }catch(e){return false;}
}
```

**骨架 ③ `curLevel`**

```js
function curLevel(){
  if(canShowSvc())return 'L4';        // 与 L3/L2 同源，去掉直接读 s.L4/s.L3
  if(canShowLevel('L3'))return 'L3';
  if(canShowLevel('L2'))return 'L2';
  return 'L1';
}
```

**骨架 ④ `applyNavVisibility` 增量**

```js
function applyNavVisibility(){
  try{
    var navs=document.querySelectorAll('.tab-btn,.bn-item');
    for(var i=0;i<navs.length;i++){
      var el=navs[i], lv=el.getAttribute('data-level');
      if(lv&&!canShowLevel(lv)){el.style.display='none';continue;}
      var rl=el.getAttribute('data-role');                     // ★ 新增：角色维度
      if(rl&&rl!=='personal'&&!roleGrantOf(rl).granted){el.style.display='none';continue;}
      el.style.display='';
    }
  }catch(e){}
}
```

### 3.4 `canShowSvc()` 修改不破「不读 localStorage」铁律的论证

1. **新增读的那一份是内存对象**：`roleGrantOf` 只读全局变量 `ROLE_GRANT_MEM`，全文件唯一写者是 `roleGrantPull()` 的 `/api/all` 成功回调（与 `svcGrantPull` 写 `SVC_GRANT_MEM` 完全同构）。
2. **本地缓存被隔离在判定路径之外**：`roleGrantCacheWrite()` 写的 `fhes_role_cache_<uid>` 只被 `renderRoleGrantPanel()` 读来做文字展示；`roleGrantOf` 内**不存在任何 `load()`/`localStorage` 调用**（骨架 b 可逐字核验）。
3. **跨冷启动必然 false**：`roleGrantOf` 第一道门 `if(m.sessionOk!==true) return false`；进程冷启动时 `ROLE_GRANT_MEM.sessionOk=false`，且它**只由 `roleGrantPull` 成功置 true、失败永不回翻** → 在本次会话首次拉取成功前，`canShowSvc()` 的码通道**恒 false**。这与「纯 localStorage 放行后门」在机制上互斥。
4. **TTL 与既有 SVC 同量级**：L4 码通道 300,000 ms = `SVC_GRANT_TTL`，不引入更宽松的时间窗；L2/L3 的 30 天是「**同一会话内已知快照**的保鲜上限」，跨冷启动不继承（`sessionOk` 随进程重置），故不等于「离线 30 天仍放行」。
5. **门禁可证伪**：§8 的 G-21/G-22/G-23 三条变异靶点专门打这一层——把 `m.sessionOk!==true` 改成 `false`（即允许跨冷启动放行）、或让 `roleGrantPull` 失败后不回翻 `sessionOk` 改成回翻，都必须让 G-21/G-23 变红。

---

## §4 登录流程时序（文字版 + Mermaid）

### 4.1 文字版逐步

**分支 A：冷启动（已有会话）**

1. 页面加载 → `AU.session` 有值 → 走既有会话恢复（不经 `doLogin`）。
2. `enterApp(user)` L1351：`save/setKeys/migrateGuestNeedTest/adoptFamilyMembersByPhone` → 显示 `#appContainer` → `renderToday/renderQuizPreview/checkQuizState/mountGlobalMemberBar/renderMine/startGlobalSync/renderDashboard`。
3. `renderMine()` L4162 首行既有 `svcGrantPull()` 拉 L4 镜像（并行不阻塞）。
4. **新增钩子 @L1375**：`roleGateBoot(user)` → `roleGrantPull(false)` 拉两表 → 填 `ROLE_GRANT_MEM`。
5. `roleRevokeNotice()`：对比上次指纹，若某角色 `why==='revoked'` → 一次性 toast「你的『家庭主理人』角色授权已被收回，对应入口已关闭」。
6. `rolePickDone()`：已选过 → `roleLandingRestore()` 得上次子页 → `switchTab('dashboard')` + `switchHomeSub(sub)` 直达。
7. `renderRoleSwitchBar()` 画四 chip。
8. `startOnboarding()` 补跑（内部首行新守卫 `if(!rolePickDone())return;` 只在闸未完成时让位）。

**分支 B：首登（`rolepick` 缺失）**

9. `openRolePickModal(false)` → 四选项：个人 / 家庭主理人 / 创业者 / 咨询师。
10. 选「个人」→ `saveRolePick('personal')` → 关闭 → 落地 `main`，**不弹码**（L1 免码）。
11. 选非个人 → 先 `saveRolePick(role)`（选择即落库，避免用户中途退出后重复问），再 `openRoleCodeModal(role)`。
12. 用户输入「角色授权码」→ `roleCodeSubmit()` → `roleCodeRedeem(role,raw)`。
13. 校验失败 → 按 §2.3 给出对应提示，弹窗不关，可重试/「稍后再说」（稍后再说 = 保留已选角色但未授予，切换条显示「未授予·去激活」）。
14. 校验通过 → `roleGrantPost` 写 `fhes_role_grants` → `roleGrantPull(true)` 回填镜像 → `saveRoleLanding` → `switchHomeSub('role')` → `renderRoleWorkspace()`。

**分支 C：再次登录（已选角色 + 已授予）**

15. 第 1–5 步同上 → 第 6 步直达上次页（默认 `role`）→ 第 7 步切换条高亮当前角色。

**分支 D：码被收回后的下一次联网**

16. `roleGrantPull` 拉到 `codes[code].status==='revoked'` → `roleGrantOf` 返回 `{granted:false, why:'revoked', hadCode:'H-FAM-01'}`。**`granted:false` 是唯一的放行语义位**；「曾有」由 `why==='revoked'` + `hadCode` 表达，⛔ 严禁用 `granted:true` 表达"曾有"（否则 `canShowSvc()` 的 `g.granted===true` 会误放行）。
17. `renderRoleSwitchBar` 该 chip 置灰 + 「已收回」；`renderRoleWorkspace` 剔除该块；`applyNavVisibility` 隐藏 `data-role` 入口。

### 4.2 Mermaid 时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant A as enterApp(L1351)
  participant G as roleGateBoot
  participant P as roleGrantPull
  participant C as 云端 /api/all
  participant M as ROLE_GRANT_MEM
  participant R as canShowLevel/canShowSvc
  participant W as renderRoleWorkspace
  A->>G: roleGateBoot(user)  [L1375 钩子]
  G->>P: roleGrantPull(false)
  P->>C: GET /api/all
  alt 联网成功
    C-->>P: submits{ fhes_role_codes, fhes_role_grants }
    P->>M: sessionOk=true, lastPullOk=true, fetchedAt=now, codes{}, grants{}
  else 离线/失败
    P->>M: lastPullOk=false（sessionOk / fetchedAt / 旧快照 一律不动）
  end
  P-->>G: mirror
  G->>G: roleRevokeNotice()  收回态一次性提示
  alt 首登（无 rolepick）
    G->>U: openRolePickModal 四选项
    U->>G: 选 family/entrepreneur/advisor
    G->>U: openRoleCodeModal(role) 输入「角色授权码」
    U->>G: roleCodeSubmit
    G->>C: roleGrantPull(true) 强制现拉
    G->>G: 六项校验（存在/角色/active/有效期/次数/boundUid）
    G->>C: POST /api/submit/fhes_role_grants
    G->>P: roleGrantPull(true) 回填
    G->>W: switchHomeSub('role') → renderRoleWorkspace()
  else 已选角色
    G->>G: roleLandingRestore()
    G->>W: switchTab('dashboard') + switchHomeSub(landing)
  end
  W->>R: roleLevelUnion() → canShowLevel('L2'/'L3') / canShowSvc()
  R-->>W: 授予态（fail-closed 时全部 false）
  G->>G: renderRoleSwitchBar() + startOnboarding()
```

---

## §5 顾问端「角色授权码管理」视图

### 5.1 五处登记（缺一即页面不可达）

| # | 位置 | 现文（锚点） | 改法 |
|---|---|---|---|
| 1 | **L538** | `<div class="page" id="page-fbinbank"></div>` | 其后插入 `<div class="page" id="page-rolecodes"></div>` |
| 2 | **L1165**（`NAV_ITEMS` 末项，L1166 为 `];`） | `{id:'fbinbank',n:'深度创业题库',ic:'<path d="M4 19.5A2.5…"/>'}` | 逗号后追加 `{id:'rolecodes',n:'角色授权码',ic:'<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>'}` |
| 3 | **L1171–L1178** `NAV_GROUPS` | `{g:'产品与系统',ids:['prodops','users','tags','rulesalgo','datamgr','fbinbank']}` | 末尾追加 `,'rolecodes'` |
| 4 | **L1375** `PAGE_PERM` | `…,datamgr:2,fbinbank:1,basecond:0};` | ★ **必须插在 `basecond:0` 之前**：`…,datamgr:2,fbinbank:1,rolecodes:1,basecond:0};`。理由：`_smoke_v39123_basecond.js:96` 断言 `/PAGE_PERM=\{[^}]*basecond:0\}/`，`basecond:0` 必须是**最后一个键**，否则该门禁变红 |
| 5 | **L1418–L1432** `switchPage` | `else if(id==='fbinbank')renderFbinBank();` | 其后追加 `else if(id==='rolecodes')renderRoleCodes();` |

权限取 `1`（资深顾问及以上）：发码=授权动作，与 `fbinbank:1` 同级；管理员自然可访问。

### 5.2 页面结构（列表列 / 发码表单 / 停用收回 / 使用记录）

四张卡，顺序与 `fbinBankPaint`（L4935）一致：

| 卡 | 内容 | 关键元素 id |
|---|---|---|
| ① 总览 | 码总数 / active 数 / 已用尽数 / 已收回数 / 码表版本 `v<N>` | `#rc-stat` |
| ② 发码 | 角色下拉（家庭/创业者/咨询师）、码值（留空=自动生成）、有效期起止、可用次数、绑定手机或 uid、备注 → 「生成并下发」 | `#rc-form` / `#rc-msg` |
| ③ 码列表 | 列：**码值 / 角色 / 状态 / 生效-失效 / 可用-已用 / 绑定用户 / 发码人 / 备注 / 版本 / 操作**；操作 = 「停用」「收回」「复制」 | `#rc-tbody` |
| ④ 使用记录 | 从 `fhes_role_grants` 反查：列 用户(脱敏) / 角色 / 所用码 / 时间 / 来源(`client_redeem`/`consultant`) / 状态 | `#rc-usages` |

交互语义：
- **停用** `roleCodeDisable(code)`：`status: active→disabled`，可再恢复；客户端入口关闭（因非 active）。
- **收回** `roleCodeRevoke(code)`：`status→revoked` + `revokedAt`，**终态**，二次确认弹窗（文案：「收回后所有持此码的账户对应入口将关闭，且该码不可复用」）。
- 两者都走 `roleCodesSaveCloud()`：GET 现档 → 改 map → `ver=cloudVer+1` → POST。

### 5.3 与 `renderFbinBank` 的同构点 / 差异点

| 维度 | `renderFbinBank`（V5.0.6，L4869–5098） | 本视图 `renderRoleCodes` |
|---|---|---|
| 同构·入口 | `renderX(){ box 占位 → 异步拉 → paint }` | ✅ 完全一致 |
| 同构·消息行 | `fbinBankPaintMsg(t)` 写 `#fbin-import-msg` | ✅ `roleCodesMsg(t)` 写 `#rc-msg` |
| 同构·版本递增 | `fbinBankNextVer` → `bank_version+1` 写回 | ✅ `roleCodesNextVer` → 文档 `ver+1` |
| 同构·受限词闸 | `fbinBankBannedHits(obj)` 导出/导入前拦 | ✅ `roleCodesBannedHits(obj)` 发码备注与码值前置拦（仅扫 `note`/`issuedBy`，码值本身是 `[A-Z0-9-]` 无风险） |
| 同构·写回通道 | `apiPost('/api/submit/fhes_fbin_deep_bank',{id,kind,map,ver,at})` | ✅ `apiPost('/api/submit/fhes_role_codes',{…})` |
| **差异·读通道** | `cl.database.from('fhes_fbin_deep_bank').select('*').order(...)` | ❌ 改为 `apiGet('/api/all').submits['fhes_role_codes']`。理由：①读通道必须与写通道同源（否则 ver 仲裁口径不一致）②`order()` 依赖 PostgREST 语义，本环境未验证；③`pmSaveCloud`/`consGrantAdvisor` 已实证 `apiGet('/api/all')` 可用 |
| **差异·并发** | 题库是「整体替换」，后写赢即可 | ❌ 码表是「增量集合」，必须**先 GET 再写**，否则并发发码会互相吞掉（`ver` 仲裁只保证不倒退，不保证合并） |
| **差异·双表** | 单表 | 码列表 + 使用记录需 join 两张表 → `roleCodesLoadCurrent` 一次 `apiGet('/api/all')` 同时取两表，避免两次往返 |
| **差异·无需导入导出** | 有文件式导入/JSON 粘贴 | 无：码是短字符串，表单逐条录入更安全（避免整表覆盖事故） |
| 差异·合规红线 | 无 | 收回/停用属「权限变更」，按钮需二次确认（`confirm()` 原生即可） |

### 5.4 顾问端函数清单

| 函数 | 职责 | 类比 |
|---|---|---|
| `roleCodesLoadAll()` | `apiGet('/api/all')` 一次取 `fhes_role_codes` + `fhes_role_grants` | `fbinBankLoadCurrent` |
| `roleCodesNextVer(rec)` | `(rec.ver\|\|0)+1` | `fbinBankNextVer` |
| `roleCodesSaveCloud(patchFn, msg)` | 现拉→改 map→ver+1→POST→重绘；失败提示「下发失败，请检查云端连接后重试。」 | `pmSaveCloud`（L1259）+ `consGrantAdvisor`（L7427） |
| `renderRoleCodes()` | 占位 → 拉 → `roleCodesPaint` | `renderFbinBank`（L4969） |
| `roleCodesPaint(box, d)` | 四卡拼装 | `fbinBankPaint`（L4935） |
| `roleCodeGen(role)` | 生成随机码（后期）：`H-`+角色 3 字母+`-`+6 位 base32（去 I/O/0/1） | 新增 |
| `roleCodeIssue()` | 读表单 → 校验（码值格式/有效期/次数/备注受限词）→ `SaveCloud` 追加 | `fbinBankDoImport` |
| `roleCodeDisable(code)` / `roleCodeRevoke(code)` | 状态迁移 | 新增 |
| `roleCodesUsagesHtml(d)` | 由 grants 反查渲染 ④ 卡 | `fbinBankQuestionsHtml` |
| `roleCodesBannedHits(obj)` | 复用 `FBIN_BANNED_WORDS`（L4868）做备注扫描 | `fbinBankBannedHits`（L4870） |

---

## §6 与既有机制的冲突清单与消解

| # | 冲突 | 位置 | 处置 |
|---|---|---|---|
| 6.1 | `openRoleIntentQuiz` 的 `advisor` 选项与新码通道语义重复，且会调 `svcRequestAdvisor` 造成双申请 | L10165–10186，`opts` @L10168–10173 | `advisor` 选项的 `d` 改为「向客户提供咨询服务。需机构发放**角色授权码**，或提交机构审核申请。」`saveRoleIntent`（L10188）中 `choice==='advisor'` 分支改为：先开 `openRoleCodeModal('advisor')`，弹窗内提供「没有码？提交审核申请」次级按钮（调既有 `svcRequestAdvisor()`）。personal/family/entrepreneur 三支**保持原样**（数据门槛路径不废） |
| 6.2 | `manual.L2/L3` 仍由客户端可写，与码授予并存 | `canShowLevel` L10119、`recomputeUnlock` L10113–10114 | 码通道 **⛔ 绝不写 `manual`**，独立键域。`manual` 维持现状不动（属既有历史面，见裁定项 **R-3**） |
| 6.3 | `recomputeUnlock()` 每次都 `saveFhesLevel(s)`，可能覆盖码授予 | L10111–10118 | 码授予**不落 `fhesLevelState`**（骨架 b：只读内存镜像）→ 结构上不可能被覆盖。同时 `evalLevel2/3` 保持纯数据语义，避免 `recomputeUnlock` 把码授予持久化后无法撤销 |
| 6.4 | `applyNavVisibility` 只认 `data-level` | L10212–10217 | 追加 `data-role` 分支（骨架 ④），`data-level` 逻辑零改动；`data-level="L4"` 因 `canShowLevel('L4')` 恒 false 而恒隐藏（原有行为保持） |
| 6.5 | `enterApp` 在密码链（`doLogin` L1337）与短信链（`authAfterLogin` L14403）两处调用 | L1351 | 钩子只加在 `enterApp` 内部一处 → **两链天然覆盖**，不需分别改 |
| 6.6 | `doLogout` 是否清本地授予镜像 | L1344–1350 | **必须清内存镜像与展示缓存**（否则 A 用户登出后 B 用户登录会继承 A 的 `roleGrantOf` 结果）。`roleLogoutCleanup()` 于 L1348 `localStorage.removeItem(AU.session)` 之前插入，置 `ROLE_GRANT_MEM.sessionOk=false` + `grants={}` + 删 `fhes_role_cache_<uid>`。`fhes_role_pick_<uid>` / `fhes_role_landing_<uid>` 按 uid 分键，**保留不清**（多账号互不干扰） |
| 6.7 | `renderMine` L4163 的 `svcGrantPull().then(()=>renderMine())` 递归刷新，若 `roleGrantPull` 也触发 `renderMine` 会无限循环 | L4163 | 约束：`roleGrantPull` **绝不**主动调 `renderMine`；`renderMine` 内的角色卡只读镜像渲染。镜像变化后的刷新由 `roleGateBoot`/`roleSwitchTo`/`roleCodeRedeem` 显式触发，且加 `_roleRenderGuard` 布尔锁 |
| 6.8 | 每次 `renderMine` 都 `apiGet('/api/all')`，与 `svcGrantPull` 重复往返 | L4163 + 新 `roleGrantPull` | `roleGrantPull` 内置 2,000 ms 去抖（`_rolePullAt`），命中窗口直接返回既有 mirror；`svcGrantPull` 与 `roleGrantPull` 由 `roleGateBoot` 同轮串行，避免 `/api/all` 双发 |
| 6.9 | 「已解锁老用户不掉级」与 fail-closed 的张力 | `roleGrantOf` 快照保鲜 | 三档定论（R-2，主理人已裁定）：①跨冷启动/重新登录**拉取失败** ⇒ L2/L3/L4 一律不可见；②跨冷启动**拉取成功** ⇒ 可见（L4 300 s 内有效）；③同一会话内 pull 成功后断网 ⇒ L2/L3 快照保鲜 ≤30 天（`ROLE_TTL_ROLE`）、L4 300 s 后失效。**数据门槛路径完全不受此影响** → 老用户真不掉级 |
| 6.9b | 30 天 TTL 的口径陷阱（返工订正） | `roleGrantOf` 第一道门 | 旧稿把 30 天写成「离线宽限」——与 `online!==true` 首道门**自相矛盾**（跨冷启动离线时 TTL 检查永远走不到）。已改为 `sessionOk`（只升不降，随进程重置）+ `fetchedAt`（保鲜计时）双字段：30 天仅对「**本会话已成功拉到过**」的快照生效 |
| 6.10 | `#homeSubNav` 已有 5 个按钮（`.hs-btn{flex:1;min-height:44px;font-size:14px}` L59），再加会挤压 | HTML L443–452 | **不往 `homeSubNav` 加按钮**。角色入口独立为 `#roleSwitchBar`（`overflow-x:auto;white-space:nowrap`，chip 不 flex:1）。专属工作台通过切换条进入，不占子页签名额 |
| 6.11 | 受限词表（154 项，见 `06-合规词表/合规修改说明_代码层V1.0_20260813.md`）禁入 | 全客户端/顾问端 | 新增文案一律用中性词：「角色授权码」「家庭主理人」「创业者」「咨询师」「专属工作台」「入口关闭」「授权已收回」。⛔ 「验证码」一词仅限登录页短信码场景，本特性禁用；⛔ 词表内任一词不得出现在界面文案、`note` 备注、`issuedBy`、按钮与提示语中（发码备注亦经 `roleCodesBannedHits` 前置拦截） |
| 6.12 | `#94A3B8` 硬编码禁用 | 新 UI | 一律 `var(--color-text-subtle)`；既有 `--text-light` 变量继续可用 |
| 6.13 | 顾问端 `PAGE_PERM` 追加位置被 `_smoke_v39123_basecond.js:96` 的 `basecond:0}` 正则约束 | L1375 | `rolecodes:1` **插在 `basecond:0` 之前**（见 5.1 第 4 行） |
| 6.14 | `_smoke_v3990_ui.js` **L131** 断言 `cc("{g:'产品与系统',ids:['prodops','users','tags','rulesalgo','datamgr']}")>=1` —— 该精确串**在 V5.0.6 加入 `fbinbank` 时已被破坏**（现为 `…,'datamgr','fbinbank']}`）；同脚本 L110 断言 `c('<span')===571`、L116 断言 `FHES 客户端 V4.79.0`，均远落后于现状 | 门禁债 | 本版**不修**该脚本（属他轮遗留），但必须：①QA 报告里标注「已存在红」；②本版改 `NAV_GROUPS` 后该断言的失败原因会多一条，不得归因为 V5.0.7 引入（见 `docs/_GATE_DEBT.md`，R-4 落地） |
| 6.15 | `_smoke_v61_personal.js` 双重失效：①**L13** `require('./_p61_vmstub.js')` **文件不存在** → 首行崩；②**L134** `F2 家庭版体积 ≤ 1,520,000 B` 阈值早于 V5.0.6 的 1,560,000 口径（实测 1,559,369 已越线）；③**L133** `F1 个人版 < 1,480,000 B` 在 V5.0.7 净增后需复核 | 门禁债 | 本版修 `_build.js`/`_preflight_local133.js`/`_verify_online_v507.js` 三处闸值；`_smoke_v61_personal.js` **不修**（登记于 `docs/_GATE_DEBT.md`）；若将来复活，F1/F2 必须改为从 `_build.js` 读 `DEFAULT_MAX_BYTES`（与 `_smoke_v41_migration.js:294` 的既有做法一致） |
| 6.16 | `cl.rpc()` 恒不 settle | 全链路 | 全部走 `apiGet`/`apiPost`；`roleGrantPost` 用 `apiPost('/api/submit/fhes_role_grants', …)`，与 `svcRequestAdvisor`（L10258）同形 |
| 6.17 | 码通道可被伪造（无服务端函数） | 架构性 | 见 §1.5：明示防伪等级 = 既有 `l3Commit` 同级；码表只读 + 云端状态否决 + L4 300 s TTL 三重加固，不降低已有档位 |

---

## §7 资产闸增量估算

### 7.1 测算方法（可复现）

```bash
# 以「同构模块实测字节」为基准，避免拍脑袋
python - <<'PY'
import io
c=io.open('publish-consultant/fhes-consultant-platform.html',encoding='utf-8').read().split('\n')
seg='\n'.join(c[4869:5098]); print('FBIN 管理视图 L4870-5098 =',len(seg.encode()),'B /',229,'行')
c2=io.open('publish-client-v412/fhes-workspace.html',encoding='utf-8').read().split('\n')
for a,b,n in [(10263,10380,'SVC 台 UI 四模块'),(10147,10202,'角色意向卡+弹窗+提交'),(10381,10510,'L2 家庭工作台五模块'),(5155,5185,'switchHomeSub')]:
    print(n, len('\n'.join(c2[a-1:b]).encode()),'B /',b-a+1,'行')
PY
```

**实测基准**

| 模块 | 字节 | 行数 | B/行 |
|---|---|---|---|
| 顾问端 FBIN 管理视图（L4870–5098） | **13,350 B** | 229 | 58.3 |
| 客户端 SVC 台 UI 四模块（L10263–10380） | 7,525 B | 118 | 63.8 |
| 客户端角色意向卡+弹窗+提交（L10147–10202） | 4,055 B | 56 | 72.4 |
| 客户端 L2 家庭工作台五模块（L10381–10510） | 8,979 B | 130 | 69.1 |
| 客户端全文均值 | 1,581,756 B | 20,446 | 77.4（含 CSS/数据，JS 行偏短） |

### 7.2 客户端净增估算

| 块 | 行数量级 | B/行 | 估算 |
|---|---|---|---|
| 常量 + 规范化 + 格式校验（fn 1–3） | 55 | 70 | 3,850 B |
| 拉取 + 镜像（fn 4） | 65 | 70 | 4,550 B |
| 判定 + 并集（fn 5–6） | 50 | 70 | 3,500 B |
| 兑换 + 授予（fn 7–8） | 85 | 72 | 6,120 B |
| 首登/落地/登出（fn 9–11、19） | 70 | 70 | 4,900 B |
| 两个弹窗（fn 12–13，HTML 密集） | 120 | 80 | 9,600 B |
| 切换条 + 专属页 + 状态卡（fn 14–18） | 105 | 75 | 7,875 B |
| 既有 6 函数改造（骨架 ①–④ + 1 行门禁 + 钩子） | 30 | 70 | 2,100 B |
| **小计（真源）** | **≈580 行** | — | **≈42,500 B × 折算** |

上方逐块相加 = 42,495 B，但该值含「实现期会大幅精简」的弹性（弹窗 HTML 可复用既有 `.ri-opt`/`modal-actions` 样式类）。按同类模块实测口径（FBIN 229 行仅 13,350 B，即模板化后 58 B/行）折算：

> **客户端净增区间：18,000 – 27,000 B（中位 22,500 B）**

### 7.3 部署产物（family.html）换算

`family.html / 真源 = 1,559,369 / 1,581,756 = 0.9859`（CSS-only min + JS 注释剥离；新增代码的注释会被剥掉，故折算率取 `0.90–0.95` 作用于「新增部分」）：

| 情形 | 部署产物预估 | 与现闸 1,560,000 对比 |
|---|---|---|
| 下限 18,000 × 0.90 | 1,559,369 + 16,200 = **1,575,569** | 已越线 15,569 |
| 中位 22,500 × 0.92 | 1,559,369 + 20,700 = **1,580,069** | 已越线 20,069 |
| 上限 27,000 × 0.95 | 1,559,369 + 25,650 = **1,585,019** | 已越线 25,019 |

### 7.4 建议新闸值

| 口径 | 现值 | **建议新值** | 余量 |
|---|---|---|---|
| `_build.js` `DEFAULT_MAX_BYTES` + 两个 `maxBytes` | 1,560,000 | **1,590,000** | 上限情形 1,585,019 → 余 4,981 B |
| `_preflight_local133.js`（L65 余量行 + L72 断言） | 1,560,000 | **1,590,000** | 同上 |
| `_verify_online_v507.js` `ASSET_CAP`（新建，承接 v505/v506） | 1,560,000 | **1,590,000** | 同上 |
| `publish-personal/family.html` 现况 | 1,559,369（余 **631 B**） | — | 631 B 连一个弹窗都放不下，**必须抬闸** |

**取整理由**：上限情形 1,585,019 → 向上取 5,000 的倍数 = 1,590,000（余 4,981 B）。⛔ 但仍须遵守既有纪律「**优先剥离、剥离尽仍越线再慎抬闸**」：施工时先按 §7.5 做一次剥离，剥离后实测再定；若实测 ≤1,585,000 可改抬至 **1,585,000**（余量更紧但口径更诚实）。

### 7.5 优先剥离清单（抬闸前必做）

| 可剥离项 | 预估节省 | 风险 |
|---|---|---|
| 新弹窗不新建样式，复用 `.ri-opt`/`.modal-actions`/`.mini-btn` | 800–1,500 B | 无 |
| `renderRoleWorkspace` 复用既有三个工作台函数，不复制内容 | 3,000–6,000 B | 无 |
| 新函数注释只留 5 条铁律级注释（其余靠 changelog） | 1,200–2,000 B | 无（`family.html` 反正剥注释） |
| 错误提示文案抽成 `ROLE_MSG` 常量表 | 400–800 B | 无 |

### 7.6 顾问端净增估算（无资产闸，仅记录）

顾问端 `_build.js` TARGETS 中 `src/consultant` **未设 `maxBytes`** → 无闸，不需抬闸。

| 块 | 行数 | B/行 | 估算 |
|---|---|---|---|
| 五处登记（容器/NAV/组/权限/分发） | 6 | 60 | 360 B |
| 读+写+版本仲裁（`roleCodesLoadAll`/`NextVer`/`SaveCloud`） | 90 | 62 | 5,580 B |
| `roleCodesPaint` 四卡（HTML 密集） | 160 | 62 | 9,920 B |
| 发码/停用/收回/使用记录/生成器 | 110 | 62 | 6,820 B |
| **合计** | **≈366 行** | — | **≈22,700 B（区间 16,000–23,000）** |

> 顾问端预估区间 **16,000 – 23,000 B**，760,980 → ≈ **777,000–784,000 B**。

---

## §8 门禁断言清单（交 QA，G-01 起共 32 条）

> 载体：新建 `_pw_v507_roleauth.js`（正向）+ `_pw_v507_roleauth_mutation.js`（变异）+ 复用 `_preflight_local133.js` / `_chk_syntax.js` / `_smoke_compliance.js`。
> 「变异靶点」= 把该处代码改坏后，**本断言必须变红**（否则断言是假绿）。

### A 类 · 静态锚点（11 条）

| 编号 | 断言内容 | 变异靶点 |
|---|---|---|
| G-01 | 客户端存在 `function roleCodeNorm(` 且含 `toUpperCase` 与破折号归一 | 删掉 `toUpperCase()` → 必红 |
| G-02 | `roleCodeFormatOk` 正则字面为 `^[A-Z]{1,3}-[A-Z]{2,6}-\d{2,3}$` | 把 `{2,6}` 改 `{1,6}` → 必红 |
| G-03 | `var ROLE_GRANT_MEM=` 存在且含 `sessionOk:`、`lastPullOk:`、`fetchedAt:`、`codes:`、`grants:` 五字段（⛔ 不含 `online:` 字段——`online` 语义已废弃） | 删 `sessionOk` 字段、或改回 `online:` → 必红 |
| G-04 | `roleGrantOf` 函数体内 **不含** `localStorage` / `load(` 字样（铁律可静态证伪） | 插入 `load(PREFIX+…)` → 必红 |
| G-05 | `canShowLevel` 内保留 `if(L==='L4')return false;` | 改为 `return !!s.L4` → 必红 |
| G-06 | `canShowSvc` 函数体含 `SVC_GRANT_TTL` **且** `roleGrantOf('advisor')` | 删掉任一路 → 必红 |
| G-07 | 客户端 **零** `<div class="page" id="page-` 之外的 `id="roleSwitchBar"` / `id="homeSubRole"` 缺失即红（两容器必须存在） | 删 `#homeSubRole` → 必红 |
| G-08 | `HOME_SUB_MAP` 含 `role:'homeSubRole'`，且 `HOME_SUB_ALIAS` 含 `workspace:'role'` | 删 map 项 → 必红 |
| G-09 | 顾问端 `NAV_ITEMS` 含 `{id:'rolecodes',n:'角色授权码'`；`PAGE_PERM` 含 `rolecodes:1` **且** `basecond:0}` 仍在末尾 | 把 `rolecodes:1` 追加到 `basecond:0` **之后** → `_smoke_v39123_basecond.js:96` 必红 |
| G-10 | 顾问端 `NAV_GROUPS` 的「产品与系统」组含 `'rolecodes'` | 删 → 必红 |
| G-11 | 客户端四戳互锁：`FHES 客户端 V5.0.7`（L589）、`version: 'V5.0.7'`（L742）、`version:'V5.0.7'`（L7398）、`FHES_CHANGELOG='V5.0.7`（L754）四者同时存在且 `V5.0.6` 客户端戳零残留；顾问端 `FHES 顾问工作台 V5.0.7`（L500）存在且 `V5.0.6` 零残留 | 任一处漏改 → `_preflight_local133.js V5.0.7` 必红 |

### B 类 · 运行期行为（10 条）

| 编号 | 断言内容 | 变异靶点 |
|---|---|---|
| G-12 | vm 内：`ROLE_GRANT_MEM.sessionOk=true` + `fetchedAt=Date.now()` + `grants.family.state='granted'` + `codes['H-FAM-01'].status='active'` → `canShowLevel('L2')===true` | `roleGrantOf` 的 `state!=='granted'` 改 `===`（反转判断）→ 必红 |
| G-13 | 同上但 `maxUses=1, usedCount=1` → `canShowLevel('L2')===false` | 删掉次数判断 → 必红 |
| G-14 | 同上但 `validTo=now-1000` → `false` | 删有效期判断 → 必红 |
| G-15 | 同上但 `boundUid='other-uid'` → `false` | 删 `boundUid` 判断 → 必红 |
| G-16 | **并行无先后**：仅 `grants.entrepreneur` granted（无 family、无 `s.L2`）→ `canShowLevel('L3')===true` 且 `canShowLevel('L2')===false` | 在 `canShowLevel('L3')` 里加 `&& s.L2` 前置 → 必红 |
| G-17 | **可同时持有**：family + entrepreneur 双授予 → L2 与 L3 同时 true，`curLevel()==='L3'` | `curLevel` 写成 `if...else if` 吃掉一支 → 必红 |
| G-18 | **L4 双通道 OR**：①仅 `SVC_GRANT_MEM` 通过 → `canShowSvc()===true`；②仅 `grants.advisor` 通过 → `canShowSvc()===true`；③两者都无 → `false` | 把第二路写成 `&&`（与）→ 必红 |
| G-19 | **L4 恒不认 canShowLevel**：`manual.L4=true` 且 `s.L4=true` → `canShowLevel('L4')===false` 且 `canShowSvc()===false` | 骨架 ① 删 L4 早退 → 必红 |
| G-20 | **收回即关闭**：`codes[code].status='revoked'` → `canShowLevel('L2')===false`；但 `s.L2=true`（数据门槛）时仍 `true`（老用户不掉级） | 把码表状态判断删掉（只认授予记录）→ 前段必红；把 `s.L2` 分支删掉 → 后段必红 |
| G-21 | **反后门**：只写 `localStorage['fhes_role_cache_x']={granted:true}` 且 `ROLE_GRANT_MEM.sessionOk=false` → `canShowLevel('L2')===false` **且** `canShowSvc()===false` | `roleGrantOf` 里插入读缓存分支（或把 `sessionOk!==true` 判断删掉）→ 必红 |

### C 类 · fail-closed（5 条）

| 编号 | 断言内容 | 变异靶点 |
|---|---|---|
| G-22 | `cloudReady()` 返回 false 时 `roleCodeRedeem('family','H-FAM-01')` → `{ok:false,reason:'offline'}`，且**不发任何 POST**（spy `apiPost` 调用数 = 0） | 把 `if(!cloudReady())` 的早退删掉 → 必红 |
| G-23 | **R-2 三档定论逐档断言**：①冷启动 `sessionOk=false` → `roleGrantOf('family').granted===false`；②`sessionOk=true` + `fetchedAt=now` → `true`；③`sessionOk=true` + `fetchedAt=now-301000` 时 `roleGrantOf('advisor').granted===false` 而 `roleGrantOf('family').granted===true`；④`roleGrantPull` 失败后 `sessionOk` **仍为 true**（不回翻） | ①首道门改成 `false` ②③ttl 判断写 `<` 或 L4 错用 `ROLE_TTL_ROLE` ④失败分支里加 `sessionOk=false` → 各自必红 |
| G-24 | 格式非法码（`'hfam01'`/`'H-FAM-1'`/空）→ `reason:'format'`，且**不请求云端** | 删 `roleCodeFormatOk` 前置 → 必红 |
| G-25 | 校验顺序：`status==='disabled'` 时错误必须是 `'disabled'`（不得先报 `'expired'`） | 调换两个 `if` 顺序 → 必红 |
| G-26 | `doLogout` 后 `ROLE_GRANT_MEM.sessionOk===false` 且 `grants` 为空对象 | 删 `roleLogoutCleanup()` 调用 → 必红 |

### D 类 · 变异靶点专项（4 条，独立脚本）

| 编号 | 断言内容 | 变异靶点 |
|---|---|---|
| G-27 | 资产闸：部署产物 ≤ 1,590,000 B，且 `_build.js` `DEFAULT_MAX_BYTES` 与 `_preflight_local133.js` 阈值与 `_verify_online_v507.js` 的 `ASSET_CAP` **三处相等** | 任一处漏改 → 必红 |
| G-28 | 受限词：客户端+顾问端新增代码与 `rolepick`/`roleCodeModal`/`roleSwitchBar` 文案零命中 154 词表；且全库 `color:#94A3B8` 计数为 0 | 文案里塞一个禁用词 → `_smoke_compliance.js` 必红 |
| G-29 | 顾问端 `roleCodesSaveCloud` 必须是「先 GET 后 POST」：静态断言函数体内 `apiGet('/api/all')` 出现在 `apiPost('/api/submit/fhes_role_codes'` **之前**；运行期断言并发两次发码后 map 含 2 条（不丢码） | 改成「本地拼 map 直接 POST」→ 两条都必红 |
| G-30 | L4 客户层级标识一律 `SVC_*`/`role*` 前缀：新增标识符中不得出现独立的 `L4` 字面量作标识符（`data-level="L4"` / 注释内的 `L4` 不算） | 新增 `var L4_UNLOCKED=true` → 必红 |

### E 类 · 返工回归断言（2 条，2026-10-29 返工新增）

| 编号 | 断言内容 | 变异靶点 |
|---|---|---|
| G-31 | **收回态必须 `granted:false`**：`sessionOk=true` + `grants.advisor.state='granted'` + `codes[C].status='revoked'` → `roleGrantOf('advisor')` 返回 `{granted:false,why:'revoked',hadCode:C}`，且 `canShowSvc()===false`、`canShowLevel('L2')===false`（family 同构）；同时断言 `roleGrantOf` 返回值中**不存在** `granted:true && why==='revoked'` 的组合（双关语义禁用） | 把 `return {granted:false,why:'revoked'…}` 改回 `granted:true` → 本地必红 + `canShowSvc` 必红（这就是 2026-10-29 首轮缺陷一） |
| G-32 | **`_pmAllCache` 复用生效**：vm 内预置 `_pmAllCache={db:<fixture>,at:Date.now()}`，spy `apiGet`，调 `roleGrantPull(false)` → `apiGet` 调用数 **0** 且 `sessionOk===true`、`grants` 已填充；再 `roleGrantPull(true)`（force）→ `apiGet` 调用数 **1** | 删掉 5 s 复用分支（或让 `force` 也吃缓存）→ 必红；`sessionOk` 在缓存命中路径未置 true → 必红 |

---

## §9 施工顺序

| 阶段 | 任务 | 产物 | 依赖 | 可否并行 |
|---|---|---|---|---|
| **P0** | 裁定确认 R-1~R-4（§10）；门禁债登记（6.14/6.15 只登记不修） | 主理人回执 | — | — |
| **P1** | 顾问端码管理视图（§5） | `publish-consultant/fhes-consultant-platform.html` 真源改动 | P0 | ✅ 可与 P2 并行（不同文件，零交叉） |
| **P2** | 客户端数据层 + 判定层（§2.2 fn 1–8、§3.3 骨架 ①②③④） | `publish-client-v412/fhes-workspace.html` | P0 | ✅ 与 P1 并行 |
| **P3** | 客户端闸 + UI（§2.2 fn 9–19、§2.1 A/B/E/F 六处锚点） | 同上 | P2 | ❌ 线性依赖 P2（同文件，避免冲突） |
| **P4** | 剥离冲刺（§7.5）→ 实测体积 → **定闸值** | `_build.js` / `_preflight_local133.js` 口径 | P3 | ❌ |
| **P5** | 四戳互锁 V5.0.7（客户端 4 处 + 顾问端 1 处）+ changelog | — | P3 | ❌ |
| **P6** | **副本同步（时点关键）** | 见 9.1 | P4, P5 | ❌ |
| **P7** | 门禁跑批 + 变异（§8 G-01~G-32） | `_pw_v507_roleauth.js` + `_mutation.js` + `_verify_online_v507.js` | P6 | ❌ |
| **P8** | 部署授权申请 + 线上取证 | — | P7 全绿 | ❌ |

### 9.1 副本同步时点与顺序（**必须严格按序，且全在 P4/P5 之后**）

**客户端（四副本）**

```
① 编辑 publish-client-v412/fhes-workspace.html   ← 唯一可编辑真源
② cp ① → fhes-workspace.html（包根）              二进制安全 cp，md5 必须 == ①
③ cp ① → publish-client/fhes-workspace.html        md5 必须 == ①
④ node _minify_css_only.js（输入 ③ 或包根，输出 publish-personal/family.html）
   ⛔ 禁用 v412 的 fhes_minify.js（会重排/合并声明，破坏 md5 对账口径）
   ⛔ 禁跑 _build.js
⑤ 对账：①②③ md5 全等；④ md5 必须 ≠ ①（CSS 已压）；④ 体积 ≤ 新闸值
```

**顾问端（三副本）**

```
① 编辑 publish-consultant/fhes-consultant-platform.html
② cp ① → fhes-consultant-platform.html（包根）
③ cp ① → publish-personal/index.html
④ 对账：三者 md5 全等（实测 2c49bfbf → 升版后应为同一新 md5）
```

**时点铁律**：门禁脚本读的是**包根副本**（`_smoke_compliance.js`、`_preflight_local133.js` 均读包根），故 **必须先同步再跑批**，否则全线假红（V5.0.6 已踩过）。

### 9.2 禁止清单（违反即返工）

| # | 禁止项 |
|---|---|
| 1 | 禁跑 `_build.js`（`src/` 已分叉） |
| 2 | 禁改 `fhes-data.28a5157fbb2c.js`（基线 `bd0d5f9e` / 353,088 B） |
| 3 | 禁新增 `color:#94A3B8`，须用 `var(--color-text-subtle)` |
| 4 | 禁把「角色授权码」写成「验证码」 |
| 5 | 禁用 `cl.rpc()` |
| 6 | 禁在 `canShowLevel('L4')` / `canShowSvc()` 引入 localStorage 直读 |
| 7 | 禁把码授予写入 `manual.L2/L3` 或 `evStore.l3Commit` |
| 8 | 禁把 `rolecodes:1` 追加到 `PAGE_PERM` 的 `basecond:0` 之后 |
| 9 | 禁在 `#homeSubNav` 内新增按钮（改独立 `#roleSwitchBar`） |

---

## §10 主理人裁定定稿（R-1 ~ R-5）

> 状态：**全部已裁定，本节为定稿口径，施工按此实现，不再待议。**

| 编号 | 裁定结论 | 落点 |
|---|---|---|
| **R-1** | **接受客户端可伪造的防伪上限**，与 V5.0.4 `L3_COMMIT_SALT` 同级（本地特征门 + 云端可审计），本期**不立项**服务端函数。代码注释必须明示：`roleCodeRedeem` 首行写「本判定为客户端本地特征门，非服务端权威」；`roleGrantPost` 同上 | `roleCodeRedeem` 骨架 (a) 首行注释、`roleGrantPost`（新增，C 段）；对照 `commitL3Intent` L10098、`L3_COMMIT_SALT` L10086 |
| **R-2** | **三档定论**（见下表），`ROLE_TTL_ROLE=2592000000` 保留但语义 = 「**会话内快照保鲜上限**」，**不是离线宽限** | `roleGrantOf` 首两门（骨架 b）、`ROLE_GRANT_MEM.sessionOk`（§2.2 行 3） |
| **R-3** | **不动 `manual.L2/L3`**（`canShowLevel` L10119 现状保留），列入 V5.1 与 R1' 同源治理。本版靠 **G-19 / G-21 / G-31** 把 L4 与码通道锁死 | `canShowLevel` L10119 不改该分支 |
| **R-4** | **采纳**：两条既存门禁红不纳入本版准入；**不删文件、不修断言**；在 `docs/_GATE_DEBT.md` 登记为「已知假红·历史债·勿作判据」（本设计已同步产出该文件） | `docs/_GATE_DEBT.md` ｜ 涉及 `_smoke_v3990_ui.js`（L110 / L116 / **L131**）、`_smoke_v61_personal.js`（**L13** / L133 / **L134**） |
| **R-5** | **采纳**独立 `#roleSwitchBar`，**不动** `#homeSubNav` 与 `.hs-btn` CSS | HTML L452 后新增容器；CSS 零改动 |

**R-2 三档真值（施工口径，与 §3.2 行 14/14b/15/15b/15c 一致）**

| 场景 | L2/L3 | L4 |
|---|---|---|
| 跨冷启动 / 重新登录，联网拉取**失败** | **不可见**（fail-closed） | **不可见** |
| 跨冷启动 / 重新登录，联网**成功** | 可见 | 可见（300 s 内有效） |
| **同一次会话内**，拉取成功后断网 | 可见，最长 30 天快照保鲜 | 300 s 后失效，需重新拉取 |

实现约束（三条，缺一即违约）：
1. `ROLE_GRANT_MEM.sessionOk` **只由成功置 true，失败永不回翻**（失败只写 `lastPullOk=false`）——否则「会话内断网保持可见」不成立；
2. `sessionOk` 随 **进程/页面会话**重置（`roleMirrorReset()` 在模块初始化与 `doLogout` 各调一次）——这是「跨冷启动严格 fail-closed」的唯一实现点；
3. `fetchedAt` **只在真实拉取成功时**更新（`_pmAllCache` 命中路径不更新），保证保鲜计时诚实。

---

## §11 勘误清单（返工订正记录 · 2026-10-29）

| # | 章节 | 原稿 | 订正后 | 性质 |
|---|---|---|---|---|
| E-01 | §0 表 | 任务书给 `REPORT_BASELINE.version` = L7281 | 实测 **L7398**（`var REPORT_BASELINE = {` @L7397） | 行号勘误（已在 §0 标 ❌ 并给实测值；§2.1 已引用 L7398） |
| E-02 | §2.4 骨架 (b) | 收回态 `return {granted:true,why:'revoked'}` | **`return {granted:false,why:'revoked',hadCode:<码>}`** —— `granted` 是唯一放行语义位，禁止双关 | ★ 安全缺陷订正（配 G-31） |
| E-03 | §4.1 第 16 步 | 「`granted` 字段单独表达"曾有"，`why` 表达"已失效"」 | 删除该表述，改为「`granted:false` 是唯一放行语义位；「曾有」由 `why==='revoked'` + `hadCode` 表达」 | ★ 同上（双关语义清除） |
| E-04 | §2.2 行 3、§2.4 骨架 (a0)/(a)/(b)、§3.1 C 行、§3.4 第 2/3/4/5 点、§4.2 Mermaid、§6.6、§6.9、§8 G-03/G-12/G-21/G-23/G-26 | 镜像字段 `online` | 拆为 **`sessionOk`**（本会话是否成功拉到，只升不降，随进程重置）+ **`lastPullOk`**（仅 UI），`online` 字段**废弃** | ★ 逻辑缺陷订正（原稿 `online!==true` 首道门使 30 天 TTL 永远走不到） |
| E-05 | §2.2 行 5、§3.1 C 行、§3.2 行 14/15、§6.9 | 「30 天离线宽限」 | 「**会话内快照保鲜上限**」；§3.2 行 14/15 拆为 **14 / 14b / 15 / 15b / 15c** 五行 | ★ 口径订正（R-2 定论） |
| E-06 | §2.2 行 8/9/10、§2.3、§6.6、§8 G-21 | `u_<uid>_fhes_rolegrant_cache` / `u_<uid>_fhes_rolepick` / `u_<uid>_fhes_landing` / `u_<uid>_fhes_role_rev_seen` | **`fhes_role_cache_<uid>` / `fhes_role_pick_<uid>` / `fhes_role_landing_<uid>` / `fhes_role_rev_seen_<uid>`** —— 一律不带 `wb_fhes_` 前缀，**不入 B6 同步域**（入域会造成双设备抢焦点并污染 LWW 仲裁），与既有 `fhes_advisor_grant`、`fhes_product_master` 的非前缀范式一致 | ★ 命名口径订正（架构口径优先于 PRD） |
| E-07 | §2.2 行 4、§2.4 新增骨架 (a0) | `roleGrantPull` 每次直发 `/api/all` | 复用 **`_pmAllCache`（L6515 `{db,at}`）**：`!force && now-at<5000` 且 `db` 非空 → 直接复用、**零请求**；成功后回写缓存供 `applyProductMaster` 共用。避免冷启动第 4 路全量下发（现已有 `svcGrantPull` / `applyProductMaster` / `roleGrantPull` 三路） | 性能优化（配 G-32） |
| E-08 | §2.3 表 | 无「码已被收回」「跨冷启动未拉成功」行 | 新增两行 fail-closed 条目，`why` 分别 `'revoked'`（带 `hadCode`）与 `'nopull'` | 完备性 |
| E-09 | §6.9 | 单行「双阈值」 | 拆为 6.9（三档定论）+ **6.9b**（口径陷阱留痕，供后续维护者看懂为何不用 `online`） | 可维护性 |
| E-10 | §8 | 共 30 条 | **共 32 条**，新增 **E 类**：G-31（收回态 `granted:false`）/ G-32（`_pmAllCache` 复用生效） | 断言补强 |
| E-11 | §10 | 「需主理人二次裁定 R-1~R-5」 | 改为「**主理人裁定定稿**」，五条全部落实为可实现口径 + R-2 三档复述 + 三条实现约束 | 状态订正 |

**行号复核结论**：§0 表内 30 项锚点已于首轮逐条 grep 实测；本轮复核未发现新增偏差（E-01 已在首轮订正，`§2.1`/`§2.4` 引用均为 L7398）。§2.1 表内行号（L452/L606/L10261/L10263/L5140/L5142/L5155/L1351/L3740/L4162/L5772/L1344）均与 `§0` 实测表一致。

---

## 附：交付自检

| 检查项 | 结论 |
|---|---|
| 版本号 V5.0.7 | ✅ 全文统一 |
| 四戳位置（客户端 L589/L742/**L7398**/L754；顾问端 L500） | ✅ 已实测校正 |
| 受限词 | ✅ 本文与建议文案零命中（用「咨询师」「专属工作台」「角色授权码」） |
| `fhes-data.*.js` 未触碰 | ✅ 仅引用其 md5/体积作对账 |
| `color:#94A3B8` | ✅ 新增建议一律 `var(--color-text-subtle)` |
| L4 标识 `SVC_*` 前缀 | ✅ 新增标识符 `role*` / `ROLE_*`，无 `L4_` 前缀常量 |
| 资产闸建议新值 | **1,590,000 B**（剥离后实测 ≤1,585,000 可下调至 1,585,000） |
| 裁定 | ✅ R-1 ~ R-5 **全部定稿**，无待议项 |
| 返工项 | ✅ 缺陷一（收回态 `granted:true`）、缺陷二（30 天 TTL 自相矛盾）已修；E-01~E-11 共 11 条勘误已登记 |
| 门禁债登记 | ✅ `docs/_GATE_DEBT.md`（R-4 落地） |
