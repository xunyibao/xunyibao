# FHES 增量 PRD · 客户登录角色自动识别 与 角色授权码解锁（V5.0.7）

## 0. 文档信息

| 项 | 内容 |
|---|---|
| 项目名（snake_case） | `fhes_role_login_v507` |
| 版本号 | **V5.0.7**（客户端 + 顾问端同批） |
| 语言 | 中文（代码注释/文案同样中文） |
| 技术栈 | 既有单文件 HTML 架构（Vite + React + MUI + Tailwind 不适用，**沿用现有零构建单文件真源**） |
| 客户端真源 | `publish-client-v412/fhes-workspace.html`（现 V5.0.6，20446 行） |
| 顾问端真源 | `publish-consultant/fhes-consultant-platform.html`（现 V5.0.6，9733 行） |
| 真根 | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/` |
| 上游需求 | `E:\豆包\FHES角色登录与资质识别方案（修正版V2）.docx` |
| 本期代码影响面 | 本 PRD **不含代码**；由架构师按 §2.5 / §6.3 / §8 出设计方案，工程师实施 |
| 唯一交付物 | 本文件 |

### 0.1 原始需求复述

> 我们需要在客户登录的时候就能自动识别客户的角色，如果是首次注册登录，则让客户选择其需要的角色，如果是非个人角色，则让其输入附件说的验证码，从此后就具备了专门登录相关角色的权限赋予的专用页面。

拆成四个可实施命题：

1. **登录即识别**：登录成功唯一落点后，系统自己算出该用户当前持有哪些角色（不需用户再手动点"我是什么角色"）。
2. **首登先问角色**：首次注册登录的用户，先看到角色选择（4 选 1），可跳过。
3. **非个人角色要码**：选到家庭 / 创业者 / 顾问时，必须输入企业线下发放的**角色授权码**才能生效。
4. **解锁即得专属页**：角色生效后自动进入该角色的专属工作台，且下次登录还记得。

### 0.2 四条已裁定决策（**不可改**，写入范围）

| 编号 | 决策 | 本 PRD 的落地章节 |
|---|---|---|
| D1 | 验证码优先·旧路径保底：码解锁 + 原数据门槛自动解锁，取**并集**；老用户不掉级 | §6 真值表 |
| D2 | 云端码表 + 顾问端「角色授权码管理」视图；客户端联网校验，离线 fail-closed | §4.3 / §5 / §8.4 |
| D3 | L4 双通道 OR：L4 码为主通道，`SVC_GRANT_MEM` 顾问端授权通道保留；两路均需云端核验，**禁止 localStorage 放行后门** | §2.5 / §6.3 |
| D4 | 自动跳转专属工作台 + 记住上次页 + 首页顶部角色切换条 | §8 |

### 0.3 命名口径（⚠️ 先读这条）

本 PRD 的函数名 / 云端键名 / 本地键名 / 状态字面量 **全部取自架构设计 `DESIGN_角色登录与资质识别_V5.0.7.md` 的冻结表**，与工程师实现逐字一致，见 **§2.5 命名冻结表**。

- ⛔ **不得**另创新名（如 `roleVisible` / `canRoleSvc` / `ROLE_CODE_MEM` / `#roleWorkbench` 等历史草稿名一律作废）。
- 状态字面量：`fhes_role_grants.state` ∈ `'granted'|'revoked'`；`fhes_role_codes.status` ∈ `'active'|'disabled'|'exhausted'`。**`'expired'` 不落库**（由 `validTo` 派生）。
- 若后续架构另有改名，以架构冻结表为准，并把本 PRD 的 AC 一起改；**不允许**只改一边。

---

## 1. 背景与目标

### 1.1 一句话价值主张

让客户**登录那一刻就知道自己是谁、能去哪里**——个人用户零门槛直达，家庭主理人 / 创业者 / 服务者凭企业发放的一枚角色授权码，一次性拿到自己的专属工作台。

### 1.2 现状与差距（均已核实代码）

| 能力 | 现状（V5.0.6 事实） | 缺口 |
|---|---|---|
| 登录落点 | 唯一落点 `enterApp(user)`（约 L1351），密码 `doLogin()` L1326 / 短信 `authSmsVerify()` L14387 | 落点内**无任何角色识别动作** |
| 角色意向 | `roleIntentCardHtml()`（L10147）嵌在「我的」页 `#mineFamily` 之后；`openRoleIntentQuiz()`（L10165）4 选项 | **纯意向选择，无码校验**，选什么都不能立即生效 |
| L2/L3 生效 | 靠数据门槛 `evalLevel2`（L10109，报告数≥2 + 间隔≥28 天 + 红标改善 + 带签名 `l3Commit.finalChoiceFamily`）/ `evalLevel3`（L10110） | 新客户要等 28 天以上才见到工作台 → **首月无价值感** |
| L4 生效 | 仅 `canShowSvc()`（L10120）读内存镜像 `SVC_GRANT_MEM`，TTL 300s，明令不读 localStorage | 无码通道；客户拿到线下资格后仍要顾问端手工放行 |
| 角色切换 | 无 | 无切换条、无并行持有概念 |
| 专属页面 | L2 `renderL2FamilyWorkbench`（L10381）/ L3 `renderL3EntrepreneurWorkbench`（L10511）/ L4 `renderSvcConsole`（L10381 起，挂 `#svcWorkbench`） | 三者**全部按顺序堆在同一「我的」页**（L4180–L4216），无独立路由、无锚点跳转、不记忆 |
| 页级导航 | `switchTab()`（L5105）4 个 tab：`jiadao`/`tanwei`/`products`/`dashboard`；首页子导航 `main/mine/tasks/report/axis` | 无角色维度入口 |

### 1.3 成功指标

| 指标 | 定义（可机器口径） | 目标值 | 埋点事件 |
|---|---|---|---|
| 首登角色完成率 | 首登弹窗「确认并提交」次数 ÷ 首登弹窗曝光次数 | ≥ 70% | `role_gate_view` / `role_gate_done` |
| 角色授权码校验成功率 | 返回 `ok` 的校验次数 ÷ 校验提交总次数（不含格式非法） | ≥ 95% | `role_code_submit` / `role_code_result` |
| 错误码拦截数 | `fail` 且 `reason∈{notfound,role_mismatch,bound_other,disabled,revoked,exhausted,expired}` 的日累计 | > 0 且可归因（**0 表示门禁疑似失效**） | `role_code_result` |
| 离线 fail-closed 触发数 | `reason='offline'` 日累计 | 记录即可，无目标 | 同上 |
| 角色工作台到达率 | 持码解锁后 1 次会话内到达对应锚点次数 ÷ 解锁次数 | ≥ 98% | `role_landing` |
| 并集不掉级 | 回归：老用户升级前后 `curLevel()` 下降人数 | **必须为 0** | 门禁断言 |

> 归因沿用 B7 漏斗既有 `pk` 维度，不新建埋点框架。

---

## 2. 角色与权限矩阵

### 2.1 四类角色定义

| 角色 | 等级 | 名称（对外文案） | 获取方式 | 是否有码 |
|---|---|---|---|---|
| 个人用户 | L1 | 个人健康自我管理 | 注册即得，**免核验** | 无（不需要） |
| 家庭主理人 | L2 | 家庭健康主理人 | 数据门槛（旧）**或** 家庭类角色授权码 | 有 |
| 创业者 | L3 | 创业者（事业—自我状态双轴） | 数据门槛（旧）**或** 创业者类角色授权码 | 有 |
| 咨询师 / 服务者 | L4 | 健康顾问 / 机构 | 角色授权码（主）**或** 顾问端授权 `SVC_GRANT_MEM`（保留） | 有 + 线下严格核实 |

### 2.2 权限矩阵（主表）

| 维度 | L1 个人 | L2 家庭主理人 | L3 创业者 | L4 咨询师 |
|---|---|---|---|---|
| 需要码 | 否 | 是（或旧数据门槛） | 是（或旧数据门槛） | 是（或旧顾问端授权） |
| 码前缀 / 示例 | — | `H-FAM-` / `H-FAM-01` | `H-BIZ-` / `H-BIZ-01` | `H-SVC-` / `H-SVC-01` |
| 线下核实要求 | 无 | 企业核实家庭主理意愿与能力 | 企业核实创业身份与经营诉求 | 企业核实执业资质（**最严**，双人复核建议） |
| 可访问工作台 | 无专属台（首页 + 自查 + 报告） | `#l2Workbench` 家庭工作台（六模块） | `#l3Workbench` 创业者工作台（含 FBIN 深度题库） | `#svcWorkbench` 服务者操作台（四模块） |
| 导航可见性 | 仅 `data-level` 为空的常规项 | L2 标记项 | L3 标记项 + B01 旅程 | SVC 台 + 顾问侧入口 |
| SKU 范围 | 除 `B01` 外全部（无角色门槛） | 除 `B01` 外全部 | 全部（含 `B01`，`ROLE_SKU_MIN={'B01':'L3'}`） | 全部 |
| 服务包 / 他人数据 | 仅本人 | 仅本家庭成员（`famData()` 成员） | 仅本人 | 仅脱敏聚合 `clients_agg`（**不读他人明细**） |
| 可并行持有 | — | 可与 L3 / L4 并行 | 可与 L2 / L4 并行 | 可与 L2 / L3 并行 |
| 权威源 | 常量 | 本地门槛 `wb_fhes_u_<uid>_fhes_level` **或** 云端码表 | 同 L2 | 云端码表 **或** 云端 `fhes_advisor_grant` 镜像 |

### 2.3 并行持有规则

1. L2 / L3 / L4 **三者互不蕴含**：持有 L3 码**不**自动获得 L2 工作台；持有 L4 码**不**自动获得 L2/L3 工作台。（依据上游文档"并行关系、无先后顺序、可分别或同时持有"）
2. 但同时持有时可叠加：`canShowLevel('L2') && canShowLevel('L3') && canShowSvc()` 可全为真，三个工作台按 `L2 → L3 → L4` 固定顺序渲染。
3. **SKU 判定用"最高档"**（`lvlRank(curLevel())`，既有语义不变）；**工作台可见性用"逐档独立"**（新增语义）。二者不得混用。
4. 上游文档"创业者隐含家庭主理意向"的旧注释（L10145）在 V5.0.7 **仅保留于意向语义**（`finalChoiceFamily=true`），**不再作为工作台可见性的蕴含依据**。

**R3 裁定的边界说明（"并行"的准确语义）**

| 情形 | L2 工作台 | L3 工作台 | 说明 |
|---|---|---|---|
| 仅持 `entrepreneur` 码，旧门槛 `fhesLevelState().L2===false` | ❌ 不可见 | ✅ 可见 | **L3 码不蕴含 L2**，也**不因 L2 未开而失效** |
| 同时持 `family` 与 `entrepreneur` 码 | ✅ 可见 | ✅ 可见 | 两者都可见、**互不覆盖**，渲染顺序固定 L2 → L3 |
| 后追加任一角色码 | ✅ 保持原状 | ✅ 保持原状 | 追加不改变另一角色任何状态 |

> **"并行"指互不依赖，不是互相蕴含。** 任一角色码只影响该角色一位，绝不连带影响其它位（与 §4.5 H1/H4 同源）。

### 2.4 SKU 可见范围（沿用既有，不扩不缩）

| SKU | 最低角色 | 说明 |
|---|---|---|
| `B01` | L3（`ROLE_SKU_MIN`） | 创业赋能门禁，V5.0.2 起生效 |
| 其余全部 | 无（L1 可见） | 本期**不新增**任何 SKU 门槛 |

