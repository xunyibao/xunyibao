# FHES P0-01（fid 家庭数据模型）· 实现权威对账底稿 V1.0

> **文档编号**：XYG-FW-P001-IMPL
> **版本**：V1.0　**日期**：2026-11-09　**状态**：✅ 实现权威对账底稿（工程师实现前置铁律交付物）
> **归属**：深圳市询祐阁管理顾问有限公司
> **上位文档**：`docs/FHES_P0-01_fid家庭数据模型与迁移方案_V20261103.md`（XYG-FW-P001，草稿）／增量 PRD／现状测绘
> **坐标基准**：`docs/_work_b1_codeground_V1.0.md`（本轮对 V5.0.27 真源逐锚点重定位）

---

## 0. 一句话结论

当前 V5.0.27 真源**已在 V5.0.24 落地 `fid` 键族基座**（FID_PREFIX 体系 + `consentStatus` 收敛 + Gate 迁至 `wb_fhes_fid_<fid>_*`），故 P0-01 不再是「从零实现 fid 模型」，而是**在既有基座上补齐剩余缺口**：成员表字段补全、FAMILY_TYPE 枚举、共享码→fid 映射、周表 fid 归属（WEK_ITEMS 已外置）、顾问端家庭视图重建、跨家庭隔离。本底稿以**当前代码坐标为唯一基准**，废弃 XYG-FW-P001 全部旧行号；其 13 项待主理人决策**逐条采纳默认立场**（设计文档明示「不得自行替换」）。

---

## 1. 与设计文档（V20261103）的重大偏差（必须正视）

| # | 设计文档假设（V20261103 基线） | 当前 V5.0.27 真源实测 | 对 B1 含义 |
|---|---|---|---|
| 1 | fid 键族不存在，本轮新建 | `FID_PREFIX` L940 + `fidMetaKey`/`fidMemberKey`/`fidConsentKey`/`fidAuditKey`/`fidIndexKey` L942–946 **已存在** | B1 改为「用既有键族补全缺口」，不新建键族 |
| 2 | `consent_status` 4 套散字段待收敛 | `consentStatus`（fid `_consent` 键 L944）**已为唯一裁定**；4 散字段仅兼容保留 | B1 以 `consentStatus` 为权威，散字段标记废弃 |
| 3 | Gate 野生键 `fhes_gate_f_<fid>`（C-L6424） | V5.0.24 已迁 `wb_fhes_fid_<fid>_*`，仅剩一次性迁移正则 L16013 | B1 严禁沿用野生键 |
| 4 | 同步前缀按 `u_<uid>_` 过滤会丢弃 fid 键（D-09） | `arbitratePush` L18848 已含 `_syncPrefix`+`FID_PREFIX` 双前缀（L18880） | D-09 已解，B1 仅校验 |
| 5 | `_famMergeGroup` 无合并语义（D-11） | `_famMergeGroup` L2734 已保留 checkins/reportsHistory 按 id 并集合并语义 | D-11 已解 |
| 6 | `fhes_gate_f_*` 27 题需落 fid | `GATE_Q` 27 题 L5953 题量完整保留，仅落点改为 fid 键 | 题号契约可直接沿用 |

**结论**：XYG-FW-P001 的「实现范围」在当前代码下**已部分完成**，B1 实际剩余缺口更小、更聚焦。本底稿重定范围。

---

## 2. 13 项待主理人决策（采纳默认立场，当前代码状态）

> 来源：XYG-FW-P001 §6。〔主理人待确认〕项 = 设计已采纳默认立场；若主理人决策冲突须先回写 §3 再开工。当前代码已自发满足部分项（标注 ✅已落地）。

