# FHES 顾问端 P0 客户 360 合并与删僵尸入口 · 权威底稿 V1.0

日期：2026-12-01
授权原话：「可以，按 P0 先做合并客户 360 和删僵尸入口」
范围：评估报告 M1（客户 360 单一入口）+ M2（统一客户名册选择器）+ X1（删侧栏 rolecodes 僵尸入口）
边界：本地源码改动 + 门禁 + 独立 QA 变异真红；**部署另轮显式授权**。不推倒重做，不碰算法，不碰后端。

---

## 0. 基线指纹（实施前，主理人已独立复核）

| 文件 | MD5 | 字节 |
|---|---|---|
| `src/consultant/app.js`（真源） | `<TOKEN_REDACTED>` | 984769 |
| `_publish_relay_newcloud/public/index.html`（4 副本/部署件） | `<TOKEN_REDACTED>` | 1046662 |
| `contract_points.json` | `<TOKEN_REDACTED>` | 13100 |
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` | 350981 |
| `_publish_relay_newcloud/data.json` | `<TOKEN_REDACTED>` | — |

改后须经 `_rebuild_cons_p202.js` 重建部署件 + 刷 4 副本；在线 MD5 锁 `_preflight_consultant_src.js` 现为 `2d11e6a5`，**本轮禁止刷值**（未部署正确态），待部署取证后另轮刷。

---

## 1. 取证结论（两路交叉验证：client360-map + 主线程独立复核，行号一致）

### 1.1 客户选择器的多源分散（M1/M2 根因）
- `state`（L697）无统一当前客户字段；各页各存各的：
  - 详情弹窗：`state.detailId`（L2155-2157 `openDetail`）；5 Tab = 综合概览/交叉核对/185问问询/根因分析/顾问意见（L2160）。
  - 客户旅程：独立全局 `journeySel={cid:'',mid:'me'}`（L12726），下拉 `#journeyClient`（L12892-12893），成员 `#journeyMembers`（L12899）。
  - 家庭复核：`state.famSel.cid`（L2910 `consFamSelectClient`；下拉 `#famClientSel` L4574）。
  - 客户档案：`state.profCid`（L11082 `profOpen`，L11211 `renderProfile`）。
  - 评估数据：`state.records.uid`（L697）。
- 四套客户名册主键不同但可归一：
  - `state.clients`（工单，主键 `id`；另有 `accountId`/`cloudCid`/`ownerId`）
  - `state.cmr`（注册账户，主键 `id`=uid；L482 `renderCmr`）
  - `/api/records/*` + `rcdCustomers()`（L553：按 `accountId||ownerId||cloudCid`，name/phone）
  - 云端 `/api/assess` + `consClientByKey()`（L721：按 `id||accountId||cloudCid`）
- 共同主键：`accountId || ownerId || cloudCid || id`（与 `consOwnerIdOf` L9001 同构）。统一选择器的 value 用**工单 `c.id`**（唯一且各页 `getClient`/`openDetail` 直接可用），展示名取 `c.name||c.id`，token 用 `consOwnerIdOf(c)` 供 records/assess 端点。
- ⚠️ **H1**：`getClient(id)` L717 严格 `c.id===id`，不认 `accountId/cloudCid/clientId`；而 CMR/档案页 11 处 `openDetail` 调用中部分传 `c.clientId`（L503/506/11266/11460），两者不等时弹窗静默空白。统一选择器解析必须经 `consClientByKey()` L719 得到真实 `c.id`。
- ⚠️ **H2**：各视图选中字段语义不同——`state.records.uid` 是 BaaS 数字 uid，`profCid/famSel.cid/detailId/journeySel.cid` 是工单 XYB id。一值不可通用，必须按字段分别映射；统一选择器 value 用 c.id，`consSetCurCid` 内另算 `consOwnerIdOf(c)` 喂 records。

