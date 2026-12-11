# -*- coding: utf-8 -*-
"""精确核对：占位循环注册的 kind + 字面量覆盖；判定每个 kind 最终是否占位。只读。"""
import re
CUR=r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
with open(CUR,'rb') as f: t=f.read().decode('utf-8','replace')

def objbody(varname):
    m=re.search(r'var\s+'+varname+r'\s*=\s*\{',t)
    if not m: return ''
    start=m.end(); depth=1; i=start
    while i<len(t) and depth>0:
        if t[i]=='{':depth+=1
        elif t[i]=='}':depth-=1
        i+=1
    return t[start:i-1]

navkind=objbody('CH_NAV_KIND')
navtitle=objbody('CH_NAV_TITLE')
kv=dict(re.findall(r"(\w+)\s*:\s*'([^']+)'",navkind))
titlekeys=re.findall(r"([\w:]+)\s*:",navtitle)

print('=== CH_NAV_KIND (tab -> kind) ===')
for k,v in kv.items(): print(f'  {k:14s} -> {v}')
print('\n=== CH_NAV_TITLE keys（占位循环注册的全部 kind）===')
print(' ',titlekeys)

# 字面量真实覆盖
real={}
for m in re.finditer(r"chPanelMount\(\s*['\"]([^'\"]+)['\"]\s*,\s*\{[^\n]*?render\s*:\s*function\s*\(\)\s*\{\s*return\s+([A-Za-z_$][\w$]*)",t):
    real[m.group(1)]=m.group(2)

# 占位循环只注册 CH_NAV_TITLE 里、且未被真实覆盖的
print('\n=== 更多菜单 7 项最终落点 ===')
MENU=[('快查·34项','jiadao'),('探微·三阶段','tanwei'),('问道','wendao'),
      ('微壹生','weiyisheng'),('能量站','products'),('家主页','dashboard'),('创业者','l3wb')]
for label,tab in MENU:
    kind=kv.get(tab,'?')
    if kind in real:
        state='真实内容 ('+real[kind]+')'
    elif kind in titlekeys:
        state='⚠占位 chNavPh（"内容正在统一迁入"）'
    else:
        state='⚠未注册'
    print(f'  {label:14s} tab={tab:13s} kind={kind:18s} -> {state}')

print('\n=== 所有占位 kind（在 TITLE 里但无真实覆盖）===')
ph=[k for k in titlekeys if k not in real]
print(' ',ph)
print('\n=== 真实内容 kind ===')
print(' ',sorted(real))
