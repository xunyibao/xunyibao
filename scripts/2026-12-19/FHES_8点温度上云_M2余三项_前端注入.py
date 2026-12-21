# -*- coding: utf-8 -*-
"""M2 余三项 · 前端注入（CLI + ADV index.html）
①同意链：CLI 同意面板加 temp8 scope；两端 temp8 云调用带 customer_key；ADV 独立同意状态入口
②跨端云历史：两端历史加云端标记 + cloudHist() 只读拉取
③灰度：前端零改（复用 showCloudBlocked）
锚点精确、断言唯一、CRLF 保真（目标区均为 CRLF）、内核零改、DOM 零交集。
"""
import io

ROOT = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包'
CLI = ROOT + r'\_publish_relay_oldcloud_export\index.html'
ADV = ROOT + r'\_publish_relay_newcloud\public\index.html'


def rd(p):
    with io.open(p, 'r', encoding='utf-8', newline='') as f:
        return f.read()


def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(s)


def norm(x):
    return x.replace('\r\n', '\n').replace('\n', '\r\n')


def rep(s, old, new, tag, cnt=1):
    old, new = norm(old), norm(new)
    n = s.count(old)
    if n != cnt:
        raise SystemExit('ANCHOR_FAIL %s count=%d expect=%d' % (tag, n, cnt))
    return s.replace(old, new, cnt)


# ==================== CLI ====================
s = rd(CLI)

# C1: 同意面板加 temp8 scope（默认不勾选）
s = rep(s,
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"journey\"> 改善旅程</label>'",
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"journey\"> 改善旅程</label> '\n"
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"temp8\"> 8点温度基线</label>'",
    'C1-consent-temp8')

# C2: temp8 IIFE 加 customer_key helper（插在 sessSave 之后）
anchor_c2 = '  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}'
insert_c2 = anchor_c2 + '''
  /* __FHES_TEMP8_CONSENT_V1__ ①客户键：CLI=本人 uid（自签 temp8 授权） */
  function t8ck(sess){
    var k=(sess&&(sess.customer_key||sess.cid))||'';
    if(k)return String(k);
    try{ if(typeof window.curUid==='function'){var u=window.curUid();if(u)return String(u)} }catch(e){}
    try{ if(typeof window.cloudUid==='function'){var c=window.cloudUid();if(c)return String(c)} }catch(e){}
    return '';
  }
  function t8Get(path){
    try{ if(typeof window.apiGet==='function') return Promise.resolve(window.apiGet(path)); }catch(e){}
    try{ return fetch(path).then(function(r){return r.json()}); }catch(e){ return Promise.resolve(null); }
  }
  var CLOUDHIST={sessions:[]};
  /* __FHES_TEMP8_HISTORY_V1__ ②云端历史只读拉取 */
  function cloudHist(cb){
    var ck=t8ck(null);
    if(!ck){ cb&&cb({ok:0,err:'no_customer_key'}); return Promise.resolve(null); }
    return t8Get('/api/temp8/history?customer_key='+encodeURIComponent(ck)).then(function(d){
      if(d&&d.ok&&Array.isArray(d.sessions)){ CLOUDHIST.sessions=d.sessions; cb&&cb(d); }
      else cb&&cb({ok:0,err:'history_unavailable'});
      return d;
    }).catch(function(){ cb&&cb({ok:0,err:'history_failed'}); return null; });
  }'''
s = rep(s, anchor_c2, insert_c2, 'C2-t8ck-hist')

# C3: cloudScore payload 加 customer_key（2 处调用点）
s = rep(s,
    'cloudScore({readings:rds,durationSec:dur,mode:"manual"},',
    'cloudScore({readings:rds,durationSec:dur,mode:"manual",customer_key:t8ck(null)},',
    'C3-cloudscore-calls', cnt=2)
