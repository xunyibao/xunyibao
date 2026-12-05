# FHES 三级权限 `user_roles` 账号配置清单 V1.0

- 日期：2026-12-01
- 背景：主理人反馈"顾问端三级权限没看到落地"。代码层四个断点已修复并部署（新云 7JURFAAY5E），本清单解决**数据层**配置——即哪些账号需要在 `user_roles` 表里有 `active` 角色行。
- 边界：**本清单仅为配置指引，零线上写**。线上数据变更须主理人另轮显式授权，且 uid 必须由平台真实签发，禁止编造。

---

## 一、三级权限体系口径（代码为准）

| 项 | 权威值 | 来源 |
|---|---|---|
| 三级角色 | `consultant`（顾问，level 0）/ `senior`（资深顾问，level 1）/ `admin`（超级管理员，level 2） | `src/consultant/app.js` ROLE_LEVEL L1042、ROLES L1045 |
| 角色唯一权威 | `user_roles` 表 `status='active'` 行 | app.js L11457 注释 + L11495 查询 |
| 默认进入角色 | 取最高：admin > senior > consultant | app.js L11503-11508 |
| 身份来源 | 登录账号的平台数字 uid（`session.user.id` = JWT `sub`） | app.js L11453-11455 |
| 读失败行为 | fail-closed：保留缓存角色，绝不静默降级 consultant | app.js L11485-11492 |
| profiles.role | 恒为 `consultant`（D5 规则），不再作为身份来源 | app.js L11457 |

**关键结论**：账号有没有 senior/admin 权限，不取决于 profiles，只取决于 `user_roles` 里有没有该 uid 的 `active` 角色行。

---

## 二、线上现状（只读取证，2026-12-01 02:20）

查询目标：新云 7JURFAAY5E（`appId=wbapp_VTpCS5dkUaWmo6a6m2t7S9`）

| 表 | 实际内容 |
|---|---|
| `public.users` | 仅 1 行：`id=<UID_REDACTED>` / `username=admin` / `display_name=系统管理员` / `status=active` / `default_role=admin` |
| `public.user_roles` | 仅 3 行，均属 admin uid `<UID_REDACTED>`：`consultant`+`senior`+`admin`，全 `active`，`granted_by=bootstrap_2026-11-28` |
| `role_permissions` | 117 行（39 页 × 3 角色），已由 T01_03 种子 |

**诊断**：除 admin 外无任何账号配置了 senior/admin 角色行。真实顾问（如张之千）若用其平台数字 uid 登录，`user_roles` 无对应行 → 触发 `_applyRoleFail` → 保留缓存默认 `consultant` → 资深/管理员菜单不可见。这就是"看不到三级权限"的**数据层根因**，代码修复无法替代数据配置。

---

## 三、配置清单（需主理人确认后执行）

### 3.1 待配置账号

| 序号 | 账号（人） | 期望角色 | 平台数字 uid | 说明 |
|---|---|---|---|---|
| 1 | 系统管理员 admin | admin + senior + consultant | `<UID_REDACTED>` | **已配置齐全，无需改动** |
| 2 | 张之千（主理人本人） | senior + consultant | ⚠️ 待平台签发的数字 uid 填入 | 现仅 profiles 有超级顾问行（老云 lrDReX uid `<UID_REDACTED>`），**新云 user_roles 无对应行** |
| 3 | 其他需升资深/管理员的顾问 | 按实际授予 | ⚠️ 待各账号真实登录后取数字 uid | 未列入则保持默认 consultant |

> ⚠️ **uid 铁律**：`user_roles.user_id` 必须是该账号在**新云**登录时平台签发的数字 uid（读取 `session.user.id` / JWT `sub`），**禁止**用本地 uid（`<EXAMPLE_UID>`）、禁止用老云 uid（如 `<UID_REDACTED>`）、禁止编造。

### 3.2 获取正确 uid 的方法（只读，无需写库）

1. 让目标顾问在新云顾问端用真账密登录：`https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E`。
2. 登录后从会话读取 `session.user.id`（或 JWT `sub`），即平台签发的数字 uid。
3. 将该 uid 填入 3.1 表格后再执行 SQL。

### 3.3 执行用 SQL 模板（参数化，未执行）

```sql
-- 前置：确认 public.users 已有该 uid 行（若无，先由平台建号流程创建，禁止手造 uid）
-- 授权资深顾问：给 uid 增加 senior + consultant 两条 active 角色行
INSERT INTO public.user_roles(user_id, role, status, granted_by, reason)
VALUES
  ('<平台签发的数字uid>', 'consultant', 'active', 'manual_2026-12-01', '资深顾问授权'),
  ('<平台签发的数字uid>', 'senior',     'active', 'manual_2026-12-01', '资深顾问授权')
ON CONFLICT (user_id, role) DO NOTHING;

-- 若需授予管理员：再加一条 admin（通常 senior 已够，除非确需超级管理员）
-- INSERT INTO public.user_roles(user_id, role, status, granted_by, reason)
-- VALUES ('<平台签发的数字uid>', 'admin', 'active', 'manual_2026-12-01', '管理员授权')
-- ON CONFLICT (user_id, role) DO NOTHING;

-- 撤销角色（如需）：把 status 置为非 active 即可（RLS 仅读 active 行，前端自然不可见）
-- UPDATE public.user_roles SET status='revoked' WHERE user_id='<uid>' AND role='senior';
```

执行通道说明：
- `user_roles` 表 RLS：`authenticated` 仅可读 `status='active'` 行；**无 INSERT/UPDATE 策略** → 前端/anon 写入被拒。
- 授权写入须走云数据库管理通道（`db_exec_sql mode=migrate/write`，管理员角色绕过 RLS），由主理人显式授权后执行。
- 幂等：`ON CONFLICT (user_id, role) DO NOTHING`，可重复执行不产生重复行。

---

## 四、验证方法（配置后）

| 检查项 | 预期 |
|---|---|
| `SELECT role FROM public.user_roles WHERE user_id='<uid>' AND status='active'` | 返回 `senior`（及 `consultant`） |
| 目标账号重新登录顾问端 | 身份胶囊显示"资深顾问"，可切换角色 |
| 左列菜单 | 可见 `senior` 级页面（tags/comp/algo/rulesalgo/fbinbank/rolecodes 等） |
| `rolecodes` 历史页 | 可见且只读（按钮禁用，提示"历史只读"） |
| admin 账号 | 不受影响，仍三角色齐全 |

---

## 五、当前状态与待办

- ✅ 代码层四断点已修复并部署（新云 7JURFAAY5E），线上逐字节取证 11/11 ALL_GREEN。
- ✅ 线上真值已查明：仅 admin 三角色齐全。
- ⏳ 待主理人提供张之千及其他需授权顾问的**新云平台数字 uid**。
- ⏳ 待主理人显式授权后，方可执行 3.3 SQL 写入 `user_roles`。
- ⛔ 本轮零线上写、零 uid 编造、零 profiles 改动。
