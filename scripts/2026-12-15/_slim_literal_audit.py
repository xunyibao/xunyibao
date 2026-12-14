# -*- coding: utf-8 -*-
"""扫描主块内所有 `NAME = <literal>` 赋值，精确测量字面量字节；并比对外部JS重复数据"""
import re,os,json
from collections import Counter
D=r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
s=open(os.path.join(D,'index.html'),'rb').read().decode('utf-8')
main=max([m.group(2) for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script>',s)],key=len)

def literal_end(code,st):
    """从 st 处的 [ { ' " ` 开始，返回字面量结束位置（词法感知）"""
    op=code[st]
    close={'[':']','{':'}',"'":"'",'"':'"','`':'`'}[op]
    if op in "'\"`":
        q=op;i=st+1;esc=False
        while i<len(code):
            c=code[i]
            if esc:esc=False
            elif c=='\\':esc=True
            elif c==q:return i+1
            i+=1
        return len(code)
    depth=0;i=st;state='code';q=None;esc=False
    while i<len(code):
        c=code[i]
        if state=='code':
            if c in "'\"`":q=c;state='str';i+=1;continue
            if c==op:depth+=1
            elif c==close:
                depth-=1
                if depth==0:return i+1
            i+=1;continue
        if state=='str':
            if esc:esc=False
            elif c=='\\':esc=True
            elif c==q:state='code'
            i+=1;continue
    return len(code)

# 找所有 NAME = [ { ' " ` 赋值（含 var/const/let 和裸赋值）
pat=re.compile(r'(?:(?:var|const|let)\s+)?([A-Za-z_$][\w$]*)\s*=\s*([\{\[\'\"])')
lits=[]
for m in pat.finditer(main):
    st=m.start(2)
    en=literal_end(main,st)
    ln=en-st
    if ln<800:continue
    name=m.group(1)
    lits.append({'name':name,'chars':ln,'start':st,'op':m.group(2),'head':main[st:st+60].replace('\n',' ')})
# 去重同名（保留最大）
byname={}
for g in lits:
    if g['name'] not in byname or g['chars']>byname[g['name']]['chars']:
        byname[g['name']]=g
lits=sorted(byname.values(),key=lambda x:-x['chars'])
occ=Counter(re.findall(r'\b[A-Za-z_$][\w$]*\b',main))
for g in lits:g['occ']=occ[g['name']]

print("MAIN chars=",len(main),"literals>=800:",len(lits))
print(f"\n{'chars':>8} {'occ':>4} name")
for g in lits[:35]:
    print(f"{g['chars']:>8} {g['occ']:>4} {g['name']:<26} {g['head'][:45]}")
print("\nTOP10 SUM",sum(g['chars'] for g in lits[:10]))
print("TOP20 SUM",sum(g['chars'] for g in lits[:20]))
print("ALL LITS SUM",sum(g['chars'] for g in lits))

# 外部JS重复检查
exts={}
for f in os.listdir(D):
    if f.endswith('.js'):
        ext=open(os.path.join(D,f),'rb').read().decode('utf-8','ignore')
        exts[f]=ext
print("\n=== 外部JS大小 ===")
for f,e in sorted(exts.items(),key=lambda x:-len(x[1])):
    print(f"  {len(e):>8} {f}")
print("\n=== 大数据名在外部JS出现（可外置/去重候选） ===")
for g in lits[:35]:
    hits=[(f,exts[f].count(g['name'])) for f in exts if g['name'] in exts[f]]
    if hits:
        print(f"  {g['name']:<26} html={g['chars']:>7} ext={hits}")
json.dump(lits,open('_slim_literals.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
