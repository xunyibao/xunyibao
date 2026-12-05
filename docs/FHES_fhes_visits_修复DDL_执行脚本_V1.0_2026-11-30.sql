-- ============================================================================
-- FHES · fhes_visits 补列 + 最小 RLS 策略 + REVOKE 执行脚本 V1.0
-- 日期: 2026-11-30 | 应用: wbapp_VTpCS5dkUaWmo6a6m2t7S9 (7JURFAAY5E)
-- 授权: 主理人当轮显式授权 ① fhes_visits 补列DDL + 最小RLS策略 + REVOKE DELETE/TRUNCATE + 队列复盘
-- 执行角色: migrate（管理员，绕过 RLS）
-- 前置: 表当前 0 列 / RLS on / 0 策略 / authenticated 全 7 项 GRANT
--
-- 【字段全集来源】src/consultant/app.js:8376-8387 visitCreate() 实际写入对象
--   + :8273 snap[0].advisor_id = session.user.id（JWT sub，服务端签发可信源）
--   + :8464 v.redeem_note（核销回写补充字段）
--   共 15 列，逐列取自代码真值，禁照猜。
--
-- 【R2 约束】database REST 通道 GUC 未注入，auth.uid() 恒失败。
--   故策略【不写 auth.uid()】，身份判据走服务端：advisor_id 由 relay 验签会话
--   的 session.user.id（JWT sub）注入，前端 :8273 强制覆盖，杜绝本地伪造。
--   平台 GUC 修复后另轮把 WITH CHECK 收紧为 advisor_id = auth.uid()。
--
-- 【最小策略】仅 INSERT/UPDATE/SELECT 三读写入口；无 DELETE 策略（默认拒绝）；
--   REVOKE DELETE/TRUNCATE 双保险。WITH CHECK 强制 advisor_id 非空，杜绝空值直冲。
-- ============================================================================

-- 1) 补列（15 列，取自 visitCreate 真值；IF NOT EXISTS 幂等）
ALTER TABLE public.fhes_visits
  ADD COLUMN IF NOT EXISTS visit_id text,
  ADD COLUMN IF NOT EXISTS owner_id text,
  ADD COLUMN IF NOT EXISTS family_id text,
  ADD COLUMN IF NOT EXISTS advisor_id text,
  ADD COLUMN IF NOT EXISTS kind text,
  ADD COLUMN IF NOT EXISTS plan_at text,
  ADD COLUMN IF NOT EXISTS exec_at text,
  ADD COLUMN IF NOT EXISTS status text,
  ADD COLUMN IF NOT EXISTS note text,
  ADD COLUMN IF NOT EXISTS linked_consult text,
  ADD COLUMN IF NOT EXISTS redeem_note text,
  ADD COLUMN IF NOT EXISTS gps_lat double precision,
  ADD COLUMN IF NOT EXISTS gps_lng double precision,
  ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 2) 主键：visit_id 为 app.js 幂等键（V<timestamp>-<rand>）
ALTER TABLE public.fhes_visits ADD PRIMARY KEY (visit_id);

-- 3) 最小 RLS 策略（不依赖 auth.uid()）
DROP POLICY IF EXISTS visits_auth_select ON public.fhes_visits;
CREATE POLICY visits_auth_select ON public.fhes_visits
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS visits_auth_insert ON public.fhes_visits;
CREATE POLICY visits_auth_insert ON public.fhes_visits
  FOR INSERT TO authenticated
  WITH CHECK (advisor_id IS NOT NULL AND length(advisor_id) > 0);

DROP POLICY IF EXISTS visits_auth_update ON public.fhes_visits;
CREATE POLICY visits_auth_update ON public.fhes_visits
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (advisor_id IS NOT NULL AND length(advisor_id) > 0);

-- 4) 双保险：撤销写角色的 DELETE/TRUNCATE（保留 INSERT/UPDATE/SELECT）
REVOKE DELETE, TRUNCATE ON public.fhes_visits FROM authenticated;

-- ============================================================================
-- 执行后只读复核（read 模式逐条跑）
--   SELECT column_name,data_type FROM information_schema.columns
--     WHERE table_schema='public' AND table_name='fhes_visits' ORDER BY ordinal_position;  -- 期望 15 列
--   SELECT relname,relrowsecurity FROM pg_class WHERE relname='fhes_visits';              -- 期望 true
--   SELECT policyname,cmd,roles,qual,with_check FROM pg_policies
--     WHERE tablename='fhes_visits' ORDER BY policyname;                                  -- 期望 3 条
--   SELECT has_table_privilege('authenticated','public.fhes_visits','DELETE');            -- 期望 false
--   SELECT has_table_privilege('authenticated','public.fhes_visits','TRUNCATE');          -- 期望 false
--   SELECT has_table_privilege('authenticated','public.fhes_visits','INSERT');            -- 期望 true
--   SELECT has_table_privilege('authenticated','public.fhes_visits','UPDATE');            -- 期望 true
--   SELECT has_table_privilege('anon','public.fhes_visits','INSERT');                     -- 期望 false（本就 false）
-- ============================================================================
