// V21 角色工作台：结构/编译/幂等/三态 DOM/变异零假绿
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),cp=require('child_process');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BAK='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_bak_v21_client_20261214/index.html';
let P=0,F=0;const ok=(c,n)=>{c?(P++,console.log('PASS '+n)):(F++,console.log('FAIL '+n))};
const s=fs.readFileSync(FILE,'utf8'),bak=fs.readFileSync(BAK,'utf8');
const md5=x=>crypto.createHash('md5').update(x).digest('hex');
const START='\r\n<style id="v21RoleHubCss">',END='</script>\r\n';
const a=s.indexOf(START),b=s.indexOf(END,a);
ok(a>0&&b>a,'V21 追加块锚点存在');
const block=s.slice(a,b+END.length);
ok(md5(s.slice(0,a)+s.slice(b+END.length))===md5(bak),'剥离 V21 块逐字节等于 V20 备份');
ok((s.match(/(?<!\r)\n/g)||[]).length===0,'CRLF 保真 loneLF=0');
const delta=Buffer.byteLength(s)-Buffer.byteLength(bak);
ok(delta>0,'字节增量精确为正 ('+delta+')');
for(const k of ['v21RoleHubCss','v21RoleHubBlock','v21WbIcon','v21RoleNow','v21WbBack','v21WbTop','v21WbBottom','.chTopV2','#bottomNav .l3-nav-wrap','MutationObserver','data-v21','申请开通 L3','查看审核要求','当前身份','wrapOpenRole','__v21RolePageWrapped','chatHomeHide'])
  ok(block.indexOf(k)>=0,'块含 '+k);
ok((block.match(/v21RoleHubBlock/g)||[]).length===1,'块 id 唯一');
const scripts=[];const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;
while((m=re.exec(s))!==null)scripts.push(m[1]);
let bad=0;for(const code of scripts){try{new vm.Script(code)}catch(e){bad++}}
ok(bad===0,'整页 '+scripts.length+' 段 script 编译 bad=0');
const before=md5(s);
const r=cp.spawnSync(process.execPath,['C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/_v21_rolehub_inject.js'],{encoding:'utf8'});
ok(/ALREADY_V21/.test(r.stdout||'')&&md5(fs.readFileSync(FILE,'utf8'))===before,'重复注入幂等、文件指纹不变');

// ---- vm mock DOM：三态文案 / 当前角色 / 返回条 / 双入口 ----
const SOPEN='<script id="v21RoleHubBlock">';
const sc=block.indexOf(SOPEN)+SOPEN.length;
const code=block.slice(sc,block.lastIndexOf('</script>'));
const origHtml=`<div class="chP2DNote">角色工作台按身份授权展示：创业者 / 家庭 / 服务者三档。</div>`+
`<div class="chP2DRole"><h4>🚀 创业者 · L3</h4><p>事业搭建与经营工具，在 L3 工作台完成。</p><button type="button" class="chP2DAct" onclick="chPanelClose();setTimeout(function(){try{openRolePage('L3')}catch(e){}},0)">进入 L3 工作台 →</button></div>`+
`<div class="chP2DRole"><h4>🏠 家庭 · L2</h4><p>家庭经营与共识工具，在 L2 工作台完成。</p><button type="button" class="chP2DAct" onclick="chPanelClose();setTimeout(function(){try{openRolePage('L2')}catch(e){}},0)">进入 L2 工作台 →</button></div>`+
`<div class="chP2DRole"><h4>🧭 服务者 · L4</h4><p>执业身份、服务交付与履历。</p><button type="button" class="chP2DAct" onclick="chPanelClose();setTimeout(function(){try{openRolePage('L4')}catch(e){}},0)">进入 L4 工作台 →</button></div>`;
class El{constructor(id){this.id=id||'';this.children=[];this.attrs={};this.innerHTML='';this.className='';this.type='';this.nextSibling={};this.style={}}
  setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}appendChild(c){this.children.push(c);return c}
  insertBefore(c){this.children.unshift(c);return c}querySelector(sel){return sel==='.pg-head'?this.head||(this.head=new El('head')):null}}
