/* 4个能量报告页「授权顾问查看 · 管理」统一改指数据授权管理 真DOM真鼠标点击验收（非假绿） */
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9723,profile=fs.mkdtempSync(path.join(os.tmpdir(),"cmgm-"));
const args=["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"];
if(TARGET.startsWith("file:"))args.splice(1,0,"--allow-file-access-from-files");
const chrome=spawn(CHROME,args,{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
(async()=>{
 let u;for(let i=0;i<80;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:360,height:658,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return false};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'复现用户',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:TARGET});
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done && !!window.__chConsentMgmtFixDone && !!window.__chFamReportLinksFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,300)};return r.result.result.value};
 ok(await g("!!window.__chConsentMgmtFixDone"),"chConsentMgmtFix 在链");
 ok(await g("typeof window.__fhesConsent==='object' && typeof window.__fhesConsent.open==='function'"),"数据授权管理 API 在链");

 const reset=async()=>g(`(function(){try{closeModal&&closeModal()}catch(e){}try{chPanelClose&&chPanelClose()}catch(e){}var p=document.getElementById('fhesConsentPanel');p&&(p.style.display='none');var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');document.querySelectorAll('.toast').forEach(function(t){t.remove()});return true})()`);
 const clickText=async(sel,txt)=>{
   const rect=await g(`(function(){var bs=document.querySelectorAll(${JSON.stringify(sel)});for(var b of bs){if((b.textContent||'').replace(/\\s+/g,' ').trim()===${JSON.stringify(txt)}){b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}}return null})()`);
   if(!rect)return null;
   await send("Input.dispatchMouseEvent",{type:"mousePressed",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await sleep(350);
   return rect;
 };
 const snap=async()=>g(`(function(){
   var p=document.getElementById('fhesConsentPanel'),dm=document.getElementById('dynModal');
   var vis=p&&getComputedStyle(p).display!=='none';
   var hit=vis?(function(){var r=p.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)})():null;
   return {panel:vis?{z:Number(getComputedStyle(p).zIndex),txt:p.innerText.slice(0,120),inHit:!!(hit&&p.contains(hit)),grant:!!document.getElementById('fhesConsentGrant'),revoke:!!document.getElementById('fhesConsentRevoke')}:null,
     dynModal:dm&&getComputedStyle(dm).display!=='none'?{z:Number(getComputedStyle(dm).zIndex),txt:dm.innerText.slice(0,60)}:null,
     chatHomeZ:document.getElementById('chatHome')?Number(getComputedStyle(document.getElementById('chatHome')).zIndex):null,
     panelBgZ:document.getElementById('chPanelBg')?Number(getComputedStyle(document.getElementById('chPanelBg')).zIndex):null}
 })()`);

 // 变异探针：计数 __fhesConsent.open 与 openRptConsent 调用，证明拦截生效非假绿
 await g(`(function(){window.__cntOpen=0;window.__cntRpt=0;var o=window.__fhesConsent.open;window.__fhesConsent.open=function(){window.__cntOpen++;return o.apply(this,arguments)};var r=window.openRptConsent;window.openRptConsent=function(){window.__cntRpt++;return r.apply(this,arguments)}})()`);

 for(const key of ["fiveLayer","sixRoot","tenDim","familyField"]){
   await reset();await g(`window.__cntOpen=0;window.__cntRpt=0;chEnergyReportOpen('${key}')`);await sleep(280);
   const rect=await clickText('.chRptFoot button',"授权顾问查看 · 管理");
   const st=await snap();
   const cnt=await g(`({open:window.__cntOpen,rpt:window.__cntRpt})`);
   const NAME={fiveLayer:"五层能量场",sixRoot:"六维本源",tenDim:"十维生命状态",familyField:"家庭能量场"};
   ok(!!rect && st.panel && st.panel.z>9000 && st.panel.z>st.panelBgZ && st.panel.inHit && st.panel.grant && st.panel.revoke &&
      st.panel.txt.indexOf('数据授权管理（客户本人）')>=0 && !st.dynModal && cnt.open===1 && cnt.rpt===0,
      `${NAME[key]}「授权顾问查看 · 管理」→ 数据授权管理浮层 z=${st.panel&&st.panel.z}(>chatHome ${st.chatHomeZ},>panelBg ${st.panelBgZ}) 可见可点=${st.panel&&st.panel.inHit} 签署/撤销在链=${st.panel&&st.panel.grant&&st.panel.revoke} 原报告授权弹窗=${!!st.dynModal} open计数=${cnt.open} rpt计数=${cnt.rpt}`);
 }

 // 既有回归：家庭能量场报告页补链仍在，且未闭环
 await reset();await g("chEnergyReportOpen('familyField')");await sleep(300);
 ok(await g("!!document.getElementById('chFamStepLinks') && document.getElementById('chFamStepLinks').querySelectorAll('button').length===2"),
    "既有回归 chFamReportLinksFix 两级阶梯两入口仍在");

 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
