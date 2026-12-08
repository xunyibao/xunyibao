// FHES 专属同步桥（纯 HTTP，无第三方依赖）
// 客户端 ↔ 顾问端 数据中转：users(注册/找回) / submits(审核提交) / books(服务预约)
// 存储（N1 替代方案 · 2026-11-12）：本地 SQLite 为主源（relay-data.db），腾讯云仅作可选、可禁用备份镜像。
//       彻底摆脱 N1 S2 合成服务账号令牌依赖（平台令牌交换经实证 11 路全 401，无解）；验证类端点仍走 /user/me（无服务端令牌）。
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8765;
const HOST = '0.0.0.0';
const FILE = path.join(__dirname, 'data.json');
const RELAY_VERSION = '1.1.11'; // 版本戳（B3 P2：读端授权三 helper + 两处过滤替换 + 形态B 分享能力例外；关闸态零变化；与 package.json 同为 1.1.11）
// —— B3 P1（D4=乙）：配置类 key 豁免白名单（19 个字面值，双端硬编码；relay 内无 Constants 常量表）——
// 命中这些 key 的 /api/submit/:id 与 /api/opinion/:id 写入不注入 owner（配置表无单一 owner），保持哑 merge 原样。
var B3_OWNER_EXEMPT_EXACT = [
  'FHES_ALGO_CFG', 'FHES_ALGO_SEG', 'FHES_ALGO_MEM',
  'fhes_role_grants', 'fhes_role_codes',
  'salon_events',
  'fhes_product_master', 'fhes_product_res', 'fhes_fbin_deep_bank',
  'fhes_advisor_request', 'fhes_advisor_grant',
  'CK_ZMU2DZ_body_signal_2026-10', 'CXCHECK', 'PROBE_V45_CFG',
  'PROBE_GP2B_1791122289', 'PROBE_GP2_1791122280',
  'probe1789058909770', 'v37test_1789058883795', 'v37test_1789058951372'
];

// —— 独立云数据库配置（relay 所属顾问云 lrDReX / advisor-workbench）——
const CLOUD_ENDPOINT = process.env.RELAY_CLOUD_ENDPOINT || 'https://xunyibao-test.app.workbuddy.host';
// CLOUD_KEY = 平台网关 publishableKey（公开），仅用于 x-wb-webapp-access-key 网关识别头（见 V1.1 底稿 §2 决策 A/B/C）。
// SERVICE_ROLE_KEY / RELAY_CLOUD_KEY env 仅作为 publishableKey 覆盖（可选部署期注入），缺省回退硬编码 anon；relay 不持有服务端令牌（N1 替代方案）。
function loadCloudKey() {
  if (process.env.SERVICE_ROLE_KEY) return process.env.SERVICE_ROLE_KEY; // 兼容历史部署 env（语义现为 publishableKey 覆盖）
  if (process.env.RELAY_CLOUD_KEY) return process.env.RELAY_CLOUD_KEY;
  return 'wbpk_REDACTED_01'; // 硬编码 anon publishableKey（网关识别）
}
const CLOUD_KEY = loadCloudKey();

// —— 可信顾问 UID 白名单（2026-11-26 路径 D · 绑定端点纵深防御）——
// 默认含主理人资深顾问 uid（zzq=2126755838533046272）；env 逗号分隔可增补；
// 显式空串 "" = 禁用白名单（回滚兼容，恢复收紧前的任意顾问绑定行为）。
function loadAdvisorAllowlist() {
  var raw = process.env.RELAY_ADVISOR_UID_ALLOWLIST;
  if (raw === undefined) return ['2126755838533046272'];
  if (!String(raw).trim()) return null;
  return String(raw).split(',').map(function(x){return String(x).trim()}).filter(Boolean);
}
var ADVISOR_UID_ALLOWLIST = loadAdvisorAllowlist();

// —— L3：第二朵云（客户端云 6QA9X）只读会话校验通道配置 ——
// 仅供 /api/client-ai 的 JWT 校验（verifyUserSession 第二通道）使用；不参与云库读写、不持有服务端令牌。
const CLOUD_ENDPOINT_2 = 'https://xunyibao-family-health.app.workbuddy.host';
const CLOUD_KEY_2 = 'wbpk_REDACTED_02';

// —— W3 新云 profiles 服务端辅助建号配置（anon 读真值 + client-JWT 代理写）——
// relay 无 service_role；读 profiles 用 anon publishableKey（prof_read_only 对 anon 开放），
// 写 profiles 复用 client JWT 代理（RLS auth.uid()=真实用户）。不触碰既有云配置/白名单。
const W3_CLOUD_ENDPOINT = 'https://xunyibao-test.app.workbuddy.host';
const W3_CLOUD_KEY = 'wbpk_REDACTED_03';
const W3_SHARECODE = '7JURFAAY5E';
const W3_REST = W3_CLOUD_ENDPOINT + '/.cloud/database/rest';

// —— N1 S2 合成服务账号令牌路径（已废弃 · 2026-11-12）——
// 平台 gotrue 令牌交换端点仅对第一方（浏览器）OAuth client 签发会话，服务端 relay 经实证 11 路令牌交换全 401
// （password / OTP-verify / refresh / client_credentials / Basic Auth 全死），无 service_role 登录 API，平台亦无注入服务身份。
// 故 N1 S2 的「合成服务账号 JWT」方案终止；改用「本地 SQLite 主源 + 可选云备份镜像」实现同等归户/持久能力，零令牌依赖。
// 验证类端点仍走 verifyUserSession -> /user/me（仅校验客户端传入 JWT，不持有服务端令牌）。
const CLOUD_HEADER = 'x-wb-webapp-access-key';    // 平台网关鉴权头（publishableKey 网关识别；仅用于可选云备份镜像，无服务端令牌）
const REST = CLOUD_ENDPOINT + '/.cloud/database/rest';
const CLOUD_ENABLED = (process.env.RELAY_CLOUD_ENABLED !== 'false') && !!(CLOUD_ENDPOINT && CLOUD_KEY);

// —— Wave A 配置常量（③-P2-1 邮件重试/上限 · ③-P2-2 转移超时自动回滚）——
var EMAIL_MAX_ATTEMPTS = Number(process.env.RELAY_EMAIL_MAX_ATTEMPTS) || 3;            // 单封邮件最大重试次数，超出转 failed
var EMAIL_MAX_PENDING_PER_OWNER = Number(process.env.RELAY_EMAIL_MAX_PENDING) || 10;   // 单 owner 待发/节流上限，超出标记 throttled（不丢）
var _ard = process.env.RELAY_AUTO_REVERT_DAYS;
var AUTO_REVERT_DAYS = (_ard === undefined || _ard === '') ? 7 : Number(_ard); // 转移确认后自动退回购买人的宽限期（天）；0=确认即退回
var AUTO_REVERT_INTERVAL_MS = Number(process.env.RELAY_AUTO_REVERT_INTERVAL_MS) || 3600000; // 自动回滚扫描间隔
var AUTO_REVERT_DISABLED = process.env.RELAY_AUTO_REVERT_DISABLED === '1';

// —— 本地持久化存储（N1 替代方案 · 2026-11-12）——
// 设计：本地 SQLite 为主源；腾讯云仅作「可选、可禁用」的备份镜像（RELAY_BACKUP_CLOUD=false 关闭）。
// 彻底摆脱 N1 S2 合成服务账号令牌依赖。运行时优先内置 node:sqlite（Node 22.5+），不可用时回退本地 data.json 文件存储。
const RELAY_STORE_DB = path.join(__dirname, 'relay-data.db');
const RELAY_BACKUP_CLOUD = (process.env.RELAY_BACKUP_CLOUD !== 'false') && CLOUD_ENABLED; // 默认开启云备份镜像
const RELAY_MIGRATE_FROM_CLOUD = process.env.RELAY_MIGRATE_FROM_CLOUD !== 'false';        // 默认开启首次云→本地迁移
let sqlStore = null;
(function initStore() {
  try {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(RELAY_STORE_DB);
    db.exec('PRAGMA journal_mode=WAL;');
    db.exec('CREATE TABLE IF NOT EXISTS kv (collection TEXT NOT NULL, key TEXT NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(collection, key))');
    db.exec('CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, uid_hash TEXT, created_at TEXT, sys TEXT, payload TEXT)');
    sqlStore = {
      upsert: (coll, key, data) => db.prepare('INSERT INTO kv(collection,key,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at').run(coll, key, JSON.stringify(data), new Date().toISOString()),
      append: (e) => db.prepare('INSERT INTO events(code,uid_hash,created_at,sys,payload) VALUES(?,?,?,?,?)').run(e.code || null, e.uid_hash || null, e.created_at || null, e.sys || null, JSON.stringify(e.payload || null)),
      clearColl: (coll) => db.prepare('DELETE FROM kv WHERE collection=?').run(coll),
      loadAll: () => ({
        store: db.prepare('SELECT collection,key,data FROM kv').all().map(r => ({ collection: r.collection, key: r.key, data: JSON.parse(r.data) })),
        events: db.prepare('SELECT code,uid_hash,created_at,sys,payload FROM events ORDER BY id ASC').all().map(r => ({ code: r.code, uid_hash: r.uid_hash, created_at: r.created_at, sys: r.sys, payload: r.payload ? JSON.parse(r.payload) : null }))
      }),
      count: () => { try { return db.prepare('SELECT COUNT(*) AS n FROM kv').get().n; } catch (e) { return -1; } },
      deleteKey: (coll, key) => db.prepare('DELETE FROM kv WHERE collection=? AND key=?').run(coll, key)
    };
    console.log('[store] sqlite primary @ ' + RELAY_STORE_DB);
  } catch (e) {
    sqlStore = null;
    console.error('[store] sqlite unavailable, fallback to data.json:', e && e.message);
  }
})();

// 可选云备份镜像（anon publishableKey；无 service token 依赖）
async function cloudUpsertCloud(coll, key, data) {
  return cloudReq('fhes_relay_store?on_conflict=collection,key', 'POST',
    { collection: coll, key: key, data: data, updated_at: new Date().toISOString() }, 'resolution=merge-duplicates');
}
async function cloudAppendEventCloud(e) { return cloudReq('fhes_relay_events', 'POST', e); }

// 主源读写（本地 SQLite；RELAY_BACKUP_CLOUD 时额外镜像到云）
function storeUpsert(coll, key, data) {
  if (sqlStore) { try { sqlStore.upsert(coll, key, data); } catch (e) { console.error('[store] upsert fail', coll, key, e.message); } }
  else { try { DB[coll] = DB[coll] || {}; DB[coll][key] = data; } catch (e) {} }
  // §5.1 解耦（P2-S2）：fid_* 集合云写入改走 client-JWT 代理写（fidCloudProxy），不再经 anon 运营镜像写 fhes_relay_store（决策 C：运营层=非 fid 集合）
  if (RELAY_BACKUP_CLOUD && coll.indexOf('fid_') !== 0) {
    cloudUpsertCloud(coll, key, data).catch(e => console.error('[backup] upsert', coll, key, e.message));
  }
}
function storeAppend(e) {
  if (sqlStore) { try { sqlStore.append(e); } catch (err) { console.error('[store] append fail', err.message); } }
  if (RELAY_BACKUP_CLOUD) cloudAppendEventCloud(e).catch(err => console.error('[backup] append', err.message));
}
function storeClearColl(coll) {
  if (sqlStore) { try { sqlStore.clearColl(coll); } catch (e) { console.error('[store] clear fail', coll, e.message); } }
  if (RELAY_BACKUP_CLOUD) cloudReq('fhes_relay_store?collection=eq.' + coll, 'DELETE').catch(e => console.error('[backup] clear', coll, e.message));
}
function storeLoad() { return sqlStore ? sqlStore.loadAll() : { store: [], events: [] }; }
function storeDeleteUser(uid) {
  if (sqlStore) { try { sqlStore.deleteKey('users', uid); } catch (e) { console.error('[store] deleteUser fail', uid, e.message); } }
}
// —— 历史孤儿清理（参数化 + 默认关闭 · 2026-11-15 治本）——
// 旧实现按「9 个硬编码手机号白名单」判定真实用户，且在 server.listen 前每次启动都跑，
// 等价于「本系统只允许这 9 个手机号存在」：任何新注册客户在 relay 重启后会被误删（沙箱实证）。
// 历史治理使命已完成（线上 /api/users 已收敛为 1：UMTLI6RD877J / 张之千），
// 且 POST /api/user/:id 的 phone 归一查重门才是阻止重复再生的根治手段。
// 现改为显式 opt-in：默认不执行；仅在显式开启且显式列出 uid 时才删除，绝不按数据内容推断。
// 启用条件（须同时满足）：
//   RELAY_PRUNE_ORPHANS=1            或 同目录文件 relay_prune_enable 内容为 1
//   RELAY_PRUNE_UIDS=uid1,uid2       或 同目录文件 relay_prune_uids（逗号/换行分隔）
// 部署工具无法注入 env，故提供文件兜底（与 relay_notify_secret 同范式）；用完删除文件即恢复默认关闭。
// 幂等：uid 不存在则跳过；空名单零删除；只删显式列出的 uid。
function _pruneOptIn() {
  if (process.env.RELAY_PRUNE_ORPHANS === '1') return true;
  try {
    var f = path.join(__dirname, 'relay_prune_enable');
    if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').trim() === '1') return true;
  } catch (e) {}
  return false;
}
function _pruneUidList() {
  var raw = process.env.RELAY_PRUNE_UIDS || '';
  if (!raw) {
    try {
      var f = path.join(__dirname, 'relay_prune_uids');
      if (fs.existsSync(f)) raw = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
    } catch (e) {}
  }
  return String(raw).split(/[,\r\n]+/).map(function (s) { return s.trim(); }).filter(function (s) { return !!s; });
}
function pruneOrphanUsers() {
  if (!_pruneOptIn()) return;                 // 默认关闭
  var list = _pruneUidList();
  if (!list.length) { console.log('[prune] opt-in on but no explicit uid list; nothing to do'); return; }
  try {
    var removed = 0;
    list.forEach(function (uid) {
      if (DB.users && DB.users[uid]) {
        delete DB.users[uid];
        storeDeleteUser(uid);
        removed++;
        console.log('[prune] removed explicitly listed uid ' + uid);
      }
    });
    console.log('[prune] done; removed=' + removed + ' / listed=' + list.length);
  } catch (e) { console.error('[prune] error', e && e.message); }
}

function freshDB() {
  // ② 档2：fid_* 6 集合内存桶（N-07：须与 rebuildFrom 白名单同步，否则 relay 重启丢 fid 数据）
  return { users: {}, submits: {}, books: {}, assess: [], overrides: [], overrideHist: [], events: [], notifications: {}, productcodes: {}, rolecodes: {}, email_queue: {}, transfers: {}, pendingIssues: {}, fidFamily: {}, fidMember: {}, fidAcl: {}, fidShare: {}, fidVisitLink: {}, fidAudit: {}, advisor_of: {}, cid_uid_map: {} };
}
let DB = freshDB();

