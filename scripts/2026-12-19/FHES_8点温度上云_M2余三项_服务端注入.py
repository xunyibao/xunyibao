# -*- coding: utf-8 -*-
"""M2 余三项 · 服务端注入（relay server.js + model server.js）
①同意链 ②跨端云历史 ③灰度框架。锚点精确、断言唯一、CRLF 保真、既有逻辑零改。
"""
import io, sys

ROOT = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包'
RELAY = ROOT + r'\_publish_relay_newcloud\server.js'
MODEL = ROOT + r'\fhes-model-svc\server.js'


def rd(p):
    with io.open(p, 'r', encoding='utf-8', newline='') as f:
        return f.read()


def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(s)


CRLF_MODE = {'v': True}  # relay/model 均为全 CRLF


def norm(x):
    return x.replace('\r\n', '\n').replace('\n', '\r\n') if CRLF_MODE['v'] else x


def rep_once(s, old, new, tag):
    old, new = norm(old), norm(new)
    n = s.count(old)
    if n != 1:
        raise SystemExit('ANCHOR_FAIL %s count=%d' % (tag, n))
    return s.replace(old, new, 1)


# ==================== RELAY ====================
s = rd(RELAY)

# R1: P3_SCOPES 增 temp8
s = rep_once(
    s,
    "const P3_SCOPES = { assess:1, profile34:1, disease_bind:1, journey:1 };",
    "const P3_SCOPES = { assess:1, profile34:1, disease_bind:1, journey:1, temp8:1 }; // __FHES_TEMP8_SCOPE_V1__",
    'R1-scope')

# R2: fhesModelProxy 增可选 extraHeaders（③ 版本头预留）+ 新增 fhesModelGet（② 云回源）
old_r2 = """async function fhesModelProxy(p, payload){
  var RK=loadFhesModelConf('key'); // __FHES_P5_KEYRING_V1__ 实时读持有 key，切换无需重部署
  if(!RK||!FHES_MODEL_URL||!FHES_MODEL_SHARECODE) return {degraded:true,reason:'model credentials unavailable'};
  var ac=new AbortController(), t=setTimeout(function(){ac.abort()},15000);
  try{
    var r=await fetch(fhesModelUrl(p),{method:'POST',headers:{'Content-Type':'application/json','x-fhes-model-key':RK},body:JSON.stringify(payload||{}),signal:ac.signal});
    var txt=await r.text(); var j; try{j=JSON.parse(txt)}catch(e){return {degraded:true,reason:'bad model json '+r.status}}
    if(!r.ok) return {degraded:true,reason:'model http '+r.status};
    return j;
  }catch(e){ return {degraded:true,reason:'model request failed: '+(e&&e.message||e)}; }
  finally{ clearTimeout(t); }
}"""
new_r2 = """async function fhesModelProxy(p, payload, extraHeaders){
  var RK=loadFhesModelConf('key'); // __FHES_P5_KEYRING_V1__ 实时读持有 key，切换无需重部署
  if(!RK||!FHES_MODEL_URL||!FHES_MODEL_SHARECODE) return {degraded:true,reason:'model credentials unavailable'};
  var ac=new AbortController(), t=setTimeout(function(){ac.abort()},15000);
  try{
    var _hdr=Object.assign({'Content-Type':'application/json','x-fhes-model-key':RK}, extraHeaders||{});
    var r=await fetch(fhesModelUrl(p),{method:'POST',headers:_hdr,body:JSON.stringify(payload||{}),signal:ac.signal});
    var txt=await r.text(); var j; try{j=JSON.parse(txt)}catch(e){return {degraded:true,reason:'bad model json '+r.status}}
    if(!r.ok) return {degraded:true,reason:'model http '+r.status};
    return j;
  }catch(e){ return {degraded:true,reason:'model request failed: '+(e&&e.message||e)}; }
  finally{ clearTimeout(t); }
}
// __FHES_TEMP8_HISTORY_V1__ ② 云端只读回源（模型云 GET 端点）
async function fhesModelGet(p){
  var RK=loadFhesModelConf('key');
  if(!RK||!FHES_MODEL_URL||!FHES_MODEL_SHARECODE) return {degraded:true,reason:'model credentials unavailable'};
  var ac=new AbortController(), t=setTimeout(function(){ac.abort()},15000);
  try{
    var r=await fetch(fhesModelUrl(p),{headers:{'x-fhes-model-key':RK},signal:ac.signal});
    var txt=await r.text(); var j; try{j=JSON.parse(txt)}catch(e){return {degraded:true,reason:'bad model json '+r.status}}
    if(!r.ok) return {degraded:true,reason:'model http '+r.status};
    return j;
  }catch(e){ return {degraded:true,reason:'model request failed: '+(e&&e.message||e)}; }
  finally{ clearTimeout(t); }
}
var TEMP8_GRAY_STAT={hit:0,miss:0}; // ③ 灰度命中统计（供 /api/model/gray 核对）"""
s = rep_once(s, old_r2, new_r2, 'R2-proxy-get')

