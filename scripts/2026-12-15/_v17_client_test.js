// v17 客户端服务专区 · 专项测试（纯 vm + mock DOM，含变异零假绿）
const fs=require('fs'),vm=require('vm');
let P=0,F=0;function ok(c,n){if(c){P++;console.log('PASS '+n)}else{F++;console.log('FAIL '+n)}}
const BODY=(()=>{const b=fs.readFileSync('_v17_client_block.js','utf8');const m=b.match(/<script[^>]*>([\s\S]*)<\/script>/);return m[1]})();

function matches(e,sel){
  if(!e||!e.className)return false;
  return sel.split('.').filter(Boolean).every(c=>e.className.split(/\s+/).indexOf(c)>=0);
}
function newEl(tag,els){
  const styleObj={cssText:'',display:'',setProperty(k,v){if(k==='display')this.display=v},removeProperty(k){if(k==='display')this.display=''}};
  const e={tagName:tag||'div',_id:'',className:'',textContent:'',innerHTML:'',value:'',
    style:styleObj,children:[],attributes:{},parentNode:null,nextSibling:null,
    _listeners:{},classList:null,
    setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]},
    appendChild(c){const prev=this.children[this.children.length-1];if(prev)prev.nextSibling=c;c.nextSibling=null;this.children.push(c);c.parentNode=this;return c},
    insertBefore(c,ref){const i=ref?this.children.indexOf(ref):-1;if(i>=0){const prev=this.children[i-1];if(prev)prev.nextSibling=c;c.nextSibling=ref;this.children.splice(i,0,c)}else{const prev=this.children[this.children.length-1];if(prev)prev.nextSibling=c;c.nextSibling=null;this.children.push(c)}c.parentNode=this;return c},
    querySelector(sel){if(/^[a-z]+$/.test(sel))return this.children.filter(c=>c.tagName===sel)[0]||null;return this.children.filter(c=>matches(c,sel))[0]||null},
    querySelectorAll(sel){if(/^[a-z]+$/.test(sel))return this.children.filter(c=>c.tagName===sel);return this.children.filter(c=>matches(c,sel))},
    remove(){if(this.parentNode){const i=this.parentNode.children.indexOf(this);if(i>=0)this.parentNode.children.splice(i,1)}}};
  Object.defineProperty(e,'id',{get(){return this._id||''},set(v){this._id=v;if(v)els[v]=e}});
  Object.defineProperty(e,'firstChild',{get(){return this.children[0]||null}});
  let _html='';
  Object.defineProperty(e,'innerHTML',{get(){return _html},set(v){_html=String(v);this.children=[];
    const re=/id="([^"]+)"/g;let m;while((m=re.exec(_html))!==null){const id=m[1];const c=newEl('div',els);c.id=id;this.children.push(c);c.parentNode=this}
  }});
  e.classList={toggle(cls,on){const has=e.className.split(/\s+/).indexOf(cls)>=0;if(on&&!has)e.className=(e.className+' '+cls).trim();if(!on&&has)e.className=e.className.split(/\s+/).filter(x=>x!==cls).join(' ');return on}};
  return e;
}
function makeSb(opts){
  opts=opts||{};
  const els={};
  // 全局 chv3Mode（原函数，按 data-mode 点亮 .on、换标题、切 CH_V3_MODE）
  function origMode(mode){
    sb.CH_V3_MODE=(mode==='family')?'family':'self';
    const seg=els['chv3Seg'];
    if(seg)[].forEach.call(seg.querySelectorAll('button'),b=>{b.classList.toggle('on',b.getAttribute('data-mode')===sb.CH_V3_MODE)});
    const t=els['chv3Title'],sub=els['chv3Sub'];
    if(t)t.innerHTML=(sb.CH_V3_MODE==='family')?'想为<em>家里人</em>聊点什么？':'今天，想从<em>哪儿</em>聊起？';
    if(sub)sub.textContent=(sb.CH_V3_MODE==='family')?'先想想这位家人是谁。':'选一个入口。';
    sb._origCalls=(sb._origCalls||0)+1;
  }
  // 标题/副标题
  const title=newEl('h1',els);title.id='chv3Title';title.innerHTML='今天，想从<em>哪儿</em>聊起？';
  const sub=newEl('p',els);sub.id='chv3Sub';sub.textContent='选一个入口。';
  // 分段控件（两档）
  const bSelf=newEl('button',els);bSelf.className='on';bSelf.setAttribute('data-mode','self');bSelf.setAttribute('onclick',"chv3Mode('self')");
  const bFam=newEl('button',els);bFam.setAttribute('data-mode','family');bFam.setAttribute('onclick',"chv3Mode('family')");
  const seg=newEl('div',els);seg.id='chv3Seg';seg.appendChild(bSelf);seg.appendChild(bFam);
  // 场景卡
  const s1=newEl('button',els);s1.className='chv3Scene s1';
  const s2=newEl('button',els);s2.className='chv3Scene s2';
  const s3=newEl('button',els);s3.className='chv3Scene s3';
  const scenes=newEl('div',els);scenes.className='chv3Scenes';scenes.appendChild(s1);scenes.appendChild(s2);scenes.appendChild(s3);
  const comp=newEl('div',els);comp.className='chv3Composer';
  const stage=newEl('section',els);stage.className='chv3Stage';stage.appendChild(scenes);stage.appendChild(comp);
  const head={children:[],appendChild(c){this.children.push(c)}};
  const sb={
    document:{getElementById:id=>els[id]||null,
      querySelector:sel=>{
        if(sel==='.chv3Scenes')return opts.noScenes?null:scenes;
        if(sel==='.chv3Composer')return comp;
        return null;
      },
      createElement:t=>newEl(t,els),head:head,documentElement:head,addEventListener(){}},
    setInterval:()=>1,clearInterval(){},setTimeout:fn=>{fn();return 1},clearTimeout(){},
    Date,Math,JSON,RegExp,String,Number,Array,Object,Promise,encodeURIComponent,
    CH_V3_MODE:'self',chv3Mode:origMode,
    notifOwnerId:()=> (opts.noOwner?'':(opts.owner||'u1')),
    apiGet:opts.apiGet||(()=>Promise.resolve({notifications:opts.notifications||[]})),
    chv3Scene:tab=>{sb._scene=(sb._scene||[]).concat(tab)},
    chatHomeGo:tab=>{sb._go=(sb._go||[]).concat(tab)},
    openNotifCenter:function(){sb._notifOpened=(sb._notifOpened||0)+1},
    _els:els,_seg:seg,_scenes:scenes,_comp:comp,_stage:stage,_bSelf:bSelf,_bFam:bFam,_title:title,_sub:sub,_head:head,
    window:null
  };
  sb.window=sb;vm.createContext(sb);
  let code=BODY;if(opts.mutate)code=opts.mutate(code);
  new vm.Script(code).runInContext(sb);
  sb.__v17ServiceHubApi.apply();
  return sb;
}

