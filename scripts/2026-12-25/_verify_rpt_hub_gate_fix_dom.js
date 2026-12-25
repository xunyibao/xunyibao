/* 报告中心门禁/阶段解锁入口改指 真DOM真鼠标点击验收（先看对应报告后测试，真实用户路径首页显示态） */
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const URL=process.argv[2]||"file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9702,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rhgate-"));
const args=["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"];
if(URL.startsWith("file:"))args.splice(1,0,"--allow-file-access-from-files");
const chrome=spawn(CHROME,args,{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
(async()=>{
 let u;for(let i=0;i<80;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'复现用户',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:URL});
 for(let i=0;i<90;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done && !!window.__chReportRouteFixDone && !!window.__chRptHubTestFixDone && !!window.__chRptHubGateFixDone && !!window.chRptHubOpen",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,300)};return r.result.result.value};
 ok(await g("!!window.__chRptHubGateFixDone"),"chRptHubGateFix 在链");

 // 4 个门禁/阶段解锁入口：真鼠标点击，断言打开对应单报告页，且不再出现门禁拦截 toast
 const cases=[
   {key:"gate",name:"家庭能量场"},
   {key:"wendao",name:"六维本源"},
   {key:"weiyisheng",name:"十维生命状态"},
   {key:"personalSix",name:"六维本源"}
 ];
 for(const c of cases){
   await g(`(function(){try{closeModal&&closeModal()}catch(e){}try{chPanelClose&&chPanelClose()}catch(e){}try{chatHomeShow&&chatHomeShow()}catch(e){}document.querySelectorAll('.toast').forEach(function(t){t.remove()});return true})()`);
   await sleep(120);
   await g(`(function(){chPanelOpen('reports');return true})()`);
   await sleep(200);
   const rect=await g(`(function(){var e=document.getElementById('chRptMod_${c.key}');if(!e)return null;e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
   if(!rect){ok(false,c.key+" 卡未渲染");continue}
   await send("Input.dispatchMouseEvent",{type:"mousePressed",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await sleep(450);
   const st=await g(`(function(){
     var h=document.getElementById('chatHome'),bg=document.getElementById('chPanelBg'),body=document.getElementById('chRptBody');
     var _tts=document.querySelectorAll('.toast'),toasts=[];for(var i=0;i<_tts.length;i++)toasts.push(_tts[i].innerText||'');
     return {chatDisplay:h?getComputedStyle(h).display:null,
       panelOpen:bg?bg.classList.contains('open'):null,
       panelZ:bg?Number(getComputedStyle(bg).zIndex):null,
       rptBody:body?body.innerText.slice(0,160):null,
       toasts:toasts,
       gateToast:toasts.some(function(t){return t.indexOf('请先完成家人选择')>=0||t.indexOf('请先完成阶段')>=0||t.indexOf('解锁个人六')>=0})
     }})()`);
   const rightReport=st.rptBody&&st.rptBody.indexOf("当前仅显示「"+c.name+"」")>=0;
   const pass=st.panelOpen && rightReport && !st.gateToast && st.chatDisplay==="none";
   ok(pass,`${c.key} → 对应单报告「${c.name}」 chat=${st.chatDisplay} panel=${st.panelOpen} 门禁提示=${st.gateToast} body=${(st.rptBody||'').slice(0,40)}`);
 }
 console.log("\nTOTAL PASS=%d FAIL=%d",P,F);
 try{chrome.kill()}catch(e){}
 process.exit(F===0?0:1);
})();
