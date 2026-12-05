# FHES 阶段 B · P2-S2 伴随改动规格 · relay `storeUpsert` fid_* 解耦（草稿）

> 配套：`docs/FHES_P2-S2_fhes_fid_建表与RLS分层_DDL_V1.0_2026-11-12.sql` §5.1
> 上位：V1.1 底稿 §2 决策 C（运营层 fhes_relay_store **非 fid 集合** 保留 anon；fid 数据须离开 anon 运营镜像）
> ⛔ **本文件为草稿**。仅描述改动规格；落地须主理人授权轮 + 独立 verify + 另轮部署授权（P2-S1 已声明不部署）。

---

## 1. 问题（为什么必须改）

当前 `storeUpsert`（真源 `fhes-relay-svc/server.js`）的不变量：

```js
// server.js:74-78（当前）
function storeUpsert(coll, key, data) {
  if (sqlStore) { try { sqlStore.upsert(coll, key, data); } catch (e) { console.error('[store] upsert fail', coll, key, e.message); } }
  else { try { DB[coll] = DB[coll] || {}; DB[coll][key] = data; } catch (e) {} }
  if (RELAY_BACKUP_CLOUD) cloudUpsertCloud(coll, key, data).catch(e => console.error('[backup] upsert', coll, key, e.message));
}
```

其中 `cloudUpsertCloud` （`server.js:67-70`）无条件把**任何** collection（含 `fid_*`）以 **anon publishableKey** 镜像进 `fhes_relay_store`：

```js
async function cloudUpsertCloud(coll, key, data) {
  return cloudReq('fhes_relay_store?on_conflict=collection,key', 'POST',
    { collection: coll, key: key, data: data, updated_at: new Date().toISOString() }, 'resolution=merge-duplicates');
}
```

后果：P2-S2 在 `fhes_fid_*` 六表上 `REVOKE anon` + `auth.uid()` 归属策略后，`fhes_relay_store.fid_*` 这**同一份 fid 数据仍以 anon 可读写**滞留在运营层 —— 与决策 C「运营层=非 fid 集合」直接冲突，fid 归户数据并未真正收紧。

因此：fid_* 集合须**停止**经 anon 镜像写 `fhes_relay_store`；其云写入已由 P2-S1 的 `fidCloudProxy()`（携带**客户端 JWT**，`Authorization: Bearer <client_jwt>`）代理写 `fhes_fid_*` 承担。

---

## 2. 改动规格（最小面）

### 2.1 目标函数
`fhes-relay-svc/server.js` → `storeUpsert(coll, key, data)`（当前 `:74-78`）。

### 2.2 改动内容
仅修改最后一行 `if (RELAY_BACKUP_CLOUD) cloudUpsertCloud(...)` 的触发条件：**对以 `fid_` 开头的 collection 跳过 anon 运营镜像**。

```js
// server.js:74-78（改动后）
function storeUpsert(coll, key, data) {
  if (sqlStore) { try { sqlStore.upsert(coll, key, data); } catch (e) { console.error('[store] upsert fail', coll, key, e.message); } }
  else { try { DB[coll] = DB[coll] || {}; DB[coll][key] = data; } catch (e) {} }
  // §5.1 解耦（P2-S2）：fid_* 集合的云写入改走 client-JWT 代理写（fidCloudProxy，已在 fid 端点显式调用），
  // 不再经 anon 运营镜像写 fhes_relay_store（决策 C：运营层=非 fid 集合）。本地 SQLite 主源不受影响。
  if (RELAY_BACKUP_CLOUD && coll.indexOf('fid_') !== 0) {
    cloudUpsertCloud(coll, key, data).catch(e => console.error('[backup] upsert', coll, key, e.message));
  }
}
```

### 2.3 不变项（明确边界）
- **本地 SQLite 主源写入不变**：`sqlStore.upsert(...)` / `DB[coll][key]=data` 照旧 —— fid 数据本地仍为主源（N1 替代方案）。
- **非 fid 集合不变**：`users/submits/books/assess/overrides/notifications/productcodes/rolecodes/email_queue/transfers` 仍走 `cloudUpsertCloud`（anon 运营镜像），符合决策 C 运营层口径。
- **`fidCloudProxy` 调用点不变**：`/api/fid/*` 端点已各自显式调用 `fidCloudProxy('fhes_fid_*', ...)`，client-JWT 代理写路径保持。
- **`RELAY_BACKUP_CLOUD=false` 时**：本改动无额外效应（镜像整体关闭）。

