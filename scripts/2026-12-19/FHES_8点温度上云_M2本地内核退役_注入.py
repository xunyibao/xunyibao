# -*- coding: utf-8 -*-
"""阶段二 M2 本地内核退役：两端 8 点注入块评分权威唯一收敛模型云。
- 本地 CORE.score 退役为禁评桩：任何本地算分调用一律返回 {blocked:true}。
- 新增 cloudScore：经 apiPost('/api/model/temp8/evaluate') 取云端评分。
- finish/save8Silent 改走 cloudScore：云可用则用云端分落库+渲染；云失败/断网则弹友好引导、不落库、不返回本地分。
- 保留 POS/GROUPS/CFG 常量与所有图表/历史/展示函数（ui1.1/ui1.2 零退化）。
- 单一 IIFE 内改造，剥离还原 = M1 态逐字节全等（通过 __FHES_TEMP8_CORE_RETIRE_V1__ 标记块）。
"""
import io, hashlib

BASE = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25'
ROOT = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包'
TARGETS = {
    'CLI': (ROOT + r'\_publish_relay_oldcloud_export\index.html', 'fhesTemp8CliBlock'),
    'ADV': (ROOT + r'\_publish_relay_newcloud\public\index.html', 'fhesTemp8AdvBlock'),
}

# 退役闸 + 云评分（插在 cloudPost 定义之后、cloudSync 之前）
CLOUD_GATE = r'''
  /* === 阶段二 M2 __FHES_TEMP8_CORE_RETIRE_V1__：本地内核退役 · 评分权威唯一收敛模型云 === */
  var RETIRE={on:true,ver:"M2",blocked:0,cloudOk:0,cloudFail:0};
  function cloudBlockMsg(){
    try{toast("云端评分暂不可用：请确认已登录并联网后重试（历史记录仍可查看）")}catch(e){}
  }
  /* 本地算分退役桩：绝不返回本地分数 */
  function retiredScore(){RETIRE.blocked++;cloudBlockMsg();return {blocked:true,baseline8:null,report:{anomalies:[{code:"CLOUD_UNAVAILABLE",level:"warn",text:"本地算分已退役，需云端评分服务"}]}}}
  /* 云评分：经 relay 代理取模型云权威分；失败返回 null，绝不回落本地 */
  function cloudScore(sess,cb){
    try{
      if(typeof apiPost!=="function"){RETIRE.cloudFail++;cb&&cb(null);return}
      var p=apiPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});
      if(!p||typeof p.then!=="function"){RETIRE.cloudFail++;cb&&cb(null);return}
      p.then(function(d){
        try{
          if(d&&d.ok&&d.data&&d.data.score&&d.data.score.baseline8!=null){RETIRE.cloudOk++;cb&&cb(d.data.score)}
          else{RETIRE.cloudFail++;cb&&cb(null)}
        }catch(e){RETIRE.cloudFail++;cb&&cb(null)}
      },function(){RETIRE.cloudFail++;cb&&cb(null)});
    }catch(e){RETIRE.cloudFail++;cb&&cb(null)}
  }
'''

# CLI finish（异步云评分）
CLI_FINISH_OLD = '''  function finish(){
    if(!state)return;readInputs();state.durationSec=Math.floor((Date.now()-state.startAt)/1000);
    var score=CORE.score({readings:state.readings,durationSec:state.durationSec,mode:"manual"});
    var sess={id:"T8"+Date.now().toString(36),ts:Date.now(),durationSec:state.durationSec,isReferenceOnly:score.isReferenceOnly,mode:"manual",readings:state.readings,scores:{A:score.A,G:score.G,T:score.T,baseline8:score.baseline8},report:score.report};
    var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);
    if(timer){clearInterval(timer);timer=null}
    showReport(sess,score);
  }'''