### 1.2 rolecodes 僵尸入口（X1）
- 侧栏项：`NAV_ITEMS` L755 注释 + L756 `{id:'rolecodes',n:'角色码历史'}`。
- 分组：`NAV_GROUPS` L764 `'运营与交付'` ids 含 `'rolecodes'`。
- 权限：`PAGE_PERM` L1047 `rolecodes:1`（保留不动，避免门禁/矩阵断言漂移）。
- 分发两处：`switchPage` L1147 `else if(id==='rolecodes'){renderRoleCodes();pcInjectReadonlyStyle();}`；`refreshCur` L1030 `else if(state.page==='rolecodes')renderRoleCodes();`。
- CSS 冻结：`pcInjectReadonlyStyle` L11989-11997，其中 `#pcRoleHistoryBox` 段（L11992-11993）**必须保留**（发码中心历史折叠区在用），`#page-rolecodes` 段（L11994-11995）随入口删除变为死样式。
- **能力承接已存在**：发码中心 `renderProdCode` L12029 有「历史角色授权码（只读）」按钮 `pcShowRoleHistory()`（L11998-12004），点开 `pcRoleHistoryBox` 复用 `renderRoleCodes(fold)`（L6468 `targetEl||$('page-rolecodes')`），历史查询能力完整。删侧栏入口**不丢任何能力**。

---

## 2. 实施规格

### 2.1 X1：删侧栏 rolecodes 僵尸入口（最小改动，保留历史承接）
1. 删 `NAV_ITEMS` L755-756（注释行 + rolecodes 项）。
2. 从 `NAV_GROUPS` L764 ids 数组移除 `'rolecodes'`。
   - ⚠️ `buildNav`（L1082-1095）有兜底：未在组内登记的可见项会追加末尾。**两处必须同删**，否则入口复活。
3. 删 `switchPage` L1147 rolecodes 分支；删 `refreshCur` L1030 rolecodes 分支（页面已不可达，防残留死分支）。
4. `pcInjectReadonlyStyle`（L11989-11997）：删 `#page-rolecodes` 两段 CSS（L11994-11995），**保留** `#pcRoleHistoryBox` 两段（L11992-11993）与函数本身。
5. **保留不动**：`PAGE_PERM.rolecodes:1`、全部 `roleCodes*` 函数群（L6051-6531）、`renderRoleCodes` 函数体、`pcShowRoleHistory`、发码中心历史按钮。理由：历史只读查询仍由发码中心承接；误删将丢失历史码查询且触发门禁/矩阵断言漂移。
6. 历史只读提示文案（L11992）保留，用户仍能从发码中心看到「不再发新码，新角色权益码请在上方生成」。

### 2.2 M2：统一客户名册选择器（方案 A 最小切片）
> 目标：让「客户主档」四 Tab 与「客户旅程」共享一个当前客户，切一次全联动，不再每个 Tab 重新选。

1. `state`（L697）加字段 `curCid:''`（**不进 `saveState` 持久化**，L714 保持原样——避免会话间残留错客户；刷新默认回落列表首位）。
2. 新增统一选择组件 `consUnifiedClientBar()`：
   - 客户源：`rcdCustomers()`（L553，已按 uid 归一去重）为主；兜底并入 `state.clients` 中无 uid 的本地客户（本地串 id 是正确态，不得因归一化被丢弃——铁律：判据不可要求全部客户数字 uid）。
   - 每个选项 value = 客户工单 `c.id`（`consClientByKey(uid)` 能回查到的优先；回查不到用 uid 本身），label = `name||id`，云端/本地标识沿用 `c.cloudSynced`。
   - onchange → `consSetCurCid(v)`。
