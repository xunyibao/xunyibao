# -*- coding: utf-8 -*-
"""verify + mutant：结构断言与变异零假绿。只读当前真源，不写文件。"""
import re, hashlib, sys
P=r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
raw=open(P,'rb').read()
t=raw.decode('utf-8')
cur_md5=hashlib.md5(raw).hexdigest()

PASS=[]; FAIL=[]
def ck(name,cond): (PASS if cond else FAIL).append(name)

# ---- 抽出 chMenuFixScript 块 ----
m=re.search(r'<script id="chMenuFixScript">(.*?)</script>',t,re.S)
ck('块存在且唯一', len(re.findall(r'id="chMenuFixScript"',t))==1)
ck('块可提取', bool(m))
block=m.group(1) if m else ''

idx=t.find('id="chMenuFixScript"'); body_idx=t.rfind('</body>')
ck('块位于 </body> 前', idx<body_idx)
first_script_end=t.find('</script>',t.find('<script id="chScript">'))
ck('块不在主脚本 chScript 内', first_script_end<idx)
ck("源码完整性 h+='</body></html>'", "h+='</body></html>'" in t)

# REAL 映射：用源码精确字面文本（含单引号的值由双引号包裹）
REAL_LITERAL={
 'topics':"'topics':'chatHomeTest()'",
 'stage:tanwei':'\'stage:tanwei\':"chv3Scene(\'tanwei\')"',
 'stage:wendao':'\'stage:wendao\':"chv3Scene(\'wendao\')"',
 'stage:weiyisheng':'\'stage:weiyisheng\':"chv3Scene(\'weiyisheng\')"',
 'home':'\'home\':"chatHomeGo(\'dashboard\')"',
}
for k,lit in REAL_LITERAL.items(): ck(f'REAL[{k}] 精确', lit in block)
ck('energy 未被改写', "'energy':" not in block)
ck('role 未被改写', "'role':" not in block)
ck('data-chpanel-kind 识别', "getAttribute('data-chpanel-kind')" in block)
ck('onclick fallback', "getAttribute('onclick')" in block)
ck('TABKIND 映射存在', 'var TABKIND=' in block)
for fn in ['chPanelOpen','chNavRewrite','chNavSide','chatHomeShow','chv3Scene','chatHomeGo']:
    ck(f'不覆盖 {fn}', not re.search(r'\b'+fn+r'\s*=\s*function', block))
ck('幂等标记 data-chmenu-real', "setAttribute('data-chmenu-real','1')" in block)

fam=open(P.replace('index.html','family.html'),'rb').read()
ck('双副本逐字节全等', fam==raw)
ck('无裸 LF', raw.count(b'\n')==raw.count(b'\r\n'))
ck('指纹已变更', cur_md5!='85af7bf50de12ca1fdad65869bd3133e')

print(f'=== verify: {len(PASS)} passed, {len(FAIL)} failed, md5={cur_md5}')
for f in FAIL: print('  FAIL:',f)

# ---------------- mutant：变异零假绿 ----------------
# 基线断言函数：每个都必须为 True（否则是假绿，直接报错）
def assertions(b):
    a={}
    for k,lit in REAL_LITERAL.items(): a['REAL['+k+']']=(lit in b)
    a['no_energy']=("'energy':" not in b)
    a['no_role']=("'role':" not in b)
    a['kind_mark']=("getAttribute('data-chpanel-kind')" in b)
    return a

base=assertions(block)
baseline_bad=[k for k,v in base.items() if not v]
print(f'=== mutant 基线自检: {len(base)-len(baseline_bad)}/{len(base)} 全绿', ('❌假绿:'+str(baseline_bad)) if baseline_bad else 'OK')

MUTS=[]
for k,lit in REAL_LITERAL.items():
    mb=block.replace(lit, lit.split(':')[0]+':\'MUTATED\'')
    MUTS.append((f'篡改 {k} 映射', mb, 'REAL['+k+']'))
MUTS.append(('加入 energy 改写', block.replace("'home':\"chatHomeGo('dashboard')\"", "'home':\"chatHomeGo('dashboard')\",\n    'energy':'MUT'"), 'no_energy'))
MUTS.append(('去掉 kind 识别', block.replace("kind=(b&&b.getAttribute&&b.getAttribute('data-chpanel-kind'))||''", "kind=''"), 'kind_mark'))
MUTS.append(('改 kind 名', block.replace("'stage:tanwei'", "'stage:MUTTED'"), 'REAL[stage:tanwei]'))

mm_pass=0; mm_fail=[]
for name,mb,key in MUTS:
    res=assertions(mb)
    if not res.get(key,True): mm_pass+=1
    else: mm_fail.append(name)
print(f'=== mutant: {mm_pass}/{len(MUTS)} 捕获, 逃逸 {len(mm_fail)}')
for f in mm_fail: print('  ESCAPE:',f)

ok = not FAIL and not baseline_bad and not mm_fail and mm_pass==len(MUTS)
print('RESULT:', 'ALL GREEN' if ok else 'NOT GREEN')
sys.exit(0 if ok else 1)
