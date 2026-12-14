# -*- coding: utf-8 -*-
"""全量内联事件/跨块引用取证：提取所有不能改名的全局标识符"""
import re,os,json,sys
D=r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export"
p=os.path.join(D,'index.html')
html=open(p,'rb').read().decode('utf-8')

report={'inline_handlers':{},'window_refs':set(),'script_src_funcs':set(),'all_defs':set(),'string_eval':set()}

# 1) 所有内联事件处理器 onXXX="..."
ev_attr=re.compile(r'\bon(?:click|change|input|submit|load|error|key\w*|mouse\w*|focus|blur|touch\w*|scroll|dblclick|contextmenu|drag\w*|pointer\w*)\s*=\s*["\']([^"\']*)["\']',re.I)
inline_calls=set()
for m in ev_attr.finditer(html):
    code=m.group(1)
    # 提取被调函数名
    for f in re.findall(r'\b([A-Za-z_$][\w$]*)\s*\(',code):
        inline_calls.add(f)
    # 提取所有裸标识符（可能是参数里的函数引用）
    for ident in re.findall(r'\b([A-Za-z_$][\w$]*)\b',code):
        if ident not in ('return','this','event','true','false','null','if','else','typeof','new','var','let','const','function'):
            report['inline_handlers'].setdefault(ident,0)
            report['inline_handlers'][ident]+=1

# 2) window.XXX 引用（HTML 全文）
for w in re.findall(r'\bwindow\.([A-Za-z_$][\w$]*)',html):
    report['window_refs'].add(w)

# 3) script 块内的定义（顶层 function + window.X=function + var X=function）
defs=set()
for m in re.finditer(r'<script\b[^>]*>([\s\S]*?)</script>',html):
    b=m.group(1)
    for f in re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',b):defs.add(f)
    for f in re.findall(r'\bwindow\.([A-Za-z_$][\w$]*)\s*=\s*function',b):defs.add(f)
    for f in re.findall(r'\bvar\s+([A-Za-z_$][\w$]*)\s*=\s*function',b):defs.add(f)
report['all_defs']=defs

# 4) 字符串动态调用：setTimeout('xxx(...)'), eval, 'onclick=...'
for m in re.finditer(r'(?:setTimeout|setInterval|eval|Function)\s*\(\s*["\']([^"\']+)["\']',html):
    for f in re.findall(r'\b([A-Za-z_$][\w$]*)\s*\(',m.group(1)):
        report['string_eval'].add(f)

# 5) 交叉验证：内联调用的函数是否有定义
inline_defs=inline_calls & defs
inline_undef=inline_calls - defs

print("=== 内联事件处理器 ===")
print("事件属性中调用的函数名总数",len(inline_calls))
print("有定义",len(inline_defs),"无定义(可能是内置/局部)",len(inline_undef))
print("内联调用且已定义的函数（必须保留原名）:")
print("  ",', '.join(sorted(inline_defs)))
print()
print("无定义的内联调用:")
print("  ",', '.join(sorted(inline_undef)))
print()
print("=== window.XXX 引用 ===",len(report['window_refs']))
print("  ",', '.join(sorted(report['window_refs'])[:60]))
print("...共",len(report['window_refs']))
print()
print("=== 字符串动态调用 ===",sorted(report['string_eval']))
print()
print("=== 顶层定义总数 ===",len(defs))

# 保存取证结果
out={
 'inline_calls':sorted(inline_calls),
 'inline_defs':sorted(inline_defs),
 'inline_undef':sorted(inline_undef),
 'window_refs':sorted(report['window_refs']),
 'string_eval':sorted(report['string_eval']),
 'all_defs':sorted(defs),
}
json.dump(out,open('_slim_onclick_audit.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print("\nSAVED _slim_onclick_audit.json")
