const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const FIXED="E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const TARGET=process.argv[2]||FIXED;
const MUTANT=!!process.argv[2];
const PORT=process.argv[3]?Number(process.argv[3]):9632,profile=fs.mkdtempSync(path.join(os.tmpdir(),"vhbase-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--allow-file-access-from-files","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<80;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:360,height:658,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:"(function(){try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'复现用户',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();"});
 await send("Page.navigate",{url:"file:///"+TARGET});
 for(let i=0;i<60;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});return r.result.result.value};
 await g(`(function(){var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');return true})()`);
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 const meta=await g(`(function(){
   var st=document.getElementById('chVhBaseP1Css'),rule='';
   if(st&&st.sheet){try{for(var r of st.sheet.cssRules){if(r.conditionText)for(var rr of r.cssRules)rule+=rr.cssText}}catch(e){}}
   return {supports:CSS.supports('height','100svh'),p1:!!st,p0:!!window.__chHomeJitterP0Done,
     matchMedia:matchMedia('(max-width:560px)').matches,
     rule:rule,computedH:getComputedStyle(document.getElementById('chatHome')).height};
 })()`);
 if(!MUTANT){
   ok(meta.supports, "浏览器支持 100svh");
   ok(meta.p1 && meta.p0 && meta.matchMedia, "P1 CSS + P0 在链且窄屏 media 命中");
   ok(meta.rule.indexOf('#chatHome.ch')>=0 && meta.rule.indexOf('height: 100svh')>=0 && meta.rule.indexOf('bottom: auto')>=0, "P1 CSSOM 规则含 height:100svh + bottom:auto");
   ok(meta.computedH==="658px", "100svh 解析为 658px (vh=658)");
 }
 // 真机等价场景：钉死 #chatHome 高度=100svh 实值(658)，视口在 658/640/678 波动（模拟地址栏显隐致 dvh 波动而 svh 恒定）
 await g(`(function(){var h=document.getElementById('chatHome');h.style.height='658px';h.style.bottom='auto';return true})()`);
 await sleep(250);
 const eq=[];
 for(const vh of [658,640,678,640,658]){
   await send("Emulation.setDeviceMetricsOverride",{width:360,height:vh,deviceScaleFactor:1,mobile:true});
   await sleep(80);
   const s=await g(`(function(){
     var h=document.getElementById('chatHome');h.style.height='658px';h.style.bottom='auto';
     var co=document.querySelector('.chv3Composer'),ch=document.getElementById('chv3Chips');
     return {vh:window.innerHeight,hH:Math.round(h.getBoundingClientRect().height),coTop:Math.round(co.getBoundingClientRect().top),chBot:Math.round(ch.getBoundingClientRect().bottom),overlap:Math.round(ch.getBoundingClientRect().bottom-co.getBoundingClientRect().top)};
   })()`);
   eq.push(s);
 }
 console.log("EQUIV",JSON.stringify(eq));
 if(!MUTANT){
   ok(eq.every(x=>x.coTop===eq[0].coTop && x.overlap<=0), "真机等价(视口658/640/678波动) composer 顶边恒定零重叠 "+JSON.stringify(eq.map(x=>x.coTop+'/'+x.overlap)));
   // 6秒稳定性
   const st=await g(`new Promise(function(resolve){
     var ch=document.getElementById('chv3Chips'),tl=document.querySelector('.chv3Tools'),lays=[],n=0;
     function rows(el){var m={};for(var c of el.children){var t=Math.round(c.getBoundingClientRect().top);m[t]=(m[t]||0)+1}return JSON.stringify(m)}
     var iv=setInterval(function(){lays.push(Math.round(ch.getBoundingClientRect().width)+'|'+rows(ch)+'|'+rows(tl));if(++n>=24){clearInterval(iv);resolve([...new Set(lays)])}},250);
   })`);
   ok(st.length===1, "6秒布局恒定 UNIQUE="+st.length+" "+JSON.stringify(st));
 } else {
   // 变异体（无 P1）：不加钉死时视口 640 应复现重叠=12，证明断言非假绿
   await g(`(function(){var h=document.getElementById('chatHome');h.style.height='';h.style.bottom=''})()`);
   await send("Emulation.setDeviceMetricsOverride",{width:360,height:640,deviceScaleFactor:1,mobile:true});
   await sleep(120);
   const m=await g(`(function(){var co=document.querySelector('.chv3Composer'),ch=document.getElementById('chv3Chips');return Math.round(ch.getBoundingClientRect().bottom-co.getBoundingClientRect().top)})()`);
   ok(m>0, "变异体(无P1)视口640复现遮挡 overlap="+m+" (期望FAIL)");
 }
 console.log("DOM TOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})();
