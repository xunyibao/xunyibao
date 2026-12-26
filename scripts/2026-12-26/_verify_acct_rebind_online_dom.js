// 线上真浏览器账户页回显验收：直接加载线上页面(已含补丁)，注入与线上一致登录态 uid
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET="https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY";
const CDP=9848,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rbondom-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+CDP,"--user-data-dir="+profile,TARGET],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<160;i++){try{const r=await fetch("http://127.0.0.1:"+CDP+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map(),exc=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}
   if(m.method==="Runtime.exceptionThrown"){const d=(m.params||{}).exceptionDetails||{};exc.push((((d.exception||{}).description)||d.text||"err").slice(0,300))}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Runtime.enable");await send("Page.enable");
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return true};
   try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UMTLI6RD877J',uid:'UMTLI6RD877J',name:'张之千',phone:'18875926867'}]));
   localStorage.setItem('wb_fhes_session',JSON.stringify('UMTLI6RD877J'));}catch(e){}})();`});
 await send("Page.navigate",{url:TARGET});
 for(let i=0;i<300;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete'&&typeof window.cloudUid==='function'&&typeof window.qtAcctState==='function'&&typeof window.chPanelOpen==='function'",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return {EXC:r.result.exceptionDetails.text};return r.result.result.value};
 await g(`(function(){
   window.__DIAG_SESSION__={access_token:'diag',user:{id:'2120857388729761792',phone:'18875926867'}};
   window.fhesAuth=function(){return {getSession:function(){return Promise.resolve({data:{session:window.__DIAG_SESSION__}})}}};
   var st=qtAcctState();st.uid=null;st.phone='';st.name='';st.boundId=null;st.boundCode='';
   window.__fhesConsent.status=function(){return Promise.resolve({ok:1,authorized:true,detail:{scope:['assess','profile34','disease_bind','journey','temp8'],version:10}})};
   window.apiGet=function(p){if(p==='/api/users')return Promise.resolve({'2120857388729761792':{bound_advisor_id:'2126021601588674560'}});return Promise.resolve(null)};
   return 'ok';
 })()`);
 const w=await g(`(function(){return {hasHydrate:window.chPanelOpen.toString().indexOf('_hydrate')>=0,hasFlag:!!window.__FHES_ACCT_REBIND_V1__,fn:window.chPanelOpen.toString().slice(0,220)}})()`);
 console.log("WRAP",JSON.stringify(w));
 await g(`(function(){if(typeof chPanelOpen==='function')chPanelOpen('acct');return 'opened'})()`);
 await sleep(6000);
 const r=await g(`(function(){
   var st=qtAcctState();var card=document.getElementById('fhesAcctCloudCard');
   var msg=document.getElementById('fhesAcctConsentMsg');
   var checked=[];document.querySelectorAll('.fhesAcctScope').forEach(function(x){if(x.checked)checked.push(x.value)});
   var cardText=card?card.innerText.replace(/\\s+/g,' '):'';
   return {patchActive:!!window.__FHES_ACCT_REBIND_V1__,st:{uid:st.uid,phone:st.phone,name:st.name,boundId:st.boundId,boundCode:st.boundCode},
     cardText:cardText.slice(0,260),consentMsg:msg?msg.textContent:'',checkedScopes:checked};
 })()`);
 console.log("ONLINE_DOM",JSON.stringify(r));
 console.log('AC',JSON.stringify(await g('(function(){return window.__AC__||[]})()')));
 console.log("EXC",JSON.stringify(exc));
 chrome.kill();process.exit(0);
})().catch(e=>{console.error("FATAL",e);try{chrome.kill()}catch(x){}process.exit(1)});