| 编号 | 决策点 | 默认立场（采纳） | 当前代码状态 | 是否仍阻塞开工 |
|---|---|---|---|---|
| Q1 ⚠最高 | 撤回是否硬删字段 | 保留冻结逻辑 + 修正按钮文案 | ✅ `doWithdrawFamilyConsent` L2080 已是冻结语义；按钮文案 L2070 已改「档案冻结保留」 | 否（已完成） |
| Q2 | fid 是否复用 `FG-` | 复用 `FG-` + 补齐全平台唯一 | ✅ fid 键族基座已存在；需在 `newFamilyGroup` L1391 校验唯一性 | 否 |
| Q3 | 家庭类型枚举 | 新建独立 `FAMILY_TYPE`，不复用 `AGE_GROUP_META` | ⚠️ `AGE_GROUP_META` L660 刻意不复用；`FAMILY_TYPE` 待新建 | 否（默认即建新枚举） |
| Q4 | 主理人是否唯一/可转让 | 单主理人、可转让（原降 member） | ⚠️ `ROLE_CODE_PREFIX` L10194 已定义 family 角色；转让逻辑待补 | 否（默认单主理人） |
| Q5 | gating 门禁 402/402 为硬不变量 | 保持绿；`_smoke_all.js` 遗留失败不并入 P0-01 | ✅ 不变量 | 否 |
| Q6 | 周表归属（家庭级/成员级）+ 月汇入口径 | 默认家庭级一份；月汇入口径待理论补 | ⚠️ `WEK_ITEMS` 25 项已**外置**（引用 L16030–16558），归属键待定 | 否（默认家庭级 `_weekly`） |
| Q7 | 共享码是否废止/收敛到 fid | 保留共享码 + 建 fid 映射 | ⚠️ `wecLookup` L11174 仍按 `customer_key`；fid→码映射待建 | 否（过渡双通道） |
| Q8 | 是否新增云端表/端点 | 不新增；fid 经现有 submit 通道 | ✅ 无新增表/端点 | 否 |
| Q9 | 清理 `FAMILY` demo 常量 / R3 默认可见 | 清理 demo；R3 默认不可见 | ✅ `FAMILY.dashboard.index` 已移除（L930 改 `famData()`） | 否 |
| Q10 | 任务书 P0-02「cfg 读回丢失需发版」 | 勘误为「读取端点选错」 | ✅ 文档级已勘误 | 否 |
| Q11 | `src/` 停更登记为 P1 | 登记 P1，不塞 P0-01 | ✅ 文档级 | 否 |
| Q12 | 资产闸是否预留 P0-01 增量 | 不抬闸，增量控 30,302 B 内 | ✅ 当前 1,782,624 B，余量充足 | 否 |
| Q13 | 一人多家庭可见性 | 家庭间隔离不互通 | ⚠️ `switchFamily` L1384 存在；跨家庭隔离判定待补 | 否 |
| D-08 | 家庭云键前缀命名 | 统一 `wb_fhes_fid_<fid>_*` | ✅ 已落地 | 否 |
| D-09 | fid 键被同步前缀丢弃 | 扩展同步白名单纳 fid_ | ✅ 已含 FID_PREFIX | 否 |
| D-11 | `_famMergeGroup` 无合并语义 | 补按 id 并集 | ✅ 已保留语义 | 否 |

**裁决**：全部采纳默认立场，B1 **不阻塞开工**。若主理人对任一默认立场（重点 Q3/Q4/Q6/Q7/Q13）有异见，请于实现代理派发前回示，我将回写本文 §3 再开工。

---

## 3. 当前代码锚点坐标（直接可用）

（完整映射见 `docs/_work_b1_codeground_V1.0.md`；以下为 B1 实现速查）

| 模块 | 函数/常量 | 当前坐标 |
|---|---|---|
| 家庭创建/切换 | `newFamilyGroup` / `defaultFamily` / `switchFamily` | L1391 / L1141 / L1384 |
| 键族基座 | `FID_PREFIX` / `fidMetaKey` / `fidMemberKey` / `fidConsentKey` / `fidAuditKey` / `fidIndexKey` | L940 / L942 / L943 / L944 / L945 / L946 |
| 同步仲裁 | `selfCloudData` / `arbitratePush` / `arbitratePull` / `policyOf` / `_syncPrefix` | L18664 / L18848 / L18888 / L955 / L1004 |
| 合并/撤回 | `_famMergeGroup` / `doWithdrawFamilyConsent` / 按钮文案 | L2734 / L2080 / L2070 |
| 指数/报告 | `famIndex` / `rptFamilyReportHtml` | L3283 / L20419 |
| Gate/周表 | `GATE_DIMS` / `GATE_Q`(27题) / `WEK_ITEMS`(已外置) | L5938 / L5953 / 引用 L16030–16558 |
| 角色/邀请 | `ROLE_CODE_PREFIX` / `famSendInvite` / `famAcceptRequest` | L10194 / L3454 / L3486 |
| 顾问端 | `renderFamily` / `pickSelfFamily` / `wecLookup` / `FAMILY.invites` / `PUB_GROUPS` / `famInvitesOf` | L3962 / L6560 / L11174 / L4159 / L4574 / L2682 |
| 接收端 `consent` 收敛 | `consentStatusOf` / `consentVisible`（fid 键族裁定） | `fidMirror` L949 区域 |

---

## 4. B1 实现分项（基于当前代码，缺口补全，非从零）

### 4.1 成员表字段补全（fidMemberKey L943 已有）
- 在 `fidMemberKey(fid,mid)` 承载对象上补齐 §3.1.3 字段：`relation`、`joinedAt`、`status`(active/exited/frozen/tombstone)。
- 状态机（§3.3.4）落地：active→exited/frozen→tombstone 转换点接 `doWithdrawFamilyConsent` L2080。
- 不动 `u_<uid>_` 个人键（H1 零丢失不变量）。

### 4.2 FAMILY_TYPE 枚举新建（Q3）
- 新建独立枚举（不复用 `AGE_GROUP_META` L660），落 `fidMetaKey(fid).type`；向《客户档案 V1.0》提勘误 `family_group`→`family_type`。

