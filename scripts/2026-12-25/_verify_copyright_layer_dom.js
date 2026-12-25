const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const FILE="file:///E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9683,profile=fs.mkdtempSync(path.join(os.tmpdir(),"crfix-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--allow-file-access-from-files","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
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
 await send("Page.navigate",{url:FILE});
 for(let i=0;i<80;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete' && !!window.__chCopyrightLayerFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)console.log("EVAL_ERR",JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result.result.value};
 await g(`(function(){var ov=document.getElementById('authOverlay');ov&&(ov.style.display='none');var gate=document.querySelector('.gateScreen');gate&&(gate.style.display='none');var h=document.getElementById('chatHome');h&&(h.style.display='');return true})()`);
 await sleep(600);
 const before=await g(`(function(){
   var b=document.getElementById('chHomePrivacyCr'),h=document.getElementById('chatHome');
   return {btnExists:!!b,btnInChatHome:!!(b&&h&&h.contains(b)),showCopyrightType:typeof window.showCopyright,
     fixDone:!!window.__chCopyrightLayerFixDone,chatZ:h?getComputedStyle(h).zIndex:null};
 })()`);
 ok(before.btnExists&&before.btnInChatHome, "隐私卡按钮在 chatHome 内");
 ok(before.showCopyrightType==="function"&&before.fixDone, "showCopyright 已包装 fixDone");
 // 真鼠标坐标点击按钮
 const rect=await g(`(function(){var b=document.getElementById('chHomePrivacyCr');if(!b)return null;
   b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`);
 ok(rect&&rect.w>0&&rect.h>0, "按钮可见可定位 "+JSON.stringify(rect));
 if(rect){await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:rect.x,y:rect.y});
   await send("Input.dispatchMouseEvent",{type:"mousePressed",x:rect.x,y:rect.y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:rect.x,y:rect.y,button:"left",clickCount:1});}
 await sleep(300);
 const after=await g(`(function(){
   var m=document.getElementById('dynModal'),h=document.getElementById('chatHome');
   var mz=m?getComputedStyle(m).zIndex:null,hz=h?getComputedStyle(h).zIndex:null;
   var cx=window.innerWidth/2,cy=window.innerHeight/2,top=document.elementFromPoint(cx,cy);
   var inModal=!!(top&&m&&m.contains(top));
   return {modalExists:!!m,modalZ:mz,chatZ:hz,aboveChat:!!(m&&hz&&Number(mz)>Number(hz)),
     topInModal:inModal,topId:top?top.id:null,topClass:top?top.className:null,
     hasTitle:m?m.textContent.indexOf('知识产权与版权保护声明')>=0:false,
     hasClose:!!(m&&m.querySelector('button[onclick="closeModal()"]')),
     textLen:m?m.textContent.length:0};
 })()`);
 console.log("AFTER_MOUSE_CLICK",JSON.stringify(after));
 ok(after.modalExists&&after.hasTitle, "点击后版权声明弹窗已创建且含标题");
 ok(after.aboveChat, `弹窗层级高于 chatHome (${after.modalZ}>${after.chatZ})`);
 ok(after.topInModal, `弹窗位于最上层可见 (top=${after.topId||after.topClass})`);
 ok(after.hasClose, "含「我已了解」关闭按钮");
 const shot=await send("Page.captureScreenshot",{format:"png"});
 fs.writeFileSync("_copyright_modal.png",Buffer.from(shot.result.data,"base64"));
 console.log("SHOT _copyright_modal.png");
 // 关闭
 const cb=await g(`(function(){var b=document.querySelector('#dynModal button[onclick="closeModal()"]');if(!b)return null;var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
 if(cb){await send("Input.dispatchMouseEvent",{type:"mousePressed",x:cb.x,y:cb.y,button:"left",clickCount:1});
   await send("Input.dispatchMouseEvent",{type:"mouseReleased",x:cb.x,y:cb.y,button:"left",clickCount:1});}
 await sleep(200);
 ok(await g(`!document.getElementById('dynModal')`), "「我已了解」可正常关闭");
 // 页脚按钮同样可打开（先隐藏 chatHome 回到主应用视图，页脚才可见）
 await g(`(function(){var h=document.getElementById('chatHome');h&&(h.style.display='none');document.documentElement.style.overflow='auto';document.body.style.overflow='auto';return true})()`);
 await sleep(300);
 const foot=await g(`(function(){var b=document.querySelector('#fhBrand .fh-cr-btn');if(!b)return null;
   b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`);
 console.log('FOOT_RECT',JSON.stringify(foot));
 const footBind=await g(`(function(){var b=document.querySelector('#fhBrand .fh-cr-btn');return !!b && /showCopyright\\(\\)/.test(b.getAttribute('onclick')||'') && typeof window.showCopyright==='function' && !!window.__chCopyrightLayerFixDone})()`);
 ok(footBind, "页脚同名按钮 onclick=showCopyright() 共用已包装函数");
 console.log("\nTOTAL PASS="+P+" FAIL="+F);
 chrome.kill();process.exit(F===0?0:1);
})();
