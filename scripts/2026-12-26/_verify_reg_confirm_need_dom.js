const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"http://127.0.0.1:18765/index.html";
const PORT=9790,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rcn-"));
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
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chRegConfirmNeedDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,300)};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 const clickEl=async(sel)=>{const r=await g(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);if(!r)return false;await clickXY(r.x,r.y);return true};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};

 ok(await g("window.__chRegConfirmNeedDone===true"),"chRegConfirmNeedFix 在链");
 ok(await g("!!document.getElementById('chRegConfirmNeedFix')"),"补丁块 DOM 在位");

 // 构造已登录态 + 登记勾选特征（模拟基本信息第7步勾选）
 const setup=await g(`(function(){var a=document.getElementById('authOverlay');if(a)a.style.display='none';var ac=document.getElementById('appContainer');if(ac)ac.style.display='block';window.canShowLevel=function(){return true};window.__sceneGoActive=true;var fm=famData(),me=null;for(var i=0;i<fm.members.length;i++)if(String(fm.members[i].id)==='me'){me=fm.members[i];break}if(!me)return {err:'NO_ME'};me.baseDiseases=['sleep','emotion','digestion'];saveFam(fm);return {mid:me.id,sel:(memberById('me').baseDiseases||[]).slice(),specN:SPEC_SHEETS.length}})()`);
 ok(setup&&!setup.err&&setup.sel.length===3&&setup.specN===34,"构造已登记 3 项特征 + 34 项同源清单");

 // === 场景1：登记确认关口（hdTestsStartFull 弹出确认框，可增减） ===
 await g(`(function(){try{closeModal()}catch(e){};_hdTestsMid='me';hdTestsStartFull()})()`);
 await sleep(260);
 const cm=await g(`(function(){var d=document.getElementById('dynModal'),go=document.getElementById('chRegConfirmGo'),ed=document.getElementById('chRegConfirmEdit'),cnt=document.getElementById('chRegConfirmCount'),chips=document.querySelectorAll('#chRegConfirmChips .chRegChip');return {has:!!d,z:d?getComputedStyle(d).zIndex:'',go:!!go,ed:!!ed,cnt:cnt?cnt.textContent:'',chips:chips.length,goH:go?go.getBoundingClientRect().height:0}})()`);
 ok(cm.has&&cm.z==="13000","确认关口弹窗在链且层级 13000");
 ok(cm.go&&cm.ed&&cm.chips===34,"确认关口含确认/修改按钮与 34 个可勾选 chip");
 ok(cm.cnt==="已选 3 项","确认关口回显登记已选 3 项 ("+cm.cnt+")");
 ok(cm.goH>=44,"确认按钮触摸目标 ≥44px ("+cm.goH+")");

 // 真鼠标点 chip 增选一项
 const before=await g("(window._chRegTmpSel||[]).length");
 const chip=await g(`(function(){var e=[].slice.call(document.querySelectorAll('#chRegConfirmChips .chRegChip')).filter(function(x){return x.getAttribute('data-sid')==='energy'})[0];if(!e)return null;var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
 if(chip){await clickXY(chip.x,chip.y);await sleep(120)}
 const after=await g("(window._chRegTmpSel||[]).length");
 ok(after===before+1,"真鼠标点 chip 可增选登记特征 ("+before+"→"+after+")");

 // 真鼠标点「确认无误，继续」→ 落库并继续
 await clickEl("#chRegConfirmGo");await sleep(260);
 const saved=await g(`(function(){var m=memberById('me');return {sel:(m.baseDiseases||[]).slice(),modalGone:!document.getElementById('dynModal'),tab:(typeof _curTab!=='undefined'?_curTab:'')}})()`);
 ok(saved.sel.indexOf('energy')>=0&&saved.sel.length===4,"确认后登记特征落库 baseDiseases="+JSON.stringify(saved.sel));
 ok(saved.modalGone,"确认后弹窗关闭并继续执行原自查入口");

 // === 场景2：勾选并入必做来源（unifiedRecommend） ===
 const ur=await g(`(function(){var r=unifiedRecommend('me');return {must:r.must||[],regAdded:r.regAdded,total:r.total,whyEnergy:(r.why&&r.why['energy'])||[]}})()`);
 ok(['sleep','emotion','digestion','energy'].every(function(s){return ur.must.indexOf(s)>=0}),"登记勾选 4 项全部并入 unifiedRecommend.must");
 ok(ur.whyEnergy.indexOf("登记自述特征")>=0,"必做原因标注「登记自述特征」");

 // === 场景3：漏做补做提醒（renderUnifiedPush / tanweiSpecBoxHtml） ===
 const rp=await g(`(function(){var h=renderUnifiedPush(unifiedRecommend('me'));return {miss:h.indexOf('信息二次确认')>=0,btn:h.indexOf('chNeedStartFull()')>=0}})()`);
 ok(rp.miss&&rp.btn,"三场景结果含「信息二次确认·建议补测」块与一键按钮");
 const tb=await g(`(function(){var h=tanweiSpecBoxHtml();return {btn:h.indexOf('一键完成应做项')>=0,miss:h.indexOf('信息二次确认')>=0}})()`);
 ok(tb.btn&&tb.miss,"34 项盒子含「一键完成应做项」按钮与补测提醒");

 // === 场景4：一键串行只跳应做子集 ===
 const jump=await g(`(function(){try{chNeedStartFull();return {type:quizState.type,sid:quizState.sid||'',member:quizState.memberId}}catch(e){return {err:String(e)}}})()`);
 ok(jump&&!jump.err&&jump.type==='spec'&&ur.must.indexOf(jump.sid)>=0,"一键串行跳到应做子集首个未完成项 sid="+jump.sid);

 ok(exc.length===0,"零 JS 异常 exc="+exc.length+(exc.length?" :: "+exc.slice(0,3).join(" | "):""));
 console.log("TOTAL PASS="+P+" FAIL="+(F));
 chrome.kill();process.exit(F?1:0);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