// 云传输层（仅作可选备份镜像；anon publishableKey，无 service token 依赖）
// G7 relay 半：AbortController 超时（15s）+ 对 5xx/网络异常单次重试；非 2xx 仍 throw。
const CLOUD_REQ_TIMEOUT_MS = 15000;
async function cloudReq(p, method, body, prefer, authToken) {
  const headers = { [CLOUD_HEADER]: CLOUD_KEY };
  if (authToken) headers['Authorization'] = 'Bearer ' + authToken;  // 决策 B：client-JWT 代理写（RLS auth.uid()=真实用户）
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers['Prefer'] = prefer;
  const url = REST + '/' + p;
  const mkOpts = () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CLOUD_REQ_TIMEOUT_MS);
    return { method: method, headers: headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: ctrl.signal, _timer: timer };
  };
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const opts = mkOpts();
    try {
      const res = await fetch(url, opts);
      clearTimeout(opts._timer);
      const txt = await res.text();
      if (!res.ok) {
        if (res.status >= 500 && attempt === 0) { lastErr = new Error('cloud ' + method + ' ' + p + ' -> ' + res.status + ' ' + txt.slice(0, 200)); continue; }
        throw new Error('cloud ' + method + ' ' + p + ' -> ' + res.status + ' ' + txt.slice(0, 200));
      }
      return txt ? JSON.parse(txt) : null;
    } catch (e) {
      clearTimeout(opts._timer);
      if (attempt === 0 && (e.name === 'AbortError' || e instanceof TypeError)) { lastErr = e; continue; }
      throw e;
    }
  }
  throw lastErr || new Error('cloud ' + method + ' ' + p + ' -> retry exhausted');
}
// —— W3 新云请求辅助（anon publishableKey 网关识别头；可选 client-JWT 代理写）——
// 与 cloudReq 不同：本函数不 throw，任何失败以 {status, ok:false, text} 返回，由调用方判绿，杜绝假绿。
async function w3CloudReq(p, method, body, authToken) {
  const headers = { [CLOUD_HEADER]: W3_CLOUD_KEY, 'Origin': W3_CLOUD_ENDPOINT };
  if (authToken) headers['Authorization'] = 'Bearer ' + authToken;   // client-JWT 代理写（RLS auth.uid()=真实用户）
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const url = W3_REST + '/' + p;
  let status = 0, ok = false, text = '';
  try {
    const res = await fetch(url, {
      method: method,
      headers: headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    status = res.status;
    ok = !!res.ok;
    text = await res.text();
  } catch (e) {
    ok = false;
    text = (e && e.message) ? e.message : String(e);
  }
  return { status: status, ok: ok, text: text };
}
// W3 会话校验：client-JWT 向 W3 云 /user/me 只读校验，返回 boolean（不发写请求、无副作用）。
async function w3VerifySession(tok) {
  if (!tok) return false;
  try {
    const r = await fetch(W3_CLOUD_ENDPOINT + '/.cloud/auth/v1/user/me', {
      method: 'GET',
      headers: { 'Origin': W3_CLOUD_ENDPOINT, 'Authorization': 'Bearer ' + tok, [CLOUD_HEADER]: W3_CLOUD_KEY }
    });
    return !!(r && r.ok);
  } catch (e) { return false; }
}
// 旧云库读取（仅用于首次迁移：云 -> 本地 SQLite）
async function cloudLoadLegacy() {
  const store = await cloudReq('fhes_relay_store?select=collection,key,data', 'GET');
  const events = await cloudReq('fhes_relay_events?select=id,code,uid_hash,created_at,sys,payload&order=id.asc', 'GET');
  return { store: store, events: events };
}

function rebuildFrom(store, events) {
  DB = freshDB();
  (store || []).forEach(function (r) {
    if (r.collection === 'users') DB.users[r.key] = r.data;
    else if (r.collection === 'submits') DB.submits[r.key] = r.data;
    else if (r.collection === 'books') DB.books[r.key] = r.data;
    else if (r.collection === 'assess') DB.assess.push(r.data);
    else if (r.collection === 'overrides') DB.overrides.push(r.data);
    else if (r.collection === 'override_hist') DB.overrideHist.push(r.data);
    else if (r.collection === 'notifications') DB.notifications[r.key] = r.data;
    else if (r.collection === 'productcodes') DB.productcodes[r.key] = r.data;
    else if (r.collection === 'rolecodes') DB.rolecodes[r.key] = r.data;
    else if (r.collection === 'email_queue') DB.email_queue[r.key] = r.data;
    else if (r.collection === 'transfers') DB.transfers[r.key] = r.data;
    else if (r.collection === 'pending_issues') DB.pendingIssues[r.key] = r.data;
    // ② 档2：fid_* 6 集合启动回载（N-07：必须与 freshDB 白名单同步，否则 relay 重启丢 fid 数据）
    else if (r.collection === 'fid_family') DB.fidFamily[r.key] = r.data;
    else if (r.collection === 'fid_member') DB.fidMember[r.key] = r.data;
    else if (r.collection === 'fid_acl') DB.fidAcl[r.key] = r.data;
    else if (r.collection === 'fid_share') DB.fidShare[r.key] = r.data;
    else if (r.collection === 'fid_visit_link') DB.fidVisitLink[r.key] = r.data;
    else if (r.collection === 'fid_audit') DB.fidAudit[r.key] = r.data;
    else if (r.collection === 'advisor_of') DB.advisor_of[r.key] = r.data;
    else if (r.collection === 'cid_uid_map') DB.cid_uid_map[r.key] = r.data;
  });
  DB.events = (events || []).map(function (e) {
    return { code: e.code, uid_hash: e.uid_hash, created_at: e.created_at, sys: e.sys, payload: e.payload };
  });
}

// —— 持久化：云库为主，本地 data.json 容灾备份 ——
let backupTimer = null;
function scheduleBackup() {
  clearTimeout(backupTimer);
  backupTimer = setTimeout(function () {
    try { fs.writeFileSync(FILE, JSON.stringify(DB)); } catch (e) { console.error('[backup] fail', e.message); }
  }, 300);
}
function pUpsert(coll, key, data) {
  storeUpsert(coll, key, data);
  scheduleBackup();
}
function pAppend(e) {
  storeAppend(e);
  scheduleBackup();
}

// ② 档2：fid_* 集合读写助手（P2-S1 · 端点已改 client-JWT 代理写，见 V1.1 底稿 §2 决策 B；本地仍为 relay 主源）
// 服务端 uid→fid 强制映射：仅按本地 fid_* 集合反查，拒收前端传入 fid（防越权读取他人家庭）
function resolveFid(ownerId) {
  var out = { fid: null, role: null };
  if (!ownerId) return out;
  Object.keys(DB.fidFamily || {}).forEach(function (k) { var f = DB.fidFamily[k]; if (f && f.ownerUid === ownerId) { out.fid = f.fid; out.role = 'owner'; } });
  if (!out.fid) Object.keys(DB.fidMember || {}).forEach(function (k) { var mm = DB.fidMember[k]; if (mm && mm.uid === ownerId && mm.fid) { out.fid = mm.fid; out.role = mm.role || 'member'; } });
  if (!out.fid) Object.keys(DB.fidShare || {}).forEach(function (k) { var s = DB.fidShare[k]; if (s && s.assignedUid === ownerId && s.fid) { out.fid = s.fid; out.role = 'shared'; } });
  return out;
}
function _fidFindByRef(obj, ref) {
  if (!ref) return null;
  var hit = null;
  Object.keys(obj || {}).forEach(function (k) { if (!hit && obj[k] && obj[k].ref === ref) hit = obj[k]; });
  return hit;
}
function fidAuditPush(entry, clientJwt) {
  var key = 'fid::' + Date.now() + '::' + Math.random().toString(36).slice(2, 10);
  var rec = Object.assign({ at: Date.now() }, entry || {});
  DB.fidAudit[key] = rec;
  pUpsert('fid_audit', key, rec);
  fidCloudProxy('fhes_fid_audit', rec, clientJwt);  // 决策 B：审计也经 client-JWT 代理写（P2-S1 表未建，降级）
  return key;
}
function pClearAssess() {
  storeClearColl('assess');
  scheduleBackup();
}

function merge(base, patch) {
  if (!patch || typeof patch !== 'object') return;
  Object.keys(patch).forEach(k => { if (patch[k] !== undefined) base[k] = patch[k]; });
}

// 数据可靠性 B 档：selfData 逐键合并。客户端 C1 把 selfData 拆成多块分别 POST，
// 浅合并会让后块整体覆盖前块导致数据丢失；此处对 data/kts 逐键取并集、ts 取 max。
function mergeSelfData(dst, patch) {
  if (!patch || typeof patch !== 'object') return;
  var ps = patch.selfData;
  if (ps && typeof ps === 'object') {
    dst.selfData = dst.selfData || {};
    if (ps.data && typeof ps.data === 'object') {
      dst.selfData.data = dst.selfData.data || {};
      Object.keys(ps.data).forEach(k => { dst.selfData.data[k] = ps.data[k]; });
    }
    if (ps.kts && typeof ps.kts === 'object') {
      dst.selfData.kts = dst.selfData.kts || {};
      Object.keys(ps.kts).forEach(k => { dst.selfData.kts[k] = ps.kts[k]; });
    }
    if (ps.ts) dst.selfData.ts = Math.max(dst.selfData.ts || 0, ps.ts);
  }
  Object.keys(patch).forEach(k => {
    if (k !== 'selfData' && k !== 'bound_advisor_id' && patch[k] !== undefined) dst[k] = patch[k];
  });
}

// —— 方案 B 薄切片：发码 / 派发 / 通知 抽象 helpers（C2 + D2 共用）——
// 16 位无歧义随机码（排除 0/O/1/I/L 等易混字符）
function genCode16() {
  var chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  var s = '';
  for (var i = 0; i < 16; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// 发码：写入/更新一条 productcode 行（保留既有语义，纯存储）。D2 派发的独立 12 次码也复用此函数。
function issueCode(row) {
  if (!row || !row.code) return null;
  DB.productcodes = DB.productcodes || {};
  DB.productcodes[row.code] = row;
  pUpsert('productcodes', row.code, row);
  return row;
}

// 裁决③：产品码 / 角色权益码双集合解析（首字母 kind='role' 走 rolecodes，其余走 productcodes）
function codeStore(kind) {
  if (kind === 'role') { DB.rolecodes = DB.rolecodes || {}; return DB.rolecodes; }
  DB.productcodes = DB.productcodes || {}; return DB.productcodes;
}
function codeCollectionName(kind) { return (kind === 'role') ? 'rolecodes' : 'productcodes'; }

// C2 最小入向鉴权：仅当配置了 RELAY_NOTIFY_SECRET 才强制校验共享密钥头；未配置则放行（向后兼容，不破坏既有客户端/顾问端）。
// RELAY_NOTIFY_SECRET 注入方式：优先 process.env.RELAY_NOTIFY_SECRET；部署工具(workbuddy_sites_deploy)无法传 env，故兜底本地文件 relay_notify_secret（与 loadCloudKey 同范式）。文件为空/缺失 ⇒ 未配置 ⇒ checkNotifyAuth 放行。
function loadNotifySecret() {
  if (process.env.RELAY_NOTIFY_SECRET) return process.env.RELAY_NOTIFY_SECRET;
  for (const f of [path.join(__dirname, 'relay_notify_secret'), path.join(__dirname, '.relay_notify_secret')]) {
    try { const s = fs.readFileSync(f, 'utf8').trim(); if (s) return s; } catch (_) {}
  }
  return '';
}
const NOTIFY_SECRET = loadNotifySecret();
// W45/T3：GET 读端点强制登录态开关（默认关闭 = 行为零变化）。优先 env==='1'；
// 部署工具无法传 env 时兜底本地文件 relay_read_token_required 内容为 '1'；缺失/空 ⇒ false（放行）。
// 本轮绝不创建该文件、绝不设该环境变量；公开端点豁免集合随代码注册，仅开关打开时生效。
function loadReadTokenRequired() {
  var v = (process.env.RELAY_READ_TOKEN_REQUIRED || '').trim();
  if (v === '1') return true;
  try { var sv = fs.readFileSync(path.join(__dirname, 'relay_read_token_required'), 'utf8').trim(); if (sv === '1') return true; } catch (_) {}
  return false;
}
var READ_TOKEN_REQUIRED = loadReadTokenRequired();
var READ_TOKEN_EXEMPT = ['/api/productcode/verify', '/api/override', '/api/override/hist', '/api/acq', '/api/users', '/api/health'];

// —— B3 P1（D4=乙）：写端 owner 兜底注入开关（默认关闭 = 线上写行为零变化）——
// 与 READ_TOKEN_REQUIRED 构成双开关与门：仅两者同时为 1 时，写端才进入 owner 兜底注入 / 顾问漏写拒写分支。
// 本轮绝不设 env、绝不创建 flag 文件；QA 走独立套件。
function loadB3WritebackFallback() {
  var v = (process.env.RELAY_B3_WRITEBACK_FALLBACK || '').trim();
  if (v === '1') return true;
  try { var sv = fs.readFileSync(path.join(__dirname, 'relay_b3_writeback_fallback'), 'utf8').trim(); if (sv === '1') return true; } catch (_) {}
  return false;
}
var B3_WRITEBACK_FALLBACK = loadB3WritebackFallback();

// —— B3 submit 隐私预埋（关闸态线上读行为零改变）——
// owner 行级过滤只在 READ_TOKEN_REQUIRED=true 时启用；关闸态恒返回 null，调用方跳过过滤，
// 保证 /api/submit/:key 与 /api/all 的 submits 投影逐字段等同现网（六读链依赖匿名全量读）。
async function b3OwnerFromReq(req) {
  if (!READ_TOKEN_REQUIRED) return null;
  var tok = clientJwtFromReq(req);
  if (!tok) return null;
  if (!(await verifyUserSession(req, true))) return null;
  return decodeJwtSub(tok);
}
/** 行归属判定：owner_id 优先，兼容 fid 风格 ownerUid/uid（开闸轮按真实数据模型细化）。 */
function b3RowOwnedBy(row, owner) {
  if (!row || typeof row !== 'object' || !owner) return false;
  var candidates = [row.owner_id, row.ownerUid, row.uid];
  return candidates.some(function (v) { return v != null && v !== '' && String(v) === String(owner); });
}
/** B3-P2：读端行可见性（本人 OR 绑定顾问 OR 配置豁免 OR 间接解析）。严格 fail-closed。 */
function b3RowVisible(row, key, owner) {
  if (!row || typeof row !== 'object') return false;
  var k = (key != null) ? String(key) : '';
  // (0) 配置类豁免：与写端 :445 同源 B3_OWNER_EXEMPT_EXACT（19 项 Array），禁前缀通配。
  if (k && B3_OWNER_EXEMPT_EXACT.indexOf(k) >= 0) return true;
  // (1) 无合法调用方一律拒绝。
  if (!owner) return false;
  // (2) 本人 OR 可信绑定顾问：复用 P0 预埋 helper b3CallerOwns（其内部经 b3AdvisorOf 查 DB.advisor_of）。
  var cand = [row.owner_id, row.ownerUid, row.uid];
  for (var i = 0; i < cand.length; i++) {
    var v = cand[i];
    if (v == null || v === '') continue;
    if (b3CallerOwns(owner, String(v))) return true;
  }
  // (3) 间接解析：key/cid → DB.cid_uid_map → 客户数字 uid → 再走 (2)。查不到返回 null（fail-closed）。
  var resolved = b3ResolveOwner(row, k);
  if (resolved && b3CallerOwns(owner, String(resolved))) return true;
  return false;
}
/** B3-P2：key/cid → 客户数字 uid（只读 DB.cid_uid_map，不写不猜；未命中返回 null）。 */
function b3ResolveOwner(row, key) {
  var map = DB.cid_uid_map || {};
  var k = String(key || '');
  var stem = k;
  if (k.indexOf('psvc_') === 0) stem = k.replace(/^psvc_/, '').replace(/_[^_]*$/, '');
  else if (k.indexOf('dlv_') === 0 || k.indexOf('mc_') === 0) stem = k.replace(/^(dlv|mc)_/, '');
  var attempts = [k, stem, row && row.cid, row && row.id];
  for (var i = 0; i < attempts.length; i++) {
    var v = attempts[i];
    if (v == null || v === '') continue;
    var hit = map[String(v)];
    if (hit != null && hit !== '') return String(hit);
  }
  return null;
}
/** B3-P2 形态B 分享能力例外：无 token + ?k 命中 reportToken + status=published，四条件缺一不可。 */
function b3ShareCapabilityOk(req, row) {
  if (!row || typeof row !== 'object') return false;
  if (clientJwtFromReq(req)) return false;
  if (!row.reportToken || String(row.reportToken) === '') return false;
  if (String(row.status || '') !== 'published') return false;
  var q = {};
  try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) {
      var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    }); } catch (e) { return false; }
  var k = q.k;
  return !!(k && String(k) === String(row.reportToken));
}
/** B3-P0：按客户数字 uid 取可信顾问关系；无绑定返回 null（fail-closed 基石，P2 读端才用）。 */
function b3AdvisorOf(customerUid) {
  if (!customerUid) return null;
  var a = DB.advisor_of && DB.advisor_of[String(customerUid)];
  return (a && a.advisor) ? a : null;
}
/** B3-P0：caller 是否拥有 owner 行：本人 OR 其可信绑定顾问。P2 读端才调用；P0 零调用。 */
function b3CallerOwns(callerUid, ownerUid) {
  if (!callerUid || !ownerUid) return false;
  if (String(callerUid) === String(ownerUid)) return true;
  var a = b3AdvisorOf(ownerUid);
  return !!(a && String(a.advisor) === String(callerUid));
}

// —— B3 P1（D4=乙）写端 owner 兜底判据（关闸态零调用，纯内存查、无副作用、不发网络）——
// 顾问特征：sub 自身带 consultant/advisor 角色标记；或被任一客户记录作 bound_advisor_id；
// 或出现在 advisor_of[*].advisor（B3-P0 可信顾问关系表）。命中任一即视为顾问。
function b3SubIsAdvisor(sub) {
  if (!sub) return false;
  var s = String(sub);
  var u = DB.users && DB.users[s];
  if (u && (u.role === 'consultant' || u.role === 'advisor' || u.consultant_code || u.is_advisor === true)) return true;
  var hit = false;
  Object.keys(DB.advisor_of || {}).forEach(function (k) {
    var a = DB.advisor_of[k];
    if (a && a.advisor && String(a.advisor) === s) hit = true;
  });
  if (hit) return true;
  Object.keys(DB.users || {}).forEach(function (k) {
    var t = DB.users[k];
    if (t && t.bound_advisor_id && String(t.bound_advisor_id) === s) hit = true;
  });
  return hit;
}

// phone 反查客户 uid（归一化与 B2 合并去重写法一致：.replace(/[\s\-()]/g, '')）。
function b3UidByPhone(phone) {
  if (!phone) return null;
  var norm = String(phone).replace(/[\s\-()]/g, '');
  if (!norm) return null;
  var found = null;
  Object.keys(DB.users || {}).forEach(function (k) {
    if (found) return;
    var up = (DB.users[k] && DB.users[k].phone || '').toString().replace(/[\s\-()]/g, '');
    if (up && up === norm) found = k;
  });
  return found;
}

// D4=乙 写端守卫：在哑 merge 之前调用。返回 { blocked }；blocked=true 时调用方必须直接 return。
// 步骤 1 配置类 key 豁免 → 不注入；步骤 2 owner_pending → 拒写；
// 步骤 3 body 已有 owner → 数字守卫 + b3CallerOwns 归属校验（本人 OR 绑定顾问），不过则拒写 + 审计；
// 步骤 4 body 缺 owner → 客户本人注入 body.owner_id=sub；顾问/不可确认为客户 → 拒写 + advisor_write_audit 落库。
async function b3WritebackOwnerGuard(req, res, key, body) {
  var k = String(key);
  if (B3_OWNER_EXEMPT_EXACT.indexOf(k) >= 0) return { blocked: false, injected: false, reason: 'exempt_config' };
  var b = body || {};
  // P3 G2 fail-closed：S10 未绑定客户的显式空owner待回填行，绝不注入调用方uid，直接拒写
  if (b.owner_pending) {
    pUpsert('advisor_write_audit', 'pending>' + k + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8),
      { sub: null, target: k, endpoint: 'writeback_owner_guard', reason: 'owner_pending_rejected', at: Date.now() });
    send(res, 403, { ok: 0, err: 'owner_pending_rejected' });
    return { blocked: true };
  }
  var ownerCandidates = [b.owner_id, b.ownerUid, b.uid];
  var claimedOwner = null;
  for (var oi = 0; oi < ownerCandidates.length; oi++) {
    var ov = ownerCandidates[oi];
    if (ov != null && ov !== '') { claimedOwner = ov; break; }
  }
  if (claimedOwner !== null) {
    // body 自报 owner 不得盲信：首位非零纯数字 uid（19 位不做 Number 转换，避免精度丢失）。
    if (!/^[1-9][0-9]*$/.test(String(claimedOwner))) {
      pUpsert('advisor_write_audit', 'badowner>' + k + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8),
        { sub: null, target: k, endpoint: 'writeback_owner_guard', reason: 'owner_mismatch_rejected', at: Date.now() });
      send(res, 403, { ok: 0, err: 'owner_mismatch_rejected' });
      return { blocked: true };
    }
    var ownerSub = await b3OwnerFromReq(req);
    if (!ownerSub) {
      pUpsert('advisor_write_audit', 'no_sub>' + k + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8),
        { sub: null, target: k, endpoint: 'writeback_owner_guard', reason: 'owner_required_unauthenticated', at: Date.now() });
      send(res, 403, { ok: 0, err: 'owner_required_unauthenticated' });
      return { blocked: true };
    }
    if (!b3CallerOwns(ownerSub, claimedOwner)) {
      pUpsert('advisor_write_audit', String(ownerSub) + '>' + k + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8),
        { sub: String(ownerSub), target: k, endpoint: 'writeback_owner_guard', reason: 'owner_mismatch_rejected', at: Date.now() });
      send(res, 403, { ok: 0, err: 'owner_mismatch_rejected' });
      return { blocked: true };
    }
    return { blocked: false, injected: false, reason: 'owner_present_verified' };
  }

  var sub = await b3OwnerFromReq(req);
  if (!sub) {
    pUpsert('advisor_write_audit', 'no_sub>' + k + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8),
      { sub: null, target: k, endpoint: 'writeback_owner_guard', reason: 'owner_required_unauthenticated', at: Date.now() });
    send(res, 403, { ok: 0, err: 'owner_required_unauthenticated' });
    return { blocked: true };
  }

  var isAdvisor = b3SubIsAdvisor(sub);
  var row = DB.submits[k] || {};
  var phoneOwner = b3UidByPhone(b.phone || row.phone);
  // 客户本人：非顾问，且（该行 phone 反查 uid 命中本人 OR 本人有普通用户记录）。
  var isSelf = !isAdvisor && ((phoneOwner && String(phoneOwner) === String(sub)) || !!DB.users[String(sub)]);
  if (isSelf) {
    b.owner_id = sub; // 仅 body 缺 owner 时补；已有 owner 在步骤 2 提前返回
    return { blocked: false, injected: true, reason: 'injected_self' };
  }

  pUpsert('advisor_write_audit', String(sub) + '>' + k + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8),
    { sub: String(sub), target: k, endpoint: 'writeback_owner_guard', reason: 'owner_required_for_advisor_write', at: Date.now() });
  send(res, 403, { ok: 0, err: 'owner_required_for_advisor_write' });
  return { blocked: true };
}

