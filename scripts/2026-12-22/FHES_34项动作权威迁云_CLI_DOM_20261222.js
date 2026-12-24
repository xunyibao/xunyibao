/* 真 DOM 验收：34 项动作迁云后 CLI 读云端权威 + 本地兜底（Chrome headless + CDP） */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = "E:\\询祐阁文件\\中间件\\FHES家庭健康赋能系统\\询易宝小程序-数据包\\_publish_relay_oldcloud_export\\index.html";
const PORT = 9423;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "actionsdom-"));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
  "--allow-file-access-from-files", "--window-size=1280,900", "--remote-debugging-port=" + PORT,
  "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch("http://127.0.0.1:" + PORT + "/json/list"); const j = await r.json();
      const t = j.find(x => x.type === "page"); if (t && t.webSocketDebuggerUrl) return t.webSocketDebuggerUrl;
    } catch (e) {} await sleep(200);
  }
  throw new Error("CDP not ready");
}
(async () => {
  const ws = new WebSocket(await wsUrl()); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j });
  let id = 0; const pend = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (m, p = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  await send("Page.enable"); await send("Runtime.enable");
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  let P = 0, F = 0; const ok = (c, m) => { if (c) { P++; console.log('PASS', m) } else { F++; console.error("FAIL:", m) } };
  const url = "file:///" + FIXED.replace(/\\/g, "/");
  try {
    await send("Page.navigate", { url }); await sleep(4000);
    const setup = await g(`(function(){
      try{localStorage.clear();sessionStorage.clear()}catch(e){}
      try{delete window.__FHES_ACTIONS_CLOUD}catch(e){}
      window.__asm={me:{abnormal:[{id:'sleep',name:'睡眠体感不佳',sev:5}],results:[],totalScore:60,tier:{name:'探索'}}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return typeof rptPersonalReportHtml==='function' && typeof window.chatModelCandidates==='function';
    })()`);
    ok(!!setup, "真实页面加载 + 导出接口 + 预取函数 + 报告渲染入口均在");

    // ① 本地兜底：无云端数据时渲染本地案例库真值 + 标注「本地缓存」
    const local = await g(`rptPersonalReportHtml('me')`);
    ok(typeof local === 'string' && local.indexOf('fhesClientChainPane') >= 0, "报告顶部插入六环面板");
    ok(local.indexOf('睡前把手机放到够不着') >= 0, "无云端数据 → 本地案例库兜底真值渲染");
    ok(local.indexOf('本地缓存') >= 0 && local.indexOf('云端权威') < 0, "无云端 → 展示标注『本地缓存』");

    // ② 云端权威：注入云端数据后渲染随之改变，证明权威已切到云端
    const cloud = await g(`(function(){
      var orig=(window.__FHES_ACTIONS_CLOUD);
      // 复刻真实云端契约：34 条 cases + 34 条 rules（从本地镜像深拷贝），改写 MC_0101 做标记
      var cases=JSON.parse(JSON.stringify(window.__CH_MODEL_CASES_PROBE||[]));
      if(!cases.length){
        // 本地案例库在 IIFE 闭包内，改从 window.chatModelCandidates 拿不到数组；用行为等价的最简 34 条填充
        cases=[];for(var n=0;n<34;n++)cases.push({id:'MC_X'+n,sCode:'S'+(n+1<10?'0':'')+(n+1),sid:'x'+n,evidence:'A',scene:'s'+n,action:'a'+n,freq:'f',disclaimer:'仅为生活方式自我观察参考，不构成医学或心理诊断。',status:'candidate'});
      }
      var rules=[];for(var m=0;m<34;m++)rules.push({c:'S'+(m+1<10?'0':'')+(m+1),sid:'x'+m,evidence:'A',state:'active',enabled:true,source:'云端权威源',caseIds:['MC_X'+m],version:1});
      // 第 0 条设为 sleep 命中并写云端标记
      cases[0].sid='sleep';cases[0].sCode='S01';cases[0].scene='云端改写场景标记CLOUD_MARK';cases[0].action='云端改写动作标记CLOUD_ACTION';
      rules[0].sid='sleep';rules[0].c='S01';rules[0].caseIds=['MC_X0'];
      window.__FHES_ACTIONS_CLOUD={cases:cases,rules:rules,version:'ACT/1.0',digest:'test'};
      var html=rptPersonalReportHtml('me');
      window.__FHES_ACTIONS_CLOUD=orig;
      return html;
    })()`);
    ok(cloud.indexOf('CLOUD_ACTION') >= 0 && cloud.indexOf('云端改写动作标记') >= 0, "注入云端数据 → 渲染改用云端候选（云端权威生效）");
    ok(cloud.indexOf('睡前把手机放到够不着') < 0, "云端命中时本地案例文案不再出现（权威确已切换）");
    ok(cloud.indexOf('云端权威') >= 0, "云端命中 → 展示标注『云端权威』");
    ok(cloud.indexOf('CLOUD_MARK') >= 0, "云端 scene 真值渲染");
    ok(cloud.indexOf('BK01') < 0 && cloud.indexOf('云端权威源') < 0, "云端 source 不对客渲染");

    // ③ 恢复本地后仍走本地（验证 getter 动态判定，非一次性缓存）
    const back = await g(`rptPersonalReportHtml('me')`);
    ok(back.indexOf('睡前把手机放到够不着') >= 0 && back.indexOf('CLOUD_ACTION') < 0, "撤销云端注入 → 回落本地（getter 动态判定生效）");

    // ④ C8 云端候选仍带待验证标注
    const c8 = await g(`(function(){
      window.__asm={me:{abnormal:[{id:'skin',name:'皮肤',sev:5}]}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      delete window.__FHES_ACTIONS_CLOUD;
      return rptPersonalReportHtml('me');
    })()`);
    ok(c8.indexOf('用温水洗手后涂一点润肤的东西') >= 0 && c8.indexOf('C · 证据待验证') >= 0, "C8 候选仍渲染且带证据待验证标注（迁云零反转）");

    // ⑤ 顾问已发布 → 终审优先，候选不出现
    const pub = await g(`(function(){
      var k=(typeof KEYS!=='undefined'&&KEYS)?KEYS:{};
      try{localStorage.setItem(k.syncPublished||'sync_published',String(Date.now()));
          localStorage.setItem(k.syncReport||'sync_report',JSON.stringify({snap:{advice:'顾问终审：迁云回归'}}));}catch(e){}
      return rptPersonalReportHtml('me');
    })()`);
    ok(pub.indexOf('顾问终审：迁云回归') >= 0 && pub.indexOf('生活化建议（自评命中') < 0, "顾问发布后终审原样覆盖（迁云零反转）");

    // ⑥ 红线信号 → 关怀转介条
    const red = await g(`(function(){
      try{localStorage.removeItem((typeof KEYS!=='undefined'&&KEYS)?KEYS.syncPublished:'sync_published');
          localStorage.removeItem((typeof KEYS!=='undefined'&&KEYS)?KEYS.syncReport:'sync_report')}catch(e){}
      window.__asm={me:{abnormal:[{id:'emotion',name:'情绪',sev:5}],crisis:1}};
      window.memberAssessment=function(mid){return window.__asm[mid]||null};
      return rptPersonalReportHtml('me');
    })()`);
    ok(red.indexOf('关怀与转介建议') >= 0 && red.indexOf('生活化建议（自评命中') < 0, "红线命中只出关怀转介条（迁云零反转）");

    console.log('==== CLI ACTIONS-CLOUD DOM PASS=' + P + ' FAIL=' + F + ' ====');
  } catch (e) { console.error('ERROR', String(e && e.stack || e)); F++; }
  finally { ws.close(); chrome.kill(); try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} }
  if (F) process.exitCode = 1;
})();
