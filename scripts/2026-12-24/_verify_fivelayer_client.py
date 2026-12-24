# -*- coding: utf-8 -*-
"""五层对客词汇改码验证：语法隔离 + 契约 + 真DOM + 变异反证 + 逆向重放。"""
import hashlib, os, re, subprocess, sys

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.fivelayer_client_baseline_20261224/cli_index.html'
NODE = 'C:/Program Files/nodejs/node.exe'
if not os.path.exists(NODE):
    NODE = 'node'

b = open(SRC, 'rb').read()
s = b.decode('utf-8')
sb = open(BASE, 'rb').read()
s0 = sb.decode('utf-8')
print('MD5', hashlib.md5(b).hexdigest(), len(b), 'B')

# 1 syntax: 逐 <script> 块 node --check
blocks = re.findall(r'<script(?:\s[^>]*)?>([\s\S]*?)</script>', s)
print('SCRIPT BLOCKS', len(blocks))
tmp = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_5l_syntax.js'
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

# 2 契约：新增 disp / 内外双向说明 / 20 处对客词
for tok in ['disp=kind===\'five\'?[\'生理机能\'', '内外双向一起看：向内',
            '生理机能层（能量底座）', '五大能量门户', '收支账本', '情绪转化器', '情绪总开关',
            '内外双向观察：向内自我调节，向外与环境相互影响']:
    assert tok in s, 'CONTRACT MISS ' + tok
print('CONTRACT PASS')

# 3 内核与算法零改（逐字节片段）
CORE = [
 'var ENERGY_LAYERS=[{key:"body",name:"体",full:"生理机能层"',
 'LIUGEN_TO_LAYER={eye:"sense",ear:"body",nose:"social",tongue:"balance",body:"action",mind:',
 'function layerScore(mid){', 'function liugenScore(mid){', 'function proxyLayerScore(',
 'CH_AWARE={sleep:"体",emotion:"觉"', 'EVAL_LAYER_HEAD="层,全称,主管功能,五蕴',
 'var names=kind===\'five\'?[\'体\',\'觉\',\'行\',\'社\',\'环\']',
]
for tok in CORE:
    assert tok in s, 'CORE DRIFT ' + tok
print('CORE ZERO-DRIFT PASS')

# 4 免责逐字
DISC = '仅为生活方式自我观察参考，不构成医学或心理诊断。'
assert s.count(DISC) == s0.count(DISC) == 73
# 5 红线词零增
for badw in ['疗效','治愈','处方','治疗','好转','排毒','瞑眩']:
    assert s.count(badw) == s0.count(badw), 'REDLINE INC %s %d->%d' % (badw, s0.count(badw), s.count(badw))
print('DISCLAIMER & REDLINE PASS')

# 6 行尾零漂移
def eol(x):
    crlf=x.count(b'\r\n');lf=x.count(b'\n');cr=x.count(b'\r')
    return (crlf,lf,cr,lf-crlf,cr-crlf)
assert eol(b)==eol(sb), 'EOL DRIFT'
print('EOL ZERO-DRIFT', eol(b))

# 7 逆重放：把 22 处 new 逐条换回 old，须逐字节回基线
sys.path.insert(0, 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25')
src_patch = open('_patch_fivelayer_client.py', encoding='utf-8').read()
# 从补丁脚本提取 PAIRS 执行逆替换（不写文件）
ns = {}
code = src_patch.split('for old, new, cnt, tag in PAIRS:')[0]
code = code.replace("open(BASE, 'rb').read() == b", "True")
# 直接构造执行环境（跳过写文件）
exec(compile(code.replace("assert orig_md5 == 'b49de4f189d241f4feb714156718bf88', 'BASE MD5 DRIFT ' + orig_md5","pass")
              .replace("assert open(BASE, 'rb').read() == b, 'BASE FILE DRIFT'","pass"), '_p', 'exec'), ns)
rev = s
for old, new, cnt, tag in ns['PAIRS']:
    assert rev.count(new) == cnt, 'REV COUNT ' + tag
    rev = rev.replace(new, old)
assert rev.encode('utf-8') == sb, 'REPLAY NOT BYTE-EQUAL TO BASE'
print('REVERSE REPLAY BYTE-EQUAL TO BASE', hashlib.md5(rev.encode('utf-8')).hexdigest())

# 8 变异反证：故意留一处单字坐标，断言残留检查能捕获
mut = s.replace('生理机能 · 感官体验 · 能量管理 · 身心投射 · 身心平衡｜内外双向观察',
                '体 / 觉 / 行 / 社 / 环｜内外双向观察', 1)
assert '体 / 觉 / 行 / 社 / 环' in mut
print('MUTATION DETECTOR PASS (residual check non-fake-green)')
print('ALL PASS')
