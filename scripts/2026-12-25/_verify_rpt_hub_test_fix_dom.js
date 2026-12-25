/* 报告中心14测试入口 真DOM真鼠标点击验收（本地补丁后，真实用户路径首页显示态） */
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const URL=process.argv[2]||"file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9703,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rhfix-"));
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
 ok(await g("!!window.__chRptHubTestFixDone"),"chRptHubTestFix 在链");

 // 逐个 quiz 入口：真鼠标点击，检查首页是否隐藏、弹窗/toast 层级>9000 或切到自查 tab
 const cases=[
   {key:"liugen18",expect:"modal",txt:"问卷知情同意书"},
   {key:"tanwei36",expect:"modal",txt:"问卷知情同意书"},
   {key:"renzhai",expect:"modal",txt:"人宅同构"},
   {key:"ownerCheck",expect:"modal",txt:"角色定位确认"},
   {key:"gate",expect:"report",txt:"家庭能量场"},
   {key:"wendao",expect:"report",txt:"六维本源"},
   {key:"weiyisheng",expect:"report",txt:"十维生命状态"},
   {key:"personalSix",expect:"report",txt:"六维本源"},
   {key:"startup",expect:"toast",txt:"深度题库"},
   {key:"awareness",expect:"tab",txt:"tab-jiadao"},
   {key:"familyWeekly",expect:"tab",txt:"twSub=2"},
   {key:"wdRetest",expect:"tab",txt:"wdSub=1"},
   {key:"homeSix",expect:"report",txt:"家庭能量场"},
   {key:"careerSix",expect:"report",txt:"六维本源"}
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
   await sleep(400);
   const st=await g(`(function(){
     var h=document.getElementById('chatHome'),dm=document.getElementById('dynModal'),bg=document.getElementById('chPanelBg');
     var _tts=document.querySelectorAll('.toast'),tt=_tts.length?_tts[_tts.length-1]:null,body=document.getElementById('chRptBody');
     var hit=document.elementFromPoint(180,320);
     function desc(e){if(!e)return null;return {tag:e.tagName,id:e.id,cls:(typeof e.className==='string'?e.className:'').slice(0,40),txt:(e.innerText||'').slice(0,40)}}
     return {chatDisplay:h?getComputedStyle(h).display:null,
       modal:dm&&getComputedStyle(dm).display!=='none'?{z:Number(getComputedStyle(dm).zIndex),txt:dm.innerText.slice(0,60)}:null,
       toast:tt?{z:Number(getComputedStyle(tt).zIndex),txt:tt.innerText.slice(0,60)}:null,
       panelOpen:bg?bg.classList.contains('open'):null,
       rptBody:body?body.innerText.slice(0,120):null,
       hit:hit?desc(hit):null,
       activeTabs:(function(){var a=[];document.querySelectorAll('.tab-content.active').forEach(function(t){a.push(t.id)});return a})(),
       twSub:typeof twSub!=='undefined'?twSub:null,wdSub:typeof wdSub!=='undefined'?wdSub:null
     }})()`);
   let pass=false,info="";
   if(c.expect==="modal"){
     pass=st.chatDisplay==="none" && st.modal && st.modal.z>9000 && st.modal.txt.indexOf(c.txt)>=0;
     info=`chat=${st.chatDisplay} modal z=${st.modal&&st.modal.z} txt=${st.modal&&st.modal.txt.slice(0,20)}`;
   }else if(c.expect==="toast"){
     pass=st.chatDisplay==="none" && st.toast && st.toast.z>9000 && st.toast.txt.indexOf(c.txt)>=0;
     info=`chat=${st.chatDisplay} toast z=${st.toast&&st.toast.z} txt=${st.toast&&st.toast.txt.slice(0,30)}`;
   }else if(c.expect==="tab"){
     pass=st.chatDisplay==="none" && (
       (c.key==="awareness" && st.activeTabs.indexOf("tab-jiadao")>=0) ||
       (c.key==="familyWeekly" && st.twSub===2) ||
       (c.key==="wdRetest" && st.wdSub===1));
     info=`chat=${st.chatDisplay} tabs=${JSON.stringify(st.activeTabs)} twSub=${st.twSub} wdSub=${st.wdSub}`;
   }else if(c.expect==="report"){
     pass=st.panelOpen && st.rptBody && st.rptBody.indexOf("当前仅显示「"+c.txt+"」")>=0;
     info=`panel=${st.panelOpen} body=${(st.rptBody||'').slice(0,50)}`;
   }
   ok(pass,`${c.key} (${c.expect}) → ${info}`);
 }
 console.log("\nTOTAL PASS=%d FAIL=%d",P,F);
 try{chrome.kill()}catch(e){}
 process.exit(F===0?0:1);
})();
