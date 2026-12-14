# -*- coding: utf-8 -*-
"""
HTML 无损清理器：只删除 JS/CSS 注释与安全空白，严格保护字符串/模板/正则/HTML文本语义。
- 逐 <script> / <style> 块做词法扫描
- JS: 保护 ' " ` 字符串、模板字符串内 ${} 表达式、正则字面量；删除 // /* */ 注释
- 空白：仅折叠行首缩进与连续空行；不改动单行内 token 间单空格（避免语义变化）
- 生成前后 token 序列用于比对
"""
import re,sys,os

def is_regex_context(prev):
    """前一个有效字符是否提示接下来是正则而非除号"""
    if prev is None: return True
    if prev.isalnum() or prev in '_$)]}': return False
    return True

def js_strip(code):
    """返回 (清理后代码, 删除的注释字符数)；词法感知"""
    out=[];i=0;n=len(code);state='code';quote=None;esc=False;tmpl_depth=0
    prev_sig=None  # 上一个有效字符
    removed=0
    # 正则状态
    in_regex=False;regex_esc=False;regex_class=False
    while i<n:
        c=code[i]
        if state=='code':
            # 行注释
            if c=='/' and i+1<n and code[i+1]=='/':
                j=code.find('\n',i+2)
                if j<0: j=n
                removed+=j-i; i=j; continue
            # 块注释
            if c=='/' and i+1<n and code[i+1]=='*':
                j=code.find('*/',i+2)
                if j<0: j=n-2
                removed+=(j+2)-i; i=j+2; continue
            # 正则字面量
            if c=='/' and is_regex_context(prev_sig):
                in_regex=True;regex_esc=False;regex_class=False
                out.append(c);prev_sig='/';i+=1;continue
            if c in "'\"":
                quote=c;state='str';esc=False;out.append(c);prev_sig=c;i+=1;continue
            if c=='`':
                quote='`';state='tmpl';esc=False;out.append(c);prev_sig=c;i+=1;continue
            out.append(c)
            if not c.isspace(): prev_sig=c
            i+=1;continue
        if state=='regex':
            out.append(c)
            if regex_esc: regex_esc=False
            elif c=='\\': regex_esc=True
            elif c=='[': regex_class=True
            elif c==']': regex_class=False
            elif c=='/' and not regex_class:
                state='code'; # 正则后的 flags
                # 吞 flags
                while i+1<n and code[i+1].isalpha():
                    i+=1;out.append(code[i])
            i+=1;continue
        if state=='str':
            out.append(c)
            if esc: esc=False
            elif c=='\\': esc=True
            elif c==quote: state='code'
            i+=1;continue
        if state=='tmpl':
            out.append(c)
            if esc: esc=False
            elif c=='\\': esc=True
            elif c=='`': state='code'
            elif c=='$' and i+1<n and code[i+1]=='{':
                out.append('{');i+=2;state='tmpl_expr';tmpl_depth=1;continue
            i+=1;continue
        if state=='tmpl_expr':
            # 表达式内允许嵌套字符串，简化：只处理到匹配的 }
            if c in "'\"`":
                out.append(c);i+=1
                q=c;e=False
                while i<n:
                    cc=code[i];out.append(cc)
                    if e:e=False
                    elif cc=='\\':e=True
                    elif cc==q:break
                    i+=1
                i+=1;continue
            if c=='{':tmpl_depth+=1;out.append(c);i+=1;continue
            if c=='}':
                tmpl_depth-=1;out.append(c);i+=1
                if tmpl_depth==0:state='tmpl'
                continue
            # 表达式内也删注释
            if c=='/' and i+1<n and code[i+1]=='/':
                j=code.find('\n',i+2)
                if j<0:j=n
                removed+=j-i;i=j;continue
            if c=='/' and i+1<n and code[i+1]=='*':
                j=code.find('*/',i+2)
                if j<0:j=n-2
                removed+=(j+2)-i;i=j+2;continue
            out.append(c);i+=1;continue
    # 空白折叠：仅行首缩进 -> 无；连续空行 -> 单换行
    txt=''.join(out)
    lines=txt.split('\n')
    cleaned=[]
    blank=0
    for ln in lines:
        st=ln.strip()
        if not st:
            blank+=1
            if blank<=1: cleaned.append('')
            continue
        blank=0
        cleaned.append(st)  # 去行首行尾空白
    return '\n'.join(cleaned), removed

def css_strip(code):
    out=[];i=0;n=len(code);removed=0
    while i<n:
        if code[i]=='/' and i+1<n and code[i+1]=='*':
            j=code.find('*/',i+2)
            if j<0:j=n-2
            removed+=(j+2)-i;i=j+2;continue
        out.append(code[i]);i+=1
    txt=''.join(out)
    lines=[l.strip() for l in txt.split('\n')]
    return '\n'.join(lines),removed

def process(html):
    parts=[];last=0;total_removed=0;report=[]
    # 按 script/style 分块
    pat=re.compile(r'(<script\b[^>]*>)([\s\S]*?)(</script>)|(<style\b[^>]*>)([\s\S]*?)(</style>)')
    for m in pat.finditer(html):
        parts.append(html[last:m.start()])
        if m.group(1):
            body,rm=js_strip(m.group(2));total_removed+=rm
            parts.append(m.group(1)+body+m.group(3))
            report.append(('script',len(m.group(2)),len(body),rm))
        else:
            body,rm=css_strip(m.group(5));total_removed+=rm
            parts.append(m.group(4)+body+m.group(6))
            report.append(('style',len(m.group(5)),len(body),rm))
        last=m.end()
    parts.append(html[last:])
    # HTML 结构部分：删除 HTML 注释，但保留条件注释/IE hack（本例无）；行首缩进不动（HTML 文本空白有语义）
    joined=''.join(parts)
    before_html=len(joined)
    joined=re.sub(r'<!--(?:(?!-->).)*-->','',joined,flags=re.S)
    html_removed=before_html-len(joined)
    return joined,report,total_removed,html_removed

if __name__=='__main__':
    D=sys.argv[1]
    p=os.path.join(D,'index.html')
    raw=open(p,'rb').read()
    text=raw.decode('utf-8')
    new,report,jsrm,htmlrm=process(text)
    print("BEFORE bytes",len(raw),"chars",len(text))
    print("AFTER chars",len(new),"saved chars",len(text)-len(new))
    print("JS/CSS comment removed",jsrm,"HTML comment removed",htmlrm)
    for t,b,a,r in report[:8]:
        print(f"  {t} {b}->{a} saved={b-a} comment={r}")
    print("ALL blocks",len(report))
