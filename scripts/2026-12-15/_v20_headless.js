// V20 铃铛精修：真页面 CDP 手机视口验收 + 截图
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const OUT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
let P=0,F=0;const ok=(c,n)=>{c?(P++,console.log('PASS '+n)):(F++,console.log('FAIL '+n))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const srv=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(ROOT+'/_publish_relay_oldcloud_export/index.html'))});
(async()=>{
srv.listen(9494,'127.0.0.1');
const port=9428;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,'--user-data-dir='+ROOT+'/_v20_chrome_'+Date.now(),'about:blank'],{stdio:'ignore'});
let id=0;const pending=new Map();
try{
let t=null;for(let k=0;k<40;k++){try{t=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(t&&t.some(x=>x.type==='page'))break}catch(e){}await sleep(250)}
const p=t.find(x=>x.type==='page');const ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}};
const send=(m,pa={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:pa}))});
const ev=async e=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true}),sleep(8000).then(()=>({timeout:true}))]);if(r.timeout)return {ERR:'timeout'};if(r.result&&r.result.exceptionDetails)return {ERR:r.result.exceptionDetails.text};return r.result&&r.result.result&&r.result.result.value};
const shot=async(path,clip)=>{const pa={format:'png'};if(clip)pa.clip=clip;const r=await Promise.race([send('Page.captureScreenshot',pa),sleep(5000).then(()=>({}))]);if(r.result&&r.result.data){fs.writeFileSync(path,Buffer.from(r.result.data,'base64'));return true}return false};
await send('Runtime.enable');await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',{width:Number(process.env.W||390),height:844,deviceScaleFactor:2,mobile:true});
await send('Page.navigate',{url:'http://127.0.0.1:9494/index.html'});await sleep(3800);
await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});try{window.curUser=function(){return {id:'U123',phone:'13800000000'}}}catch(e){};try{chatHomeShow()}catch(e){};return true})()`);
await sleep(500);
const s=await ev(`(()=>{function box(e){if(!e)return null;var r=e.getBoundingClientRect(),c=getComputedStyle(e);return {x:r.x,y:r.y,w:r.width,h:r.height,color:c.color,bg:c.backgroundColor,radius:c.borderRadius,display:c.display}}var t=document.getElementById('notifBell'),c=document.getElementById('chNotifyEntryBtn');return {top:box(t),topSvg:!!(t&&t.querySelector('.v20BellIco')),topText:t?t.textContent.replace(/\\s/g,''):null,chat:box(c),chatSvg:!!(c&&c.querySelector('.v20BellIco')),chatText:c?c.textContent.replace(/\\s/g,''):null,sr:!!(c&&c.querySelector('.v20BellSr')),overflow:document.documentElement.scrollWidth-window.innerWidth}})()`);
console.log('STATE',JSON.stringify(s));
ok(s&&!s.ERR,'真页面读取无异常');
ok(s&&s.top&&Math.round(s.top.w)===44&&Math.round(s.top.h)===44,'顶栏铃铛 44×44 触控区');
ok(s&&s.top&&/12px/.test(s.top.radius),'顶栏铃铛 12px 圆角容器');
ok(s&&s.topSvg,'顶栏铃铛使用统一细线 SVG 图标');
ok(s&&s.chat&&Math.round(s.chat.w)===44&&Math.round(s.chat.h)===44,'对话首页通知入口 44×44 触控区');
ok(s&&s.chatSvg&&s.sr,'对话首页入口细线 SVG + 无障碍文本');
ok(s&&s.chatText&&s.chatText.indexOf('📬')<0&&s.chatText.indexOf('站内通知')>=0,'对话首页入口不再显示 emoji');
ok(s&&s.overflow<=1,'无横向溢出');
await shot(OUT+'/_v20_bell_home.png');
// 角标联动
await ev(`(()=>{var b=document.getElementById('notifBadge');b.textContent='3';b.style.display='inline-block';return true})()`);
await sleep(400);
const bd=await ev(`(()=>{function st(id){var e=document.getElementById(id);return e?{t:e.textContent,d:e.style.display}:null}return {top:st('notifBadge'),chat:st('chNotifyEntryBadge')}})()`);
console.log('BADGE',JSON.stringify(bd));
ok(bd&&bd.chat&&bd.chat.t==='3'&&bd.chat.d==='inline-block','未读角标同步到对话首页入口');
// 我的面板头部
const op=await ev(`(()=>{try{return chPanelOpen('mine')}catch(e){return String(e)}})()`);
await sleep(500);
const hd=await ev(`(()=>{var h=document.querySelector('.chPanelHd');if(!h)return null;var r=h.getBoundingClientRect();function box(e){if(!e)return null;var q=e.getBoundingClientRect(),c=getComputedStyle(e);return {x:q.x,y:q.y,w:q.width,h:q.height,radius:c.borderRadius,color:c.color}}var bell=document.getElementById('v20PanelBell');var bd=document.getElementById('v20PanelBadge');return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},html:h.innerHTML,title:box(document.getElementById('chPanelTitle')),bell:box(bell),bellSvg:!!(bell&&bell.querySelector('.v20BellIco')),close:box(document.getElementById('chPanelClose')),badge:bd?{t:bd.textContent,d:bd.style.display}:null,order:[].map.call(h.children,function(e){return e.id||e.tagName})}})()`);
console.log('HEADER',JSON.stringify(hd));
ok(op===true,'我的面板可正常打开');
ok(hd&&hd.bell&&Math.round(hd.bell.w)===44&&Math.round(hd.bell.h)===44,'我的面板头部铃铛 44×44');
ok(hd&&hd.bellSvg,'我的面板头部铃铛为细线 SVG');
ok(hd&&hd.order&&hd.order.join('|')==='chPanelTitle|v20PanelBell|chPanelClose','头部顺序：标题 → 铃铛 → 关闭');
ok(hd&&hd.badge&&hd.badge.t==='3'&&hd.badge.d==='inline-block','面板铃铛角标同步未读数');
ok(hd&&hd.bell&&hd.close&&hd.bell.x+hd.bell.w<=hd.close.x+1,'铃铛与关闭按钮不重叠');
await shot(OUT+'/_v20_bell_panel.png');
if(hd&&hd.rect)await shot(OUT+'/_v20_bell_header.png',{x:Math.max(0,hd.rect.x),y:Math.max(0,hd.rect.y),width:Math.max(1,hd.rect.w),height:Math.max(1,hd.rect.h),scale:2});
console.log('\nRESULT '+P+' PASS / '+F+' FAIL');
}catch(e){console.log('ERR',e.message);F++}finally{try{ws.close()}catch(e){}chrome.kill('SIGKILL');srv.close()}
process.exit(F?1:0);
})();
