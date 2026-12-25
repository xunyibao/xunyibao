const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const TARGET=process.argv[2]||"file:///C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_fam_perm_entry_local.html";
const PORT=9733,profile=fs.mkdtempSync(path.join(os.tmpdir(),"fpev-"));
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
 // 注入一名家人成员（仅在运行时对象，便于验证成员级权限按钮）
 await g(`(function(){var fm=famData();if(fm&&fm.members&&!fm.members.some(function(m){return m.id==='P13800000001'})){fm.members.push({id:'P13800000001',name:'李伴侣',relation:'配偶',gender:'女',age:'39',role:'member',isMinor:false,phone:'13800000001',updatedAt:Date.now()});saveFam(fm)}return famData().members.map(function(m){return m.name})})()`);
 ok(await g("!!window.__chFamPermEntryFixDone===true"),"chFamPermEntryFix 在链 (本地 patch)");
 // 首页态点家庭组设置（真DOM）
 await g(`showFamilyForm()`);await sleep(320);
 const st=await g(`(function(){var d=document.getElementById('dynModal');if(!d||getComputedStyle(d).display==='none')return {no:true};var r=d.getBoundingClientRect();var el=document.elementFromPoint(r.left+r.width/2,r.top+30);var blk=document.getElementById('chFamPermBlock');return {z:getComputedStyle(d).zIndex,inModal:!!(el&&d.contains(el)),hit:el&&(el.id||el.className||el.tagName),chatDisp:getComputedStyle(document.getElementById('chatHome')).display,hasBlock:!!blk,txt:d.innerText.slice(0,600),L2:canShowLevel('L2')}})()`);
 ok(!st.no&&st.hasBlock,"家庭组设置弹窗含「家庭成员权限设定」区块");
 ok(st.z==="13000"&&st.inModal,"弹窗 z=13000 且可见可点 (hit="+st.hit+" chat="+st.chatDisp+")");
 ok(st.txt.indexOf("家庭成员权限设定（知情 / 代答 / 监护）")>=0,"成员权限设定标题在链");
 ok(st.L2===false,"不绕 L2 门禁 canShowLevel('L2')=false");
 // 本人不显示代答/监护/移除，家人显示四个操作按钮
 const btns=await g(`(function(){var blk=document.getElementById('chFamPermBlock');if(!blk)return null;var bs=[],all=blk.querySelectorAll('button');for(var i=0;i<all.length;i++)bs.push((all[i].textContent||'').trim());return bs})()`);
 ok(btns&&btns.indexOf("＋ 添加成员")>=0,"含「＋ 添加成员」入口");
 ok(btns&&btns.indexOf("授权代答")>=0&&btns.indexOf("监护模式")>=0&&btns.indexOf("知情确认")>=0&&btns.indexOf("移除")>=0,"家人显示 授权代答/监护模式/知情确认/移除 四按钮");
 ok(btns&&btns.filter(function(x){return x==="授权代答"}).length===1,"本人未重复显示代答按钮 (按成员数恰1)");
 // 真鼠标点「授权代答」→ 代答授权确认弹窗 z=13000 可见
 const pos=await g(`(function(){var blk=document.getElementById('chFamPermBlock'),all=blk.querySelectorAll('button');for(var i=0;i<all.length;i++){if((all[i].textContent||'').trim()==='授权代答'){all[i].scrollIntoView({block:'center'});var r=all[i].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}}}return null})()`);
 ok(!!pos,"定位「授权代答」按钮坐标");
 if(pos){await clickXY(pos.x,pos.y);await sleep(360);}
 const dlg=await g(`(function(){var d=document.getElementById('dynModal');if(!d||getComputedStyle(d).display==='none')return {no:true};var r=d.getBoundingClientRect();var el=document.elementFromPoint(r.left+r.width/2,r.top+30);return {z:getComputedStyle(d).zIndex,txt:d.innerText.slice(0,160),inModal:!!(el&&d.contains(el))}})()`);
 ok(!dlg.no&&dlg.txt.indexOf("代答授权确认")>=0,"真鼠标点「授权代答」→ 代答授权确认弹窗");
 ok(dlg.z==="13000"&&dlg.inModal,"二级弹窗同样 z=13000 可见可点 (z="+dlg.z+")");
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})().catch(e=>{console.error("ERR",e);try{chrome.kill()}catch(_){}process.exit(1)});
