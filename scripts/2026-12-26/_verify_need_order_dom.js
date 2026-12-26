const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"http://127.0.0.1:18766/index.html";
const PORT=9792,profile=fs.mkdtempSync(path.join(os.tmpdir(),"no-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+PORT,"--user-data-dir="+profile,TARGET],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<120;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 if(!u)throw new Error("NO_TARGET");
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map(),exc=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}if(m.method==="Runtime.exceptionThrown"){const d=(m.params||{}).exceptionDetails||{};exc.push((((d.exception||{}).description)||d.text||"err").slice(0,200))}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Runtime.enable");await send("Page.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return true};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'张之千',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:TARGET});
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chNeedOrderFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,300)};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 const clickSel=async(sel)=>{const r=await g(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);if(!r||r.x==null)return false;await clickXY(r.x,r.y);return true};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};

 ok(await g("window.__chNeedOrderFixDone===true"),"chNeedOrderFix 在链");
 ok(await g("!!document.getElementById('chNeedOrderFix')"),"补丁块 DOM 在位");

 // 构造：已登录 + 登记勾选 2 项特征(sleep/emotion) + sleep 前置已完成(仅缺后置)、emotion 前后均未完成
 const setup=await g(`(function(){var a=document.getElementById('authOverlay');if(a)a.style.display='none';var ac=document.getElementById('appContainer');if(ac)ac.style.display='block';window.canShowLevel=function(){return true};window.__sceneGoActive=true;var fm=famData(),me=null;for(var i=0;i<fm.members.length;i++)if(String(fm.members[i].id)==='me'){me=fm.members[i];break}if(!me)return {err:'NO_ME'};me.baseDiseases=['sleep','emotion'];saveFam(fm);var sk=specKey('me');save(sk,{memberId:'me',sheets:{sleep:{ts:Date.now(),ans:{}}},ts:Date.now()});var pk=postKey('me');save(pk,{memberId:'me',sheets:{},ts:Date.now()});return {must:unifiedRecommend('me').must.slice(),sleepDone:!!(memberSpec('me').sheets.sleep.ts),specN:SPEC_SHEETS.length}})()`);
 ok(setup&&!setup.err&&setup.must.indexOf('sleep')>=0&&setup.must.indexOf('emotion')>=0&&setup.sleepDone,"构造登记勾选必做 + sleep 前置已完成");

 // 把「一键完成应做项」按钮渲染到临时容器，真鼠标点击（先隐藏 #chatHome 模拟已进入详细自查页）
 await g(`(function(){try{chatHomeHide()}catch(e){};var h=document.getElementById('chTestHost');if(h)h.remove();var d=document.createElement('div');d.id='chTestHost';d.style.cssText='position:fixed;left:0;top:0;z-index:999999;background:#fff';d.innerHTML=tanweiSpecBoxHtml();document.body.appendChild(d);})()`);
 await sleep(120);
 const clicked=await clickSel('#chTestHost button[onclick="chNeedStartFull()"]');
 await g(`(function(){var h=document.getElementById('chTestHost');if(h)h.remove()})()`);
 await sleep(200);
 ok(clicked,"真鼠标点击「一键完成应做项」按钮");

 const q=await g(`(function(){var q=window.__chNeedQueue;return q?{mid:q.mid,idx:q.idx,steps:q.steps.map(function(s){return s.sid+'/'+(s.pre?'P':'-')+(s.post?'Q':'-')}),type:quizState.type,sid:quizState.sid||'',chainPost:!!quizState.chainPost}:null})()`);
 ok(q&&q.idx===0&&q.mid==='me',"答题前建立重排队列 __chNeedQueue");
 ok(q&&q.steps.length===2&&q.steps[0]==='sleep/P-'&&q.steps[1]==='emotion/--',"题目顺序重排：跳过已完成前置，前置紧接后置 "+JSON.stringify(q&&q.steps));
 ok(q&&q.type==='post'&&q.sid==='sleep',"首步直达 sleep 仅缺的后置核查");

 // 真鼠标答完 queue 全部步骤（自动衔接，不回列表重点击）
 let stepsMoved=0,guard=0;
 const firstOrder=await g("window.__chNeedQueue?window.__chNeedQueue.idx:-1");
 while(guard++<120){
   const st=await g(`(function(){var q=window.__chNeedQueue;return {q:q?q.idx:-1,type:quizState&&quizState.type,sid:quizState&&(quizState.sid||''),current:quizState&&quizState.current,len:quizState&&quizState.list?quizState.list.length:0}})()`);
   if(!st||st.__evalErr)break;
   if(st.q===firstOrder&&stepsMoved===0){} // start
   if(st.q<0)break; // 队列完成
   if(st.type==='spec'){
     const hasOpt=await g("!!document.querySelector('#quizContent .quiz-opt, #quizContent .qz-opt')");
     const hasTa=await g("!!document.querySelector('#quizContent .spec-ta')");
     if(hasOpt)await clickSel('#quizContent .quiz-opt, #quizContent .qz-opt');
     await g("(function(){var e=document.querySelector('#quizContent .spec-ta');if(e){e.value='自我观察填写';e.dispatchEvent(new Event('input',{bubbles:true}))}[].slice.call(document.querySelectorAll('#quizContent .spec-free-in')).forEach(function(x){x.value='补充填写';x.dispatchEvent(new Event('input',{bubbles:true}))})})()");
     await clickSel('#quizNext');
   }else if(st.type==='post'){
     const opt=await clickSel('[onclick*="postPick("]');
     const next=await clickSel('[onclick="postNext()"]');
     const fin=await clickSel('[onclick="finishPost()"]');
     if(!next&&!fin){await sleep(40);continue}
   }else{await sleep(40);continue}
   await sleep(22);
   // 记录队列推进次数
   const qi=await g("window.__chNeedQueue?window.__chNeedQueue.idx:-1");
   if(qi>stepsMoved){stepsMoved=qi}
 }
 await sleep(160);
 ok(stepsMoved>=1,"真鼠标连续作答自动衔接下一应做项无需回列表重点击（idx 0→"+stepsMoved+"→完成）");
 const done=await g(`(function(){var q=window.__chNeedQueue,box=document.getElementById('quizResult'),sp=memberSpec('me').sheets,p2=memberPost2('me').sheets;return {queueGone:!q,card:box?box.innerHTML.indexOf('应做项已一次完成')>=0:false,sleepPre:!!(sp.sleep&&sp.sleep.ts),emotionPre:!!(sp.emotion&&sp.emotion.ts),sleepPost:!!(p2.sleep&&p2.sleep.ts),emotionPost:!!(p2.emotion&&p2.emotion.ts)}})()`);
 ok(done&&done.queueGone,"队列完成后自动清空 __chNeedQueue");
 ok(done&&done.card,"展示「应做项已一次完成」总览卡（非单项完成停住）");
 ok(done&&done.sleepPre&&done.sleepPost&&done.emotionPre&&done.emotionPost,"2 项前置与后置全部一次落库");

 // resetQuiz 清队列防御
 await g(`(function(){window.__chNeedQueue={mid:'me',steps:[],idx:0};try{resetQuiz()}catch(e){}})()`);
 ok(await g("!window.__chNeedQueue"),"resetQuiz 主动清除队列防残留");

 ok(exc.length===0,"零 JS 异常 exc="+exc.length+(exc.length?" :: "+exc.slice(0,3).join(" | "):""));
 console.log("TOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F?1:0);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
