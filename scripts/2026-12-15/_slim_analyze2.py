import re,os
D=r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
s=open(os.path.join(D,'index.html'),'rb').read().decode('utf-8')
blocks=[m.group(2) for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script>',s)]
main=max(blocks,key=len)
print("MAIN BLOCK CHARS",len(main))

def toplevel_spans(code):
    """返回顶层语句起点列表（分号或定义后），括号/引号感知"""
    i=0;n=len(code);depth=0;state='code';quote=None;esc=False;starts=[0]
    while i<n:
        c=code[i]
        if state=='code':
            if c=='/' and i+1<n and code[i+1]=='/':state='line';i+=2;continue
            if c=='/' and i+1<n and code[i+1]=='*':state='block';i+=2;continue
            if c in "'\"`":quote=c;state='str';i+=1;continue
            if c in '([{':depth+=1;i+=1;continue
            if c in ')]}':depth=max(0,depth-1);i+=1;continue
            if c==';' and depth==0:
                starts.append(i+1)
            elif c=='}' and False:pass
            i+=1;continue
        if state=='line':
            if c=='\n':state='code';starts.append(i+1)
            i+=1;continue
        if state=='block':
            if c=='*' and i+1<n and code[i+1]=='/':state='code';i+=2;continue
            i+=1;continue
        if state=='str':
            if esc:esc=False;i+=1;continue
            if c=='\\':esc=True;i+=1;continue
            if c==quote:state='code';i+=1;continue
            i+=1;continue
    return starts

spans=toplevel_spans(main)
segs=[]
for j,st in enumerate(spans):
    en=spans[j+1] if j+1<len(spans) else len(main)
    chunk=main[st:en]
    # 提取该段声明名
    m=re.match(r'\s*(?:var|let|const)\s+([A-Za-z_$][\w$]*)',chunk) or re.match(r'\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)',chunk) or re.match(r'\s*window\.([A-Za-z_$][\w$]*)',chunk)
    name=m.group(1) if m else '?'
    segs.append((en-st,name,st))
segs.sort(reverse=True)
print("=== TOP 40 顶层段（真实完整范围） ===")
for sz,name,st in segs[:40]:
    line=main[:st].count('\n')+1
    print(f" {sz:>8} {name:<26} @mainline~{line}")
print("TOP10 SUM",sum(x[0] for x in segs[:10]))
print("TOP20 SUM",sum(x[0] for x in segs[:20]))