# R3: 灰度统计探针（fhesGrayHit 之后）
s = rep_once(
    s,
    "function fhesGrayHit(mid){\n  var c=fhesGrayConf();",
    "function fhesGrayHit(mid){\n  var c=fhesGrayConf();",
    'R3-gray-anchor-check')

# R4: /api/model/gray 增 temp8 统计字段
old_r4 = """  if (method === 'GET' && url === '/api/model/gray') {
    var _g=fhesGrayConf();
    send(res,200,{ ok:true, source:'relay', mode:_g.mode, ratio:_g.ratio,
      whitelistCount:Array.isArray(_g.whitelist)?_g.whitelist.length:0 });
    return;
  }"""
new_r4 = """  if (method === 'GET' && url === '/api/model/gray') {
    var _g=fhesGrayConf();
    send(res,200,{ ok:true, source:'relay', mode:_g.mode, ratio:_g.ratio,
      whitelistCount:Array.isArray(_g.whitelist)?_g.whitelist.length:0,
      temp8:{ mode:_g.mode, ratio:_g.ratio, algo:'TEMP8/1.0', hits:TEMP8_GRAY_STAT.hit, misses:TEMP8_GRAY_STAT.miss } });
    return;
  }"""
s = rep_once(s, old_r4, new_r4, 'R4-gray-stats')

# R5: __p3Route 拦截增 /api/temp8/history
s = rep_once(
    s,
    "if (url.indexOf('/api/fhes/') === 0 || url === '/api/admin/history') {",
    "if (url.indexOf('/api/fhes/') === 0 || url === '/api/admin/history' || url === '/api/temp8/history') {",
    'R5-route-intercept')

# R6: GET /api/temp8/history（在 consent GET 之后插入）
anchor_r6 = """    send(res, 200, out); return;
  }

  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----"""