> ⚠️ 本期**不得**顺手新增 `ROLE_SKU_MIN` 条目——那属于定价/商业化决策，不在本 PRD 授权范围。

### 2.5 权威源与判定函数（**命名冻结表 · 唯一口径**）

> 本表的名称与架构设计 `DESIGN_角色登录与资质识别_V5.0.7.md` 及工程师在写代码**逐字一致**。PRD 全文、AC 断言、探针脚本一律使用本表名称，**不得**另创新名。

| 概念 | 唯一名称（冻结） | 说明 |
|---|---|---|
| 内存镜像全局量 | `ROLE_GRANT_MEM` | 码域判定结果的**唯一**载体；零持久化 |
| 唯一码域判定 | `roleGrantOf(role)` | `role∈'personal'\|'family'\|'entrepreneur'\|'advisor'`；返回契约见下 |
| 拉取云端 | `roleGrantPull(force)` | `GET /api/all` → 写 `ROLE_GRANT_MEM`；`force=true` 时忽略 TTL |
| 兑换码 | `roleCodeRedeem(rawRole, rawCode)` | 提交兑换；内部先 `roleGrantPull(true)` 再比对码表 |
| L2/L3 可见 | `canShowLevel('L2'\|'L3')` | **既有函数**，内部改为 `既有数据门槛 \|\| roleGrantOf(role).granted`（读取侧取并集） |
| L4 可见 | `canShowSvc()` | **既有函数**，内部改为 `既有 fhes_advisor_grant 镜像 \|\| roleGrantOf('advisor').granted`（即 D3 的 OR） |
| L1 | 恒可见 | 个人免核验，不参与任何判定 |
| 首登弹窗 / 提交 | `openRolePickModal(force)` / `rolePickSave()` | — |
| 码弹窗 / 提交 | `openRoleCodeModal(role)` / `roleCodeSubmit()` | — |
| 切换条 / 切角色 | `renderRoleSwitchBar()` / `roleSwitchTo(role)` | — |
| 授权状态卡 | `renderRoleGrantPanel()` | 取代旧的 `roleIntentCardHtml()` 展示位 |
| 收回提示 | `roleRevokeNotice()` | — |
| 登出清理 | `roleLogoutCleanup()` | — |
| 导航属性 | `data-role` | ⛔ 不是 `data-level`、不是 `roleKey` |
| 本地键（三个） | `fhes_role_pick_<uid>` / `fhes_role_landing_<uid>` / `fhes_role_cache_<uid>` | 均**不带** `wb_fhes_` 前缀 ⇒ 不进 B6 同步域 |

**`roleGrantOf(role)` 返回契约（逐字，AC 按此断言）**

```
{ granted:false, why:'nouid' | 'offline' | 'stale' | 'none' | 'revoked' | 'err', hadCode:<bool>, code:'' }
{ granted:true,  why:'ok', code:<码字符串>, at:<ts>, hadCode:true }
```

**判定序（八步，顺序即优先级 —— ⛔ 不得调换）**

| 步 | 条件 | 结果 |
|---|---|---|
| ① | `role==='personal'` | `granted:true`（个人恒真，不进后续任何步） |
| ② | 无当前 uid | `granted:false, why:'nouid'` |
| ③ | `ROLE_GRANT_MEM.confirmed !== true` | `granted:false, why:'offline'`（未能完成过一次拉取） |
| ④ | `now - checkedAt > ROLE_GRANT_TTL` | `granted:false, why:'stale'`（需重新 `roleGrantPull`） |
| ⑤ | **表 B** 该 uid 该 `role` 的 `state==='revoked'` | `granted:false, why:'revoked'` ← **否决位，优先级高于表 A 绑定** |
| ⑥ | **表 B** 该 uid 该 `role` 的 `state==='granted'` | `granted:true, why:'ok', code: B.code` |
| ⑦ | **表 A** 存在 `role` 匹配 ∧ `status==='active'` ∧ `now <= validTo`（或 `validTo===0`）∧ `usedCount < maxUses`（或 `maxUses===0`）∧（`boundUid===uid` ∨ `boundPhone===本人手机`） | `granted:true, why:'ok', code: A.code` |
| ⑧ | 其余 | `granted:false, why:'none'` |

| 关键语义 | 要求 |
|---|---|
| **零写 + 即时生效并存** | 第 ⑦ 步只用顾问端发放时已写死的绑定关系 ⇒ 客户端**纯读**即可即时解锁，不需要顾问端在输码瞬间在线落库。这是本特性"零写契约"与"即时生效"能同时成立的唯一依据 |
| 收回优先级 | 第 ⑤ 步在 ⑦ 之前 ⇒ **表 B 一置 `revoked`，即使表 A 绑定仍命中也不放行**（"收回即关入口"成立） |
| `code` 来源 | 表 B 命中取 **`B.code`**；表 A 命中取 **`A.code`**（AC 断言 `roleGrantOf().code` 时按此区分来源） |
| `hadCode` | `true` 表示"曾有过该角色（表 A 或表 B 有记录）"，用于 UI 区分"从未有过"与"曾有过但被收回"；⛔ 不参与放行判断 |
| 未持码 | `why:'none'`（两表都没有这个人的该角色记录） |
| 云端异常 | `why:'err'`；**不得**按"无记录=通过"处理 |

**硬约束（对应 D3 / V5.0.3–V5.0.4 既有纪律）**

- ⛔ `ROLE_GRANT_MEM` **不得**写入 localStorage / sessionStorage / IndexedDB / Cookie。刷新即失效、必须重新联网校验。
- ⛔ `canShowLevel()` 是 L2/L3 的**唯一**可见性入口，`canShowSvc()` 是 L4 的**唯一**可见性入口；禁止另立判定函数（即不得再出现 `roleVisible` / `canRoleSvc` 一类平行函数）。
- ⛔ 客户端**不得**对云端键 `fhes_role_codes` 发起 `POST`（码表只读）。门禁断言客户端全文不含 `apiPost('/api/submit/fhes_role_codes'`。
- ⛔ `recomputeUnlock()`（L10111）内 `s.L4=canShowSvc()` 一行**保持不变**，但**禁止**把它作为 L4 的依据；`s.L4` 持久位语义为"最近一次授权镜像结果"，**不参与**判定。

---

## 3. 核心用户旅程

### 3.1 旅程 A：首次注册登录

| # | 步骤 | 系统动作 | 用户可见 |
|---|---|---|---|
| A1 | 输入手机号 + 密码（或短信）完成注册/登录 | `doLogin()` → `enterApp(user)` | 正常进入首页 |
| A2 | `enterApp` 末尾由 `roleGrantPull(true)` + `openRolePickModal()` 接管 | `openRolePickModal()` 内部判定：`JSON.parse(localStorage['fhes_role_pick_<uid>'])` 的 `roleIntent` 为空 **且** `skipAt` 为空 **且** `curLevel()==='L1'` **且** 无任何码角色 | 首屏渲染完成后（`requestAnimationFrame` 后）弹出「角色确认」弹窗 |
| A3 | 弹出角色确认 | 4 选项卡（个人 / 家庭 / 创业者 / 顾问）+ 底部「稍后再说」 | 标题：**「你先以哪种身份使用」**；副标题：一句话说明"个人无需授权，其余需企业发放的角色授权码" |
| A4a | 用户选「个人」→ 确认 | `rolePickSave()` 写 `fhes_role_pick_<uid>` = `{roleIntent:'personal', savedAt}` | Toast：「已切换为个人身份，可直接开始自查」；**不出码框**；停留首页 |
| A4b | 用户选「家庭 / 创业者 / 顾问」→ 确认 | 记录 `roleIntent`，**不写任何授权态**；立即弹二级「输入角色授权码」 | 二级弹窗含：角色名、码输入框（自动转大写、去空格）、「我没有码，先去了解」链接、合规声明 |
| A4c | 输入正确码 | `roleCodeSubmit()` → `roleCodeRedeem(role, code)`：`roleGrantPull(true)` → 按 §2.5 八步判定；命中表 A 绑定即可即时生效 → 写 `ROLE_GRANT_MEM` | Toast：「角色授权码已生效 · 已为你切换到家庭工作台」→ `roleSwitchTo(role)` 自动定位 |
| A4d | 无码 / 想先看 | 关闭二级弹窗 | 停留 L1 个人界面；`roleIntent` 已被记录 → **不再重复弹**（下次走 A4b 入口找回） |
| A5 | 用户点「稍后再说」 | `rolePickSave()` 写 `fhes_role_pick_<uid>.skipAt` | 不弹二级；L1 界面；入口移至「我的 → 角色与授权」（`renderRoleGrantPanel()`） |
| A6 | 输入框旁常驻提示 | — | 「角色授权码由企业线下核实后发放；仅用于角色解锁，不构成医疗或投资依据」 |

### 3.2 旅程 B：已有角色再次登录

| # | 步骤 | 系统动作 | 用户可见 |
|---|---|---|---|
| B1 | 登录成功 | `enterApp()` → `roleGrantPull(true)` | 首屏骨架（不阻塞渲染） |
| B2 | 后台拉码表 | `roleGrantPull(true)`：`GET /api/all` → 提取 `fhes_role_codes.map` → 比对本人 `boundUid`/`boundPhone` → 写 `ROLE_GRANT_MEM`（TTL 300s） | 顶部细条：「正在识别你的角色…」（≤800ms 后消失） |
| B3 | 命中 ≥1 个码角色 | 计算 `targetPage`（见 §8.2 优先级）| — |
| B4 | 自动跳转 | `roleSwitchTo(role)`：切 tab → 切 homeSub → `scrollIntoView` 到既有锚点 | 直接落在专属工作台，`role_landing` 上报 |
| B5 | 未命中且旧门槛（`fhesLevelState().L2/L3`）有值 | 沿用旧行为（老用户路径），按 §8.2 恢复上次页 | 无感知变化 |
| B6 | 拉取失败 / 离线 | 见 §5 异常流 | 顶部黄条：「网络不可用，角色授权暂未核验」+ 重试按钮 |

### 3.3 旅程 C：追加 / 切换 / 失去角色

| # | 场景 | 步骤 | 关键约束 |
|---|---|---|---|
| C1 | L1 用户追加 L2 | 「我的 → 角色与授权」→「输入角色授权码」→ 输 `H-FAM-xx` | 成功后**保留** L1 全部能力，叠加 L2 工作台 |
| C2 | L2 用户追加 L3（并行） | 同上，输 `H-BIZ-xx` | L2 不消失；两工作台按固定顺序共存；首页切换条出现两项 |
| C3 | 已持 L3，再输同类 L3 新码（换码） | 校验通过 | 覆盖旧码记录（以最新 `checkedAt` 为准）；Toast：「角色授权码已更新」 |
| C4 | 已持 L3，重复输同一码 | 校验通过（幂等） | Toast：「该角色已生效，无需重复输入」；`role_code_result.ok_idempotent` |
| C5 | 切换当前视图角色 | `#roleSwitchBar` 下拉选另一角色 | 仅切**当前视图**，不改变持有的角色集合；写 `fhes_role_landing_<uid>.role` |
| C6 | 角色被企业收回 | 顾问端把 `fhes_role_grants` 该角色 `state` 改 `revoked` → 客户端下次 `roleGrantPull(true)`（≤5 分钟内或下次登录） | `ROLE_GRANT_MEM` 清空该角色 → 该工作台入口消失 → 若用户正停在该工作台，改为「该角色授权已失效」空态卡 + 回首页按钮 |
| C7 | 角色到期 | `validTo` 到点 → 派生态 `expired` | 同上；提示文案用「授权已到期」而非「权限被删除」 |

