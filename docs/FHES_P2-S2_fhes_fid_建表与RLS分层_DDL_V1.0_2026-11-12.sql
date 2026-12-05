-- ============================================================================
-- FHES 阶段 B · P2-S2 · fhes_fid_* 六表建表 + RLS 分层 DDL（草稿 / DRAFT）
-- ============================================================================
-- 上位文档：docs/FHES_阶段B_G1G2G3_权威对账底稿_V1.1_N1替代方案适配_2026-11-12.md
--            §2 决策 A/B/C、§3 P2-S2、§4 零裸 DDL 三前置闸门
-- 目标应用：lrDReX（wbapp_lrDReXkYidh0zgWetbmYVG，xunyibao-advisor-workbench）
--
-- ⛔ 本文件为【草稿】，须经主理人单独 DDL 授权轮后方可执行。
--    执行方式（仅授权后）：
--      db_exec_sql(mode='migrate', applicationId='wbapp_lrDReXkYidh0zgWetbmYVG', sql=<本文件全文>)
--   严禁在未经授权轮的情况下对 lrDReX 执行任何 REVOKE/CREATE POLICY/GRANT。
--
-- 设计要点：
--   1) 列名采用与 relay P2-S1 fidCloudProxy 发射 JSON 完全一致的 camelCase（双引号保形），
--      以 zero relay 重部署对接 P2-S1 已落地的 client-JWT 代理写代码。
--   2) 锚列约定：所有子表以 "fid" 作 family 锚（= fhes_fid_registry.fid）；
--      fhes_fid_registry 以 "ownerUid" 作 owner 锚（= auth.uid()）。
--   3) RLS 分层（决策 C）：
--        运营层 fhes_relay_store(非 fid 集合)/fhes_relay_events/fhes_relay_probe2 —— 本脚本不动，anon 保留。
--        用户归户层 fhes_fid_* 六表 —— REVOKE anon + auth.uid() 归属策略。
--   4) relay 代理写使用【客户端 JWT】（Authorization: Bearer <client_jwt>），
--      故 RLS 以 authenticated 角色生效（auth.uid()=真实用户）；anon key 被 REVOKE 阻断。
--   5) 顾问端经 advisor_id / family_id claim 子查询读取 —— 见文末 §附注，超出本脚本范围（P2-S3 关联）。
-- ============================================================================


-- ----------------------------------------------------------------------------
-- 0. 前置（只读快照，手动执行，不纳入本脚本的 migrate 批量）
--    建表前建议全量只读导出既有 fid 存量（来自 P2-S1 之前 anon 端点已写入 fhes_relay_store 的 fid_* 集合）：
--      SELECT collection, key, data FROM fhes_relay_store WHERE collection LIKE 'fid_%';
--    若需回填 fhes_fid_*，另写迁移脚本（不在本文件）；P2-S1 之后本地 SQLite 为主源，回填非阻断项。
-- ----------------------------------------------------------------------------


-- ----------------------------------------------------------------------------
-- 1. 建表（六张，owner 锚列 ownerUid，family 锚列 fid）
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS fhes_fid_registry (
  "fid"        TEXT PRIMARY KEY,
  "ownerUid"   TEXT NOT NULL,
  "name"       TEXT DEFAULT '',
  "ref"        TEXT DEFAULT '',
  "createdAt"  BIGINT DEFAULT 0
);
COMMENT ON TABLE fhes_fid_registry IS 'fid 家庭注册表；owner = 创建者（auth.uid()）';

CREATE TABLE IF NOT EXISTS fhes_fid_member (
  "fid"        TEXT NOT NULL,
  "uid"        TEXT NOT NULL,
  "role"       TEXT DEFAULT 'member',
  "nickname"   TEXT DEFAULT '',
  "ref"        TEXT DEFAULT '',
  "createdAt"  BIGINT DEFAULT 0,
  PRIMARY KEY ("fid", "uid")
);
COMMENT ON TABLE fhes_fid_member IS 'fid 家庭成员；owner 锚=成员自身 uid，family 锚=fid';

