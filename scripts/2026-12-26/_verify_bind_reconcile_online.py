# -*- coding: utf-8 -*-
"""Online verification after B deploy: two rounds byte-exact on ADV html + bootinfo/users/consent + auth deny."""
import urllib.request, json, http.cookiejar, hashlib, time

BASE = 'https://xunyibao-test.app.workbuddy.host'
ADV_MD5 = '5768866e'
ADV_SIZE = 1889539
P = F = 0
def ok(c, name):
    global P, F
    if c: P += 1
    else: F += 1; print('FAIL:', name)

def newjar():
    cj = http.cookiejar.CookieJar(); op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    return cj, op

def get(op, path):
    return op.open(urllib.request.Request(BASE + path, headers={'Origin': BASE}), timeout=20)

cj, op = newjar()
r = get(op, '/?sharecode=7JURFAAY5E')
html = r.read()
ok(r.status == 200, 'sharecode HTTP200')
ok(hashlib.md5(html).hexdigest()[:8] == ADV_MD5 and len(html) == ADV_SIZE,
   'ADV html byte-exact ' + ADV_MD5)
ok(any('__wb_rsc' in c.name for c in cj), '__wb_rsc cookie')

# two rounds of bootinfo/users
for rd in (1, 2):
    bi = json.loads(get(op, '/api/bootinfo').read().decode())
    ok(bi.get('source') == 'sqlite' and bi.get('cloud') is True and bi.get('version') == '1.1.15',
       'round%d bootinfo sqlite+cloud+v1.1.15' % rd)
    ok(bi.get('users') == 9, 'round%d bootinfo users=9 (8+212085)' % rd)
    us = json.loads(get(op, '/api/users').read().decode())
    ok('2120857388729761792' in us and us['2120857388729761792'].get('bound_advisor_id') == '2126021601588674560',
       'round%d /api/users 212085 bound_advisor_id=212602' % rd)
    ok('UMTLI6RD877J' in us and 'UMUPER2XHG1P' in us, 'round%d existing users preserved' % rd)
    if rd == 1: time.sleep(1.5)

# consent GET without self JWT must be denied (auth gate preserved)
try:
    resp = get(op, '/api/fhes/consent?customer_key=2120857388729761792&grant_to=2126021601588674560')
    code = resp.status; body = resp.read().decode()
    ok(code in (401, 403), 'consent GET anonymous denied (%d)' % code)
except urllib.error.HTTPError as e:
    ok(e.code in (401, 403), 'consent GET anonymous denied (%d)' % e.code)

print('ONLINE %d/%d' % (P, F))
