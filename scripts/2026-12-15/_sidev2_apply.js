/* FHES 客户端侧栏全流程重构 注入脚本
 * 策略：追加独立覆盖块 chSideV2FlowScript（与项目 chNavMineScript 覆盖惯例一致）
 * 原文件既有字节零改动；只在最后一个 </body> 前插入新 script 块
 * 覆盖目标：侧栏 chSvScroll 内容、chV2Tasks/chV2TaskDone、更多抽屉补面板入口行
 * 不变量：引擎块/判据/34项种子/演示块/工具字段/顾问端 全部不动
 */
const fs = require('fs');

const CLI = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const BASE_MD5_EXPECT = null; // 由 shell 前置校验

function crlf(s){ return s.replace(/\r?\n/g, '\r\n'); }

// 注入块：纯 ES5，IIFE 包裹，运行时重绑全局函数
const BLOCK = `
<script id="chSideV2FlowScript">
/* === FHES 侧栏全流程SOP V1.0 === */
(function(){
  var D=document;
  var SOP=[
    {k:'profile', n:'个人建档', sub:'完善基础信息', act:'chPanelOpen("family")', tag:'必走'},
    {k:'family',  n:'家庭档案', sub:'维护家庭结构', act:'chPanelOpen("family",{title:"家庭档案"})', tag:'必走'},
    {k:'assess',  n:'34 项快测', sub:'约 3 分钟看清当下状态', act:'chatHomeTest()', tag:'必走'},
    {k:'tanwei',  n:'探微测评', sub:'生成五层 / 六维数据', act:"chatHomeGo('tanwei')", tag:'必走'},
    {k:'wendao',  n:'问道', sub:'适配改善 · 可选深化', act:"chatHomeGo('wendao')", tag:'可选'},
    {k:'weiyisheng', n:'微壹生', sub:'精报告 · 可选深化', act:"chatHomeGo('weiyisheng')", tag:'可选'},
    {k:'report',  n:'我的报告', sub:'查看顾问报告', act:'chPanelOpen("reports")', tag:'交付'},
    {k:'audit',   n:'顾问审核', sub:'审核意见与跟进', act:'chPanelOpen("mine")', tag:'交付'}
  ];
  function done(k){
    try{
      if('profile'===k){var u='function'==typeof curUser?curUser():null;return !(!u||!(u.name||u.birth||u.gender));}
      if('family'===k)return 'done'===('function'==typeof onboardState?onboardState():{}).step;
      if('assess'===k){var a='function'==typeof memberAssessment?memberAssessment('me'):null;return !!(a&&a.abnormal&&a.abnormal.length);}
      if('tanwei'===k)return !('function'==typeof memberTanwei&&!memberTanwei('me'));
    }catch(e){}
    return false;
  }
  function esc(x){return 'function'==typeof chV2Esc?chV2Esc(x):String(null==x?'':x);}

  // 重写侧栏主滚动区为八步 SOP 主线（保留能量场得分/最近对话）
  function rebuildNav(){
    var sc=D.getElementById('chSvScroll');
    if(!sc)return false;
    var h='';
    h+='<div class="chSvG">客户全流程 · 以 FHES 模型为准</div>';
    h+='<div class="chSvProg"><span id="chSvProgNum">0 / 4 已完成</span><span class="chSvTrack"><i id="chSvProgBar"></i></span></div>';
    h+='<div id="chSvTasks"></div>';
    h+='<div class="chSvDemoNote">按 FHES 模型流程推进；「可选」深化项按需进行，不强制；未测项明确提示，不推算、不补齐、不编造。</div>';
    h+='<div class="chSvG">能量场得分</div>';
    h+='<div class="chSvScores" id="chSvScores"></div>';
    h+='<div class="chSvG">最近对话</div>';
    h+='<div class="chSvItem" id="chSvRecent">暂无最近对话</div>';
    sc.innerHTML=h;
    return true;
  }

  // 覆盖任务渲染：SOP 八步（必走4 + 可选2 + 交付2），进度按必走4步计
  window.chV2Tasks=function(){
    var doneN=0,h='',i;
    for(i=0;i<SOP.length;i++){
      var s=SOP[i],isDone='必走'===s.tag?done(s.k):false;
      if(isDone)doneN++;
      var cls=isDone?'done':('必走'===s.tag?'':'optional');
      var icon=isDone?'✓':('必走'===s.tag?'○':'◌');
      var tx=isDone?'已完':('必走'===s.tag?'去做':'进入');
      var tagColor='可选'===s.tag?'#B6823A':('交付'===s.tag?'#2E7D5B':'#7A8B82');
      h+='<button type="button" class="chSvTask" onclick="'+s.act+'">';
      h+='<span class="chSvTst '+cls+'">'+icon+'</span>';
      h+='<span class="chSvTb"><b>'+esc(s.n)+'</b><em>'+esc(s.sub)+'</em></span>';
      h+='<span class="chSvTx" style="color:'+tagColor+'">'+tx+'</span>';
      h+='</button>';
    }
    var host=D.getElementById('chSvTasks');host&&(host.innerHTML=h);
    var num=D.getElementById('chSvProgNum');num&&(num.textContent=doneN+' / 4 必走已完成');
    var bar=D.getElementById('chSvProgBar');bar&&(bar.style.width=(25*doneN)+'%');
  };

  // 更多抽屉补一行"工具与面板"入口（原场景入口全部保留；面板功能不删，入口归一）
  function addMorePanelRow(){
    var mp=D.getElementById('chMorePanel');
    if(!mp||mp.querySelector('[data-sop-tools]'))return;
    var wrap=D.createElement('div');
    wrap.setAttribute('data-sop-tools','1');
    wrap.style.cssText='border-top:1px solid var(--g1line,#D8E8E3);margin-top:6px;padding-top:6px';
    var labs='<div style="font-size:11px;color:#7A8B82;padding:2px 10px">工具与面板</div>';
    var kinds=[['reports','报告'],['meeting','会务'],['checkin','打卡'],['services','服务'],['energy','能量站'],['role','角色'],['family','家庭'],['mine','我的']];
    var row='';
    for(var i=0;i<kinds.length;i++){
      row+='<button type="button" onclick="chPanelOpen(\\''+kinds[i][0]+'\\')">'+kinds[i][1]+'</button>';
    }
    wrap.innerHTML=labs+row;
    mp.appendChild(wrap);
  }

  function boot(){
    if(rebuildNav()){
      try{window.chV2Tasks();}catch(e){}
      try{addMorePanelRow();}catch(e){}
      // 若能量场得分/最近对话在别处有渲染函数，尝试补调
      try{'function'==typeof chV2Scores&&chV2Scores();}catch(e){}
      try{'function'==typeof chV2Recent&&chV2Recent();}catch(e){}
    }
  }
  if('loading'===D.readyState)D.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
/* === END FHES 侧栏全流程SOP V1.0 === */
</script>
`;

