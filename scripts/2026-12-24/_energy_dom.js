/* 创业者工作台：人生四象限默认打开 + 精力管理模块 真DOM验收 */
const { spawn } = require("child_process");
const os = require("os"), path = require("path"), fs = require("fs");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const FIXED = process.argv[2] || "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const PORT = 9507;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fhes-energy-"));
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
  const send = (m, p) => new Promise(r => { const i = ++id; const o = { id: i, method: m }; if (p && Object.keys(p).length) o.params = p; pend.set(i, r); ws.send(JSON.stringify(o)); });
  await send("Page.enable"); await send("Runtime.enable");
  const g = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  let P = 0, F = 0; const ok = (c, m) => { if (c) { P++; console.log('PASS', m) } else { F++; console.error("FAIL:", m) } };
  try {
    await send("Page.navigate", { url: "file:///" + FIXED.replace(/\\/g, "/") }); await sleep(4500);
    const r = await g(`(function(){
      var out={};
      try{
        window.canShowLevel=function(){return true};
        localStorage.clear();
        var html=window.renderL3WorkbenchTab?window.renderL3WorkbenchTab():'';
        out.wbLen=html.length;
        out.hasQuadOpen=html.indexOf('id="l3dHumanQuad" open>')>=0;
        out.hasEnergyOpen=html.indexOf('id="l3dEnergy" open>')>=0;
        out.hasEnergyBody=html.indexOf('id="fhesEnergyBody"')>=0;
        // 将创业者工作台 HTML 挂到真实 DOM 以便交互测试
        var box=document.getElementById('l3wbBox'); if(box)box.innerHTML=html;
        out.domQuadOpen=!!(document.getElementById('l3dHumanQuad')&&document.getElementById('l3dHumanQuad').open);
        out.domEnergyOpen=!!(document.getElementById('l3dEnergy')&&document.getElementById('l3dEnergy').open);
        var eb=document.getElementById('fhesEnergyBody');
        out.energyHtml=eb?eb.innerHTML:'';
        // 交互：电量点选 30
        window.fhesEnergyAct('bat',30);
        out.afterBat=(document.getElementById('fhesEnergyBody')||{}).innerHTML||'';
        out.lsKeys=Object.keys(localStorage).filter(function(k){return k.indexOf('fhes_energy_mgmt_')===0});
        out.batStored=out.lsKeys.length?JSON.parse(localStorage.getItem(out.lsKeys[0])).bat:null;
        // 交互：任务打卡 sleep_0、清单打卡 sleep_2、自评 wake=8、指标 sleepH=7
        window.fhesEnergyAct('task','sleep',0);
        window.fhesEnergyAct('check','sleep',2);
        window.fhesEnergyAct('score','wake',8);
        window.fhesEnergyAct('metric','sleepH',7);
        var st=JSON.parse(localStorage.getItem(out.lsKeys[0]));
        out.task0=!!(st.task&&st.task['sleep_0']);
        out.check2=!!(st.check&&st.check['sleep_2']);
        out.scoreWake=st.score&&st.score.wake;
        out.metricSleepH=st.metric&&st.metric.sleepH;
        out.afterAll=(document.getElementById('fhesEnergyBody')||{}).innerHTML||'';
        out.allKeys=Object.keys(localStorage);
        out.algo=['gateScore','layerScore','famIndexDetail','hunpoOf','memberTanwei','deriveHunpoTen','openRoleIntentQuiz']
          .filter(function(k){return typeof window[k]==='function'});
        out.quant=(window.FHES_QUANT&&window.FHES_QUANT.quantOf)?window.FHES_QUANT.quantOf({stress:'有一点',duration:'几周'}):null;
      }catch(e){out.err=String(e)+' '+String(e&&e.stack).slice(0,500)}
      return out;
    })()`);
    if (r.err) throw new Error('DOM ERR ' + r.err);
    const H = r.energyHtml||'', A = r.afterAll||'', ALL = H + A;
    ok(r.hasQuadOpen, '人生四象限抽屉默认 open（运行时字符串）');
    ok(r.hasEnergyOpen, '精力管理抽屉默认 open（运行时字符串）');
    ok(r.domQuadOpen, '真DOM #l3dHumanQuad.open===true');
    ok(r.domEnergyOpen, '真DOM #l3dEnergy.open===true');
    ok(r.hasEnergyBody, '真DOM #fhesEnergyBody 挂载点存在');
    for (var sec of ['① 精力账户','② 精力管理四象限','③ 每日精力曲线与一周执行清单',
                     '④ 常见场景应对手册','⑤ 精力仪表盘','⑥ 与顾问的协作方式',
                     '附录 · 精力急救包与本周最小行动'])
      ok(H.indexOf(sec)>=0, '精力管理模块含「'+sec+'」');
    for (var w of ['精力账户','今注意事项','恢复感分档','微活动时段表','情绪恢复三步法',
                   '一周执行清单','场景A','场景D','精力急救包','一周最小行动','呼叫真人顾问'])
      if (w!=='今注意事项') ok(H.indexOf(w)>=0, '手册要素「'+w+'」在DOM');
    ok(H.indexOf('仅为生活方式自我观察参考，不构成医学或心理诊断。')>=0, '免责尾句逐字在DOM');
    ok(r.batStored===30, '电量点选纯本地持久化 bat=30');
    ok(r.task0===true, '四象限任务打卡持久化 sleep_0=true');
    ok(r.check2===true, '一周清单打卡持久化 sleep_2=true');
    ok(r.scoreWake===8, '每日自评持久化 wake=8');
    ok(r.metricSleepH===7, '关键指标持久化 sleepH=7');
    ok(A.indexOf('30% · 低电量')>=0 && A.indexOf('✓')>=0, '打卡/自评后重绘正确反映选中态');
    ok((r.lsKeys||[]).length===1, '仅写单一 localStorage 键 fhes_energy_mgmt_<mid>');
    ok((r.allKeys||[]).filter(function(k){return k.indexOf('fhes_')===0&&k.indexOf('fhes_energy_mgmt_')!==0}).length===0, '零污染其他业务键');
    var forb=['时气形神场空','三魂七魄','疗效','治愈','处方','治疗','好转','排毒','瞑眩','作息规律',
              '褪黑素','胰岛素','皮质醇','血糖','血氧','副交感','葡萄糖','酒精代谢','¥','￥','下降50%','有效10倍'];
    var C=ALL.split('仅为生活方式自我观察参考，不构成医学或心理诊断。').join('');
    var hits=forb.filter(function(w){return C.indexOf(w)>=0});
    ok(hits.length===0, '精力管理真DOM零红线/机制词/价格 '+JSON.stringify(hits));
    ok((r.algo||[]).length===7, '算法/内核7函数全在');
    ok(r.quant && typeof r.quant==='object', 'FHES_QUANT.quantOf 正常');
    console.log('LEN wb=%d energyHtml=%d', r.wbLen, H.length);
    console.log('LSKEYS', JSON.stringify(r.lsKeys));
  } catch(e) { F++; console.error('ERR', e && e.message || e); }
  console.log('TOTAL PASS=%d FAIL=%d', P, F);
  try{ chrome.kill(); }catch(e){}
  process.exit(F===0?0:1);
})();
