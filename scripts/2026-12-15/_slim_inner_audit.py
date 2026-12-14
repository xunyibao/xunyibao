# -*- coding: utf-8 -*-
"""进入 _fcAfter 巨段内部，按函数声明切分，定位真正的大数据（题库/产品库/底库）"""
import re,os,json
from collections import Counter
D=r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
s=open(os.path.join(D,'index.html'),'rb').read().decode('utf-8')
main=max([m.group(2) for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script>',s)],key=len)
# _fcAfter 段起点
fc=main.find('var _fcAfter=null')
body=main[fc:]  # 1.25M

# 词法扫描：depth==0 的 function / var / const 声明
i=0;n=len(body);depth=0;state='code';quote=None;esc=False;starts=[]
while i<n:
    c=body[i]
    if state=='code':
        if c=='/' and i+1<n and body[i+1]=='/':
            j=body.find('\n',i+2); i=(j+1 if j>0 else n); continue
        if c=='/' and i+1<n and body[i+1]=='*':
            j=body.find('*/',i+2); i=(j+2 if j>0 else n); continue
        if c in "'\"`": quote=c;state='str';i+=1;continue
        if c in '([{': depth+=1;i+=1;continue
        if c in ')]}': depth=max(0,depth-1);i+=1;continue
        if depth==0:
            m=re.match(r'\b(?:async\s+)?function\s+([A-Za-z_$][\w$]*)',body[i:]) or \
              re.match(r'\b(?:var|const|let)\s+([A-Za-z_$][\w$]*)\s*=',body[i:]) or \
              re.match(r'\bwindow\.([A-Za-z_$][\w$]*)\s*=\s*function',body[i:])
            if m:
                starts.append((i,m.group(1)));i+=len(m.group(0));continue
        i+=1;continue
    if state=='str':
        if esc:esc=False
        elif c=='\\':esc=True
        elif c==quote:state='code'
        i+=1;continue

segs=[]
for k,(st,name) in enumerate(starts):
    en=starts[k+1][0] if k+1<len(starts) else len(body)
    segs.append({'name':name,'chars':en-st,'start':st,'head':body[st:st+90].replace('\n',' ')})
segs.sort(key=lambda x:-x['chars'])
print("fcAfter chars=",len(body),"top-level decls=",len(starts))
print(f"\n{'chars':>9}  name")
for g in segs[:40]:
    print(f"{g['chars']:>9}  {g['name']:<30} {g['head'][:55]}")
print("\nTOP10 SUM",sum(g['chars'] for g in segs[:10]))
print("ALL SUM",sum(g['chars'] for g in segs))
json.dump(segs,open('_slim_inner_segs.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
