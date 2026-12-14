import re,os,json
D=r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
s=open(os.path.join(D,'index.html'),'rb').read().decode('utf-8')

# 提取所有 script 块
blocks=[]
for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script>',s):
    blocks.append({'start':m.start(),'body_start':m.start(2),'body':m.group(2),'attr':m.group(1)})

def scan_toplevel_funcs(code):
    """括号深度追踪，忽略字符串/注释，返回顶格(depth0)的 function/var/const/let 声明位置"""
    i=0;n=len(code);depth=0;state='code';decls=[]
    quote=None;esc=False
    while i<n:
        c=code[i]
        if state=='code':
            if c=='/' and i+1<n and code[i+1]=='/':
                state='line';i+=2;continue
            if c=='/' and i+1<n and code[i+1]=='*':
                state='block';i+=2;continue
            if c in "'\"`":
                quote=c;state='str';i+=1;continue
            if c=='{': depth+=1;i+=1;continue
            if c=='}': depth=max(0,depth-1);i+=1;continue
            if depth==0:
                m=re.match(r'(?:async\s+)?function\s+([A-Za-z_$][\w$]*)',code[i:])
                if m:
                    decls.append(('func',m.group(1),i));i+=len(m.group(0));continue
                m=re.match(r'(?:var|let|const)\s+([A-Za-z_$][\w$]*)',code[i:])
                if m:
                    decls.append(('var',m.group(1),i));i+=len(m.group(0));continue
                m=re.match(r'window\.([A-Za-z_$][\w$]*)\s*=\s*function',code[i:])
                if m:
                    decls.append(('winfn',m.group(1),i));i+=len(m.group(0));continue
            i+=1;continue
        if state=='line':
            if c=='\n':state='code'
            i+=1;continue
        if state=='block':
            if c=='*' and i+1<n and code[i+1]=='/':state='code';i+=2;continue
            i+=1;continue
        if state=='str':
            if esc:esc=False;i+=1;continue
            if c=='\\':esc=True;i+=1;continue
            if c==quote:state='code';i+=1;continue
            i+=1;continue
    return decls

# 全局收集：按 script 块顺序，函数名 -> 定义列表
allfn={}
for bi,b in enumerate(blocks):
    for kind,name,pos in scan_toplevel_funcs(b['body']):
        if kind in ('func','winfn'):
            allfn.setdefault(name,[]).append((bi,pos))

# 被覆盖的定义：非最后一次的 func/winfn
dup=[]
for name,lst in allfn.items():
    if len(lst)>1:
        for bi,pos in lst[:-1]:  # 前面的都是被覆盖
            dup.append((name,bi,pos))
print("TOTAL unique fn names",len(allfn))
print("DUP overridden defs count",len(dup))

# 估算每个定义体大小：从 pos 到该块内下一个 top-level decl 或块尾
def body_size(bi,pos):
    code=blocks[bi]['body']
    ds=scan_toplevel_funcs(code)
    nxt=len(code)
    for k,n,p in ds:
        if p>pos: nxt=p;break
    return nxt-pos

dup.sort(key=lambda x:-body_size(x[1],x[2]))
tot=sum(body_size(b,p) for n,b,p in dup)
print("OVERRIDDEN BODY BYTES TOTAL",tot)
print("=== TOP 40 overridden defs ===")
for n,b,p in dup[:40]:
    print(f" {body_size(b,p):>7}  block#{b:<2} {n}")
