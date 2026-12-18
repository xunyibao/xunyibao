'use strict';
/* 变异测试：注掉关键逻辑，证明 UI 验收断言非假绿 */
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const R='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包';
const CLI=R+'/_publish_relay_oldcloud_export/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const BAK=fs.readFileSync(CLI,'utf8');
const SID='fhesTemp8CliBlock';
function mutate(src,repl){const i=src.indexOf('<script id="'+SID+'">');const j=src.indexOf('</script>',i);const blk=src.slice(i,j);const nb=repl(blk);return src.slice(0,i)+nb+src.slice(j)}
const VARIANTS=[
 {name:'M1 toast 反馈移除',fn:b=>b.replace('toast("✓ 已记录第 "+state.round+" / 30 轮 · 8 点");','/*MUT*/'),
    detect:async c=>{await c.ev('window.__temp8.start()');await c.ev(FILL);await c.ev('window.__temp8.record()');return !(await c.ev('(function(){var t=document.getElementById("fhesT8Toast");return !!t&&t.style.display!=="none"})()'))}},
 {name:'M2 实时折线图绘制移除',fn:b=>b.replace(/mkChart\(document\.getElementById\("fhesT8LiveChart"\),posSeries\(state\.readings\),"轮次 → 温度（℃）"\);/g,'/*MUT*/'),
    detect:async c=>{await c.ev('window.__temp8.start()');await c.ev(FILL);await c.ev('window.__temp8.record()');const px=await c.ev(`(function(){var cv=document.getElementById('fhesT8LiveChart');var g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data,n=0;for(var i=0;i<d.length;i+=4){if(d[i]>90&&d[i+3]>200)n++}return n})()`);return px<100}},
 {name:'M3 历史趋势区块移除',fn:b=>b.replace('return base+extra','return base'),
    detect:async c=>{const s=await c.ev('window.__temp8.trendSection()');return s.indexOf('t8TrendChart')<0}},
];
const FILL=`(function(){var ins=document.querySelectorAll('input[id^="fhesT8_"]');for(var i=0;i<ins.length;i++)ins[i].value=String(36.3+(i%8)*0.06)})()`;
class C{constructor(ws){this.ws=ws;this.n=0;this.p=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&this.p.has(m.id)){this.p.get(m.id)(m);this.p.delete(m.id)}}}cmd(m,p){return new Promise((res,rej)=>{const id=++this.n;this.p.set(id,x=>x.error?rej(new Error(JSON.stringify(x.error))):res(x.result));this.ws.send(JSON.stringify({id,method:m,params:p||{}}))})}async ev(e){const r=await this.cmd('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.result&&r.result.value}}
async function run(file,port,detect){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mut-'));const ch=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files','--remote-debugging-port='+port,'--user-data-dir='+dir,'file:///'+encodeURI(file.replace(/\\/g,'/'))],{stdio:'ignore'});let t=null;for(let i=0;i<100;i++){try{const j=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();t=j.find(x=>x.type==='page'&&x.url.indexOf('file:')===0);if(t)break}catch(e){}await sleep(100)}const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);const c=new C(ws);await c.cmd('Runtime.enable');await sleep(1200);await c.ev('(function(){var a=document.getElementById("authOverlay");if(a)a.style.display="none"})()');const r=await detect(c);ws.close();ch.kill('SIGTERM');return r}
(async()=>{
 let ok=0;
 for(let i=0;i<VARIANTS.length;i++){
   const v=VARIANTS[i],mf=path.join(os.tmpdir(),'t8mut_'+i+'.html');
   const mutated=mutate(BAK,v.fn);
   if(mutated===BAK){console.log('FAIL '+v.name+' (替换未生效)');continue}
   fs.writeFileSync(mf,mutated);
   const detected=await run(mf,9410+i,v.detect);
   if(detected){ok++;console.log('PASS '+v.name+' → 断言检出缺陷')}else console.log('FAIL '+v.name+' → 断言未检出(假绿!)');
   fs.unlinkSync(mf);
 }
 console.log('\nMUTANT pass='+ok+'/'+VARIANTS.length+(ok===VARIANTS.length?' 全绿':' 有假绿'));
 process.exit(ok===VARIANTS.length?0:1);
})();
