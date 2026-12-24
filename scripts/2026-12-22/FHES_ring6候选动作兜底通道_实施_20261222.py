# -*- coding: utf-8 -*-
"""ring6 候选动作兜底通道 · 实施（字节级，行尾保真）
基线 feb5ea4e -> 新指纹（运行后打印）。两处插入：
  A) chatModelScript IIFE 内追加 window.chatModelCandidates 只读导出（复用引擎 chModelFillActions）
  B) ring6 同块插入 ring6CandidateActions helper + 改 ring6 未发布分支
"""
import hashlib

P='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html'
BASE_MD5='feb5ea4e70a608ff5fa35fa16f853ac8'

b=open(P,'rb').read()
assert hashlib.md5(b).hexdigest()==BASE_MD5, 'source not at baseline'

# ---------- A) IIFE 只读导出 ----------
ANCHOR_A=b'window.chatModelExplain=chModelExplain;'
assert b.count(ANCHOR_A)==1, 'anchor A not unique'
# 行尾：取锚点前的行尾风格
pos=b.find(ANCHOR_A)
line_end=b'\r\n' if b[pos-2:pos]==b'\r\n' else b'\n'
EXPORT_LINES=[
'/* ===== ring6 candidate actions: read-only export (20261222) ===== */',
'window.chatModelCandidates=function(sid){',
'  var out=[];',
'  try{',
"    var rules=(typeof chModelLiveRules==='function')?chModelLiveRules():CH_MODEL_RULES_SEED;",
'    var rule=null;',
'    for(var i=0;i<rules.length;i++)if(String(rules[i].sid)===String(sid)){rule=rules[i];break;}',
'    if(!rule)return out;',
"    var eligible=(rule.state==='active'&&rule.enabled===true&&rule.evidence!=='C'&&!!rule.source);",
'    if(!eligible)return out;',
'    out=chModelFillActions(rule.caseIds,rule.evidence);',
'  }catch(e){out=[];}',
'  return out;',
'};',
]
export_block=(line_end.join(x.encode('utf-8') for x in EXPORT_LINES)+line_end)
b=b[:pos]+export_block+b[pos:]

# ---------- B) ring6 helper + 分支 ----------
ANCHOR_B=b'function ring6(m){'
assert b.count(ANCHOR_B)==1, 'anchor B not unique'
pos=b.find(ANCHOR_B)
# helper 所在块行尾：检测 ring6 段内 CRLF
seg_end=b.find(b'function paneHtml()',pos)
seg=b[pos:seg_end]
helper_end=b'\r\n' if seg.count(b'\r\n')>=seg.count(b'\n') else b'\n'
HELPER_LINES=[
'function ring6CandidateActions(abn){',
'  var out=[],seen={};',
'  try{',
"    if(typeof window.chatModelCandidates!=='function')return out;",
'    var list=(Array.isArray(abn)?abn:[]).slice().sort(function(p,q){return (Number(q&&q.sev)||0)-(Number(p&&p.sev)||0)});',
'    for(var i=0;i<list.length;i++){',
'      var x=list[i]||{},sid=String(x.id||"");',
'      if(!sid||seen[sid])continue;',
'      seen[sid]=1;',
'      var acts=window.chatModelCandidates(sid)||[];',
'      for(var j=0;j<acts.length;j++){',
'        var a=acts[j]||{};',
'        out.push({name:String(x.name||""),sev:Number(x.sev)||0,caseId:a.caseId,sCode:a.sCode,scene:a.scene,action:a.action,freq:a.freq,evidence:a.evidence,disclaimer:a.disclaimer});',
'      }',
'      if(out.length>=6)break;',
'    }',
'  }catch(e){out=[];}',
'  return out;',
'}',
]
helper_block=(helper_end.join(x.encode('utf-8') for x in HELPER_LINES)+helper_end)
b=b[:pos]+helper_block+b[pos:]