insert_r6 = """    send(res, 200, out); return;
  }

  // ---- GET /api/temp8/history：② 跨端云历史（双授权 + 加密索引 + 模型云只读回源）----
  if (method === 'GET' && url === '/api/temp8/history') {
    if (!ck) { send(res, 400, { ok: 0, err: 'customer_key required' }); return; }
    if (!canWriteUser(caller, ck)) { __p3Deny(res, caller, ck, 'no_binding', url); return; }
    if (!__p3ConsentOK(ck, caller, ['temp8'])) { __p3Deny(res, caller, ck, 'temp8_consent_missing_or_scope', url); return; }
    return new Promise(function(resolve){
      (async function(){
        try {
          var _hk=__phiHash(ck);
          var _row=storeLoad().store.filter(function(x){return x.collection==='temp8_index'&&x.key===_hk;})[0];
          var _ids=(_row&&_row.data&&Array.isArray(_row.data.ids))?_row.data.ids.slice(-50):[];
          var _sessions=[], _degraded=false;
          for (var i=0;i<_ids.length;i++){
            var _g=await fhesModelGet('/v1/temp8/session?id='+encodeURIComponent(_ids[i]));
            if (_g && _g.degraded) { _degraded=true; break; }
            if (_g && _g.ok && _g.data && _g.data.session) _sessions.push(_g.data.session);
          }
          __p3Audit('temp8_access', caller, ck, { action:'history', count:_sessions.length, degraded:_degraded });
          send(res,200,{ ok:1, sessions:_sessions, source:_degraded?'degraded':'cloud', degraded:_degraded, customer_key_hash:__p3Hash(ck) });
        } catch(e) { send(res,200,{ ok:1, sessions:[], source:'degraded', degraded:true, reason:'history_failed' }); }
        resolve();
      })();
    });
  }

  // ---- POST /api/fhes/context：双授权 + 字段最小化 + 脱敏 ----"""
s = rep_once(s, anchor_r6, insert_r6, 'R6-history-endpoint')

# R7: temp8 代理块整体替换（①同意链 + ③灰度 + ②索引写入）
old_r7 = """      if (url === '/api/model/temp8/evaluate' || url === '/api/model/temp8/session') {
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
      }"""
new_r7 = """      if (url === '/api/model/temp8/evaluate' || url === '/api/model/temp8/session') {
        (async function(){
          var _tok=clientJwtFromReq(req);
          if(!_tok){ send(res,401,{ok:0,err:'unauthorized: missing x-fhes-user-token'}); return; }
          if(!(await verifyUserSession(req))){ send(res,401,{ok:0,err:'unauthorized: invalid session'}); return; }
          var isEval = url.indexOf('/evaluate') > 0;
          var _p = body || {};
          // __FHES_TEMP8_CONSENT_V1__ ①：客户键 + 双授权 + 独立 temp8 scope
          var _caller = decodeJwtSub(_tok) || '';
          var _ck = String(_p.customer_key || '');
          if(!_ck){ __p3Deny(res, _caller, '', 'temp8_customer_key_required', url); return; }
          if(!canWriteUser(_caller, _ck) || !__p3ConsentOK(_ck, _caller, ['temp8'])){
            __p3Deny(res, _caller, _ck, 'temp8_consent_missing_or_scope', url); return;
          }
          // __FHES_TEMP8_GRAY_V1__ ③：共用 fhes_model_gray.json，键用 customer_key（temp8 已脱敏无 mid）
          var _t8gray = fhesGrayHit(_ck);
          if(!_t8gray){
            TEMP8_GRAY_STAT.miss++;
            __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', grayHit:false, reason:'gray_off' });
            send(res,200,{ ok:false, degraded:true, reason:'gray_off', grayHit:false }); return;
          }
          TEMP8_GRAY_STAT.hit++;
          var _fwd;
          if (isEval) {
            _fwd = {readings:_p.readings, durationSec:_p.durationSec, mode:_p.mode||'manual'};
          } else {
            // 脱敏白名单：客户键/授权字段先取走，身份字段绝不转发模型云
            var WHITE=['id','ts','durationSec','isReferenceOnly','readings','scores','report'];
            var FORBID=['name','phone','cid','mid','uid','memberId','email','client','consultant'];
            var _k=Object.keys(_p), _bad=null, _o={};
            for(var i=0;i<_k.length;i++){
              if(FORBID.indexOf(_k[i])>=0){ _bad=_k[i]; break; }
              if(WHITE.indexOf(_k[i])<0){ continue; } // 非白名单字段（customer_key/grant_to 等）不透传
              _o[_k[i]]=_p[_k[i]];
            }
            if(_bad){ send(res,400,{ok:0,err:'PII_FORBIDDEN: '+_bad}); return; }
            _fwd=_o;
          }
          // __FHES_TEMP8_ALGO_HEADER_V1__ ③ 版本头预留（默认 TEMP8/1.0）
          var _r=await fhesModelProxy(isEval?'/v1/temp8/evaluate':'/v1/temp8/session', _fwd, {'x-fhes-temp8-algo':'TEMP8/1.0'});
          if(_r&&_r.degraded){
            __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', grayHit:true, degraded:true, reason:_r.reason });
            send(res,200,{ ok:false, degraded:true, reason:_r.reason, grayHit:true }); return;
          }
          // __FHES_TEMP8_INDEX_V1__ ② 会话写成功后追加索引（先云成功再写索引，索引失败告警不阻断）
          if(!isEval && _r && _r.ok && _p.id){
            try{
              var _hk=__phiHash(_ck);
              var _row=storeLoad().store.filter(function(x){return x.collection==='temp8_index'&&x.key===_hk;})[0];
              var _ids=(_row&&_row.data&&Array.isArray(_row.data.ids))?_row.data.ids.slice():[];
              if(_ids.indexOf(String(_p.id))<0){ _ids.push(String(_p.id)); if(_ids.length>50)_ids=_ids.slice(-50); }
              pUpsert('temp8_index', _hk, { ids:_ids, cidEnc:(phiCrypto&&phiCrypto.seal)?phiCrypto.seal(_ck):'', updated_at:Date.now() });
            }catch(e){ console.error('[temp8] index write fail', e&&e.message); }
          }
          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', grayHit:true, ok:!!(_r&&_r.ok) });
          send(res,200,Object.assign({},_r,{ source:'relay', grayHit:true }));
        })(); return;
      }"""
