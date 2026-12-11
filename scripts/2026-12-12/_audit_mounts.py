# -*- coding: utf-8 -*-
"""核对每个 chPanelMount(kind) 最终 render 指向：占位(chNavPh) 还是真实内容。只读。"""
import re
CUR=r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
with open(CUR,'rb') as f: t=f.read().decode('utf-8','replace')
lines=t.split('\n')

# 抓所有 chPanelMount('kind',{...}) 的行
mounts=[]
for i,l in enumerate(lines,1):
    for m in re.finditer(r"chPanelMount\(\s*['\"]([^'\"]+)['\"]\s*,\s*\{([^\n]*)",l):
        kind=m.group(1); rest=m.group(2)
        # render 指向
        rr=re.search(r'render\s*:\s*function\s*\(\)\s*\{\s*return\s+([A-Za-z_$][\w$]*)',rest)
        render=rr.group(1) if rr else ('?')
        mounts.append((i,kind,render))

print('=== 全部 chPanelMount（按出现顺序，后定义覆盖前者）===')
for i,k,r in mounts:
    print(f'  L{i:<6} kind={k:20s} render={r}')

# 最终态：同名 kind 取最后一次
final={}
for i,k,r in mounts: final[k]=(i,r)
print('\n=== 最终生效的 kind -> render ===')
placeholder_kinds=[]
for k,(i,r) in sorted(final.items()):
    tag=''
    if r=='chNavPh' or r=='?': tag='  ⚠占位/未知'
    print(f'  {k:20s} -> {r:20s} (L{i}){tag}')
    if tag: placeholder_kinds.append(k)
print('\n=== 仍是占位/未知的 kind ===')
print(' ',placeholder_kinds)

# CH_NAV_KIND 映射（更多菜单 7 项）
m=re.search(r'var CH_NAV_KIND=\{(.*?)\};',t,re.S)
print('\n=== CH_NAV_KIND（更多菜单 → kind）===')
if m:
    for mm in re.finditer(r"(\w+)\s*:\s*'([^']+)'",m.group(1)):
        tab,kind=mm.group(1),mm.group(2)
        fr=final.get(kind,('?','未注册'))
        print(f'  tab={tab:14s} kind={kind:18s} render={fr[1]:14s} {"⚠占位" if fr[1] in ("chNavPh","?","未注册") else "OK"}')
