const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const URL=process.argv[2]||"file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9691,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rtrt-"));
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
 await send("Page.addScriptToEvaluateOnNewDocument",{source:"(function(){try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'复现用户',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();"});
 await send("Page.navigate",{url:URL});
 for(let i=0;i<80;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done && !!window.__chReportRouteFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)console.log("EVAL_ERR",JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result.result.value};
 await g(`(function(){var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');chV2Drawer(true);return true})()`);
 await sleep(400);
 async function injectEnhanced(){return g(`(function(){var host=document.getElementById('chSvScores');
   host.innerHTML=[
     '<details class="chSvScore" open><summary>五层能量场<span>24 分</span></summary><div class="chSvSbody">',
       '<button type="button" class="chSvLink" onclick="chEnergyReportOpen(\\'fiveLayer\\')">查看五层能量场报告 →</button>',
       '<button type="button" class="chSvLink" onclick="chatHomeMe()">去测评 / 更新（18 题体感）→</button></div></details>',
     '<details class="chSvScore" open><summary>六维本源<span>6 维</span></summary><div class="chSvSbody">',
       '<button type="button" class="chSvLink" onclick="chEnergyReportOpen(\\'sixRoot\\')">查看六维本源报告 →</button>',
       '<button type="button" class="chSvLink" onclick="chatHomeMe()">去测评 / 更新（36 题探微）→</button></div></details>',
     '<details class="chSvScore" open><summary>十维生命状态<span>10 维</span></summary><div class="chSvSbody">',
       '<button type="button" class="chSvLink" onclick="chEnergyReportOpen(\\'tenDim\\')">查看十维生命状态报告 →</button>',
       '<button type="button" class="chSvLink" onclick="chatHomeMe()">去测评 / 更新（36 题探微）→</button></div></details>',
     '<details class="chSvScore" open><summary>家庭能量场<span>94 分</span></summary><div class="chSvSbody">',
       '<button type="button" class="chSvLink" onclick="chEnergyReportOpen(\\'familyField\\')">查看家庭能量场报告 →</button>',
       '<button type="button" class="chSvLink" onclick="chFamGo(\\'gate\\')">去测家庭地基（27 题 · 免费）→</button>',
       '<button type="button" class="chSvLink" onclick="chRptHubSixPick(\\'家庭六\\')">家庭六 6 卷（116 题 · 主理人）怎么测 →</button>',
       '<button type="button" class="chSvLink" onclick="chFamilyChiefGuide()">了解家庭主理人 →</button></div></details>'
   ].join('');
   return document.getElementById('chSvScores').querySelectorAll('button').length})()`)}
 // 真鼠标逐个点击 6 个画框按钮
 const targets=[
   ["去测评 / 更新（18 题体感）→","fiveLayer"],
   ["六维本源","去测评 / 更新（36 题探微）→","sixRoot"],
   ["十维生命状态","去测评 / 更新（36 题探微）→","tenDim"],
   ["去测家庭地基（27 题 · 免费）→","familyField"],
   ["家庭六 6 卷（116 题 · 主理人）怎么测 →","familyField"],
   ["了解家庭主理人 →","CHIEF_MODAL"]
 ];
 for(const item of targets){
   const t=item.length===3?item[1]:item[0],key=item[item.length-1],sum=item.length===3?item[0]:null;
   await g(`(function(){try{closeModal()}catch(e){};try{chPanelClose&&chPanelClose()}catch(e){};var h=document.getElementById('chatHome');h&&(h.style.display='');chV2Drawer(true);return true})()`);
   await injectEnhanced();
   await sleep(80);
   const rect=await g(`(function(){var bs=document.querySelectorAll('#chSvScores button');for(var b of bs){if((b.textContent||'').trim()===${JSON.stringify(t)}){var d=b.closest('details'),sm=d&&d.querySelector('summary'),st=sm?sm.textContent||'':'';if(${JSON.stringify(sum)}===null||st.indexOf(${JSON.stringify(sum||'')})>=0){b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}}}return null})()`);
   if(!rect){ok(false,`${t} 未找到`);continue}
   await send("Input.dispatchMouseEvent",{type:"mousePressed",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await sleep(250);
   const r=await g(`(function(){var m=document.getElementById('dynModal'),p=document.querySelector('.chPanelBg.open');var top=document.elementFromPoint(window.innerWidth/2,window.innerHeight/2);
     return {panel:!!p,panelZ:p?getComputedStyle(p).zIndex:null,panelText:p?p.textContent:null,
       modal:!!m,modalZ:m?getComputedStyle(m).zIndex:null,modalVisible:!!(m&&m.contains(top)),modalText:m?m.textContent.slice(0,40):null}})()`);
   if(key==="CHIEF_MODAL"){
     ok(r.modal&&Number(r.modalZ)>9000&&r.modalVisible, `真点击 ${t} → 弹窗可见 z=${r.modalZ}`);
   }else{
     var NAME={fiveLayer:'五层能量场',sixRoot:'六维本源',tenDim:'十维生命状态',familyField:'家庭能量场'};ok(r.panel&&Number(r.panelZ)>9000&&(r.panelText||'').indexOf('当前仅显示「'+NAME[key]+'」')>=0, `真点击 ${t} (${key}) → 对应单报告打开 z=${r.panelZ} [${(r.panelText||'').slice(0,40)}]`);
   }
 }
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})();
