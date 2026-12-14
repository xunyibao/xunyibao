(function(){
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
  function tick(){tries++;mkTop();mkBottom();wrapRole();backBar();if(tries>80)clearInterval(t)}
  tick();var t=setInterval(tick,150);
  try{
    var MO=window.MutationObserver||(D.defaultView&&D.defaultView.MutationObserver);
    if(MO){var mo=new MO(function(){mkTop();mkBottom()});
      ["tabNav","bottomNav"].forEach(function(id){var n=D.getElementById(id);if(n)mo.observe(n,{childList:true,subtree:true})});
      var top=D.querySelector('.chTopV2');if(top)mo.observe(top,{childList:true,subtree:true});
    }
  }catch(e){}
})();