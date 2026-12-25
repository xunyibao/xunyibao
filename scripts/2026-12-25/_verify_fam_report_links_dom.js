/* 家庭能量场报告页补链 + 弹窗同名按钮防闭环 真DOM真鼠标点击验收 */
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const URL=process.argv[2]||"file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9713,profile=fs.mkdtempSync(path.join(os.tmpdir(),"famlnk-"));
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
 await send("Emulation.setDeviceMetricsOverride",{width:360,height:658,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return false};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'复现用户',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:URL});
 for(let i=0;i<90;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done && !!window.__chReportRouteFixDone && !!window.__chFamReportLinksFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,300)};return r.result.result.value};
 ok(await g("!!window.__chFamReportLinksFixDone"),"chFamReportLinksFix 在链");

 const reset=async()=>g(`(function(){try{closeModal&&closeModal()}catch(e){}try{chPanelClose&&chPanelClose()}catch(e){}var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');chV2Drawer(true);document.querySelectorAll('.toast').forEach(function(t){t.remove()});return true})()`);
 async function injectEnhanced(){return g(`(function(){var host=document.getElementById('chSvScores');
   host.innerHTML=[
     '<details class="chSvScore" open><summary>家庭能量场<span>94 分</span></summary><div class="chSvSbody">',
       '<button type="button" class="chSvLink" onclick="chEnergyReportOpen(\\'familyField\\')">查看家庭能量场报告 →</button>',
       '<button type="button" class="chSvLink" onclick="chFamGo(\\'gate\\')">去测家庭地基（27 题 · 免费）→</button>',
       '<button type="button" class="chSvLink" onclick="chRptHubSixPick(\\'家庭六\\')">家庭六 6 卷（116 题 · 主理人）怎么测 →</button>',
       '<button type="button" class="chSvLink" onclick="chFamilyChiefGuide()">了解家庭主理人 →</button></div></details>'
     ].join('');
   return document.getElementById('chSvScores').querySelectorAll('button').length})()`)}
 const clickText=async(sel,txt)=>{
   const rect=await g(`(function(){var bs=document.querySelectorAll(${JSON.stringify(sel)});for(var b of bs){if((b.textContent||'').replace(/\\s+/g,' ').trim()===${JSON.stringify(txt)}){b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}}return null})()`);
   if(!rect)return null;
   await send("Input.dispatchMouseEvent",{type:"mousePressed",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await sleep(450);
   return rect;
 };
 const snap=async()=>g(`(function(){
   var bg=document.getElementById('chPanelBg'),rbody=document.getElementById('chRptBody'),dm=document.getElementById('dynModal');
   var _ts=document.querySelectorAll('.toast'),tt=_ts.length?_ts[_ts.length-1]:null;
   return {panelOpen:bg?bg.classList.contains('open'):false,
     rptBody:rbody?rbody.innerText.slice(0,160):'',
     stepLinks:!!document.getElementById('chFamStepLinks'),
     stepBtns:(function(){var a=[];var s=document.getElementById('chFamStepLinks');if(s)s.querySelectorAll('button').forEach(function(b){a.push((b.innerText||'').trim())});return a})(),
     modal:dm&&getComputedStyle(dm).display!=='none'?{z:Number(getComputedStyle(dm).zIndex),txt:dm.innerText.slice(0,180)}:null,
     toast:tt?{z:Number(getComputedStyle(tt).zIndex),txt:tt.innerText.slice(0,80)}:null,
     chatDisplay:(document.getElementById('chatHome')?getComputedStyle(document.getElementById('chatHome')).display:null)
   }})()`);

 // 1) 侧栏两个红框按钮 -> 打开 familyField 报告页且补链出现
 for(const t of ["去测家庭地基（27 题 · 免费）→","家庭六 6 卷（116 题 · 主理人）怎么测 →"]){
   await reset();await injectEnhanced();await sleep(260);
   await clickText("#chSvScores button.chSvLink",t);
   await sleep(650);
   const st=await snap();
   ok(st.panelOpen && st.rptBody.indexOf('当前仅显示「家庭能量场」')>=0 && st.stepLinks && st.stepBtns.length===2,
     `侧栏「${t}」→ 家庭能量场报告页含两级阶梯两入口 (${JSON.stringify(st.stepBtns)}) panel=${st.panelOpen} body=${(st.rptBody||'').slice(0,60)} stepLinks=${st.stepLinks}`);
 }

 // 2) 报告页补链入口「去测家庭地基」-> 触发 chFamGo('gate')，门禁提示可见(z>9000)
 await reset();await injectEnhanced();await sleep(260);
 await clickText("#chSvScores button.chSvLink","去测家庭地基（27 题 · 免费）→");
 await sleep(250);
 await clickText("#chFamStepLinks button","去测家庭地基（27 题 · 免费）→");
 await sleep(350);
 let st=await snap();
 let gs=await g(`(function(){var act=document.querySelector('.tab-content.active'),qs=document.getElementById('quizSteps');return {tab:act&&act.id,twSub:(typeof twSub!=='undefined'?twSub:'?'),q:qs?qs.innerText.slice(0,120):''}})()`);
 ok(gs.tab==="tab-quiz" && gs.twSub===1 && gs.q.indexOf("家庭地基评估")>=0 && st.chatDisplay==="none" && (!st.toast||st.toast.txt.indexOf("请先完成家人选择")<0),
   `报告页补链「去测家庭地基」→ 直达27题户主免费自测 tab=${gs.tab} twSub=${gs.twSub} chat=${st.chatDisplay} toast=${st.toast&&st.toast.txt} panel=${st.panelOpen}`);

 // 3) 报告页补链入口「家庭六6卷怎么测」-> 打开两级阶梯引导弹窗
 await reset();await injectEnhanced();await sleep(260);
 await clickText("#chSvScores button.chSvLink","去测家庭地基（27 题 · 免费）→");
 await sleep(250);
 await clickText("#chFamStepLinks button","家庭六 6 卷（116 题 · 主理人）怎么测 →");
 await sleep(350);
 st=await snap();
 ok(st.modal && st.modal.z>9000 && st.modal.txt.indexOf('家庭主理人 · 怎么开通、怎么测')>=0,
   `报告页补链「家庭六6卷怎么测」→ 两级阶梯引导弹窗 z=${st.modal&&st.modal.z}`);

 // 4) 引导弹窗内同名按钮防闭环：点「家庭六6卷」不再回指 familyField 报告页
 // 4) 引导弹窗内同名按钮防闭环：hook chEnergyReportOpen 计数，点「家庭六6卷」不再回指 familyField
 await g(`(function(){var _o=window.chEnergyReportOpen;window.__famOpenCnt=0;window.chEnergyReportOpen=function(){window.__famOpenCnt++;return _o?_o.apply(this,arguments):void 0};return true})()`);
 const cnt0=await g("window.__famOpenCnt");
 const rect4=await clickText("#dynModal button","家庭六 6 卷（116 题 · 主理人）→");
 await sleep(400);
 st=await snap();
 const cnt1=await g("window.__famOpenCnt");
 ok(cnt1===cnt0 && !st.panelOpen,
   `引导弹窗内「家庭六6卷」→ 未回指 familyField 报告页 (chEnergyReportOpen调用 ${cnt0}→${cnt1} panel=${st.panelOpen})`);

 // 5) 引导弹窗内「去测家庭地基」→ 走 chFamGo('gate') 门禁提示，不回指 familyField
 await reset();
 await g(`(function(){chFamilyChiefGuide&&chFamilyChiefGuide();var d=document.getElementById('dynModal');d&&(d.style.zIndex='13000');return true})()`);
 await sleep(200);
 await g(`(function(){var _o=window.chEnergyReportOpen;window.__famOpenCnt=0;window.chEnergyReportOpen=function(){window.__famOpenCnt++;return _o?_o.apply(this,arguments):void 0};return true})()`);
 await clickText("#dynModal button","去测家庭地基（27 题 · 免费）→");
 await sleep(400);
 st=await snap();
 const cnt2=await g("window.__famOpenCnt");
 const gs5=await g(`(function(){var act=document.querySelector('.tab-content.active');return {tab:act&&act.id,twSub:(typeof twSub!=='undefined'?twSub:'?')}})()`);
 ok(cnt2===0 && gs5.tab==="tab-quiz" && gs5.twSub===1 && st.chatDisplay==="none",
   `引导弹窗内「去测家庭地基」→ 直达27题户主免费自测且未回指 familyField (调用=${cnt2} tab=${gs5.tab} twSub=${gs5.twSub} chat=${st.chatDisplay})`);

 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 try{chrome.kill()}catch(e){}
 process.exit(F===0?0:1);
})().catch(function(e){console.log("FATAL",e&&e.stack||e);process.exit(2)});
