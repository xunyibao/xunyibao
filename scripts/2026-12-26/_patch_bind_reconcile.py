# -*- coding: utf-8 -*-
"""B: idempotent cloud-mirror -> sqlite primary reconcile of binding/consent rows.
Byte-safe CRLF patch on server.js; sync missing rows into local relay-data.db.
Only fills rows missing from primary; never overwrites existing, never touches assess/transfers,
never changes caller===ck / bsub===bUid auth checks.
"""
import hashlib, json, sqlite3, urllib.request, os

ROOT = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud'
SRV = os.path.join(ROOT, 'server.js')
DBP = os.path.join(ROOT, 'relay-data.db')
BASE = 'https://xunyibao-test.app.workbuddy.host/.cloud/database/rest'
KEY = 'wbpk_VTpCS5dkUaWmo6a6m2t7S9_CMOusTvNZWL7C5IB2yJ4i2omoHs4os1v'

NEED = ['users', 'advisor_of', 'cid_uid_map', 'consent', 'consent_hist', 'advisor_bind_audit']
NEED_SET = set(NEED)

def md5(b):
    return hashlib.md5(b).hexdigest()[:8]

def eol(b):
    return (b.count(b'\r\n'), b.count(b'\n') - b.count(b'\r\n'), b.count(b'\r') - b.count(b'\r\n'))

def cloud_mirror():
    req = urllib.request.Request(BASE + '/fhes_relay_store?select=collection,key,data',
                                 headers={'x-wb-webapp-access-key': KEY,
                                          'Origin': 'https://xunyibao-test.app.workbuddy.host'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode('utf-8'))

# ---- 1) patch server.js ----
b = open(SRV, 'rb').read()
assert md5(b) == '047806b1', 'unexpected server.js baseline ' + md5(b)
assert eol(b) == (3822, 0, 0), 'unexpected eol ' + str(eol(b))

FN_LINES = [
    '// __FHES_BIND_RECONCILE_V1__ (2026-12-26 B): idempotent cloud-mirror -> primary reconcile',
    '// Only fills primary-missing rows in binding/consent collections; never overwrites existing,',
    '// never touches assess/transfers/submits, never changes caller===ck / bsub===bUid auth gates.',
    'async function reconcileBindingsFromCloudMirror() {',
    '  if (!sqlStore || !CLOUD_ENABLED) return;',
    '  var NEED = { users: 1, advisor_of: 1, cid_uid_map: 1, consent: 1, consent_hist: 1, advisor_bind_audit: 1 };',
    '  try {',
    "    var cr = await cloudReq('fhes_relay_store?select=collection,key,data', 'GET');",
    '    if (!Array.isArray(cr) || !cr.length) return;',
    '    var have = Object.create(null), cur = storeLoad().store || [];',
    "    for (var i = 0; i < cur.length; i++) have[cur[i].collection + '\\u0000' + cur[i].key] = 1;",
    '    var added = 0;',
    '    for (var j = 0; j < cr.length; j++) {',
    '      var row = cr[j];',
    '      if (!row || !NEED[row.collection]) continue;',
    "      var k = row.collection + '\\u0000' + row.key;",
    '      if (have[k]) continue;',
    '      var d = row.data;',
    '      if (d === null || d === undefined) continue;',
    '      sqlStore.upsert(row.collection, row.key, d);',
    '      if (row.collection === \'users\' && DB && DB.users) DB.users[row.key] = d;',
    '      else if (row.collection === \'advisor_of\' && DB && DB.advisor_of) DB.advisor_of[row.key] = d;',
    '      else if (row.collection === \'cid_uid_map\' && DB && DB.cid_uid_map) DB.cid_uid_map[row.key] = d;',
    '      have[k] = 1; added++;',
    '    }',
    "    if (added) console.log('[boot] reconcile bindings from cloud mirror: +' + added + ' rows');",
    "  } catch (e) { console.error('[boot] reconcile bindings skipped:', e && e.message); }",
    '}',
]
FN_BLOCK = ('\r\n'.join(FN_LINES) + '\r\n\r\n').encode('ascii')

ANCHOR_FN = b'(async function boot() {'
ANCHOR_CALL = b'  pruneOrphanUsers();\r\n'
assert b.count(ANCHOR_FN) == 1
assert b.count(ANCHOR_CALL) == 1
assert b'__FHES_BIND_RECONCILE_V1__' not in b

# insert function def right before boot()
b2 = b.replace(ANCHOR_FN, FN_BLOCK + ANCHOR_FN, 1)
# insert await call right before pruneOrphanUsers()
CALL_BLOCK = b'  await reconcileBindingsFromCloudMirror();\r\n'
b2 = b2.replace(ANCHOR_CALL, CALL_BLOCK + ANCHOR_CALL, 1)

assert eol(b2)[1] == 0 and eol(b2)[2] == 0, 'bare EOL introduced ' + str(eol(b2))
assert b2.count(b'__FHES_BIND_RECONCILE_V1__') == 1
assert b2.count(b'await reconcileBindingsFromCloudMirror();') == 1
open(SRV, 'wb').write(b2)
print('server.js', md5(b), len(b), '->', md5(b2), len(b2), 'delta', len(b2) - len(b), 'eol', eol(b2))

# ---- 2) sync local relay-data.db ----
rows = cloud_mirror()
print('cloud mirror rows', len(rows))
conn = sqlite3.connect(DBP)
existing = set((c, k) for (c, k) in conn.execute('SELECT collection,key FROM kv'))
added = 0
for row in rows:
    coll, key, data = row.get('collection'), row.get('key'), row.get('data')
    if coll not in NEED_SET or key is None or data is None:
        continue
    if (coll, key) in existing:
        continue
    conn.execute('INSERT INTO kv(collection,key,data,updated_at) VALUES(?,?,?,?) '
                 'ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at',
                 (coll, key, json.dumps(data, ensure_ascii=False, separators=(',', ':')),
                  '2026-12-26T00:00:00.000Z'))
    existing.add((coll, key))
    added += 1
conn.commit()
db_md5 = md5(open(DBP, 'rb').read())
print('local db added', added, 'rows; md5', db_md5)
for (c, k) in sorted(existing):
    if c in NEED_SET:
        print('  present', c, '|', k)