CREATE TABLE IF NOT EXISTS fhes_fid_acl (
  "fid"        TEXT NOT NULL,
  "role"       TEXT NOT NULL,
  "domain"     TEXT NOT NULL,
  "action"     TEXT NOT NULL,
  "allow"      BOOLEAN DEFAULT TRUE,
  "ref"        TEXT DEFAULT '',
  "createdAt"  BIGINT DEFAULT 0,
  PRIMARY KEY ("fid", "role", "domain", "action")
);
COMMENT ON TABLE fhes_fid_acl IS 'fid 访问控制清单；仅家族主可写，family 锚=fid';

CREATE TABLE IF NOT EXISTS fhes_fid_share (
  "fid"        TEXT NOT NULL,
  "shareCode"  TEXT PRIMARY KEY,
  "assignedUid" TEXT DEFAULT '',
  "ref"        TEXT DEFAULT '',
  "createdAt"  BIGINT DEFAULT 0
);
COMMENT ON TABLE fhes_fid_share IS 'fid 共享邀请；家族主或被分配成员可访问，family 锚=fid';

CREATE TABLE IF NOT EXISTS fhes_fid_visit_link (
  "visitId"    TEXT PRIMARY KEY,
  "fid"        TEXT DEFAULT '',
  "ref"        TEXT DEFAULT '',
  "createdAt"  BIGINT DEFAULT 0
);
COMMENT ON TABLE fhes_fid_visit_link IS 'fid 巡访链接映射；仅家族主可写，family 锚=fid';

CREATE TABLE IF NOT EXISTS fhes_fid_audit (
  "id"         BIGSERIAL PRIMARY KEY,
  "at"         BIGINT DEFAULT 0,
  "action"     TEXT DEFAULT '',
  "fid"        TEXT DEFAULT '',
  "ownerUid"   TEXT DEFAULT '',
  "uid"        TEXT DEFAULT '',
  "key"        TEXT DEFAULT '',
  "shareCode"  TEXT DEFAULT '',
  "visitId"    TEXT DEFAULT '',
  "ref"        TEXT DEFAULT ''
);
COMMENT ON TABLE fhes_fid_audit IS 'fid 操作审计；仅家族主可访问，family 锚=fid';


-- ----------------------------------------------------------------------------
-- 2. 启用 RLS（表级，决策 C 用户归户层）
-- ----------------------------------------------------------------------------

ALTER TABLE fhes_fid_registry    ENABLE ROW LEVEL SECURITY;
ALTER TABLE fhes_fid_member      ENABLE ROW LEVEL SECURITY;
ALTER TABLE fhes_fid_acl         ENABLE ROW LEVEL SECURITY;
ALTER TABLE fhes_fid_share       ENABLE ROW LEVEL SECURITY;
ALTER TABLE fhes_fid_visit_link  ENABLE ROW LEVEL SECURITY;
ALTER TABLE fhes_fid_audit       ENABLE ROW LEVEL SECURITY;


-- ----------------------------------------------------------------------------
-- 3. RLS 策略
--    约定辅助判定：某表某行的家族主 = fhes_fid_registry 中同 fid 的 ownerUid。
--    （子查询仅引用 registry，无自引用，不会造成 RLS 递归。）
-- ----------------------------------------------------------------------------

-- 3.1 registry：仅 owner 可读写
DROP POLICY IF EXISTS fid_registry_owner ON fhes_fid_registry;
CREATE POLICY fid_registry_owner ON fhes_fid_registry
  FOR ALL
  USING     (auth.uid() = "ownerUid")
  WITH CHECK (auth.uid() = "ownerUid");

-- 3.2 member：成员自身 或 家族主
DROP POLICY IF EXISTS fid_member_access ON fhes_fid_member;
CREATE POLICY fid_member_access ON fhes_fid_member
  FOR ALL
  USING (
    auth.uid() = "uid"
    OR auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_member."fid")
  )
  WITH CHECK (
    auth.uid() = "uid"
    OR auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_member."fid")
  );

-- 3.3 acl：仅家族主
DROP POLICY IF EXISTS fid_acl_owner ON fhes_fid_acl;
CREATE POLICY fid_acl_owner ON fhes_fid_acl
  FOR ALL
  USING     (auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_acl."fid"))
  WITH CHECK (auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_acl."fid"));

-- 3.4 share：被分配成员 或 家族主
DROP POLICY IF EXISTS fid_share_access ON fhes_fid_share;
CREATE POLICY fid_share_access ON fhes_fid_share
  FOR ALL
  USING (
    auth.uid() = "assignedUid"
    OR auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_share."fid")
  )
  WITH CHECK (
    auth.uid() = "assignedUid"
    OR auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_share."fid")
  );