---

## 3. 关联函数（须同步评估，默认**不改**）

### 3.1 `storeClearColl`（`:83-86`）
```js
function storeClearColl(coll) {
  if (sqlStore) { try { sqlStore.clearColl(coll); } catch (e) { console.error('[store] clear fail', coll, e.message); } }
  if (RELAY_BACKUP_CLOUD) cloudReq('fhes_relay_store?collection=eq.' + coll, 'DELETE').catch(e => console.error('[backup] clear', coll, e.message));
}
```
- 现状：对 fid_* 调 `storeClearColl` 会 `DELETE fhes_relay_store?collection=eq.fid_*`（anon）。解耦后该集合已不在 `fhes_relay_store`，此 DELETE 退化为 no-op（**无害**）。
- 建议（可选，非阻断）：若需彻底清理云侧 fid 数据，fid_* 清除应改走 `fidCloudProxy` 对应的 `cloudReq('fhes_fid_*', 'DELETE', ..., clientJwt)`。但 fid 集合在业务中属**追加型**（family/member/acl/share/visit_link/audit 均为 upsert，无清除入口），此路径实际不会被触发 —— **故本轮不强制改 `storeClearColl`**，仅记录。

### 3.2 `storeAppend` / `storeLoad`（`:79-87`）
- `storeAppend` 仅写 `fhes_relay_events`（运营层，保留 anon）—— 不受影响。
- `storeLoad` 仅读本地 SQLite —— 不受影响。

---

## 4. 风险与权衡

| 项 | 评估 | 处置 |
|---|---|---|
| fid 数据「云双写」消失 | 解耦后 fid 云写入 = 仅 `fhes_fid_*`（client-JWT，RLS 隔离）；`fhes_relay_store.fid_*` 不再落盘 | 预期内，正是决策 C 目标 |
| relay 重启 + 本地 SQLite 清空后的 fid 回填 | 本地 SQLite（WAL）持久，正常重启不丢；极端丢失场景下 relay 内存 `DB.fid*` 为空，但云 `fhes_fid_*` 仍保有数据供客户端/顾问端直读 | 可接受边界；如需 relay 侧自愈回填，列入 P2-S3/S4 后续（不在本规格） |
| 灰度期（P2-S2 建表前）fid 云写失败 | `fidCloudProxy` 已对表不存在做 `.catch` 降级，本地主源不受影响 | 无回归 |
| 误伤非 fid 集合 | 判定 `coll.indexOf('fid_') !== 0` 仅命中 fid_* 六集合 | 安全 |

---

## 5. 验证（落地时执行，独立 verify；零云写副作用）

1. `node --check server.js` → SYNTAX_OK。
2. 隔离冒烟（temp copy，`RELAY_CLOUD_ENABLED=false RELAY_MIGRATE_FROM_CLOUD=false RELAY_FID_DEV_UID=U_TEST`）：
   - dev uid 建 family → 200+fid；内存 `DB.fidFamily` 含该 fid（本地主源写入生效）。
   - 用反向代理/日志断言：**不再有** 向 `fhes_relay_store` POST `collection=fid_*` 的 anon 请求（可临时在 `cloudUpsertCloud` 内对 `fid_` 前缀打 `[backup-SKIP]` 日志佐证，验证后移除）。
   - 非 fid 集合（如 `notifications`）写入仍触发 `cloudUpsertCloud`（控制对照）。
3. 不依赖线上；不部署。

---

## 6. 授权与部署

- 本改动属 relay 代码变更，须 **P2-S1 同口径**的独立 verify + **主理人另轮显式部署授权**（与 P2-S2 DDL 可同轮或分轮，但均须显式授权）。
- 部署后门禁：复用既有 `_verify_relay_cloud.js` / `_verify_live_deploy.js`（若有），确认 0 真实写云库、零产品码核销、零 OTP。
- 与 P2-S2 DDL 的时序建议：**先建表（DDL）再放开代理写落云** 或 **同轮**均可；因 `fidCloudProxy` 已降级保护，二者解耦不互相阻塞。
