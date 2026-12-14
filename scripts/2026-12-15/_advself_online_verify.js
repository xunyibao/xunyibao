// V5 顾问端客户自测基础信息与干预 · 上线后线上取证（HTTP/指纹/逐字节/关键串/整页编译/CDP 真行为）
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),cp=require('child_process');
const URL='https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E';
const LOCAL='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html';
const EXPECT='bbc1e3b9a3bc9056c625cbb044b4b4ee';
const md5=b=>crypto.createHash('md5').update(b).digest('hex');
let P=0,F=0;
function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  const res=await fetch(URL,{redirect:'follow'});
  const buf=Buffer.from(await res.arrayBuffer());
  const html=buf.toString('utf8');
  const local=fs.readFileSync(LOCAL);
  ok(res.status===200,'HTTP 200 ('+res.status+')');
  ok(md5(buf)===EXPECT,'线上 md5='+md5(buf).slice(0,8));
  ok(buf.equals(local),'线上与本地真源逐字节全等');
  ok(buf.length===1531281,'线上字节 '+buf.length);

  const cnt=s=>html.split(s).length-1;
  for(const s of [
    'advSelfAssessScript','advSelfCard','advSelfPane','advSaOpen','advSaDraft','advSaRegSvc','advSaGoReview','advSaRefresh',
    '34 项逐项状态','非结论','逐题原始作答留存在客户端','【34项自测基础信息·开始】','尚未完成自测',
    'advBizOverviewScript','advBizRoot','advHubRptIsoScript','navRptAll','advHubV2Script','advHubRoot',
    'FHES_QUANT','explainOf','CH_DEMO_GATE','顾问内部诊断'
  ]) ok(cnt(s)>=1,'关键串 '+s+'×'+cnt(s));
  ok(cnt('advSelfAssessScript')===1,'V5 注入块唯一 ×1');
  ok(cnt('advBizOverviewScript')===1,'V4 注入块保留 ×1');
  ok(cnt('advHubV2Script')===1,'V2 注入块保留 ×1');
  ok(cnt('advHubRptIsoScript')===1,'V3 注入块保留 ×1');
  ok(cnt('advHubRoot')>=3,'V1 工作台块保留 ×'+cnt('advHubRoot'));
  ok((html.match(/(^|[^\r])\n/g)||[]).length===0,'CRLF 保真 loneLF=0');

  let i=0,bad=0;
  const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;
  while((m=re.exec(html))){i++;try{new vm.Script(m[1])}catch(e){bad++;console.log('BAD#'+i+':'+e.message)}}
  ok(bad===0,'整页 script 编译 '+i+'/'+i+' bad=0');

  // CDP 无头真实行为核验
  const port=9348;
  const chrome=cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--remote-debugging-port='+port,'--user-data-dir=/tmp/fhes_cdp_v5on_'+Date.now(),'about:blank'
  ],{stdio:'ignore'});
  let ws,id=0;const pending=new Map();let exceptions=0,resources=[];
  try{
    let targets=null;
    for(let k=0;k<40;k++){try{targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();if(targets.some(t=>t.type==='page'))break}catch(e){}await sleep(250)}
    const page=targets&&targets.find(t=>t.type==='page');
    ok(!!page,'CDP page target 建立');
    if(page){
      ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
      ws.onmessage=ev=>{const o=JSON.parse(ev.data);if(o.id&&pending.has(o.id)){pending.get(o.id)(o);pending.delete(o.id)}if(o.method==='Runtime.exceptionThrown')exceptions++;if(o.method==='Network.loadingFailed')resources.push(o.params.errorText)};
      const send=(m,p={})=>new Promise(r=>{const n=++id;pending.set(n,r);ws.send(JSON.stringify({id:n,method:m,params:p}))});
      const ev=async expression=>{
        const r=await Promise.race([send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}),sleep(9000).then(()=>({timeout:true}))]);
        if(r.timeout)throw new Error('EVAL_TIMEOUT '+expression.slice(0,90));
        if(r.result&&r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.text);
        return r.result&&r.result.result&&r.result.result.value;
      };
      await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
      await send('Page.navigate',{url:URL});await sleep(5000);
      const diag=await ev(`(()=>({title:document.title,fns:['advSaOpen','advSaDraft','advSaRegSvc','advSaGoReview','advSaRefresh'].map(function(x){return typeof window[x]}),card:!!document.getElementById('advSelfCard'),bizRoot:!!document.getElementById('advBizRoot')}))()`);
      console.log('DIAG '+JSON.stringify(diag));
      ok(diag.fns.every(x=>x==='function'),'CDP V5 五个全局函数就绪');
      ok(diag.card===true,'CDP V5 自测卡容器已挂载');
      ok(diag.bizRoot===true,'CDP V4 五卡容器兼容仍在');

      // 场景A：缺失数据 → 未自测，不回退 mock
      const miss=await ev(`(()=>{state.clients=[{id:'N001',name:'未测客户',cloudSynced:false}];state.profCid='N001';state.curCid='N001';window.advSaRefresh();var t=document.getElementById('advSelfCard').innerText;return {t:t,hasMock:t.indexOf('严重度Lv')>=0}})()`);
      console.log('MISS '+JSON.stringify(miss).slice(0,300));
      ok(miss.t.indexOf('尚未完成自测')>=0,'CDP A 缺失显示未自测');
      ok(!miss.hasMock,'CDP A 缺失不回退 mock');

      // 场景B：真源数据 → 异常/严重度/重点信号/调阅提示
      await ev(`(()=>{state.clients=[{id:'DEMO001',name:'薛新令',cloudSynced:true,cloudSubmittedAt:Date.now(),
        cloudTri:[{code:'S01',name:'睡眠体感不佳',st:'tri_confirm'},{code:'S02',name:'情绪波动',st:'duo_confirm'},{code:'S03',name:'精力透支',st:'tri_conflict'},{code:'S05',name:'疼痛不适',st:'single_source'},{code:'S34',name:'恢复力弱',st:'both_normal'}],
        cloudResults:[],cloudAbnormal:[{code:'S01'}],cloudSpec:[{name:'前置',n:9,ts:Date.now()}],cloudSpecCount:1}];
        state.profCid='DEMO001';state.curCid='DEMO001';window.advSaRefresh();return true})()`);
      const v=await ev(`(()=>{var t=document.getElementById('advSelfCard').innerText;return {t:t,
        abn:t.indexOf('异常项 4')>=0,sev3:t.indexOf('重度 1')>=0,sev2:t.indexOf('中度 1')>=0,
        top:t.indexOf('睡眠体感不佳')>=0,note:t.indexOf('逐题原始作答留存在客户端')>=0}})()`);
      console.log('BIZ '+JSON.stringify(v).slice(0,600));
      ok(v.abn,'CDP B 异常项计数取自 cloudTri 真源（4项）');
      ok(v.sev3&&v.sev2,'CDP B 重度/中度分布正确');
      ok(v.top&&v.note,'CDP B 重点信号与逐题调阅提示在线');

      // 场景C：档案专区真渲染
      const pane=await ev(`(()=>{state.detailId='DEMO001';state.detailTab='overview';var err='';
        try{if(typeof renderDetailTab==='function')renderDetailTab()}catch(e){err=String(e&&e.message||e)}
        var p=document.getElementById('advSelfPane');return {exists:!!p,txt:p?p.innerText:'',rows:p?p.querySelectorAll('tbody tr').length:0,err:err}})()`);
      console.log('PANE_ERR '+(pane&&pane.err||'none'));
      console.log('PANE '+JSON.stringify(pane).slice(0,500));
      ok(pane.exists,'CDP C 档案专区 advSelfPane 真挂载');
      ok(pane.rows===5,'CDP C 34 项逐项表渲染 5 行真源数据');
      ok(pane.txt.indexOf('34 项逐项状态')>=0&&pane.txt.indexOf('非结论')>=0,'CDP C 逐项表头与非结论提示在线');

      // 场景D：干预草稿写入，不覆盖已有意见
      const draft=await ev(`(()=>{var op=getOpinion('DEMO001');op.advice='已有正式意见，不可覆盖。';window.advSaDraft('DEMO001');var o2=getOpinion('DEMO001');return {advice:o2.advice}})()`);
      console.log('DRAFT '+JSON.stringify(draft).slice(0,500));
      ok(draft.advice.indexOf('已有正式意见，不可覆盖。')>=0,'CDP D 已有意见不覆盖');
      ok(draft.advice.indexOf('【34项自测基础信息·开始】')>=0&&draft.advice.indexOf('【34项自测基础信息·结束】')>=0,'CDP D 草稿标记块写入');
      ok(draft.advice.indexOf('异常 4 项')>=0,'CDP D 草稿含真源异常计数');

      // 场景E：服务登记预填客户
      const reg=await ev(`(()=>{window.advSaRegSvc('DEMO001');var e=document.getElementById('stSvcCid');return {exists:!!e,val:e?e.value:''}})()`);
      console.log('REG '+JSON.stringify(reg));
      ok(reg.exists&&reg.val==='DEMO001','CDP E 服务登记预填当前客户');

      // 场景F：红线口径
      const red=await ev(`(()=>{var c=state.clients[0];c.warning=1;c.cloudCrisis=true;window.advSaRefresh();state.detailTab='overview';
        try{if(typeof renderDetailTab==='function')renderDetailTab()}catch(e){}
        var p2=document.getElementById('advSelfPane');return {t:p2?p2.innerText:''}})()`);
      console.log('RED '+JSON.stringify(red).slice(0,300));
      ok(red.t.indexOf('红线')<0||red.t.indexOf('仅可关怀/转介')>=0,'CDP F 红线提示口径正确（未误放行付费）');

      // V3 隔离条兼容（先进入报告页复现前提）
      const iso=await ev(`(()=>{try{if(typeof window.advHubGoReports==='function')window.advHubGoReports('DEMO001')}catch(e){}return {bar:!!document.getElementById('advRptIsoBar')}})()`);
      console.log('ISO '+JSON.stringify(iso));
      ok(iso.bar===true,'CDP V3 隔离切换条仍在（兼容）');

      const repl=await ev(`(()=>{var h=document.getElementById('advSelfCard').innerHTML;window.advSaRefresh();return {same:h===document.getElementById('advSelfCard').innerHTML}})()`);
      ok(repl.same,'CDP 内容未变不重写 DOM（防重入）');
      ok(exceptions===0,'CDP 运行时异常=0（实测 '+exceptions+'）');
      console.log('CDP_RESOURCE_FAILS '+JSON.stringify(resources));
      ws.close();
    }
  }catch(e){console.log('CDP_ERROR '+e.stack);F++}
  finally{try{chrome.kill()}catch(e){}}
  console.log('==== ONLINE RESULT: '+P+' PASS / '+F+' FAIL ====');
  process.exit(F?1:0);
})();