let h = fs.readFileSync(CLI, 'utf8');

// 前置校验
const before = { len: h.length, blocks: (h.match(/<script/g)||[]).length };
if (h.indexOf('id="chSideV2FlowScript"') >= 0) throw new Error('已注入过，拒绝重复');
// 锚定最后一个 </body>
const lastBody = h.lastIndexOf('</body>');
if (lastBody < 0) throw new Error('</body> not found');

// 校验注入块自身可被 JS 解析（精确切掉 script 标签）
const _open = BLOCK.indexOf('>'); // 第一个 '>' 即 <script ...> 结尾
const _close = BLOCK.lastIndexOf('</script>');
const jsOnly = BLOCK.slice(_open+1, _close);
new (require('vm').Script)(jsOnly); // 语法检查，失败抛错

// 统一写入：CRLF 规范化注入块，去掉模板首尾空行，插到最后一个 </body> 前
const normalized = crlf(BLOCK).replace(/^\r\n+/,'').replace(/\r\n+$/,'');
const inject = normalized + '\r\n';
const out = h.slice(0, lastBody) + inject + h.slice(lastBody);

// 写入前再校验：原内容逐字保留（去掉注入块后应还原）
const restored = out.slice(0,lastBody) + out.slice(lastBody + inject.length);
if (restored !== h) throw new Error('原内容未逐字保留，终止');

fs.writeFileSync(CLI, out, 'utf8');
console.log('SIDEV2 APPLIED');
console.log('before len=', before.len, 'after len=', out.length, 'delta=', out.length-before.len);
console.log('script blocks before=', before.blocks, 'after=', (out.match(/<script/g)||[]).length);
