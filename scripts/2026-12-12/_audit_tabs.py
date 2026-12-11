# -*- coding: utf-8 -*-
"""提取改造前界面的 tab 导航骨架 + 一级功能入口，作为迁移核对基准。只读。"""
import re

OLD = r"C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\_bak_chathome_20261210_110000\_publish_relay_oldcloud_export\index.html"
CUR = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"

def load(p):
    with open(p,'rb') as f: return f.read().decode('utf-8','replace')

def show(title, text):
    print('\n===== '+title+' =====')
    # tab-btn / bn-item，抓 switchTab/switchHomeSub 目标与文本
    seen=set()
    for m in re.finditer(r'<(button|div|a)\b([^>]*)>(.*?)</\1>', text, re.S):
        tag,attrs,inner=m.group(1),m.group(2),m.group(3)
        oc=re.search(r'onclick\s*=\s*(?:\\?["\'])(.*?)(?:\\?["\'])',attrs)
        ocv=oc.group(1).strip() if oc else ''
        cls=re.search(r'class\s*=\s*"([^"]*)"',attrs)
        cls=cls.group(1) if cls else ''
        if not ('tab-btn' in cls or 'bn-item' in cls or 'home-tab' in cls): continue
        txt=re.sub(r'<[^>]+>','',inner); txt=re.sub(r'\s+',' ',txt).strip()
        key=(txt,ocv)
        if key in seen: continue
        seen.add(key)
        print(f'  [{cls[:28]:28s}] {txt[:24]:24s} -> {ocv[:70]}')

show('改造前 tabNav / bottomNav / home-tab 骨架', load(OLD))
show('当前真源 tabNav / bottomNav / home-tab 骨架', load(CUR))

# 当前所有 switchTab('X') 的 X 集合 vs switchHomeSub
def targets(text):
    st=set(re.findall(r"switchTab\(\s*['\"]([\w-]+)['\"]",text))
    hs=set(re.findall(r"switchHomeSub\(\s*['\"]([\w-]+)['\"]",text))
    return st,hs
ost,ohs=targets(load(OLD)); cst,chs=targets(load(CUR))
print('\n===== switchTab 目标集合 =====')
print('改造前:',sorted(ost))
print('当前  :',sorted(cst))
print('只在改造前:',sorted(ost-cst))
print('\n===== switchHomeSub 目标集合 =====')
print('改造前:',sorted(ohs))
print('当前  :',sorted(chs))
print('只在改造前:',sorted(ohs-chs))
