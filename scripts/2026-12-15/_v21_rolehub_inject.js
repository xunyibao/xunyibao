// V21 客户端角色工作台承载：独立追加块，CRLF 保真、幂等、可剥离
// 真实落点：顶栏 .chTopV2（铃铛旁）+ 底栏 .l3-nav-wrap（对抗 l3NavRender 重建）
// 角色中枢卡片升级 + 工作台返回条
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const CR=String.fromCharCode(13),LF=String.fromCharCode(10),NL=CR+LF;
const s=fs.readFileSync(FILE,'utf8');
if(s.indexOf('v21RoleHubBlock')>=0){console.log('ALREADY_V21');process.exit(0)}
const i=s.lastIndexOf('</body>');
if(i<0)throw new Error('NO_BODY_END');

const cssText=`<style id="v21RoleHubCss">
.v21WbTop{position:relative;display:inline-flex!important;align-items:center;justify-content:center;width:44px!important;height:44px!important;min-width:44px;min-height:44px;padding:0!important;margin:0!important;border:0!important;border-radius:12px;background:transparent;color:#33453E;cursor:pointer;transition:background .16s ease,color .16s ease,transform .12s ease;-webkit-tap-highlight-color:transparent}
.v21WbTop:hover{background:#EAF4EF;color:#163A2D}
.v21WbTop:active{background:#DCEBE3;transform:scale(.96)}
.v21WbTop:focus-visible{outline:2px solid #1C6B4C;outline-offset:2px}
.v21WbIcon{display:block;width:20px;height:20px;flex:0 0 auto;stroke-width:1.7}
.v21WbSr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.v21WbBottom{color:var(--text-light)}
.v21WbBottom .v21WbIcon{stroke-width:1.7}
.v21RoleNow{font-size:12px;color:#0E7C71;background:#EAF4EF;border:1px solid #CDE7DB;border-radius:8px;padding:7px 10px;margin-bottom:12px;line-height:1.6}
.v21WbBack{display:flex;align-items:center;gap:6px;margin:0 0 12px;padding:9px 12px;min-height:44px;border:1px solid #d5e3d9;background:#f7faf7;color:#1c6b4c;border-radius:10px;font-size:13px;cursor:pointer;box-sizing:border-box}
.v21WbBack:hover{border-color:#1c6b4c;background:#eef8f1}
.v21WbBack:active{background:#dcebe3}
.v21WbBack:focus-visible{outline:2px solid #1c6b4c;outline-offset:2px}
@media(prefers-reduced-motion:reduce){.v21WbTop{transition:none}}
</style>`;

