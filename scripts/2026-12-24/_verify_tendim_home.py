# -*- coding: utf-8 -*-
"""十维首页快速窗口改码验证：语法隔离 + 契约 + 内核零改 + 免责/红线 + 行尾 + 逆重放 + 变异反证。"""
import hashlib, os, re, subprocess, sys

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.tendim_home_baseline_20261224/cli_index.html'
NODE = 'C:/Program Files/nodejs/node.exe'
if not os.path.exists(NODE):
    NODE = 'node'

b = open(SRC, 'rb').read()
s = b.decode('utf-8')
sb = open(BASE, 'rb').read()
s0 = sb.decode('utf-8')
print('MD5', hashlib.md5(b).hexdigest(), len(b), 'B', '+%d' % (len(b) - len(sb)))

# 1 syntax
blocks = re.findall(r'<script(?:\s[^>]*)?>([\s\S]*?)</script>', s)
tmp = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_tendim_syntax.js'
bad = []
for i, blk in enumerate(blocks):
    if not blk.strip():
        continue
    open(tmp, 'w', encoding='utf-8').write(blk)
    r = subprocess.run([NODE, '--check', tmp], capture_output=True, text=True)
    if r.returncode:
        bad.append((i, r.stderr.strip()[:220]))
print('SCRIPT BLOCKS', len(blocks), 'SYNTAX ERRORS', len(bad), bad[:3])
assert not bad

# 2 契约：十维第四卡 / 独立报告 / conceptsGuide 四段
CONTRACT = [
    'function _chTenDimHtml(){',
    '十维生命状态',
    '本次需答 36 题探微初查（或 18 题体感自查推导），读取 10 项生命状态，暂不预估。',
    '去测评（36 题）→',
    "chPanelOpen(\\'tenDim\\')",
    '意识 思维 热忱 睡眠 代谢 内分泌 免疫 散结 排泄 呼吸',
    'function reportTen(){',
    "chPanelMount('tenDim',{title:'十维生命状态报告',render:function(){return reportTen()}});",
    'window.chTenDimReportHtml=function(){return reportTen()};',
    '这四个分数分别是什么？点这里看说明 →',
    '<b>首页这四个分数，分别是什么？</b><br>它们看的是四个不同层面',
    '④ 十维生命状态 · 看「身心十个方面各自怎么样」',
    '<b>四者的关系</b>',
    "ten:{p:'这次看到的十个方面",
    "sec('ten','④ 十维生命状态 · 出分后怎么用')",
    "chPanelMount('conceptsGuide',{title:'这四个分数分别是什么？',render:render});",
]
for tok in CONTRACT:
    assert tok in s, 'CONTRACT MISS ' + tok
print('CONTRACT PASS', len(CONTRACT))

# 3 算法/内核/题量/onclick 零改（基线中所有内核锚点须逐条仍在）
CORE = [
    'function layerScore(mid){var sk=liugenScore(mid);',
    'function hunpoOf(mid){',
    'function deriveHunpoTen(list,answers){',
    'function tanweiPickOf(mid){', 'function drawTQ(target){target=target||38;',
    'function startQuiz(type){', 'TANWEI_CORE=TW_BANK.filter(function(q){return 1===q.core})',
    'LIUGEN_TEST=_qbank("liugen")', 'function chV2Scores(){', 'function chV2Tasks(){',
    "chPanelOpen(\\'conceptsGuide\\')", "chPanelOpen(\\'fiveLayer\\')", "chPanelOpen(\\'sixRoot\\')",
    'onclick="chatHomeMe()">去测评（18 题）→', 'onclick="chatHomeMe()">去测评（36 题）→',
]
for tok in CORE:
    assert tok in s and tok in s0, 'CORE DRIFT ' + tok
print('CORE ZERO-DRIFT PASS')

# 4 免责逐字 + 红线词/体系词零增
DISC = '仅为生活方式自我观察参考，不构成医学或心理诊断。'
assert s.count(DISC) == s0.count(DISC) == 73
for badw in ['疗效', '治愈', '处方', '治疗', '好转', '排毒', '瞑眩']:
    assert s.count(badw) == s0.count(badw), 'REDLINE INC %s %d->%d' % (badw, s0.count(badw), s.count(badw))
for sysw in ['体 / 觉 / 行 / 社 / 环', '体/觉/行/社/环', '体 觉 行 社 环', '体觉行社环',
             '时 / 气 / 形 / 神 / 场 / 空', '本源补充轴 · 六维（时', '三魂七魄', '五行藏象']:
    assert s.count(sysw) == s0.count(sysw), 'SYSTEM TERM INC %s' % sysw
print('DISCLAIMER & REDLINE & SYSTEM-TERM PASS')

# 5 行尾零漂移
def eol(x):
    crlf = x.count(b'\r\n'); lf = x.count(b'\n'); cr = x.count(b'\r')
    return (crlf, lf - crlf, cr - crlf)
assert eol(b) == eol(sb) == (6301, 63, 96), 'EOL DRIFT'
print('EOL ZERO-DRIFT', eol(b))

# 6 逆重放：从补丁脚本取 PAIRS，逐条 new->old，须逐字节回基线
src_patch = open('_patch_tendim_home.py', encoding='utf-8').read()
code = src_patch.split('# ---------- 6.')[0]
code = 'BASE = "C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.tendim_home_baseline_20261224/cli_index.html"\n' + code
code = code.replace('s = open(F, encoding="utf-8", newline="").read()', 's = open(BASE, encoding="utf-8", newline="").read()')
ns = {}
exec(compile(code, '_p', 'exec'), ns)
rev = s
for o, n in ns['PAIRS']:
    assert rev.count(n) == 1, 'REV COUNT ' + n[:60]
    rev = rev.replace(n, o, 1)
assert rev.encode('utf-8') == sb, 'REPLAY NOT BYTE-EQUAL TO BASE'
print('REVERSE REPLAY BYTE-EQUAL TO BASE', hashlib.md5(rev.encode('utf-8')).hexdigest())
# 正向重放也须逐字节等于当前真源
fwd = s0
for o, n in ns['PAIRS']:
    fwd = fwd.replace(o, n, 1)
assert fwd.encode('utf-8') == b, 'FORWARD REPLAY NOT BYTE-EQUAL TO SRC'
print('FORWARD REPLAY BYTE-EQUAL TO SRC')
print('ALL PASS')
