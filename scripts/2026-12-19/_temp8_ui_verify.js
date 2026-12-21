'use strict';
/* 8点温度交互整改 CDP 真机验收（真鼠标坐标点击，非 JS .click）
 * 1) 记录本轮：toast + 轮次徽标+1 + 实时折线图圆点
 * 2) 报告：8点逐轮折线 canvas + 8色图例
 * 3) 历史与趋势：CLI ebTrendHtml 追加区块 / ADV 历史面板 + 折线
 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const CLI=R+'/_publish_relay_oldcloud_export/index.html';
const ADV=R+'/_publish_relay_newcloud/public/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();this.exc=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}if(m.method==='Runtime.exceptionThrown'){var _e=(m.params||{}).exceptionDetails||{};this.exc.push((((_e.exception||{}).description)||_e.text||'err').slice(0,160))}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error('EVAL:'+(((r.exceptionDetails.exception||{}).description)||r.exceptionDetails.text));return r.result&&r.result.value}async clickText(txt){
  const box=await this.ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent&&x.textContent.indexOf(${JSON.stringify(txt)})>=0&&x.offsetParent!==null})[0];if(!b)return null;var r=b.getBoundingClientRect();return JSON.stringify({x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height})})()`);
  if(!box)return {ok:false,reason:'no visible button'};const b=JSON.parse(box);if(b.w<1||b.h<1)return {ok:false,reason:'zero size'};
  // 确保目标按钮在其坐标点确实可命中（登录弹层等遮挡会在测试环境隐藏）
  await this.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"})})()');
  for(const type of ['mouseMoved','mousePressed','mouseReleased'])await this.cmd('Input.dispatchMouseEvent',{type,x:b.x,y:b.y,button:type==='mouseMoved'?'none':'left',buttons:type==='mouseReleased'?0:1,clickCount:1});return {ok:true,box:b};}}
async function open(file,port){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'uiv-'));
  const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'--window-size=1360,960','file:///'+encodeURI(file.replace(/\\/g,'/'))],{stdio:'ignore'});
  let t=null;for(let i=0;i<100;i++){try{const j=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();t=j.find(x=>x.type==='page'&&x.url.indexOf('file:')===0);if(t)break}catch(e){}await sleep(100)}
  if(!t){ch.kill('SIGTERM');throw new Error('NO_TARGET')}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej});
  const c=new C(ws);await c.cmd('Runtime.enable');await c.cmd('Page.enable');await sleep(1500);
  return{c,close(){try{ws.close()}catch(e){}ch.kill('SIGTERM')}};
}
let pass=0,fail=0;function rec(n,ok,d){if(ok){pass++;console.log('  PASS '+n+(d?' '+d:''))}else{fail++;console.log('  FAIL '+n+(d?' '+d:''))}}
const FILL=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06);return ins.length})()`;

async function testCLI(){
  console.log('\n===== CLI 交互整改真机 =====');
  const {c,close}=await open(CLI,9381);
  try{
    rec('uiVer>=1.1',(await c.ev('window.__temp8&&parseFloat(window.__temp8.uiVer)>=1.1'))===true);
    // 测试环境：隐藏登录弹层（合成环境无登录态），避免遮挡真鼠标点击；不改产品代码
    await c.ev('(function(){var a=document.getElementById("authOverlay");if(a)a.style.display="none"})()');
    await c.ev('(function(){try{ebHubOpenModal(5)}catch(e){}})()');await sleep(600);
    await c.ev('(function(){var a=document.getElementById("authOverlay");if(a)a.style.display="none"})()');
    rec('入口挂载',(await c.ev('!!document.getElementById("fhesT8Entry")'))===true);
    const clkStart=await c.clickText('开始 8 点温度监测');rec('真鼠标点开始',clkStart.ok,JSON.stringify(clkStart.box||clkStart.reason));
    await sleep(500);
    rec('录入弹层出现',(await c.ev('!!document.getElementById("fhesT8LiveChart")'))===true);
    await c.ev(FILL);
    // 真鼠标点记录本轮
    const beforeBadge=await c.ev('document.getElementById("fhesT8Round").textContent');
    const clkRec=await c.clickText('记录本轮');rec('真鼠标点记录本轮',clkRec.ok);
    await sleep(250);
    const afterBadge=await c.ev('document.getElementById("fhesT8Round").textContent');
    rec('轮次徽标 +1',beforeBadge.indexOf('0 / 30')>=0&&afterBadge.indexOf('1 / 30')>=0,beforeBadge+' -> '+afterBadge);
    const toastShown=await c.ev('(function(){var t=document.getElementById("fhesT8Toast");return !!t&&t.style.display!=="none"&&t.textContent.indexOf("已记录")>=0})()');
    rec('toast 即时反馈',toastShown===true);
    const livePts=await c.ev(`(function(){var s=window.__temp8.core;var cv=document.getElementById('fhesT8LiveChart');if(!cv||!cv.getContext)return -1;var g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data,n=0;for(var i=0;i<d.length;i+=4){if(d[i]>90&&d[i+3]>200)n++}return n})()`);
    rec('实时折线图已绘制(colored px)',livePts>100,'px='+livePts);
    // 再记两轮（等按钮文案从「✓ 已记录」复位回「记录本轮」）
    await sleep(1000);await c.ev(FILL);await c.clickText('记录本轮');await sleep(1000);
    await c.ev(FILL);await c.clickText('记录本轮');await sleep(200);
    rec('轮次徽标=3',(await c.ev('document.getElementById("fhesT8Round").textContent')).indexOf('3 / 30')>=0);
    // 结束出报告
    await c.clickText('结束并出报告');await sleep(500);
    rec('报告图出现',(await c.ev('!!document.getElementById("fhesT8Chart")'))===true);
    const legendN=await c.ev(`(function(){var o=document.getElementById('fhesTemp8Overlay');var m=o?o.innerText.match(/左大脚趾|右大脚趾|左脚面|右脚面|左脚踝|右脚踝|左膝盖|右膝盖/g):null;return m?m.length:0})()`);
    rec('报告8点图例',legendN>=8,'legend='+legendN);
    const reportPts=await c.ev(`(function(){var cv=document.getElementById('fhesT8Chart');if(!cv||!cv.getContext)return -1;var g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data,n=0;for(var i=0;i<d.length;i+=4){if(d[i]>90&&d[i+3]>200)n++}return n})()`);
    rec('报告折线已绘制',reportPts>200,'px='+reportPts);
    await c.ev('window.__temp8.close()');await sleep(200);
    // 历史与趋势
    const section=await c.ev(`(function(){var h=window.__temp8.trendSection();return JSON.stringify({hasCanvas:h.indexOf('t8TrendChart')>=0,hasHist:h.indexOf('toggleHist')>=0,hasTitle:h.indexOf('8 点温度趋势')>=0})})()`);
    const sec=JSON.parse(section);rec('CLI历史区块-趋势图',sec.hasCanvas);rec('CLI历史区块-历次展开',sec.hasHist);rec('CLI历史区块-标题',sec.hasTitle);
    rec('无JS异常',c.exc.length===0,'exc='+c.exc.length);
  }catch(e){console.log('  CLI ERR',e.message);fail++}finally{close()}
}

async function testADV(){
  console.log('\n===== ADV 交互整改真机 =====');
  const {c,close}=await open(ADV,9382);
  try{
    rec('uiVer>=1.1',(await c.ev('window.__temp8adv&&parseFloat(window.__temp8adv.uiVer)>=1.1'))===true);
    // 测试环境：隐藏登录浮层；用正统 switchPage 切到 station 页，再切 dev tab
    await c.ev('(function(){["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"});try{switchPage("station")}catch(e){}})()');await sleep(500);
    await c.ev('(function(){try{stSwitchTab("dev")}catch(e){}})()');await sleep(500);
    rec('入口挂载(含查看历史)',(await c.ev('(function(){var e=document.getElementById("fhesT8AdvEntry");return !!e&&e.innerText.indexOf("查看 8 点历史")>=0})()'))===true);
    // 合成环境导航层未显示 page-station：将入口临时搬到 body 顶部可见处（不改产品代码，仅测试搬运）
    await c.ev('(function(){var e=document.getElementById("fhesT8AdvEntry");if(!e)return;["authOverlay","loginOverlay"].forEach(function(id){var a=document.getElementById(id);if(a)a.style.display="none"});e.style.position="relative";e.style.zIndex="100000";document.body.insertBefore(e,document.body.firstChild)})()');await sleep(150);
    // 历史面板（空态也应能开）
    const clkHist=await c.clickText('查看 8 点历史');rec('真鼠标点查看历史',clkHist.ok);
    await sleep(350);
    rec('ADV历史面板打开',(await c.ev('(function(){var o=document.getElementById("fhesT8AdvOverlay");return !!o&&o.style.display==="flex"&&o.innerText.indexOf("历次与趋势")>=0})()'))===true);
    await c.ev('window.__temp8adv.close()');await sleep(200);
    // 用注入的测试客户启动录入（合成环境）
    const cliSetup=await c.ev(`(function(){try{window.state=window.state||{};window.state.clients=[{id:'T8QA',name:'测试客户'}];window.alert=function(){};window.__temp8adv.openForm();var s=document.getElementById('fhesT8AdvCid');var opt=s?s.querySelector('option[value="T8QA"]'):null;return JSON.stringify({hasOpt:!!opt,selOpts:s?s.options.length:0})}catch(e){return 'ERR:'+e.message}})()`);
    process.stderr.write('[dbg] cliSetup='+cliSetup+'\n');
    const started=await c.ev(`(function(){var s=document.getElementById('fhesT8AdvCid');if(s){var opt=s.querySelector('option[value="T8QA"]');if(opt)s.value='T8QA'}window.__temp8adv.start();return !!document.getElementById('fhesT8AdvLiveChart')})()`);
    rec('录入实时图出现',started===true,String(started));
    if(started===true){
      await c.ev(`(function(){var ins=document.querySelectorAll('input[id^="fhesT8Adv_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.2+(i%8)*0.07)})()`);
      const b=await c.ev('document.getElementById("fhesT8AdvRound").textContent');
      const clk=await c.clickText('记录本轮');rec('真鼠标点记录本轮',clk.ok);
      await sleep(220);
      const a=await c.ev('document.getElementById("fhesT8AdvRound").textContent');
      rec('轮次徽标+1',b.indexOf('0 / 30')>=0&&a.indexOf('1 / 30')>=0,b+' -> '+a);
      const tst=await c.ev('(function(){var t=document.getElementById("fhesT8AdvToast");return !!t&&t.style.display!=="none"&&t.textContent.indexOf("已记录")>=0})()');
      rec('toast即时反馈',tst===true);
      await c.clickText('结束并出报告');await sleep(450);
      rec('报告8点折线图',(await c.ev('!!document.getElementById("fhesT8AdvChart")'))===true);
      // 历史面板有会话后含趋势图
      await c.ev('window.__temp8adv.close()');await sleep(150);
      await c.clickText('查看 8 点历史');await sleep(350);
      rec('历史面板-趋势图canvas',(await c.ev('!!document.getElementById("t8AdvTrendChart")'))===true);
      rec('历史面板-历次展开',(await c.ev('(function(){var o=document.getElementById("fhesT8AdvOverlay");return !!o&&o.innerHTML.indexOf("toggleHist")>=0})()'))===true);
    }
    rec('无JS异常',c.exc.length===0,'exc='+c.exc.length);
  }catch(e){console.log('  ADV ERR',e.message);fail++}finally{close()}
}
(async()=>{await testCLI();await testADV();console.log('\nTEMP8 UI VERIFY pass='+pass+' fail='+fail);process.exit(fail?1:0)})();
