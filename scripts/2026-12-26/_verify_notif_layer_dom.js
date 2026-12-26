const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"http://127.0.0.1:18766/index.html";
const PORT=9810,profile=fs.mkdtempSync(path.join(os.tmpdir(),"nlv-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+PORT,"--user-data-dir="+profile,TARGET],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<120;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map(),exc=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}if(m.method==="Runtime.exceptionThrown"){const d=(m.params||{}).exceptionDetails||{};exc.push((((d.exception||{}).description)||d.text||"err").slice(0,300))}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Runtime.enable");await send("Page.enable");await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return true};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'张之千',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:TARGET});
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete'&&!!window.__chNotifLayerFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {EXC:r.result.exceptionDetails.text};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 await sleep(1000);
 await g(`(function(){var a=document.getElementById('authOverlay');if(a)a.style.display='none';window.canShowLevel=function(){return true};window.__sceneGoActive=true})()`);
 await sleep(600);

 // 路径1：chatHome 默认落地态点铃铛 → 通知面板可见且盖住 chatHome
 ok(await g(`getComputedStyle(document.getElementById('chatHome')).display==='flex'`),"chatHome 对话首页为默认落地态");
 var pt1=await g(`(function(){var b=document.getElementById('chNotifyEntryBtn'),r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
 await clickXY(pt1.x,pt1.y);await sleep(350);
 var st1=await g(`(function(){var n=document.getElementById('notifCenter'),ch=document.getElementById('chatHome');if(!n)return {no:1};var nr=n.getBoundingClientRect(),cx=nr.left+nr.width/2,cy=80,hit=document.elementFromPoint(cx,cy),top=hit;while(top&&top.parentElement)top=top.parentElement;return {nz:Number(getComputedStyle(n).zIndex),cz:Number(getComputedStyle(ch).zIndex),hitInPanel:!!(hit&&hit.closest&&hit.closest('#notifCenter')),txt:(n.textContent||'').slice(0,40)}})()`);
 ok(st1&&st1.nz>st1.cz,"chatHome 态通知面板层级高于 chatHome ("+st1.nz+">"+st1.cz+")");
 ok(st1&&st1.hitInPanel,"chatHome 态通知面板真实可见未被遮挡");
 await g(`(function(){try{closeNotifCenter()}catch(e){} var n=document.getElementById('notifCenter');if(n)n.remove()})()`);
 await sleep(100);

 // 路径2：主应用 topbar 点铃铛 → 通知面板可见
 await g(`(function(){var ch=document.getElementById('chatHome');if(ch)ch.style.display='none';var ac=document.getElementById('appContainer');if(ac)ac.style.display='block'})()`);
 await sleep(300);
 var pt2=await g(`(function(){var b=document.getElementById('notifBell'),r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
 await clickXY(pt2.x,pt2.y);await sleep(350);
 var st2=await g(`(function(){var n=document.getElementById('notifCenter');if(!n)return {no:1};var nr=n.getBoundingClientRect(),cx=nr.left+nr.width/2,cy=80,hit=document.elementFromPoint(cx,cy),top=hit;while(top&&top.parentElement)top=top.parentElement;return {nz:Number(getComputedStyle(n).zIndex),hitInPanel:!!(hit&&hit.closest&&hit.closest('#notifCenter')),txt:(n.textContent||'').slice(0,40)}})()`);
 ok(st2&&st2.nz>=13050,"主应用态通知面板层级 13050 ("+st2.nz+")");
 ok(st2&&st2.hitInPanel,"主应用态通知面板真实可见");
 await g(`(function(){try{closeNotifCenter()}catch(e){} var n=document.getElementById('notifCenter');if(n)n.remove()})()`);

 // 路径3：加载超时兜底（6s 后「加载中…」转为保守提示）
 await sleep(200);
 await g(`openNotifCenter()`);
 await sleep(6300);
 var st3=await g(`(function(){var t=document.getElementById('notifList');return {txt:t?t.textContent:''}})()`);
 ok(st3&&st3.txt.indexOf("加载中")<0,"通知面板不卡在加载中："+(st3&&st3.txt.slice(0,40)));

 ok(exc.length===0,"零 JS 异常 "+JSON.stringify(exc.slice(0,3)));
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
