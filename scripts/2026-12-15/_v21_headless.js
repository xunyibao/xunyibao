// V21 角色工作台：真页面 CDP 手机视口验收 + 截图 + 交互
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const OUT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
let P=0,F=0;const ok=(c,n)=>{c?(P++,console.log('PASS '+n)):(F++,console.log('FAIL '+n))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const srv=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(ROOT+'/_publish_relay_oldcloud_export/index.html'))});
(async()=>{
srv.listen(9495,'127.0.0.1');
const port=9429;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,'--user-data-dir='+ROOT+'/_v21_chrome_'+Date.now(),'about:blank'],{stdio:'ignore'});
let id=0;const pending=new Map();
try{
let t=null;for(let k=0;k<40;k++){try{t=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(t&&t.some(x=>x.type==='page'))break}catch(e){}await sleep(250)}
const p=t.find(x=>x.type==='page');const ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}};
const send=(m,pa={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:pa}))});
const ev=async e=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true}),sleep(8000).then(()=>({timeout:true}))]);if(r.timeout)return {ERR:'timeout'};if(r.result&&r.result.exceptionDetails)return {ERR:r.result.exceptionDetails.text};return r.result&&r.result.result&&r.result.result.value};
const shot=async(path,clip)=>{const pa={format:'png'};if(clip)pa.clip=clip;const r=await Promise.race([send('Page.captureScreenshot',pa),sleep(5000).then(()=>({}))]);if(r.result&&r.result.data){fs.writeFileSync(path,Buffer.from(r.result.data,'base64'));return true}return false};
await send('Runtime.enable');await send('Page.enable');
const W=Number(process.env.W||390);
await send('Emulation.setDeviceMetricsOverride',{width:W,height:844,deviceScaleFactor:2,mobile:true});
await send('Page.navigate',{url:'http://127.0.0.1:9495/index.html'});await sleep(3800);
await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});try{window.curUser=function(){return {id:'U123',phone:'13800000000'}}}catch(e){};try{chatHomeShow()}catch(e){};document.body.classList.add('chLegacyClient');return true})()`);
await sleep(700);
// 顶栏入口：chTopV2 内，紧邻铃铛
const top=await ev(`(()=>{function info(e){if(!e)return null;var c=getComputedStyle(e),r=e.getBoundingClientRect();return {display:c.display,w:Math.round(r.width),h:Math.round(r.height),svg:!!e.querySelector('.v21WbIcon'),ag:e.getAttribute('data-v21'),y:Math.round(r.y)}}return {top:info(document.getElementById('v21WbTop')),bell:info(document.getElementById('chNotifyEntryBtn')),parent:document.getElementById('v21WbTop')?document.getElementById('v21WbTop').parentElement.className:null}})()`);
console.log('TOP',JSON.stringify(top));
ok(top&&!top.ERR,'真页面读取无异常');
ok(top&&top.top&&top.top.display!=='none'&&top.top.svg&&top.top.ag==='1','顶栏 chTopV2 常驻入口可见+细线SVG+data-v21');
ok(top&&top.top&&Math.round(top.top.w)===44&&Math.round(top.top.h)===44,'顶栏入口 44×44 触控区');
ok(top&&top.parent==='chTopV2','顶栏入口挂在 .chTopV2');
// 对话首页态：底栏被 chatHome(z=9000) 覆盖，先 chatHomeHide 进入家主页态再验底栏
await ev(`(()=>{try{chatHomeGo('dashboard')}catch(e){};return true})()`);await sleep(500);
const bot=await ev(`(()=>{var e=document.getElementById('v21WbBottom');if(!e)return null;var c=getComputedStyle(e),r=e.getBoundingClientRect();var hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {display:c.display,w:Math.round(r.width),h:Math.round(r.height),svg:!!e.querySelector('.v21WbIcon'),ag:e.getAttribute('data-v21'),parent:e.parentElement?e.parentElement.className:null,hit:hit?(hit.id||hit.className):null}})()`);
console.log('BOT',JSON.stringify(bot));
ok(bot&&bot.display!=='none'&&bot.svg&&bot.ag==='1','家主页态底栏 l3-nav-wrap 常驻入口可见+细线SVG');
ok(bot&&bot.h>=44,'底栏入口触控高度 >=44px');
ok(bot&&bot.parent==='l3-nav-wrap','底栏入口挂在 .l3-nav-wrap');
await ev(`(()=>{try{chPanelClose()}catch(e){};document.getElementById('v21WbBottom').click();return true})()`);await sleep(400);
const bclick=await ev(`(()=>{var n=document.querySelector('.v21RoleNow'),b=document.getElementById('chPanelBody');return {opened:!!b&&getComputedStyle(b).display!=='none',now:!!n}})()`);
ok(bclick&&bclick.opened&&bclick.now,'底栏入口 onclick 可触发角色中枢面板');
// 模拟 l3NavRender 重建，验证 MutationObserver 补回
const reborn=await ev(`(()=>{var e=document.getElementById('v21WbBottom');e.remove();try{window.__l3.moreToggle();window.__l3.moreToggle()}catch(err){return String(err)}return true})()`);
await sleep(500);
const after=await ev(`(()=>{var e=document.getElementById('v21WbBottom');return {back:!!e,display:e?getComputedStyle(e).display:null}})()`);
console.log('REBORN',JSON.stringify({reborn,after}));
ok(reborn===true&&after&&after.back&&after.display!=='none','l3NavRender 重建后入口被 MutationObserver 补回');
// 返回条三处存在
const backs=await ev(`(()=>{return ['tab-l3wb','tab-l2wb','tab-svcwb'].map(function(id){var e=document.getElementById('v21Back_'+id);return e?{id:id,text:e.textContent.replace(/\\s/g,'')}:null})})()`);
console.log('BACKS',JSON.stringify(backs));
ok(backs&&backs.filter(Boolean).length===3,'三工作台返回条均注入');
// 点击顶栏入口 → 角色中枢面板 + 三态文案
await ev(`(()=>{rolePickGet=function(){return 'entrepreneur'};canShowLevel=function(L){return L==='L2'||L==='L3'};canShowSvc=function(){return false};document.getElementById('v21WbTop').click();return true})()`);
await sleep(500);
const panel=await ev(`(()=>{var host=document.getElementById('chPanelBody'),txt=host?host.textContent:'';return {now:!!document.querySelector('.v21RoleNow'),txt:txt.replace(/\\s/g,'').slice(0,600),hasL3:txt.indexOf('进入 L3 工作台')>=0,hasApply:txt.indexOf('申请开通')>=0,hasAudit:txt.indexOf('查看审核要求')>=0}})()`);
console.log('PANEL',JSON.stringify(panel));
ok(panel&&panel.now,'角色中枢面板含当前身份标记');
ok(panel&&panel.hasL3&&!panel.hasApply,'创业者已授权 → L3 显示进入、无申请文案');
ok(panel&&panel.hasAudit,'L4 未授权 → 显示查看审核要求');
await shot(OUT+'/_v21_rolehub_panel.png');
// 三态切换：未选角色
await ev(`(()=>{rolePickGet=function(){return ''};canShowLevel=function(){return false};canShowSvc=function(){return false};try{chPanelClose()}catch(e){};document.getElementById('v21WbTop').click();return true})()`);
await sleep(500);
const p2=await ev(`(()=>{var host=document.getElementById('chPanelBody'),txt=host?host.textContent:'';return {now:txt.indexOf('当前身份：个人用户')>=0,apply:txt.indexOf('申请开通 L3')>=0&&txt.indexOf('申请开通 L2')>=0}})()`);
console.log('PANEL2',JSON.stringify(p2));
ok(p2&&p2.now&&p2.apply,'未选角色→个人用户 + L2/L3 申请开通文案');
// 溢出
const of=await ev(`document.documentElement.scrollWidth-window.innerWidth`);
ok(of<=1,'无横向溢出 (overflow='+of+')');
await shot(OUT+'/_v21_rolehub_home.png');
console.log('\nRESULT '+P+' PASS / '+F+' FAIL');
}catch(e){console.log('ERR',e.message);F++}finally{try{ws.close()}catch(e){}chrome.kill('SIGKILL');srv.close()}
process.exit(F?1:0);
})();
