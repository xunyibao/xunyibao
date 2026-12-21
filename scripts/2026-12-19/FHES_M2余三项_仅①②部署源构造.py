# -*- coding: utf-8 -*-
"""从「仅①部署源」构造「仅①+②跨端云历史」部署源（独立目录），不含③灰度任何改动。
沿用全注入态备份中已验证的②代码块（逐字节复用），精确锚点、CRLF 保真。
relay: fhesModelGet + R5路由 + R6 history端点 + R7索引写入；不含 extraHeaders/GRAY_STAT/grayHit。
model: GET /v1/temp8/session 只读端点（本项需部署 model）。
CLI:   t8Get/CLOUDHIST/syncCloudUI/cloudHist + C5标记 + C6按钮 + C7 export。
ADV:   t8Get/CLOUDHIST/cloudHist + A4标记 + A5 export。
"""
import io, os, shutil, hashlib

BASE = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25'
ONLY1 = BASE + r'\.temp8_m2r3_deploy_only1_20261219'
FULL  = BASE + r'\.temp8_m2r3_fullstate_backup_20261219'
OUT   = BASE + r'\.temp8_m2r3_deploy_only12_20261219'


def rd(p):
    with io.open(p, 'r', encoding='utf-8', newline='') as f:
        return f.read()


def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(s)


def rep(s, old, new, tag, cnt=1):
    n = s.count(old)
    if n != cnt:
        raise SystemExit('ANCHOR_FAIL %s count=%d expect=%d' % (tag, n, cnt))
    return s.replace(old, new, cnt)


def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()[:8]


def line_with(s, needle, tag):
    """取含 needle 的整行（不含行尾），要求唯一"""
    hits = [ln for ln in s.replace('\r\n', '\n').split('\n') if needle in ln]
    if len(hits) != 1:
        raise SystemExit('LINE_FAIL %s needle=%s count=%d' % (tag, needle, len(hits)))
    return hits[0]


for sub in ('relay', 'cli', 'adv_public', 'model'):
    os.makedirs(OUT + '\\' + sub, exist_ok=True)

# ==================== RELAY ====================
s = rd(ONLY1 + r'\relay\server.js')
sf = rd(FULL + r'\relay\server.js')

# B-R2: fhesModelGet（② 云回源）——从全注入态提取，插到 fhesModelProxy 定义之后
i = sf.index('// __FHES_TEMP8_HISTORY_V1__ ② 云端只读回源（模型云 GET 端点）')
j = sf.index('var TEMP8_GRAY_STAT=', i)  # ③标记，不含
fhes_get_block = sf[i:j]  # 含 fhesModelGet 完整定义 + 尾部 CRLF
print('fhesModelGet block len=%d' % len(fhes_get_block))
# 插入锚点：仅①版 fhesModelProxy 函数结束（精确用 old_r2 尾部）
anchor_p = "  finally{ clearTimeout(t); }\r\n}"
# 该锚点在 relay 里可能多处（其它 fetch 函数也有 finally），限定取 fhesModelProxy 之后第一处
kp = s.index('async function fhesModelProxy(p, payload){')
ep = s.index(anchor_p, kp) + len(anchor_p)
# 向前确认这是 fhesModelProxy 的结束（区间内无下一个 function 定义）
seg = s[kp:ep]
if seg.count('async function') != 1:
    raise SystemExit('ANCHOR_FAIL fhesModelProxy end ambiguous')
s = s[:ep] + '\r\n' + fhes_get_block.rstrip('\r\n') + s[ep:]
print('B-R2 injected')

# B-R5: __p3Route 拦截增 /api/temp8/history
s = rep(s,
    "if (url.indexOf('/api/fhes/') === 0 || url === '/api/admin/history') {",
    "if (url.indexOf('/api/fhes/') === 0 || url === '/api/admin/history' || url === '/api/temp8/history') {",
    'B-R5-route')

# B-R6: GET /api/temp8/history 端点——从全注入态提取整块
i6 = sf.index('  // ---- GET /api/temp8/history：② 跨端云历史')
j6 = sf.index('  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----', i6)
r6_block = sf[i6:j6]
print('R6 history block len=%d' % len(r6_block))
anchor6 = "    send(res, 200, out); return;\r\n  }\r\n\r\n  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----"
s = rep(s, anchor6, "    send(res, 200, out); return;\r\n  }\r\n\r\n" + r6_block + "  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----", 'B-R6-history')
print('B-R6 injected')