---

## 4. 角色授权码状态机

### 4.1 状态定义（两张云端表，职责分离）

> ⚠️ 冻结口径：**码的可用性**看 `fhes_role_codes.status`；**人的授予态**看 `fhes_role_grants.state`。二者不可混用——这是"收回"能被正确表达的前提。

**表 A：`fhes_role_codes`（码表，顾问端唯一写，客户端只读）**

| 状态 | 存储/派生 | 含义 | 客户端可见结果 |
|---|---|---|---|
| （不存在） | 码表中无此码 | 该码从未发放 | `fail:none`，**不泄露任何码表信息** |
| `active` | 存储 | 已发码、已绑定对象、未停用、未用尽 | 允许兑换 |
| `disabled` | 存储（顾问端置位） | 临时冻结（如客户暂停服务） | `fail:disabled` |
| `exhausted` | 存储（顾问端置位） | 达到约定使用次数 | `fail:exhausted` |
| `expired` | **派生**（`validTo < now`） | 超出有效期 | `fail:expired` |

> ⛔ **`'expired'` 绝不落库**——由 `validTo` 实时派生，客户端与顾问端两侧结论必须一致。⛔ 码表**没有** `'revoked'` 值；"收回"不作用在码上。

**表 B：`fhes_role_grants`（授予表，顾问端唯一写，客户端只读）**

| 状态 | 存储 | 含义 | 客户端可见结果 |
|---|---|---|---|
| （无记录） | — | 该 uid 未持该角色 | `roleGrantOf(r)` ⇒ `{granted:false, why:'none'}` |
| `granted` | 存储 | 授予生效中 | `roleGrantOf(r)` ⇒ `{granted:true, why:'ok', code, at}` |
| `revoked` | 存储（顾问端置位） | 企业收回 | `roleGrantOf(r)` ⇒ **`{granted:false, why:'revoked'}`** |

> `revoked` 是**授予态**的终态，不是码的状态。收回后该码可留档（`status` 不变），但**人不再有该角色**。

### 4.2 状态迁移表

**A. 码（`fhes_role_codes.status`）**

| 从 | 事件 | 到 | 触发方 | 客户端下次拉取后的可见结果 |
|---|---|---|---|---|
| （无） | 顾问端「发放」 | `active` | 顾问端 | 可兑换 |
| `active` | 顾问端「停用」 | `disabled` | 顾问端 | 不可兑换 + 「该角色授权已停用，请联系企业恢复」 |
| `disabled` | 顾问端「恢复」 | `active` | 顾问端 | 恢复可兑换 |
| `active` | 顾问端「置为用尽」 | `exhausted` | 顾问端 | 不可兑换 + 「可用次数已用完」 |
| `active` | `now > validTo` | `expired`（派生，不入库） | 时间 | 不可兑换 + 「授权已到期，请联系企业续发」 |

**B. 授予（`fhes_role_grants.state`）**

| 从 | 事件 | 到 | 触发方 | 客户端下次拉取后的可见结果 |
|---|---|---|---|---|
| （无） | 顾问端发放并绑定该 uid（表 A）+ 客户在端内输码兑换 | `granted`（由表 A 绑定派生，无需顾问端二次确认） | 顾问端发放 / 客户端兑换 | 角色入口打开（客户输码后即时生效） |
| `granted` | 顾问端「收回」 | `revoked` | 顾问端 | 入口关闭 + 「该角色授权已收回」；**不可逆**（恢复须重新发放并兑换） |
| `granted` | 顾问端「换码」 | 新记录 `granted`（新 `code`） | 顾问端 | 以最新 `code`/`at` 为准，入口不中断 |
| `revoked` | 顾问端「重新发放 + 客户重新兑换」 | 新记录 `granted` | 顾问端 | 入口重新打开 |

**不可逆性与留档**：`revoked` 为终态；同一码字符串**不得**复用于另一绑定对象（防历史码二次利用）。

### 4.3 云端数据结构（D2）

**表 A：`fhes_role_codes`（码表，⚠️ 仅顾问端可写，客户端 GET 只读）**

```
{ id:'fhes_role_codes', kind:'role_codes', ver:<单调递增>, at:<ts>,
  map: {
    'H-FAM-01': {
      code:'H-FAM-01', role:'family'|'entrepreneur'|'advisor',
      status:'active'|'disabled'|'exhausted',            // ⛔ 无 'revoked'；⛔ 无 'expired'（派生）
      boundUid:'<uid>'|'', boundPhone:'<11位>'|'',        // 至少一项非空；发放时必填
      issuedAt:<ts>, issuedBy:'<顾问名/工号>',
      validTo:<ts>|0,                                     // 0 = 长期有效；过期由 validTo 派生
      maxUses:<int>, usedCount:<int>,                     // 仅审计展示，不作客户端放行判定
      note:'<备注>'
    }
  }
}
```

**表 B：`fhes_role_grants`（授予表，⚠️ 仅顾问端可写，客户端 GET 只读）**

```
{ id:'fhes_role_grants', kind:'role_grants', ver:<单调递增>, at:<ts>,
  map: {
    '<uid>': {
      family:      { state:'granted'|'revoked', code:'H-FAM-01', at:<ts>, by:'<顾问>', note:'' },
      entrepreneur:{ state:'granted'|'revoked', code:'H-BIZ-01', at:<ts>, by:'', note:'' },
      advisor:     { state:'granted'|'revoked', code:'H-SVC-01', at:<ts>, by:'', note:'' }
    }
  }
}
```

| 设计要点 | 说明 |
|---|---|
| `map` 以**码字符串为一级键**（表 A） | 主力场景是"查这个码能不能用"与"这个码是否停用/过期"，按码查 O(1)；换码时旧码留档不改状态 |
| `map` 以**uid 为一级键**（表 B） | 三个角色各自独立一条记录 ⇒ **天然支持并行持有**（§2.3 R3），也天然支持"只收回其中一个角色" |
| 规模上限 | 表 A `map` ≤ 500 码、`note` ≤ 80 字；表 B 每人每条 ≤ 200 字 |
| 兑换 = **零写 + 纯读** | 客户端兑换时**不写任何云端键**（既不写表 A/B，也不写"请求键"）。判定依据就是顾问端**发放时已写死**的表 A 绑定关系（§2.5 八步判定第 ⑦ 步）⇒ 满足「即时解锁」且「客户端零写」两个硬约束，无需顾问端在用户输码那一刻在线 |
| 无独立"使用日志表" | 「使用记录」直接查表 B 的 `{code, at, by}` + 表 A 的 `note`/`usedCount`，**不新建第三张表** |

**`maxUses` 的定位与纵深防御（R5 裁定）**

| 层次 | 规则 |
|---|---|
| 权威层 | `maxUses` / `usedCount` 是**审计字段**。权威失效只由顾问端把 `status` 置 `exhausted` 实现。客户端**不得**据 `usedCount` 授予任何角色 |
| 纵深防御层 | 客户端校验时若发现 `usedCount >= maxUses`（且 `maxUses > 0`），**必须直接拒绝**并提示「该角色授权可用次数已用完，请联系企业」，即使 `status` 仍为 `active` |
| 代码注释要求 | 该拒绝逻辑处必须写明注释：「⚠️ 纵深防御，**非权威判定**。relay 为哑 KV 存储，客户端计数不可信；此处拦截只为提高滥用成本，不作为安全边界。权威失效以顾问端 `status='exhausted'` 为准。」 |

> 设计意图：既不假装存在服务端强约束（那会误导后续维护者），也不因"计数不可信"就完全不拦。

### 4.4 客户端内存镜像 `ROLE_GRANT_MEM`（D2 + D3）

```
var ROLE_GRANT_TTL = 300000;              // 与既有 SVC_GRANT_TTL 对齐（5 分钟）
var ROLE_GRANT_MEM = { confirmed:false, checkedAt:0, why:'', roles:{ personal:true, family:false, entrepreneur:false, advisor:false }, byCode:{} };
```

| 字段 | 语义 |
|---|---|
| `confirmed` | 是否已成功完成一次云端拉取（`false` ⇒ `roleGrantOf()` 一律 `granted:false` + `why:'stale'`/`'offline'`，fail-closed） |
| `checkedAt` | 上次成功时刻；`now - checkedAt > ROLE_GRANT_TTL` ⇒ `why:'stale'` |
| `why` | 最近一次失败原因，直接回填 `roleGrantOf().why`，供 §5 文案分支使用 |
| `roles` | 四个角色布尔位（`personal` 恒 `true`），唯一被 `roleGrantOf()` 消费的字段 |
| `byCode` | `{role: code}`，仅用于 UI 显示"你持有 H-FAM-01（家庭主理人）" |

`roleGrantPull(force)` 的强制触发点：①`enterApp()` 内（登录，`force=true`）②进入「我的 → 角色与授权」③`roleCodeRedeem()` 内部先 `roleGrantPull(true)` ④切回标签页且距上次 > TTL ⑤手动点「立即重试」。

`roleLogoutCleanup()` 必须在 `doLogout()` 内清零 `ROLE_GRANT_MEM`（防串号，见 §5 E13）。

**三个本地键的职责（冻结，⛔ 不得新增第四个）**

| 键 | 结构 | 语义 | 是否参与放行 |
|---|---|---|---|
| `fhes_role_pick_<uid>` | `{roleIntent, savedAt, skipAt}` | 首登选择意向与跳过标记 | ❌ 完全不参与（意向 ≠ 授权） |
| `fhes_role_landing_<uid>` | `{role, at}` | 上次停留的角色（角色名） | ❌ 完全不参与 |
| `fhes_role_cache_<uid>` | `{failAt, lastTipAt}` | 失败冷却计时、提示节流 | ❌ 完全不参与 |

> 三个键**均不带** `wb_fhes_` 前缀 ⇒ 不进 B6 同步域；⛔ 任何授权语义不得写入本地键，唯一载体是内存 `ROLE_GRANT_MEM`。

### 4.5 状态机硬约束：两套凭据域必须隔离（不可污染）

**这是本特性的第一安全约束，违反则「码被收回后入口关闭」在物理上无法实现。**

| 凭据域 | 载体 | 写入者 | 只读消费者 |
|---|---|---|---|
| 凭据域 A：旧数据门槛 | `wb_fhes_u_<uid>_fhes_level` 的 `L1/L2/L3` 位 | 仅 `recomputeUnlock()`（依据 `evalLevel2`/`evalLevel3`） | 旧门槛判定位（`s.L2`/`s.L3`） |
| 凭据域 B：角色授权码 | `ROLE_GRANT_MEM`（内存，零持久化） | 仅 `roleGrantPull()`（依据云端两表） | `roleGrantOf()` |