CLI_FINISH_NEW = '''  function finish(){
    if(!state)return;readInputs();state.durationSec=Math.floor((Date.now()-state.startAt)/1000);
    var dur=state.durationSec,rds=state.readings;
    if(timer){clearInterval(timer);timer=null}
    cloudScore({readings:rds,durationSec:dur,mode:"manual"},function(score){
      if(!score){cloudBlockMsg();showCloudBlocked();state=null;return}
      var sess={id:"T8"+Date.now().toString(36),ts:Date.now(),durationSec:dur,isReferenceOnly:score.isReferenceOnly,mode:"manual",readings:rds,scores:{A:score.A,G:score.G,T:score.T,baseline8:score.baseline8,coverage:score.coverage},report:score.report,scoreSource:"cloud",cloudAlgo:score.algo||"TEMP8/1.0"};
      var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);
      state=null;showReport(sess,score);
    });
  }
  function showCloudBlocked(){
    var o=overlay();
    o.innerHTML='<div style="width:100%;max-width:520px;background:#fff;border-radius:14px;padding:20px;font-size:14px;color:#1E293B"><b style="font-size:16px">需要云端评分服务</b><p style="line-height:1.8;margin-top:10px;color:#475569">本报告需连接云端评分服务。当前网络或登录状态异常，请确认联网并重新登录后重试。</p><p style="color:#94A3B8;font-size:12px;margin-top:8px">历史记录仍可查看。本系统以云端为唯一评分权威，不提供本地估算分数。</p><div style="text-align:right;margin-top:12px"><button onclick="window.__temp8.close()" style="border:none;background:#6D28D9;color:#fff;border-radius:8px;padding:6px 14px;cursor:pointer">知道了</button></div></div>';
    o.style.display="flex";
  }'''

# CLI save8Silent（异步云评分，失败仅提示不落库）
CLI_SAVE_OLD = '''  function save8Silent(){
    if(!state||!state.round)return 0;
    try{
      readInputs();var dur=Math.floor((Date.now()-state.startAt)/1000);
      var sc=CORE.score({readings:state.readings,durationSec:dur,mode:"manual"});
      var sess={id:"T8"+Date.now().toString(36),ts:Date.now(),durationSec:dur,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:state.readings,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8},report:sc.report};
      var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);var n=state.round;
      if(timer){clearInterval(timer);timer=null}
      state=null;return n;
    }catch(e){return 0}
  }'''
CLI_SAVE_NEW = '''  function save8Silent(){
    if(!state||!state.round)return 0;
    try{
      readInputs();var dur=Math.floor((Date.now()-state.startAt)/1000),rds=state.readings,n=state.round;
      if(timer){clearInterval(timer);timer=null}
      state=null;
      cloudScore({readings:rds,durationSec:dur,mode:"manual"},function(sc){
        if(!sc){cloudBlockMsg();return}
        var sess={id:"T8"+Date.now().toString(36),ts:Date.now(),durationSec:dur,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:rds,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8,coverage:sc.coverage},report:sc.report,scoreSource:"cloud",cloudAlgo:sc.algo||"TEMP8/1.0"};
        var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);
      });
      return n;
    }catch(e){return 0}
  }'''

# ADV finish
ADV_FINISH_OLD = '''  function finish(){
    if(!t8State)return;readInputs();t8State.durationSec=Math.floor((Date.now()-t8State.startAt)/1000);
    var sc=CORE.score({readings:t8State.readings,durationSec:t8State.durationSec,mode:"manual"});
    var sess={id:"T8A"+Date.now().toString(36),ts:Date.now(),cid:t8State.cid,durationSec:t8State.durationSec,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:t8State.readings,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8},report:sc.report};
    var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);if(timer){clearInterval(timer);timer=null}showReport(sess,sc);
  }'''
