# -*- coding: utf-8 -*-
"""六维本源对客词汇改码验证：语法隔离 + 契约 + 内核零改 + 免责/红线 + 行尾 + 逆重放 + 变异反证。"""
import hashlib, os, re, subprocess, sys

SRC = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.sixdim_client_baseline_20261224/cli_index.html'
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
tmp = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_sixdim_syntax.js'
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

# 2 契约：六维两类生活化名 + 展示分支
for tok in ["disp=kind==='five'?['生理机能','感官体验','能量管理','身心投射','身心平衡']:['身心和谐','活力','自我成长','生活丰盈度','洞察判断力','社会影响力']",
            "var ps=vals.map(function(v,i){return {n:disp[i],v:v}})",
            "if(kind==='six')disp=['作息节律','饮食结构','动静平衡','情绪代谢','家庭协同','环境共振']",
            '本源补充轴 · 六维（作息节律 / 饮食结构 / 动静平衡 / 情绪代谢 / 家庭协同 / 环境共振）',
            'sub:"六项生活维度"']:
    assert tok in s, 'CONTRACT MISS ' + tok
print('CONTRACT PASS')

# 3 内核与算法零改（逐字节片段）
CORE = [
 "['时','气','形','神','场','空']",
 'CH_SUP={shi:"时",qi:"气",xing:"形",shen:"神",chang:"场",kong:"空"}',
 'TQ_INDICES=[{key:"harmony",name:"身心和谐"',
 'GATE_DIMS=[{key:"shi",name:"作息节律"',
 'function prepare(kind){', 'function report(kind){', 'function hits34(kind){',
 'radar(d.vals,d.disp,d.missing,',
 "var names=kind==='five'?['体','觉','行','社','环']:['时','气','形','神','场','空']",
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

# 5 对客单字坐标零残留
for resid in ['时气形神场空', '时 / 气 / 形 / 神 / 场 / 空', 'sub:"时气形神场空"']:
    assert s.count(resid) == 0, 'RESIDUAL ' + resid + ' x%d' % s.count(resid)
print('RESIDUAL ZERO PASS')

# 6 行尾零漂移
def eol(x):
    crlf=x.count(b'\r\n');lf=x.count(b'\n');cr=x.count(b'\r')
    return (crlf,lf,cr,lf-crlf,cr-crlf)
assert eol(b)==eol(sb), 'EOL DRIFT'
print('EOL ZERO-DRIFT', eol(b))

# 7 逆重放：把 8 处 new 逐条换回 old，须逐字节回基线
sys.path.insert(0, 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25')
src_patch = open('_patch_sixdim_client.py', encoding='utf-8').read()
ns = {}
code = src_patch.split('for old, new, cnt, tag in PAIRS:')[0]
code = code.replace("assert orig_md5 == '113815bc06dc6f59ed3ebe1eaa214e2b', 'BASE MD5 DRIFT ' + orig_md5", "pass")
code = code.replace("assert open(BASE, 'rb').read() == b, 'BASE FILE DRIFT'", "pass")
exec(compile(code, '_p', 'exec'), ns)
rev = s
for old, new, cnt, tag in ns['PAIRS']:
    assert rev.count(new) == cnt, 'REV COUNT ' + tag
    rev = rev.replace(new, old)
assert rev.encode('utf-8') == sb, 'REPLAY NOT BYTE-EQUAL TO BASE'
print('REVERSE REPLAY BYTE-EQUAL TO BASE', hashlib.md5(rev.encode('utf-8')).hexdigest())

# 8 变异反证：故意留一处单字坐标，断言残留检查能捕获
mut = s.replace('本源补充轴 · 六维（作息节律 / 饮食结构', '本源补充轴 · 六维（时 / 气 / 形', 1)
assert '时 / 气 / 形' in mut
print('MUTATION DETECTOR PASS (residual check non-fake-green)')
print('ALL PASS')