s = rep_once(s, old_r7, new_r7, 'R7-temp8-proxy')

wr(RELAY, s)
print('RELAY OK  md5-check-len=%d' % len(s))

# ==================== MODEL ====================
m = rd(MODEL)

# M1: GET /v1/temp8/session 只读端点（在 POST session 块之后插入）
anchor_m1 = """    } catch(e){ send(res,500,err('STORE_FAILED',String(e&&e.message||e),tid)); return; }
  }

  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){"""
insert_m1 = """    } catch(e){ send(res,500,err('STORE_FAILED',String(e&&e.message||e),tid)); return; }
  }
  // __FHES_TEMP8_CLOUD_HIST_V1__ ② 只读回源：按 id 取匿名会话（仅白名单字段，零身份）
  if (method === 'GET' && u === '/v1/temp8/session'){
    var _qp=(req.url||'').split('?')[1]||'',_id='';
    _qp.split('&').forEach(function(kv){var p=kv.split('=');if(p[0]==='id')_id=decodeURIComponent(p[1]||'')});
    if(!_id){ send(res,400,err('BAD_ID','id required')); return; }
    var tid=traceId(), WHITE=['id','ts','durationSec','isReferenceOnly','readings','scores','report','recvAt','traceId'];
    var lines=[];try{lines=require('fs').readFileSync(require('path').join(__dirname,'temp8-sessions.jsonl'),'utf8').split(/\\r?\\n/).filter(Boolean)}catch(e){}
    var found=null;
    for(var i=lines.length-1;i>=0;i--){ try{var o=JSON.parse(lines[i]); if(o.id===_id){found=o;break}}catch(e){} }
    if(!found){ send(res,200,ok({found:false,session:null},tid)); return; }
    var sess={}; WHITE.forEach(function(k){if(k in found)sess[k]=found[k]});
    send(res,200,ok({found:true,session:sess},tid)); return;
  }

  if (method === 'GET' && u.indexOf('/v1/questionnaire/') === 0){"""
m = rep_once(m, anchor_m1, insert_m1, 'M1-get-session')

wr(MODEL, m)
print('MODEL OK  md5-check-len=%d' % len(m))
print('ALL DONE')
