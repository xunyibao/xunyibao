# -*- coding: utf-8 -*-
"""从「仅①+②部署源」剥离②增量，逐字节还原=「仅①部署源」。
用构造脚本相同的块/行文本反向删除，证明②增量可干净剥离、无残留、无越界。
"""
import io, hashlib

BASE = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25'
O12 = BASE + r'\.temp8_m2r3_deploy_only12_20261219'
O1  = BASE + r'\.temp8_m2r3_deploy_only1_20261219'
FULL= BASE + r'\.temp8_m2r3_fullstate_backup_20261219'


def rd(p):
    with io.open(p, 'r', encoding='utf-8', newline='') as f:
        return f.read()


def rev(s, old, new, tag, cnt=1):
    n = s.count(old)
    if n != cnt:
        raise SystemExit('STRIP_ANCHOR_FAIL %s count=%d expect=%d' % (tag, n, cnt))
    return s.replace(old, new, cnt)


def line_with(s, needle, tag):
    hits = [ln for ln in s.replace('\r\n', '\n').split('\n') if needle in ln]
    if len(hits) != 1:
        raise SystemExit('STRIP_LINE_FAIL %s needle=%s count=%d' % (tag, needle, len(hits)))
    return hits[0]


results = []

# ===== RELAY =====
s = rd(O12 + r'\relay\server.js')
sf = rd(FULL + r'\relay\server.js')
b = rd(O1 + r'\relay\server.js')

# 反 R7 索引块
i7 = sf.index('          // __FHES_TEMP8_INDEX_V1__')
j7 = sf.index('          __p3Audit(', i7)
idx_block = sf[i7:j7]
s = rev(s, "          }\r\n" + idx_block + "          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', ok:!!(_r&&_r.ok) });",
        "          }\r\n          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', ok:!!(_r&&_r.ok) });", 'S-R7-index')

# 反 R6 history 块
i6 = sf.index('  // ---- GET /api/temp8/history：② 跨端云历史')
j6 = sf.index('  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----', i6)
r6_block = sf[i6:j6]
s = rev(s, "    send(res, 200, out); return;\r\n  }\r\n\r\n" + r6_block + "  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----",
        "    send(res, 200, out); return;\r\n  }\r\n\r\n  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----", 'S-R6-history')

# 反 R5 路由
s = rev(s, "if (url.indexOf('/api/fhes/') === 0 || url === '/api/admin/history' || url === '/api/temp8/history') {",
        "if (url.indexOf('/api/fhes/') === 0 || url === '/api/admin/history') {", 'S-R5-route')

# 反 R2 fhesModelGet
i = sf.index('// __FHES_TEMP8_HISTORY_V1__ ② 云端只读回源（模型云 GET 端点）')
j = sf.index('var TEMP8_GRAY_STAT=', i)
fhes_get_block = sf[i:j].rstrip('\r\n')
s = rev(s, '\r\n' + fhes_get_block, '', 'S-R2-get')

results.append(('relay/server.js', s == b))

# ===== MODEL =====
m = rd(O12 + r'\model\server.js')
mf = rd(FULL + r'\model\server.js')
mb = rd(O1 + r'\model\server.js')
ia = mf.index('  // __FHES_TEMP8_CLOUD_HIST_V1__ ② 只读回源')
ib = mf.index("  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){", ia)
m_get_block = mf[ia:ib]
m = rev(m, "  }\r\n" + m_get_block + "  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){",
        "  }\r\n\r\n  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){", 'S-M-get')
results.append(('model/server.js', m == mb))

# ===== CLI =====
c = rd(O12 + r'\cli\index.html')
cf = rd(FULL + r'\cli\index.html')
cb = rd(O1 + r'\cli\index.html')

# 反 C7 export
new_c7 = line_with(cf, 'cloudHist:cloudHist,cloudH:CLOUDHIST', 'S-C7-new')
old_c7 = line_with(cb, 'trendSection:t8TrendSection', 'S-C7-old')
c = rev(c, new_c7, old_c7, 'S-C7-export')
# 反 C6 按钮
new_c6 = line_with(cf, 'onclick="window.__temp8.syncCloudUI()"', 'S-C6-new')
old_c6 = line_with(cb, '<h2>8 点温度趋势</h2>', 'S-C6-old')
c = rev(c, new_c6, old_c6, 'S-C6-btn')
# 反 C5 标记
new_c5 = line_with(cf, 'scoreSource==="cloud"', 'S-C5-new')
old_c5 = line_with(cb, "rounds+' 轮 ▾", 'S-C5-old')
c = rev(c, new_c5, old_c5, 'S-C5-marker')
# 反 C2 hist 块
a = cf.index('  function t8Get(path){')
bb = cf.index('  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__', a)
cli_hist_block = cf[a:bb]
c = rev(c, cli_hist_block + '  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__',
        '  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__', 'S-C2-hist')
results.append(('cli/index.html', c == cb))

# ===== ADV =====
a1 = rd(O12 + r'\adv_public\index.html')
af = rd(FULL + r'\adv_public\index.html')
ab = rd(O1 + r'\adv_public\index.html')
# 反 A5
new_a5 = line_with(af, 'cloudHist:cloudHist,cloudH:CLOUDHIST', 'S-A5-new')
old_a5 = line_with(ab, 'score:retiredScore', 'S-A5-old')
a1 = rev(a1, new_a5, old_a5, 'S-A5-export')
# 反 A4
new_a4 = line_with(af, 'scoreSource==="cloud"', 'S-A4-new')
old_a4 = line_with(ab, "rounds+' 轮 ▾", 'S-A4-old')
a1 = rev(a1, new_a4, old_a4, 'S-A4-marker')
# 反 A1 hist
ia2 = af.index('  function t8Get(path){')
ib2 = af.index('  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__', ia2)
adv_hist_block = af[ia2:ib2]
a1 = rev(a1, adv_hist_block + '  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__',
         '  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__', 'S-A1-hist')
results.append(('adv_public/index.html', a1 == ab))

print('\n===== STRIP VERIFY =====')
allok = True
for name, ok in results:
    print('%-24s strip==only1 : %s' % (name, 'PASS' if ok else 'FAIL'))
    allok = allok and ok
print('ALL %s' % ('PASS' if allok else 'FAIL'))
raise SystemExit(0 if allok else 1)
