# -*- coding: utf-8 -*-
"""审计2：提取所有函数定义；对每个 onclick 顶层调用做存在性检查，锁定'点了没反应'真凶。只读。"""
import re, collections

CUR = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
OLD = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_bak_chathome_20261210_110000\_publish_relay_oldcloud_export\index.html"

def load(p):
    with open(p,'rb') as f: return f.read().decode('utf-8','replace')

# JS 内建 / 全局 / 关键字，不算失效
BUILTIN=set('''String Number Boolean Array Object Math JSON Date RegExp Promise Set Map
parseInt parseFloat isNaN encodeURIComponent decodeURIComponent alert confirm prompt
setTimeout setInterval clearTimeout clearInterval console function return if else
catch typeof new void this back enter click full true false null undefined
window document location history sessionStorage localStorage parent top self
CustomEvent Event Error escape unescape eval require exports module'''.split())

def defs(text):
    s=set()
    # function NAME(
    for m in re.finditer(r'function\s+([A-Za-z_$][\w$]*)\s*\(', text): s.add(m.group(1))
    # NAME = function( / NAME=function(
    for m in re.finditer(r'(?:var\s+|window\.|this\.)?([A-Za-z_$][\w$]*)\s*=\s*function\s*\(', text): s.add(m.group(1))
    # NAME = (...)=>  / const NAME=()=>
    for m in re.finditer(r'(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\()', text): s.add(m.group(1))
    # NAME: function(  (对象字面量/注册表)
    for m in re.finditer(r'([A-Za-z_$][\w$]*)\s*:\s*function\s*\(', text): s.add(m.group(1))
    return s

def onclick_exprs(text):
    out=[]
    for pat in [r'onclick\s*=\s*"([^"]*)"', r"onclick\s*=\s*'([^']*)'",
                r'onclick\s*=\s*\\"([^"]*)\\"', r"onclick\s*=\s*\\'([^']*)\\'"]:
        for m in re.finditer(pat,text): out.append(m.group(1).strip())
    seen=set();res=[]
    for e in out:
        if e and e not in seen: seen.add(e);res.append(e)
    return res

def top_calls(e):
    # onclick 顶层调用：匹配 identifier(；排除 .method( 形式的前置点
    calls=[]
    for m in re.finditer(r'(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(', e):
        calls.append(m.group(1))
    return calls

def audit(path,label):
    text=load(path)
    D=defs(text)
    exprs=onclick_exprs(text)
    missing=collections.defaultdict(list)  # fn -> [expr]
    for e in exprs:
        for c in top_calls(e):
            if c not in D and c not in BUILTIN:
                missing[c].append(e)
    print(f'\n===== {label} =====')
    print(f'函数定义数: {len(D)} | onclick 表达式: {len(exprs)}')
    print(f'--- onclick 调用但未找到定义的函数（疑似失效/动态注入/外部）---')
    for k in sorted(missing):
        print(f'  {k:30s} x{len(missing[k]):<3d}  e.g. {missing[k][0][:70]}')
    return D,exprs,missing

if __name__=='__main__':
    audit(CUR,'当前真源 index.html')
    audit(OLD,'改造前备份 index.html')