# cloudScore 内 apiPost payload 加 customer_key
s = rep(s,
    'var p=apiPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'var p=apiPost("/api/model/temp8/evaluate",{customer_key:(sess.customer_key||t8ck(null)),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'C3-cloudscore-payload')

# C4: cloudSync 内 evaluate + slim 加 customer_key
s = rep(s,
    'cloudPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'cloudPost("/api/model/temp8/evaluate",{customer_key:t8ck(sess),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'C4-cloudsync-eval')
s = rep(s,
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report};',
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report,customer_key:t8ck(sess)};',
    'C4-cloudsync-slim')

# C5: 历史行加云端标记
s = rep(s,
    '+(s.isReferenceOnly?\' <span style="color:#B45309">参考</span>\':\'\')+\'</span><span style="color:#64748B">\'+rounds+\' 轮 ▾</span></div>\';',
    '+(s.isReferenceOnly?\' <span style="color:#B45309">参考</span>\':\'\')+(s.scoreSource==="cloud"?\' <span style="color:#2D8B6F">☁云端</span>\':\'\')+\'</span><span style="color:#64748B">\'+rounds+\' 轮 ▾</span></div>\';',
    'C5-cloud-marker')

# C6: 历史标题加同步云端按钮
s = rep(s,
    "var h='<div class=\"cr-card\" style=\"margin-top:12px\"><h2>8 点温度趋势</h2>';",
    "var h='<div class=\"cr-card\" style=\"margin-top:12px\"><h2>8 点温度趋势</h2><button onclick=\"window.__temp8.cloudHist(function(d){window.__temp8.toast(d&&d.ok?('已同步 '+d.sessions.length+' 条云端记录'):'云端历史暂不可用')})\" style=\"float:right;font-size:12px;padding:3px 10px;border:1px solid #2D8B6F;color:#2D8B6F;background:#fff;border-radius:8px;cursor:pointer\">☁ 同步云端</button>';",
    'C6-cloud-hist-btn')

# C7: 公开 API 暴露 cloudHist/CLOUDHIST
s = rep(s,
    'trendSection:t8TrendSection,drawTrendCharts:drawTrendCharts,mkChart:mkChart,posSeries:posSeries',
    'trendSection:t8TrendSection,drawTrendCharts:drawTrendCharts,mkChart:mkChart,posSeries:posSeries,cloudHist:cloudHist,cloudH:CLOUDHIST',
    'C7-export')

wr(CLI, s)
print('CLI OK len=%d' % len(s))

# ==================== ADV ====================
a = rd(ADV)

# A1: temp8 IIFE 加 t8ck/t8Get/cloudHist（插在 sessSave 之后）
anchor_a1 = '  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}'
insert_a1 = anchor_a1 + '''
  /* __FHES_TEMP8_CONSENT_V1__ ①客户键：ADV=当前选中客户 cid */
  function t8ck(sess){
    var k=(sess&&(sess.customer_key||sess.cid))||'';
    if(k)return String(k);
    try{ if(t8State&&t8State.cid)return String(t8State.cid) }catch(e){}
    return '';
  }
  function t8Get(path){
    try{ if(typeof window.apiGet==='function') return Promise.resolve(window.apiGet(path)); }catch(e){}
    try{ return fetch(path).then(function(r){return r.json()}); }catch(e){ return Promise.resolve(null); }
  }
  var CLOUDHIST={sessions:[]};
  /* __FHES_TEMP8_HISTORY_V1__ ②云端历史只读拉取（按客户 cid） */
  function cloudHist(cid,cb){
    var ck=cid||t8ck(null);
    if(!ck){ cb&&cb({ok:0,err:'no_customer_key'}); return Promise.resolve(null); }
    return t8Get('/api/temp8/history?customer_key='+encodeURIComponent(ck)).then(function(d){
      if(d&&d.ok&&Array.isArray(d.sessions)){ CLOUDHIST.sessions=d.sessions; cb&&cb(d); }
      else cb&&cb({ok:0,err:'history_unavailable'});
      return d;
    }).catch(function(){ cb&&cb({ok:0,err:'history_failed'}); return null; });
  }'''
a = rep(a, anchor_a1, insert_a1, 'A1-t8ck-hist')

# A2: cloudScore payload 加 customer_key（2 处调用点，cid 在作用域内）
a = rep(a,
    'cloudScore({readings:rds,durationSec:dur,mode:"manual"},',
    'cloudScore({readings:rds,durationSec:dur,mode:"manual",customer_key:cid},',
    'A2-cloudscore-calls', cnt=2)
a = rep(a,
    'var p=apiPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'var p=apiPost("/api/model/temp8/evaluate",{customer_key:(sess.customer_key||t8ck(null)),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});',
    'A2-cloudscore-payload')

# A3: cloudSync evaluate + slim 加 customer_key
a = rep(a,
    'cloudPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'cloudPost("/api/model/temp8/evaluate",{customer_key:t8ck(sess),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){',
    'A3-cloudsync-eval')
a = rep(a,
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report};',
    'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report,customer_key:t8ck(sess)};',
    'A3-cloudsync-slim')

# A4: ADV 历史行加云端标记
a = rep(a,
    '+(s.isReferenceOnly?\' <span style="color:#B45309">参考</span>\':\'\')+\'</span><span style="color:#64748B">\'+rounds+\' 轮 ▾</span></div>\';',
    '+(s.isReferenceOnly?\' <span style="color:#B45309">参考</span>\':\'\')+(s.scoreSource==="cloud"?\' <span style="color:#2D8B6F">☁云端</span>\':\'\')+\'</span><span style="color:#64748B">\'+rounds+\' 轮 ▾</span></div>\';',
    'A4-cloud-marker')

# A5: ADV 公开 API 暴露 cloudHist
a = rep(a,
    'score:retiredScore,sessions:sessLoad,latest:latest,ofCid:ofCid,key:SK,mark:"__FHES_TEMP8_ADV_V1__",toast:toast,toggleHist:toggleHist,mkChart:mkChart,posSeries:posSeries};',
    'score:retiredScore,sessions:sessLoad,latest:latest,ofCid:ofCid,key:SK,mark:"__FHES_TEMP8_ADV_V1__",toast:toast,toggleHist:toggleHist,mkChart:mkChart,posSeries:posSeries,cloudHist:cloudHist,cloudH:CLOUDHIST};',
    'A5-export')

# A6: ADV 独立同意状态入口（新独立块，仅挂 #detailBody 域，DOM 零交集）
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
# 插在 </body> 前（ADV 文件末尾）
tail = '</body>'
if a.count(tail) < 1:
    raise SystemExit('ANCHOR_FAIL ADV body tail')
idx = a.rfind(tail)
a = a[:idx] + norm(adv_consent_block) + a[idx:]

wr(ADV, a)
print('ADV OK len=%d' % len(a))
print('ALL DONE')
