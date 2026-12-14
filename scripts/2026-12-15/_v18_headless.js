// V18 · CLI/ADV 真页面 CDP 无头验证 + 截图（手机视口）
const cp=require('child_process'),fs=require('fs'),http=require('http');
const ROOT='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const OUT='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25';
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

const cliServer=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(ROOT+'/_publish_relay_oldcloud_export/index.html'))});
const advServer=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(ROOT+'/_publish_relay_newcloud/public/index.html'))});

(async()=>{
cliServer.listen(9481,'127.0.0.1');advServer.listen(9482,'127.0.0.1');
const port=9413;
const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,
  '--user-data-dir='+ROOT+'/_v18_chrome_'+Date.now(),'about:blank'],{stdio:'ignore'});
let id=0;const pending=new Map();
try{
  let t=null;
  for(let k=0;k<40;k++){try{t=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(t&&t.some(x=>x.type==='page'))break}catch(e){}await sleep(250)}
  const p=t.find(x=>x.type==='page');const ws=new WebSocket(p.webSocketDebuggerUrl);
  await new Promise(r=>ws.onopen=r);
  ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}};
  const send=(m,pa={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:pa}))});
  const ev=async e=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true}),sleep(8000).then(()=>({timeout:true}))]);if(r.timeout)return {ERR:'timeout'};if(r.result&&r.result.exceptionDetails)return {ERR:r.result.exceptionDetails.text};return r.result&&r.result.result&&r.result.result.value};
  await send('Runtime.enable');await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});

  const shot=async path=>{const r=await send('Page.captureScreenshot',{format:'png'});if(r.result&&r.result.data){fs.writeFileSync(path,Buffer.from(r.result.data,'base64'));return true}return false};

  // ================= CLI =================
  console.log('\n# CLI 家庭会议入口与回查');
  await send('Page.navigate',{url:'http://127.0.0.1:9481/index.html'});await sleep(3500);
  await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});['appContainer','app'].forEach(function(id){var a=document.getElementById(id);if(a)a.style.setProperty('display','block','important')});try{chatHomeShow()}catch(e){};return true})()`);
  await sleep(700);
  // 注入登录态
  await ev(`(()=>{try{window.curUser=function(){return {id:'U123',phone:'13800000000'}}}catch(e){};return true})()`);
  // 注入两条本地会议纪要（含 quotaDetail），一条老纪要（仅 quotaCode/quotaUsed）
  await ev(`(()=>{
    localStorage.setItem('wb_fhes_u_U123_meeting_u_U123_2000',JSON.stringify({meetingId:'MT-2000',fid:'F1',bookingRef:'BK-2',quotaCode:'QC2',quotaUsed:3,generatedAt:2000000000000,minutes:{summary:'第二轮共识：调整睡眠时段',consensusPoints:[{topic:'睡眠',decision:'23点前入睡',owner:'本人',windowDays:14}],signatures:[{}]},quotaDetail:{sku:'CONSULT',quota:10,usedCount:3,expiryDate:'2027-06-01',grantedAt:1900000000000,kind:'consult',source:'redeem',ref:'act:x2'}}));
    localStorage.setItem('wb_fhes_u_U123_meeting_u_U123_1000',JSON.stringify({meetingId:'MT-1000',fid:'F1',quotaCode:'QC1',quotaUsed:1,generatedAt:1000000000000,minutes:{summary:'首轮共识',consensusPoints:[],signatures:[]}}));
    try{window.__v18FamilyMeeting.apply()}catch(e){};
    try{window.__v18FamilyMeeting.dualWrite()}catch(e){}; // 归档后轮询补写
    return true;
  })()`);
  await sleep(600);
  // 切到 family 档
  await ev(`(()=>{try{chv3Mode('family')}catch(e){};return true})()`);
  await sleep(700);
  const c1=await ev(`(()=>{
    var row=document.getElementById('v18FamBtnRow'),open=document.getElementById('v18FamOpen'),rec=document.getElementById('v18FamRecordsBtn');
    var sc=document.querySelector('.chv3Scenes');
    var rr=row?row.getBoundingClientRect():null,sr=sc?sc.getBoundingClientRect():null;
    return {mode:window.CH_V3_MODE,rowShown:row?getComputedStyle(row).display!=='none':false,
      openText:open?open.textContent.trim():'',recText:rec?rec.textContent.trim():'',
      openH:open?Math.round(open.getBoundingClientRect().height):0,recH:rec?Math.round(rec.getBoundingClientRect().height):0,
      rowAboveScenes:!!(rr&&sr&&rr.bottom<=sr.top+2),
      vw:window.innerWidth,overflow:document.documentElement.scrollWidth-window.innerWidth,
      dual:!!localStorage.getItem('wb_fhes_fid_F1_meeting_2000000000000')};
  })()`);
  console.log('   c1=',JSON.stringify(c1));
  ok(c1&&c1.mode==='family','CLI 切到 family 档');
  ok(c1&&c1.rowShown,'CLI 按钮行显示');
  ok(c1&&/家庭会议陪跑/.test(c1.openText)&&/会议记录/.test(c1.recText),'CLI 两个按钮文案正确');
  ok(c1&&c1.openH>=44&&c1.recH>=44,'CLI 按钮触控高度≥44px');
  ok(c1&&c1.rowAboveScenes===true,'CLI 按钮行在三卡上方');
  ok(c1&&c1.overflow<=1,'CLI 无横向溢出');
  ok(c1&&c1.dual,'CLI 双写归户键已生成');

  // 打开回查面板
  await ev(`(()=>{try{window.__v18FamilyMeeting.openRecords()}catch(e){};return true})()`);
  await sleep(600);
  const c2=await ev(`(()=>{
    var box=document.getElementById('v18MeetingRecords');
    var t=box?box.textContent:'';
    var cards=box?box.querySelectorAll('.v18Card').length:0;
    var br=box?box.getBoundingClientRect():null;
    return {shown:box?getComputedStyle(box).display!=='none':false,cards:cards,
      hasNew:/MT-2000/.test(t)&&/调整睡眠时段/.test(t),hasOld:/MT-1000/.test(t),
      hasQuota:/额度码 CONSULT/.test(t)&&/已核销 3/.test(t),
      vw:window.innerWidth,top:br?Math.round(br.top):null,bottom:br?Math.round(br.bottom):null,vh:window.innerHeight};
  })()`);
  console.log('   c2=',JSON.stringify(c2));
  ok(c2&&c2.shown,'CLI 回查面板打开');
  ok(c2&&c2.cards===2,'CLI 列出两条纪要');
  ok(c2&&c2.hasNew&&c2.hasOld,'CLI 新旧纪要均渲染');
  ok(c2&&c2.hasQuota,'CLI 额度明细真渲染');
  ok(c2&&c2.top>=0&&c2.bottom<=c2.vh+2,'CLI 回查面板在视口内');
  await shot(OUT+'/_v18_cli_records.png');

  // 展开共识 + 复制纪要
  const c3=await ev(`(()=>{try{window.__v18FamilyMeeting.toggleDetail(0)}catch(e){};var d=document.getElementById('v18Detail0');return {expanded:d?getComputedStyle(d).display!=='none':false,pt:d?d.textContent:'',raw:d?d.style.display:'NO-EL'}})()`);
  console.log('   c3=',JSON.stringify(c3));
  ok(c3&&c3.expanded&&/睡眠/.test(c3.pt),'CLI 展开共识原文');
  await shot(OUT+'/_v18_cli_records_expand.png');

  // 切回 self 档，按钮行隐藏、三卡复原
  await ev(`(()=>{try{chv3Mode('self')}catch(e){};return true})()`);
  await sleep(500);
  const c4=await ev(`(()=>{var row=document.getElementById('v18FamBtnRow'),sc=document.querySelector('.chv3Scenes');return {mode:window.CH_V3_MODE,rowHidden:row?getComputedStyle(row).display==='none':null,scShown:sc?getComputedStyle(sc).display!=='none':null}})()`);
  ok(c4&&c4.rowHidden===true,'CLI 切回 self 按钮行隐藏');
  ok(c4&&c4.scShown===true,'CLI 切回 self 三卡复原');

  // ================= ADV =================
  console.log('\n# ADV 客户主档家庭陪跑档案');
  await send('Page.navigate',{url:'http://127.0.0.1:9482/index.html'});await sleep(3500);
  await ev(`(()=>{['authOverlay','loginOverlay'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove()});return true})()`);
  // 注入客户 + fidData（含归户纪要），构造 overview 展开态
  const a0=await ev(`(()=>{
    try{
      if(typeof state==='undefined')window.state={};
      state.detailId='C1';state.detailTab='overview';
      var c={id:'C1',name:'测试客户',fidData:{
        'wb_fhes_fid_F1_meeting_2000':JSON.stringify({meetingId:'MT-ADV-2',fid:'F1',bookingRef:'BK-A2',generatedAt:2000000000000,archiveKind:'family-meeting',ownerUid:'U123',quotaDetail:{sku:'CONSULT',quota:10,usedCount:3,expiryDate:'2027-06-01',kind:'consult',source:'redeem',ref:'act:x'},minutes:{summary:'家庭第二轮共识',consensusPoints:[{topic:'饮食',decision:'晚餐七分饱',owner:'本人',windowDays:21}],signatures:[{},{}]}}),
        'wb_fhes_fid_F1_meta':JSON.stringify({name:'家庭'})
      }};
      window.getCid=function(){return 'C1'};window.getClient=function(){return c};
      // 构造家庭级快照卡 DOM，供 v18 档案卡 anchor 定位（真 renderOverview 在 mock 数据下可能不产此卡）
      var body=document.getElementById('detailBody');
      if(body){var snap=document.createElement('div');snap.className='card';snap.innerHTML='<div class="card-h">家庭级快照（fid 归户 · P0-01）</div>';body.appendChild(snap)}
    }catch(e){return {err:String(e)}}
    return {ok:true};
  })()`);
  console.log('   a0=',JSON.stringify(a0));
  await sleep(300);
  // 触发 V18 块绘制
  await ev(`(()=>{try{window.__v18FamilyArchiveApi.apply()}catch(e){};return true})()`);
  await sleep(600);
  const a1=await ev(`(()=>{
    var p=document.getElementById('v18FamArchivePane'),body=document.getElementById('detailBody');
    var t=p?p.textContent:'';
    // 找家庭级快照卡与档案卡的相对顺序（用 DOM 相邻关系，档案卡外层 id=v18FamArchivePane）
    var pane=document.getElementById('v18FamArchivePane');
    var snap=null;
    if(body){var hs=body.querySelectorAll('.card-h');for(var i=0;i<hs.length;i++){if(/家庭级快照/.test(hs[i].textContent)){snap=hs[i].parentNode;break}}}
    var afterSnap=!!(pane&&snap&&(snap.compareDocumentPosition(pane)&4)===4); // DOCUMENT_POSITION_FOLLOWING
    var hubCard=document.getElementById('advHubWork')&&document.getElementById('advHubWork').querySelector('#v18FamArchivePane');
    return {pane:!!p,text:t,afterSnap:afterSnap,hasSnap:!!snap,
      hasTitle:/家庭陪跑档案/.test(t),hasSummary:/家庭第二轮共识/.test(t),
      hasQuota:/额度码 CONSULT/.test(t)&&/已核销 3/.test(t)&&/总额度 10/.test(t),
      hasStat:/会议/.test(t)&&/额度核销累计/.test(t),
      noHubCard:!hubCard,
      overflow:document.documentElement.scrollWidth-window.innerWidth};
  })()`);
  console.log('   a1.pane=',a1&&a1.pane,'afterSnap=',a1&&a1.afterSnap,'hasQuota=',a1&&a1.hasQuota,'textLen=',a1&&a1.text?a1.text.length:0);
  ok(a1&&a1.pane,'ADV 档案卡挂载');
  ok(a1&&a1.hasTitle&&a1.hasSummary,'ADV 标题与纪要摘要渲染');
  ok(a1&&a1.hasQuota,'ADV 额度明细真渲染');
  ok(a1&&a1.hasStat,'ADV 聚合统计渲染');
  ok(a1&&a1.afterSnap,'ADV 档案卡在家庭级快照卡之后');
  ok(a1&&a1.noHubCard,'ADV 工作台无 v18 卡（放客户主档）');
  ok(a1&&a1.overflow<=1,'ADV 无横向溢出');
  await shot(OUT+'/_v18_adv_archive.png');

  // 展开共识
  await ev(`(()=>{try{window.v18FamToggle(0)}catch(e){};return true})()`);
  await sleep(300);
  const a2=await ev(`(()=>{var d=document.getElementById('v18FamD0');return {expanded:d?getComputedStyle(d).display!=='none':false,pt:d?d.textContent:''}})()`);
  ok(a2&&a2.expanded&&/饮食/.test(a2.pt),'ADV 展开共识原文');
  // 展开后把档案卡浮层呈现供截图留证（展开断言已完成，重复 id 不影响断言）
  await ev(`(()=>{var p=document.getElementById('v18FamArchivePane');if(!p)return false;var ov=document.createElement('div');ov.id='v18Shot';ov.style.cssText='position:fixed;inset:8px;z-index:99999;background:#fff;overflow:auto;border:1px solid #93C5FD;border-radius:10px;padding:8px';ov.innerHTML=p.innerHTML.replace(/id="v18FamD/g,'id="v18ShotD');document.body.appendChild(ov);return true})()`);
  await sleep(200);
  await shot(OUT+'/_v18_adv_archive_expand.png');

}catch(e){console.log('HEADLESS_ERR',e&&e.stack||e);F++}
finally{try{ws.close()}catch(e){}chrome.kill('SIGKILL');cliServer.close();advServer.close()}
console.log('\n==== V18 HEADLESS RESULT: '+P+' PASS / '+F+' FAIL ====');
process.exit(F?1:0);
})();