// D1 甲-改良：受控码修补端点专用密钥，与 NOTIFY_SECRET 完全解耦。
function loadPatchSecret() {
  if (process.env.RELAY_PATCH_SECRET) return process.env.RELAY_PATCH_SECRET;
  for (const f of [path.join(__dirname, 'relay_patch_secret'), path.join(__dirname, '.relay_patch_secret')]) {
    try { const s = fs.readFileSync(f, 'utf8').trim(); if (s) return s; } catch (_) {}
  }
  return '';
}
const PATCH_SECRET = loadPatchSecret();
// N1-D-J：LLM 凭证文件兜底（仿 loadNotifySecret 范式）。部署工具无法传 env，故兜底本地文件 relay_llm_key；
// 文件为空/缺失 ⇒ 未配置 ⇒ /api/ai 返回 unavailable，绝不泄露空密钥或崩溃。
function loadLlmKey() {
  if (process.env.LLM_KEY) return process.env.LLM_KEY;
  for (const f of [path.join(__dirname, 'relay_llm_key'), path.join(__dirname, '.relay_llm_key')]) {
    try { const s = fs.readFileSync(f, 'utf8').trim(); if (s) return s; } catch (_) {}
  }
  return '';
}
const LLM_KEY = loadLlmKey();
// N1-D-J 扩展：LLM 接入点 / 模型同样支持文件兜底（与 loadLlmKey 同范式），使 AI 配置完全文件化、不依赖部署环境 env。
function loadLlmUrl() {
  if (process.env.LLM_URL) return process.env.LLM_URL;
  for (const f of [path.join(__dirname, 'relay_llm_url'), path.join(__dirname, '.relay_llm_url')]) {
    try { const s = fs.readFileSync(f, 'utf8').trim(); if (s) return s; } catch (_) {}
  }
  return '';
}
function loadLlmModel() {
  if (process.env.LLM_MODEL) return process.env.LLM_MODEL;
  for (const f of [path.join(__dirname, 'relay_llm_model'), path.join(__dirname, '.relay_llm_model')]) {
    try { const s = fs.readFileSync(f, 'utf8').trim(); if (s) return s; } catch (_) {}
  }
  return '';
}
const LLM_URL = loadLlmUrl();
const LLM_MODEL = loadLlmModel();
function checkNotifyAuth(req) {
  var secret = NOTIFY_SECRET;
  if (!secret) return true;
  var h = (req.headers && (req.headers['x-fhes-notify-key'] || req.headers['x-fhes-notify-secret'])) || '';
  return h === secret;
}

function hasNotifySecretAuth(req) {
  if (!NOTIFY_SECRET) return false;
  var h = (req.headers && (req.headers['x-fhes-notify-key'] || req.headers['x-fhes-notify-secret'])) || '';
  return h === NOTIFY_SECRET;
}

// —— D1 甲-改良 · 受控码修补端点（专用密钥 PATCH_SECRET，与 NOTIFY_SECRET 完全解耦）——
/** 允许修补的唯一目标码（收窄爆炸半径；如后续要补其它码，需主理人另行授权改此常量）。 */
const D1_TARGET_CODE = 'VISIT12-20261109-001';
/** 允许写入的唯一手机号（张之千，底稿 §4.3）。 */
const D1_TARGET_PHONE = '1**********';
/** 允许修改的字段白名单：reason 仅用于审计，不写回码行。 */
const D1_ALLOWED_KEYS = ['code', 'phone', 'advisor', 'reason'];

/**
 * 处理受控码修补请求。
 * @param {object} req Node IncomingMessage（读 x-fhes-patch-key）
 * @param {object} res Node ServerResponse
 * @param {object} body 已解析 JSON 请求体（外层 readBody 已消费流，禁止二次 readBody）
 * @param {object} DB relay 内存 DB（含 productcodes 字典）
 * @param {function(string,string,object):void} pUpsert 云+本地持久化助手
 * @param {function(object,number,object):void} send 统一响应助手
 * @param {string} patchSecret 服务端专用修补密钥（PATCH_SECRET）
 */
function D1_handleProductcodePatch(req, res, body, DB, pUpsert, send, patchSecret) {
  const b = body || {};

  // ① 鉴权 fail-closed：未配置密钥直接拒绝，不提供"未配置即放行"的旁路。
  const secret = String(patchSecret || '');
  if (!secret) {
    send(res, 403, { ok: 0, err: 'patch disabled: RELAY_PATCH_SECRET not configured' });
    return;
  }
  const got = (req.headers && req.headers['x-fhes-patch-key']) || '';
  if (String(got) !== secret) {
    send(res, 401, { ok: 0, err: 'unauthorized' });
    return;
  }

  // ② 字段白名单：拒绝任何未登记键，防顺手改到 used_count/status/product_id 等。
  const unknown = Object.keys(b).filter(function (k) { return D1_ALLOWED_KEYS.indexOf(k) < 0; });
  if (unknown.length) {
    send(res, 400, { ok: 0, err: 'field not allowed: ' + unknown.join(',') });
    return;
  }

  // ③ 目标与取值强校验：本波只认单码单号。
  const code = String(b.code || '');
  if (code !== D1_TARGET_CODE) {
    send(res, 400, { ok: 0, err: 'code not in allowlist' });
    return;
  }
  const phone = String(b.phone || '');
  if (!/^1\d{10}$/.test(phone)) {
    send(res, 400, { ok: 0, err: 'invalid phone' });
    return;
  }
  if (phone !== D1_TARGET_PHONE) {
    send(res, 400, { ok: 0, err: 'phone not in allowlist' });
    return;
  }
  if (Object.prototype.hasOwnProperty.call(b, 'advisor')) {
    const advisor = String(b.advisor || '');
    if (advisor.length > 64) {
      send(res, 400, { ok: 0, err: 'advisor too long' });
      return;
    }
  }
  const reason = String(b.reason || '').slice(0, 200);

  // ④ 取行：只走 productcodes，不碰 rolecodes。
  DB.productcodes = DB.productcodes || {};
  const row = DB.productcodes[code];
  if (!row) {
    send(res, 404, { ok: 0, err: 'code not found' });
    return;
  }

  // ⑤ 快照 + 最小写入：只复制原行，只覆盖 phone（可选 advisor）。
  const before = JSON.parse(JSON.stringify(row));
  const next = Object.assign({}, row);
  next.phone = phone;
  if (Object.prototype.hasOwnProperty.call(b, 'advisor')) next.advisor = String(b.advisor || '');

  const changed = before.phone !== next.phone || before.advisor !== next.advisor;
  if (!changed) {
    send(res, 200, { ok: 1, code: code, unchanged: true, phone: next.phone,
      before: { phone: before.phone, advisor: before.advisor || '' },
      after: { phone: next.phone, advisor: next.advisor || '' } });
    return;
  }

  DB.productcodes[code] = next;           // relay 运行时内存主源
  pUpsert('productcodes', code, next);    // 云 fhes_relay_store + 本地 data.json 一次落齐

  // ⑥ redeems 式审计：含 before 快照，便于一行回滚。
  const at = Date.now();
  const akey = 'codepatch::' + code + '::' + at;
  const audit = {
    code: code, kind: 'code_patch_audit', at: at, by: 'admin',
    reason: reason, changedFields: Object.prototype.hasOwnProperty.call(b, 'advisor') ? ['phone', 'advisor'] : ['phone'],
    before: { phone: before.phone, advisor: before.advisor || '', used_count: before.used_count, status: before.status, kind: before.kind, product_id: before.product_id },
    after: { phone: next.phone, advisor: next.advisor || '', used_count: next.used_count, status: next.status, kind: next.kind, product_id: next.product_id }
  };
  pUpsert('redeems', akey, audit);

  send(res, 200, { ok: 1, code: code, changed: true, phone: next.phone,
    before: { phone: before.phone, advisor: before.advisor || '' },
    after: { phone: next.phone, advisor: next.advisor || '' }, auditKey: akey });
}

// B 路径·用户会话鉴权（替代 R5 休眠的 checkNotifyAuth 静态共享密钥方案）：
// 客户端经 x-fhes-user-token 头携带登录态 access_token，relay 服务端向 BaaS 校验该会话是否有效。
// 校验端点萃取自 workbuddy-cloud-sdk.js：{endpoint}/.cloud/auth/v1/user/me，
// 请求头 Authorization: Bearer <token> + x-wb-webapp-access-key: <publishableKey>（与 relay CLOUD_HEADER 同值）。
// CLOUD_ENDPOINT 复用 relay 既有出网信任（与顾问端 fhesCloudCons 同主机），无需新增白名单。
// 用户态管理动作：/api/code/transfer/appeal/resolve、/api/ai（仅 lrDReX 主云），/api/client-ai、/api/fid/* 显式传 true（双云）；
// server-to-server 端点（/api/email_queue 等）仍沿用 checkNotifyAuth。
// L3：allowSecondCloud 默认 false；第一通道（lrDReX）逻辑不变，
// 仅当第一通道校验未通过时才追加第二通道（6QA9X）只读 /user/me 校验；缺 token / 双通道均失败仍返回 false -> 401。
async function verifyUserSession(req, allowSecondCloud = false) {
  var tok = (req.headers && req.headers['x-fhes-user-token']) || '';
  if (!tok) return false;
  var r = null;
  try { r = await fetch(CLOUD_ENDPOINT + '/.cloud/auth/v1/user/me', {
      method: 'GET',
      headers: { 'Origin': CLOUD_ENDPOINT, 'Authorization': 'Bearer ' + tok, [CLOUD_HEADER]: CLOUD_KEY }
    }); } catch (e) { r = null; }
  if (r && r.ok) return true;
  if (allowSecondCloud !== true) return false;
  var r2 = null;
  try { r2 = await fetch(CLOUD_ENDPOINT_2 + '/.cloud/auth/v1/user/me', {
      method: 'GET',
      headers: { 'Origin': CLOUD_ENDPOINT_2, 'Authorization': 'Bearer ' + tok, [CLOUD_HEADER]: CLOUD_KEY_2 }
    }); } catch (e) { r2 = null; }
  return !!(r2 && r2.ok);
}

// —— P2-S1 · ② 档2 client-JWT 代理写辅助（V1.1 底稿 §2 决策 B）——
function clientJwtFromReq(req) {
  return (req.headers && req.headers['x-fhes-user-token']) || '';
}
// 从已校验的客户端 JWT 解出 uid（sub 声明）；verifyUserSession 已确认令牌有效，此处仅读取声明
function decodeJwtSub(token) {
  try {
    var parts = String(token).split('.');
    if (parts.length < 2) return null;
    var payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
    return payload.sub || payload.user_id || null;
  } catch (e) { return null; }
}
// B2 写端鉴权：caller 是否可写 targetUid 的账号数据（本人 or 该客户的绑定顾问）
// 判据本身无副作用、不发网络请求，仅查内存 DB；不新增 role helper、不新增顾问 uid 白名单集合（底稿 §2.1）。
function canWriteUser(callerUid, targetUid) {
  if (!callerUid || !targetUid) return false;
  if (String(callerUid) === String(targetUid)) return true;          // 本人
  var t = DB.users[targetUid];
  return !!(t && t.bound_advisor_id && String(t.bound_advisor_id) === String(callerUid)); // 绑定顾问
}
// fid 可访问性：uid 是否为该 fid 的 owner / member / shared（防越权写他人家庭）
function fidAccessibleBy(fid, uid) {
  if (!fid || !uid) return false;
  var f = DB.fidFamily[fid];
  if (f && f.ownerUid === uid) return true;
  if (DB.fidMember[fid + '::' + uid]) return true;
  var ok = false;
  Object.keys(DB.fidShare || {}).forEach(function (k) { var s = DB.fidShare[k]; if (!ok && s && s.fid === fid && s.assignedUid === uid) ok = true; });
  return ok;
}
// G3③ consent 云侧 backstop：成员 consent=WITHDRAWN 时拒绝其归户写代理（零 DDL，仅应用层逻辑；owner 可经 /api/fid/member 恢复 GRANTED）
function fidMemberWithdrawn(fid, mid) {
  var m = DB.fidMember[fid + '::' + mid];
  return !!(m && m.consent === 'WITHDRAWN');
}
// 决策 B：以客户端 JWT 身份代理写云 fhes_fid_* 独立表，使 RLS auth.uid()=真实用户。
// P2-S1：云表由 P2-S2 创建；表不存在时写失败须优雅降级（不影响本地主源，零云写副作用）。
function fidCloudProxy(table, row, clientJwt) {
  if (!CLOUD_ENABLED || !clientJwt) return;
  cloudReq(table, 'POST', row, null, clientJwt)
    .catch(function (e) { console.error('[fid-proxy] cloud write degraded (' + table + ' may not exist until P2-S2):', e && e.message); });
}

// C2 共享触发/分发位（2026-11-10 裁决②：不走短信网关，走站内信息提醒；后续预留邮箱提醒）：
//   inapp → 站内通知写库（唯一正式触达路径，保留既有语义）；
//   email → 预留接口（本届不实现真实发送、不读取任何 SMTP/邮件服务凭证，仅占位记录）；
//   sms 及未知通道 → 明确拒绝，不再静默落库（短信网关已废止）。
function notify_send(channel, payload) {
  channel = channel || 'inapp';
  payload = payload || {};
  if (channel === 'inapp') {
    var owner_id = payload.owner_id || '';
    if (!owner_id) return { ok: 0, err: 'owner_id required' };
    var nid = owner_id + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8);
    var nrow = {
      id: nid, owner_id: owner_id, title: payload.title || '通知', body: payload.body || '',
      fromAdvisor: payload.fromAdvisor || '', created_at: Date.now(), read: false,
      channel: 'inapp', dedup_key: payload.dedup_key || '', status: 'sent', limit_bucket: payload.limit_bucket || '',
      notifiedAt: Date.now()
    };
    DB.notifications = DB.notifications || {};
    DB.notifications[nid] = nrow;
    pUpsert('notifications', nid, nrow);
    return { ok: 1, id: nid, channel: 'inapp' };
  }
  // 裁决④落地（Agent Mail 旁路）：relay 不直接发信、不持有任何 SMTP/邮件服务凭证；
  // 将待发邮件入队 fhes_relay_store.email_queue（status:'pending'），由 WorkBuddy Agent Mail
  // 旁路自动化读取队列、以 xunyibao@agent.qq.com 真实发出并回写 status:'sent'。
  if (channel === 'email') {
    var toAddr = payload.to || payload.email || '';
    if (!toAddr) {
      console.log('[notify_send][email] no recipient (to/email empty), skip enqueue');
      return { ok: 0, err: 'email recipient required' };
    }
    var qid = 'emq::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8);
    var qrow = {
      id: qid, owner_id: payload.owner_id || '', to: toAddr,
      subject: payload.subject || payload.title || '询祐阁通知', body: payload.body || '',
      transfer_id: payload.transfer_id || '', status: 'pending', created_at: Date.now(), sent_at: null,
      attempts: 0, max_attempts: EMAIL_MAX_ATTEMPTS, last_error: ''
    };
    DB.email_queue = DB.email_queue || {};
    // ③-P2-1 上限：同 owner 待发/节流计数超阈值则标记 throttled（保留不丢，待清理），避免队列无限膨胀
    var _pend = Object.keys(DB.email_queue).map(function (k) { return DB.email_queue[k]; })
      .filter(function (q) { return q && q.owner_id === (payload.owner_id || '') && (q.status === 'pending' || q.status === 'throttled'); }).length;
    if (_pend >= EMAIL_MAX_PENDING_PER_OWNER) qrow.status = 'throttled';
    DB.email_queue[qid] = qrow;
    pUpsert('email_queue', qid, qrow);
    console.log('[notify_send][email] enqueued qid=' + qid + ' to=' + toAddr + ' (Agent Mail side-channel will deliver)');
    return { ok: 1, id: qid, channel: 'email', queued: true, status: 'pending' };
  }
  // 裁决②：短信网关已废止，其余未知通道一律明确拒绝，不再静默落库。
  console.log('[notify_send] rejected unsupported channel=' + channel + ' (sms gateway discontinued; allowed: inapp, email[reserved])');
  return { ok: 0, err: 'unsupported channel: ' + channel + ' (allowed: inapp, email[reserved])' };
}

