# -*- coding: utf-8 -*-
"""从 M2 回退基线构造「仅①同意链」部署源（独立目录），不含②③任何改动。
relay: R1(scope) + 仅①版 R7(客户键+consent+审计+白名单continue)；不含 gray/index/版本头/fhesModelGet。
CLI:   C1 + 仅①版 C2(t8ck only) + C3 + C4；不含 C5/C6/C7(云历史标记/按钮/export)。
ADV:   仅①版 A1(t8ck only) + A2 + A3 + A6(同意入口块)；不含 A4/A5。
model: 直接复制基线，零改(13a959ec)。
"""
import io, os, shutil, hashlib

ROOT = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包'
BK = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.temp8_m2r3_local_baseline_20261219'
OUT = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25\.temp8_m2r3_deploy_only1_20261219'

RELAY_SRC = BK + r'\relay\server.js'
CLI_SRC   = BK + r'\cli\index.html'
ADV_SRC   = BK + r'\adv_public\index.html'
MODEL_SRC = BK + r'\model\server.js'


def rd(p):
    with io.open(p, 'r', encoding='utf-8', newline='') as f:
        return f.read()


def wr(p, s, crlf=True):
    with io.open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(s)


def norm(x, crlf=True):
    return x.replace('\r\n', '\n').replace('\n', '\r\n') if crlf else x


def rep(s, old, new, tag, cnt=1, crlf=True):
    old, new = norm(old, crlf), norm(new, crlf)
    n = s.count(old)
    if n != cnt:
        raise SystemExit('ANCHOR_FAIL %s count=%d expect=%d' % (tag, n, cnt))
    return s.replace(old, new, cnt)


def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()


os.makedirs(OUT + r'\relay', exist_ok=True)
os.makedirs(OUT + r'\cli', exist_ok=True)
os.makedirs(OUT + r'\adv_public', exist_ok=True)
os.makedirs(OUT + r'\model', exist_ok=True)

# ==================== RELAY：仅① ====================
s = rd(RELAY_SRC)

# R1: P3_SCOPES 增 temp8（①同意链 scope）
s = rep(s,
    "const P3_SCOPES = { assess:1, profile34:1, disease_bind:1, journey:1 };",
    "const P3_SCOPES = { assess:1, profile34:1, disease_bind:1, journey:1, temp8:1 }; // __FHES_TEMP8_SCOPE_V1__",
    'R1-scope')