3. 新增 `consSetCurCid(cid)`：`state.curCid=cid`；同步 `journeySel.cid=cid; journeySel.mid='me'`、`state.profCid=cid`（仅当 `getClient(cid)` 存在）、`state.famSel.cid=cid`（同步家庭复核选择器 L2910）、`state.records.uid=consOwnerIdOf(getClient(cid))`（⚠️H2：records 端点吃数字 uid 不是工单 id，`consOwnerIdOf` L9001 取 `ownerId||accountId||cloudCid||id`）；然后重渲染当前合并页（`renderMerged('clients')` 或 `renderJourney()`，按 `state.page`）。**不清除** `state.records.data`（避免跨客户残留需二次防护）。
4. 接入点（**最小切片**）：
   - `renderMerged`（L1009-1019）在 `mgbar` 上方（`page-clients` 容器顶部）注入 `consUnifiedClientBar()`；仅在 `g==='clients'` 时注入。⚠️ **H3 DOM 层级**：统一 bar 必须置于 `#mgbar-clients` 同级或外层，不得塞进 `.page` 子节点内——`renderMerged` L1016 会 `wrap.querySelectorAll('.page').forEach(remove 'on')`，塞进 `.page` 会被 Tab 切换连带隐藏。
   - `renderCmr`/`renderProfile`/`renderFamily`/`renderRecords`（经 `mgRenderSub` L787-812）各自不再自建独立客户下拉，改读 `state.curCid`；其原有内部客户筛选（如 CMR 搜索 `cmrSearch`）保留，不冲突。⚠️ **H1**：`openDetail`/`profOpen` 等入口传 `c.clientId` 时（L503/506/11266/11460），`getClient` L717 严格 `c.id===id` 会静默返回 null——统一选择器 value 必须取 `c.id`；各原子页残留的 `openDetail(cid)` 调用须先经 `consClientByKey(cid)`（L719，按 id/accountId/cloudCid 三键回查）解析成真实 `c.id` 再传。
   - `renderJourney`（L12879-12899）改用统一选择器（去掉 L12892-12893 自建 `#journeyClient`，保留成员 `#journeyMembers` 与 `journeySel.mid`）。
   - `openDetail`（L2155）在 `state.curCid` 有效时优先用它；仍支持显式传 id（保持 `profOpen` L11082、`renderCmr` L503/506 的 `openDetail(cid)` 调用零改动，但按 H1 内部做 `consClientByKey` 归一）。

### 2.3 M1：客户 360 单一入口（承接 M2，不新造页面）
- 「客户主档」（`clients` 合并入口，四 Tab：cmr/profile/family/records）即客户 360 单一入口；「客户旅程」（`journey`）作为其业务过程视图，共享 `state.curCid`。
- 不删任何原子页 Tab、不改 `MERGED`（L769-777）结构——评估报告 M1 的目标是「同一客户切一次全联动」，不是物理合并页面。
- assess（qtest/wec/reports）的 qtest/wec 因云端标识分裂（本地 uid vs 数字 uid）**本轮暂缓**，不得为统一而改鉴权判据。records Tab 内可用 `consClientByKey` 读 `state.curCid` 带出记录，但不得放宽 `b3CallerOwns` 归属隔离。

### 2.4 门禁/QA 要求
- 重跑 `_verify_advisor_slot.js`（当前 24/24）、`_preflight_consultant_src.js`（当前 5/5，ONLINE_MD5 锁保持 `2d11e6a5` 不刷）。

**★本地实施后门禁红的正确定性（2026-12-01 主理人实测，非缺陷、禁止提前刷锁）**：
- `_verify_advisor_slot.js` 改后 23/24，唯一红 = A23「零回归」：`ZERO_REG`（L95-96）锁的是**改前** `app.js`=`1b45e9ad`/984769B；本地合法改动后必然红。
- `_preflight_consultant_src.js` 改后 3/5，红 = A2/B2「源构建产物 ≠ 线上真品」：本地改了但未部署必然红；B3 线上真品 md5 恒等 `2d11e6a5` 仍 PASS，证明**线上未被污染**。
- 两处红均为「未部署正确态」；**部署取证后**另轮合法刷新 `ZERO_REG` 的 app.js 指纹 + 4 副本指纹、`ONLINE_MD5`（`2d11e6a5`→新部署件 md5）；本轮禁止提前刷值（历史铁律：B3 提前刷=假绿）。
- `contract_points.json` 保持 `3c4067d1` 未动（本轮新增函数不改契约点集合）。

