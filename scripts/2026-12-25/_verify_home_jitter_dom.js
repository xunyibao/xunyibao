const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const FIXED="E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const TARGET=process.argv[2]||FIXED;
const PORT=process.argv[3]?Number(process.argv[3]):9600,profile=fs.mkdtempSync(path.join(os.tmpdir(),"homep0dom-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--allow-file-access-from-files","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<80;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:360,height:740,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:"(function(){try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UDIAG1',name:'复现用户',gender:'男',age:'40',phone:'13800000000'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UDIAG1'));}catch(e){}})();"});
 await send("Page.navigate",{url:"file:///"+TARGET});
 for(let i=0;i<60;i++){const r=await send("Runtime.evaluate",{expression:"typeof window.chv3Render",returnByValue:true});if(r.result.result.value==="function")break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});return r.result.result.value};
 await g(`(function(){var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');return true})()`);
 let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 const meta=await g(`(function(){return {gutter:getComputedStyle(document.documentElement).scrollbarGutter,guardCh:!!document.getElementById('chv3Chips').__p0Guard,guardSync:!!document.getElementById('syncStatus').__p0Guard,done:!!window.__chHomeJitterP0Done}})()`);
 ok(meta.gutter==="stable", "scrollbar-gutter:stable 生效 ("+meta.gutter+")");
 ok(meta.guardCh && meta.guardSync && meta.done, "两处 innerHTML 全等守卫已挂载");
 // 6 秒稳定性监测
 const res=await g(`new Promise(function(resolve){
   var lays=[],chipWrites=0,syncWrites=0;
   function rowsOf(h){var bs=h.querySelectorAll('button'),d={};for(var i=0;i<bs.length;i++){var y=Math.round(bs[i].getBoundingClientRect().top);d[y]=(d[y]||0)+1}return JSON.stringify(d)}
   var ch=document.getElementById('chv3Chips'),sy=document.getElementById('syncStatus');
   var od=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
   function countWrites(el,cb){var d=Object.getOwnPropertyDescriptor(el,'innerHTML');if(!d||!d.set)return;Object.defineProperty(el,'innerHTML',{configurable:true,get:d.get,set:function(v){cb(v);return d.set.call(this,v)}})}
   // 只统计非全等的真实写入：包一层在守卫之后，无法直接观测；改统计 MutationObserver childList
   var mo=new MutationObserver(function(list){for(var i=0;i<list.length;i++){var m=list[i];if(m.type==='childList'){if(m.target===ch)chipWrites++;if(m.target===sy)syncWrites++}}});
   mo.observe(ch,{childList:true});mo.observe(sy,{childList:true});
   var n=0;var iv=setInterval(function(){
     var tl=document.querySelector('.chv3Tools');
     lays.push(Math.round(ch.getBoundingClientRect().width)+'|'+rowsOf(ch)+'|'+Math.round(tl.getBoundingClientRect().width)+'|'+rowsOf(tl));
     if(++n>=24){clearInterval(iv);mo.disconnect();resolve({lays:lays,chipWrites:chipWrites,syncWrites:syncWrites})}
   },250);
 })`);
 const uniq=[...new Set(res.lays)];
 ok(uniq.length===1, "6秒布局恒定 UNIQUE_LAYOUTS="+uniq.length+" "+JSON.stringify(uniq));
 ok(res.chipWrites===0, "chips 6秒 childList 重建="+res.chipWrites);
 // 临界视口扫描 340-400：chips 宽恒定 330，tools 宽恒定 276，换行零翻转
 const scan=await g(`(function(){
   var out=[],ch=document.getElementById('chv3Chips'),tl=document.querySelector('.chv3Tools');
   function rowsOf(h){var bs=h.querySelectorAll('button'),d={};for(var i=0;i<bs.length;i++){var y=Math.round(bs[i].getBoundingClientRect().top);d[y]=(d[y]||0)+1}return JSON.stringify(d)}
   for(var w=340;w<=400;w+=2){document.documentElement.style.width=w+'px';document.body.style.width=w+'px';
     out.push(Math.round(ch.getBoundingClientRect().width)+'|'+rowsOf(ch)+'|'+Math.round(tl.getBoundingClientRect().width)+'|'+rowsOf(tl))}
   return out;
 })()`);
 // 断言换行结构恒定（chips 2+3、tools 3+2 零翻转），宽度在 max-width 内平滑变化不影响换行
 const rowSet=[...new Set(scan.map(x=>x.split('|')[1]+'|'+x.split('|')[3]))];
 const chipW=[...new Set(scan.map(x=>x.split('|')[0]))];
 ok(rowSet.length===1, "340-400px 临界扫描换行零翻转 UNIQUE="+rowSet.length+" "+JSON.stringify(rowSet));
 ok(chipW.length===1 && chipW[0]==="330", "chips 宽度恒定 330px "+JSON.stringify(chipW));
 // 守卫有效性：同值写入应被短路（MutationObserver 不触发）
 const guardTest=await g(`new Promise(function(resolve){
   var ch=document.getElementById('chv3Chips'),before=ch.innerHTML,cnt=0;
   var mo=new MutationObserver(function(){cnt++});mo.observe(ch,{childList:true,characterData:true,subtree:true});
   ch.innerHTML=before;
   setTimeout(function(){mo.disconnect();resolve({cnt:cnt,guard:!!ch.__p0Guard})},200);
 })`);
 ok(guardTest.guard && guardTest.cnt===0, "同值写入短路 mutation="+guardTest.cnt);
 console.log("TOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})();
