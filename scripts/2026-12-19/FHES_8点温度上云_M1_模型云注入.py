# -*- coding: utf-8 -*-
"""阶段二 M1：模型云 server.js 加 temp8 端点（既有逻辑零改，行尾 CRLF 保真）"""
import io, hashlib, sys

TARGET = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\fhes-model-svc\server.js'

def main():
    with io.open(TARGET, 'r', encoding='utf-8', newline='') as f:
        s = f.read()
    if '__FHES_TEMP8_CLOUD_V1__' in s:
        print('ERR already injected'); sys.exit(3)

    # 1) require temp8 core（逐字同源 temp8-core.js）
    old = "let prompts = require('./prompts'); // __FHES_MODEL_ADMIN_V1__ 可热重载"
    assert old in s, 'require anchor missing'
    s = s.replace(old, old + "\nlet temp8 = require('./temp8-core'); // __FHES_TEMP8_CLOUD_V1__ 8点温度算法权威（逐字同源两端）", 1)

    # 2) version 增字段（既有值不变）
    old = "channel:'stable',systems:Object.keys(ALLOWED)})); return;"
    assert old in s, 'version anchor missing'
    s = s.replace(old, "channel:'stable',systems:Object.keys(ALLOWED),temp8Algo:'TEMP8/1.0'})); return;", 1)

    # 3) 两个端点：插在 questionnaire 路由前
    anchor = "  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){"
    assert anchor in s, 'route anchor missing'
    block = r'''  // __FHES_TEMP8_CLOUD_V1__ 8点温度评分权威 + 脱敏会话摘要（模型云侧，纯计算/append-only）
  if (method === 'POST' && u === '/v1/temp8/evaluate'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const tid = traceId();
    var readings = body && body.readings;
    if (!readings || typeof readings !== 'object' || Array.isArray(readings)){
      send(res,400,err('BAD_READINGS','readings must be object',tid)); return;
    }
    var dur = Number(body.durationSec);
    if (!isFinite(dur) || dur < 0 || dur > 86400){ send(res,400,err('BAD_DURATION','durationSec out of range',tid)); return; }
    try {
      const score = temp8.score({readings:readings, durationSec:dur, mode:body.mode||'manual'});
      send(res,200,ok({score:score, algo:'TEMP8/1.0', source:'model-cloud'},tid)); return;
    } catch(e){ send(res,500,err('INTERNAL',String(e&&e.message||e),tid)); return; }
  }
  if (method === 'POST' && u === '/v1/temp8/session'){
    const body = await readBody(req);
    if (body.__badjson){ send(res,400,err('BAD_JSON','invalid JSON body')); return; }
    const tid = traceId();
    // 字段白名单：禁止任何身份字段进入模型云
    var WHITE = ['id','ts','durationSec','isReferenceOnly','readings','scores','report'];
    var FORBID = ['name','phone','cid','mid','uid','memberId','email','client','consultant'];
    var keys = Object.keys(body||{});
    for (var i=0;i<keys.length;i++){
      var k = keys[i];
      if (FORBID.indexOf(k)>=0){ send(res,400,err('PII_FORBIDDEN','identity field not allowed: '+k,tid)); return; }
      if (WHITE.indexOf(k)<0){ send(res,400,err('BAD_FIELD','unknown field: '+k,tid)); return; }
    }
    var rec = {};
    for (var j=0;j<keys.length;j++) rec[keys[j]] = body[keys[j]];
    rec.recvAt = Date.now(); rec.traceId = tid;
    try {
      var f = require('path').join(__dirname,'temp8-sessions.jsonl');
      var lines = [];
      try { lines = require('fs').readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean); } catch(e){}
      lines.push(JSON.stringify(rec));
      if (lines.length > 2000) lines = lines.slice(-2000);
      require('fs').writeFileSync(f, lines.join('\n')+'\n');
      send(res,200,ok({stored:true,count:lines.length},tid)); return;
    } catch(e){ send(res,500,err('STORE_FAILED',String(e&&e.message||e),tid)); return; }
  }

'''
    s = s.replace(anchor, block + anchor, 1)

    # 行尾保真：原文件全 CRLF，新增块按同风格统一
    s = s.replace('\r\n', '\n').replace('\n', '\r\n')
    with io.open(TARGET, 'w', encoding='utf-8', newline='') as f:
        f.write(s)
    b = open(TARGET,'rb').read()
    print('OK md5=', hashlib.md5(b).hexdigest()[:8], 'bytes=', len(b),
          'CRLF=', b.count(b'\r\n'), 'bareLF=', b.count(b'\n')-b.count(b'\r\n'))

if __name__ == '__main__':
    main()