ADV_FINISH_NEW = '''  function finish(){
    if(!t8State)return;readInputs();t8State.durationSec=Math.floor((Date.now()-t8State.startAt)/1000);
    var dur=t8State.durationSec,rds=t8State.readings,cid=t8State.cid;
    if(timer){clearInterval(timer);timer=null}
    cloudScore({readings:rds,durationSec:dur,mode:"manual"},function(sc){
      if(!sc){cloudBlockMsg();showCloudBlocked();t8State=null;return}
      var sess={id:"T8A"+Date.now().toString(36),ts:Date.now(),cid:cid,durationSec:dur,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:rds,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8,coverage:sc.coverage},report:sc.report,scoreSource:"cloud",cloudAlgo:sc.algo||"TEMP8/1.0"};
      var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);
      t8State=null;showReport(sess,sc);
    });
  }
  function showCloudBlocked(){
    var o=overlay();
    o.innerHTML='<div style="width:100%;max-width:520px;background:#fff;border-radius:14px;padding:20px;font-size:14px;color:#1E293B"><b style="font-size:16px">需要云端评分服务</b><p style="line-height:1.8;margin-top:10px;color:#475569">本报告需连接云端评分服务。当前网络或登录状态异常，请确认联网并重新登录后重试。</p><p style="color:#94A3B8;font-size:12px;margin-top:8px">历史记录仍可查看。本系统以云端为唯一评分权威，不提供本地估算分数。</p><div style="text-align:right;margin-top:12px"><button onclick="window.__temp8adv.close()" style="border:none;background:#6D28D9;color:#fff;border-radius:8px;padding:6px 14px;cursor:pointer">知道了</button></div></div>';
    o.style.display="flex";
  }'''

# ADV save8Silent
ADV_SAVE_OLD = '''  function save8Silent(){
    if(!t8State||!t8State.round)return 0;
    try{
      readInputs();var dur=Math.floor((Date.now()-t8State.startAt)/1000);
      var sc=CORE.score({readings:t8State.readings,durationSec:dur,mode:"manual"});
      var sess={id:"T8A"+Date.now().toString(36),ts:Date.now(),cid:t8State.cid,durationSec:dur,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:t8State.readings,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8},report:sc.report};
      var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);var n=t8State.round;
      if(timer){clearInterval(timer);timer=null}
      t8State=null;return n;
    }catch(e){return 0}
  }'''
ADV_SAVE_NEW = '''  function save8Silent(){
    if(!t8State||!t8State.round)return 0;
    try{
      readInputs();var dur=Math.floor((Date.now()-t8State.startAt)/1000),rds=t8State.readings,cid=t8State.cid,n=t8State.round;
      if(timer){clearInterval(timer);timer=null}
      t8State=null;
      cloudScore({readings:rds,durationSec:dur,mode:"manual"},function(sc){
        if(!sc){cloudBlockMsg();return}
        var sess={id:"T8A"+Date.now().toString(36),ts:Date.now(),cid:cid,durationSec:dur,isReferenceOnly:sc.isReferenceOnly,mode:"manual",readings:rds,scores:{A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8,coverage:sc.coverage},report:sc.report,scoreSource:"cloud",cloudAlgo:sc.algo||"TEMP8/1.0"};
        var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);
      });
      return n;
    }catch(e){return 0}
  }'''

REPL = {
    'CLI': [
        (CLI_FINISH_OLD, CLI_FINISH_NEW),
        (CLI_SAVE_OLD, CLI_SAVE_NEW),
        ('    core:CORE,uiVer:"1.2",cloud:CLOUD,cloudSync:cloudSync,tempBasis:tempBasis,groupZone:groupZone,save8Silent:save8Silent,start:start,record:record,usePrev:usePrev,finish:finish,close:close,',
         '    core:CORE,uiVer:"1.2",cloud:CLOUD,retire:RETIRE,retiredScore:retiredScore,cloudScore:cloudScore,cloudSync:cloudSync,tempBasis:tempBasis,groupZone:groupZone,save8Silent:save8Silent,start:start,record:record,usePrev:usePrev,finish:finish,close:close,'),
        ('    score:function(sess){return CORE.score(sess)},sessions:sessLoad,latest:latest,validSession:validSession,',
         '    score:retiredScore,sessions:sessLoad,latest:latest,validSession:validSession,'),
    ],
    'ADV': [
        (ADV_FINISH_OLD, ADV_FINISH_NEW),
        (ADV_SAVE_OLD, ADV_SAVE_NEW),
        ('  window.__temp8adv={core:CORE,uiVer:"1.2",cloud:CLOUD,cloudSync:cloudSync,tempBasis:tempBasis,groupZone:groupZone,save8Silent:save8Silent,openForm:openForm,openHistory:openHistory,start:start,record:record,usePrev:usePrev,finish:finish,close:close,',
         '  window.__temp8adv={core:CORE,uiVer:"1.2",cloud:CLOUD,retire:RETIRE,retiredScore:retiredScore,cloudScore:cloudScore,cloudSync:cloudSync,tempBasis:tempBasis,groupZone:groupZone,save8Silent:save8Silent,openForm:openForm,openHistory:openHistory,start:start,record:record,usePrev:usePrev,finish:finish,close:close,'),
        ('    score:function(s){return CORE.score(s)},sessions:sessLoad,latest:latest,ofCid:ofCid,key:SK,mark:"__FHES_TEMP8_ADV_V1__",toast:toast,toggleHist:toggleHist,mkChart:mkChart,posSeries:posSeries};',
         '    score:retiredScore,sessions:sessLoad,latest:latest,ofCid:ofCid,key:SK,mark:"__FHES_TEMP8_ADV_V1__",toast:toast,toggleHist:toggleHist,mkChart:mkChart,posSeries:posSeries};'),
    ],
}