-- 3.5 visit_link：仅家族主
DROP POLICY IF EXISTS fid_visit_link_owner ON fhes_fid_visit_link;
CREATE POLICY fid_visit_link_owner ON fhes_fid_visit_link
  FOR ALL
  USING     (auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_visit_link."fid"))
  WITH CHECK (auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_visit_link."fid"));

-- 3.6 audit：仅家族主
DROP POLICY IF EXISTS fid_audit_owner ON fhes_fid_audit;
CREATE POLICY fid_audit_owner ON fhes_fid_audit
  FOR ALL
  USING     (auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_audit."fid"))
  WITH CHECK (auth.uid() = (SELECT r."ownerUid" FROM fhes_fid_registry r WHERE r."fid" = fhes_fid_audit."fid"));


-- ----------------------------------------------------------------------------
-- 4. 权限分层（决策 C：用户归户层 REVOKE anon；仅 authenticated / service_role 可写）
--    ⚠️ 运营层（fhes_relay_store / fhes_relay_events / fhes_relay_probe2）本脚本【不触碰】，anon 维持。
-- ----------------------------------------------------------------------------

-- registry
REVOKE ALL ON fhes_fid_registry FROM anon;
GRANT  SELECT, INSERT, UPDATE, DELETE ON fhes_fid_registry TO authenticated;
GRANT  ALL                            ON fhes_fid_registry TO service_role;

-- member
REVOKE ALL ON fhes_fid_member FROM anon;
GRANT  SELECT, INSERT, UPDATE, DELETE ON fhes_fid_member TO authenticated;
GRANT  ALL                            ON fhes_fid_member TO service_role;

-- acl
REVOKE ALL ON fhes_fid_acl FROM anon;
GRANT  SELECT, INSERT, UPDATE, DELETE ON fhes_fid_acl TO authenticated;
GRANT  ALL                            ON fhes_fid_acl TO service_role;

-- share
REVOKE ALL ON fhes_fid_share FROM anon;
GRANT  SELECT, INSERT, UPDATE, DELETE ON fhes_fid_share TO authenticated;
GRANT  ALL                            ON fhes_fid_share TO service_role;

-- visit_link
REVOKE ALL ON fhes_fid_visit_link FROM anon;
GRANT  SELECT, INSERT, UPDATE, DELETE ON fhes_fid_visit_link TO authenticated;
GRANT  ALL                            ON fhes_fid_visit_link TO service_role;

-- audit（含序列授权）
REVOKE ALL ON fhes_fid_audit FROM anon;
GRANT  SELECT, INSERT, UPDATE, DELETE ON fhes_fid_audit TO authenticated;
GRANT  ALL                            ON fhes_fid_audit TO service_role;
GRANT  USAGE ON SEQUENCE fhes_fid_audit_id_seq TO authenticated;
GRANT  USAGE ON SEQUENCE fhes_fid_audit_id_seq TO service_role;


