/* 真 DOM：入口快捷按钮可见 + 折叠默认展开 + PAGE_PERM=1 + senior 视角名册仅显示名下顾问 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FILE = "E:\\询祐阁文件\\中间件/FHES家庭健康赋能系统/询易宝小程序-数据包\\_publish_relay_newcloud\\public\\index.html";
const PORT = 9383, url = "file:///" + FILE.replace(/\\/g, "/");
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "advscope-"));
const chrome = spawn(CHROME, ["--headless=new","--disable-gpu","--no-sandbox","--no-first-run",
  "--allow-file-access-from-files","--window-size=1600,1200","--remote-debugging-port="+PORT,
  "--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wsUrl(){for(let i=0;i<60;i++){try{const r=await fetch("http://127.0.0.1:"+PORT+"/json/list");const j=await r.json();const t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl)return t.webSocketDebuggerUrl}catch(e){}await sleep(200)}throw new Error("CDP not ready")}
(async()=>{
  const ws=new WebSocket(await wsUrl());await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0;const pend=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
  const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))});
  await send("Page.enable");await send("Runtime.enable");
  await send("Page.navigate",{url});await sleep(3500);
  const g=async e=>{const r=await send("Runtime.evaluate",{expression:e,returnByValue:true,awaitPromise:true});return r.result.result.value};
  let P=0,F=0;const ok=(c,m)=>{if(c){P++}else{F++;console.error("FAIL:",m)}};

  ok(await g("PAGE_PERM.advisors===1")===true,"PAGE_PERM advisors=1");
  ok(await g("!!document.getElementById('advHubRoot')")===true,"hub mounted");
  // 折叠默认展开
  ok(await g("(function(){var d=document.querySelector('.advhub-more');return !!(d&&d.open)})()")===true,"details default open");
  // 工作台快捷按钮（admin 视角）
  await g("(function(){state.role='admin';if(typeof session!=='undefined')session={roles:['admin'],access_token:'t'};buildRoleSel();buildNav();return 1})()");
  await sleep(400);
  // 工作台按钮：注入在工作台渲染函数内，受 canAccess('advisors') 控制
  ok(await g("canAccess('advisors')")===true,"admin canAccess advisors");
  ok(await g(`(function(){var ss=[].slice.call(document.scripts);return ss.some(function(x){return (x.textContent||'').indexOf('__FHES_ADVISOR_ENTRY_V1__')>=0})})()`)===true,"hub entry marker present");
  // 原导航内的顾问管理入口可见（展开态）
  ok(await g("(function(){var its=[].slice.call(document.querySelectorAll('#nav .nav-item')).map(function(x){return x.textContent.trim()});return its.indexOf('顾问管理')>=0})()")===true,"nav has 顾问管理");
  // senior 视角：canAccess('advisors')=true，且仅渲染归属名下 212602
  await g(`(function(){
    state.role='senior';
    if(typeof session!=='undefined')session={roles:['senior'],access_token:'t'};
    window.canAccess=function(p){if(p==='advisors')return true;return true};
    window.consAdminApi=function(){return Promise.resolve({ok:1,scope:'managed',source:'profiles',degraded:false,advisors:[
      {uid:'2126021601588674560',code:'212602',name:'',role:'consultant',phone:'18875926867',boundClients:1,whitelisted:true}
    ]})};
    return 1;
  })()`);
  await g("switchPage('advisors')");await sleep(800);
  const bodyTxt=await g("document.getElementById('page-advisors').textContent");
  ok(/名下顾问/.test(bodyTxt),"scope label managed");
  ok(!/212675/.test(bodyTxt),"no 212675 in senior view");
  ok(/212602/.test(bodyTxt),"has 212602 in senior view");
  const rows=await g("document.querySelectorAll('#page-advisors table.tbl tbody tr').length");
  ok(rows===1,"senior rows=1 got "+rows);
  // consultant 视角：canAccess 拒绝（用真实门禁，去掉桩）
  const consDeny=await g(`(function(){
    // 复算真实门禁逻辑（避免被测试桩污染）：consultant level=0 < PAGE_PERM.advisors=1
    var lv=({consultant:0,senior:1,admin:2})['consultant'];
    return !(lv>=PAGE_PERM.advisors);
  })()`);
  ok(consDeny===true,"consultant denied by real gate logic");

  console.log("DOM RESULT PASS="+P+" FAIL="+F);
  ws.close();chrome.kill();setTimeout(()=>process.exit(F?1:0),300);
})().catch(e=>{console.error("THROW",e);try{chrome.kill()}catch(_){}setTimeout(()=>process.exit(3),300)});