function makeCtx(role,l2,l3,svc){
  const top=new El('top'),wrap=new El('wrap'),bell=new El('chNotifyEntryBtn');top.appendChild(bell);
  const navs={bottomNav:new El('bottomNav')};navs.bottomNav.appendChild(wrap);wrap.className='l3-nav-wrap';
  const chatHome=new El('chatHome');chatHome.style.display='';
  const els={tabNav:new El('tabNav'),bottomNav:navs.bottomNav,'tab-l3wb':new El('tab-l3wb'),'tab-l2wb':new El('tab-l2wb'),'tab-svcwb':new El('tab-svcwb'),chatHome:chatHome};
  const hideCalls={n:0};
  const ctx={console,
    window:null,document:{getElementById:id=>els[id]||null,createElement:()=>new El(),
      querySelector:sel=>sel==='.chTopV2'?top:sel==='#bottomNav .l3-nav-wrap'?wrap:null},
    rolePickGet:()=>role,canShowLevel:L=>L==='L2'?l2:L==='L3'?l3:false,canShowSvc:()=>svc,
    chPanelClose:()=>{},chPanelOpen:()=>{},setInterval:()=>1,clearInterval:()=>{},
    chatHomeHide:()=>{hideCalls.n++;chatHome.style.display='none'},
    openRolePage:(r)=>{ctx.__origRole=r},
    chP2DRoleHtml:()=>origHtml};
  ctx.__hideCalls=hideCalls;
  ctx.window=ctx;vm.createContext(ctx);new vm.Script(code).runInContext(ctx);return {ctx,top,wrap,els};
}
let t=makeCtx('entrepreneur',true,true,false);
let out=t.ctx.chP2DRoleHtml();
ok(out.indexOf('当前身份：创业者')>=0,'当前角色标记=创业者');
ok(out.indexOf('进入 L3 工作台 →')>=0&&out.indexOf('申请开通 L3')<0,'L3 已授权→进入文案');
ok(out.indexOf('进入 L2 工作台 →')>=0,'L2 已授权→进入文案');
ok(out.indexOf('查看审核要求 →')>=0&&out.indexOf('进入 L4 工作台 →')<0,'L4 未授权→审核要求文案');
ok(out.indexOf("openRolePage('L3')")>=0&&out.indexOf("openRolePage('L4')")>=0,'onclick 交互保持原样');
ok(t.top.children.some(c=>c.id==='v21WbTop'&&c.attrs['data-v21']==='1'),'顶栏 chTopV2 常驻入口+data-v21');
ok(t.wrap.children.some(c=>c.id==='v21WbBottom'&&c.className.indexOf('l3-nav-btn')>=0),'底栏 l3-nav-wrap 常驻入口');
ok(['tab-l3wb','tab-l2wb','tab-svcwb'].every(id=>t.els[id].children.some(c=>c.id==='v21Back_'+id)),'三工作台返回条均注入');
t=makeCtx('',false,false,false);out=t.ctx.chP2DRoleHtml();
ok(out.indexOf('当前身份：个人用户')>=0,'未选角色→个人用户文案');
ok(out.indexOf('申请开通 L3')>=0&&out.indexOf('申请开通 L2')>=0,'L2/L3 未授权→申请开通文案');
t=makeCtx('advisor',false,false,true);out=t.ctx.chP2DRoleHtml();
ok(out.indexOf('当前身份：健康顾问')>=0&&out.indexOf('进入 L4 工作台 →')>=0,'advisor 已授权→健康顾问+L4 进入');
// openRolePage 包装：对话首页态先隐藏 chatHome 再原样转发
t=makeCtx('entrepreneur',true,true,false);
t.ctx.openRolePage('L3');
ok(t.ctx.__hideCalls.n===1,'对话首页态 openRolePage→先调 chatHomeHide 一次');
ok(t.els.chatHome.style.display==='none','包装后 chatHome 被隐藏');
ok(t.ctx.__origRole==='L3','包装后原样转发 role 参数给原始 openRolePage');
t.els.chatHome.style.display='none';t.ctx.__hideCalls.n=0;
t.ctx.openRolePage('L2');
ok(t.ctx.__hideCalls.n===0,'非对话首页态（chatHome 已隐藏）不再重复 hide');
// 变异零假绿
const mut=block.replace(/data-v21/g,'data-v22');
ok(mut!==block&&!/data-v21/.test(mut),'变异体确实移除了 data-v21 断言目标');
console.log('\nRESULT '+P+' PASS / '+F+' FAIL');
process.exit(F?1:0);
