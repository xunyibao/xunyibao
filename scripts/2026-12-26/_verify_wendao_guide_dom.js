const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"http://127.0.0.1:18766/index.html";
const PORT=9815,profile=fs.mkdtempSync(path.join(os.tmpdir(),"wgv-"));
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
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete'&&!!window.__chWendaoGuideFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {EXC:r.result.exceptionDetails.text};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 await sleep(1000);
 await g(`(function(){var a=document.getElementById('authOverlay');if(a)a.style.display='none';window.canShowLevel=function(){return true};window.__sceneGoActive=true;try{chatHomeHide()}catch(e){}})()`);
 await sleep(600);

 // 构造探微结果 HTML 渲染到固定容器，并 spy startQuiz
 var prep=await g(`(function(){
   window.__wgSpy=[];var _sq=window.startQuiz;
   window.startQuiz=function(){window.__wgSpy.push({type:arguments[0],mid:(typeof quizState!=='undefined'&&quizState)?quizState.memberId:''});};
   window.__wgFull=renderTanweiResult({total:72,indices:[{key:'shen',name:'身心',score:68},{key:'jia',name:'家庭',score:75}],questionCount:36,flags:[]},'me',false);
   window.__wgLite=renderTanweiResult({total:72,indices:[],questionCount:36},'me',true);
   var d=document.createElement('div');d.id='chWgHost';d.style.cssText='position:fixed;left:0;top:0;width:390px;z-index:999999;background:#fff';
   d.innerHTML=window.__wgFull;document.body.appendChild(d);
   return {fullLen:window.__wgFull.length,liteLen:window.__wgLite.length};
 })()`);
 ok(prep&&prep.fullLen>prep.liteLen, "探微完整结果页渲染成功 ("+(prep&&prep.fullLen)+"B)");
 ok(await g(`window.__wgFull.indexOf('chWendaoGuideBox')>=0`), "完整结果页注入引导卡 #chWendaoGuideBox");
 ok(await g(`window.__wgLite.indexOf('chWendaoGuideBox')<0`), "noSummary 简版不重复注入引导卡");
 var txt=await g(`(function(){var b=document.getElementById('chWendaoGuideBox');return b?b.textContent:''})()`);
 ok(txt&&txt.indexOf('建议主动完成「问道」自测')>=0,"引导话语标题在链");
 ok(txt&&txt.indexOf('独立基准')>=0&&txt.indexOf('深度复评（57 题）')>=0,"引导话语含探微基准与问道57题口径");
 ok(txt&&txt.indexOf('实际作答')>=0&&txt.indexOf('探微结果会保留作对照')>=0,"引导话语含实际作答与保留对照口径");
 ok(txt&&txt.indexOf('仅为生活方式自我观察参考，不构成医学或心理诊断。')<0,"引导卡不新增整句免责（免责恒77）");

 // 真鼠标点击「去问道 · 深度复评（57题）」按钮
 var pt=await g(`(function(){var b=document.querySelector('#chWendaoGuideBox button[onclick="chWendaoGuideGo()"]');if(!b)return {no:1};b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();var cx=r.left+r.width/2,cy=r.top+r.height/2,h=document.elementFromPoint(cx,cy);return {x:cx,y:cy,hit:h?h.getAttribute('onclick')||h.tagName:'',txt:b.textContent}})()`);
 ok(pt&&!pt.no&&pt.hit==='chWendaoGuideGo()',"引导按钮可见且命中最上层 ("+(pt&&pt.hit)+")");
 await clickXY(pt.x,pt.y);await sleep(250);
 var spy=await g(`window.__wgSpy`);
 ok(spy&&spy.length===1&&spy[0].type==='wendao',"真鼠标点击走真实入口 startQuiz('wendao') "+JSON.stringify(spy));

 ok(exc.length===0,"零 JS 异常 "+JSON.stringify(exc.slice(0,3)));
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