### 4.3 共享码→fid 映射（Q7）
- 过渡期保留 `wecLookup` L11174（customer_key），新增 `fid↔sharecode` 映射索引键（fid 键族下），供顾问端按 fid 聚合多账号成员。

### 4.4 周表 fid 归属（Q6，WEK_ITEMS 已外置）
- 先定位 25 项周表资源脚本（引用 L16030–16558）；默认家庭级一份 `wb_fhes_fid_<fid>_weekly`；周→月汇入业务规则待理论给口径后验收（X8）。
- 进同步白名单（D-09 已含 FID_PREFIX，仅校验）。

### 4.5 顾问端家庭视图重建（Q4/Q7/Q13）
- `renderFamily` L3962 以 fid 为主索引聚合（原 `algoCurProfile` S-L1158 已删，改云端 fid 导航）。
- `pickSelfFamily` L6560 正则需要纳入 `wb_fhes_fid_<fid>_*`。
- `famInvitesOf` L2682 读不到 `famLinks` 回落 demo 链路修复。

### 4.6 跨家庭隔离判定（Q13 / H2）
- 在跨成员读取路径插入 `consentStatus` 判定点（§3.3.5 矩阵）；家庭 A 不可读家庭 B 的 fid 键。
- 现状 `GET /api/users` 全量可读问题由服务端 P2-03 RLS 兜底（B1 仅客户端判定 + 留痕）。

### 4.7 撤回三场景（Q1/B2/G3）—— 已基本完成
- `doWithdrawFamilyConsent` L2080 冻结语义已合规；按钮文案 L2070 已改「档案冻结保留」。仅补 `auditlog`（fidAuditKey L945）留痕可视。

---

## 5. 验收判据映射（H1–H4 / B1–B3 → 当前代码可验收口径）

| 任务书 | 验收项 | 当前可验收口径 | 通过条件 |
|---|---|---|---|
| H1 | fid_ 键可写可读，u_ 零丢失 | 固定种子回归：迁移前 dump u_* → 执行补全 → 比对 u_* 逐字节一致 + fid_ 键读写成功 | 旧 u_ 100% 可读；fid_ 读写 OK |
| H2 | 跨家庭隔离 | 构造 fid_A/fid_B，断言 fid_B 键不被 fid_A 成员读取 | 越权返回空/拒绝 |
| H3 | Gate 27 题 + 周表按 fid 落盘 | 家庭作答→落 `wb_fhes_fid_<fid>_gate`；周表→`_weekly`；端到端冒烟渲染 | 数据一致、报告可渲染 |
| H4 | 门禁不退化 | gating 主门禁 `_verify_online_v506.js` **402/402 绿**（硬不变量）；P0-01 不增 `_smoke_all.js` 失败数；9 副本 MD5 全等 | 402/402 保持绿 |
| B1 | 权限边界书面化 | §3.3.5 矩阵 + 跨成员读取插入 `consentStatus` 判定点 | 判定点覆盖 §7.2 路径 |
| B2 | 三场景不删轨迹 | `doWithdrawFamilyConsent` 冻结无删除；auditlog 留痕 | 无删除操作 |
| B3 | 首页指数有真实数据 | 真实 `famIndex` L3283 + `fidIndexKey` L946 历史快照；demo 常量已清 | 指数来源真实 |

---

## 6. 铁律约束（实现代理必须遵守）

- ✅ **CRLF 纯**（bareLF=0）；任何编辑保 CRLF。
- ✅ **资产闸 ≤ 1,850,000 B**（当前 1,782,624 B，余量充足；增量控 30,302 B 内）。
- ✅ **6 副本字节全等**：真源 `publish-client-v412/fhes-workspace.html` 改后 `cp -p` 同步 5 副本；**绝不运行 `_sync_all92.js`**。
- ⛔ **冻结资产禁改**：`fhes-data.*.js`（353,088 B）触碰即违规。
- ⛔ **不部署**：任何部署/发布/上线须主理人当轮显式授权；本实现轮仅落盘 + 门禁 + 自验。
- ⛔ **不改评分/合规口径**（X4）；fid_ 键族**不进埋点**（§C4/§P5）。
- ✅ **版本戳**：保持 V5.0.27，不擅自升版（升版须同步 preflight + contract_points + `_verify_online_v506.js` 四戳互锁）。

---

## 7. 实现顺序与依赖

```
G1 键族校验(newFamilyGroup L1391 唯一性) 
 → G2 成员表字段+状态机(4.1) + FAMILY_TYPE(4.2) 
 → G3 周表 fid 归属(4.4, 先定位 WEK_ITEMS 资源) 
 → G4 共享码映射(4.3) + 顾问端视图(4.5) + 跨家庭隔离(4.6) 
 → G5 撤回 auditlog 收尾(4.7) 
 → 门禁自验(preflight/release_gate) + 9 副本全等 + 固定种子回归
```

> 本底稿为 B1 工程师实现的前置铁律交付物；实现代理须逐条对照本文 §3–§6 执行，落盘后未经主理人授权不部署。
