# -*- coding: utf-8 -*-
"""阶段二 M1：relay server.js 加 2 个 temp8 JWT 代理端点（既有逻辑零改，行尾 CRLF 保真）"""
import io, hashlib, sys

TARGET = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\server.js'

def main():
    with io.open(TARGET, 'r', encoding='utf-8', newline='') as f:
        s = f.read()
    if '__FHES_TEMP8_CLOUD_V1__' in s:
        print('ERR already injected'); sys.exit(3)

    anchor = "      if (url === '/api/model/diagnose') {"
    assert s.count(anchor) == 1, 'diag anchor not unique'
    block = r'''      if (url === '/api/model/temp8/evaluate' || url === '/api/model/temp8/session') {
        (async function(){
          var _tok=clientJwtFromReq(req);
          if(!_tok){ send(res,401,{ok:0,err:'unauthorized: missing x-fhes-user-token'}); return; }
          if(!(await verifyUserSession(req))){ send(res,401,{ok:0,err:'unauthorized: invalid session'}); return; }
          var isEval = url.indexOf('/evaluate') > 0;
          var _p = body || {};
          var _fwd;
          if (isEval) {
            _fwd = {readings:_p.readings, durationSec:_p.durationSec, mode:_p.mode||'manual'};
          } else {
            // 脱敏白名单：relay 侧再过滤一次，身份字段绝不转发
            var WHITE=['id','ts','durationSec','isReferenceOnly','readings','scores','report'];
            var FORBID=['name','phone','cid','mid','uid','memberId','email','client','consultant'];
            var _k=Object.keys(_p), _bad=null, _o={};
            for(var i=0;i<_k.length;i++){
              if(FORBID.indexOf(_k[i])>=0){ _bad=_k[i]; break; }
              if(WHITE.indexOf(_k[i])<0){ _bad=_k[i]; break; }
              _o[_k[i]]=_p[_k[i]];
            }
            if(_bad){ send(res,400,{ok:0,err:'PII_FORBIDDEN: '+_bad}); return; }
            _fwd=_o;
          }
          var _r=await fhesModelProxy(isEval?'/v1/temp8/evaluate':'/v1/temp8/session', _fwd);
          if(_r&&_r.degraded){ send(res,200,{ok:false,degraded:true,reason:_r.reason}); return; }
          send(res,200,Object.assign({},_r,{source:'relay'}));
        })(); return;
      }
'''
    s = s.replace(anchor, block + anchor, 1)

    s = s.replace('\r\n', '\n').replace('\n', '\r\n')
    with io.open(TARGET, 'w', encoding='utf-8', newline='') as f:
        f.write(s)
    b = open(TARGET,'rb').read()
    print('OK md5=', hashlib.md5(b).hexdigest()[:8], 'bytes=', len(b),
          'CRLF=', b.count(b'\r\n'), 'bareLF=', b.count(b'\n')-b.count(b'\r\n'))

if __name__ == '__main__':
    main()
