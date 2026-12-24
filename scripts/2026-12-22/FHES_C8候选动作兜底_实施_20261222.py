# -*- coding: utf-8 -*-
"""C8 八条纳入 ring6 兜底候选 · 增量实施（字节级，混合行尾保真）
基线 2f45aa2d -> 新指纹。三处单行内替换，不引入新行尾：
  1) chModelFillActions 加可选第三参 allowC，两处 C 拦截默认行为不变
  2) window.chatModelCandidates 内新增 C 级放行分支（draft/disabled/有 source/caseIds）
  3) ring6 展示层 C 级标注「证据待验证」+ 文案补充
"""
import hashlib, os, shutil

P = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE = '2f45aa2d8c399aff3845d526e5c81d80'
BASE_DIR = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.c8_candidates_baseline_20261222'

b = open(P, 'rb').read()
assert hashlib.md5(b).hexdigest() == BASE, 'source not at 2f45aa2d baseline'

# ---- 回退点 ----
os.makedirs(BASE_DIR, exist_ok=True)
shutil.copy2(P, os.path.join(BASE_DIR, 'index.html'))
assert hashlib.md5(open(os.path.join(BASE_DIR, 'index.html'), 'rb').read()).hexdigest() == BASE

def rep(old, new, label):
    global b
    c = b.count(old)
    assert c == 1, '%s anchor count=%d' % (label, c)
    b = b.replace(old, new, 1)
    print('OK', label)

# ---- 1) 引擎签名 + 两处 C 拦截（默认行为逐字不变） ----
rep(b'function chModelFillActions(caseIds,evidence){',
    b'function chModelFillActions(caseIds,evidence,allowC){', 'engine signature')
rep(b" if(evidence==='C'||!Array.isArray(caseIds)||!caseIds.length)return out;",
    b" if(!allowC&&evidence==='C'||!Array.isArray(caseIds)||!caseIds.length)return out;", 'engine C gate 1')
rep(b"  if(!cs||cs.evidence==='C')continue;",
    b"  if(!cs||(!allowC&&cs.evidence==='C'))continue;", 'engine C gate 2')

# ---- 2) 导出接口 C 放行分支（锚点行尾 CRLF，插入行沿用 CRLF） ----
OLD_EXPORT = (
    b"    if(!rule)return out;\r\n"
    b"    var eligible=(rule.state==='active'&&rule.enabled===true&&rule.evidence!=='C'&&!!rule.source);\r\n"
    b"    if(!eligible)return out;\r\n"
    b"    out=chModelFillActions(rule.caseIds,rule.evidence);"
)
NEW_EXPORT = (
    b"    if(!rule)return out;\r\n"
    b"    if(rule.evidence==='C'){\r\n"
    b"      if(rule.state==='draft'&&rule.enabled===false&&!!rule.source&&Array.isArray(rule.caseIds)&&rule.caseIds.length)\r\n"
    b"        out=chModelFillActions(rule.caseIds,'C',true);\r\n"
    b"      return out;\r\n"
    b"    }\r\n"
    b"    var eligible=(rule.state==='active'&&rule.enabled===true&&rule.evidence!=='C'&&!!rule.source);\r\n"
    b"    if(!eligible)return out;\r\n"
    b"    out=chModelFillActions(rule.caseIds,rule.evidence);"
)
rep(OLD_EXPORT, NEW_EXPORT, 'export C branch')

# ---- 3) 展示层：C 级标注 + 文案 ----
rep(b'hsc(c.evidence||"")',
    "hsc(c.evidence==='C'?'C · 证据待验证':(c.evidence||\"\"))".encode('utf-8'),
    'display C badge')
rep('数据源：候选案例库（A/B 级证据）· 顾问未发布时的临时参考'.encode('utf-8'),
    '数据源：候选案例库（A/B 级证据 + C 级待验证候选）· 顾问未发布时的临时参考'.encode('utf-8'),
    'display source caption')
rep('候选动作仅供生活方式自我观察参考，不构成医学或心理诊断；顾问终审发布后以顾问意见为准。'.encode('utf-8'),
    '候选动作仅供生活方式自我观察参考，不构成医学或心理诊断；C 级候选证据待验证、仅作生活化参考；顾问终审发布后以顾问意见为准。'.encode('utf-8'),
    'display note')

open(P, 'wb').write(b)
md5 = hashlib.md5(b).hexdigest()
print('NEW MD5=', md5, 'bytes=', len(b))
print('line endings: CRLF=%d LF=%d CR=%d bareLF=%d' % (
    b.count(b'\r\n'), b.count(b'\n'), b.count(b'\r'), b.count(b'\n') - b.count(b'\r\n')))
