const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"file:///C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_chief_key_entry_local.html";
const PORT=9742,profile=fs.mkdtempSync(path.join(os.tmpdir(),"ckv-"));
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
 for(let i=0;i<120;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chHomeJitterP0Done",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {__evalErr:JSON.stringify(r.result.exceptionDetails).slice(0,400)};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 // 注入图1/图2 场景成员：本人张之千是经济管理方(占比50)，另3名家人
 await g(`(function(){var fm=famData();var want=[{id:'me',name:'张之千',relation:'本人',role:'owner',isFinKeeper:true,incomeShare:'50'},{id:'P2',name:'张炜',relation:'子女',role:'member'},{id:'P3',name:'夏平芹',relation:'父母',role:'member'},{id:'P4',name:'谭艳嫦',relation:'配偶',role:'member'}];fm.members=want.map(function(w){var old=(fm.members||[]).filter(function(m){return m.id===w.id})[0]||{};return Object.assign({isMinor:false},old,w)});saveFam(fm);return famData().members.map(function(m){return m.name})})()`);
 ok(await g("!!window.__chChiefKeyEntryFixDone===true"),"chChiefKeyEntryFix 在链");
 // l2MemberPanelHtml（图2 家庭成员管理）含关键人区块
 const l2=await g(`(function(){var h=l2MemberPanelHtml(famData());return {has:h.indexOf('chChiefKeyBlock')>=0,own:h.indexOf('主理人（本人）')>=0,key:h.indexOf('经济管理方 · 关键人')>=0,share:h.indexOf('占比 50%')>=0,setBtn:h.indexOf('设为关键人')>=0,cancelBtn:h.indexOf('取消关键人')>=0}})()`);
 ok(l2.has&&l2.own&&l2.key&&l2.share,"l2MemberPanelHtml(图2) 含主理人/关键人/占比50%标识");
 ok(l2.setBtn&&l2.cancelBtn,"含「设为关键人 / 取消关键人」切换按钮");
 // 家庭组设置弹窗（未开L2入口）真 DOM 可见可点
 await g(`showFamilyForm()`);await sleep(320);
 const st=await g(`(function(){var d=document.getElementById('dynModal');if(!d||getComputedStyle(d).display==='none')return {no:true};var r=d.getBoundingClientRect();var el=document.elementFromPoint(r.left+r.width/2,r.top+30);var blk=document.getElementById('chChiefKeyBlock');return {z:getComputedStyle(d).zIndex,inModal:!!(el&&d.contains(el)),hasBlock:!!blk,txt:blk?blk.innerText.slice(0,600):'',chatDisp:getComputedStyle(document.getElementById('chatHome')).display,L2:canShowLevel('L2')}})()`);
 ok(!st.no&&st.hasBlock,"家庭组设置弹窗含「主理人 · 经济管理方（关键人）」区块");
 ok(st.z==="13000"&&st.inModal,"弹窗 z=13000 可见可点 (hit chat="+st.chatDisp+")");
 ok(st.txt.indexOf("主理人 · 经济管理方（关键人）")>=0&&st.txt.indexOf("张之千")>=0&&st.txt.indexOf("主理人（本人）")>=0&&st.txt.indexOf("占比 50%")>=0,"本人显示主理人+关键人+占比50%");
 ok(st.txt.indexOf("张炜")>=0&&st.txt.indexOf("设为关键人")>=0,"家人显示「设为关键人」入口");
 ok(st.L2===false,"不绕 L2 门禁 canShowLevel('L2')=false");
 // 真鼠标点家人「设为关键人」→ isFinKeeper落库 + 徽标出现 + 按钮变取消关键人
 const before=await g(`(function(){return {key:!!(famData().members.filter(function(m){return m.id==='P2'})[0]||{}).isFinKeeper,role:((famData().members.filter(function(m){return m.id==='P2'})[0]||{}).role||'')}})()`);
 const pos=await g(`(function(){var blk=document.getElementById('chChiefKeyBlock'),all=blk.querySelectorAll('button');for(var i=0;i<all.length;i++){if((all[i].textContent||'').trim()==='设为关键人'){all[i].scrollIntoView({block:'center'});var r=all[i].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,onclick:all[i].getAttribute('onclick')}}}return null})()`);
 ok(!!pos&&/^chSetFinKeeper\('P2'\)$/.test(pos.onclick),"定位家人「设为关键人」按钮坐标 onclick="+pos.onclick);
 if(pos){await clickXY(pos.x,pos.y);await sleep(360);}
 const after=await g(`(function(){var m=famData().members.filter(function(x){return x.id==='P2'})[0]||{};var blk=document.getElementById('chChiefKeyBlock');return {key:!!m.isFinKeeper,role:m.role||'',txt:blk?blk.innerText.slice(0,700):'',cancelN:blk?blk.querySelectorAll('button').length:0}})()`);
 ok(before.key===false&&after.key===true,"真鼠标点击→张炜 isFinKeeper false→true 且 saveFam 落库");
 ok(after.role==='member',"不动 owner/member 授权链 (role 仍 member)");
 ok(after.txt.indexOf("张炜")>=0&&after.txt.indexOf("经济管理方 · 关键人")>=0,"张炜出现「经济管理方 · 关键人」徽标");
 ok(await g("!!document.getElementById('chChiefKeyBlock') && getComputedStyle(document.getElementById('dynModal')).zIndex==='13000'"),"切换后区块即刷新且弹窗仍 z=13000");
 // 再点「取消关键人」复原
 const pos2=await g(`(function(){var blk=document.getElementById('chChiefKeyBlock'),bs=blk.querySelectorAll('button');for(var i=0;i<bs.length;i++){if((bs[i].textContent||'').trim()==='取消关键人'&&bs[i].getAttribute('onclick')==="chSetFinKeeper('P2')"){bs[i].scrollIntoView({block:'center'});var r=bs[i].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}}return null})()`);
 if(pos2){await clickXY(pos2.x,pos2.y);await sleep(320);}
 ok(await g("!(famData().members.filter(function(x){return x.id==='P2'})[0]||{}).isFinKeeper"),"再点「取消关键人」→ isFinKeeper 复原 false");
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