// P2-02 获客归因聚合：按 boundCode 分组统计（纯函数，便于单测）
function aggregateAcq(events, code) {
  var matched = (events || []).filter(function (e) { return e && e.payload && e.payload.boundCode === code; });
  var out = {
    code: code, total: matched.length,
    binds: 0, selfcheckStarts: 0, selfchecks: 0, reports: 0,
    productExpos: 0, productClicks: 0, books: 0, twDone: 0, complyBlocks: 0,
    uniqueUsers: 0, days: {}, byChannel: {}
  };
  var users = {};
  matched.forEach(function (e) {
    var c = e.code;
    if (c === 'bind_consultant') out.binds++;
    else if (c === 'selfcheck_start') out.selfcheckStarts++;
    else if (c === 'selfcheck_done') out.selfchecks++;
    else if (c === 'report_view') out.reports++;
    else if (c === 'p_expo') out.productExpos++;
    else if (c === 'p_click') out.productClicks++;
    else if (c === 'p_book') out.books++;
    else if (c === 'tw_done') out.twDone++;
    else if (c === 'comply_block') out.complyBlocks++;
    if (e.uid_hash) users[e.uid_hash] = 1;
    var d = (e.created_at || '').slice(0, 10);
    if (d) out.days[d] = (out.days[d] || 0) + 1;
    // C5 档 A：按 e.payload.channel 分组；缺失/空 channel 归 '(未分类)'
    var ch = (e.payload && e.payload.channel) || '(未分类)';
    out.byChannel[ch] = (out.byChannel[ch] || 0) + 1;
  });
  out.uniqueUsers = Object.keys(users).length;
  return out;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, x-fhes-user-token',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Cache-Control': 'no-store'
};
function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, CORS));
  res.end(body);
}
function readBody(req, cb) {
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 2e6) req.destroy(); });
  req.on('end', () => { try { cb(JSON.parse(raw || '{}')); } catch (e) { cb({}); } });
}

