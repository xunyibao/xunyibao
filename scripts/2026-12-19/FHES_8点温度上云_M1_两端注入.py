# -*- coding: utf-8 -*-
"""阶段二 M1：两端注入块加云端评分权威 + 脱敏会话上报（单一 IIFE 内增量，核心零改）
- 同步渲染零改：finish/save8Silent 本地算分、落库、弹报告照旧
- 落库后异步 cloudSync：云端 evaluate 回写 scores + scoreSource="cloud"；session 上报脱敏副本
- 失败静默、本地兜底（本地 CORE 保留）
"""
import io, os, sys, hashlib

BASE = r'C:\Users\24826\WorkBuddy\2026-12-05-22-34-25'
ROOT = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包'
TARGETS = {
    'CLI': (ROOT + r'\_publish_relay_oldcloud_export\index.html', 'fhesTemp8CliBlock'),
    'ADV': (ROOT + r'\_publish_relay_newcloud\public\index.html', 'fhesTemp8AdvBlock'),
}

CLOUD_FN = r'''
  /* === 阶段二 M1：云端评分权威 + 脱敏会话上报（失败静默、本地兜底） === */
  var CLOUD={on:true,ver:"M1",evalOk:0,evalFail:0,sessOk:0,sessFail:0};
  function cloudPost(path,payload,cb){
    try{
      if(typeof apiPost!=="function"){cb&&cb(null);return}
      var p=apiPost(path,payload);
      if(!p||typeof p.then!=="function"){cb&&cb(null);return}
      p.then(function(d){cb&&cb(d)},function(){cb&&cb(null)});
    }catch(e){cb&&cb(null)}
  }
  function cloudSync(sess){
    try{
      cloudPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){
        try{
          if(d&&d.ok&&d.data&&d.data.score&&d.data.score.baseline8!=null){
            var sc=d.data.score,a=sessLoad(),hit=false;
            for(var i=0;i<a.length;i++)if(a[i]&&a[i].id===sess.id){
              a[i].scores={A:sc.A,G:sc.G,T:sc.T,baseline8:sc.baseline8,coverage:sc.coverage};
              a[i].report=sc.report;a[i].isReferenceOnly=sc.isReferenceOnly;
              a[i].scoreSource="cloud";a[i].cloudTrace=d.traceId||null;
              sessSave(a);CLOUD.evalOk++;hit=true;break
            }
            if(!hit)CLOUD.evalFail++;
          }else CLOUD.evalFail++;
        }catch(e){CLOUD.evalFail++}
      });
    }catch(e){CLOUD.evalFail++}
    try{
      var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report};
      cloudPost("/api/model/temp8/session",slim,function(d){if(d&&d.ok)CLOUD.sessOk++;else CLOUD.sessFail++});
    }catch(e){CLOUD.sessFail++}
  }
'''

STORE_ANCHOR = '  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}'

REPL = {
 'CLI': [
   ('    var a=sessLoad();a.push(sess);sessSave(a);\n    if(timer){clearInterval(timer);timer=null}',
    '    var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);\n    if(timer){clearInterval(timer);timer=null}'),
   ('      var a=sessLoad();a.push(sess);sessSave(a);var n=state.round;',
    '      var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);var n=state.round;'),
   ('core:CORE,uiVer:"1.2",tempBasis:tempBasis',
    'core:CORE,uiVer:"1.2",cloud:CLOUD,cloudSync:cloudSync,tempBasis:tempBasis'),
 ],
 'ADV': [
   # 修复 ui1.2 遗留真实缺陷：tempBasis 调用未定义的 validSession 导致 src 恒 none（本地验收假绿）
   ('  function tempBasis(cid){',
    '  /* __FHES_TEMP8_CLOUD_V1__ 修复 ui1.2 遗留 validSession 未定义 */\n  function validSession(s){if(!s||!s.scores||s.scores.baseline8==null)return false;if(s.scores.isReferenceOnly)return false;return true}\n  function tempBasis(cid){'),
   ('    var a=sessLoad();a.push(sess);sessSave(a);if(timer){clearInterval(timer);timer=null}showReport(sess,sc);',
    '    var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);if(timer){clearInterval(timer);timer=null}showReport(sess,sc);'),
   ('      var a=sessLoad();a.push(sess);sessSave(a);var n=t8State.round;',
    '      var a=sessLoad();a.push(sess);sessSave(a);cloudSync(sess);var n=t8State.round;'),
   ('core:CORE,uiVer:"1.2",tempBasis:tempBasis',
    'core:CORE,uiVer:"1.2",cloud:CLOUD,cloudSync:cloudSync,tempBasis:tempBasis'),
 ],
}

def inject(side):
    target, sid = TARGETS[side]
    raw = open(target,'rb').read()
    s = raw.decode('utf-8')
    open_tag = '<script id="'+sid+'">'
    i = s.index(open_tag); j = s.index('</script>', i) + len('</script>')
    block = s[i:j]
    if '__FHES_TEMP8_CLOUD_V1__' in block:
        print(side, 'ERR already injected'); sys.exit(3)
    if STORE_ANCHOR not in block:
        print(side, 'ERR store anchor missing'); sys.exit(4)
    nb = block.replace('\r\n','\n')
    nb = nb.replace(STORE_ANCHOR, STORE_ANCHOR + CLOUD_FN.replace('云端评分权威','__FHES_TEMP8_CLOUD_V1__ 云端评分权威'), 1)
    for old,new in REPL[side]:
        if nb.count(old)!=1:
            print(side, 'ERR repl anchor count', nb.count(old), old[:60]); sys.exit(5)
        nb = nb.replace(old,new,1)
    # 块内统一 CRLF，块外字节不动
    nb = nb.replace('\r\n','\n').replace('\n','\r\n')
    out = s[:i] + nb + s[j:]
    with io.open(target,'w',encoding='utf-8',newline='') as f: f.write(out)
    b = open(target,'rb').read()
    print(side,'OK md5=',hashlib.md5(b).hexdigest()[:8],'bytes=',len(b),
          'CRLF=',b.count(b'\r\n'),'bareLF=',b.count(b'\n')-b.count(b'\r\n'),'bareCR=',b.count(b'\r')-b.count(b'\r\n'))

if __name__=='__main__':
    for side in ('CLI','ADV'): inject(side)
