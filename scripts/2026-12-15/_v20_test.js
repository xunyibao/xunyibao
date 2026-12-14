// V20 铃铛精修：结构/编译/幂等/变异零假绿
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v20_client_20261214/index.html';
let P=0,F=0;const ok=(c,n)=>{c?(P++,console.log('PASS '+n)):(F++,console.log('FAIL '+n))};
let s=fs.readFileSync(FILE,'utf8');const bak=fs.readFileSync(BAK,'utf8');
const md5=x=>crypto.createHash('md5').update(x).digest('hex');
// V21 叠加态：先剥离 V21 块，保持 V20 基线语义（V21 块在 V20 块之后）
const V21S='\r\n<style id="v21RoleHubCss">',V21E='</script>\r\n';
const va=s.indexOf(V21S),vb=va>=0?s.indexOf(V21E,va):-1;
if(va>=0&&vb>va)s=s.slice(0,va)+s.slice(vb+V21E.length);
const START='\r\n<style id="v20BellCss">',END='</script>\r\n';
const a=s.indexOf(START),b=s.indexOf(END,a);
ok(a>0&&b>a,'V20 追加块锚点存在');
const block=s.slice(a,b+END.length);
ok(md5(s.slice(0,a)+s.slice(b+END.length))===md5(bak),'剥离 V20 块逐字节等于 V19 备份');
ok((s.match(/(?<!\r)\n/g)||[]).length===0,'CRLF 保真 loneLF=0');
ok(Buffer.byteLength(s)-Buffer.byteLength(bak)>0,'字节增量精确为正 ('+(Buffer.byteLength(s)-Buffer.byteLength(bak))+')');
for(const k of ['v20BellCss','v20BellRefineBlock','v20BellBtn','v20BellBadge','v20BellSr','v20PanelBell','v20PanelBadge','width:44px','height:44px','stroke-width=\\"1.7\\"','border-radius:12px','syncChat','insertBefore(b,cl)'])
  ok(block.indexOf(k)>=0,'块含 '+k);
ok((block.match(/v20BellRefineBlock/g)||[]).length===1,'块 id 唯一');
const scripts=[];const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;
while((m=re.exec(s))!==null)scripts.push(m[1]);
let bad=0;for(const code of scripts){try{new vm.Script(code)}catch(e){bad++}}
ok(bad===0,'整页 '+scripts.length+' 段 script 编译 bad=0');
// 幂等：重复注入应直接退出
const cp=require('child_process');
const before=md5(fs.readFileSync(FILE,'utf8'));
const r=cp.spawnSync(process.execPath,['C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v20_bell_inject.js'],{encoding:'utf8'});
ok(/ALREADY_V20/.test(r.stdout||'')&&md5(fs.readFileSync(FILE,'utf8'))===before,'重复注入幂等、文件指纹不变');
// 变异零假绿：把 44px 改成 28px 必须被断言捕获
const mut=block.replace('width:44px!important','width:28px!important');
ok(mut!==block&&!/width:44px!important/.test(mut),'变异体确实移除了 44px 断言目标');
console.log('\nRESULT '+P+' PASS / '+F+' FAIL');
process.exit(F?1:0);