- 独立 QA（fresh-eyes）做变异真红，至少覆盖：
  - 变异 M-X1-a：**把 rolecodes 项加回 NAV_ITEMS** → 断言侧栏僵尸入口复活被检出（⚠️现码 `buildNav` 过滤 `it&&canAccess(id)` 且兜底只遍历 NAV_ITEMS，故「只加回 NAV_GROUPS」不导致渲染复活；勿写错误期望）。
  - 变异 M-X1-b：删 `pcShowRoleHistory`/历史按钮 → 断言历史查询丢失被检出；
  - 变异 M-X1-c：删 `PAGE_PERM.rolecodes` → 断言矩阵/门禁漂移被检出；
  - 变异 M-M2-a：统一选择器 value 用数字 uid 强转 → 断言本地串客户被丢弃被检出（uid 铁律）；
  - 变异 M-M2-b：`consSetCurCid` 不改 `journeySel.cid` → 断言旅程不同步被检出；
  - 变异 M-M2-c：`curCid` 进 `saveState` → 断言会话残留被检出；
  - 变异 M-M2-d：`records.uid` 用 cid 而非 `consOwnerIdOf(c)` → 断言 H2 数字 uid 错配被检出；
  - 变异 M-M2-e：bar 注入 `.page` 子节点 → 断言 H3 DOM 层级错误被检出；
  - 变异 M-M2-f：`openDetail` 去掉 `consClientByKey` 归一 → 断言 H1 静默空白风险被检出。
- 控制组须全绿；变异须全部 TRUE_RED；零功能丢失：四 Tab 原子页、发码中心历史查询、三级权限判定均不变。
- **★菜单统计口径订正（QA 实测 + 主线程独立复算一致）**：改前基线（18 项，含 rolecodes）= consultant10/senior16/admin18；改后（17 项，删 rolecodes）= **consultant10/senior15/admin17**。因 `rolecodes` 的 `PAGE_PERM=1`（仅 senior/admin 可见），删除它必然 senior 16→15、admin 18→17，consultant 恒 10 不变。若强求改后仍 16/18 等于让僵尸入口复活，与 X1 及变异 M-X1-a 直接冲突。**10/15/17 为改后正确态，非缺陷**；`PAGE_PERM.rolecodes:1` 矩阵条目保留不动（矩阵未漂移）。

**★工程师提出的边界/防御项裁决（主理人定）**：
- 原子页自有下拉（CMR 搜索/档案切换/家庭 `#famClientSel`/记录 `#rcdUid`）保留未删，统一 bar 切换正向同步其 state 字段，但原子页内部再次切换不反向更新 `state.curCid`——本轮「不删原子 Tab/最小改动」的已知边界，接受，不扩范围。
- CMR-only 客户（uid 回查不到工单，`getClient(cid)` 为 null）防御分支：把 option value 的 uid 本身写入 `state.records.uid`（uid 即 records 端点所需值），不清 `records.data`——**接受**，符合 uid 铁律且避免 `consOwnerIdOf(null)` 抛错。

---

## 3. 明确禁止
- 不碰 `src/consultant/app.js` 中算法、`b3CallerOwns`、`consOwnerIdOf` 语义、`PAGE_PERM` 其他项、`saveState` 持久化形态。
- 不碰 `server.js`/`data.json`/云端/线上；不发 OTP、不核销、不部署。
- 不刷 `ONLINE_MD5`（未部署）。
- 不删 `roleCodes*` 函数群与发码中心历史只读承接。
- 不改 assess 的 qtest/wec 鉴权判据。

## 4. 交付物
- 改后 `app.js` MD5/字节 + 4 副本重建后 MD5/字节（4 副本全等）。
- 门禁输出截图/日志（advisor-slot、preflight、contract）。
- 变异真红报告（6 项 TRUE_RED）。
- 改动点逐条 diff 摘要（行号 + 前后）。