| 编号 | 硬约束 | 违反后果 |
|---|---|---|
| **H1** | ⛔ 码通道**不得**写入 `wb_fhes_u_<uid>_fhes_level` 的任何字段（`L1`/`L2`/`L3`/`L4`/`unlockedAt`/`manual`） | 两套凭据混在同一状态位 ⇒ 码被收回时**无法回滚**该位（分不清是码给的还是数据门槛给的），「收回即关入口」失效，且构成持久化放行后门 |
| **H2** | ⛔ `recomputeUnlock()`（L10111）现有实现**一字不改**，特别是 `s.L4=canShowSvc(); saveFhesLevel(s);`（L10115–L10116）保持原样 | 若在此处叠加码结果，等价于把内存凭据落盘为 localStorage 持久位 = D3 明令禁止的后门 |
| **H3** | ✅ 码解锁的 L4 只存在于 `ROLE_GRANT_MEM.roles.advisor`，**仅当次会话内成立**（TTL 300s，刷新即失效需重新联网） | — |
| **H4** | ✅ 并集在**读取侧**完成：`canShowLevel('L2') = 既有门槛(s.L2) || roleGrantOf('family').granted`；`canShowSvc() = 既有顾问授权镜像 || roleGrantOf('advisor').granted`，两个域各自独立演进 | 写在读取侧才能保证「任一域失效只影响自己」 |
| **H5** | ✅ 收回/停用/到期只需清空 `ROLE_GRANT_MEM` 对应位；`roleGrantOf()` 转 `granted:false` 后，若旧门槛判定位（`s.L2`/`s.L3`）仍为 `true`（老用户），入口**保持可见** | 这是 AC-28「老用户零降级」的实现前提 |

> 一句话记法：**码只改内存，门槛只改本地盘，两边永不见面，只在读取时取并集。**

---

## 5. 异常与边界流（全部 fail-closed）

| # | 场景 | 判定条件 | 用户提示（原文文案） | 系统动作 |
|---|---|---|---|---|
| E1 | 码不存在 | 码表无此码 | 「角色授权码无效，请向企业确认」 | `ROLE_GRANT_MEM` **不变**；写失败日志 `notfound`；**不枚举**任何相近码 |
| E2 | 码前缀与角色不符 | 在 L2 输入框提交 `H-BIZ-` 开头 | 「这是创业者类角色授权码，请在上一步选择创业者身份」 | 前端即拦（不联网），写日志 `role_mismatch` |
| E3 | 码格式非法 | 非 `^H-(FAM\|BIZ\|SVC)-[A-Z0-9]{1,12}$` | 「角色授权码格式不正确（示例：H-FAM-01）」 | 不联网；输入框标红 |
| E4 | 已被他人绑定 | `boundUid` 与 `boundPhone` 均不匹配 `curUser()` | 「该角色授权码已绑定其他账户，请联系企业」 | 不泄露绑定对象任何信息；连续 3 次升级为 E9 |
| E5 | 角色不可用（四个变体，分属两张表） | 码域（表 A）：`fhes_role_codes.status` ∈ `disabled`/`exhausted`，或 `now>validTo`（派生 `expired`）；授予域（表 B）：`fhes_role_grants.state==='revoked'` | `disabled`→「该角色授权已停用，请联系企业恢复」<br>`revoked`→「该角色授权已收回」<br>`expired`→「该角色授权已到期，请联系企业续发」<br>`exhausted`→「该角色授权可用次数已用完」 | 清空该角色位；工作台关闭；四个变体**必须各有独立文案**（对应 AC-13/14/15/16），不得合并为一句笼统提示 |
| E6 | 离线 / 云端不可达 | `!navigator.onLine` \|\| `cloudReady()===false`；或 `apiGet('/api/all')` 5 秒超时 / 返回 `null` | 「**角色授权状态需联网确认**：当前网络不可用，已暂缓显示需授权码开通的角色，联网后会自动恢复」+ 「立即重试」按钮（云端不可达时 3 次失败后改「请稍后再试」） | `ROLE_GRANT_MEM.confirmed=false`；**已持码角色入口全部隐藏**；旧数据门槛解锁的角色**不受影响** |
| E7 | 云端返回结构异常 | 无 `fhes_role_codes.map` 或类型不符 | 「角色数据异常，请联系企业」 | 全部 `roleGrantOf()` 返回 `granted:false, why:'err'`（**绝不**按"没有记录 = 通过"处理） |
| E8 | 已持该角色重复输入同码 | `roleGrantOf(role).granted===true` 且 `code` 相同 | 「该角色已生效，无需重复输入」 | 幂等返回 `ok`；不改状态 |
| E9 | 连续失败风控 | 同 uid 24h 内 `fail` 累计 ≥ 5 | 「尝试次数过多，请 10 分钟后再试或联系企业」 | 客户端本地冷却 10 分钟（记于 `fhes_role_cache_<uid>.failAt`）；冷却期不发请求 |
| E10 | L4 码通过但顾问端已收回 `SVC_GRANT_MEM` | 码 `issued` 且 `canShowSvc()===false` | **无提示**（OR 语义：码通道独立成立） | `canShowSvc()=true`；L4 台可见 |
| E11 | 顾问端已授权但该角色被收回 | `SVC_GRANT_MEM.granted===true` 且 `fhes_role_grants` 该角色 `state==='revoked'` | **无提示** | `canShowSvc()=true`（OR 语义）；但「角色与授权」卡显示「码已收回 · 顾问授权有效」以消除困惑 |
| E12 | 校验进行中重复提交 | 上一次请求未返回 | 按钮 disabled + 「校验中…」 | 丢弃重复请求（幂等） |
| E13 | 用户切换账号 | `doLogout()` 后 `enterApp(另一 user)` | — | `ROLE_GRANT_MEM` **立即清零**（防串号）；`fhes_role_landing` 按 uid 隔离 |
| E14 | 本地计数疑似超限（纵深防御） | `maxUses > 0` 且 `usedCount >= maxUses`，`status` 仍为 `issued` | 「该角色授权可用次数已用完，请联系企业」 | 客户端**直接拒绝**；代码注释须标注"纵深防御·非权威判定"（见 §4.3）；顾问端确认为 `exhausted` 后由 E8 接管 |

**离线条目的产品话术指引（R2 裁定）**

| 要求 | 说明 |
|---|---|
| 必须点明"需联网确认" | 首句必须是「**角色授权状态需联网确认**」，不得用「网络异常」「加载失败」等含糊说法。客户须理解：这不是故障，而是该状态**本来就需要联网才能确认** |
| 必须给回恢复预期、不得暗示权益丢失 | 必须含「联网后会自动恢复」；⛔ 不说「权限已失效」「授权已取消」「你的权益已被收回」——离线 ≠ 失效 |
| 不得提供离线绕过入口 | ⛔ 不出现「离线继续使用」「暂先进入」等按钮或链接。文案落位：顶部黄条（全局）+ 角色卡内联提示（局部），两处必须一致 |

---

## 6. 与旧机制的并集规则（D1）

### 6.1 判定真值表

记 `D(role)` = 既有数据门槛分支（`s.L2`/`s.L3` + `evalLevel2/3`），`C(role)` = `roleGrantOf(role).granted`。四类判定如下：

| 角色 | 最终判定 | 说明 |
|---|---|---|
| `personal` | **恒 `true`** | 个人免核验，永不降级 |
| `family` | `canShowLevel('L2')` = `D(family) \|\| C('family')` | ⚠️ **不含** `C('entrepreneur')`/`C('advisor')`（§2.3 第 1 条：不蕴含） |
| `entrepreneur` | `canShowLevel('L3')` = `D(entrepreneur) \|\| C('entrepreneur')` | `D(entrepreneur)` 内部仍依赖 `s.L2`（既有 `evalLevel3` 不改）；但 `C('entrepreneur')` **不依赖** `family` —— 这是唯一允许的"绕过串行" |
| `advisor` | `canShowSvc()` = `既有 fhes_advisor_grant 镜像 \|\| C('advisor')` | D3 双通道 OR |

### 6.2 四情形逐条（验收主依据）

| 情形 | `D` | `C` | L2 | L3 | L4 | 用户可见 |
|---|---|---|---|---|---|---|
| **①** 旧数据门槛已解锁但无码 | 真（L2/L3） | 假 | ✅ 可见 | ✅ 可见 | ❌ | 与 V5.0.6 完全一致，**零变化**；不掉级 |
| **②** 有码但无数据门槛 | 假 | 真 | 码为 L2 → ✅ | 码为 L3 → ✅；码为 L2 → ❌ | 码为 L4 → ✅ | 立即解锁，无需等 28 天；对应工作台直达 |
| **③** 两者皆有 | 真 | 真 | ✅ | ✅ | 视码 | 幂等，不过度提示；`角色与授权`卡显示两个来源 |
| **④** 码被收回（`C` 由真转假） | 假 | 假 | ❌ 关闭 | ❌ 关闭 | ❌ 关闭 | 入口消失 + E5 对应提示；**若该用户同时有旧数据门槛（`D` 真）则不受影响**（关键：不能误关老用户） |

### 6.3 实现约束（不得 clobber —— 已发现的真实风险）

| 风险 | 现状代码 | 要求 |
|---|---|---|
| `recomputeUnlock()` 会把 `s.L4` 写回 `canShowSvc()` | L10115 `s.L4=canShowSvc();` | ⛔ 该行**不得**成为 L4 依据；L4 一律走 `canShowSvc()`。若工程师把 `ROLE_GRANT_MEM` 结果写进 `s.L4`，即构成 D3 禁止的 localStorage 后门 → **门禁直接判红** |
| `canShowLevel()` 的 `L4` 分支恒 `false`（L10119 首行 `if(L==='L4')return false`）；`applyNavVisibility()`（L10215）与 `renderL3EntrepreneurWorkbench()`（L10514）沿用它 | L10119 / L10215 / L10514 | `canShowLevel('L2'\|'L3')` 内部改为「既有门槛 **\|\|** `roleGrantOf(role).granted`」；**`L4` 分支必须保持 `return false`**（L4 只能走 `canShowSvc()`），否则 L4 会出现两个判定入口 |
| `curLevel()` 用 `canShowSvc()` | L10207 | 保持调 `canShowSvc()`（其内部已含码域 OR）；否则码解锁的 L4 用户 `curLevel()` 停在 L1 → B01 等 SKU 误关 |
| `renderSvcConsole()` 自门禁 `canShowSvc()` | L10269 | 保持 `canShowSvc()`（无需改名） |
| `renderL2FamilyWorkbench()` 无自门禁 | L10381 | 需加 `canShowLevel('L2')` 自门禁（现在靠外层不渲染 → 有泄露风险） |
| 导航项属性 | 现状用 `data-level` | 本轮冻结为 **`data-role`**；`applyNavVisibility()` 改遍历 `[data-role]`，存量 `data-level` 属性保留兼容但不再新增 |

### 6.3-b 凭据域隔离的验证口径

> 断言**唯一真源**在 **§10.2（AC-29 ~ AC-34）**，此处只声明两条实现铁律，避免两处断言漂移：
> ①门禁脚本必须以 `JSON.parse(localStorage.getItem('wb_fhes_u_'+uid+'_fhes_level'))` **直读**断言，**不得**只断言 `canShowLevel()/canShowSvc()` —— 后者无法区分"是哪个域供的"，会掩盖状态位污染。
> ②**任何**对 `wb_fhes_u_<uid>_fhes_level` 内 `L1/L2/L3/L4` 位的写入，其唯一合法写者只有 `recomputeUnlock()`；出现第二个写者即判红。

---

## 7. 首次登录角色选择的交互要求

