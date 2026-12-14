# -*- coding: utf-8 -*-
"""
HTML 无损清理器 v2（严格词法感知 + CRLF 保真）
原则：
1. 只删注释（JS // /* */、CSS /* */、HTML <!-- -->）
2. 只折叠"完全处于 code 状态"的行首/行尾空白与连续空行
3. 字符串/模板字符串/正则内的任何字符（含空白）原样保留
4. 输出统一 CRLF
"""
import re,sys,os

def lex(code):
    """扫描 JS，返回 (out_chars, prot_flags)；prot=True 表示该字符不可动"""
    out=[];prot=[];i=0;n=len(code);state='code';quote=None;esc=False
    in_regex=False;regex_esc=False;regex_class=False
    tmpl_depth=0
    def emit(c,p=False): out.append(c);prot.append(p)
    while i<n:
        c=code[i]
        if state=='code':
            if c=='/' and i+1<n and code[i+1]=='/':
                j=code.find('\n',i+2)
                if j<0:j=n
                i=j;continue
            if c=='/' and i+1<n and code[i+1]=='*':
                j=code.find('*/',i+2)
                if j<0:j=n-2
                i=j+2;continue
            # 正则判定：前一个有效字符
            prev=next((out[k] for k in range(len(out)-1,-1,-1) if not out[k].isspace()),None)
            regex=(c=='/' and (prev is None or (not (prev.isalnum() or prev in '_$)]}'))))
            if regex:
                state='regex';regex_esc=False;regex_class=False;emit(c,True);i+=1;continue
            if c in "'\"":
                state='str';quote=c;esc=False;emit(c,True);i+=1;continue
            if c=='`':
                state='tmpl';esc=False;emit(c,True);i+=1;continue
            emit(c,False);i+=1;continue
        if state=='regex':
            emit(c,True)
            if regex_esc:regex_esc=False
            elif c=='\\':regex_esc=True
            elif c=='[':regex_class=True
            elif c==']':regex_class=False
            elif c=='/' and not regex_class:
                state='code'
                while i+1<n and code[i+1].isalpha():
                    i+=1;emit(code[i],True)
            i+=1;continue
        if state=='str':
            emit(c,True)
            if esc:esc=False
            elif c=='\\':esc=True
            elif c==quote:state='code'
            i+=1;continue
        if state=='tmpl':
            emit(c,True)
            if esc:esc=False
            elif c=='\\':esc=True
            elif c=='`':state='code'
            elif c=='$' and i+1<n and code[i+1]=='{':
                emit('{',True);i+=2;state='tmpl_expr';tmpl_depth=1;continue
            i+=1;continue
        if state=='tmpl_expr':
            if c in "'\"`":
                q=c;emit(c,True);e=False;i+=1
                while i<n:
                    cc=code[i];emit(cc,True)
                    if e:e=False
                    elif cc=='\\':e=True
                    elif cc==q:break
                    i+=1
                i+=1;continue
            if c=='{':tmpl_depth+=1;emit(c,True);i+=1;continue
            if c=='}':
                tmpl_depth-=1;emit(c,True);i+=1
                if tmpl_depth==0:state='tmpl'
                continue
            if c=='/' and i+1<n and code[i+1]=='/':
                j=code.find('\n',i+2)
                if j<0:j=n
                i=j;continue
            if c=='/' and i+1<n and code[i+1]=='*':
                j=code.find('*/',i+2)
                if j<0:j=n-2
                i=j+2;continue
            emit(c,False);i+=1;continue
    return ''.join(out),prot

def fold_lines(text,prot):
    """按行折叠空白：仅在整行无保护字符时 strip"""
    # 以 \n 切，保留行内 \r 供后续统一
    lines=text.split('\n')
    plines=[];p=0
    for ln in lines:
        plines.append(prot[p:p+len(ln)]);p+=len(ln)+1
    res=[];blank_run=0
    for ln,fl in zip(lines,plines):
        if any(fl):
            res.append(ln);blank_run=0;continue
        st=ln.lstrip(' \t').rstrip(' \t\r')
        if not st:
            blank_run+=1
            if blank_run<=1:res.append('')
            continue
        blank_run=0;res.append(st)
    return '\n'.join(res)

def css_strip(code):
    out=[];i=0;n=len(code)
    while i<n:
        if code[i]=='/' and i+1<n and code[i+1]=='*':
            j=code.find('*/',i+2)
            if j<0:j=n-2
            i=j+2;continue
        out.append(code[i]);i+=1
    return ''.join(out)

def process(html):
    parts=[];last=0;report=[]
    pat=re.compile(r'(<script\b[^>]*>)([\s\S]*?)(</script>)|(<style\b[^>]*>)([\s\S]*?)(</style>)')
    for m in pat.finditer(html):
        parts.append(html[last:m.start()])
        if m.group(1):
            body,prot=lex(m.group(2))
            body=fold_lines(body,prot)
            parts.append(m.group(1)+body+m.group(3))
            report.append(('script',len(m.group(2)),len(body)))
        else:
            body=css_strip(m.group(5))
            parts.append(m.group(4)+body+m.group(6))
            report.append(('style',len(m.group(5)),len(body)))
        last=m.end()
    parts.append(html[last:])
    joined=''.join(parts)
    joined=re.sub(r'<!--(?:(?!-->).)*-->','',joined,flags=re.S)
    # CRLF 归一：所有裸 LF 补 \\r
    joined=re.sub(r'(?<!\r)\n','\r\n',joined)
    return joined,report

if __name__=='__main__':
    D=sys.argv[1];p=os.path.join(D,'index.html')
    raw=open(p,'rb').read();text=raw.decode('utf-8')
    new,report=process(text)
    print("BEFORE bytes",len(raw),"chars",len(text))
    print("AFTER chars",len(new),"saved chars",len(text)-len(new))
    print("bareLF after",new.count('\n')-new.count('\r\n'))
    for t,b,a in report[:6]:print(f"  {t} {b}->{a} saved={b-a}")
    print("blocks",len(report))