# R7 仅①版：JWT 鉴权 + 客户键 + consent + 白名单continue + 审计；无 gray/index/版本头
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
          var _r=await fhesModelProxy(isEval?'/v1/temp8/evaluate':'/v1/temp8/session', _fwd);
          if(_r&&_r.degraded){
            __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', degraded:true, reason:_r.reason });
            send(res,200,{ ok:false, degraded:true, reason:_r.reason }); return;
          }
          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', ok:!!(_r&&_r.ok) });
          send(res,200,Object.assign({},_r,{ source:'relay' }));
        })(); return;
      }"""
s = rep(s, old_r7, new_r7, 'R7-only1')
wr(OUT + r'\relay\server.js', s)
print('RELAY only-1 OK  src=%s -> %s' % (md5(RELAY_SRC)[:8], md5(OUT+r'\relay\server.js')[:8]))

# ==================== CLI：仅① ====================
c = rd(CLI_SRC)

# C1: 同意面板加 temp8 scope
c = rep(c,
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"journey\"> 改善旅程</label>'",
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"journey\"> 改善旅程</label> '\n"
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"temp8\"> 8点温度基线</label>'",
    'C1-consent-temp8')

# C2 仅①版：只加 t8ck helper，不加 t8Get/CLOUDHIST/cloudHist
anchor_c2 = '  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}'
insert_c2 = anchor_c2 + '''
  /* __FHES_TEMP8_CONSENT_V1__ ①客户键：CLI=本人 uid（自签 temp8 授权） */
  function t8ck(sess){
    var k=(sess&&(sess.customer_key||sess.cid))||'';
    if(k)return String(k);
    try{ if(typeof window.curUid==='function'){var u=window.curUid();if(u)return String(u)} }catch(e){}
    try{ if(typeof window.cloudUid==='function'){var cc=window.cloudUid();if(cc)return String(cc)} }catch(e){}
    return '';
  }'''
c = rep(c, anchor_c2, insert_c2, 'C2-t8ck-only')

# C3: cloudScore 调用点 + payload 加 customer_key
c = rep(c,
    'cloudScore({readings:rds,durationSec:dur,mode:"manual"},',
    'cloudScore({readings:rds,durationSec:dur,mode:"manual",customer_key:t8ck(null)},',
    'C3-cloudscore-calls', cnt=2)
c = rep(c,
    'var p=apiPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'var p=apiPost("/api/model/temp8/evaluate",{customer_key:(sess.customer_key||t8ck(null)),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'C3-cloudscore-payload')

# C4: cloudSync evaluate + slim 加 customer_key
c = rep(c,
    'cloudPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'cloudPost("/api/model/temp8/evaluate",{customer_key:t8ck(sess),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'C4-cloudsync-eval')
c = rep(c,
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report};',
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report,customer_key:t8ck(sess)};',
    'C4-cloudsync-slim')
wr(OUT + r'\cli\index.html', c)
print('CLI only-1 OK  src=%s -> %s' % (md5(CLI_SRC)[:8], md5(OUT+r'\cli\index.html')[:8]))

# ==================== ADV：仅① ====================
a = rd(ADV_SRC)

# A1 仅①版：只加 t8ck helper
anchor_a1 = '  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}'
insert_a1 = anchor_a1 + '''
  /* __FHES_TEMP8_CONSENT_V1__ ①客户键：ADV=当前选中客户 cid */
  function t8ck(sess){
    var k=(sess&&(sess.customer_key||sess.cid))||'';
    if(k)return String(k);
    try{ if(t8State&&t8State.cid)return String(t8State.cid) }catch(e){}
    return '';
  }'''
a = rep(a, anchor_a1, insert_a1, 'A1-t8ck-only')

# A2: cloudScore 调用点 + payload
a = rep(a,
    'cloudScore({readings:rds,durationSec:dur,mode:"manual"},',
    'cloudScore({readings:rds,durationSec:dur,mode:"manual",customer_key:cid},',
    'A2-cloudscore-calls', cnt=2)
a = rep(a,
    'var p=apiPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'var p=apiPost("/api/model/temp8/evaluate",{customer_key:(sess.customer_key||t8ck(null)),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'A2-cloudscore-payload')

# A3: cloudSync evaluate + slim
a = rep(a,
    'cloudPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'cloudPost("/api/model/temp8/evaluate",{customer_key:t8ck(sess),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'A3-cloudsync-eval')
a = rep(a,
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report};',
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report,customer_key:t8ck(sess)};',
    'A3-cloudsync-slim')

# A6: ADV 独立同意状态入口（新独立块，仅 #detailBody 域）——①的一部分
adv_consent_block = '''
<script id="fhesAdvTemp8ConsentBlock">/* __FHES_TEMP8_ADV_CONSENT_V1__ · 独立同意状态入口（仅 #detailBody 域） */
!function(){
  if(window.__advTemp8Consent)return;
  function get(path){try{if(typeof window.apiGet==='function')return Promise.resolve(window.apiGet(path))}catch(e){}try{return fetch(path).then(function(r){return r.json()})}catch(e){return Promise.resolve(null)}}
  function check(cid){ if(!cid)return Promise.resolve({ok:0,err:'no_customer'}); return get('/api/fhes/consent?customer_key='+encodeURIComponent(cid)).then(function(d){return d||{ok:0,err:'unavailable'}}).catch(function(){return {ok:0,err:'unavailable'}}) }
  function mount(){
    try{
      var host=document.getElementById('detailBody'); if(!host||document.getElementById('fhesAdvT8ConsentBtn'))return;
      var b=document.createElement('button'); b.id='fhesAdvT8ConsentBtn';
      b.style.cssText='margin:6px 8px;padding:6px 12px;background:#0EA5E9;color:#fff;border:0;border-radius:8px;cursor:pointer;font-size:12px';
      b.textContent='温度数据授权状态';
      b.onclick=function(){
        var sel=document.getElementById('fhesT8AdvCid'); var cid=sel&&sel.value||'';
        check(cid).then(function(d){
          var ok=!!(d&&d.ok===1&&d.authorized===true);
          try{ window.alert(ok?('该客户已授权 8 点温度数据'):('该客户尚未授权 8 点温度数据（需客户本人签署 temp8 范围）')); }catch(e){}
        });
      };
      host.appendChild(b);
    }catch(e){}
  }
  window.__advTemp8Consent={check:check,mount:mount,mark:'__FHES_TEMP8_ADV_CONSENT_V1__'};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
}();
</script>
'''
tail = '</body>'
idx = a.rfind(tail)
if idx < 0:
    raise SystemExit('ANCHOR_FAIL ADV body tail')
a = a[:idx] + norm(adv_consent_block) + a[idx:]
wr(OUT + r'\adv_public\index.html', a)
print('ADV only-1 OK  src=%s -> %s' % (md5(ADV_SRC)[:8], md5(OUT+r'\adv_public\index.html')[:8]))

# ==================== MODEL：直接复制，零改 ====================
shutil.copyfile(MODEL_SRC, OUT + r'\model\server.js')
print('MODEL copy OK  %s (unchanged)' % md5(OUT+r'\model\server.js')[:8])

print('\n===== ONLY-1 DEPLOY SRC READY =====')
print('OUT =', OUT)