| 项 | 要求 |
|---|---|
| 弹出时机 | `enterApp()` 全部既有初始化执行**完毕之后**（即 `startOnboarding()` 之后），`requestAnimationFrame` 下一帧调 `openRolePickModal()`。**不得**阻塞首屏渲染，不得在 `enterApp` 之前弹 |
| 触发条件（`openRolePickModal()` 内部判定，全部满足） | ①已登录 ②`fhes_role_pick_<uid>` 中 `roleIntent` 为空 ③`savedAt`/`skipAt` 均为空 ④`curLevel()==='L1'` ⑤`roleGrantOf('family'/'entrepreneur'/'advisor').granted` 全为 `false` |
| 必不触发 | `roleIntent` 已有值；已持任一高阶角色；已点过「稍后再说」；`force!==true` 且演示/未登录态 |
| 可选几项 | 4 项，单列卡：个人健康自我管理 / 家庭健康主理人 / 创业者（事业—自我状态双轴）/ 健康顾问·机构。每项一行副文案（≤ 28 字） |
| 提交 | 统一走 `rolePickSave()`（读选中项 → 写 `fhes_role_pick_<uid>` → 非个人时转调 `openRoleCodeModal(role)`） |
| 可否跳过 | **可以**，且必须显式提供「稍后再说」（次级按钮，非隐藏） |
| 跳过后的默认角色 | **个人（personal）**。不写任何授权态，只写 `skipAt` |
| 选择「个人」后 | 不弹码框，`rolePickSave()` 直接完成 |
| 选择非个人后 | 必须弹 `openRoleCodeModal(role)`；**不输入码就关闭 = 视同跳过**（`roleIntent` 已记录，但角色未生效） |
| 二次进入如何找回入口 | 固定路径：`switchTab('dashboard')` → `switchHomeSub('mine')` → 「我的」页 `renderRoleGrantPanel()` 产出的「角色与授权」卡 → 按钮「输入角色授权码」→ `openRoleCodeModal(role)`。L1 用户的**首页零**高阶角色入口（遵循总原则①），`renderRoleSwitchBar()` 不渲染 |
| 卡片信息（已持角色时） | 当前持有的全部角色 + 每种的来源（「数据门槛」/「角色授权码 H-FAM-01」/「顾问授权」）+ 到期时间（若有）+ 「输入新码」按钮 |
| 无障碍 / 移动端 | 弹窗单列、不横向滚动；输入框 `inputmode="text"` `autocapitalize="characters"`；码统一大写显示 |

### 7.1 「已选过」标记与「是否持码」必须解耦（硬约束）

| 项 | 要求 |
|---|---|
| 标记载体 | 本地键 **`fhes_role_pick_<uid>`**（`{roleIntent, savedAt, skipAt}`）。⛔ 不再往 `evStore()` 加字段，⛔ 不新增第四个本地键 |
| 解耦规则 | 「已选过角色意向」**≠**「已持有该角色」。`roleIntent==='family'` 只表示意向，**不产生任何授权**、**不使 `roleGrantOf('family').granted` 为真** |
| 典型场景 | 用户首登选了「家庭健康主理人」但**没输码**就关闭。下次登录必须：①判定为 **L1**（`curLevel()==='L1'`）②**不重复弹**首登框（`roleIntent` 已非空，仅当 `openRolePickModal(true)` 强制时才弹）③`renderRoleGrantPanel()` 显示**「家庭健康主理人 · 待输入角色授权码」** + 「输入角色授权码」按钮 ④首页仍为零高阶入口 |
| 待输入码状态的文案 | 「你已选择『家庭健康主理人』，还需输入企业发放的角色授权码后才能开通。角色授权码仅用于角色解锁，不构成医疗或投资依据。」 |
| 禁止行为 | ⛔ 不得因"已选过"就当作授权；⛔ 不得用弹窗反复提醒（`skipAt` 非空即抑制）；⛔ 不得显示"即将开通""一步之遥"类进度暗示 |

### 7.2 角色卡（L1 状态）的展示约束（R4 裁定）

> 处理方式不是把卡藏起来（那会让跳过的人永远无法输入码），而是把它做成一张**合规上无可指摘的说明书式卡片**。
> 三条硬约束的完整清单、禁止词表与机检方式见 **§9.2 / §9.2-b**（唯一真源），此处只声明约束编号：**C1 禁诱导词 · C2 逐字合规声明 · C3 禁徽章/红点/动效/高亮底色**。对应验收：**AC-37**。

---

## 8. 角色专属页面要求

### 8.1 落地映射（⚠️ 关键事实校正：**不新建任何工作台容器**）

> **现状**：L2 / L3 / L4 三个工作台**都不是独立页面**，它们是 `renderL2FamilyWorkbench()` / `renderL3EntrepreneurWorkbench()` / `renderSvcConsole()` 自己吐出的卡片，容器 `#l2Workbench`（L10385）/ `#l3Workbench`（L10519）/ `#svcWorkbench`（L10270）**已经存在**，且已被 `renderMine()` L4192–L4216 `insertBefore` 挂到「我的」页。`switchTab()` 只有 4 个 tab。

⛔ **若新建容器去聚合这三个函数的输出，同一批工作台会在同一页渲染两遍**（重复 DOM id、重复事件绑定）。因此：

| 铁律 | 要求 |
|---|---|
| 不新建工作台容器 | ⛔ 不得新建 `#roleWorkbench` 一类聚合容器 |
| 不新增子页签 | ⛔ 不得新增 `#homeSubRole` 一类子页 |
| 唯一新增 HTML 容器 | ✅ **只有 `#roleSwitchBar`**（切换条本身，§8.3） |
| 其余新增 UI 均为浮层 | 首登弹窗、码弹窗、状态卡分别是 `openRolePickModal()` / `openRoleCodeModal(role)` / `renderRoleGrantPanel()` 的产物，**不参与**工作台容器体系 |

`roleSwitchTo(role)` 只做三件事：**切 tab → 切 homeSub → 滚到既有锚点**。

| 角色 | 目标 tab | 目标 homeSub | 锚点 id（**已存在**） | 渲染函数（**已存在，不改**） |
|---|---|---|---|---|
| `personal` | `dashboard` | `mine` | `#mineFamily` | 既有 |
| `family` | `dashboard` | `mine` | `#l2Workbench` | `renderL2FamilyWorkbench()` |
| `entrepreneur` | `dashboard` | `mine` | `#l3Workbench` | `renderL3EntrepreneurWorkbench()` |
| `advisor` | `dashboard` | `mine` | `#svcWorkbench` | `renderSvcConsole()` |

**`roleSwitchTo(role)` 标准实现序列**（伪代码级）：

```
switchTab('dashboard')            // 既有，幂等
switchHomeSub('mine')             // 既有，幂等
renderMine()                      // 既有，触发三个工作台 outerHTML 替换（不新建容器）
el = document.getElementById(ANCHOR[role])     // family→l2Workbench / entrepreneur→l3Workbench / advisor→svcWorkbench / personal→mineFamily
if(!el) el = document.getElementById('mineFamily')   // 锚点不存在时降级
el.scrollIntoView({block:'start', behavior:'smooth'})
写 fhes_role_landing_<uid> = { role:<角色名>, at:<ts> }        // ⚠️ 存角色名，不存子页名
上报 role_landing
```

### 8.1-b 这是有意为之的产品取舍，不是实现妥协（R1 裁定）

| 项 | 说明 |
|---|---|
| 取舍结论 | **维持页内定位**：不新增 tab、不新增前端路由、不拆分页面 |
| 为什么这是**产品决策**而非实现妥协 | 用户原话「具备了专门登录相关角色的专用页面」，其**产品内核**是「登录后我直接看到并停在自己的角色工作台，不需要自己去找」——页内定位**完整达成了这个内核**；"独立 URL / 独立 tab"只是达成路径之一，不是客户可感知的价值 |
| 为什么不做独立页 | ①三工作台同页堆叠是既有架构事实，拆页需路由层 + 导航重构，工作量与回归面放大 3–5 倍 ②会打断五副本同步链（`_sync_all92.js` 的 5 个目标）③对本特性的客户价值增量为**零** |
| 复盘触发条件 | 若后续出现"两个角色工作台**并排比对**"或"角色工作台需独立分享链接"，再评估独立页（另立项，不在 V5.0.7） |

**页内定位的可观测结果定义（供 AC 机器判定，R1 要求）**

`roleSwitchTo(role)` 成功必须同时满足：

| 观测量 | 判定方式 | 通过条件 |
|---|---|---|
| O1 目标锚点存在且已渲染 | `document.getElementById('<anchor>')` | 非 `null` 且 `offsetHeight > 0`（证明工作台已渲染，不是空 div） |
| O2 目标锚点在视口内 | `el.getBoundingClientRect()` | **`rect.top >= 0 && rect.top <= window.innerHeight`** |
| O3 landing 记录已写 | `JSON.parse(localStorage['fhes_role_landing_<uid>']).role` | 等于角色名（`personal`/`family`/`entrepreneur`/`advisor`），⛔ 不是子页名、⛔ 不是锚点名 |

> ⚠️ 不再要求 `window.scrollY > 0`：当目标锚点本身位于页面顶部附近时，`scrollY` 恒为 0 会造成**假红**。以 O1+O2 判定"可见"，以 O3 判定"记录正确"，两者合起来已能覆盖 L4 定位失效。

### 8.2 记住上次页

| 项 | 要求 |
|---|---|
| 存储键 | `fhes_role_landing_<uid>`（⚠️ **不带** `wb_fhes_` 前缀，从而**不进入** B6 同步域，避免手机/平板互相抢焦点） |
| 结构 | `{role:'family', at:<ts>}` —— **只记角色名**（`personal`/`family`/`entrepreneur`/`advisor`），⛔ 不记 `tab`/`sub`/`anchor`/子页名 |
| 写入时机 | `roleSwitchTo(role)` 成功后由 `roleSwitchTo` 自身写入；`renderRoleSwitchBar()` 切换时同样走 `roleSwitchTo` |
| 恢复优先级（确定性规则，**R6 已裁定**） | ①`fhes_role_landing_<uid>` 存在、`now - at < 24h`、且该角色当前**仍可见**（`canShowLevel`/`canShowSvc` 通过）→ `roleSwitchTo(landing.role)` ②否则 → 按持有角色默认锚点（多角色时 `advisor > entrepreneur > family` 取最高档） ③L1 → `dashboard/main` |
| 失效清理 | 恢复时若该角色已不可见（被收回），**不报错**，静默降级到 ②，并清除该键 |
| 粒度上限 | 只记角色名，**不记**滚动像素、不记表单草稿、不记子页签 |

### 8.3 首页角色切换条 `#roleSwitchBar`（**唯一新增 HTML 容器**）

| 项 | 要求 |
|---|---|
| 容器 | `#roleSwitchBar`，由 `renderRoleSwitchBar()` 渲染；**唯一**新增的 HTML 容器 |
| 位置 | `dashboard` tab 的首页子导航（`homeSubNav`）**正上方**，宽 100%，高度 ≤ 44px |
| 渲染条件 | 当前持有 ≥ 2 个角色时显示；**仅持 1 个角色时不显示**（避免空切换）；L1-only **不显示** |
| 文案 | 收起态：「当前角色：家庭健康主理人 ▾」；展开态列出全部持有角色，当前项右侧「✓」 |
| 行为 | 点击某项 → `roleSwitchTo(role)`；由 `roleSwitchTo` 写 `fhes_role_landing_<uid>` |
| 属性契约 | 每个角色入口带 **`data-role="personal\|family\|entrepreneur\|advisor"`**；当前项额外带 `aria-current="true"` |
| 禁止 | ⛔ 不列出"未持有的角色"作为可点击项（不得做付费/加购式诱导，见 §9） |
| 合规声明 | 切换条展开面板底部一行小字：「角色由企业线下核实后授权，仅用于角色解锁」 |
| 并行持有（R3） | 列出的是**当前实际可见的全部角色**。同时持 family + entrepreneur 码时列出两项，各自独立，选中任一项**不影响**另一项的可见性 |

### 8.4 顾问端「角色授权码管理」视图（D2）

