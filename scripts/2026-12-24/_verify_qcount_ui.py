# -*- coding: utf-8 -*-
"""题量提示改码验证：语法隔离 + 契约 + 内核零改 + 免责/红线 + 行尾 + 逆重放 + 变异反证。"""
import hashlib, os, re, subprocess, sys

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.qcount_ui_baseline_20261224/cli_index.html'
NODE = 'C:/Program Files/nodejs/node.exe'
if not os.path.exists(NODE):
    NODE = 'node'

b = open(SRC, 'rb').read()
s = b.decode('utf-8')
sb = open(BASE, 'rb').read()
s0 = sb.decode('utf-8')
print('MD5', hashlib.md5(b).hexdigest(), len(b), 'B')

# 1 syntax
blocks = re.findall(r'<script(?:\s[^>]*)?>([\s\S]*?)</script>', s)
print('SCRIPT BLOCKS', len(blocks))
tmp = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_qcount_ui_syntax.js'
bad = []
for i, blk in enumerate(blocks):
    if not blk.strip():
        continue
    open(tmp, 'w', encoding='utf-8').write(blk)
    r = subprocess.run([NODE, '--check', tmp], capture_output=True, text=True)
    if r.returncode:
        bad.append((i, r.stderr.strip()[:200]))
print('SYNTAX ERRORS', len(bad), bad[:3])
assert not bad

# 2 契约：题量提示逐条就位（含首页五层/六维/家庭 + 任务清单 + 说明弹层 + 自查中心）
CONTRACT = [
    '本次需答 18 题体感自查（也可先做 36 题探微初查作参考折算）后聚合，暂不预估。',
    '去测评（18 题）→',
    '本次需答 36 题探微初查，读取六个生活化指数，暂不预估。',
    '去测评（36 题）→',
    '每人需答 18 题体感 + 36 题初查',
    "sub:'按需单项作答 · 每项 10–21 题'",
    "sub:'共 54 题（18 题体感 + 36 题初查）· 生成五层 / 六维'",
    "sub:'57 题深度复评 · 可选深化'",
    "sub:'首答 ≤64 题 · 可选深化'",
    '需答 36 题探微初查，来自其中的六个生活化指数：',
    '每人 18 题体感自查 + 36 题探微初查',
    '共 25 题 · 每周日晚饭后全家共填',
    '按需逐项作答，每项约 10–21 题（全部前置 456 题',
    '按需逐项作答，每项约 10–21 题；AI 管家匹配',
    'CH_G4=[{t:"34 项异常特征自查",s:"系统自查 · 每项 10–21 题",test:!0},{t:"嫌费事？直接测试",s:"快速测评 · 按需单项",test:!0}]',
]
for tok in CONTRACT:
    assert tok in s, 'CONTRACT MISS ' + tok
print('CONTRACT PASS', len(CONTRACT))

# 3 算法/内核/onclick 零改
CORE = [
    'function layerScore(mid){var sk=liugenScore(mid);',
    'function tanweiPickOf(mid){', 'function drawTQ(target){target=target||38;',
    'function startQuiz(type){', 'TANWEI_CORE=TW_BANK.filter(function(q){return 1===q.core})',
    'LIUGEN_TEST=_qbank("liugen")', 'function chV2Scores(){', 'function chV2Tasks(){',
    'onclick="chatHomeMe()">去测评（18 题）→', 'onclick="chatHomeMe()">去测评（36 题）→',
    "act:'chatHomeTest()', tag:'必走'}",
    "chPanelOpen(\\'conceptsGuide\\')", "chPanelOpen(\\'fiveLayer\\')", "chPanelOpen(\\'sixRoot\\')",
]
for tok in CORE:
    assert tok in s, 'CORE DRIFT ' + tok
print('CORE ZERO-DRIFT PASS')

# 4 免责逐字 + 红线词零增
DISC = '仅为生活方式自我观察参考，不构成医学或心理诊断。'
assert s.count(DISC) == s0.count(DISC) == 73
for badw in ['疗效','治愈','处方','治疗','好转','排毒','瞑眩']:
    assert s.count(badw) == s0.count(badw), 'REDLINE INC %s %d->%d' % (badw, s0.count(badw), s.count(badw))
print('DISCLAIMER & REDLINE PASS')

# 5 行尾零漂移
def eol(x):
    crlf=x.count(b'\r\n');lf=x.count(b'\n');cr=x.count(b'\r')
    return (crlf,lf,cr,lf-crlf,cr-crlf)
assert eol(b)==eol(sb), 'EOL DRIFT'
print('EOL ZERO-DRIFT', eol(b))

# 6 逆重放：逐条 new->old，须逐字节回基线
sys.path.insert(0, 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25')
src_patch = open('_patch_qcount_ui.py', encoding='utf-8').read()
ns = {}
code = src_patch.split('for i, (o, n) in enumerate(PAIRS):')[0]
code = code.replace('assert raw == base_raw, "TRUE SOURCE != BASELINE"', 'pass')
code = code.replace('assert LE0 == (6301, 63, 96), "LE0 " + str(LE0)', 'pass')
code = code.replace('assert DISC0 == 73, "DISC0 %d" % DISC0', 'pass')
exec(compile(code, '_p', 'exec'), ns)
rev = s
for o, n in ns['PAIRS']:
    assert rev.count(n) == 1, 'REV COUNT ' + n[:60]
    rev = rev.replace(n, o, 1)
assert rev.encode('utf-8') == sb, 'REPLAY NOT BYTE-EQUAL TO BASE'
print('REVERSE REPLAY BYTE-EQUAL TO BASE', hashlib.md5(rev.encode('utf-8')).hexdigest())

# 7 变异反证
mut = s.replace('去测评（18 题）→', '去测评 →', 1)
assert '去测评（18 题）→' not in mut
print('MUTATION DETECTOR PASS (contract check non-fake-green)')
print('ALL PASS')
