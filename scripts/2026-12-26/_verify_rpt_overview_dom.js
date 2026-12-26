// 总报告综述 + 四大类导航 + 付费锁 · 真鼠标 DOM 验收
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const DIR=process.argv[2]||"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export";
const HTTP=Number(process.argv[3])||18770,CDP=Number(process.argv[4])||9823,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rpo-"));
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
 for(let i=0;i<160;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete'&&!!window.__chRptOverviewFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {EXC:r.result.exceptionDetails.text};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 await sleep(1200);
 await g(`(function(){var a=document.getElementById('authOverlay');if(a)a.style.display='none';window.canShowLevel=function(){return false};window.canShowSvc=function(){return false};window.__ovGate=[];window.openRolePage=function(r){window.__ovGate.push(r)};window.__sceneGoActive=true;try{chatHomeHide()}catch(e){}})()`);
 await sleep(500);

 var mount=await g(`(function(){
   var d=document.createElement('div');d.id='chRpOvHost';d.style.cssText='position:fixed;left:0;top:0;width:390px;height:800px;overflow:auto;z-index:999999;background:#fff';
   d.innerHTML=window.chRptReportsHtml();document.body.appendChild(d);
   var ov=document.getElementById('chRptOverviewCard'),cats=document.getElementById('chRptOvCats');
   return {
     hasOv:!!ov, ovTxt:ov?ov.textContent:'',
     hasCats:!!cats, catCount:cats?cats.querySelectorAll('.chRptOvCat').length:0,
     catTxt:cats?cats.textContent:'',
     lockTags:d.querySelectorAll('.chRptLockTag').length,
     locked:d.querySelectorAll('.chRptMod[data-locked="1"]').length,
     detOpen:document.getElementById('chRptSubDetail').open,
     mods:d.querySelectorAll('.chRptMod').length,
     hasBody:!!document.getElementById('chRptBody'),
     hasFoot:!!d.querySelector('.chRptFoot')
   };
 })()`);
 ok(mount&&mount.hasOv&&mount.ovTxt.indexOf('总报告 · 综合综述')>=0,"综述卡 #chRptOverviewCard 在链");
 ok(mount&&mount.ovTxt.indexOf('当前客户')>=0&&mount.ovTxt.indexOf('张之千')>=0,"综述含当前客户信息");
 ok(mount&&mount.ovTxt.indexOf('三个面基础情况')>=0&&mount.ovTxt.indexOf('个人面')>=0&&mount.ovTxt.indexOf('家庭面')>=0&&mount.ovTxt.indexOf('事业面')>=0,"综述含个人/家庭/事业三面基础情况");
 ok(mount&&mount.ovTxt.indexOf('已完成')>=0,"综述含已完成测评汇总");
 ok(mount&&mount.hasCats&&mount.catCount===4,"四大类汇总按钮 4 个");
 ok(mount&&['个人','家庭','事业','练习打卡'].every(function(k){return mount.catTxt.indexOf(k)>=0}),"四大类标题齐全");
 ok(mount&&mount.catTxt.indexOf('需开通')>=0&&mount.catTxt.indexOf('含付费练习')>=0,"四大类含需开通与付费练习标注");
 ok(mount&&mount.locked>=9&&mount.lockTags>=9,"子项付费/需开通锁标与 data-locked 在链 ("+mount.locked+"/"+mount.lockTags+")");
 ok(mount&&mount.detOpen===false&&mount.mods===29&&mount.hasBody&&mount.hasFoot,"折叠子项/总报告体/授权foot 保留");

 // 未开通：先展开子项详细，再真鼠标点被锁子项 familyField -> 弹既有开通引导，不开内容
 await g(`document.getElementById('chRptSubDetail').open=true`);await sleep(250);
 var before=await g(`document.getElementById('chRptBody').innerHTML.length`);
 var pf=await g(`(function(){var m=document.getElementById('chRptMod_familyField');if(!m)return {no:1};m.scrollIntoView({block:'center'});var r=m.getBoundingClientRect();var cx=r.left+r.width/2,cy=r.top+r.height/2,h=document.elementFromPoint(cx,cy);return {x:cx,y:cy,hit:h?h.closest('.chRptMod')&&h.closest('.chRptMod').id:''}})()`);
 ok(pf&&!pf.no&&pf.hit==='chRptMod_familyField',"被锁子项 familyField 可见可点 ("+(pf&&pf.hit)+")");
 await clickXY(pf.x,pf.y);await sleep(300);
 var gated=await g(`({gates:window.__ovGate,bodyLen:document.getElementById('chRptBody').innerHTML.length,on:!!document.getElementById('chRptMod_familyField')&&document.getElementById('chRptMod_familyField').classList.contains('on')})`);
 ok(gated&&gated.gates.indexOf('L2')>=0&&!gated.on&&gated.bodyLen===before,"未开通点付费子项走 openRolePage('L2') 且不打开内容");

 // 未开通：真鼠标点「家庭 · 需开通」大类按钮 -> 展开子项+定位+弹开通引导
 var pc=await g(`(function(){var b=document.querySelector('.chRptOvCat[data-cat="family"]');if(!b)return {no:1};b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();var cx=r.left+r.width/2,cy=r.top+r.height/2,h=document.elementFromPoint(cx,cy);return {x:cx,y:cy,hit:h?h.closest('.chRptOvCat')&&h.closest('.chRptOvCat').getAttribute('data-cat'):''}})()`);
 ok(pc&&!pc.no&&pc.hit==='family',"「家庭 · 需开通」大类按钮可见可点 ("+(pc&&pc.hit)+")");
 await clickXY(pc.x,pc.y);await sleep(400);
 var catRes=await g(`({open:document.getElementById('chRptSubDetail').open,gates:window.__ovGate,hi:!!document.getElementById('chRptMod_gate')&&document.getElementById('chRptMod_gate').classList.contains('on')})`);
 ok(catRes&&catRes.open===true&&catRes.hi&&catRes.gates.indexOf('L2')>=0,"点家庭大类展开子项、定位 gate 并弹开通引导");

 // 免费子项 fiveLayer 真鼠标点击 -> 正常走 chRptHubPick，无锁标
 var noLock=await g(`!document.getElementById('chRptMod_fiveLayer').hasAttribute('data-locked')`);
 ok(noLock,"免费子项 fiveLayer 无锁标");
 var pm=await g(`(function(){var m=document.getElementById('chRptMod_fiveLayer');m.scrollIntoView({block:'center'});var r=m.getBoundingClientRect();var cx=r.left+r.width/2,cy=r.top+r.height/2;return {x:cx,y:cy}})()`);
 await clickXY(pm.x,pm.y);await sleep(400);
 var fm=await g(`({on:document.getElementById('chRptMod_fiveLayer').classList.contains('on'),len:document.getElementById('chRptBody').innerHTML.length})`);
 ok(fm&&fm.on&&fm.len>0,"免费子项正常打开 ("+fm.len+"B)");

 // 已开通：覆盖 canShowLevel/canShowSvc 为 true，重渲染 -> 锁标转「已开通」，点击 familyField 放行
 await g(`(function(){window.canShowLevel=function(){return true};window.canShowSvc=function(){return true};window.__ovGate=[];var d=document.getElementById('chRpOvHost');d.innerHTML=window.chRptReportsHtml();})()`);
 await sleep(300);
 var opened=await g(`({locked:document.querySelectorAll('.chRptMod[data-locked="1"]').length,okTag:document.querySelectorAll('.chRptLockTag.ok').length,catOk:document.querySelectorAll('.chRptOvCat .chRptLockTag.ok').length})`);
 ok(opened&&opened.locked===0&&opened.okTag>=9&&opened.catOk===2,"已开通后锁标转「已开通」且 data-locked 清零");
 await g(`chRptHubPick('familyField')`);await sleep(300);
 var passed=await g(`({gates:window.__ovGate,on:document.getElementById('chRptMod_familyField').classList.contains('on')})`);
 ok(passed&&passed.gates.length===0&&passed.on,"已开通点付费子项直接放行不开引导");

 ok(exc.length===0,"零 JS 异常 "+JSON.stringify(exc.slice(0,3)));
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();srv.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}try{srv.kill()}catch(_){}process.exit(1)});