| 项 | 要求 |
|---|---|
| 挂载方式 | 新增 `NAV_ITEMS` 项 `{id:'rolecode', n:'角色授权码', …}` + `NAV_GROUPS` 归入「客户与评估」组；`MERGED.rolecode = {tabs:[['codes','码发放与状态'],['grants','授予与使用记录']], def:'codes'}` |
| 权限 | 必须经 `canAccess('rolecode')`；未登记权限树的账号不可见（沿用现有兜底机制） |
| 页 1「码发放与状态」（表 A） | 列表列：码 / 角色 / `status`（`active`/`disabled`/`exhausted` + 派生"已过期"）/ 绑定对象（手机号脱敏 `138****8888`）/ 发放人 / 发放时间 / `validTo` / `usedCount` / 操作（停用·恢复·置为用尽） |
| 页 2「授予与使用记录」（表 B） | 只读表格：客户（脱敏）/ 角色 / `state`（`granted`/`revoked`）/ `code` / `at` / 操作人 `by`；支持按角色与按客户筛选；此页**唯一**可写操作是「收回」（`state→revoked`，不可逆） |
| 发放表单 | 必填：角色（`family`/`entrepreneur`/`advisor`）、绑定手机号或 uid（二选一，**必填**）、有效期（默认长期 / 填天数 → 写 `validTo`）、备注。码值：初期**手填**（`H-FAM-01` 形态）；**本期不做自动随机生成器**（§11） |
| 写侧约束 | 仅本视图可写两张表：`POST /api/submit/fhes_role_codes` 与 `POST /api/submit/fhes_role_grants`；`ver` 严格单调 +1。⛔ 客户端不得写这两张表 |
| 无第三张表 | 「使用记录」直接由表 B 的 `{code, at, by}` 呈现，**不新建** `fhes_role_code_use` 一类日志表 |
| L4 特别要求 | 发放 `advisor` 码时，表单顶部强制显示：「L4 须完成资质线下核实并经双人复核后方可发放」；未勾选「已核实」复选框不允许提交 |
| 空态 / 异常 | 云端不可达时显示「云端未就绪，暂无法读取码表」并禁用发放按钮（fail-closed） |

---

## 9. 文案口径与合规

### 9.1 用词铁律

| 规则 | 要求 |
|---|---|
| 统一称法 | 本特性的码一律称 **「角色授权码」**；⛔ **不得**简称「验证码」 |
| 防混淆 | 短信登录码必须完整称 **「短信验证码」**（已被既有代码使用，保持）。门禁断言：客户端全文不含 `角色验证码`、`授权验证码`、`解锁验证码` 三个串 |
| 禁用词（评审硬清单） | 诊断 / 治疗 / 根治 / 药 / 筛查 / 体检 / 亚健康 / 症状 / 调理 / 修复 / 病变 / 疾病 / 医嘱 / 健康评估 |
| 词表来源 | `06-合规词表/` + 门禁脚本 `_pw_eng_compliance.js`（沿用，不新建） |
| 作用域 | 本期新增/修改的**全部**可见字符串（弹窗、Toast、按钮、表头、空态、错误提示、顾问端表单）均须过词表 |

### 9.2 必备声明

| 位置 | 声明原文（**逐字，不得改写**） |
|---|---|
| **「角色与授权」卡（L1 状态·定稿主文案）** | 「**当前身份：个人用户。角色授权码用于开通家庭主理人 / 创业者 / 咨询师身份，由你的顾问线下核实后发放。**」 |
| **「角色与授权」卡（R4-C2 合规声明，每次渲染必含）** | 「**角色授权码仅用于角色解锁，不构成医疗或投资依据。**」（逐字，含句末句号） |
| 码输入弹窗 | 「仅用于角色解锁，不构成医疗或投资依据」 |
| 「角色与授权」卡片底部 | 「角色授权码由企业线下核实身份与能力后发放；平台不线上审核证件，不要求提供隐私证明材料」 |
| 切换条展开面板 | 「角色由企业线下核实后授权，仅用于角色解锁」 |
| L4 码输入弹窗追加 | 「服务资格以企业线下核实结论为准」 |
| 顾问端发放页 | 「码与实名绑定、禁止转借；异常使用将被停用」 |

### 9.2-b 「角色与授权」卡片的诱导性文案禁令（R4-C1，硬约束）

| 项 | 要求 |
|---|---|
| 禁止词 | 「升级」「解锁特权」「更多权益」「尊享」「立即开通」「限时」「仅剩」「名额」「一键」「快速获得」 |
| 允许的**唯一**中性句式 | 「角色授权码用于开通家庭主理人 / 创业者 / 咨询师身份」 |
| 允许的按钮文案 | 「输入角色授权码」（唯一动作按钮，不加感叹号、不加箭头符号） |
| 允许的状态文案 | 「待输入角色授权码」「已开通（来源：角色授权码 H-FAM-01）」「已开通（来源：数据门槛）」「已开通（来源：顾问授权）」「授权已到期」「授权已收回」「授权已停用」 |
| 视觉禁令（R4-C3） | ⛔ 无 badge / 红点 / 角标数字 ⛔ 无 `animation` / `@keyframes` / 脉冲动效 ⛔ 容器背景不得为强调色填充（白底或默认卡底） ⛔ 不得置于页面首屏第一屏的第一张卡位 |
| 理由 | 该卡必须读起来像**说明书**，而不是**促销位**。合规评审对"以权益诱导"极敏感，中性化是这张卡能长期存在的唯一方式 |

### 9.3 禁止的表达

| 类别 | 禁止示例 | 替代说法 |
|---|---|---|
| 医疗承诺 | 「解锁后可获得健康改善方案」「专业指导（按 §9.1 词表逐词自查）」 | 「解锁后可访问家庭协作类功能模块」 |
| 收益承诺 | 「解锁后可获得投资收益」「赚钱路径」 | 「解锁后可访问创业双轴自评与行动清单」 |
| 稀缺诱导 | 「限时解锁」「仅剩 3 个名额」 | 不出现 |
| 暗示审核替代 | 「输入码即视为资质合格」 | 「码由企业线下核实后发放」 |
| 泄露内部 | 错误提示中出现码表条目数、相近码、绑定者姓名 | 一律「角色授权码无效，请向企业确认」 |

---

## 10. 验收标准（AC-01 ~ AC-44）

> 约定：**前置** = 已满足的状态；**操作** = 可脚本化的动作；**期望** = DOM / localStorage / `console` / 网络请求层面的可观测结果。
> `ROLE_GRANT_MEM` 须通过 **`window.__roleGrantMem()`** 暴露**只读**快照供测试（⛔ 不得暴露写入口）；`roleGrantOf` 须通过 `window.__roleGrantOf(role)` 暴露只读调用。
> 角色字面量一律用 `personal`/`family`/`entrepreneur`/`advisor`，**不再用** `L1`–`L4` 之外的写法。

| 编号 | 前置条件 | 操作 | 期望可观测结果 |
|---|---|---|---|
| **AC-01** | 全新用户登录，`fhes_role_pick_<uid>` 无 `roleIntent`，无码 | 完成 `doLogin()` | `openRolePickModal()` 已渲染：4 个角色选项 + 「稍后再说」；DOM 中不含 `#roleCodeInput` |
| **AC-02** | 同 AC-01 | 选「个人健康自我管理」→ `rolePickSave()` | `JSON.parse(localStorage['fhes_role_pick_<uid>']).roleIntent==='personal'`；码弹窗**未**出现；首登弹窗消失；`ROLE_GRANT_MEM.roles` 四个角色位仅 `personal===true` |
| **AC-03** | 同 AC-01 | 选非个人角色 → `rolePickSave()` | `openRoleCodeModal(role)` 已渲染：含 `#roleCodeInput` 与声明串「仅用于角色解锁，不构成医疗或投资依据」；`ROLE_GRANT_MEM.roles` 中该角色仍 `false`（未兑换前不放行） |
| **AC-04** | 同 AC-01 | 点「稍后再说」 | `JSON.parse(localStorage['fhes_role_pick_<uid>']).skipAt > 0`；首登弹窗消失；再次 `openRolePickModal()`（非 force）不渲染 |
| **AC-05** | 码表 `H-FAM-01`：`role='family', status='active', boundUid=当前uid, validTo=0`；且 `fhes_role_grants` 中该 uid 的 `family.state='granted'` | 输 `h-fam-01`（小写）→ `roleCodeSubmit()` | 发出 `GET /api/all`；`__roleGrantMem().roles.family===true`；`roleGrantOf('family')` ⇒ `{granted:true, why:'ok', code:'H-FAM-01'}`；`canShowLevel('L2')===true`；`#l2Workbench` 存在且 `getBoundingClientRect().top` ∈ `[0, innerHeight]` |
| **AC-06** | 码 `H-BIZ-01` `role='entrepreneur'` 绑定当前 uid；`fhesLevelState().L2===false`；无 family 授予 | 输 `H-BIZ-01` → 提交 | `canShowLevel('L3')===true` 且 `canShowLevel('L2')===false`（**并行不蕴含**）；`#l3Workbench` 非空、`#l2Workbench` 为空；`curLevel()` 为创业者档 |
| **AC-07** | 码 `H-SVC-01` `role='advisor'` 绑定当前 uid；`SVC_GRANT_MEM.granted===false`（旧通道未授权） | 输 `H-SVC-01` → 提交 | `roleGrantOf('advisor').granted===true`；`canShowSvc()===true`（OR 生效）；同时 `SVC_GRANT_MEM.granted` **仍为 `false`**（证明是码通道生效、未篡改旧镜像）；`#svcWorkbench` 非空 |
| **AC-08** | `SVC_GRANT_MEM.granted===true`（顾问端已授权）且无任何 advisor 码 | 登录 | `canShowSvc()===true`（旧通道保留）；`__roleGrantMem().roles.advisor===false`；`#svcWorkbench` 非空 |
| **AC-09** | 码表无 `H-FAM-99` | 输 `H-FAM-99` → 提交 | Toast 逐字「角色授权码无效，请向企业确认」；`roleGrantOf('family')` ⇒ `granted:false`；提示串中不含码表条目数、不含任何其它码值 |
| **AC-10** | 码 `H-BIZ-01` 存在 | 在 `openRoleCodeModal('family')` 中输入 `H-BIZ-01` → 提交 | **未发出**网络请求（`GET /api/all` 计数不增）；Toast 含「创业者类角色授权码」；`ROLE_GRANT_MEM` 不变 |
| **AC-11** | 无码 | 提交 `ABC`（无前缀） | 未联网；`#roleCodeInput` 进入错误态；提示含「格式不正确」与示例 `H-FAM-01` |
| **AC-12** | 码 `H-FAM-01` 的 `boundUid` 为他人 | 当前用户提交 | Toast 逐字「该角色授权码已绑定其他账户，请联系企业」；`roleGrantOf('family').granted===false`；响应/提示中不含绑定者 uid、手机号、姓名任何片段 |
| **AC-13** | 码 `H-FAM-02` `status='disabled'` | 提交 | Toast 含「已停用」；`canShowLevel('L2')===false` |
| **AC-14** | 码 `H-FAM-03` `status='active'`，但 `fhes_role_grants` 该 uid 的 `family.state='revoked'` | 提交 | Toast 含「已收回」；`roleGrantOf('family')` ⇒ **`{granted:false, why:'revoked'}`**（⛔ 不是 `granted:true`）；`canShowLevel('L2')===false` |
| **AC-15** | 码 `H-FAM-04` `status='active'` 但 `validTo = now-1000` | 提交 | Toast 含「已到期」；判定由 `validTo` **实时派生**，**不依赖** `status` 字段；码表中断言 `status` 仍为 `'active'`（证明 `'expired'` 未落库） |
| **AC-16** | 码 `H-FAM-05` `status='exhausted'` | 提交 | Toast 含「可用次数已用完」；`canShowLevel('L2')===false` |
| **AC-17** | 已通过 AC-05 持有 family 码角色 | 断网后重新登录（`roleGrantPull()` 全失败） | 顶部黄条首句「角色授权状态需联网确认」；`__roleGrantMem().confirmed===false`；`roleGrantOf('family')` ⇒ `{granted:false, why:'offline'}`；`canShowLevel('L2')===false`；`#l2Workbench` 为空 |
| **AC-18** | 同时具备 `fhesLevelState().L2===true`（旧门槛）与 family 码 | 断网后重新登录 | 顶部黄条出现，但 `canShowLevel('L2')===true` 且 `#l2Workbench` 非空（**旧路径不受离线影响**） |
| **AC-19** | `apiGet('/api/all')` 被置为 5 秒超时 | 登录 | `roleGrantOf(任一角色)` ⇒ `granted:false` 且 `why ∈ {'offline','err'}`；出现「立即重试」按钮；点重试发起新请求且 `GET /api/all` 计数 +1 |
| **AC-20** | `apiGet` 返回 `{submits:{}}`（无 `fhes_role_codes` 与 `fhes_role_grants`） | 登录 | `__roleGrantMem().confirmed===true` 但四个角色位仅 `personal===true`；**不得**出现任何角色工作台（验证"无记录 ≠ 通过"） |
| **AC-21** | 已通过 AC-05 持有 family | 再次提交同一 `H-FAM-01` | Toast 含「已生效，无需重复输入」；`roleGrantOf('family').granted` 仍 `true`；`role_landing` 不重复上报 |
| **AC-22** | 已通过 AC-05 持有 family，随后顾问端把 `fhes_role_grants` 该角色置 `state='revoked'` | 触发 `roleGrantPull(true)` | `canShowLevel('L2')===false`；`#l2Workbench` 为空；若用户正停留该锚点，`roleRevokeNotice()` 显示含「该角色授权已收回」的空态卡 + 回首页按钮；`JSON.parse(localStorage['fhes_role_landing_<uid>']).role` 被清除 |
| **AC-23** | 已通过 AC-05、AC-06 同时持有 family + entrepreneur | 登录 | `#roleSwitchBar` 存在（高度 ≤44px）且文案含「当前角色：」；展开列出 **2** 项，每项带 `data-role`；**不**列出 advisor |
| **AC-24** | 仅持 L1（无码、无旧门槛） | 登录 | `#roleSwitchBar` **不存在**；首页 DOM 不含「家庭工作台」「创业者工作台」「服务者操作台」任一文案（遵循总原则①） |
| **AC-25** | 已持 family + entrepreneur | 在 `#l2Workbench` 停留 5 秒后登出再登录 | `roleSwitchTo('family')` 被触发：`#l2Workbench` 存在且 `rect.top ∈ [0, innerHeight]`；`JSON.parse(localStorage['fhes_role_landing_<uid>']).role === 'family'`（**存角色名，不是子页名/锚点名**）；`switchHomeSub` 为 `mine` |
| **AC-26** | `fhes_role_landing_<uid>` 的 `role='family'` 但 family 已被收回 | 登录 | 不抛错、不显示异常弹窗；静默降级到剩余最高档锚点；该键被清除 |
| **AC-27** | 源码运行期静态检查 | 运行门禁脚本 | ①`canShowLevel.toString()` 含 `if(L==='L4')return false`（L4 分支未被改写）②`canShowSvc.toString()` **不含** `localStorage` 且**不含** `load(` ③客户端全文不含 `apiPost('/api/submit/fhes_role_codes'` 与 `apiPost('/api/submit/fhes_role_grants'` ④客户端全文不含子串 `角色验证码`/`授权验证码`/`解锁验证码` ⑤`ROLE_GRANT_MEM` 定义块内不含 `localStorage`/`sessionStorage`/`indexedDB`/`document.cookie` ⑥新增可见文案 0 命中 §9.1 禁用词 |
| **AC-28** | 完整升级路径 | 用 V5.0.6 的既有账号（`fhesLevelState().L2===true` 或 `L3===true`）登录 V5.0.7 | `curLevel()` 升级前后**相等**（回归快照对比）；三个工作台 DOM 存在性与升级前一致（**老用户零降级**） |

