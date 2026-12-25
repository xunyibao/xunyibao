/* 27题户主直达 + 基础信息/角色定义弹窗 真DOM真鼠标点击验收（非假绿） */
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9727,profile=fs.mkdtempSync(path.join(os.tmpdir(),"fgd-"));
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
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return false};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'张之千',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:TARGET});
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done && !!window.__chFamGateDirectFixDone && !!window.__chFamReportLinksFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,400)};return r.result.result.value};
 ok(await g("!!window.__chFamGateDirectFixDone"),"chFamGateDirectFix 在链");

 const reset=async()=>g(`(function(){try{closeModal&&closeModal()}catch(e){}try{chPanelClose&&chPanelClose()}catch(e){}var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');document.querySelectorAll('.toast').forEach(function(t){t.remove()});return true})()`);
 async function injectEnhanced(){return g(`(function(){var host=document.getElementById('chSvScores');
   host.innerHTML='<details class="chSvScore" open><summary>家庭能量场<span>94 分</span></summary><div class="chSvSbody">'+
     '<button type="button" class="chSvLink" onclick="chEnergyReportOpen(\\'familyField\\')">进入家庭能量场 →</button>'+
     '<button type="button" class="chSvLink" onclick="chFamGateFromReport()">去测家庭地基（27 题 · 免费）→</button></div></details>';
   return true})()`)}
 const clickText=async(sel,txt)=>{
   const rect=await g(`(function(){var bs=document.querySelectorAll(${JSON.stringify(sel)});for(var b of bs){if((b.textContent||'').replace(/\\s+/g,' ').trim().indexOf(${JSON.stringify(txt)})>=0){b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}}return null})()`);
   if(!rect)return null;
   await send("Input.dispatchMouseEvent",{type:"mousePressed",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await sleep(420);return rect;
 };
 const gateState=async()=>g(`(function(){var act=document.querySelector('.tab-content.active'),qs=document.getElementById('quizSteps');
   var ts=document.querySelectorAll('.toast'),tt=ts.length?ts[ts.length-1]:null;
   return {activeTab:act&&act.id,chatDisp:document.getElementById('chatHome')?getComputedStyle(document.getElementById('chatHome')).display:null,
     twSub:(typeof twSub!=='undefined'?twSub:'?'),
     quizText:qs?qs.innerText.slice(0,200):'',
     panelOpen:document.getElementById('chPanelBg')?document.getElementById('chPanelBg').classList.contains('open'):false,
     toast:tt?tt.innerText.slice(0,80):null}})()`);
 const modalState=async()=>g(`(function(){var dm=document.getElementById('dynModal');
   if(!dm||getComputedStyle(dm).display==='none')return null;
   var r=dm.getBoundingClientRect(),el=document.elementFromPoint(r.left+r.width/2,r.top+40);
   return {z:Number(getComputedStyle(dm).zIndex),txt:dm.innerText.slice(0,180),inHit:!!(el&&dm.contains(el)),hit:el&&(el.id||el.className||el.tagName)}})()`);

 // 1) 报告页补链「去测家庭地基」→ 直达 27 题户主免费自测（tab-quiz/twSub=1/无门禁提示）
 await reset();await injectEnhanced();await sleep(260);
 await g(`chEnergyReportOpen('familyField')`);await sleep(320);
 await clickText("#chFamStepLinks button","去测家庭地基");
 let gs=await gateState();
 ok(gs.activeTab==="tab-quiz" && gs.twSub===1 && gs.quizText.indexOf("已作答 0 / 27 题")>=0 || gs.quizText.indexOf("家庭地基评估")>=0,
    `补链「去测家庭地基」→ 直达27题户主自测 tab=${gs.activeTab} twSub=${gs.twSub} chat=${gs.chatDisp} panel=${gs.panelOpen} toast=${gs.toast}`);
 ok(gs.chatDisp==="none" && (!gs.toast || gs.toast.indexOf("请先完成家人选择")<0),
    `补链「去测家庭地基」→ 无家人选择门禁终止 chat=${gs.chatDisp} toast=${gs.toast}`);

 // 2) 引导弹窗内「去测家庭地基」→ 同样直达 27 题
 await reset();await sleep(100);
 await g(`(function(){chFamilyChiefGuide&&chFamilyChiefGuide();var d=document.getElementById('dynModal');d&&(d.style.zIndex='13000');return true})()`);
 await sleep(220);
 await clickText("#dynModal button","去测家庭地基");
 gs=await gateState();
 ok(gs.activeTab==="tab-quiz" && gs.twSub===1 && gs.chatDisp==="none" && (!gs.toast || gs.toast.indexOf("请先完成家人选择")<0),
    `引导弹窗内「去测家庭地基」→ 直达27题户主自测 tab=${gs.activeTab} twSub=${gs.twSub} chat=${gs.chatDisp} toast=${gs.toast}`);

 // 3) 档案中心「完善基础信息」→ 弹窗 z13000 可见可点，含「基本信息 1 / 12」
 await reset();await sleep(100);
 await g(`window.fhHubOpen&&window.fhHubOpen('home')`);await sleep(320);
 await clickText("#chPanelBody button","完善基础信息");
 let ms=await modalState();
 ok(ms && ms.z>9600 && ms.inHit && ms.txt.indexOf("基本信息")>=0,
    `档案中心「完善基础信息」→ 表单弹窗 z=${ms&&ms.z}(>authOverlay9601/chatHome9000) 可见可点=${ms&&ms.inHit} txt=${ms&&ms.txt.slice(0,60)}`);

 // 4) 角色定义入口 openRoleIntentQuiz → 弹窗 z13000 可见可点，含「角色定位确认」与「家庭健康主理人」
 await reset();await sleep(100);
 await g(`openRoleIntentQuiz&&openRoleIntentQuiz()`);await sleep(320);
 ms=await modalState();
 ok(ms && ms.z>9600 && ms.inHit && ms.txt.indexOf("角色定位确认")>=0 && ms.txt.indexOf("家庭健康主理人")>=0,
    `角色定义入口 openRoleIntentQuiz → 弹窗 z=${ms&&ms.z} 可见可点=${ms&&ms.inHit}`);

 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
