// A 方案 · 角色授权拉取修复 · 真鼠标 DOM 验收
// 模拟「重新手机号登录后 token 未就绪 → 退避重试 → 角色页恢复进入工作台」全链
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const DIR=process.argv[2]||"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export";
const HTTP=Number(process.argv[3])||18772,CDP=Number(process.argv[4])||9827,profile=fs.mkdtempSync(path.join(os.tmpdir(),"rpull-"));
const srv=spawn("python",["-m","http.server",String(HTTP),"--directory",DIR],{stdio:"ignore"});
const TARGET="http://127.0.0.1:"+HTTP+"/index.html";
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+CDP,"--user-data-dir="+profile,TARGET],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 console.log("BOOT");let u;for(let i=0;i<160;i++){try{const r=await fetch("http://127.0.0.1:"+CDP+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(250)}
 console.log("WS",!!u);const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map(),exc=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}if(m.method==="Runtime.exceptionThrown"){const d=(m.params||{}).exceptionDetails||{};exc.push((((d.exception||{}).description)||d.text||"err").slice(0,300))}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Runtime.enable");await send("Page.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send("Page.addScriptToEvaluateOnNewDocument",{source:`(function(){window.confirm=function(){return true};try{localStorage.setItem('wb_fhes_users',JSON.stringify([{id:'UMTLI6RD877J',name:'张之千',gender:'男',age:'40',phone:'18875926867'}]));localStorage.setItem('wb_fhes_session',JSON.stringify('UMTLI6RD877J'));}catch(e){}})();`});
 console.log("NAV");await send("Page.navigate",{url:TARGET});
 for(let i=0;i<160;i++){const r=await send("Runtime.evaluate",{expression:"document.readyState==='complete'&&!!window.__chRolePullFixDone",returnByValue:true});if(r.result.result.value===true)break;await sleep(400)}
 const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return {EXC:r.result.exceptionDetails.text};return r.result.result.value};
 const clickXY=async(x,y)=>{await send("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await send("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});};
 console.log("READY");let P=0,F=0;const ok=(c,m)=>{if(c){P++;console.log("PASS",m)}else{F++;console.log("FAIL",m)}};
 await sleep(1000);

 // 固定 mock：前 2 次 /api/all 返回 null（模拟 token 未就绪/偶发 offline），其后返回云端真实 granted 结构
 await g(`(function(){
   window.__rpCalls=0;window.__rpGate=[];
   var DB={submits:{fhes_role_codes:{ver:1,map:{
     'H7S7V3VRS45UB':{code:'H7S7V3VRS45UB',role:'family',status:'active',validFrom:0,validTo:4102444800000},
     'H2DWXBSG9A23R':{code:'H2DWXBSG9A23R',role:'entrepreneur',status:'active',validFrom:0,validTo:4102444800000},
     'HNZ7YV83JV9MT':{code:'HNZ7YV83JV9MT',role:'advisor',status:'active',validFrom:0,validTo:4102444800000}
   }},fhes_role_grants:{ver:1,map:{'ph:18875926867':{roles:{
     family:{role:'family',code:'H7S7V3VRS45UB',state:'granted'},
     entrepreneur:{role:'entrepreneur',code:'H2DWXBSG9A23R',state:'granted'},
     advisor:{role:'advisor',code:'HNZ7YV83JV9MT',state:'granted'}
   }}}}}};
   window.__RPDB=DB;
   window.apiGet=function(path){window.__rpCalls++;if(window.__rpCalls<=2)return Promise.resolve(null);return Promise.resolve(DB)};
   window.openRolePage=function(r){window.__rpGate.push(r)};
   ['initChat','renderToday','renderQuizPreview','checkQuizState','mountGlobalMemberBar','syncCheckOpinion',
    'renderMine','startGlobalSync','bcastSync','renderDashboard','syncTrendCenter','syncEvalAssess',
    'startOnboarding','mountGuideFab','meProfileDone','showToast','adoptFamilyMembersByPhone',
    'migrateGuestNeedTest','migrateGuestQuizResume','openRolePickModal','openRoleCodeModal','roleSwitchTo',
    'roleRevokeNotice','roleCodeExpiryRemind','renderRoleSwitchBar','applyNavVisibility','qtAcctBoot'
   ].forEach(function(k){try{window[k]=function(){}}catch(e){}});
   window.ensureUserCloudUid=function(u){return u};
   var a=document.getElementById('authOverlay');if(a)a.style.display='none';
   try{chatHomeHide()}catch(e){}
 })()`);

 // 模拟重新手机号登录成功：enterApp 内 roleGateBoot 先 reset 成 init，再拉（前 2 次失败停在 init），补丁 _rpTry(6) 退避重试
 var login=await g(`(function(){
   var u=curUser();
   roleMirrorReset();
   var before={why:ROLE_GRANT_MEM.why,confirmed:ROLE_GRANT_MEM.confirmed};
   enterApp(u);
   return {before:before,uid:u&&u.id,calls:window.__rpCalls};
 })()`);
 ok(login&&login.before.why==='init'&&login.before.confirmed===false,"前置：登录重置后 ROLE_GRANT_MEM=init");
 ok(login&&login.uid==='UMTLI6RD877J',"前置：当前用户 UMTLI6RD877J");

 await sleep(2000); // 等退避重试（120ms 起，400ms 间隔）完成
 var after=await g(`({calls:window.__rpCalls,why:ROLE_GRANT_MEM.why,confirmed:ROLE_GRANT_MEM.confirmed,online:ROLE_GRANT_MEM.online,
   L2:canShowLevel('L2'),L3:canShowLevel('L3'),SVC:canShowSvc(),
   grants:Object.keys(ROLE_GRANT_MEM.grants||{})})`);
 ok(after&&after.calls>=3,"退避重试触发多次拉取 (calls="+after.calls+")");
 ok(after&&after.confirmed===true&&after.online===true&&after.why==='ok',"ROLE_GRANT_MEM 恢复 confirmed/online/ok");
 ok(after&&after.L2===true&&after.L3===true&&after.SVC===true,"canShowLevel(L2/L3)+canShowSvc 全 true");
 ok(after&&['family','entrepreneur','advisor'].every(function(k){return after.grants.indexOf(k)>=0}),"三角色授权齐全");

 // 打开角色页：按钮应为「进入工作台」而非「申请开通」
 var role=await g(`(function(){
   chPanelOpen('role');
   var b=document.getElementById('chPanelBody');var t=b?b.textContent:'';
   var acts=b?Array.prototype.map.call(b.querySelectorAll('.chP2DAct'),function(x){return x.textContent}):[];
   return {txt:t,acts:acts,badge:b?b.textContent.indexOf('执业已授权')>=0:false};
 })()`);
 ok(role&&role.acts.indexOf('进入 L3 工作台 →')>=0&&role.acts.indexOf('进入 L2 工作台 →')>=0,
    "角色页按钮恢复「进入 L3/L2 工作台」 ("+(role&&role.acts.join('|'))+")");
 ok(role&&role.txt.indexOf('申请开通 L3')<0&&role.txt.indexOf('申请开通 L2')<0&&role.txt.indexOf('查看审核要求')<0,
    "角色页不再显示「申请开通/查看审核要求」");
 ok(role&&role.badge,"服务者显示「执业已授权」");

 // 真鼠标点击 L3 按钮，命中最上层且走既有 openRolePage('L3')
 var l3=await g(`(function(){
   var b=Array.prototype.find.call(document.querySelectorAll('#chPanelBody .chP2DAct'),function(x){return x.textContent.indexOf('L3')>=0});
   if(!b)return {no:1};b.scrollIntoView({block:'center'});var r=b.getBoundingClientRect();
   var cx=r.left+r.width/2,cy=r.top+r.height/2,el=document.elementFromPoint(cx,cy);
   return {x:cx,y:cy,hit:!!(el&&(el===b||b.contains(el))),txt:b.textContent};
 })()`);
 ok(l3&&!l3.no&&l3.hit,"L3 按钮可见且命中最上层");
 await clickXY(l3.x,l3.y);await sleep(300);
 var gate=await g(`window.__rpGate`);
 ok(gate&&gate.indexOf('L3')>=0,"真鼠标点 L3 走既有 openRolePage('L3')");

 // 打开角色页前 init 态自愈分支：重置到 init 后直接 chPanelOpen('role')，补丁应补拉并重绘
 await g(`(function(){window.apiGet=function(){return Promise.resolve(window.__RPDB)};roleMirrorReset();chPanelClose&&chPanelClose()})()`);
 await sleep(150);
 var initState=await g(`({why:ROLE_GRANT_MEM.why,confirmed:ROLE_GRANT_MEM.confirmed})`);
 ok(initState&&initState.why==='init'&&initState.confirmed===false,"自愈前置：再次重置为 init");
 await g(`chPanelOpen('role')`);
 await sleep(1400);
 var healed=await g(`(function(){var b=document.getElementById('chPanelBody'),t=b?b.textContent:'';return {confirmed:ROLE_GRANT_MEM.confirmed,why:ROLE_GRANT_MEM.why,L3:canShowLevel('L3'),L2:canShowLevel('L2'),SVC:canShowSvc(),enter3:t.indexOf('进入 L3 工作台')>=0,noApply:t.indexOf('申请开通 L3')<0}})()`);
 ok(healed&&healed.confirmed===true&&healed.L2===true&&healed.L3===true&&healed.SVC===true,"打开角色页自愈补拉成功");
 ok(healed&&healed.enter3&&healed.noApply,"自愈后角色面板重绘为「进入工作台」");
 ok(exc.length===0,"零 JS 异常 ("+exc.slice(0,2).join(' | ')+")");

 console.log("TOTAL "+P+"/"+F);
 chrome.kill();srv.kill();
 try{fs.rmSync(profile,{recursive:true,force:true})}catch(e){}
 process.exit(F===0?0:1);
})().catch(e=>{console.error("FATAL",e);chrome.kill();srv.kill();process.exit(2)});