#### 10.2 凭据域隔离断言（§4.5 H1–H5，D3 核心可验证点）

| 编号 | 前置条件 | 操作 | 期望可观测结果 |
|---|---|---|---|
| **AC-29** | 全新用户，无码、无旧门槛 | 输入正确 `H-SVC-01` → 兑换成功 | `JSON.parse(localStorage['wb_fhes_u_<uid>_fhes_level']).L4 === false`（**必须仍为 false**）；同时 `canShowSvc()===true`、`#svcWorkbench` 非空 |
| **AC-30** | 承接 AC-29（`canShowSvc()===true`） | 重载页面，并将 `GET /api/all` 全部拦截为失败 | `canShowSvc()===false`；`#svcWorkbench` 为空；`localStorage['wb_fhes_u_<uid>_fhes_level'].L4` 仍为 `false`（**证明无任何 localStorage 复原路径**） |
| **AC-31** | 全新用户，无旧门槛 | 输入正确 `H-FAM-01` → 兑换成功 | `fhesLevelState().L2 === false`（码通道未写入状态位）；`fhesLevelState().L3 === false`；而 `canShowLevel('L2')===true`、`#l2Workbench` 非空。换 entrepreneur 码同理断言 `.L3 === false` |
| **AC-32** | 承接 AC-31，随后顾问端把 `fhes_role_grants` 的 `family.state` 置 `'revoked'` | 触发 `roleGrantPull(true)` | `canShowLevel('L2')===false`；`fhesLevelState().L2` 仍为 `false`（两域均未被污染 ⇒ **"收回即关入口"成立**） |
| **AC-33** | 同一 uid `fhesLevelState().L3===true`（旧门槛）且持 entrepreneur 码 | 把该角色 `state` 置 `'revoked'` 后重新拉取 | `canShowLevel('L3')` **仍为 `true`**（旧门槛域不受码域影响）；`#l3Workbench` 仍非空 |
| **AC-34** | `SVC_GRANT_MEM.granted===false`、advisor 码已解锁 | 调用 `recomputeUnlock()` | `localStorage[...].L4` 仍为 `false`；且 `canShowSvc()` **仍为 `true`**（未被 clobber） |

#### 10.3 首登解耦 / 角色卡合规 / 页内定位 / 并行不蕴含 / 纵深防御（R1·R2·R3·R4·R5 裁定落地）

| 编号 | 前置条件 | 操作 | 期望可观测结果 |
|---|---|---|---|
| **AC-35** | 首登弹窗中选「家庭健康主理人」但**不输码**直接关闭 | 登出后重新登录（同设备；再在另一设备重复） | `curLevel()` 为个人档；`openRolePickModal()`（非 force）**不渲染**；`renderRoleGrantPanel()` 输出含「家庭健康主理人」与「待输入角色授权码」及「输入角色授权码」按钮；`#roleSwitchBar` 不存在 |
| **AC-36** | `JSON.parse(localStorage['fhes_role_pick_<uid>']).roleIntent==='family'`（已选未持码） | 检查 `ROLE_GRANT_MEM` 与两级状态位 | `__roleGrantMem().roles` 四角色位仅 `personal===true`；`fhesLevelState().L2===false`；`roleGrantOf('family').granted===false`（**意向不产生授权**） |
| **AC-37** | L1 状态 | 取 `renderRoleGrantPanel()` 返回串做静态扫描 | ①正则 `/(升级\|解锁特权\|更多权益\|尊享\|立即开通\|限时\|仅剩\|名额\|一键\|快速获得)/` 命中数 = 0 ②逐字含「角色授权码仅用于角色解锁，不构成医疗或投资依据。」（含句号）③逐字含定稿主文案「当前身份：个人用户。角色授权码用于开通家庭主理人 / 创业者 / 咨询师身份，由你的顾问线下核实后发放。」④串内无 `badge`/`b-red`/`b-amber` class、无 `animation:`、无 `@keyframes`、无强调色背景 |
| **AC-38** | 断网（`navigator.onLine=false`） | 登录并停留 3 秒 | 顶部黄条**以「角色授权状态需联网确认」开头**；含「联网后会自动恢复」；**不含**「网络异常」「权限已失效」「授权已取消」；页面无任何"离线继续使用 / 暂先进入"按钮或链接 |
| **AC-39** | 持 family 码；`#l3Workbench`/`#svcWorkbench` 位于其后 | 登录触发 `roleSwitchTo('family')` | `#l2Workbench` 非 `null` 且 `offsetHeight>0`；`getBoundingClientRect().top >= 0 && rect.top <= window.innerHeight`；`JSON.parse(localStorage['fhes_role_landing_<uid>']).role === 'family'`。entrepreneur → `#l3Workbench` 同理；advisor → `#svcWorkbench` 同理；personal → `#mineFamily` 同理 |
| **AC-40** | 码 `H-FAM-07`：`status='active'` 但 `maxUses=1`、`usedCount=1` | 提交 `H-FAM-07` | Toast 逐字「该角色授权可用次数已用完，请联系企业」；`canShowLevel('L2')===false`；源码该拒绝分支附近注释含「纵深防御」与「非权威判定」 |
| **AC-41** | 仅持 entrepreneur 码，`fhesLevelState().L2===false`（R3 边界） | 登录 | `canShowLevel('L3')===true` 且 `#l3Workbench` 非空；`canShowLevel('L2')===false` 且 `#l2Workbench` 为空；追加 family 码后两者均 `true`，且 L3 仍 `true` |
| **AC-42** | 仅持 entrepreneur 码（**未持 family**） | 遍历 `[data-role]` 全部入口节点 | ①`document.querySelectorAll('[data-role="entrepreneur"]')` 中至少 1 个节点 `offsetParent !== null`（**正向可用**）②**`[data-role="family"]` 的所有节点 `getComputedStyle(el).display === 'none'`**（**负向断言：并行不蕴含的可验证点**）③`[data-role="advisor"]` 同理 `display==='none'` ④`#roleSwitchBar` 内只有 1 个可点击角色项 |
| **AC-43** | 表 A 有 `H-FAM-01`（`role=family`、`status=active`、`validTo=0`、`maxUses=0`、`boundUid=当前 uid`）；表 B **无**该 uid 的 `family` 记录（顾问端未落库） | 输 `H-FAM-01` → `roleCodeSubmit()` | ①兑换全程 **`POST` 请求计数 = 0**（拦 fetch 统计所有 `POST /api/submit/*`，且不得出现任何新的"请求键"）②`roleGrantOf('family')` ⇒ **`{granted:true, why:'ok', code:'H-FAM-01'}`**（来源为表 A）③`canShowLevel('L2')===true` 且 `#l2Workbench` 非空 ⇒ 证明「零写 + 即时生效」并存 |
| **AC-44** | 表 A `H-FAM-01` 仍 `status=active` 且 `boundUid=当前 uid`；**同时**表 B 该 uid 的 `family.state='revoked'`（否决位与绑定位并存） | 登录 / `roleGrantPull(true)` | `roleGrantOf('family')` ⇒ **`{granted:false, why:'revoked'}`**（第 ⑤ 步否决优先于第 ⑦ 步绑定）；`canShowLevel('L2')===false` 且 `#l2Workbench` 为空 ⇒ 证明「收回即关入口」不被旧绑定反向覆盖 |

