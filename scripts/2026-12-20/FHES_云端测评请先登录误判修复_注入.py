# -*- coding: utf-8 -*-
"""方案A：CLI loggedIn() 由同步读 async Promise 改为同步读 SDK 真实 localStorage 键。
   字节级保真：原段 CRLF，新段沿用 CRLF，裸 LF/CR 不变，CRLF 增量=新增行数。"""
import hashlib

CLI = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'

def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()[:8]

def lineends(d):
    body = d.replace(b'\r\n', b'')
    return (body.count(b'\n'), body.count(b'\r'), d.count(b'\r\n'))

data = open(CLI, 'rb').read()
before = md5(CLI)
le = lineends(data)
print('BEFORE', before, len(data), 'LINEENDS', le)
assert le == (60, 76, 5733), 'line-ends drift'

CR = b'\r\n'
def join(lines):
    return CR.join(lines)

old = join([
    b"  function loggedIn(){",
    b"    try{",
    b"      if(typeof fhesAuth==='function'){var a=fhesAuth();var s=a&&a.getSession&&a.getSession();if(s&&(s.accessToken||s.token))return true;}",
    b"    }catch(e){}",
    b"    try{var raw=localStorage.getItem('fhes_auth_session')||localStorage.getItem('fhes_auth')||'';if(raw&&raw.length>20)return true;}catch(e){}",
    b"    return false;",
    b"  }",
])
assert data.count(old) == 1, 'anchor count != 1: %d' % data.count(old)

new = join([
    b"  function loggedIn(){",
    b"    try{",
    b"      for(var __i=0;__i<localStorage.length;__i++){",
    b"        var __k=localStorage.key(__i);",
    b"        if(__k&&__k.indexOf('workbuddy-cloud.session.')===0){",
    b"          var __raw=localStorage.getItem(__k);",
    b"          if(!__raw||__raw.length<20)continue;",
    b"          var __o=null;try{__o=JSON.parse(__raw)}catch(__e2){}",
    b"          var __at=(__o&&(__o.accessToken||__o.token))||'';",
    b"          if(typeof __at==='string'&&__at.length>20)return true;",
    b"          if(__o&&__o.user&&__o.user.id)return true;",
    b"        }",
    b"      }",
    b"    }catch(e){}",
    b"    try{var raw=localStorage.getItem('fhes_auth_session')||localStorage.getItem('fhes_auth')||'';if(raw&&raw.length>20)return true;}catch(e){}",
    b"    return false;",
    b"  }",
])

out = data.replace(old, new, 1)
assert out != data, 'no change'

# 行尾保真：裸 LF/CR 不变；CRLF 增量 = 新增行数（新段 16 个 CRLF - 旧段 6 个 CRLF = 10）
le2 = lineends(out)
expect_crlf = le[2] + (new.count(CR) - old.count(CR))
assert le2[0] == le[0] and le2[1] == le[1] and le2[2] == expect_crlf, \
    'line-ends drift: got %r expect CRLF=%d' % (le2, expect_crlf)

open(CLI, 'wb').write(out)
print('AFTER', md5(CLI), len(out))
print('DELTA', len(out) - len(data))
print('NEW_BRANCH_count', out.count(b"__k.indexOf('workbuddy-cloud.session.')===0"))
print('OLD_async_zero', out.count(b"var s=a&&a.getSession&&a.getSession()"))
print('LINEENDS_AFTER', le2)