const jsBody=`(function(){
  if(window.__v21RoleHubDone)return;window.__v21RoleHubDone=true;
  var D=document,tries=0;
  var WBICO='<svg class="v21WbIcon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
  var OPEN="try{chPanelClose()}catch(e){};try{chPanelOpen('role')}catch(e){}";
  function mkTop(){
    var top=D.querySelector('.chTopV2');if(!top||D.getElementById('v21WbTop'))return;
    var bell=D.getElementById('chNotifyEntryBtn');
    var b=D.createElement('button');b.type='button';b.id='v21WbTop';
    b.className='v21WbTop';b.setAttribute('title','角色工作台');b.setAttribute('aria-label','角色工作台');b.setAttribute('data-v21','1');
    b.setAttribute('onclick',OPEN);
    b.innerHTML=WBICO+'<span class="v21WbSr">工作台</span>';
    bell?top.insertBefore(b,bell):top.appendChild(b);
  }
  function mkBottom(){
    var wrap=D.querySelector('#bottomNav .l3-nav-wrap');if(!wrap||D.getElementById('v21WbBottom'))return;
    var b=D.createElement('button');b.type='button';b.id='v21WbBottom';
    b.className='l3-nav-btn v21WbBottom';b.setAttribute('title','角色工作台');b.setAttribute('aria-label','角色工作台');b.setAttribute('data-v21','1');
    b.setAttribute('onclick',OPEN);
    b.innerHTML=WBICO+'<span>工作台</span>';
    wrap.appendChild(b);
  }
  function wrapRole(){
    if(window.__v21RoleWrapped)return;
    if(typeof window.chP2DRoleHtml!=="function")return;
    window.__v21RoleWrapped=true;
    var orig=window.chP2DRoleHtml;
    window.chP2DRoleHtml=function(){
      var h="";try{h=orig()||""}catch(e){}
      if(!h)return h;
      var role="";try{role=rolePickGet()||""}catch(e){}
      var LBL={family:"家庭主理人",entrepreneur:"创业者",advisor:"健康顾问"};
      var now=LBL[role]?("当前身份："+LBL[role]+" · 可在下方进入对应工作台"):"当前身份：个人用户 · 可在下方申请开通角色工作台";
      h=h.replace(/(<div class="chP2DNote">[\\s\\S]*?<\\/div>)/, "$1<div class=\\"v21RoleNow\\">"+now+"</div>");
      function okL(L){try{return "L4"===L?!!(typeof canShowSvc==="function"&&canShowSvc()):!!(typeof canShowLevel==="function"&&canShowLevel(L))}catch(e){return false}}
      h=h.replace(">进入 L3 工作台 →</button>", ">"+(okL("L3")?"进入 L3 工作台 →":"申请开通 L3 →")+"</button>");
      h=h.replace(">进入 L2 工作台 →</button>", ">"+(okL("L2")?"进入 L2 工作台 →":"申请开通 L2 →")+"</button>");
      h=h.replace(">进入 L4 工作台 →</button>", ">"+(okL("L4")?"进入 L4 工作台 →":"查看审核要求 →")+"</button>");
      return h;
    };
  }
  function wrapOpenRole(){
    if(window.__v21RolePageWrapped)return;
    if(typeof window.openRolePage!=="function")return;
    window.__v21RolePageWrapped=true;
    var orig=window.openRolePage;
    window.openRolePage=function(){
      try{var h=D.getElementById("chatHome");if(h&&h.style.display!=="none"&&"function"===typeof chatHomeHide)chatHomeHide()}catch(e){}
      return orig.apply(this,arguments);
    };
  }
  function backBar(){
    [["tab-l3wb","l3wbBox"],["tab-l2wb","l2wbBox"],["tab-svcwb","svcwbBox"]].forEach(function(p){
      var pane=D.getElementById(p[0]);if(!pane||D.getElementById("v21Back_"+p[0]))return;
      var b=D.createElement("button");b.type="button";b.id="v21Back_"+p[0];b.className="v21WbBack";
      b.setAttribute("onclick",OPEN);
      b.innerHTML="‹ 返回角色工作台";
      var head=pane.querySelector(".pg-head");
      if(head&&head.nextSibling)pane.insertBefore(b,head.nextSibling);else pane.insertBefore(b,pane.firstChild);
    });
  }
  function tick(){tries++;mkTop();mkBottom();wrapRole();wrapOpenRole();backBar();if(tries>80)clearInterval(t)}
  tick();var t=setInterval(tick,150);
  try{
    var MO=window.MutationObserver||(D.defaultView&&D.defaultView.MutationObserver);
    if(MO){var mo=new MO(function(){mkTop();mkBottom()});
      ["tabNav","bottomNav"].forEach(function(id){var n=D.getElementById(id);if(n)mo.observe(n,{childList:true,subtree:true})});
      var top=D.querySelector('.chTopV2');if(top)mo.observe(top,{childList:true,subtree:true});
    }
  }catch(e){}
})();`;

const js=['<script id="v21RoleHubBlock">'].concat(jsBody.split(LF)).concat(['</script>']);
const block=NL+cssText.split(LF).join(NL)+NL+js.join(NL)+NL;
fs.writeFileSync(FILE,s.slice(0,i)+block+s.slice(i),'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('V21_INJECTED',crypto.createHash('md5').update(Buffer.from(out)).digest('hex'),Buffer.byteLength(out,'utf8'),'loneLF=',(out.match(/(?<!\r)\n/g)||[]).length);
