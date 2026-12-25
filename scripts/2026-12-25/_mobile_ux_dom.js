const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED=(process.argv[2]&&path.resolve(process.argv[2]))||"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT=9575,profile=fs.mkdtempSync(path.join(os.tmpdir(),"mobux-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--allow-file-access-from-files","--remote-debugging-port="+PORT,"--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<80;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Page.enable");await send("Runtime.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:360,height:740,deviceScaleFactor:1,mobile:true});
 await send("Page.navigate",{url:"file:///"+FIXED});
 for(let i=0;i<60;i++){const r=await send("Runtime.evaluate",{expression:"typeof window.chV2Scores",returnByValue:true});if(r.result.result.value==="function")break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true});if(r.result.exceptionDetails)console.log("EVAL_EX",JSON.stringify(r.result.exceptionDetails).slice(0,400));return r.result.result.value};
 const r=await g(`(function(){
   var P=0,F=0,MSGS=[];function ok(c,m){if(c)P++;else{F++;MSGS.push(m)}}
   window.canShowLevel=function(){return true};window.canShowSvc=function(){return true};
   try{save(KEYS.assessment,{ts:Date.now(),kinds:["sleep","emotion","diet","energy"],scores:{body:12,sense:12,action:12,social:12,balance:25}});}catch(e){}
   var guardSrc=String(window.__sixSysApi&&window.__sixSysApi.refresh||"");
   ok(guardSrc.indexOf("__sixSysLastHtml")>=0,"修复1 __sixSysApi.refresh 含幂等守卫");
   try{
     window.__sixSysApi.refresh();
     var card1=document.getElementById("sixSystemCard");
     window.__sixSysApi.refresh();
     var card2=document.getElementById("sixSystemCard");
     ok(!!card1&&card1===card2,"修复1 重复refresh不重建DOM（消除闪烁）");
   }catch(e){ok(false,"修复1 refresh调用异常 "+e)}
   var css=document.getElementById("chMobileCompactCss");
   ok(!!css,"修复2 移动端紧凑CSS在链");
   ok(!!css&&css.textContent.indexOf('button[onclick^="twSubSet"]')>=0,"修复2 探微tab收窄规则");
   ok(!!css&&css.textContent.indexOf('button[onclick^="app4StartEntry"]')>=0,"修复2 生活化入口卡收敛规则");
   // 用带相同属性与内联样式的合成元素验证移动端CSS规则确实生效
   var probe=document.createElement('div');probe.style.cssText='position:fixed;left:0;top:0;width:340px;display:block;z-index:99999';
   document.body.appendChild(probe);
   var twClone=document.createElement('button');twClone.setAttribute('onclick','twSubSet(0)');
   twClone.style.cssText='padding:8px 20px;border-radius:999px;font-size:15px;white-space:nowrap;min-height:44px';
   twClone.textContent='家能量周自查';probe.appendChild(twClone);
   var twH=Math.round(twClone.getBoundingClientRect().height),twFs=parseFloat(getComputedStyle(twClone).fontSize);
   ok(twFs<=12,"修复2 探微tab胶囊字号收窄("+twFs+"px)");
   ok(twH>=44,"修复2 探微tab胶囊触摸目标≥44px("+twH+"px)");
   var appClone=document.createElement('button');appClone.className='a11y-btn';appClone.setAttribute('onclick','app4StartEntry("sleep")');
   appClone.style.cssText='padding:10px 6px;background:#fff;border:1px solid #D7EFE5;border-radius:10px;text-align:center;cursor:pointer';
   var em=document.createElement('div');em.style.cssText='font-size:20px;line-height:1.2';em.textContent='🌙';
   appClone.appendChild(em);probe.appendChild(appClone);
   var emFs=parseFloat(getComputedStyle(em).fontSize),appH=Math.round(appClone.getBoundingClientRect().height);
   ok(emFs<=16,"修复2 生活化入口图标字号≤16px("+emFs+"px)");
   ok(appH>=44,"修复2 入口触摸目标≥44px("+appH+"px)");
   probe.remove();
   ok(typeof window.chEnergyReportOpen==="function","修复3 chEnergyReportOpen在链");
   ok(typeof window.chEnergyReportAll==="function","修复3 chEnergyReportAll在链");
   ok(typeof window.chFamilyChiefGuide==="function","修复3 chFamilyChiefGuide在链");
   window.layerScore=function(){return{scores:{body:12,sense:12,action:12,social:12,balance:25},total:75}};
   window.memberTanwei=function(){return{indices:[{name:"身心和谐",score:80},{name:"活力",score:70},{name:"自我成长",score:75},{name:"生活丰盈度",score:68},{name:"洞察判断力",score:72},{name:"社会影响力",score:66}]}};
   window.hunpoOf=function(){return{vals:{a:70,b:68},src:"实测"}};
   window.famIndexDetail=function(){return{idx:94,n:2,total:4,shells:[]}};
   window.chV2Scores();
   var host=document.getElementById("chSvScores"),h=host?host.innerHTML:"";
   ok(h.indexOf("chEnergyReportOpen('fiveLayer')")>=0,"五层卡→查看五层能量场报告");
   ok(h.indexOf("chEnergyReportOpen('sixRoot')")>=0,"六维卡→查看六维本源报告");
   ok(h.indexOf("chEnergyReportOpen('tenDim')")>=0,"十维卡→查看十维生命状态报告");
   ok(h.indexOf("chEnergyReportOpen('familyField')")>=0,"家庭卡→查看家庭能量场报告");
   ok(h.indexOf("chRptHubOpen(")<0,"四卡不再指向全量29卡");
   ok(h.indexOf("chatHomeMe()")>=0,"恢复去测评引导按钮");
   ok(h.indexOf("chFamGo('gate')")>=0,"家庭能量场补家庭地基27题直达");
   ok(h.indexOf("chRptHubSixPick('家庭六')")>=0,"家庭能量场补家庭六6卷怎么测");
   ok(h.indexOf("chFamilyChiefGuide()")>=0&&h.indexOf("openRoleIntentQuiz()")<0,"了解家庭主理人改为专项引导");
   try{window.chEnergyReportOpen("fiveLayer");}catch(e){}
   return {PASS:P,FAIL:F,MSGS:MSGS};
 })()`);
 await sleep(180);
 const r2=await g(`(function(){
   var P=0,F=0,MSGS=[];function ok(c,m){if(c)P++;else{F++;MSGS.push(m)}}
   var hub=document.getElementById("chRptHub"),body=document.getElementById("chRptBody");
   ok(!!hub&&hub.style.display==="none","修复3.1 打开单报告时隐藏全量29卡列表");
   ok(!!body&&body.innerHTML.indexOf("当前仅显示「五层能量场」报告")>=0,"修复3.1 只显示对应报告");
   ok(!!body&&body.innerHTML.indexOf("chEnergyReportAll()")>=0,"修复3.1 提供返回全部报告按钮");
   try{window.chFamilyChiefGuide()}catch(e){ok(false,"弹层异常 "+e)}
   var dm=document.getElementById("dynModal");
   ok(!!dm&&dm.textContent.indexOf("怎么开通、怎么测")>=0,"修复3.3 家庭主理人专项引导弹层");
   ok(!!dm&&dm.textContent.indexOf("家庭地基入门自测")>=0&&dm.textContent.indexOf("家庭六 6 卷")>=0,"修复3.3 两级阶梯与两测试直达");
   ok(!!dm&&dm.textContent.indexOf("仅为生活方式自我观察参考，不构成医学或心理诊断。")>=0,"修复3.3 逐字免责");
   ok(!!dm&&dm.querySelectorAll("button[style*='min-height:44px']").length>=3,"修复3.3 弹层按钮触摸目标≥44px");
   try{window.closeModal()}catch(e){}
   ok(!document.getElementById("dynModal"),"修复3.3 弹层可关闭");
   return {PASS:P,FAIL:F,MSGS:MSGS};
 })()`);
 console.log("PART1 PASS="+r.PASS+" FAIL="+r.FAIL, r.MSGS);
 console.log("PART2 PASS="+r2.PASS+" FAIL="+r2.FAIL, r2.MSGS);
 console.log("TOTAL PASS="+(r.PASS+r2.PASS)+" FAIL="+(r.FAIL+r2.FAIL));
 chrome.kill();process.exit((r.FAIL+r2.FAIL)>0?1:0);
})();