# B-R7: 索引写入块——从全注入态提取，插到仅①版 degraded if 结束之后、ok audit 之前
i7 = sf.index('          // __FHES_TEMP8_INDEX_V1__')
j7 = sf.index('          __p3Audit(', i7)
idx_block = sf[i7:j7]
print('index block len=%d' % len(idx_block))
anchor7 = "          }\r\n          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', ok:!!(_r&&_r.ok) });"
s = rep(s, anchor7, "          }\r\n" + idx_block + "          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', ok:!!(_r&&_r.ok) });", 'B-R7-index')
print('B-R7 injected')
wr(OUT + r'\relay\server.js', s)
print('RELAY only12 OK  %s -> %s' % (md5(ONLY1+r'\relay\server.js'), md5(OUT+r'\relay\server.js')))

# ==================== MODEL ====================
m = rd(ONLY1 + r'\model\server.js')
mf = rd(FULL + r'\model\server.js')
ia = mf.index('  // __FHES_TEMP8_CLOUD_HIST_V1__ ② 只读回源')
ib = mf.index("  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){", ia)
m_get_block = mf[ia:ib]
print('model GET block len=%d' % len(m_get_block))
anchor_m = "    } catch(e){ send(res,500,err('STORE_FAILED',String(e&&e.message||e),tid)); return; }\r\n  }\r\n\r\n  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){"
m = rep(m, anchor_m,
    "    } catch(e){ send(res,500,err('STORE_FAILED',String(e&&e.message||e),tid)); return; }\r\n  }\r\n" + m_get_block + "  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){",
    'B-M-get')
wr(OUT + r'\model\server.js', m)
print('MODEL only12 OK  %s -> %s' % (md5(ONLY1+r'\model\server.js'), md5(OUT+r'\model\server.js')))

# ==================== CLI ====================
c = rd(ONLY1 + r'\cli\index.html')
cf = rd(FULL + r'\cli\index.html')

# B-C2: t8Get/CLOUDHIST/syncCloudUI/cloudHist——从全注入态提取（t8Get 起，到 cloudHist 结束，M1注释前）
a = cf.index('  function t8Get(path){')
b = cf.index('  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__', a)
cli_hist_block = cf[a:b]
print('CLI hist block len=%d' % len(cli_hist_block))
anchor_c = '  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__'
c = rep(c, anchor_c, cli_hist_block + anchor_c, 'B-C2-hist')

# B-C5: 历史云端标记（整行替换，用全注入态新行 / 仅①态旧行）
old_c5 = line_with(c, "rounds+' 轮 ▾", 'C5-old-cli')
new_c5 = line_with(cf, 'scoreSource==="cloud"', 'C5-new-cli')
c = rep(c, old_c5, new_c5, 'B-C5-marker')

# B-C6: 同步云端按钮（syncCloudUI 修复版整行替换）
old_c6 = line_with(c, '<h2>8 点温度趋势</h2>', 'C6-old-cli')
new_c6 = line_with(cf, 'onclick="window.__temp8.syncCloudUI()"', 'C6-new-cli')
c = rep(c, old_c6, new_c6, 'B-C6-btn')

# B-C7: export cloudHist
old_c7 = line_with(c, 'trendSection:t8TrendSection', 'C7-old-cli')
new_c7 = line_with(cf, 'cloudHist:cloudHist,cloudH:CLOUDHIST', 'C7-new-cli')
c = rep(c, old_c7, new_c7, 'B-C7-export')
wr(OUT + r'\cli\index.html', c)
print('CLI only12 OK  %s -> %s' % (md5(ONLY1+r'\cli\index.html'), md5(OUT+r'\cli\index.html')))

# ==================== ADV ====================
a1 = rd(ONLY1 + r'\adv_public\index.html')
af = rd(FULL + r'\adv_public\index.html')

# B-A1: t8Get/CLOUDHIST/cloudHist
ia2 = af.index('  function t8Get(path){')
ib2 = af.index('  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__', ia2)
adv_hist_block = af[ia2:ib2]
print('ADV hist block len=%d' % len(adv_hist_block))
anchor_a = '  /* === 阶段二 M1：__FHES_TEMP8_CLOUD_V1__'
a1 = rep(a1, anchor_a, adv_hist_block + anchor_a, 'B-A1-hist')

# B-A4: 历史云端标记
old_a4 = line_with(a1, "rounds+' 轮 ▾", 'A4-old-adv')
new_a4 = line_with(af, 'scoreSource==="cloud"', 'A4-new-adv')
a1 = rep(a1, old_a4, new_a4, 'B-A4-marker')

# B-A5: export cloudHist
old_a5 = line_with(a1, 'score:retiredScore', 'A5-old-adv')
new_a5 = line_with(af, 'cloudHist:cloudHist,cloudH:CLOUDHIST', 'A5-new-adv')
a1 = rep(a1, old_a5, new_a5, 'B-A5-export')
wr(OUT + r'\adv_public\index.html', a1)
print('ADV only12 OK  %s -> %s' % (md5(ONLY1+r'\adv_public\index.html'), md5(OUT+r'\adv_public\index.html')))

print('\n===== ONLY-1+2 DEPLOY SRC READY =====')
print('OUT =', OUT)
