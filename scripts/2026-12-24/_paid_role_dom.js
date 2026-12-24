const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const MODE=process.argv[2]||"cli";
const FIXED=process.argv[3]||(MODE==="cli"
  ? "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
  : "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html");
const PORT=MODE==="cli"?9531:9532,profile=fs.mkdtempSync(path.join(os.tmpdir(),"pr-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--allow-file-access-from-files","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<60;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(200)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Page.navigate",{url:"file:///"+FIXED.replace(/\\/g,"/")});await sleep(4500);
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true});
   if(r.result.exceptionDetails)return {PASS:0,FAIL:1,FS:["EXCEPTION:"+JSON.stringify(r.result.exceptionDetails).slice(0,400)]};
   return r.result.result.value};
 let r;
 if(MODE==="cli"){
  r=await g(`(function(){
    var P=0,F=0,FS=[];function ok(c,m){if(c)P++;else{F++;FS.push(m)}}
    window.canShowLevel=function(L){return L==="L2"||L==="L3"};
    window.canShowSvc=function(){return true};
    var l2=window.renderL2FamilyWorkbench()||"",l3=window.renderL3WorkbenchTab()||"",svc=window.renderSvcConsole()||"";
    ok(l2.indexOf('id="fhpZone_family"')>=0,"家庭主理人内嵌家庭六专区");
    ok(l2.indexOf("S37–S42")>=0,"家庭六卷号区间");
    ok(l3.indexOf('id="fhpZone_career"')>=0,"创业者内嵌事业六专区");
    ok(l3.indexOf("S43–S48")>=0,"事业六卷号区间");
    ok(svc.indexOf('id="fhpSvcTools"')>=0,"服务者操作台对客工具包");
    ok(l2.indexOf("专项测评专区")>=0&&l3.indexOf("专项测评专区")>=0,"两专区标题");
    var c1=l2.split("FHP.open('").length-1;
    ok(c1===6,"家庭六6卷直达卡片="+c1);
    var c2=l3.split("FHP.open('").length-1;
    ok(c2===6,"事业六6卷直达卡片="+c2);
    ok(l2.indexOf("三魂七魄")<0&&l3.indexOf("三魂七魄")<0,"专区渲染零体系词");
    ok(l2.indexOf(FHP_DISCLAIM)>=0&&l3.indexOf(FHP_DISCLAIM)>=0&&svc.indexOf(FHP_DISCLAIM)>=0,"逐字免责三处在链");
    // 把家庭专区挂进真实 DOM 再测交互
    var wrap=document.createElement("div"),zi=l2.indexOf('id="fhpZone_family"');
    wrap.innerHTML=l2.substring(zi-11,l2.indexOf('<div class="tier-nav" id="l2TierNav">')>zi?l2.indexOf('<div class="tier-nav" id="l2TierNav">'):zi+9000);
    document.body.appendChild(wrap);
    try{localStorage.removeItem("fhes_six_ans_me")}catch(e){}
    FHP.open("family","six_07");
    var b1=document.getElementById("fhpBody_family");
    ok(!!b1&&b1.innerHTML.indexOf("逐项自评")>=0,"点卷进入逐题自评");
    FHP.answer("family","six_07",0,4);
    var ans=JSON.parse(localStorage.getItem("fhes_six_ans_me")||"{}");
    ok(ans.six_07&&ans.six_07.answers&&ans.six_07.answers[0]===4,"作答写同键同格式");
    ok(!!ans.six_07.savedAt,"保存时间戳");
    var b2=document.getElementById("fhpBody_family");
    ok(b2&&b2.innerHTML.indexOf("第 2 /")>=0,"作答后推进下一题");
    FHP.back("family");
    var b3=document.getElementById("fhpBody_family");
    ok(b3&&b3.innerHTML.indexOf("已答 1/")>=0,"返回列表显示已答进度");
    ok(typeof window.fhesEnergyAct==="function"&&typeof window.fhesQuadAck==="function","前序两轮追加块仍在链");
    ok(typeof window.FHP.svcGo==="function","顾问引导函数在链");
    return {PASS:P,FAIL:F,FS:FS};
  })()`);
 } else {
  r=await g(`(function(){
    var P=0,F=0,FS=[];function ok(c,m){if(c)P++;else{F++;FS.push(m)}}
    try{
    var _r=window.renderRoleSvc;
    ok(typeof _r==="function","renderRoleSvc在链");
    ok(typeof window.FHA==="object"&&typeof window.FHA.goSix==="function","FHA API在链");
    var host=document.getElementById("page-rolesvc");
    host.innerHTML="";window.FHA_TAB="family";_r();
    var z=document.getElementById("fhaSixZone");
    ok(!!z,"家庭主理人专区渲染");
    ok(z&&z.innerHTML.indexOf("家庭六")>=0&&z.innerHTML.indexOf("S37–S42")>=0,"家庭六6卷口径");
    ok(z&&z.innerHTML.indexOf("六指数测评交付专区")>=0,"专区标题");
    ok(z&&z.innerHTML.indexOf(FHA_DISCLAIM)>=0,"逐字免责");
    ok(z&&z.innerHTML.indexOf("三魂七魄")<0,"零体系词");
    ok(z&&z.innerHTML.split("已答 0/").length-1===6,"家庭六6卷进度卡");
    window.__rsTab&&window.__rsTab("entrepreneur");
    z=document.getElementById("fhaSixZone");
    ok(z&&z.innerHTML.indexOf("事业六")>=0&&z.innerHTML.indexOf("S43–S48")>=0,"切创业者→事业六6卷");
    ok(z&&z.innerHTML.split("已答 0/").length-1===6,"事业六6卷进度卡");
    window.__rsTab&&window.__rsTab("advisor");
    z=document.getElementById("fhaSixZone");
    ok(z&&z.innerHTML.indexOf("家庭六")>=0&&z.innerHTML.indexOf("事业六")>=0&&z.innerHTML.indexOf("个人六")>=0,"切顾问→18卷口径速查");
    ok(z&&z.innerHTML.split("已答 0/").length-1===18,"顾问18卷进度卡");
    ok(z&&z.innerHTML.indexOf("进入客户六指数测评")>=0,"一键进客户六指数入口");
    _r();
    ok(document.querySelectorAll("#fhaSixZone").length===1,"重复渲染幂等不叠加");
    }catch(e){FS.push("EXCEPTION:"+String(e))}
    return {PASS:P,FAIL:F,FS:FS};
  })()`);
 }
 console.log(MODE.toUpperCase()+" TOTAL PASS="+r.PASS+" FAIL="+r.FAIL, "FAILS="+JSON.stringify(r.FS));
 chrome.kill();process.exit(r.FAIL?1:0);
})();