-- ----------------------------------------------------------------------------
-- 5. §附注 / 待办（不阻断本脚本，但须在授权轮一并裁决）
--    5.1 【同轮操作清单 · 必要伴随改动】决策 C 要求运营层「非 fid 集合」。
--        P2-S1 的 storeUpsert→cloudUpsertCloud 仍把 fid_* 集合 anon 镜像进 fhes_relay_store.fid_*，
--        与「用户归户层 = fhes_fid_*」形成双写。须在本授权轮与建表 DDL 同轮落地以下 relay 改动，
--        否则 REVOKE anon 后 fid 数据仍以 anon 可读写滞留运营层，决策 C 未真正闭环。
--        详细规格见配套文档：docs/FHES_P2-S2_relay_storeUpsert解耦_改动规格_V1.0_2026-11-12.md
--        （以下为本轮操作清单摘要，真源锚点 server.js:74-78）
--
--        [操作 A] relay storeUpsert 跳过 fid_* 的 anon 运营镜像
--          当前：
--            function storeUpsert(coll, key, data) {
--              if (sqlStore) { try { sqlStore.upsert(coll, key, data); } catch (e) { ... } }
--              else { try { DB[coll] = DB[coll] || {}; DB[coll][key] = data; } catch (e) {} }
--              if (RELAY_BACKUP_CLOUD) cloudUpsertCloud(coll, key, data).catch(e => ...);
--            }
--          改为（仅末行加 fid_ 前缀判定；本地 SQLite 主源与 fidCloudProxy client-JWT 代理写路径均不变）：
--            function storeUpsert(coll, key, data) {
--              if (sqlStore) { try { sqlStore.upsert(coll, key, data); } catch (e) { ... } }
--              else { try { DB[coll] = DB[coll] || {}; DB[coll][key] = data; } catch (e) {} }
--              // §5.1 解耦（P2-S2）：fid_* 集合云写入改走 client-JWT 代理写（fidCloudProxy），
--              // 不再经 anon 运营镜像写 fhes_relay_store（决策 C：运营层=非 fid 集合）
--              if (RELAY_BACKUP_CLOUD && coll.indexOf('fid_') !== 0) {
--                cloudUpsertCloud(coll, key, data).catch(e => ...);
--              }
--            }
--          不变项：本地 SQLite 主源照旧；非 fid 集合仍走 anon 镜像；fidCloudProxy 调用点不变；RELAY_BACKUP_CLOUD=false 无效应。
--
--        [操作 B]（可选，非阻断）storeClearColl 对 fid_* 的云清除：解耦后其向 fhes_relay_store 的
--            DELETE 退化为 no-op（无害）；fid 集合属追加型无清除入口，本轮不强制改，仅记录。
--
--        [验证] （relay 改动独立 verify，零云写）
--            1) node --check server.js → SYNTAX_OK
--            2) 隔离冒烟（temp copy，RELAY_CLOUD_ENABLED=false RELAY_MIGRATE_FROM_CLOUD=false RELAY_FID_DEV_UID=U_TEST）：
--               dev uid 建 family → 200+fid 且 DB.fidFamily 含该 fid（本地主源生效）；
--               断言【不再有】向 fhes_relay_store POST collection=fid_* 的 anon 请求；
--               非 fid 集合（如 notifications）写入仍触发 cloudUpsertCloud（控制对照）。
--            3) 不依赖线上、不部署。
--
--        [授权] relay 改动属代码变更，须独立 verify + 主理人另轮显式部署授权（与建表 DDL 可同轮或分轮，
--            均须显式授权）。部署后门禁复用既有 _verify_relay_cloud.js / _verify_live_deploy.js（0 真实写、零核销、零 OTP）。
--    5.2 【顾问端读取】顾问端经 advisor_id / family_id claim 子查询读 fid_* —— 需额外策略或 claim 映射，
--        属 P2-S3（顾问端 family_id 注入 + JWT claim）关联项，不在本脚本。
--    5.3 【回填】既有 fhes_relay_store.fid_* 存量是否回填 fhes_fid_*，另写迁移脚本（只读导出见 §0）。
-- ----------------------------------------------------------------------------


-- ----------------------------------------------------------------------------
-- 6. 回滚（如需撤销，按序执行；仅授权轮内、且仅在确有回滚需求时）
-- ----------------------------------------------------------------------------
-- DROP POLICY IF EXISTS fid_registry_owner  ON fhes_fid_registry;
-- DROP POLICY IF EXISTS fid_member_access   ON fhes_fid_member;
-- DROP POLICY IF EXISTS fid_acl_owner       ON fhes_fid_acl;
-- DROP POLICY IF EXISTS fid_share_access    ON fhes_fid_share;
-- DROP POLICY IF EXISTS fid_visit_link_owner ON fhes_fid_visit_link;
-- DROP POLICY IF EXISTS fid_audit_owner     ON fhes_fid_audit;
-- ALTER TABLE fhes_fid_registry    DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE fhes_fid_member      DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE fhes_fid_acl         DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE fhes_fid_share       DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE fhes_fid_visit_link  DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE fhes_fid_audit       DISABLE ROW LEVEL SECURITY;
-- GRANT ALL ON fhes_fid_registry, fhes_fid_member, fhes_fid_acl, fhes_fid_share, fhes_fid_visit_link, fhes_fid_audit TO anon;
-- DROP TABLE IF EXISTS fhes_fid_registry, fhes_fid_member, fhes_fid_acl, fhes_fid_share, fhes_fid_visit_link, fhes_fid_audit;
-- ============================================================================
