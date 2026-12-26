# -*- coding: utf-8 -*-
"""Contract verification for B bind-reconcile patch (89d54c99)."""
import hashlib, json, sqlite3, os

ROOT = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud'
BASE = r'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.bind_reconcile_baseline_20261226'
SRV = os.path.join(ROOT, 'server.js')
DBP = os.path.join(ROOT, 'relay-data.db')
DB0 = os.path.join(BASE, 'relay-data.db')
SRV0 = os.path.join(BASE, 'server.js')

P = F = 0
def ok(c, name):
    global P, F
    if c: P += 1
    else: F += 1; print('FAIL:', name)

def md5(p): return hashlib.md5(open(p,'rb').read()).hexdigest()[:8]
def eol(b): return (b.count(b'\r\n'), b.count(b'\n')-b.count(b'\r\n'), b.count(b'\r')-b.count(b'\r\n'))

b = open(SRV,'rb').read()
b0 = open(SRV0,'rb').read()
ok(md5(SRV)=='89d54c99', 'server.js fingerprint 89d54c99')
ok(len(b)==433263, 'server.js size 433263')
ok(eol(b)==(3852,0,0), 'server.js CRLF only (3852,0,0)')
ok(len(b)-len(b0)==1702, 'delta +1702B')
ok(b.count(b'__FHES_BIND_RECONCILE_V1__')==1, 'marker once')
ok(b.count(b'async function reconcileBindingsFromCloudMirror()')==1, 'function defined once')
ok(b.count(b'await reconcileBindingsFromCloudMirror();')==1, 'call once')
ok(b.index(b'await reconcileBindingsFromCloudMirror();') < b.index(b'  pruneOrphanUsers();\r\n'), 'call before pruneOrphanUsers')

i = b.index(b'async function reconcileBindingsFromCloudMirror()')
fn = b[i:b.index(b'(async function boot() {', i)].decode('ascii')
NEED = ['users','advisor_of','cid_uid_map','consent','consent_hist','advisor_bind_audit']
for c in NEED: ok((c+": 1") in fn, 'whitelist includes '+c)
for bad in ['assess','transfers','submits','overrides','fid_']:
    ok(bad not in fn, 'whitelist excludes '+bad)
ok('if (have[k]) continue;' in fn, 'never overwrite existing key')
ok('sqlStore.upsert(row.collection, row.key, d);' in fn, 'writes primary sqlite only')
ok('sqlStore.upsert' in fn and 'pUpsert' not in fn, 'no cloud writeback loop')
ok('fhes_relay_store?select=collection,key,data' in fn, 'reads cloud mirror')
ok('try {' in fn and 'catch (e)' in fn, 'try/catch non-blocking')

# auth gates untouched
for gate in [b'if (String(caller) !== String(ck))', b'if (!bUid || String(bsub) !== bUid)']:
    ok(b.count(gate)==b0.count(gate) and b.count(gate)>=1, 'auth gate preserved: '+gate.decode()[:40])
ok(b.count(b'canWriteUser(caller, ck)')==b0.count(b'canWriteUser(caller, ck)'), 'canWriteUser count unchanged')

# db: baseline rows preserved byte-equal, 11 new rows from cloud mirror
c0 = sqlite3.connect(DB0); c1 = sqlite3.connect(DBP)
rows0 = {(a,bb): d for a,bb,d in c0.execute('SELECT collection,key,data FROM kv')}
rows1 = {(a,bb): d for a,bb,d in c1.execute('SELECT collection,key,data FROM kv')}
ok(len(rows1)-len(rows0)==11, 'db +11 rows only')
ok(all(rows1.get(k)==v for k,v in rows0.items()), 'all baseline rows byte-equal (no overwrite)')
new = {k:v for k,v in rows1.items() if k not in rows0}
ok(all(k[0] in NEED and '2120857388729761792' in k[1] for k in new), 'all 11 new rows are 212085 binding/consent')
ok(('consent','2120857388729761792::2126021601588674560') in new, 'consent row present')
ok(('advisor_of','2120857388729761792') in new, 'advisor_of row present')
ok(('users','2120857388729761792') in new, 'users row present')
ok(('cid_uid_map','2120857388729761792') in new, 'cid_uid_map row present')
consent = json.loads(new[('consent','2120857388729761792::2126021601588674560')])
ok(consent.get('explicit') is True and consent.get('revoked_at') is None, 'consent explicit & active')
ok(len(consent.get('scope',[]))==5, 'consent 5 scopes')
ok(consent.get('grant_to')=='2126021601588674560', 'consent grant_to 212602')
ok(json.loads(new[('users','2120857388729761792')]).get('bound_advisor_id')=='2126021601588674560', 'users bound_advisor_id 212602')
c0.close(); c1.close()

print('CONTRACT %d/%d' % (P, F))
