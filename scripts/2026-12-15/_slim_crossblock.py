# -*- coding: utf-8 -*-
"""跨 script 块依赖取证：检测每个块引用了哪些外部定义的名字"""
import re,os,json
D=r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
html=open(os.path.join(D,'index.html'),'rb').read().decode('utf-8')
blocks=[]
for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script>',html):
    if re.search(r'\bsrc\s*=',m.group(1)):continue
    blocks.append(m.group(2))
# 每块定义/引用
def defs_of(b):
    d=set()
    for f in re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',b):d.add(f)
    for f in re.findall(r'\bwindow\.([A-Za-z_$][\w$]*)\s*=\s*function',b):d.add(f)
    for f in re.findall(r'\bvar\s+([A-Za-z_$][\w$]*)\s*=\s*function',b):d.add(f)
    for v in re.findall(r'\bvar\s+([A-Za-z_$][\w$]*)\s*=',b):d.add(v)
    return d
def refs_of(b):
    return set(re.findall(r'\b([A-Za-z_$][\w$]*)\b',b))
defs=[defs_of(b) for b in blocks]
refs=[refs_of(b) for b in blocks]
# 全局定义集合
global_defs=set().union(*defs)
# 每块：引用了外部定义但本块未定义的名字
cross={}
for i,(d,r) in enumerate(zip(defs,refs)):
    ext=(r & global_defs) - d
    if ext:cross[i]=sorted(ext)
print("blocks",len(blocks))
print("global_defs",len(global_defs))
print("blocks with cross-block refs",len(cross))
tot=set()
for i,names in cross.items():
    tot.update(names)
    if len(names)>0:
        print(f"  block#{i} refs {len(names)} external:",', '.join(names[:12]),'...' if len(names)>12 else '')
print("TOTAL distinct cross-referenced names",len(tot))
json.dump({'cross':{str(k):v for k,v in cross.items()},'total_names':sorted(tot)},open('_slim_crossblock.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print("SAVED")
