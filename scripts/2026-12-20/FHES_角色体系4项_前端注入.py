# -*- coding: utf-8 -*-
"""角色体系4项落地 · 第2项前端：资深顾问"我的客户"纳入麾下顾问客户。
bytes 层精确注入，CRLF 保真，唯一锚点。支持 ADV_SRC_OVERRIDE 指向临时副本。"""
import os, hashlib

P = os.environ.get('ADV_SRC_OVERRIDE') or r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html'
EXPECT = os.environ.get('ADV_EXPECT_MD5') or '45cace22e0db8784d9c319388232696b'

def E(s): return s.encode('utf-8')
def md5(b): return hashlib.md5(b).hexdigest()

orig = open(P, 'rb').read()
assert md5(orig) == EXPECT, 'unexpected md5 ' + md5(orig)
b = orig

def rep(anchor, new, label, count=1):
    global b
    n = b.count(E(anchor))
    assert n == count, '%s count=%d' % (label, n)
    b = b.replace(E(anchor), E(new), count)

# 1) 在 consMyCustomers 定义前插入辅助函数（获取本人 + 麾下顾问 uid 集合，fail-safe）
anchor = "function consMyCustomers(){"
helper = (
    "// ===== \u89d2\u8272\u4f53\u7cfb4\u9879 \u00b7 \u7b2c2\u9879\uff1a\u8d44\u6df1\u987e\u95ee\u7ba1\u9760\u987e\u95ee __FHES_ADVISOR_PARENT_V1__ =====\r\n"
    "// \u83b7\u53d6\u201c\u672c\u4eba + \u5e15\u4e0b\u987e\u95ee\u201duid \u96c6\u5408\uff1b\u67e5\u8be2\u5931\u8d25/\u65e0\u5e15\u4e0b\u65f6\u9000\u5316\u4e3a\u4ec5\u672c\u4eba\uff08\u96f6\u56de\u5f52\uff09\u3002\r\n"
    "function consManagedAdvisorIds(selfUid, cb){\r\n"
    "  var ids=[String(selfUid)];\r\n"
    "  var done=false; function finish(){ if(done)return; done=true; cb(ids); }\r\n"
    "  try{\r\n"
    "    if(typeof apiGet==='function'){\r\n"
    "      apiGet('/api/advisor/parent/mine').then(function(r){\r\n"
    "        try{ var ch=(r&&r.children)||[]; for(var i=0;i<ch.length;i++){ var c=String(ch[i]); if(ids.indexOf(c)<0)ids.push(c); } }catch(e){}\r\n"
    "        finish();\r\n"
    "      }).catch(finish);\r\n"
    "    } else { finish(); }\r\n"
    "  }catch(e){ finish(); }\r\n"
    "}\r\n"
)
rep(anchor, helper + anchor, 'consManagedAdvisorIds')

# 2) 改 consMyCustomers 过滤逻辑：先取 ids 集合，再按集合过滤
old_body = (
    "  apiGet('/api/assess').then(function(rows){\r\n"
    "    rows=(rows||[]).filter(function(x){return x&&x.consultant_id===a.uid&&x.test_id!=='weekly_energy'})\r\n"
    "            .sort(function(x,y){return (y.created_at||0)-(x.created_at||0)});\r\n"
    "    if(!rows.length){msg.textContent='\u6682\u65e0\u7ed1\u5b9a\u5ba2\u6237\u63d0\u4ea4\u8fc7\u5feb\u6d4b\u3002';return;}\r\n"
    "    msg.textContent='\u5171 '+rows.length+' \u6761 \u00b7 '+groupOwners(rows).length+' \u4f4d\u5ba2\u6237';\r\n"
    "    list.innerHTML=renderConsCustomers(rows);\r\n"
    "  }).catch(function(e){msg.textContent='\u67e5\u8be2\u5f02\u5e38\uff1a'+(e&&e.message?e.message:e);});\r\n"
)
new_body = (
    "  consManagedAdvisorIds(a.uid, function(ids){\r\n"
    "  apiGet('/api/assess').then(function(rows){\r\n"
    "    rows=(rows||[]).filter(function(x){return x&&ids.indexOf(String(x.consultant_id))>=0&&x.test_id!=='weekly_energy'})\r\n"
    "            .sort(function(x,y){return (y.created_at||0)-(x.created_at||0)});\r\n"
    "    if(!rows.length){msg.textContent='\u6682\u65e0\u7ed1\u5b9a\u5ba2\u6237\u63d0\u4ea4\u8fc7\u5feb\u6d4b\u3002';return;}\r\n"
    "    msg.textContent='\u5171 '+rows.length+' \u6761 \u00b7 '+groupOwners(rows).length+' \u4f4d\u5ba2\u6237';\r\n"
    "    list.innerHTML=renderConsCustomers(rows);\r\n"
    "  }).catch(function(e){msg.textContent='\u67e5\u8be2\u5f02\u5e38\uff1a'+(e&&e.message?e.message:e);});\r\n"
    "  });\r\n"
)
rep(old_body, new_body, 'consMyCustomers-body')

open(P, 'wb').write(b)
print('NEW MD5', md5(b), 'BYTES', len(b), 'CRLF', b.count(b'\r\n'), 'bareLF', b.count(b'\n') - b.count(b'\r\n'))
print('MARKER', b.count(E('__FHES_ADVISOR_PARENT_V1__')))
