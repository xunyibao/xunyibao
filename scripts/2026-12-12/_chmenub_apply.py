# -*- coding: utf-8 -*-
"""B 方案动码：追加独立 chMenuFixScript，把更多菜单 5 项占位入口改回真实入口。
后定义追加独立块，不改任何现成函数体/DOM/CSS；CRLF 保真；双副本同步。"""
import hashlib, sys

IDX=r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
FAM=r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\family.html"
EXPECT='85af7bf50de12ca1fdad65869bd3133e'

def md5(b): return hashlib.md5(b).hexdigest()

def read(p):
    with open(p,'rb') as f: return f.read()

JS_LINES = [
'<script id="chMenuFixScript">',
'/* FHES 更多菜单 5 项占位入口 → 真实入口（B 方案 2026-12-12 · 星衡）',
'   仅运行时改写 #chMorePanel 按钮 onclick；不改任何现成函数体/DOM/CSS；幂等。 */',
'(function(){',
"  var REAL={",
"    'topics':'chatHomeTest()',",
"    'stage:tanwei':\"chv3Scene('tanwei')\"," ,
"    'stage:wendao':\"chv3Scene('wendao')\"," ,
"    'stage:weiyisheng':\"chv3Scene('weiyisheng')\"," ,
"    'home':\"chatHomeGo('dashboard')\"",
"  };",
"  var TABKIND={jiadao:'topics',tanwei:'stage:tanwei',wendao:'stage:wendao',weiyisheng:'stage:weiyisheng',dashboard:'home'};",
'  function fixOne(b){',
"    var kind='';",
"    try{kind=(b&&b.getAttribute&&b.getAttribute('data-chpanel-kind'))||''}catch(e){}",
'    if(!kind){',
"      var oc='';try{oc=(b&&b.getAttribute&&b.getAttribute('onclick'))||''}catch(e){}",
"      var m=/chPanelOpen\\(\\s*['\\\"]([^'\\\"]+)['\\\"]\\s*\\)/.exec(oc);",
'      if(m){kind=m[1]}',
'      else{',
"        var m2=/chatHomeGo\\(\\s*['\\\"]([a-z0-9]+)['\\\"]\\s*\\)/.exec(oc);",
'        if(m2){kind=TABKIND[m2[1]]||\'\'}',
'      }',
'    }',
'    if(kind&&REAL[kind]&&b&&b.setAttribute){',
"      try{b.setAttribute('onclick',REAL[kind]);b.setAttribute('data-chmenu-real','1')}catch(e){}",
'    }',
'  }',
'  function fixAll(){',
'    try{',
"      var panel=document.getElementById('chMorePanel');if(!panel)return;",
"      var bs=panel.getElementsByTagName('button');",
'      for(var i=0;i<bs.length;i++)fixOne(bs[i]);',
'    }catch(e){}',
'  }',
'  fixAll();',
"  try{",
"    if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',fixAll)}",
'    else{setTimeout(fixAll,0)}',
'  }catch(e){}',
'})();',
'</script>',
]

BLOCK = '\r\n'.join(JS_LINES)
# 锚点：最后一个 </script>\r\n</body>  ——插到 </body> 前
ANCHOR = '</script>\r\n</body>'

def apply_one(path):
    raw=read(path)
    t=raw.decode('utf-8')
    assert md5(raw)==EXPECT, f'{path}: md5 不符 {md5(raw)}'
    assert 'chMenuFixScript' not in t, f'{path}: 已注入过，拒绝重复'
    assert "h+='</body></html>'" in t, f'{path}: 源码完整性锚点丢失'
    assert "function chNavRewrite" in t, f'{path}: chNavRewrite 缺失'
    assert "id=\"chMorePanel\"" in t, f'{path}: chMorePanel 缺失'
    assert t.count(ANCHOR)==1, f'{path}: 末尾锚点不唯一 {t.count(ANCHOR)}'
    new = t.replace(ANCHOR, '</script>\r\n' + BLOCK + '\r\n</body>', 1)
    nb = new.encode('utf-8')
    # CRLF 保真校验
    assert nb.count(b'\n')==nb.count(b'\r\n'), f'{path}: 出现裸 LF'
    assert "h+='</body></html>'" in new, f'{path}: 注入后完整性锚点被破坏'
    with open(path,'wb') as f: f.write(nb)
    print(f'{path}: {md5(raw)} -> {md5(nb)}, +{len(nb)-len(raw)} B')

if __name__=='__main__':
    apply_one(IDX)
    apply_one(FAM)
    a=read(IDX); b=read(FAM)
    print('双副本 md5:',md5(a),md5(b),'全等' if a==b else '不等!')
    print('cmp:', 'OK' if a==b else 'FAIL')
