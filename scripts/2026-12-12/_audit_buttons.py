# -*- coding: utf-8 -*-
"""按钮审计：提取当前真源 vs 改造前备份的全部 onclick 调用与按钮文本，做结构化对照。只读，不改任何源。"""
import re, sys, io, collections

CUR = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
OLD = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_bak_chathome_20261210_110000\_publish_relay_oldcloud_export\index.html"

def load(p):
    with open(p, 'rb') as f:
        raw = f.read()
    return raw.decode('utf-8', 'replace')

def calls(text):
    # onclick="..." / onclick=\'...\' / onclick=\\"...\\"  三种形态
    out = []
    pats = [
        r'onclick\s*=\s*"([^"]*)"',
        r"onclick\s*=\s*'([^']*)'",
        r'onclick\s*=\s*\\"([^"]*)\\"',
        r"onclick\s*=\s*\\'([^']*)\\'",
    ]
    for pat in pats:
        for m in re.finditer(pat, text):
            out.append(m.group(1))
    # 去重保序
    seen=set(); res=[]
    for c in out:
        c=c.strip()
        if c and c not in seen:
            seen.add(c); res.append(c)
    return res

def fnnames(exprs):
    c=collections.Counter()
    for e in exprs:
        # 抓所有 identifier( 调用
        for m in re.finditer(r'([A-Za-z_$][\w$]*)\s*\(', e):
            c[m.group(1)]+=1
    return c

def buttons(text):
    # 抓 <button ... onclick="..." ...>TEXT</button>
    res=[]
    pat = re.compile(r'<button\b([^>]*)>(.*?)</button>', re.S)
    for m in pat.finditer(text):
        attrs=m.group(1); inner=m.group(2)
        oc=re.search(r'onclick\s*=\s*(?:\\?["\'])(.*?)(?:\\?["\'])', attrs)
        ocv=oc.group(1) if oc else ''
        txt=re.sub(r'<[^>]+>','',inner)
        txt=re.sub(r'\s+',' ',txt).strip()
        res.append((ocv.strip(), txt[:40]))
    return res

def main():
    cur=load(CUR); old=load(OLD)
    cc=calls(cur); oc=calls(old)
    cf=fnnames(cc); of=fnnames(oc)
    print('=== 当前真源 onclick 表达式数:', len(cc))
    print('=== 改造前备份 onclick 表达式数:', len(oc))
    print()
    print('=== 当前界面调用的函数名（次数）===')
    for k,v in sorted(cf.items()):
        print(f'  {k:28s} {v}')
    print()
    print('=== 改造前界面调用的函数名（次数）===')
    for k,v in sorted(of.items()):
        print(f'  {k:28s} {v}')
    print()
    print('=== 旧有而今无的函数名（未迁移候选）===')
    onlyold=sorted(set(of)-set(cf))
    for k in onlyold:
        print(f'  {k:28s} old={of[k]}')
    print()
    print('=== 新增的函数名（本次改造引入）===')
    onlynew=sorted(set(cf)-set(of))
    for k in onlynew:
        print(f'  {k:28s} cur={cf[k]}')

if __name__=='__main__':
    main()