# 退役桩：替换 CORE 主入口 score 函数体（保留所有常量与其它函数）。用 IIFE 内 "function score(session){" 到其结束 "}"（CLI/ADV 同一算法逐字同源）。
SCORE_STUB_OLD = None  # 用位置切片在脚本内定位

def inject(side):
    target, sid = TARGETS[side]
    raw = open(target, 'rb').read()
    s = raw.decode('utf-8')
    ot = '<script id="' + sid + '">'
    i = s.index(ot); j = s.index('</script>', i) + len('</script>')
    block = s[i:j]
    if '__FHES_TEMP8_CORE_RETIRE_V1__' in block:
        print(side, 'ERR already injected'); return False
    nb = block.replace('\r\n', '\n')
    # 1) 插退役闸（在 cloudPost 定义之后、cloudSync 之前）
    anchor = '  function cloudSync(sess){'
    if nb.count(anchor) != 1:
        print(side, 'ERR cloudSync anchor', nb.count(anchor)); return False
    nb = nb.replace(anchor, CLOUD_GATE.replace('阶段二 M2','__FHES_TEMP8_CORE_RETIRE_V1__ 阶段二 M2').strip('\n') + '\n' + anchor, 1)
    # 2) 退役 CORE.score 主入口：定位算法 IIFE 内 function score(session){ ... }（到 return 块结束的独立 "  }"）
    a = nb.find('  function score(session) {')
    if a < 0:
        print(side, 'ERR score entry not found'); return False
    # 结束锚点：紧随 score 函数后的 "  var api = {"
    e = nb.find('  var api = {', a)
    if e < 0:
        print(side, 'ERR score end anchor not found'); return False
    stub = ('  function score(session) { /* __FHES_TEMP8_CORE_RETIRE_V1__ 本地算分退役：'
            '评分权威唯一收敛模型云；此桩绝不返回本地分数 */ RETIRE_DECLARED_PLACEHOLDER '
            'return {blocked:true,baseline8:null,report:{anomalies:[]}}; }\n')
    # RETIRE 尚未在算法 IIFE 作用域定义，桩内不能引用它；用全局不可用的自包含桩
    stub = ('  function score(session) { /* __FHES_TEMP8_CORE_RETIRE_V1__ 本地算分退役：'
            '评分权威唯一收敛模型云；此桩绝不返回本地分数 */ '
            'return {blocked:true,baseline8:null,report:{anomalies:[]}}; }\n')
    nb = nb[:a] + stub + nb[e:]
    # 3) REPL（含 MIN markers for replacement count）
    import re
    for old, new in REPL[side]:
        cnt = nb.count(old)
        if cnt != 1:
            print(side, 'ERR repl anchor count', cnt, old[:70]); return False
        nb = nb.replace(old, new, 1)
    # 4) 块内统一 CRLF，块外不动
    nb = nb.replace('\r\n', '\n').replace('\n', '\r\n')
    out = s[:i] + nb + s[j:]
    with io.open(target, 'w', encoding='utf-8', newline='') as f:
        f.write(out)
    b = open(target, 'rb').read()
    print(side, 'OK md5=', hashlib.md5(b).hexdigest()[:8], 'bytes=', len(b),
          'bareLF=', b.count(b'\n') - b.count(b'\r\n'))
    return True

if __name__ == '__main__':
    for side in ('CLI', 'ADV'):
        inject(side)