console.log('# A 结构挂载');
{
  const sb=makeSb();
  ok(!!sb._els['v17SegService'],'第三档按钮已挂载');
  ok(sb._els['v17SegService'].getAttribute('data-mode')==='service','按钮 data-mode=service');
  ok(/chv3Mode\('service'\)/.test(sb._els['v17SegService'].getAttribute('onclick')),'按钮 onclick 调 chv3Mode(service)');
  ok(!!sb._els['v17ServiceHub'],'服务专区容器已挂载');
  ok(!!sb.__v17ModeWrapped,'chv3Mode 已被包装');
  ok(sb._stage.children[sb._stage.children.indexOf(sb._scenes)+1].id==='v17ServiceHub','专区插在场景卡之后');
  ok(/本周小事打卡/.test(sb._els['v17ServiceHub'].innerHTML),'专区含 P1 空槽');
  ok(/尚未开放/.test(sb._els['v17ServiceHub'].innerHTML),'专区含 P2 空槽');
}
console.log('# B 三档切换与复原（核心）');
{
  const sb=makeSb();
  sb.chv3Mode('service');
  ok(sb.CH_V3_MODE==='service','service 档 CH_V3_MODE=service');
  ok(sb._els['v17ServiceHub'].style.display==='block','service 档专区显示');
  ok(sb._scenes.style.display==='none','service 档场景卡隐藏');
  ok(sb._comp.style.display==='none','service 档输入区隐藏');
  ok(/专属服务/.test(sb._title.innerHTML),'service 档标题切换');
  ok((sb._els['v17SegService'].className.split(/\s+/).indexOf('on')>=0),'service 档第三档点亮');
  ok((sb._bSelf.className.split(/\s+/).indexOf('on')<0),'service 档「为我自己」灭灯');
  const before=sb._origCalls||0;
  sb.chv3Mode('self');
  ok(sb.CH_V3_MODE==='self','切回 self 复原');
  ok(sb._els['v17ServiceHub'].style.display==='none','切回后专区隐藏');
  ok(sb._scenes.style.display==='','切回后场景卡恢复');
  ok(sb._comp.style.display==='','切回后输入区恢复');
  ok(/今天/.test(sb._title.innerHTML),'切回后标题复原');
  ok((sb._origCalls||0)>before,'非 service 交回原函数处理复原');
  ok((sb._bSelf.className.split(/\s+/).indexOf('on')>=0),'切回后「为我自己」点亮');
}
console.log('# C 标记解析与降级');
{
  const sb=makeSb();
  const svc=sb.__v17ServiceHubApi.parseNotify({body:'⟦FHES-SVC:1⟧{"scene":"wendao","label":"2 周复查","minutes":2,"due":"2026-12-18"}\n正文',id:'n1',created_at:100});
  ok(svc&&svc.kind==='svc'&&svc.scene==='wendao','SVC 标记解析');
  ok(svc&&svc.label==='2 周复查'&&svc.minutes===2,'SVC 字段正确');
  const node=sb.__v17ServiceHubApi.parseNotify({body:'⟦FHES-NODE:1⟧{"stage":"week2","method":"微信","next":"2026-12-18T10:00","conclusion":"先调睡眠"}',created_at:200});
  ok(node&&node.kind==='node'&&node.stage==='week2','NODE 标记解析');
  ok(node&&/周四|周五|周六|周日|周一|周二|周三/.test(sb.__v17ServiceHubApi.fmtNext(node.next)),'next 格式化为中文周');
  ok(sb.__v17ServiceHubApi.parseNotify({body:'普通通知正文'})===null,'无标记降级 null');
  ok(sb.__v17ServiceHubApi.parseNotify({body:'⟦FHES-SVC:1⟧{bad json}'})===null,'非法 JSON 降级 null');
  ok(sb.__v17ServiceHubApi.parseNotify({body:'⟦FHES-SVC:9⟧{"scene":"tanwei"}'})===null,'未知版本降级 null');
  ok(sb.__v17ServiceHubApi.parseNotify({body:'⟦FHES-SVC:1⟧{"scene":"bogus"}'})===null,'非法场景降级 null');
  ok(sb.__v17ServiceHubApi.parseNotify({body:'<script>x</script> ⟦FHES-SVC:1⟧{"scene":"tanwei","label":"<b>x</b>"}'})!==null,'含 HTML 仍解析');
  const xss=sb.__v17ServiceHubApi.parseNotify({body:'⟦FHES-SVC:1⟧{"scene":"tanwei","label":"<img onerror=x>"}'});
  ok(xss&&xss.label.indexOf('<')<0,'标签字段已转义');
}
console.log('# D 渲染任务卡与时间轴');
setTimeout(()=>{
  const notes=[
    {body:'⟦FHES-SVC:1⟧{"scene":"tanwei","label":"探微复查","minutes":3}',created_at:100},
    {body:'⟦FHES-NODE:1⟧{"stage":"intro","conclusion":"已做首次沟通"}',created_at:50},
    {body:'⟦FHES-NODE:1⟧{"stage":"week2","next":"2026-12-18T10:00","conclusion":"先调睡眠"}',created_at:200}
  ];
  const sb=makeSb({notifications:notes});
  sb.chv3Mode('service');
  setTimeout(()=>{
    const taskHtml=sb._els['v17TaskList']?sb._els['v17TaskList'].innerHTML:'';
    const nodeHtml=sb._els['v17NodeList']?sb._els['v17NodeList'].innerHTML:'';
    ok(/探微复查/.test(taskHtml),'任务卡渲染标题');
    ok(/v17SvcGo\('tanwei'\)/.test(taskHtml),'任务卡按钮带正确 scene 参数');
    ok(/首次沟通/.test(nodeHtml)&&/第 2 周陪跑/.test(nodeHtml)&&/阶段复查/.test(nodeHtml),'时间轴三段齐全');
    ok(/进行中/.test(nodeHtml),'week2 有 next → 进行中');
    ok(/先调睡眠/.test(nodeHtml),'时间轴显示顾问结论');
    ok(/待开始/.test(nodeHtml),'无数据段落标待开始');
    // 跳转参数真调 chv3Scene
    sb.v17SvcGo('wendao');
    ok((sb._scene||[]).indexOf('wendao')>=0,'v17SvcGo 调 chv3Scene(wendao)');

    console.log('# E 幂等');
    const sb2=makeSb();
    sb2.__v17ServiceHubApi.apply();sb2.__v17ServiceHubApi.apply();
    ok(Object.keys(sb2._els).filter(k=>k==='v17SegService').length===1,'第三档按钮不重复');
    ok(Object.keys(sb2._els).filter(k=>k==='v17ServiceHub').length===1,'专区不重复');
    ok(sb2._head.children.filter(c=>c.id==='v17HubCss').length===1,'CSS 不重复');
    const wrappedRef=sb2.chv3Mode;
    sb2.__v17ServiceHubApi.wrapMode();sb2.__v17ServiceHubApi.wrapMode();
    ok(sb2.chv3Mode===wrappedRef,'包装不重复套娃');

    console.log('# F 兼容与无数据');
    const sb3=makeSb({noOwner:true,notifications:[]});
    sb3.chv3Mode('service');
    setTimeout(()=>{
      ok(/顾问暂未安排任务/.test(sb3._els['v17TaskList'].innerHTML),'无任务空态');
      ok(/顾问尚未安排陪跑服务/.test(sb3._els['v17NodeList'].innerHTML),'无节点空态');
      ok(!!makeSb({noScenes:true}),'无场景卡时不报错');
      // 通知中心增强
      const sb4=makeSb();
      sb4._els['notifList']=newEl('div',sb4._els);
      sb4._els['notifList'].innerHTML='前缀 ⟦FHES-SVC:1⟧{"scene":"tanwei"} 正文';
      sb4.__v17ServiceHubApi.decorateNotifList(sb4._els['notifList']);
      ok(sb4._els['notifList'].innerHTML.indexOf('FHES-SVC')<0,'通知中心标记行被折叠');

      console.log('# G 变异零假绿');
      const m1=makeSb({mutate:c=>c.replace("try{window.CH_V3_MODE='service'}catch(e){}","")});
      m1.chv3Mode('service');
      ok(m1.CH_V3_MODE!=='service','变异1 mode 断言被打破');
      const m2=makeSb({mutate:c=>c.replace("setDisp(comp,'none');","")});
      m2.chv3Mode('service');
      ok(m2._comp.style.display!=='none','变异2 输入区隐藏断言被打破');
      const m3=makeSb({mutate:c=>c.replace("var scene=SCENES[o.scene]?o.scene:'';","var scene=o.scene||'';")});
      ok(m3.__v17ServiceHubApi.parseNotify({body:'⟦FHES-SVC:1⟧{"scene":"bogus"}'})!==null,'变异3 场景白名单断言被打破');

      console.log('\n==== RESULT pass='+P+' fail='+F+' ====');
      process.exit(F?1:0);
    },30);
  },30);
},10);
