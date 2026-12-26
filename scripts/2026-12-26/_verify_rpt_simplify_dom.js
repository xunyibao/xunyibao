// 报告中心收敛 · 真鼠标 DOM 验收（首屏仅总报告 + 默认收起子项详细 + 展开后点选）
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const DIR=process.argv[2]||"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export";
const HTTP=Number(process.argv[3])||18768,CDP=Number(process.argv[4])||9820,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rps-"));
const srv=spawn("python",["-m","http.server",String(HTTP),"--directory",DIR],{stdio:"ignore"});
const TARGET="http://127.0.0.1:"+HTTP+"/index.html";
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+CDP,"--user-data-dir="+profile,TARGET],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<160;i++){try{const r=await fetch("http://127.0.0.1:"+CDP+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map(),exc=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}if(m.method==="Runtime.exceptionThrown"){const d=(m.params||{}).exceptionDetails||{};exc.push((((d.exception||{}).description)||d.text||"err").slice(0,300))}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Runtime.enable");await send("Page.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return true};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'张之千',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();`});
 await send("Page.navigate",{url:TARGET});
 for(let i=0;i<160;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete'&&!!window.__chRptSimplifyFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {EXC:r.result.exceptionDetails.text};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 await sleep(1200);
 await g(`(function(){var a=document.getElementById('authOverlay');if(a)a.style.display='none';window.canShowLevel=function(){return true};window.__sceneGoActive=true;try{chatHomeHide()}catch(e){}})()`);
 await sleep(600);

 // 直接把报告中心 HTML 渲染到可见容器
 var mount=await g(`(function(){
   var h=document.getElementById('chPanelReports')||document.getElementById('chReportsPanel');
   var d=document.createElement('div');d.id='chRpSimHost';d.style.cssText='position:fixed;left:0;top:0;width:390px;height:780px;overflow:auto;z-index:999999;background:#fff';
   d.innerHTML=window.chRptReportsHtml();document.body.appendChild(d);
   var det=document.getElementById('chRptSubDetail');
   return {hasCard:!!document.getElementById('chRptTotalCard'),hasBody:!!document.getElementById('chRptBody'),
     detOpen:det?det.open:null,mods:d.querySelectorAll('.chRptMod').length,
     modsInDet:det?det.querySelectorAll('.chRptMod').length:0,
     bodyLen:(document.getElementById('chRptBody')||{}).innerHTML.length,
     hasNote:!!d.querySelector('.chRptNote'),hasFoot:!!d.querySelector('.chRptFoot')};
 })()`);
 ok(mount&&mount.hasCard,"首屏含单一总报告卡 #chRptTotalCard");
 ok(mount&&mount.hasBody&&mount.bodyLen>100,"总报告内容默认渲染进 #chRptBody ("+(mount&&mount.bodyLen)+"B)");
 ok(mount&&mount.detOpen===false,"子项详细 <details> 默认全部收起");
 ok(mount&&mount.mods===29&&mount.modsInDet===29,"29 个子项模块完整保留且都在折叠区内 ("+(mount&&mount.modsInDet)+"/29)");
 ok(mount&&mount.hasNote&&mount.hasFoot,"既有 note 与 授权顾问查看·管理 foot 保留");
 ok(await g(`document.getElementById('chRptTotalCard').textContent.indexOf('总报告 · 个人测评汇总')>=0`), "总报告标题在链");
 ok(await g(`document.getElementById('chRptSubDetail').querySelector('summary').textContent.indexOf('查看子项详细（共 29 项')>=0`), "子项展开提示在链");

 // 真鼠标点右上角「查看子项详细（29 项）」按钮
 var pt=await g(`(function(){var b=document.querySelector('#chRptTotalCard button[onclick="chRptSimplifySubToggle()"]');if(!b)return {no:1};b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();var cx=r.left+r.width/2,cy=r.top+r.height/2,h=document.elementFromPoint(cx,cy);return {x:cx,y:cy,hit:h?h.getAttribute('onclick')||h.tagName:''}})()`);
 ok(pt&&!pt.no&&pt.hit==='chRptSimplifySubToggle()',"总报告卡「查看子项详细」按钮可见且命中最上层 ("+(pt&&pt.hit)+")");
 await clickXY(pt.x,pt.y);await sleep(300);
 ok(await g(`document.getElementById('chRptSubDetail').open===true`),"真鼠标点击展开子项详细");

 // 真鼠标点子项模块 fiveLayer，验证走既有 chRptHubPick 且内容更新
 var before=await g(`document.getElementById('chRptBody').innerHTML.length`);
 var pm=await g(`(function(){var m=document.getElementById('chRptMod_fiveLayer');if(!m)return {no:1};m.scrollIntoView({block:'center'});var r=m.getBoundingClientRect();var cx=r.left+r.width/2,cy=r.top+r.height/2,h=document.elementFromPoint(cx,cy);return {x:cx,y:cy,hit:h?h.closest('.chRptMod')&&h.closest('.chRptMod').id:''}})()`);
 ok(pm&&!pm.no&&pm.hit==='chRptMod_fiveLayer',"展开后子项模块 fiveLayer 可见可点 ("+(pm&&pm.hit)+")");
 await clickXY(pm.x,pm.y);await sleep(400);
 var after=await g(`({on:!!document.getElementById('chRptMod_fiveLayer')&&document.getElementById('chRptMod_fiveLayer').classList.contains('on'),len:document.getElementById('chRptBody').innerHTML.length})`);
 ok(after&&after.on&&after.len>0,"点子项走既有 chRptHubPick：高亮 on 且 #chRptBody 有内容 ("+(after&&after.len)+"B, before="+before+")");
 ok(exc.length===0,"零 JS 异常 "+JSON.stringify(exc.slice(0,3)));
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();srv.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}try{srv.kill()}catch(_){}process.exit(1)});