const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
};
function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath);
  if (rel === '/' || rel === '') rel = '/index.html';
  const full = path.normalize(path.join(PUBLIC_DIR, rel));
  if (full !== PUBLIC_DIR && !full.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('forbidden'); return;
  }
  fs.readFile(full, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('not found'); return; }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  const method = req.method;

  if (method === 'GET' && url === '/api/health') {
    res.writeHead(200, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, CORS));
    res.end('fhes-sync-bridge ok (cloud=' + (CLOUD_ENABLED ? 'on' : 'off') + ')');
    return;
  }
  if (method === 'POST' && url === '/api/assess/clear') {
    if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    DB.assess = []; pClearAssess(); send(res, 200, { ok: 1, cleared: true }); return;
  }
  if (method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return; }

  if (method === 'GET' && url === '/api/all') {
    if (READ_TOKEN_REQUIRED && !READ_TOKEN_EXEMPT.some(function (x) { return url === x; }) && !(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    // W4/T03（G4）：匿名整库读收敛为前端实际消费的 5 集合白名单投影；
    // 字段名/结构对前端完全不变（assess 保持数组，其余保持对象），通知端点鉴权不动。
    var ALL_PUBLIC_COLS = ['submits','users','books','assess','transfers'];
    var _allOut = {};
    ALL_PUBLIC_COLS.forEach(function (k) { _allOut[k] = (k === 'assess') ? (DB[k] || []) : (DB[k] || {}); });
    // B3：owner 行级过滤仅在 gate 打开时启用；关闸态不进入此分支，submits 整表原样投影。
    if (READ_TOKEN_REQUIRED) {
      var _b3OwnerAll = await b3OwnerFromReq(req);
      var _ownedSubmits = {};
      Object.keys(_allOut.submits || {}).forEach(function (_k) {
        var _row = _allOut.submits[_k];
        if (b3RowVisible(_row, _k, _b3OwnerAll)) _ownedSubmits[_k] = _row;
      });
      _allOut.submits = _ownedSubmits;
    }
    send(res, 200, _allOut); return;
  }
  if (method === 'GET' && url === '/api/acq') {
    var _aq = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _aq[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _code = _aq.code || '';
    if (!_code) { send(res, 400, { err: 'code required' }); return; }
    var _agg = aggregateAcq(DB.events, _code);
    // C5 档 A：可选 ?channel= 过滤（针对 byChannel）；未给 channel 时返回完整聚合（含 byChannel），保持原有 code-required 行为。
    if (_aq.channel) {
      var _ch = _aq.channel;
      send(res, 200, { code: _code, channel: _ch, count: (_agg.byChannel && _agg.byChannel[_ch]) || 0, byChannel: _agg.byChannel }); return;
    }
    send(res, 200, _agg); return;
  }
  if (method === 'GET' && url === '/api/assess') { send(res, 200, DB.assess || []); return; }
  if (method === 'GET' && url === '/api/override') { send(res, 200, (DB.overrides || []).filter(function(o){return !o.deleted;})); return; }
  if (method === 'GET' && url === '/api/override/hist') {
    var _q = {}; try { (req.url.split('?')[1]||'').split('&').forEach(function(kv){ var p=kv.split('='); if(p[0]) _q[decodeURIComponent(p[0])]=decodeURIComponent(p[1]||''); }); } catch(e){}
    var _m = _q.module || '';
    var _h = (DB.overrideHist || []).filter(function(x){return x.module === _m;}).sort(function(a,b){return (b.version||0)-(a.version||0);}).slice(0,20);
    send(res, 200, _h); return;
  }
  if (method === 'GET' && url === '/api/users') { send(res, 200, DB.users); return; }
  if (method === 'GET' && url === '/api/notifications') {
    if (READ_TOKEN_REQUIRED && !READ_TOKEN_EXEMPT.some(function (x) { return url === x; }) && !hasNotifySecretAuth(req) && !(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    if (!hasNotifySecretAuth(req) && !(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    var _nq = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _nq[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _owner = _nq.owner || '';
    var _nlist = Object.keys(DB.notifications || {}).map(function (k) { return DB.notifications[k]; })
      .filter(function (n) { return n && (!_owner || n.owner_id === _owner); })
      .sort(function (a, b) { return (b.created_at || 0) - (a.created_at || 0); });
    send(res, 200, { notifications: _nlist }); return;
  }
  if (method === 'GET' && url === '/api/productcode/verify') {
    var _vq = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _vq[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _provided = ['order', 'phone', 'code', 'kind'].filter(function (k) { return _vq[k] != null && _vq[k] !== ''; });
    if (_provided.length < 2) { send(res, 400, { ok: 0, err: 'at least 2 of order/phone/code required' }); return; }
    var _rows = Object.keys(DB.productcodes || {}).map(function (k) { return DB.productcodes[k]; })
      .concat(Object.keys(DB.rolecodes || {}).map(function (k) { return DB.rolecodes[k]; })); // ③-P2-4 合并 rolecodes 查询（只读）
    var _match = _rows.find(function (r) { return _provided.every(function (k) { return (r[k] || '') === _vq[k]; }); });
    if (!_match) { send(res, 404, { ok: 0, matched: false }); return; }
    // 期限/次数/状态 服务端强制校验（不依赖客户端，确保过期/未生效/用尽/收回的码不可兑换）
    var _now = Date.now();
    var _vfrom = Number(_match.valid_from) || 0;
    var _vto = Number(_match.valid_until) || 0;
    var _max = Number(_match.max_uses) || 0;
    var _used = Number(_match.used_count) || 0;
    var _resolved = { order: _match.order, phone: _match.phone, code: _match.code, product: _match.product, kind: _match.kind || 'product', product_id: _match.product_id || '', product_name: _match.product_name || '', role: _match.role || '', status: _match.status || 'active', validFrom: _vfrom, validTo: _vto, maxUses: _max, usedCount: _used, boundUid: _match.bound_uid || '' };
    if (_match.status && _match.status !== 'active') { send(res, 200, { ok: 1, matched: false, reason: 'revoked', resolved: _resolved }); return; }
    if (_vfrom && _now < _vfrom) { send(res, 200, { ok: 1, matched: false, reason: 'notyet', resolved: _resolved }); return; }
    if (_vto && _now > _vto) { send(res, 200, { ok: 1, matched: false, reason: 'expired', resolved: _resolved }); return; }
    if (_max > 0 && _used >= _max) { send(res, 200, { ok: 1, matched: false, reason: 'used', resolved: _resolved }); return; }
    send(res, 200, { ok: 1, matched: true, resolved: _resolved }); return;
  }
  if (method === 'GET' && url === '/api/productcode') {
    if (READ_TOKEN_REQUIRED && !READ_TOKEN_EXEMPT.some(function (x) { return url === x; }) && !(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    var _q2 = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _q2[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _flt = Object.keys(DB.productcodes || {}).map(function (k) { return DB.productcodes[k]; });
    ['order', 'phone', 'code', 'advisor'].forEach(function (f) { if (_q2[f]) _flt = _flt.filter(function (r) { return (r[f] || '') === _q2[f]; }); });
    if (_q2.kind) _flt = _flt.filter(function (r) { return (r.kind || 'product') === _q2.kind; });
    _flt = _flt.sort(function (a, b) { return (b.created_at || 0) - (a.created_at || 0); });
    send(res, 200, { productcodes: _flt }); return;
  }
  if (method === 'GET' && url === '/api/code/transfer/status') {
    var _tq = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _tq[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _tid = _tq.transfer_id || '';
    if (!_tid || !DB.transfers || !DB.transfers[_tid]) { send(res, 404, { ok: 0, err: 'transfer not found' }); return; }
    var _t = DB.transfers[_tid];
    var _within24 = (_t.status === 'confirmed' && (Date.now() - (_t.confirmed_at || 0) <= 24 * 3600 * 1000));
    send(res, 200, { ok: 1, transfer: { id: _t.id, code: _t.code, kind: _t.kind, status: _t.status, purchaser_uid: _t.purchaser_uid, assigned_uid: _t.assigned_uid || '', created_at: _t.created_at, confirmed_at: _t.confirmed_at || 0, revoked_at: _t.revoked_at || 0, appeal_at: _t.appeal_at || 0, appeal_status: _t.appeal_status || '', appeal_reason: _t.appeal_reason || '', appeal_resolved_at: _t.appeal_resolved_at || 0, can_self_revoke: _within24 } }); return;
  }
  // 裁决④ Agent Mail 旁路：自动化经此读取待发邮件队列（沿用 checkNotifyAuth 入向鉴权）
  if (method === 'GET' && url === '/api/email_queue') {
    if (!checkNotifyAuth(req)) { send(res, 401, { err: 'unauthorized' }); return; }
    var _eqq = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _eqq[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _eqst = _eqq.status || 'pending';
    var _eqlist = Object.keys(DB.email_queue || {}).map(function (k) { return DB.email_queue[k]; })
      .filter(function (e) { return (!_eqst || e.status === _eqst); })
      .sort(function (a, b) { return (a.created_at || 0) - (b.created_at || 0); });
    send(res, 200, { email_queue: _eqlist }); return;
  }
  let m = url.match(/^\/api\/submit\/([^/]+)$/);
  if (method === 'GET' && m) {
    const r = DB.submits[m[1]];
    if (!r) { send(res, 404, { err: 'no such submit' }); return; }
    // B3：gate 关闭时零调用、零过滤，逐字段返回现网原值；开闸后才按 JWT sub 做行级归属校验。
    if (READ_TOKEN_REQUIRED) {
      var _b3OwnerOne = await b3OwnerFromReq(req);
      var _permitted = false;
      if (B3_OWNER_EXEMPT_EXACT.indexOf(m[1]) >= 0) {
        _permitted = true;
      } else if (_b3OwnerOne && b3RowVisible(r, m[1], _b3OwnerOne)) {
        _permitted = true;
      } else if (!_b3OwnerOne && b3ShareCapabilityOk(req, r)) {
        _permitted = true;
      }
      if (!_permitted) { send(res, 404, { err: 'no such submit' }); return; }
    }
    send(res, 200, { opinion: r.opinion || '', status: r.status || '', publishedAt: r.publishedAt || 0, report: r.report || '', reportToken: r.reportToken || '' });
    return;
  }
  m = url.match(/^\/api\/book\/([^/]+)$/);
  if (method === 'GET' && m) {
    const r = DB.books[m[1]];
    if (!r) { send(res, 404, { err: 'no such book' }); return; }
    send(res, 200, { status: r.status || '' });
    return;
  }
  // ② 档2：服务端 uid→fid 解析；不接收前端 fid 参数，仅按本地 fid_* 集合反查（防越权）
  if (method === 'GET' && url === '/api/fid/resolve') {
    if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    var _rq = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _rq[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _ownerId = _rq.ownerId || '';
    if (!_ownerId) { send(res, 400, { ok: 0, err: 'ownerId required' }); return; }
    var _resolved = resolveFid(_ownerId);
    send(res, 200, { ok: 1, ownerId: _ownerId, fid: _resolved.fid, role: _resolved.role });
    return;
  }
  // P0-A1：顾问拉待发码挂账队列（哑 KV 读，零业务规则；不强制 token；超期由顾问端按 now-paidAt 自算）
  if (method === 'GET' && url === '/api/payment/pending') {
    if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    var _plist = Object.keys(DB.pendingIssues || {}).map(function (k) { return DB.pendingIssues[k]; })
      .sort(function (a, b) { return (a.paidAt || 0) - (b.paidAt || 0); });
    send(res, 200, { ok: true, pending: _plist, pendingIssues: _plist });
    return;
  }
  // 批次4B C2：客户自助「确认后累计金额 + 达标资格」只读聚合端点。
  // 零写：不调用 pUpsert、不改 DB、不碰 entKey/entitleGrant、不新增集合/字段。
  // 聚合键一律取 token sub；可选 query owner_id 仅作一致性校验，绝不作为聚合输入；多币种混合 fail-closed。
  if (method === 'GET' && url === '/api/payment/qualify-summary') {
    if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    var _qt = clientJwtFromReq(req);
    var _sub = decodeJwtSub(_qt);
    // decodeJwtSub 真实现在非法 token 时返回 null（非 ''），统一用 falsy 判空，覆盖 null/''/undefined
    if (!_sub) { send(res, 401, { err: 'unauthorized' }); return; }
    // query 解析沿用本文件既有范式：req.url.split('?')[1] + decodeURIComponent（无 urlObj / URLSearchParams）
    var _qs = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _qs[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _qOwner = String(_qs.owner_id || '').trim();
    if (_qOwner && _qOwner !== _sub) { send(res, 403, { err: 'forbidden' }); return; }
    var owner = _sub;   // 聚合唯一依据，绝不信任客户端传入的 owner_id
    var accumulated = 0, cnt = 0, curSet = {}, byCurrency = {};
    var _all = Object.keys(DB.pendingIssues || {}).map(function (k) { return DB.pendingIssues[k]; });
    _all.forEach(function (r) {
      if (!r) return;
      if (String(r.owner_id || '').trim() !== owner) return;
      if (r.kind !== 'qualify') return;
      if (r.reviewStatus !== 'confirmed') return;
      var amt = Number(r.confirmedAmount);
      if (!(Number.isFinite(amt) && amt > 0)) return;    // 与 fulfill 落库 1335 同口径
      var cur = String(r.currency || 'CNY').trim().slice(0, 8) || 'CNY';
      curSet[cur] = 1;
      byCurrency[cur] = (byCurrency[cur] || 0) + amt;
      accumulated += amt; cnt++;
    });
    var curList = Object.keys(curSet);
    var currencyMixed = curList.length > 1;
    var THRESHOLD = 9800;
    var qualified = (cnt > 0) && (accumulated >= THRESHOLD) && !currencyMixed;
    send(res, 200, {
      ok: true,
      owner_id: owner,
      currency: curList.length === 1 ? curList[0] : 'CNY',
      accumulated: accumulated,
      threshold: THRESHOLD,
      qualified: qualified,
      confirmedCount: cnt,
      currencyMixed: currencyMixed,
      byCurrency: byCurrency
    });
    return;
  }

  // ===== S1 询易宝「客户三类记录查询」三个只读端点（本地实现，零部署）=====
  // E1 /api/records/codes · E2 /api/records/qualify · E3 /api/records/redeems
  // 统一鉴权/隔离：强制登录态 + sub 非空 + owner_id（本人 OR 可信绑定顾问，经 b3CallerOwns）；
  // 三端点均不加入 READ_TOKEN_EXEMPT，仍受全局 READ_TOKEN_REQUIRED 门约束；全程零写、不改 freshDB/rebuildFrom 白名单。
  if (method === 'GET' && (url === '/api/records/codes' || url === '/api/records/qualify' || url === '/api/records/redeems')) {
    if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
    var _recSub = decodeJwtSub(clientJwtFromReq(req));
    if (!_recSub) { send(res, 401, { err: 'unauthorized' }); return; }
    var _recQs = {}; try { (req.url.split('?')[1] || '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) _recQs[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); } catch (e) {}
    var _recOwner = String(_recQs.owner_id || '').trim() || _recSub;
    if (_recOwner !== _recSub && !b3CallerOwns(_recSub, _recOwner)) { send(res, 403, { err: 'forbidden' }); return; }

    // E1 发码记录：DB.productcodes + DB.rolecodes 两集合 concat；归属=bound_uid/assigned_uid/手机号归一化；created_at 倒序
    if (url === '/api/records/codes') {
      var _recOu = DB.users && DB.users[_recOwner];
      var _recOwnerPhone = (_recOu && _recOu.phone) ? String(_recOu.phone).replace(/[\s\-()]/g, '') : '';
      var _recCodes = [];
      [].concat(
        Object.keys(DB.productcodes || {}).map(function (k) { return DB.productcodes[k]; }),
        Object.keys(DB.rolecodes || {}).map(function (k) { return DB.rolecodes[k]; })
      ).forEach(function (r) {
        if (!r) return;
        var _owned = (String(r.bound_uid || '') === _recOwner) ||
                     (String(r.assigned_uid || '') === _recOwner) ||
                     (!!_recOwnerPhone && _recOwnerPhone === String(r.phone || '').replace(/[\s\-()]/g, ''));
        if (!_owned) return;
        _recCodes.push({
          code: r.code || '', order: r.order || '', product_id: r.product_id || '',
          product_name: r.product_name || '', kind: r.kind || '', status: r.status || '',
          usedCount: Number(r.used_count) || 0, maxUses: Number(r.max_uses) || 0,
          boundUid: r.bound_uid || '', assignedUid: r.assigned_uid || '',
          createdAt: r.created_at || 0, validUntil: r.valid_until || 0, refs: r.refs || {}
        });
      });
      _recCodes.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      send(res, 200, { ok: true, owner_id: _recOwner, codes: _recCodes });
      return;
    }

    // E2 9800 达标明细：过滤口径与 qualify-summary L1053-1069 完全一致；聚合字段逐一同名同算法
    if (url === '/api/records/qualify') {
      var _recRows = [], _recAccum = 0, _recCnt = 0, _recCurSet = {}, _recByCur = {};
      Object.keys(DB.pendingIssues || {}).map(function (k) { return DB.pendingIssues[k]; }).forEach(function (r) {
        if (!r) return;
        if (String(r.owner_id || '').trim() !== _recOwner) return;
        if (r.kind !== 'qualify') return;
        if (r.reviewStatus !== 'confirmed') return;
        var _recAmt = Number(r.confirmedAmount);
        if (!(Number.isFinite(_recAmt) && _recAmt > 0)) return;
        var _recCur = String(r.currency || 'CNY').trim().slice(0, 8) || 'CNY';
        _recCurSet[_recCur] = 1;
        _recByCur[_recCur] = (_recByCur[_recCur] || 0) + _recAmt;
        _recAccum += _recAmt; _recCnt++;
        _recRows.push({
          order: r.order || '', product: r.product || '', product_name: r.product_name || '',
          amount: Number(r.amount) || 0, confirmedAmount: _recAmt, currency: _recCur,
          confirmedAt: r.confirmedAt || 0, paidAt: r.paidAt || 0, status: r.status || '',
          fulfillCode: r.fulfillCode || '', fulfilledAt: r.fulfilledAt || 0
        });
      });
      _recRows.sort(function (a, b) { return (b.confirmedAt || b.paidAt || 0) - (a.confirmedAt || a.paidAt || 0); });
      var _recCurList = Object.keys(_recCurSet);
      var _recMixed = _recCurList.length > 1;
      var _recThreshold = 9800;
      var _recQualified = (_recCnt > 0) && (_recAccum >= _recThreshold) && !_recMixed;
      send(res, 200, {
        ok: true,
        owner_id: _recOwner,
        rows: _recRows,
        accumulated: _recAccum,
        threshold: _recThreshold,
        qualified: _recQualified,
        confirmedCount: _recCnt,
        currencyMixed: _recMixed,
        byCurrency: _recByCur,
        currency: _recCurList.length === 1 ? _recCurList[0] : 'CNY'
      });
      return;
    }

    // E3 激活/核销记录：只读 storeLoad().store 的 redeems 集合（禁读 DB.redeems，禁改白名单）
    if (url === '/api/records/redeems') {
      var _recRu = DB.users && DB.users[_recOwner];
      var _recUserName = _recRu ? String(_recRu.name || _recRu.nickname || '') : '';
      var _recRedeems = [];
      (storeLoad().store || []).filter(function (r) { return r && r.collection === 'redeems'; }).forEach(function (r) {
        var _recParts = String(r.key || '').split('::');
        if (_recParts[2] !== _recOwner) return;
        var d = r.data || {};
        if (d.kind === 'code_patch_audit') return;
        _recRedeems.push({
          code: d.code || '', at: d.at || 0, order: d.order || '', phone: d.phone || '',
          kind: d.kind || '', usedCountAfter: Number(d.usedCountAfter) || 0, ref: d.ref || '',
          uid: _recParts[2], userName: _recUserName
        });
      });
      _recRedeems.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
      send(res, 200, { ok: true, owner_id: _recOwner, redeems: _recRedeems });
      return;
    }
  }

  if (method === 'POST') {
    readBody(req, async body => {
  m = url.match(/^\/api\/user\/([^/]+)$/);
  if (m) {
    var _uid = m[1];
    var _b = body || {};
    var _ph = (_b.phone || '').toString().replace(/[\s\-()]/g, '');
    if (_ph) {
      var _exist = null;
      Object.keys(DB.users).forEach(function (k) {
        if (k === _uid || _exist) return;
        var rp = (DB.users[k] && DB.users[k].phone || '').toString().replace(/[\s\-()]/g, '');
        if (rp && rp === _ph) _exist = k;
      });
      if (_exist) {                       // phone already registered -> merge into existing uid, forbid new user
        // B2：合并目标为 _exist，须以 _exist 为目标复核 canWriteUser（防借手机号合并绕到他人账号，底稿 §3.4）
        if (READ_TOKEN_REQUIRED) {
          var _tok = clientJwtFromReq(req);
          if (!(await verifyUserSession(req, true))) { send(res, 401, { ok:0, err:'auth required' }); return; }
          var _sub = decodeJwtSub(_tok);
          var _target = _exist;
          if (!canWriteUser(_sub, _target)) { send(res, 403, { ok:0, err:'forbidden' }); return; }
          if (_sub !== _target) pUpsert('advisor_write_audit', _sub + '>' + _target + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8), { sub: _sub, target: _target, endpoint: '/api/user/:id', at: Date.now() });
        }
        mergeSelfData(DB.users[_exist], _b);
        // 运行时一次性治理：合并后清理同手机号的其他残留 key（如预检误造的重复账号），仅保留既有正本
        Object.keys(DB.users).forEach(function (k) {
          if (k === _exist || k === _uid) return;
          var rp = (DB.users[k] && DB.users[k].phone || '').toString().replace(/[\s\-()]/g, '');
          if (rp && rp === _ph) { delete DB.users[k]; storeDeleteUser(k); console.log('[dedup] swept duplicate-phone key ' + k); }
        });
        pUpsert('users', _exist, DB.users[_exist]);
        // P0-C4 服务端授时：写成功后回传服务端毫秒时间戳（Unix ms，与客户端 kts 同纪元），供客户端取 max 校准快时钟
        send(res, 200, { ok: 1, id: _exist, merged: true, serverTs: Date.now() }); return;
      }
    }
    // B2：常规写入以 path uid 为目标；关闸态整块跳过，逐字段等价基线（底稿 §3.4 / §4）
    if (READ_TOKEN_REQUIRED) {
      var _tok = clientJwtFromReq(req);
      if (!(await verifyUserSession(req, true))) { send(res, 401, { ok:0, err:'auth required' }); return; }
      var _sub = decodeJwtSub(_tok);
      var _target = _uid;
      if (!canWriteUser(_sub, _target)) { send(res, 403, { ok:0, err:'forbidden' }); return; }
      if (_sub !== _target) pUpsert('advisor_write_audit', _sub + '>' + _target + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8), { sub: _sub, target: _target, endpoint: '/api/user/:id', at: Date.now() });
    }
    DB.users[_uid] = DB.users[_uid] || {};
    mergeSelfData(DB.users[_uid], _b);
    pUpsert('users', _uid, DB.users[_uid]);
    // P0-C4 服务端授时：写成功后回传服务端毫秒时间戳（Unix ms，与客户端 kts 同纪元），供客户端取 max 校准快时钟
    send(res, 200, { ok: 1, serverTs: Date.now() }); return;
  }
      // B2 §3.3（取证订正）：客户本人凭顾问码绑定归属顾问。取数复用现成 cloudReq 读第一朵云 lrDReX profiles
      // —— 6QA9X profiles 实测 0 行、真实顾问码只在 lrDReX；两朵云 profiles 均 anon 可写且无 DB 级 UNIQUE，
      // 故必须 consultant_code + role 双过滤、limit=2、且恰好命中 1 行才写（绝不取第一条）。新增能力，不受 READ_TOKEN_REQUIRED 门控。
      if (url === '/api/advisor/bind') {
        var bt = clientJwtFromReq(req);
        if (!bt || !(await verifyUserSession(req, true))) { send(res, 401, { ok:0, err:'auth required' }); return; }
        var bsub = decodeJwtSub(bt);
        if (!bsub) { send(res, 401, { ok:0, err:'auth required' }); return; }
        var bb = body || {};
        var bUid = String(bb.uid || '').trim();
        if (!bUid || String(bsub) !== bUid) { send(res, 403, { ok:0, err:'forbidden' }); return; }
        var bCode = String(bb.consultant_code || '').trim().toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(bCode)) { send(res, 400, { ok:0, err:'bad_format' }); return; }
        var bRows = null;
        try {
          bRows = await cloudReq('profiles?select=id,role,consultant_code&consultant_code=eq.' + encodeURIComponent(bCode) + '&role=eq.consultant&limit=2', 'GET');
        } catch (e) { send(res, 502, { ok:0, err:'cloud lookup failed' }); return; }
        if (!Array.isArray(bRows)) bRows = [];
        if (bRows.length === 0) { send(res, 400, { ok:0, err:'invalid_code' }); return; }
        if (bRows.length >= 2) { send(res, 409, { ok:0, err:'ambiguous' }); return; }
        var bAdvisor = bRows[0] && bRows[0].id;
        if (!bAdvisor) { send(res, 400, { ok:0, err:'invalid_code' }); return; }
        // 路径 D（2026-11-26）：可信顾问 UID 白名单纵深防御。
        // 云 profiles 虽已收紧写权限，此处再加一道：即便真被写入假行，其 id（攻击者 uid）
        // 不在白名单即拒绑，杜绝「恰好 1 行」判据被污染导致错绑。空白名单(env="")跳过。
        if (ADVISOR_UID_ALLOWLIST && ADVISOR_UID_ALLOWLIST.indexOf(String(bAdvisor)) < 0) {
          pUpsert('advisor_bind_audit', bUid + '_' + Date.now(), { uid: bUid, advisor: bAdvisor, sub: bsub, at: Date.now(), reject: 'advisor_not_allowlisted' });
          send(res, 403, { ok:0, err:'advisor_not_allowlisted' }); return;
        }
        DB.users[bUid] = DB.users[bUid] || {};
        DB.users[bUid].bound_advisor_id = bAdvisor;
        pUpsert('users', bUid, DB.users[bUid]);
        // B3-P0：可信顾问关系表（按客户数字 uid 索引；不复用恒空的 DB.users[].bound_advisor_id）
        // 客户 uid 锚 = 验签 sub（bsub），顾问 = 云查唯一命中的 bAdvisor；src 标记可信来源供 P3 覆盖率审计。
        var _bAof = { advisor: String(bAdvisor), advisorCode: bCode, boundAt: Date.now(), src: 'bind_endpoint' };
        DB.advisor_of = DB.advisor_of || {};
        DB.advisor_of[String(bsub)] = _bAof;
        pUpsert('advisor_of', String(bsub), _bAof);
        // cid_uid_map：验签 sub 自映射，作为归属归一锚点；本地 cid / 随机串 / 客户号别名 P3 才回填，
        // 本轮绝不采信任何未验签别名（防越权可见，doc01 V1.3 安全铁律）。
        DB.cid_uid_map = DB.cid_uid_map || {};
        DB.cid_uid_map[String(bsub)] = String(bsub);
        pUpsert('cid_uid_map', String(bsub), String(bsub));
        pUpsert('advisor_bind_audit', bUid + '_' + Date.now(), { uid: bUid, advisor: bAdvisor, sub: bsub, at: Date.now() });
        send(res, 200, { ok:1, bound:true, advisor: bAdvisor }); return;
      }
      m = url.match(/^\/api\/submit\/([^/]+)$/);
      if (m) {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        // G1/G2 开闸前置（必改1）：owner 守卫只挂 READ_TOKEN_REQUIRED 单开关，脱离 B3 双开关与门。
        // ⑧=0 关闸态整块跳过，哑 merge 逐字段等同现网；⑧=1 时空 owner 写由 b3WritebackOwnerGuard fail-closed 拒写/注入。
        if (READ_TOKEN_REQUIRED) {
          var _b3GuardSubmit = await b3WritebackOwnerGuard(req, res, m[1], body);
          if (_b3GuardSubmit.blocked) return;
        }
        DB.submits[m[1]] = DB.submits[m[1]] || {}; merge(DB.submits[m[1]], body); pUpsert('submits', m[1], DB.submits[m[1]]); send(res, 200, { ok: 1 }); return;
      }
      m = url.match(/^\/api\/opinion\/([^/]+)$/);
      if (m) {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        // G1/G2 开闸前置（必改1）：同上，owner 守卫只挂 READ_TOKEN_REQUIRED 单开关。
        if (READ_TOKEN_REQUIRED) {
          var _b3GuardOpinion = await b3WritebackOwnerGuard(req, res, m[1], body);
          if (_b3GuardOpinion.blocked) return;
        }
        if (!DB.submits[m[1]]) DB.submits[m[1]] = { id: m[1], status: 'submitted', submittedAt: Date.now() };
        merge(DB.submits[m[1]], body); pUpsert('submits', m[1], DB.submits[m[1]]); send(res, 200, { ok: 1 }); return;
      }
      if (url === '/api/assess') {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var arow = body || {};
        if (!arow.id) arow.id = [arow.test_id, arow.owner_id, Date.now()].filter(function(v){return v != null && v !== '';}).join('_');
        if (!arow.created_at) arow.created_at = Date.now();
        DB.assess = (DB.assess || []).filter(function(x){return x.id !== arow.id;});
        DB.assess.push(arow); pUpsert('assess', arow.id, arow); send(res, 200, { ok: 1, id: arow.id }); return;
      }
      if (url === '/api/events') {
        var evs = (body && Array.isArray(body.events)) ? body.events : [];
        var accepted = 0;
        evs.forEach(function (e) {
          if (!e || !e.code) return;
          if (!e.uid_hash) e.uid_hash = 'anon';
          if (!e.created_at) e.created_at = new Date().toISOString();
          if (!e.sys) e.sys = 'behavior';
          if (!e.payload || typeof e.payload !== 'object') e.payload = {};
          DB.events = DB.events || [];
          DB.events.push(e);
          pAppend({ code: e.code, uid_hash: e.uid_hash, created_at: e.created_at, sys: e.sys, payload: e.payload });
          accepted++;
        });
        send(res, 200, { ok: 1, accepted: accepted }); return;
      }
      if (url === '/api/notification') {
        if (!hasNotifySecretAuth(req) && !(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var nb = body || {};
        // W4/T01：owner_id 直传优先；缺失时用 phone 归一化（去空格/横线/括号，同 L782-795 正则）反查 DB.users。
        var _nOwner = String(nb.owner_id || '').trim();
        if (!_nOwner) {
          var _nPhone = String(nb.phone || '').replace(/[\s\-()]/g, '');
          if (_nPhone) {
            Object.keys(DB.users || {}).some(function (k) {
              var _rp = String((DB.users[k] && DB.users[k].phone) || '').replace(/[\s\-()]/g, '');
              if (_rp && _rp === _nPhone) { _nOwner = k; return true; }
              return false;
            });
          }
        }
        if (!_nOwner) { send(res, 400, { ok: 0, err: 'owner_id unresolved' }); return; } // 禁止静默丢通知
        // W4/F2：同一 dedup_key 重复投递幂等（顾问端重试/重复提交不产生第二条通知）。
        var _dk = String(nb.dedup_key || '').trim();
        if (_dk) {
          var _dup = null;
          Object.keys(DB.notifications || {}).some(function (k) {
            var _nr = DB.notifications[k];
            if (_nr && _nr.dedup_key === _dk && _nr.owner_id === _nOwner) { _dup = _nr; return true; }
            return false;
          });
          if (_dup) { send(res, 200, { ok: 1, id: _dup.id, dedup: true }); return; }
        }
        var npayload = {
          owner_id: _nOwner, title: nb.title || '通知', body: nb.body || '',
          fromAdvisor: nb.fromAdvisor || '', dedup_key: _dk, limit_bucket: nb.limit_bucket || ''
        };
        // C2：经共享分发位 notify_send('inapp', ...) 写库（保留既有站内通知语义）。
        var _ns = notify_send('inapp', npayload);
        if (!_ns.ok) { send(res, 400, { ok: 0, err: _ns.err }); return; }
        send(res, 200, { ok: 1, id: _ns.id }); return;
      }
      if (url === '/api/productcode/patch') {
        D1_handleProductcodePatch(req, res, body, DB, pUpsert, send, PATCH_SECRET);
        return;
      }
      if (url === '/api/productcode') {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var pc = body || {};
        if (!pc.code) { send(res, 400, { ok: 0, err: 'code required' }); return; }
        var prow = { code: pc.code, order: pc.order || '', phone: pc.phone || '', product: pc.product || '', advisor: pc.advisor || '', created_at: Date.now() };
        // 发码中心增列：全部可选带默认值；旧 6 列一字不改；verify 不回查目录（P1）。
        prow.kind = pc.kind || 'product';
        prow.product_id = pc.product_id || '';
        prow.product_name = pc.product_name || '';
        prow.role = pc.role || '';
        prow.status = pc.status || 'active';
        prow.valid_from = pc.valid_from || 0;
        prow.valid_until = pc.valid_until || 0;
        prow.max_uses = Number(pc.max_uses) || 0;
        prow.used_count = Number(pc.used_count) || 0;
        prow.bound_uid = pc.bound_uid || '';
        // D2 透传：发码时若带 dispatch_visit12 / dispatch_visit 布尔，则写入存储行，作为 redeem 派发触发器（方案 B 薄切片）。
        prow.dispatch_visit12 = !!(pc.dispatch_visit12 || pc.dispatch_visit);
        if (prow.kind === 'role') {
          // 裁决③：角色权益码写入独立 rolecodes 集合（与 productcodes 双集合并存）
          DB.rolecodes = DB.rolecodes || {};
          DB.rolecodes[prow.code] = prow;
          pUpsert('rolecodes', prow.code, prow);
        } else {
          issueCode(prow);
        }
        send(res, 200, { ok: 1, code: pc.code, kind: prow.kind }); return;
      }
      // P0-A1：客户报「我已付款」→ 写挂账单（哑 KV 存储，零业务规则；不强制 token，断链优先）
      // 幂等：以 order 为 key，同 order 重复 claim 只认首条（复用 /api/notification dedup_key 范式）
      if (url === '/api/payment/claim') {
        var cb = body || {};
        var _order = String(cb.order || '').trim();
        if (!_order) { send(res, 400, { ok: 0, err: 'order required' }); return; }
        DB.pendingIssues = DB.pendingIssues || {};
        if (DB.pendingIssues[_order]) { send(res, 200, { ok: true, order: _order, dedup: true }); return; }
        // G1/G2 开闸前置（必改2）：有 target（owner_id 或 phone 反查）才判归属并走 JWT+canWriteUser；
        // ⑧=1 且完全无 target ⇒ 403 owner_required 拒写，不再落空 owner 行（原仅打匿名 SKIP 观测头后仍写 owner_id:''）。
        if (READ_TOKEN_REQUIRED) {
          var _claimTarget = String(cb.owner_id || '').trim();
          if (!_claimTarget) {
            var _cph = String(cb.phone || '').replace(/[\s\-()]/g, '');
            if (_cph) Object.keys(DB.users || {}).forEach(function (k) {
              var _rp = (DB.users[k] && DB.users[k].phone || '').toString().replace(/[\s\-()]/g, '');
              if (_rp && _rp === _cph) _claimTarget = k;
            });
          }
          if (_claimTarget) {
            var _tok = clientJwtFromReq(req);
            if (!(await verifyUserSession(req, true))) { send(res, 401, { ok:0, err:'auth required' }); return; }
            var _sub = decodeJwtSub(_tok);
            if (!canWriteUser(_sub, _claimTarget)) { send(res, 403, { ok:0, err:'forbidden' }); return; }
            if (_sub !== _claimTarget) pUpsert('advisor_write_audit', _sub + '>' + _claimTarget + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8), { sub: _sub, target: _claimTarget, endpoint: '/api/payment/claim', at: Date.now() });
          } else {
            // G1/G2 开闸前置（必改2）：完全无归属的匿名挂账在⑧=1时确定性拒写，避免落 owner_id:'' 空归属行。
            send(res, 403, { ok: 0, err: 'owner_required' });
            return;
          }
        }
        var _paidAt = Date.now();   // 服务端生成，不信任客户端时间
        // 批次4A（收费达标闭环）：金额口径 D 先行 + A 底座 —— 仅追加字段，既有字段语义/dedup/B2 守卫一律不动。
        // amount 只接受有限且 >0 的数字，NaN/Infinity/负值/字符串伪值一律规整为 0（防伪造）；currency 截长 ≤8；kind 白名单二值，未知/缺省一律 claim。
        var _amountNum = Number(cb.amount);
        var _amount = (Number.isFinite(_amountNum) && _amountNum > 0) ? _amountNum : 0;
        var _currency = String(cb.currency || 'CNY').trim().slice(0, 8);
        var _kind = (String(cb.kind || '').trim() === 'qualify') ? 'qualify' : 'claim';
        var _row = {
          order: _order,
          phone: String(cb.phone || '').trim(),
          owner_id: _claimTarget || String(cb.owner_id || '').trim(),
          product: String(cb.product || '').trim(),
          product_name: String(cb.product_name || '').trim(),
          paidAt: _paidAt,
          status: 'pending',
          fulfilledAt: 0,
          fulfillCode: '',
          created_at: _paidAt,
          amount: _amount,
          currency: _currency,
          kind: _kind,
          reviewStatus: ''
        };
        DB.pendingIssues[_order] = _row;
        pUpsert('pending_issues', _order, _row);
        send(res, 200, { ok: true, order: _order }); return;
      }
      // P0-A1：发码后按 order 销账（幂等；仅置状态字段，不内联发码/通知 —— 主理人方案 B，relay 零业务规则）
      if (url === '/api/payment/fulfill') {
        var fb = body || {};
        var _fOrder = String(fb.order || '').trim();
        if (!_fOrder) { send(res, 400, { ok: 0, err: 'order required' }); return; }
        DB.pendingIssues = DB.pendingIssues || {};
        var _fRow = DB.pendingIssues[_fOrder];
        if (!_fRow) { send(res, 404, { ok: 0, err: 'pending issue not found' }); return; }
        if (_fRow.status === 'fulfilled') { send(res, 200, { ok: true, order: _fOrder, dedup: true }); return; }
        // G1/G2 开闸前置（必改2）：按 order 查 owner_id 判归属并走 JWT+canWriteUser；
        // ⑧=1 且历史挂账单 owner_id 为空 ⇒ 403 owner_required 拒写，不再置 status='fulfilled'（原仅打匿名 SKIP 观测头）。
        if (READ_TOKEN_REQUIRED) {
          var _fulfillTarget = String(_fRow.owner_id || '').trim();
          if (_fulfillTarget) {
            var _tok = clientJwtFromReq(req);
            if (!(await verifyUserSession(req, true))) { send(res, 401, { ok:0, err:'auth required' }); return; }
            var _sub = decodeJwtSub(_tok);
            if (!canWriteUser(_sub, _fulfillTarget)) { send(res, 403, { ok:0, err:'forbidden' }); return; }
            if (_sub !== _fulfillTarget) pUpsert('advisor_write_audit', _sub + '>' + _fulfillTarget + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8), { sub: _sub, target: _fulfillTarget, endpoint: '/api/payment/fulfill', at: Date.now() });
          } else {
            // G1/G2 开闸前置（必改2）：完全无归属的历史挂账单在⑧=1时确定性拒写，避免匿名销账。
            send(res, 403, { ok: 0, err: 'owner_required' });
            return;
          }
        }
        _fRow.status = 'fulfilled';
        _fRow.fulfilledAt = Date.now();
        _fRow.fulfillCode = String(fb.code || '').trim();
        // 批次4A：可选审核写回。仅当请求体显式带合法 reviewStatus 时才写这三字段，老 fulfill 调用零影响。
        // rejected 不写 confirmedAt（保持 0 或原值）；confirmedAmount 同样只接受有限且 >0 的数字，否则 0。
        var _reviewStatus = String(fb.reviewStatus || '').trim();
        if (_reviewStatus === 'confirmed' || _reviewStatus === 'rejected') {
          _fRow.reviewStatus = _reviewStatus;
          var _confirmedAmountNum = Number(fb.confirmedAmount);
          _fRow.confirmedAmount = (Number.isFinite(_confirmedAmountNum) && _confirmedAmountNum > 0) ? _confirmedAmountNum : 0;
          if (_reviewStatus === 'confirmed') _fRow.confirmedAt = Date.now();
        }
        pUpsert('pending_issues', _fOrder, _fRow);
        send(res, 200, { ok: true, order: _fOrder }); return;
      }
      if (url === '/api/productcode/redeem') {
        var b = body || {};
        var _ref = (typeof b.ref === 'string' && b.ref.length > 0 && b.ref.length <= 128) ? b.ref : '';
        var uid = b.uid || '';
        if (!uid) { send(res, 400, { ok: 0, matched: false, reason: 'nouid', usedCount: 0 }); return; }
        var _prov = ['order','phone','code','kind'].filter(function(k){ return b[k] != null && b[k] !== ''; });
        if (_prov.length < 2) { send(res, 400, { ok: 0, matched: false, reason: 'badreq', usedCount: 0 }); return; }
        // B2：_target = b.uid（body 声明的使用人）。ref 前缀白名单豁免 visit:/gift:/act:/meeting:
        // —— 一律保留 body.uid、不强制 sub 覆盖；顾问 visit 核销 sub=顾问、b.uid=客户，靠 canWriteUser
        // 的 bound_advisor_id 匹配放行（取证4 §5.4：强制覆盖会把 assigned_uid/bound_uid/幂等键/uid_hash 错记成顾问 id）。
        if (READ_TOKEN_REQUIRED) {
          var _tok = clientJwtFromReq(req);
          if (!(await verifyUserSession(req, true))) { send(res, 401, { ok:0, err:'auth required' }); return; }
          var _sub = decodeJwtSub(_tok);
          var _target = uid;
          if (!canWriteUser(_sub, _target)) { send(res, 403, { ok:0, err:'forbidden' }); return; }
          if (_sub !== _target) pUpsert('advisor_write_audit', _sub + '>' + _target + '::' + Date.now() + '::' + Math.random().toString(36).slice(2, 8), { sub: _sub, target: _target, endpoint: '/api/productcode/redeem', at: Date.now() });
        }
        var _rows = Object.keys(DB.productcodes || {}).map(function(k){ return DB.productcodes[k]; })
          .concat(Object.keys(DB.rolecodes || {}).map(function(k){ return DB.rolecodes[k]; })); // ③-P2-4 合并 rolecodes 查询
        var _m = _rows.find(function(r){ return _prov.every(function(k){ return (r[k]||'') === b[k]; }); });
        if (!_m) { send(res, 404, { ok: 1, matched: false, reason: 'notfound', usedCount: 0 }); return; }
        var _mColl = (_m.kind === 'role') ? 'rolecodes' : 'productcodes'; // ③-P2-4 写回正确集合
        var _now = Date.now();
        var _vf = Number(_m.valid_from) || 0, _vt = Number(_m.valid_until) || 0;
        var _max = Number(_m.max_uses) || 0, _used = Number(_m.used_count) || 0;
        // ref 幂等：命中直接返回首次成功结果（优先于状态/有效期/次数检查，重放不受后续状态变化二次拒绝）
        if (_ref && _m.refs && Object.prototype.hasOwnProperty.call(_m.refs, _ref)) {
          var _saved = _m.refs[_ref];
          send(res, 200, { ok:1, matched:true, reason:'ok', usedCount:_saved, idempotent:true,
            resolved:{ order:_m.order, phone:_m.phone, code:_m.code, product:_m.product, kind:_m.kind||'product',
              product_name:_m.product_name||'', role:_m.role||'', status:_m.status||'active', usedCount:_saved, maxUses:_max } });
          return;
        }
        if (_m.status && _m.status !== 'active') { send(res, 200, { ok:1, matched:false, reason:'revoked', usedCount:_used }); return; }
        if (_vf && _now < _vf) { send(res, 200, { ok:1, matched:false, reason:'notyet', usedCount:_used }); return; }
        if (_vt && _now > _vt) { send(res, 200, { ok:1, matched:false, reason:'expired', usedCount:_used }); return; }
        if (_max > 0 && _used >= _max) { send(res, 200, { ok:1, matched:false, reason:'used', usedCount:_used }); return; }
        _m.used_count = _used + 1;
        // ③-P2-4：直核/自核时把核销人记为归属使用人（转移已绑定的保持既有值优先）
        if (!_m.assigned_uid) _m.assigned_uid = uid;
        var _nu = _m.used_count;
        // —— D2 自动派发（方案 B 薄切片）：仅当被核销码带 dispatch_visit12 标记、且幂等未发过，才派一张独立 12 次码 ——
        var _dispatched = false, _dispatchIdempotent = false, _newCode = null;
        if (_m.dispatch_visit12 === true) {
          // §4.0 全局幂等锚：event_id = 'redeem:'+code+'::'+order+'::'+usedCount
          var _evId = 'redeem:' + (_m.code || b.code) + '::' + (b.order || '') + '::' + _nu;
          if (!_m.dispatch_event_ids || !_m.dispatch_event_ids[_evId]) {
            // 订阅者侧二次幂等：同 order + kind==='phone' 已存在则跳过
            var _dup = Object.keys(DB.productcodes || {}).map(function (k) { return DB.productcodes[k]; })
              .find(function (r) { return (r.order || '') === (b.order || '') && (r.kind || 'product') === 'phone'; });
            if (_dup) {
              _dispatchIdempotent = true;
            } else {
              var _nc = genCode16();
              var _nrow = {
                code: _nc, order: b.order || '', phone: b.phone || '', kind: 'phone',
                max_uses: 12, used_count: 0, status: 'active',
                valid_from: Date.now(), valid_until: Date.now() + 365 * 86400000,
                bound_uid: uid, product_name: '12次巡访', advisor: (_m.advisor || ''),
                dispatch_visit12: false, created_at: Date.now()
              };
              issueCode(_nrow);
              _m.dispatch_event_ids = _m.dispatch_event_ids || {};
              _m.dispatch_event_ids[_evId] = _nc;
              _dispatched = true; _newCode = _nc;
            }
          }
        }
        if (_ref) { _m.refs = _m.refs || {}; _m.refs[_ref] = _nu; }
        var _at = Date.now();
        var _rk = (_m.code || b.code) + '::' + _at + '::' + uid;
        var _uh = String(uid).split('').reduce(function(a,c){a=((a<<5)-a+c.charCodeAt(0))|0;return a;},0).toString(36);
        var _log = { code:(_m.code||b.code), uid_hash:_uh, at:_at, order:b.order||'', phone:b.phone||'', kind:b.kind||(_m.kind||'product'), usedCountAfter:_nu, ref:_ref };
        pUpsert('redeems', _rk, _log);
        pUpsert(_mColl, _m.code, _m);
        send(res, 200, { ok:1, matched:true, reason:'ok', usedCount:_nu,
          dispatched:_dispatched, idempotent:(_dispatched ? false : _dispatchIdempotent), dispatchedCode:(_newCode||''),
          resolved:{ order:_m.order, phone:_m.phone, code:_m.code, product:_m.product, kind:_m.kind||'product',
            product_name:_m.product_name||'', role:_m.role||'', status:_m.status||'active', usedCount:_nu, maxUses:_max } });
        return;
      }
      // —— 裁决③：购买人≠使用人 独立进程（与 redeem 解耦，仅迁移可核销 phone 字段）——
      if (url === '/api/code/transfer') {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var t = body || {};
        var _kind = t.kind === 'role' ? 'role' : 'product';
        var _store = codeStore(_kind);
        var _code = t.code || '';
        if (!_code || !t.purchaser_uid) { send(res, 400, { ok: 0, err: 'code and purchaser_uid required' }); return; }
        var _row = _store[_code];
        if (!_row) { send(res, 404, { ok: 0, err: 'code not found' }); return; }
        var _sts = _row.transfer_status || 'none';
        if (_sts === 'pending_confirm') { send(res, 409, { ok: 0, err: 'transfer already pending_confirm' }); return; }
        if (_sts === 'confirmed') { send(res, 409, { ok: 0, err: 'already transferred; revoke first' }); return; }
        if (!_row.transfer_original_phone) _row.transfer_original_phone = _row.phone || '';
        _row.purchaser_uid = t.purchaser_uid;
        _row.transfer_status = 'pending_confirm';
        var _tid = genCode16();
        var _rec = {
          id: _tid, code: _code, kind: _kind, purchaser_uid: t.purchaser_uid,
          original_phone: _row.transfer_original_phone, new_phone: (t.new_user_contact && t.new_user_contact.phone) || '',
          new_user_contact: t.new_user_contact || {}, status: 'pending_confirm',
          assigned_uid: '', created_at: Date.now(), confirmed_at: 0, revoked_at: 0, appeal_at: 0,
          history: [{ at: Date.now(), from: _sts, to: 'pending_confirm', by: 'purchaser', note: 'initiated' }]
        };
        DB.transfers = DB.transfers || {};
        DB.transfers[_tid] = _rec;
        pUpsert('transfers', _tid, _rec);
        pUpsert(codeCollectionName(_kind), _code, _row);
        var _nIn = notify_send('inapp', { owner_id: t.purchaser_uid, title: '产品码转移申请', body: '您发起将 ' + _code + ' 转移给 ' + ((t.new_user_contact && t.new_user_contact.phone) || '新使用人') + '，请确认。', dedup_key: 'transfer:' + _tid });
        var _nEm = notify_send('email', { owner_id: t.purchaser_uid, to: t.purchaser_email || '', subject: '询祐阁·产品码转移申请确认', body: '您发起将产品码 ' + _code + ' 转移给新使用人，请于站内确认。', transfer_id: _tid });
        send(res, 200, { ok: 1, transfer_id: _tid, status: 'pending_confirm', inapp: _nIn.ok, email_queued: !!_nEm.queued }); return;
      }
      if (url === '/api/code/transfer/confirm') {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var c = body || {};
        var _tid2 = c.transfer_id || '';
        if (!_tid2 || !DB.transfers || !DB.transfers[_tid2]) { send(res, 404, { ok: 0, err: 'transfer not found' }); return; }
        var _tr = DB.transfers[_tid2];
        if (_tr.status !== 'pending_confirm') { send(res, 409, { ok: 0, err: 'transfer not in pending_confirm' }); return; }
        if (c.purchaser_uid && c.purchaser_uid !== _tr.purchaser_uid) { send(res, 403, { ok: 0, err: 'purchaser mismatch' }); return; }
        var _info = c.new_user_info || {};
        var _rn = (_info.real_name || '').trim();
        var _ph = (_info.phone || '').trim();
        if (!_rn) { send(res, 400, { ok: 0, err: 'real_name required' }); return; }
        if (!/^1[3-9]\d{9}$/.test(_ph)) { send(res, 400, { ok: 0, err: 'invalid phone' }); return; }
        var _sto = codeStore(_tr.kind);
        var _r2 = _sto[_tr.code];
        if (!_r2) { send(res, 404, { ok: 0, err: 'code missing' }); return; }
        // 绑定：将可核销 phone 迁移至新使用人（redeem 仍按 phone/code/kind 匹配，保持 §7 解耦）
        _r2.phone = _ph;
        _r2.assigned_uid = _ph;
        _r2.transfer_status = 'confirmed';
        _tr.status = 'confirmed';
        _tr.assigned_uid = _ph;
        _tr.new_user_info = { real_name: _rn, phone: _ph };
        _tr.confirmed_at = Date.now();
        _tr.history.push({ at: Date.now(), from: 'pending_confirm', to: 'confirmed', by: 'purchaser', note: 'confirmed new user ' + _rn });
        pUpsert(codeCollectionName(_tr.kind), _tr.code, _r2);
        pUpsert('transfers', _tid2, _tr);
        var _cIn = notify_send('inapp', { owner_id: _tr.purchaser_uid, title: '转移已确认', body: '产品码 ' + _tr.code + ' 已绑定至 ' + _rn + ' (' + _ph + ')。', dedup_key: 'transfer-confirm:' + _tid2 });
        var _cEmP = notify_send('email', { owner_id: _tr.purchaser_uid, to: c.purchaser_email || '', subject: '询祐阁·转移已确认', body: '产品码 ' + _tr.code + ' 已成功绑定至新使用人 ' + _rn + '。', transfer_id: _tid2 });
        var _cEmN = _info.email ? notify_send('email', { owner_id: _ph, to: _info.email, subject: '询祐阁·您已被指定为产品码使用人', body: '产品码 ' + _tr.code + ' 已由购买人指定由您使用。', transfer_id: _tid2 }) : { queued: false };
        send(res, 200, { ok: 1, status: 'confirmed', assigned_uid: _ph, inapp: _cIn.ok, email_queued: !!_cEmP.queued }); return;
      }
      if (url === '/api/code/transfer/revoke') {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var r = body || {};
        var _tid3 = r.transfer_id || '';
        if (!_tid3 || !DB.transfers || !DB.transfers[_tid3]) { send(res, 404, { ok: 0, err: 'transfer not found' }); return; }
        var _trr = DB.transfers[_tid3];
        if (_trr.status !== 'confirmed') { send(res, 409, { ok: 0, err: 'only confirmed transfer can be revoked' }); return; }
        if (Date.now() - (_trr.confirmed_at || 0) > 24 * 3600 * 1000) { send(res, 403, { ok: 0, err: 'exceeded 24h; submit appeal for admin' }); return; }
        var _st = codeStore(_trr.kind);
        var _rr = _st[_trr.code];
        if (_rr) {
          _rr.phone = _trr.original_phone || _rr.phone;
          _rr.assigned_uid = _rr.purchaser_uid || '';
          _rr.transfer_status = 'none';
          pUpsert(codeCollectionName(_trr.kind), _trr.code, _rr);
        }
        _trr.status = 'revoked';
        _trr.revoked_at = Date.now();
        _trr.history.push({ at: Date.now(), from: 'confirmed', to: 'revoked', by: 'purchaser', note: 'self-revoked within 24h' });
        pUpsert('transfers', _tid3, _trr);
        var _rvIn = notify_send('inapp', { owner_id: _trr.purchaser_uid, title: '转移已撤销', body: '产品码 ' + _trr.code + ' 已退回至您名下。', dedup_key: 'transfer-revoke:' + _tid3 });
        send(res, 200, { ok: 1, status: 'revoked', inapp: _rvIn.ok }); return;
      }
      // —— ③-P2-3 申诉路由（相位1 relay-only；挂既有 DB.transfers，零通知、零新 collection）——
      if (url === '/api/code/transfer/appeal') {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var ap = body || {};
        var _tidA = ap.transfer_id || '';
        if (!_tidA || !DB.transfers || !DB.transfers[_tidA]) { send(res, 404, { ok: 0, err: 'transfer not found' }); return; }
        var _trA = DB.transfers[_tidA];
        if (_trA.status !== 'confirmed') { send(res, 409, { ok: 0, err: 'only confirmed transfer can be appealed' }); return; }
        if (Date.now() - (_trA.confirmed_at || 0) <= 24 * 3600 * 1000) { send(res, 400, { ok: 0, err: 'within 24h; self-revoke available' }); return; }
        var _uidA = ap.uid || '';
        if (_uidA !== _trA.purchaser_uid && _uidA !== _trA.assigned_uid) { send(res, 403, { ok: 0, err: 'uid mismatch' }); return; }
        if (_trA.appeal_status === 'pending') { send(res, 409, { ok: 0, err: 'appeal already pending' }); return; }
        _trA.appeal_at = Date.now();
        _trA.appeal_reason = String(ap.reason || '');
        _trA.appeal_status = 'pending';
        _trA.appeal_by = _uidA;
        if (!_trA.history) _trA.history = [];
        _trA.history.push({ at: Date.now(), from: 'confirmed', to: 'appeal_pending', by: 'user', note: String(ap.reason || '') });
        pUpsert('transfers', _tidA, _trA);
        send(res, 200, { ok: 1, transfer_id: _tidA, status: 'appeal_pending', appeal_at: _trA.appeal_at }); return;
      }
      if (url === '/api/code/transfer/appeal/resolve') {
        verifyUserSession(req).then(function(ok){
          if (!ok) { send(res, 401, { err: 'unauthorized' }); return; }  // B-path user-session auth: invalid/missing token -> 401 (see verifyUserSession).
        var ar = body || {};
        var _tidR = ar.transfer_id || '';
        if (!_tidR || !DB.transfers || !DB.transfers[_tidR]) { send(res, 404, { ok: 0, err: 'transfer not found' }); return; }
        var _trR = DB.transfers[_tidR];
        if (_trR.appeal_status !== 'pending') { send(res, 409, { ok: 0, err: 'no pending appeal' }); return; }
        var _dec = ar.decision;
        if (_dec !== 'approve' && _dec !== 'reject') { send(res, 400, { ok: 0, err: 'invalid decision' }); return; }
        _trR.appeal_status = _dec === 'approve' ? 'approved' : 'rejected';
        _trR.appeal_resolved_at = Date.now();
        _trR.appeal_by_admin = String(ar.admin || '');
        if (!_trR.history) _trR.history = [];
        _trR.history.push({ at: Date.now(), from: 'appeal_pending', to: _trR.appeal_status, by: 'admin', note: String(ar.admin || '') });
        if (_dec === 'approve') {
          var _stR = codeStore(_trR.kind);
          var _rrR = _stR[_trR.code];
          if (_rrR) {
            _rrR.phone = _trR.original_phone || _rrR.phone;
            _rrR.assigned_uid = _rrR.purchaser_uid || '';
            _rrR.transfer_status = 'none';
            pUpsert(codeCollectionName(_trR.kind), _trR.code, _rrR);
          }
          _trR.status = 'revoked';
          _trR.revoked_at = Date.now();
        }
        pUpsert('transfers', _tidR, _trR);
        send(res, 200, { ok: 1, transfer_id: _tidR, status: _trR.status, decision: _dec, appeal_status: _trR.appeal_status }); return;
        }).catch(function(){ send(res, 500, { err: 'auth check failed' }); });
        return;
      }
      // 裁决④ Agent Mail 旁路：自动化发信成功后回写队列状态（沿用 checkNotifyAuth 入向鉴权）
      if (url === '/api/email_queue/sent') {
        if (!checkNotifyAuth(req)) { send(res, 401, { err: 'unauthorized' }); return; }
        var _s = body || {};
        var _qid = _s.id || '';
        if (!_qid || !DB.email_queue || !DB.email_queue[_qid]) { send(res, 404, { err: 'no such email' }); return; }
        DB.email_queue[_qid].status = 'sent';
        DB.email_queue[_qid].sent_at = Date.now();
        pUpsert('email_queue', _qid, DB.email_queue[_qid]);
        send(res, 200, { ok: 1, id: _qid, status: 'sent' }); return;
      }
      // ③-P2-1 失败回写：Agent Mail 旁路自动化发送失败时调用，累加重试计数；超 max_attempts 转 failed 并告警
      if (url === '/api/email_queue/fail') {
        if (!checkNotifyAuth(req)) { send(res, 401, { err: 'unauthorized' }); return; }
        var _f = body || {}; var _fid = _f.id || '';
        if (!_fid || !DB.email_queue || !DB.email_queue[_fid]) { send(res, 404, { err: 'no such email' }); return; }
        var _it = DB.email_queue[_fid];
        if (_it.status === 'sent') { send(res, 200, { ok: 0, ignored: true, status: 'sent' }); return; }
        _it.attempts = Number(_it.attempts || 0) + 1;
        _it.last_error = String(_f.error || '');
        if (_it.attempts >= Number(_it.max_attempts || EMAIL_MAX_ATTEMPTS)) {
          _it.status = 'failed'; _it.failed_at = Date.now();
          notify_send('inapp', { owner_id: _it.owner_id, title: '邮件发送失败', body: '队列项 ' + _fid + ' 重试 ' + _it.attempts + ' 次仍失败，请检查收件配置。', dedup_key: 'email-fail:' + _fid });
        } else {
          _it.status = 'pending'; // 保持 pending，供 Agent Mail 下次轮询重试
        }
        pUpsert('email_queue', _fid, _it);
        send(res, 200, { ok: 1, attempts: _it.attempts, status: _it.status }); return;
      }
      if (url === '/api/notification/read') {
        if (!hasNotifySecretAuth(req) && !(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var rb2 = body || {}; var rid = rb2.id;
        if (!rid || !DB.notifications || !DB.notifications[rid]) { send(res, 404, { err: 'no such notification' }); return; }
        if (rb2.owner_id && DB.notifications[rid].owner_id !== rb2.owner_id) { send(res, 403, { err: 'forbidden' }); return; }
        DB.notifications[rid].read = true;
        pUpsert('notifications', rid, DB.notifications[rid]);
        send(res, 200, { ok: 1 }); return;
      }
      if (url === '/api/override') {
        if (!(await verifyUserSession(req, true))) { send(res, 401, { err: 'unauthorized' }); return; }
        var mod = body && body.module; if (!mod) { send(res, 400, { err: 'module required' }); return; }
        var now = Date.now(); var aop = (body && body.operator) || ''; var act = (body && body.action) || 'upsert';
        var aIdx = (DB.overrides || []).findIndex(function(o){return o.module === mod;});
        var cur = aIdx >= 0 ? DB.overrides[aIdx] : null;
        function _pushHist(action, content, version){ DB.overrideHist.push({ id: 'h' + now + '_' + Math.random().toString(36).slice(2,7), module: mod, content: content, version: version, action: action, operator: aop, updated_at: now }); }
        function _persistOv(){ pUpsert('overrides', mod, (DB.overrides||[]).filter(function(o){return o.module===mod;})[0] || null); var last=(DB.overrideHist||[]).slice(-1)[0]; if(last) pUpsert('override_hist', last.id, last); }
        if (act === 'upsert') {
          var uver = (cur && cur.version ? Number(cur.version) : 0) + 1;
          if (cur) _pushHist('update', cur.content, cur.version);
          DB.overrides = (DB.overrides || []).filter(function(o){return o.module !== mod;});
          DB.overrides.push({ module: mod, content: (body && body.content), version: uver, operator: aop, updated_at: now, deleted: false });
          _persistOv(); send(res, 200, { ok: 1, ver: uver }); return;
        } else if (act === 'rollback') {
          var hid = body && body.hid; var h = (DB.overrideHist || []).filter(function(x){return x.module === mod && x.id === hid;})[0];
          if (!h) { send(res, 404, { err: 'no such history' }); return; }
          var rver = (cur && cur.version ? Number(cur.version) : 0) + 1;
          if (cur) _pushHist('rollback', cur.content, cur.version);
          DB.overrides = (DB.overrides || []).filter(function(o){return o.module !== mod;});
          DB.overrides.push({ module: mod, content: h.content, version: rver, operator: aop, updated_at: now, deleted: false });
          _persistOv(); send(res, 200, { ok: 1, ver: rver }); return;
        } else if (act === 'reset') {
          if (cur) _pushHist('reset', cur.content, cur.version);
          DB.overrides = (DB.overrides || []).filter(function(o){return o.module !== mod;});
          DB.overrides.push({ module: mod, content: null, version: (cur && cur.version ? Number(cur.version) : 0) + 1, operator: aop, updated_at: now, deleted: true });
          _persistOv(); send(res, 200, { ok: 1 }); return;
        }
        send(res, 400, { err: 'unknown action' }); return;
      }
      m = url.match(/^\/api\/book\/([^/]+)$/);
      if (m) { DB.books[m[1]] = DB.books[m[1]] || {}; merge(DB.books[m[1]], body); pUpsert('books', m[1], DB.books[m[1]]); send(res, 200, { ok: 1 }); return; }
      m = url.match(/^\/api\/book-status\/([^/]+)$/);
      if (m) {
        if (DB.books[m[1]]) { DB.books[m[1]].status = body.status || DB.books[m[1]].status; pUpsert('books', m[1], DB.books[m[1]]); send(res, 200, { ok: 1 }); }
        else { send(res, 404, { err: 'no such book' }); }
        return;
      }
      if (url === '/api/ai') {
        (async function () {
          var _tok = clientJwtFromReq(req);
          if (!_tok) { send(res, 401, { ok: 0, err: 'unauthorized: missing x-fhes-user-token' }); return; }
          var _authed = await verifyUserSession(req);
          if (!_authed) { send(res, 401, { ok: 0, err: 'unauthorized: invalid session' }); return; }
          const KEY = LLM_KEY || '';
          if (!KEY) { send(res, 200, { unavailable: true, text: 'AI 服务暂未配置' }); return; }
          const llmUrl = LLM_URL || 'https://api.openai.com/v1/chat/completions';
          const llmModel = LLM_MODEL || 'gpt-4o-mini';
          const messages = Array.isArray(body.history) ? body.history.slice(-12) : [];
          messages.push({ role: 'user', content: String(body.text || '') });
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), 20000);
          fetch(llmUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY },
            body: JSON.stringify({ model: llmModel, messages: messages, temperature: 0.7, max_tokens: 600 }),
            signal: ac.signal
          }).then(r => r.json()).then(j => {
            clearTimeout(timer);
            const txt = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
            if (txt) send(res, 200, { text: String(txt) });
            else send(res, 200, { unavailable: true, text: 'AI 返回为空' });
          }).catch(() => { clearTimeout(timer); send(res, 200, { unavailable: true, text: 'AI 调用失败' }); });
          return;
        })();
        return;
      }
      // —— G9-B：跨云代理端点 /api/client-ai ——
      // 与 /api/ai 同构：clientJwtFromReq + verifyUserSession（D-K 守卫）后复用同一 LLM 调用逻辑。
      // 差异仅在路由名：客户端 6QA9X 经 _relayUrl(sharecode) 跨云调用本端点，不破「客户端不直接写云」铁律。
      if (url === '/api/client-ai') {
        (async function () {
          var _tok = clientJwtFromReq(req);
          if (!_tok) { send(res, 401, { ok: 0, err: 'unauthorized: missing x-fhes-user-token' }); return; }
          var _authed = await verifyUserSession(req, true);
          if (!_authed) { send(res, 401, { ok: 0, err: 'unauthorized: invalid session' }); return; }
          const KEY = LLM_KEY || '';
          if (!KEY) { send(res, 200, { unavailable: true, text: 'AI 服务暂未配置' }); return; }
          const llmUrl = LLM_URL || 'https://api.openai.com/v1/chat/completions';
          const llmModel = LLM_MODEL || 'gpt-4o-mini';
          const messages = Array.isArray(body.history) ? body.history.slice(-12) : [];
          messages.push({ role: 'user', content: String(body.text || '') });
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), 20000);
          /* data-agent:p0:v1 只读工具白名单：仅工具声明透传，执行仍在代码侧 */
          const AGENT_TOOL_ALLOW = ['get_path_progress','get_unlock_state','get_gate_detail','get_signal_state','check_gate_g1g4'];
          const agentTools = Array.isArray(body.tools) ? body.tools.filter(t => t && AGENT_TOOL_ALLOW.indexOf(t.name) >= 0) : [];
          const llmBody = { model: llmModel, messages: messages, temperature: 0.7, max_tokens: 600 };
          if (agentTools.length) { llmBody.tools = agentTools; llmBody.tool_choice = 'auto'; }
          fetch(llmUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + KEY },
            body: JSON.stringify(llmBody),
            signal: ac.signal
          }).then(r => r.json()).then(j => {
            clearTimeout(timer);
            const msg = j && j.choices && j.choices[0] && j.choices[0].message;
            const txt = msg && msg.content;
            const tc = (msg && Array.isArray(msg.tool_calls) && msg.tool_calls.length) ? msg.tool_calls.map(c => ({ id:c.id, name:(c.function&&c.function.name)||'', args:(c.function&&c.function.arguments)||'{}' })) : [];
            if (tc.length) send(res, 200, { tool_calls: tc, text: String(txt||'') });
            else if (txt) send(res, 200, { text: String(txt) });
            else send(res, 200, { unavailable: true, text: 'AI 返回为空' });
          }).catch(() => { clearTimeout(timer); send(res, 200, { unavailable: true, text: 'AI 调用失败' }); });
          return;
        })();
        return;
      }
      // —— W3 新云服务端辅助建号 /api/w3/enroll ——
      // anon publishableKey 读 profiles 真值（authenticated 无 SELECT 策略）+ client-JWT 代理写；
      // 读真值后再决定是否写，既不破 RLS 写断链，又杜绝 senior/admin 被降级为 consultant。
      // 鉴权口径（2026-11-28 线上实证修正）：sharecode 由网关层强制校验并在转发时剥离，
      // Node 层 req.url 不含 sharecode，故端点内不得二次校验 sharecode（否则恒自锁 403）。
      // 真实身份鉴权靠 x-fhes-user-token → 新云 /user/me 验会话 + decodeJwtSub === body.uid。
      if (url === '/api/w3/enroll') {
        var _wtok = clientJwtFromReq(req);
        if (!_wtok) { send(res, 401, { ok: 0, err: 'unauthorized: missing x-fhes-user-token' }); return; }
        if (!(await w3VerifySession(_wtok))) { send(res, 401, { ok: 0, err: 'unauthorized: invalid session' }); return; }
        var _sub = decodeJwtSub(_wtok);
        var _wuid = String((body && body.uid) || '');
        // 令牌 sub 必须与请求 uid 一致（String 比较容错数字/字符串），杜绝冒写他人 uid。
        if (!_sub || String(_sub) !== _wuid) { send(res, 403, { ok: 0, err: 'forbidden: uid mismatch' }); return; }
        var _wcode = String(_wuid).slice(0, 6).toUpperCase();
        if (String((body && body.code) || '') !== _wcode) { send(res, 400, { ok: 0, err: 'invalid code' }); return; }
        // 读真值必须传 null（anon）：W3 authenticated 无 SELECT 策略，带 JWT 读会得到 []。
        var _wread = await w3CloudReq('profiles?id=eq.' + encodeURIComponent(_wuid), 'GET', undefined, null);
        if (!_wread.ok) { send(res, 200, { ok: 0, err: 'profiles read failed: ' + String(_wread.text || '').slice(0, 300), status: _wread.status }); return; }
        var _wrows = []; try { _wrows = JSON.parse(_wread.text); } catch (e) { _wrows = []; }
        var _wexisting = (Array.isArray(_wrows) && _wrows.length) ? _wrows[0] : null;
        if (_wexisting && _wexisting.role && _wexisting.role !== 'consultant') { send(res, 200, { ok: 1, written: false, role: _wexisting.role, note: 'role preserved' }); return; }
        if (_wexisting && _wexisting.role === 'consultant') { send(res, 200, { ok: 1, written: false, role: 'consultant', note: 'already enrolled' }); return; }
        var _wwrite = await w3CloudReq('profiles', 'POST', { id: _wuid, role: 'consultant', consultant_code: _wcode, phone: String((body && body.phone) || '') }, _wtok);
        if (!_wwrite.ok) { send(res, 200, { ok: 0, err: 'profiles write failed: ' + String(_wwrite.text || '').slice(0, 300), status: _wwrite.status }); return; }
        send(res, 200, { ok: 1, written: true, role: 'consultant', uid: _wuid, via: 'relay-proxy' });
        return;
      }
      // —— ② 档2：fid_* 归户端点族（P2-S1 · client-JWT 代理写，见 V1.1 底稿 §2 决策 B）——
      // 旧口径为 anon-open；现改为：relay 先 verifyUserSession 校验客户端 JWT → 以该 JWT 作 Authorization 代理写云 fhes_fid_* 独立表
      // （RLS auth.uid()=真实用户）→ 本地 SQLite 仍为主源（N1 替代方案）。云表由 P2-S2 创建，S1 阶段代理写失败优雅降级。
      if (url.indexOf('/api/fid/') === 0) {
        (async function () {
          var uid = null, tok = clientJwtFromReq(req);
          if (!CLOUD_ENABLED && process.env.RELAY_FID_DEV_UID) {
            // 仅本地单测：云关闭 + 显式 dev uid 时跳过 /user/me 真实校验（生产云开启，此分支惰性）；P2-S1 验证专用
            uid = process.env.RELAY_FID_DEV_UID;
          } else {
            if (!tok) { send(res, 401, { ok: 0, err: 'unauthorized: missing x-fhes-user-token' }); return; }
            // G1 修复：/api/fid/* 须信任第二朵云（6QA9X 客户端 JWT），与 L3 /api/client-ai(:989) 对称；否则客户端 fid 写代理长期被静默 401+优雅降级吞掉
            var authed = await verifyUserSession(req, true);
            if (!authed) { send(res, 401, { ok: 0, err: 'unauthorized: invalid session' }); return; }
            uid = decodeJwtSub(tok);
            if (!uid) { send(res, 401, { ok: 0, err: 'unauthorized: uid unreadable' }); return; }
          }
          // —— 以下 handler 使用已校验的 uid（不信任前端 ownerUid），tok 用于 client-JWT 代理写 ——
          if (url === '/api/fid/family') {
            var fb = body || {};
            var _fid = fb.fid || ('F' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
            var _fex = DB.fidFamily[_fid] || _fidFindByRef(DB.fidFamily, fb.ref);
            if (_fex) { send(res, 200, { ok: 1, fid: _fex.fid || _fid, idempotent: true }); return; }
            var _frec = { fid: _fid, ownerUid: uid, name: fb.name || '', ref: fb.ref || '', createdAt: Date.now() };
            DB.fidFamily[_fid] = _frec; pUpsert('fid_family', _fid, _frec);
            fidCloudProxy('fhes_fid_registry', _frec, tok);
            fidAuditPush({ action: 'family.create', fid: _fid, ownerUid: uid, ref: fb.ref || '' }, tok);
            send(res, 200, { ok: 1, fid: _fid }); return;
          }
          if (url === '/api/fid/member') {
            var mb = body || {};
            if (!mb.fid || !DB.fidFamily[mb.fid]) { send(res, 400, { ok: 0, err: 'unknown fid' }); return; }
            // G3③ consent 云侧 backstop：撤回成员禁止任何归户写代理（owner 仍可经此端点恢复 GRANTED）
            if (fidMemberWithdrawn(mb.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: caller consent withdrawn' }); fidAuditPush({ action: 'member.denied', fid: mb.fid, reason: 'caller_withdrawn', by: uid }, tok); return; }
            if (!fidAccessibleBy(mb.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: fid not accessible by caller' }); return; }
            if (!mb.uid) { send(res, 400, { ok: 0, err: 'uid required' }); return; }
            var _mk = mb.fid + '::' + mb.uid;
            var _mex = DB.fidMember[_mk] || _fidFindByRef(DB.fidMember, mb.ref);
            if (_mex) {
              // 幂等命中：允许更新 consent 状态（owner 恢复 GRANTED / 撤回 WITHDRAWN）
              if (mb.consent) { _mex.consent = (mb.consent === 'WITHDRAWN' ? 'WITHDRAWN' : 'GRANTED'); DB.fidMember[_mk] = _mex; pUpsert('fid_member', _mk, _mex); }
              send(res, 200, { ok: 1, fid: _mex.fid || mb.fid, mid: _mk, idempotent: true }); return;
            }
            var _mrec = { fid: mb.fid, uid: mb.uid, role: mb.role || 'member', nickname: mb.nickname || '', ref: mb.ref || '', consent: (mb.consent === 'WITHDRAWN' ? 'WITHDRAWN' : 'GRANTED'), createdAt: Date.now() };
            DB.fidMember[_mk] = _mrec; pUpsert('fid_member', _mk, _mrec);
            fidCloudProxy('fhes_fid_member', _mrec, tok);
            fidAuditPush({ action: 'member.create', fid: mb.fid, uid: mb.uid, ref: mb.ref || '', consent: _mrec.consent }, tok);
            send(res, 200, { ok: 1, fid: mb.fid, mid: _mk }); return;
          }
          if (url === '/api/fid/acl') {
            var ab = body || {};
            if (!ab.fid || !DB.fidFamily[ab.fid]) { send(res, 400, { ok: 0, err: 'unknown fid' }); return; }
            if (fidMemberWithdrawn(ab.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: caller consent withdrawn' }); fidAuditPush({ action: 'acl.denied', fid: ab.fid, reason: 'caller_withdrawn', by: uid }, tok); return; }
            if (!fidAccessibleBy(ab.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: fid not accessible by caller' }); return; }
            if (!ab.role || !ab.domain || !ab.action) { send(res, 400, { ok: 0, err: 'role/domain/action required' }); return; }
            var _ak = ab.fid + '::' + ab.role + '::' + ab.domain + '::' + ab.action;
            var _aex = DB.fidAcl[_ak] || _fidFindByRef(DB.fidAcl, ab.ref);
            if (_aex) { send(res, 200, { ok: 1, fid: _aex.fid || ab.fid, key: _ak, idempotent: true }); return; }
            var _arec = { fid: ab.fid, role: ab.role, domain: ab.domain, action: ab.action, allow: ab.allow !== false, ref: ab.ref || '', createdAt: Date.now() };
            DB.fidAcl[_ak] = _arec; pUpsert('fid_acl', _ak, _arec);
            fidCloudProxy('fhes_fid_acl', _arec, tok);
            fidAuditPush({ action: 'acl.set', fid: ab.fid, key: _ak, ref: ab.ref || '' }, tok);
            send(res, 200, { ok: 1, fid: ab.fid, key: _ak }); return;
          }
          if (url === '/api/fid/share') {
            var sb = body || {};
            if (!sb.fid || !DB.fidFamily[sb.fid]) { send(res, 400, { ok: 0, err: 'unknown fid' }); return; }
            if (fidMemberWithdrawn(sb.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: caller consent withdrawn' }); fidAuditPush({ action: 'share.denied', fid: sb.fid, reason: 'caller_withdrawn', by: uid }, tok); return; }
            if (!fidAccessibleBy(sb.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: fid not accessible by caller' }); return; }
            if (!sb.shareCode) { send(res, 400, { ok: 0, err: 'shareCode required' }); return; }
            var _sex = DB.fidShare[sb.shareCode] || _fidFindByRef(DB.fidShare, sb.ref);
            if (_sex) { send(res, 200, { ok: 1, fid: _sex.fid || sb.fid, shareCode: sb.shareCode, idempotent: true }); return; }
            var _srec = { fid: sb.fid, shareCode: sb.shareCode, assignedUid: sb.assignedUid || '', ref: sb.ref || '', createdAt: Date.now() };
            DB.fidShare[sb.shareCode] = _srec; pUpsert('fid_share', sb.shareCode, _srec);
            fidCloudProxy('fhes_fid_share', _srec, tok);
            fidAuditPush({ action: 'share.create', fid: sb.fid, shareCode: sb.shareCode, ref: sb.ref || '' }, tok);
            send(res, 200, { ok: 1, fid: sb.fid, shareCode: sb.shareCode }); return;
          }
          if (url === '/api/fid/visit-link') {
            var vb = body || {};
            if (!vb.visitId) { send(res, 400, { ok: 0, err: 'visitId required' }); return; }
            if (vb.fid && !DB.fidFamily[vb.fid]) { send(res, 400, { ok: 0, err: 'unknown fid' }); return; }
            if (vb.fid && fidMemberWithdrawn(vb.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: caller consent withdrawn' }); fidAuditPush({ action: 'visit_link.denied', fid: vb.fid, reason: 'caller_withdrawn', by: uid }, tok); return; }
            if (vb.fid && !fidAccessibleBy(vb.fid, uid)) { send(res, 403, { ok: 0, err: 'forbidden: fid not accessible by caller' }); return; }
            var _vex = DB.fidVisitLink[vb.visitId] || _fidFindByRef(DB.fidVisitLink, vb.ref);
            if (_vex) { send(res, 200, { ok: 1, visitId: vb.visitId, fid: _vex.fid || vb.fid || '', idempotent: true }); return; }
            var _vrec = { visitId: vb.visitId, fid: vb.fid || '', ref: vb.ref || '', createdAt: Date.now() };
            DB.fidVisitLink[vb.visitId] = _vrec; pUpsert('fid_visit_link', vb.visitId, _vrec);
            fidCloudProxy('fhes_fid_visit_link', _vrec, tok);
            fidAuditPush({ action: 'visit_link.create', visitId: vb.visitId, fid: vb.fid || '', ref: vb.ref || '' }, tok);
            send(res, 200, { ok: 1, visitId: vb.visitId, fid: vb.fid || '' }); return;
          }
          send(res, 404, { err: 'no fid route' });
        })();
        return;
      }
      send(res, 404, { err: 'no route' });
    });
    return;
  }
  if (method === 'GET' && url.indexOf('/api/') !== 0) { serveStatic(req, res, url); return; }
  send(res, 404, { err: 'no route' });
});

// 启动：优先本地 SQLite（主源）；为空时可选从云库一次性迁移；彻底脱离服务令牌依赖
(async function boot() {
  var loaded = false;
  if (sqlStore) {
    try {
      const r = storeLoad();
      if ((r.store && r.store.length) || (r.events && r.events.length)) {
        rebuildFrom(r.store, r.events);
        loaded = true;
        console.log('[boot] sqlite load ok: events=' + (DB.events || []).length + ' store=' + (r.store || []).length);
      } else if (RELAY_MIGRATE_FROM_CLOUD && CLOUD_ENABLED) {
        // 首次迁移：从腾讯云 fhes_relay_store / fhes_relay_events 载入（anon，Route C 仍可用），回写本地 SQLite
        try {
          const cr = await cloudLoadLegacy();
          rebuildFrom(cr.store, cr.events);
          (cr.store || []).forEach(s => storeUpsert(s.collection, s.key, s.data));
          (cr.events || []).forEach(e => storeAppend(e));
          loaded = true;
          console.log('[boot] migrated from cloud -> sqlite: events=' + (cr.events || []).length + ' store=' + (cr.store || []).length);
        } catch (e) { console.error('[boot] cloud migrate failed, start empty:', e.message); }
      }
    } catch (e) { console.error('[boot] sqlite load failed:', e.message); }
  }
  if (!loaded) {
    // JSON 回退：直接读 data.json
    try {
      const f = JSON.parse(fs.readFileSync(FILE, 'utf8'));
      DB = freshDB(); Object.assign(DB, f);
      // ② 档2：兼容旧 data.json（无 fid_* 桶）— 兜底重建，避免 undefined 触发运行期崩溃
      ['fidFamily', 'fidMember', 'fidAcl', 'fidShare', 'fidVisitLink', 'fidAudit'].forEach(function (k) { if (DB[k] == null) DB[k] = {}; });
      ['advisor_of', 'cid_uid_map'].forEach(function (k) { if (DB[k] == null) DB[k] = {}; });
      console.log('[boot] local data.json loaded');
    }
    catch (e) { console.log('[boot] no local data, starting empty'); }
  }
  // ③-P2-2 转移超时自动回滚：扫描 confirmed 且超 AUTO_REVERT_DAYS 的转移，自动退回购买人
  function autoRevertExpiredTransfers(nowMs) {
    if (AUTO_REVERT_DISABLED) return 0;
    var _now = nowMs || Date.now();
    var _cut = _now - AUTO_REVERT_DAYS * 86400000;
    var _n = 0;
    Object.keys(DB.transfers || {}).forEach(function (tid) {
      var _tr = DB.transfers[tid];
      if (!_tr || _tr.status !== 'confirmed') return;
      if ((_tr.confirmed_at || 0) > _cut) return;
      var _st = codeStore(_tr.kind);
      var _rr = _st[_tr.code];
      if (_rr) {
        _rr.phone = _tr.original_phone || _rr.phone;
        _rr.assigned_uid = _rr.purchaser_uid || '';
        _rr.transfer_status = 'none';
        pUpsert(codeCollectionName(_tr.kind), _tr.code, _rr);
      }
      _tr.status = 'auto_reverted';
      _tr.auto_reverted_at = _now;
      _tr.history = _tr.history || [];
      _tr.history.push({ at: _now, from: 'confirmed', to: 'auto_reverted', by: 'cron', note: 'exceeded ' + AUTO_REVERT_DAYS + 'd auto-revert' });
      pUpsert('transfers', tid, _tr);
      notify_send('inapp', { owner_id: _tr.purchaser_uid, title: '转移已超时自动撤销', body: '产品码 ' + _tr.code + ' 已超过 ' + AUTO_REVERT_DAYS + ' 天，已自动退回至您名下。', dedup_key: 'transfer-autorevert:' + tid });
      _n++;
    });
    return _n;
  }
  if (!AUTO_REVERT_DISABLED) {
    setInterval(function () { autoRevertExpiredTransfers(Date.now()); }, AUTO_REVERT_INTERVAL_MS);
  }
  pruneOrphanUsers();
  server.listen(PORT, HOST, () => {
    console.log('[fhes-bridge] v' + RELAY_VERSION + ' listening on http://' + HOST + ':' + PORT + ' (store=' + (sqlStore ? 'sqlite' : 'data.json') + ', cloudBackup=' + (RELAY_BACKUP_CLOUD ? 'on' : 'off') + ')');
  });
})();
