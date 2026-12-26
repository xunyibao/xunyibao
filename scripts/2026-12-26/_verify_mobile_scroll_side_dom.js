const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"file:///C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_mobile_scroll_side_local.html";
const PORT=9756,profile=fs.mkdtempSync(path.join(os.tmpdir(),"mss-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<80;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return true};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'张之千',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:TARGET});
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done && !!window.__chMobileScrollSideFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,400)};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};

 // 构造与真机一致的「已登录 + 已开通 + 场景激活(抑制既有 chatHomeBoot 1.5s 看门狗回弹)」态
 await g(`(function(){var a=document.getElementById('authOverlay');if(a)a.style.display='none';document.getElementById('appContainer').style.display='block';window.canShowLevel=function(L){return L==='L2'||L==='L3'};window.__sceneGoActive=true;})()`);

 ok(await g("window.__chMobileScrollSideFixDone===true"),"chMobileScrollSideFix 在链");
 ok(await g("!!document.getElementById('chMobileScrollSideCss')"),"chMobileScrollSideCss 在链");

 // === 场景1/2：图1 家庭工作台、图2 创业者工作台 专项测评专区可纵向滚动 ===
 for(const [tab,box,render,label] of [["l2wb","l2wbBox","renderL2FamilyWorkbench","图1 家庭工作台(S37-S42)"],["l3wb","l3wbBox","renderL3WorkbenchTab","图2 创业者工作台(S43-S48)"]]){
   await g(`(function(){try{chPanelClose()}catch(e){};try{closeModal()}catch(e){};chatHomeHide();var box=document.getElementById('${box}');if(box&&box.innerHTML.indexOf('尚未开通')>=0)box.innerHTML=${render}();switchTab('${tab}');window.scrollTo(0,0);})()`);
   await sleep(420);
   const st=await g(`(function(){var root=document.documentElement,body=document.body,ch=document.getElementById('chatHome');var pane=document.getElementById('tab-${tab}');var cssR=getComputedStyle(root),cssB=getComputedStyle(body);return {homeDisp:ch.style.display,cls:root.classList.contains('ch-app-scroll'),ovY:cssB.overflowY,ovX:cssB.overflowX,rootOvY:cssR.overflowY,scrollH:Math.max(root.scrollHeight,body.scrollHeight),innerH:window.innerHeight,paneDisp:pane?getComputedStyle(pane).display:'none',zone:!!document.querySelector('#${box} [id^=fhpZone_]')}})()`);
   ok(st.homeDisp==="none"&&st.cls===true,`${label}: chatHome 隐藏时 html.ch-app-scroll 生效`);
   ok(st.ovY==="auto"&&st.ovX==="hidden"&&st.rootOvY==="auto",`${label}: body/root overflow-y:auto & overflow-x:hidden (${st.ovY}/${st.ovX}/${st.rootOvY})`);
   ok(st.paneDisp==="block"&&st.zone,`${label}: 主应用层 tab-${tab} 含专项测评专区卡片`);
   ok(st.scrollH>st.innerH,`${label}: 内容超高 scrollHeight=${st.scrollH}>innerHeight=${st.innerH} 需可滚`);
   await g(`window.scrollTo(0,document.documentElement.scrollHeight)`);await sleep(180);
   const sy=await g("window.scrollY");
   ok(sy>0,`${label}: 页面可实际向下滚动 scrollY=${sy}`);
 }
 // 回首页态：P2 防晃不被破坏
 await g(`chatHomeShow();window.scrollTo(0,0)`);await sleep(420);
 const home=await g(`(function(){var root=document.documentElement,body=document.body,ch=document.getElementById('chatHome');return {disp:ch.style.display,cls:root.classList.contains('ch-app-scroll'),ovY:getComputedStyle(body).overflowY,rootOvY:getComputedStyle(root).overflowY,mov:getComputedStyle(document.querySelector('.chMainV2')).overflowY}})()`);
 ok(home.disp===""&&home.cls===false&&home.ovY==="hidden"&&home.rootOvY==="hidden","首页覆盖层态：ch-app-scroll 移除，html/body overflow-y:hidden（P2防晃不回退）");
 ok(home.mov==="auto","首页态 .chMainV2 内部滚动仍 auto");

 // === 场景3：图3 手机端侧边栏打开后可收起 ===
 const scrim=await g(`(function(){var sc=document.getElementById('chSvScrim'),ch=document.getElementById('chatHome');return {parentIsHome:sc&&sc.parentNode===ch,z:sc?getComputedStyle(sc).zIndex:'',onclick:sc?sc.getAttribute('onclick'):''}})()`);
 ok(scrim.parentIsHome&&scrim.z==="2"&&scrim.onclick==="chV2Drawer(false)",`遮罩移入 #chatHome 内 z=2 且点击关闭 (${JSON.stringify(scrim)})`);
 const closeBtn=await g(`(function(){var b=document.getElementById('chSvCloseFix');if(!b)return null;var r=b.getBoundingClientRect();return {txt:b.textContent.trim(),onclick:b.getAttribute('onclick'),w:r.width,h:r.height}})()`);
 ok(closeBtn&&closeBtn.txt==="✕"&&closeBtn.onclick==="chV2Drawer(false)"&&closeBtn.w>=44&&closeBtn.h>=44,`侧边栏新增「✕ 收起」按钮 44x44 (${JSON.stringify(closeBtn)})`);
 const menu=await g(`(function(){var b=document.getElementById('chMenuV2'),r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,disp:getComputedStyle(b).display}})()`);
 ok(menu.disp==="flex","手机端 ☰ 菜单按钮可见");
 await clickXY(menu.x,menu.y);await sleep(360);
 const opened=await g(`(function(){var sd=document.getElementById('chSideV2'),sc=document.getElementById('chSvScrim');return {open:sd.classList.contains('open'),show:sc.classList.contains('show'),scrimDisp:getComputedStyle(sc).display,sdZ:getComputedStyle(sd).zIndex}})()`);
 ok(opened.open&&opened.show&&opened.scrimDisp==="block"&&Number(opened.sdZ)>2,`侧边栏打开且遮罩显示，侧边栏 z=${opened.sdZ}>遮罩2`);
 const cpos=await g(`(function(){var b=document.getElementById('chSvCloseFix'),r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
 await clickXY(cpos.x,cpos.y);await sleep(360);
 const closedByBtn=await g(`(function(){var sd=document.getElementById('chSideV2'),sc=document.getElementById('chSvScrim');return {open:sd.classList.contains('open'),show:sc.classList.contains('show')}})()`);
 ok(!closedByBtn.open&&!closedByBtn.show,"真鼠标点「✕ 收起」→ 侧边栏与遮罩关闭");
 await clickXY(menu.x,menu.y);await sleep(360);
 const hit=await g(`(function(){var e=document.elementFromPoint(330,420);return {id:e?e.id:'',cls:e?e.className:''}})()`);
 ok(hit.id==="chSvScrim",`遮罩右侧区域命中 #chSvScrim (${JSON.stringify(hit)})`);
 await clickXY(330,420);await sleep(360);
 const closedByScrim=await g(`!document.getElementById('chSideV2').classList.contains('open') && !document.getElementById('chSvScrim').classList.contains('show')`);
 ok(closedByScrim,"真鼠标点遮罩→ 侧边栏收起");
 // 不变式
 ok(await g("canShowLevel('L2')!==false"),"测试态 L2 已开通（真鼠标 DOM 在真实态执行）");

 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