# ---------- B2) ring6 未发布分支替换 ----------
OLD='    if(!hasRec)return h+\'<div class="fc-empty">顾问尚未发布改善建议；发布后同步到这里。当前无付费推送。</div></div>\';'.encode('utf-8')
assert b.count(OLD)==1, 'old ring6 branch not unique: %d'%b.count(OLD)
NEW_LINES=[
'    if(!hasRec){',
'      var cand=redline(a)?[]:ring6CandidateActions((a&&a.abnormal)||[]);',
'      if(redline(a))h+=\'<div class="fc-redline">命中预警 / 危机信号：仅提供关怀与转介建议，不推送付费产品。</div>\';',
'      if(!cand.length)return h+\'<div class="fc-empty">\u987e\u95ee\u5c1a\u672a\u53d1\u5e03\u6539\u5584\u5efa\u8bae\uff1b\u5f53\u524d\u547d\u4e2d\u7684\u4fe1\u53f7\u8bc1\u636e\u4e0d\u8db3\u6216\u6682\u65e0\u9700\u91cd\u70b9\u5173\u6ce8\u7684\u4fe1\u53f7\uff0c\u6682\u4e0d\u63d0\u4f9b\u5019\u9009\u52a8\u4f5c\u3002\u53d1\u5e03\u540e\u540c\u6b65\u5230\u8fd9\u91cc\u3002\u5f53\u524d\u65e0\u4ed8\u8d39\u63a8\u9001\u3002</div></div>\';',
'      h+=\'<div style="font-weight:700;margin:8px 0 6px">\u5019\u9009\u52a8\u4f5c\uff08\u81ea\u8bc4\u547d\u4e2d \u00b7 \u751f\u6d3b\u5316\u53c2\u8003\uff09<span class="fc-src">\u6570\u636e\u6e90\uff1a\u5019\u9009\u6848\u4f8b\u5e93\uff08A/B \u7ea7\u8bc1\u636e\uff09\u00b7 \u987e\u95ee\u672a\u53d1\u5e03\u65f6\u7684\u4e34\u65f6\u53c2\u8003</span></div>\';',
'      h+=\'<table class="fc-tbl"><thead><tr><th>\u5173\u6ce8\u4fe1\u53f7</th><th>\u573a\u666f</th><th>\u53ef\u505a\u7684\u4e8b</th><th>\u9891\u7387</th></tr></thead><tbody>\';',
'      for(var ci=0;ci<cand.length;ci++){',
'        var c=cand[ci]||{};',
'        h+=\'<tr><td>\'+hsc(c.name||"")+\' <span class="fc-meta">\'+hsc(c.evidence||"")+\'</span></td><td>\'+hsc(c.scene||"")+\'</td><td>\'+hsc(c.action||"")+\'</td><td class="fc-meta">\'+hsc(c.freq||"")+\'</td></tr>\';',
'      }',
'      h+=\'</tbody></table>\';',
'      for(var di=0;di<cand.length;di++){if(cand[di]&&cand[di].disclaimer){h+=\'<div class="fc-note">\'+hsc(cand[di].disclaimer)+\'</div>\';break;}}',
'      h+=\'<div class="fc-note">\u5019\u9009\u52a8\u4f5c\u4ec5\u4f9b\u751f\u6d3b\u65b9\u5f0f\u81ea\u6211\u89c2\u5bdf\u53c2\u8003\uff0c\u4e0d\u6784\u6210\u533b\u5b66\u6216\u5fc3\u7406\u8bca\u65ad\uff1b\u987e\u95ee\u7ec8\u5ba1\u53d1\u5e03\u540e\u4ee5\u987e\u95ee\u610f\u89c1\u4e3a\u51c6\u3002</div></div>\';',
'      return h;',
'    }',
]
new_block=helper_end.join(x.encode('utf-8') for x in NEW_LINES)+helper_end
b=b.replace(OLD,new_block,1)

open(P,'wb').write(b)
print('inserted export block:',len(export_block),'B, line_end=',line_end)
print('inserted helper block:',len(helper_block),'B, line_end=',helper_end)
print('new branch block:',len(new_block),'B')
print('NEW MD5=',hashlib.md5(b).hexdigest(),'bytes=',len(b))
print('counts: CRLF=%d LF=%d CR=%d bareLF=%d'%(b.count(b'\r\n'),b.count(b'\n'),b.count(b'\r'),b.count(b'\n')-b.count(b'\r\n')))
