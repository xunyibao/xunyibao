# -*- coding: utf-8 -*-
"""精确切出主引擎块内每个顶层 var/const 数据声明的完整范围，统计体积与引用次数"""
import re,os,json
from collections import Counter
D=r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
s=open(os.path.join(D,'index.html'),'rb').read().decode('utf-8')
# 主块 = 最大 script
main=max([m.group(2) for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script>',s)],key=len)
print("MAIN BLOCK chars=",len(main))

# 词法扫描找顶层 var/const/let 声明的起点（depth==0），并记录该声明到下一个顶层声明的范围
i=0;n=len(main);depth=0;state='code';quote=None;esc=False;starts=[]
while i<n:
    c=main[i]
    if state=='code':
        if c=='/' and i+1<n and main[i+1]=='/':
            j=main.find('\n',i+2); i=(j+1 if j>0 else n); continue
        if c=='/' and i+1<n and main[i+1]=='*':
            j=main.find('*/',i+2); i=(j+2 if j>0 else n); continue
        if c in "'\"`": quote=c;state='str';i+=1;continue
        if c in '([{': depth+=1;i+=1;continue
        if c in ')]}': depth=max(0,depth-1);i+=1;continue
        if depth==0:
            m=re.match(r'\b(?:var|const|let)\s+([A-Za-z_$][\w$]*)\s*=',main[i:])
            if m:
                starts.append((i,m.group(1)))
                i+=len(m.group(0));continue
        i+=1;continue
    if state=='str':
        if esc:esc=False
        elif c=='\\':esc=True
        elif c==quote:state='code'
        i+=1;continue

# 每段大小 = 到下一顶层声明起点
segs=[]
for k,(st,name) in enumerate(starts):
    en=starts[k+1][0] if k+1<len(starts) else len(main)
    seg=main[st:en]
    segs.append({'name':name,'chars':en-st,'start':st,'head':seg[:100].replace('\n',' ')})

# 引用次数：变量名在整份 HTML 全文出现次数（含定义）
full=s
occ=Counter(re.findall(r'\b[A-Za-z_$][\w$]*\b',full))
for g in segs: g['occ']=occ[g['name']]

segs.sort(key=lambda x:-x['chars'])
print("\n=== TOP 45 数据段（按体积） ===")
print(f"{'chars':>9} {'occ':>5}  name")
for g in segs[:45]:
    print(f"{g['chars']:>9} {g['occ']:>5}  {g['name']:<28} {g['head'][:50]}")
print("\nTOP10 SUM",sum(g['chars'] for g in segs[:10]))
print("TOP20 SUM",sum(g['chars'] for g in segs[:20]))
print("ALL SEGS",len(segs),"SUM",sum(g['chars'] for g in segs))
json.dump(segs,open('_slim_data_segs.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print("SAVED _slim_data_segs.json")
