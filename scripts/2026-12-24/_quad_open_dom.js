const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED=process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9523,profile=fs.mkdtempSync(path.join(os.tmpdir(),"qo-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--allow-file-access-from-files","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<60;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(200)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Page.navigate",{url:"file:///"+FIXED.replace(/\\/g,"/")});await sleep(4500);
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true});return r.result.result.value};
 const r=await g(`(function(){
   var P=0,F=0,FS=[];function ok(c,m){if(c)P++;else{F++;FS.push(m)}}
   window.canShowLevel=function(){return true};
   var wb=window.renderL3WorkbenchTab?window.renderL3WorkbenchTab():"";
   ok(wb.indexOf('id="l3dHumanQuad" open>')>=0,"四象限抽屉默认open");
   ok(wb.indexOf('id="l3dEnergy" open>')>=0,"精力管理抽屉默认open");
   ok(typeof window.fhesQuadAck==="function","fhesQuadAck挂载");
   var _med=window.fhesMedicalRed,_fam=window.fhesFamilyRed;
   var __origMed=_med,__origFam=_fam;
   // 场景：医疗红线开启
   window.fhesMedicalRed=function(){return true};
   window.fhesFamilyRed=function(){return false};
   try{localStorage.removeItem("fhes_quad_notice_me")}catch(e){}
   var h=window.renderHumanQuadView("me")||"";
   ok(h.indexOf("已暂停四象限整合建议")<0,"医疗红线下不再暂停");
   ok(h.indexOf("使用前告知")>=0,"呈现使用前告知");
   ok(h.indexOf("自行判断并承担使用责任")>=0,"呈现自行负责口径");
   ok(h.indexOf("我已了解，仅作参考")>=0,"呈现确认按钮");
   ok(h.indexOf("呼叫真人顾问")>=0,"保留顾问入口");
   ok(h.indexOf(FQ_DISCLAIM)>=0 || h.indexOf("仅为生活方式自我观察参考，不构成医学或心理诊断。")>=0,"逐字免责在告知内");
   ok(window.fhesMedicalRed===__origMed,"红线探针渲染后还原为加载时原始实现");
   ok(window.fhesFamilyRed===__origFam,"家道探针渲染后还原为加载时原始实现");
   // 家道红线场景
   window.fhesMedicalRed=function(){return false};window.fhesFamilyRed=function(){return true};
   var h2=window.renderHumanQuadView("me")||"";
   ok(h2.indexOf("已暂停四象限整合建议")<0,"家道红线下不再暂停");
   ok(h2.indexOf("使用前告知")>=0,"家道红线下仍告知");
   ok(window.fhesFamilyRed===__origFam,"家道探针渲染后还原为加载时原始实现(2)");
   // 确认交互
   window.fhesQuadAck();
   var ack=null;try{ack=localStorage.getItem("fhes_quad_notice_me")}catch(e){}
   ok(ack==="true" || ack==="1" || !!ack,"确认写入本地键");
   var h3=window.renderHumanQuadView("me")||"";
   ok(h3.indexOf("使用前已告知")>=0,"确认后转为精简告知条");
   ok(h3.indexOf("我已了解，仅作参考")<0,"确认后不再弹确认按钮");
   // 恢复探针
   window.fhesMedicalRed=_med;window.fhesFamilyRed=_fam;
   ok(typeof window.fhesMedicalRed==="function","探针恢复为函数");
   return {PASS:P,FAIL:F,FS:FS};
 })()`);
 console.log("TOTAL PASS="+r.PASS+" FAIL="+r.FAIL, "FAILS="+JSON.stringify(r.FS));
 chrome.kill();process.exit(r.FAIL?1:0);
})();
