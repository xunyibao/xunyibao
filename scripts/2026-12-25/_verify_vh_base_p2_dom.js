const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const URL="https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY";
const CSS_ONE=fs.readFileSync("C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_vh_base_p2.css","utf8").trim().split(/\r?\n/).join(" ");
const MODE=process.argv[2]||"p2",PORT=Number(process.argv[3]||9668);
const profile=fs.mkdtempSync(path.join(os.tmpdir(),"p2dom-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
(async()=>{
 let u;for(let i=0;i<80;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:360,height:658,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:"(function(){try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'复现用户',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();"});
 await send("Page.navigate",{url:URL});
 for(let i=0;i<80;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)console.log("EVAL_ERR",JSON.stringify(r.result.exceptionDetails).slice(0,300));return r.result.result.value};
 await g(`(function(){var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');return true})()`);
 if(MODE==="p2") await g(`(function(){var s=document.createElement('style');s.id='chVhBaseP2Css';s.textContent=${JSON.stringify(CSS_ONE)};document.head.appendChild(s);return true})()`);
 await sleep(300);
 const m=await g(`(function(){
   var nm=document.querySelector('#v16BrandSeal .nm'),sl=document.querySelector('.chTopSlogan'),tv=document.querySelector('.chTopV2');
   function lines(el){if(!el)return -1;var r=el.getBoundingClientRect(),lh=parseFloat(getComputedStyle(el).lineHeight)||parseFloat(getComputedStyle(el).fontSize)*1.6;return Math.round(r.height/lh)}
   var kids=[];for(var c of tv.children){var r=c.getBoundingClientRect();kids.push({id:c.id||c.className,w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right)})}
   var de=document.documentElement,body=document.body,h=document.getElementById('chatHome'),mv=document.querySelector('.chMainV2');
   return {nmLines:lines(nm),nmW:nm?Math.round(nm.getBoundingClientRect().width):null,nmH:nm?Math.round(nm.getBoundingClientRect().height):null,
     slLines:lines(sl),slW:sl?Math.round(sl.getBoundingClientRect().width):null,slH:sl?Math.round(sl.getBoundingClientRect().height):null,
     topOverflow:Math.round(tv.scrollWidth-tv.clientWidth),maxRight:Math.max.apply(null,kids.map(k=>k.right)),kids:kids,
     htmlOv:getComputedStyle(de).overflowY,bodyOv:getComputedStyle(body).overflowY,chatW:Math.round(h.getBoundingClientRect().width),
     mvSH:mv.scrollHeight,mvCH:mv.clientHeight,mvOv:getComputedStyle(mv).overflowY,
     p1:getComputedStyle(h).height,p0gutter:getComputedStyle(de).scrollbarGutter,
     hasP2:!!document.getElementById('chVhBaseP2Css')};
 })()`);
 const isP2=MODE==="p2" && !!m.hasP2;
 ok(m.nmLines===1, `「询祐阁」一行 (lines=${m.nmLines},w=${m.nmW},h=${m.nmH})`);
 ok(m.slLines===1, `标语一行 (lines=${m.slLines},w=${m.slW},h=${m.slH})`);
 ok(m.topOverflow===0 && m.maxRight<=360, `顶栏零溢出 (overflow=${m.topOverflow},maxRight=${m.maxRight})`);
 const btns=m.kids.filter(k=>/v21WbTop|chNotifyEntryBtn|chMenuV2/.test(k.id));
 ok(btns.length>=2 && btns.every(b=>b.h>=44), `触摸目标>=44px ${JSON.stringify(btns.map(b=>b.id+":"+b.w+"x"+b.h))}`);
 if(isP2){
   ok(m.htmlOv==="hidden"&&m.bodyOv==="hidden", `外层 html/body overflow:hidden (${m.htmlOv}/${m.bodyOv})`);
   ok(m.chatW===360, `chatHome 宽恒 360 (${m.chatW})`);
   ok(m.mvSH>m.mvCH && m.mvOv==="auto", `内部滚动正常 (sh=${m.mvSH},ch=${m.mvCH},${m.mvOv})`);
   ok(m.p0gutter==="stable", "P0 scrollbar-gutter:stable 在链");
 }
 const seq=await g(`(function(){return new Promise(resolve=>{
   var out=[],n=0;
   function pick(){
     var h=document.getElementById('chatHome'),r=h.getBoundingClientRect();
     var nm=document.querySelector('#v16BrandSeal .nm'),sl=document.querySelector('.chTopSlogan');
     var st=document.querySelector('.chv3Stage'),sr=st?st.getBoundingClientRect():null;
     var co=document.querySelector('.chv3Composer'),cr=co?co.getBoundingClientRect():null;
     out.push([Math.round(r.left),Math.round(r.width),nm?Math.round(nm.getBoundingClientRect().width):null,sl?Math.round(sl.getBoundingClientRect().width):null,sr?Math.round(sr.left):null,cr?Math.round(cr.top):null,document.documentElement.clientWidth]);
     if(++n>=30)resolve(out);else setTimeout(pick,200);
   }
   pick();
 })})()`);
 const uniq=[...new Set(seq.map(x=>x.join(",")))];
 ok(uniq.length===1, `6秒布局恒定 UNIQUE_LAYOUTS=${uniq.length} ${JSON.stringify(uniq.slice(0,2))}`);
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})();
