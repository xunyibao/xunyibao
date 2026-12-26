# -*- coding: utf-8 -*-
"""字节安全补丁：一键完成应做项 → 答题前重排题目顺序 + 队列连续作答

末尾单行追加 <script id="chNeedOrderFix">，幂等，零 JS 重建；
不动算法内核/评分/授权链/门禁，不自动代答（仍真人逐题作答）。
"""
import hashlib

F = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html"
BASE_MD5 = "532474f7c0272ecde68dcb9b8f4d6bc5"
BASE_EOL = (6301, 63, 96)
BASE_DISC = 77

b = open(F, "rb").read()
assert hashlib.md5(b).hexdigest() == BASE_MD5, "MD5 mismatch: " + hashlib.md5(b).hexdigest()
eol = (b.count(b"\r\n"), b.count(b"\n") - b.count(b"\r\n"), b.count(b"\r") - b.count(b"\r\n"))
assert eol == BASE_EOL, "EOL mismatch: " + str(eol)
assert b.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")) == BASE_DISC
assert b"chNeedOrderFix" not in b, "already patched"
assert b.count(b"</html>") == 3

JS = (
'<script id="chNeedOrderFix">(function(){'
'if(window.__chNeedOrderFixDone)return;window.__chNeedOrderFixDone=!0;'
'function _preOf(sid){return typeof postIdOfPre==="function"?postIdOfPre(sid):sid}'
'function _sheetDone(m,sid){return !!(m&&m.sheets&&m.sheets[sid]&&m.sheets[sid].ts)}'
'function _stepsOf(mid){try{var ur=unifiedRecommend(mid),need=(ur&&ur.must)||[],spec=memberSpec(mid)||{sheets:{}},p2=memberPost2(mid)||{sheets:{}},steps=[];'
  'for(var i=0;i<SPEC_SHEETS.length;i++){var sh=SPEC_SHEETS[i];if(need.indexOf(sh.id)<0)continue;'
  'var pid=_preOf(sh.id),pre=_sheetDone(spec,sh.id),post=_sheetDone(p2,pid);if(pre&&post)continue;'
  'steps.push({sid:sh.id,pid:pid,pre:pre,post:post})}return steps}catch(e){return[]}}'
'function _nameOf(sid){try{return typeof specName==="function"?specName(sid):(typeof itemNameById==="function"?itemNameById(sid):sid)}catch(e){return sid}}'
'function _launch(st){if(!st.pre&&typeof postSheetById==="function"&&postSheetById(st.pid))return void startSpecSheet(st.sid,!0);'
  'if(!st.post&&typeof postSheetById==="function"&&postSheetById(st.pid))return void startPost(st.pid,!0);'
  'startSpecSheet(st.sid,!0)}'
'function _doneCard(mid,total){try{'
  'document.getElementById("quizMain").classList.add("hidden");'
  'document.getElementById("quizIntro").classList.add("hidden");'
  'var box=document.getElementById("quizResult");box.classList.remove("hidden");'
  'var tpl=\'<div class="card"><div class="card-title">✅ 应做项已一次完成 · 共 __N__ 项</div>\''
    '+\'<div style="font-size:14px;color:#065F46;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px;padding:10px;margin-bottom:10px">已按重排后的顺序连续完成全部应做专项的前置调查表与后置六本源核查，结果已并入 34 项自查进度与交叉验证，顾问端可见。</div>\''
    '+\'<div style="display:flex;gap:8px;flex-wrap:wrap">\''
    '+\'<button class="mini-btn" style="background:var(--primary);color:#fff;border:none" onclick="goKuaiCha()">查看 34 项清单</button>\''
    '+\'<button class="mini-btn" style="background:var(--color-brand-deep);color:#fff;border:none" onclick="specReportShow(&quot;__MID__&quot;)">查看 34 项自查报告</button>\''
    '+\'<button class="mini-btn" onclick="resetQuiz()">返回自查中心</button></div></div>\';'
  'box.innerHTML=tpl.replace("__N__",String(total)).replace("__MID__",String(mid).replace(/[^a-zA-Z0-9_]/g,""));'
  '}catch(e){}}'
'function _advance(){var q=window.__chNeedQueue;if(!q)return;q.idx++;'
  'if(q.idx>=q.steps.length){var t=q.steps.length,m=q.mid;window.__chNeedQueue=null;_doneCard(m,t);'
    'try{showToast("应做项已全部完成（共 "+t+" 项）")}catch(e){}return}'
  'var st=q.steps[q.idx];try{showToast("应做项 "+(q.idx+1)+"/"+q.steps.length+"："+_nameOf(st.sid))}catch(e){}'
  '_launch(st)}'
'var _ofs=window.finishSpec;if(typeof _ofs==="function")window.finishSpec=function(){'
  'var mid=(typeof quizState!=="undefined"&&quizState.memberId)||"me",sid=(typeof quizState!=="undefined"&&quizState.sid)||"";'
  'var ret=_ofs.apply(this,arguments),q=window.__chNeedQueue,sp=memberSpec(mid)||{sheets:{}};'
  'var okSpec=!!(sp.sheets&&sp.sheets[sid]&&sp.sheets[sid].ts);'
  'if(q&&okSpec&&q.mid===mid&&q.steps[q.idx]&&q.steps[q.idx].sid===sid&&(!quizState||quizState.type!=="post"))setTimeout(_advance,30);'
  'return ret};'
'var _ofp=window.finishPost;if(typeof _ofp==="function")window.finishPost=function(){'
  'var mid=(typeof quizState!=="undefined"&&quizState.memberId)||"me",sid=(typeof quizState!=="undefined"&&quizState.sid)||"";'
  'var ret=_ofp.apply(this,arguments),q=window.__chNeedQueue,p2=memberPost2(mid)||{sheets:{}};'
  'var okPost=!!(p2.sheets&&p2.sheets[sid]&&p2.sheets[sid].ts);'
  'if(q&&okPost&&q.mid===mid&&q.steps[q.idx]&&q.steps[q.idx].pid===sid)setTimeout(_advance,30);'
  'return ret};'
'var _orq=window.resetQuiz;if(typeof _orq==="function")window.resetQuiz=function(){window.__chNeedQueue=null;return _orq.apply(this,arguments)};'
'var _ons=window.chNeedStartFull;if(typeof _ons==="function")window.chNeedStartFull=function(){'
  'var mid=(typeof _hdTestsMid!=="undefined"&&_hdTestsMid)||"me",steps=_stepsOf(mid);'
  'if(!steps.length)return void showToast("应做专项已全部完成");'
  'window.__chNeedQueue={mid:mid,steps:steps,idx:0};'
  'try{hdTestsEnter();showToast("已按应做项重排题目顺序（"+steps.length+" 项，前置→后置连续作答）")}catch(e){}'
  'return _launch(steps[0])};'
'})();</script>'
)

assert "\n" not in JS and "\r" not in JS, "JS must be single line"
js_bytes = JS.encode("utf-8")
idx = b.rfind(b"</html>")
assert idx > 0
out = b[:idx] + js_bytes + b[idx:]

eol2 = (out.count(b"\r\n"), out.count(b"\n") - out.count(b"\r\n"), out.count(b"\r") - out.count(b"\r\n"))
assert eol2 == BASE_EOL, "EOL drift after patch: " + str(eol2)
assert out.count("仅为生活方式自我观察参考，不构成医学或心理诊断。".encode("utf-8")) == BASE_DISC
assert out.count(b'id="chNeedOrderFix"') == 1
assert out.count(b"__chNeedOrderFixDone") == 2

open(F, "wb").write(out)
print("PATCHED", hashlib.md5(out).hexdigest()[:8], len(out), "delta", len(out) - len(b), "EOL", eol2)
