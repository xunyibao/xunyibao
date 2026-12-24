# -*- coding: utf-8 -*-
"""实施：引擎按 caseIds 填 actions。二进制保真，唯一锚点，count断言。"""
import hashlib

P = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE_MD5 = '1b9862ded9c35f2dc9cb11b3007179b4'

b = open(P, 'rb').read()
assert hashlib.md5(b).hexdigest() == BASE_MD5, '基线指纹不符，停止'
s = b.decode('utf-8')
lf0, crlf0 = s.count('\n'), s.count('\r\n')

# ============ 改动1：插入辅助函数（四元组溯源标记之前） ============
anchor1 = '/* --- 四元组溯源：R10 --- */'
assert s.count(anchor1) == 1, '函数插入锚点不唯一'
fn = (
    '/* --- R19 方案层兑现：按 caseIds 取案例动作（只读；风险/未生效分支已提前 return 不会到此） --- */\r\r\n'
    'function chModelFillActions(caseIds,evidence){\r\r\n'
    ' var out=[];\r\r\n'
    ' if(evidence===\'C\'||!Array.isArray(caseIds)||!caseIds.length)return out;\r\r\n'
    ' var lib=(typeof chModelLiveCases===\'function\')?chModelLiveCases():[];\r\r\n'
    ' for(var i=0;i<caseIds.length;i++){\r\r\n'
    '  var cid=caseIds[i],cs=null;\r\r\n'
    '  for(var k=0;k<lib.length;k++){if(lib[k].id===cid){cs=lib[k];break;}}\r\r\n'
    '  if(!cs||cs.evidence===\'C\')continue;\r\r\n'
    '  var body=String(cs.action||\'\')+\' \'+String(cs.scene||\'\');\r\r\n'
    '  var bad=false;\r\r\n'
    '  for(var z=0;z<CH_ME_BAN_BOTH.length;z++){if(CH_ME_BAN_BOTH[z].test(body)){bad=true;break;}}\r\r\n'
    '  if(bad)continue;\r\r\n'
    '  if(/六维|五层|七魄|尸狗魄|伏矢魄|三魂七魄|算命|命运|吉凶/.test(body))continue;\r\r\n'
    '  out.push({caseId:cs.id,sCode:cs.sCode||\'\',scene:cs.scene||\'\',action:cs.action||\'\','
    'freq:cs.freq||\'\',evidence:cs.evidence||\'\',disclaimer:cs.disclaimer||CH_ME_DISCLAIM});\r\r\n'
    ' }\r\r\n'
    ' return out;\r\r\n'
    '}\r\r\n'
)
s = s.replace(anchor1, fn + anchor1, 1)

# ============ 改动2：调用行（base.ok=true; 之后） ============
anchor2 = "base.text=g.text;base.compliance='pass';base.ok=true;"
assert s.count(anchor2) == 1, '调用锚点不唯一'
call = "\r\r\n base.actions=chModelFillActions(base.caseIds,base.evidence);"
s = s.replace(anchor2, anchor2 + call, 1)

# ============ 写入前断言 ============
assert s.count('function chModelFillActions(') == 1, '函数定义应1处'
assert s.count('base.actions=chModelFillActions(') == 1, '调用应1处'
assert s.count('CH_MODEL_CASES_SEED') == 2, '案例库不应被动'
# 裸LF不变（新增段全是 \r\r\n）
assert (s.count('\n') - s.count('\r\n')) == (lf0 - crlf0), '裸LF被破坏'
# base.text / chModelSanitize / ring6 逐字不变（对比基线）
base = open(r'.engine_actions_baseline_20261222/index.html', 'rb').read().decode('utf-8')
for kw in ["base.text=g.text;base.compliance='pass';base.ok=true;",
           'function chModelSanitize(txt,viewMode){',
           'function ring6(m){',
           'var CH_MODEL_CASES_SEED=']:
    assert s.count(kw) == base.count(kw) == 1, '关键块被破坏: ' + kw

b2 = s.encode('utf-8')
open(P, 'wb').write(b2)
print('WROTE', P)
print('MD5', hashlib.md5(b2).hexdigest(), 'SIZE', len(b2))
print('line-endings CRLF/LF/CR:', b2.count(b'\r\n'), b2.count(b'\n'), b2.count(b'\r'))