**补充（非编号，纳入同批门禁）**

- 顾问端：新增 `NAV_ITEMS` 项 `rolecode` 在 `canAccess('rolecode')===false` 的账号下侧栏不出现（AC-27 的顾问端等价断言）。
- 顾问端：发放 L4 码时未勾选「已核实」→ 提交按钮 disabled（可断言 `disabled` 属性）。
- 版本四戳互锁：客户端 / 顾问端 `V5.0.7` 全站点无 `V5.0.6` 残留（沿用既有四戳门禁）。

---

## 11. 不在本期范围（明确排除）

| 排除项 | 理由 |
|---|---|
| 线上证件审核（上传身份证 / 资质照片 / OCR） | 上游文档明令"平台不做线上证件审核"，且触碰隐私合规红线 |
| 人脸识别 / 实名核验 / 三要素校验 | 同上；本期不做任何生物特征采集 |
| 角色授权码的**自动随机生成器**（批量生成、加密随机、二维码） | 本期仅支持顾问端**手填**码值；生成算法与批量工具后续单独立项 |
| 码的分销 / 裂变 / 转赠 / 推荐奖励 | 与"一人一码、禁止转借"直接冲突 |
| 新增独立页面 / 新 tab / 前端路由 | 三个工作台已在「我的」页内，本期只做页内定位（见 §8.1） |
| 新增 SKU 门槛（`ROLE_SKU_MIN` 扩充） | 定价/商业化决策，需另行裁定 |
| 服务端校验逻辑改造（relay 增加业务规则） | 现有 relay 为哑 KV 存储；本期以"码表仅顾问端可写 + 客户端只读"达成同等安全目标 |
| L2/L3 旧数据门槛规则的放宽或收紧 | 保持 `evalLevel2`/`evalLevel3` 一字不改，仅做并集 |
| 多语言 / 无障碍专项 | 非本期目标 |
| 邮件 / 短信通知客户"你的码已发放" | 需触达通道，另立项 |

---

## 12. 附录：冲突事项与主理人裁定结论（R1–R6 已全部裁定）

> 以下 6 条为核对真源代码与上游文档时发现的实质冲突点。**主理人已全部拍板，结论即为本 PRD 的定稿要求**，无需再议。落地位置见"落点"列。

| 编号 | 原冲突 | **裁定结论（定稿）** | 落点 |
|---|---|---|---|
| **R1** | "专属页面"语义：三个工作台不是独立页面（全部堆在「我的」页 `#mineFamily` 之后，L4180–L4216） | **维持页内定位。** 并在 PRD 中明确写清这是**有意为之的产品取舍**而非实现妥协；把"页内定位 = 该角色工作台置顶并滚入视口"定义为可观测结果（锚点存在 + 视口位置 + 滚动位置三量），使 AC 可机器判定 | §8.1-b（取舍论证）+ §8.1（O1/O2/O3）+ AC-39 |
| **R2** | 离线 fail-closed 与"并集不掉级"的张力 | **维持严格 fail-closed。** 不引入本地签名收据、不设宽限期（理由：V5.0.4 刚封堵"同源可写即后门"，此刻开 7 天窗口等于自证前轮封堵不彻底）。**追加产品话术指引**：离线条目首句必须为「角色授权状态需联网确认」，让客户预期对齐，不得含糊报「网络异常」 | §5 E6 + §5 话术指引表 + AC-38 |
| **R3** | L3/L4 是否蕴含 L2 工作台 | **维持不蕴含。** 并补边界说明：若同时持 `family` 码则两者都可见、**互不覆盖**；且 **`entrepreneur` 码不因 `family` 未开而失效**。"并行"指互不依赖，不是互相蕴含 | §2.3 R3 边界表 + §8.3 + **AC-41 / AC-42** |
| **R4** | 总原则①"个人页不展示高阶入口"与"跳过的人无法找回入口" | **采纳折中并收紧文案。** L1 首页零入口（AC-24 保留）；入口常驻「我的 → 角色与授权」次级卡。三条硬约束：①禁诱导词（升级/解锁特权/更多权益/尊享/立即开通/限时/仅剩/名额）②必须逐字含「角色授权码仅用于角色解锁，不构成医疗或投资依据。」③L1 状态下不得使用徽章、红点、动效或高亮底色。目标：把它做成**合规上无可指摘的说明书式卡片** | §7.1（解耦）+ §7.2（约束索引）+ §9.2/§9.2-b + AC-35/36/37 |
| **R5** | `maxUses` 的安全语义（relay 哑 KV，无法原子累加） | **采纳，并加一层非权威防御。** `maxUses` 定位审计字段，权威失效由顾问端置 `status`；同时客户端发现 `usedCount >= maxUses` 必须**直接拒绝**并提示联系顾问，代码注释须写明"纵深防御·非权威判定" | §4.3（R5 表）+ §5 E14 + AC-40 |
| **R6** | "自动跳专属页"与"记住上次页"的优先级 | **采纳确定性规则。** `last_page` 24h 内且目标仍可见 → 优先；否则角色默认锚点（多角色取最高档）；L1 → 首页 | §8.2 + AC-25/AC-26 |

### 12.1 主理人追加的三条必须项（已全部写入）

| # | 必须项 | 落点与断言 |
|---|---|---|
| **M1** | **码解锁的 L4 绝不写 `s.L4`**：`recomputeUnlock()` 中 `s.L4=canShowSvc(); saveFhesLevel(s);` 保持原样不动；断言 `wb_fhes_u_<uid>_fhes_level` 的 `L4` 在码解锁后**仍为 false**，L4 可见性只由内存镜像在当次会话内成立 | §4.5 H2/H3、§4.3 表 A/B 字段、§6.3-b、**AC-29 / AC-30 / AC-34** |
| **M2** | **`wb_fhes_u_<uid>_fhes_level` 的 L2/L3 字段同样不得由码通道写入**：码通道与旧数据门槛是两套凭据域取并集，不能互相污染状态位，否则"码被收回后入口关闭"做不到（收回时无法回滚，因为分不清哪些是码给的） | **新增 §4.5「两套凭据域必须隔离」H1–H5 硬约束**、§6.3-b、**AC-31 / AC-32 / AC-33** |
| **M3** | **首登「已选过」标记必须与「是否已持码」解耦**：选过「家庭主理人」但没输码的人，下次登录仍识别为个人（`personal`），**只在角色卡里显示待输入码状态**，不得重复弹首登框。载体 = `fhes_role_pick_<uid>`（`{roleIntent, savedAt, skipAt}`）；⛔ **不往 `evStore()` 加任何字段** | §7.1（解耦规则 + 典型场景 + 禁止行为）、§4.4 三键职责表、**AC-35 / AC-36** |

### 12.2 与架构冻结文件的对齐记录（X-1 ~ X-8，已全部闭环）

架构侧 `DESIGN_角色登录与资质识别_V5.0.7_施工口径冻结v2.md` 核对出 8 处问题，处理如下：

| 编号 | 问题 | 结论与落点 |
|---|---|---|
| **X-1** | 「收回」作用在哪张表 | ✅ 采纳架构裁定：`revoked` **只在表 B**；§5 **E5 / E11** 已改写为"授予域 `state='revoked'`"；AC-14 已用"表 B `family.state='revoked'` + 表 A `status='active'`"构造用例 |
| **X-2** | 码状态词 `active` vs `issued` | ✅ 已统一为 **`active`**（正文已全部为 `active`；本表外无残留，属笔误已清除） |
| **X-3 / X-4** | 「客户端零写」与「兑换即时生效」冲突 | ✅ 采纳架构方案：**码的绑定关系本身即授予凭据** ⇒ 客户端纯读即可即时解锁。新增 **§2.5 八步判定序**；§4.3「兑换请求」行改为「兑换 = 零写 + 纯读」；AC-43 断言"兑换全程 POST 计数 = 0 且即时解锁"，AC-44 断言"表 B 否决优先于表 A 绑定" |
| **X-5** | §3.1 用 `evStore()` 但 §7.1 ⛔ 禁 | ✅ 按 §7.1：载体 = `fhes_role_pick_<uid>`；AC-02 / AC-04 已改为读该键；§12.1 M3 同步改正 |
| **X-6** | AC-27① 「`canShowLevel(` 调用点 = 1」会导致 `applyNavVisibility`/`renderL3` 无法调用 | ✅ 已废弃该措辞，改为 **`canShowLevel.toString()` 含 `if(L==='L4')return false`** 的运行期子串断言（不再数调用点、不再数行号；正文已无"调用点计数"类断言） |
| **X-7** | 口头口径与 PRD 正文不一致 | ✅ **一律以 PRD 正文为准**（§0.3 命名口径 + §2.5 冻结表）。本人此前第一条消息列出的是"旧→新替换映射"，其左侧旧名**不是**在用口径 |
| **X-8** | §2.5 门禁断言笔误 `fhes_role_codess`（双 s）→ 会产生永远为真的假绿 | ✅ **已修正**（真缺陷，感谢抓出；正文现为正确拼写，仅本条记录保留错拼以便追溯） |
| 缺口 | `roleGrantOf().code` 来源未定义 | ✅ 已补入 §2.5：**表 B 命中取 `B.code`，表 A 命中取 `A.code`**，并由 AC-43 断言表 A 路径的 `code` 值 |

**R3「并行不蕴含」与架构落地一致，确认无异议**：`canShowLevel('L2')` = 数据门槛 L2 **‖** `roleGrantOf('family')`（不含 `entrepreneur`/`advisor`）；`canShowLevel('L3')` = 数据门槛 L3 **‖** `roleGrantOf('entrepreneur')`，且**码路径不依赖 `s.L2`**（AC-06 要求 `L2===false` 时 `L3===true`）；数据门槛 L3 仍依赖 `s.L2`（`evalLevel3` 不改）——"绕过串行"只允许发生在码路径。

---

## 13. 交付与流程约束（非功能）

| 项 | 要求 |
|---|---|
| 版本 | 客户端 + 顾问端同批 **V5.0.7**；四处版本戳（`version` 常量、页脚、`FHES_CHANGELOG`、JS 侧变更说明）互锁，站点无 `V5.0.6` 残留 |
| 副本同步 | 客户端真源改完后按既有 `_sync_all92.js` 链路同步 5 个副本（`deploy-client/index.html`、`deploy/index.html`、`publish-client/fhes-workspace.html`、`publish-client/index.html`、`web-client/index.html`），md5/size 逐字节核对 |
| 资产闸 | 新增 JS 后须按既有口径抬闸，并同步三处阈值引用；⛔ **禁跑 `_build.js`**（历史铁律） |
| 门禁 | 新增 `_pw_v507_role.js` + `_pw_v507_role_mutation.js`（变异证明非假绿），并纳入全量回归 12 脚本 |
| 数据迁移 | **零迁移**。`wb_fhes_u_<uid>_fhes_level` 结构不变；`evStore()` **不新增任何字段**；新增三个本地键 `fhes_role_pick_<uid>` / `fhes_role_landing_<uid>` / `fhes_role_cache_<uid>`（均不带 `wb_fhes_` 前缀 ⇒ 不进 B6 同步域） |
| 回滚 | 回滚到 V5.0.6 后：码角色因 `ROLE_GRANT_MEM` 不持久化而**自然消失**；旧门槛角色不受影响；云端口令表留存但无消费者 → 无损回滚 |
