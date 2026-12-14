// V22 客户端服务引导 P0：独立追加块，CRLF 保真、幂等、可剥离
// 真源：_publish_relay_oldcloud_export/index.html；不改原函数体，不碰模型/支付/relay
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const CR=String.fromCharCode(13),LF=String.fromCharCode(10),NL=CR+LF;
const s=fs.readFileSync(FILE,'utf8');
if(s.indexOf('v22ClientGuideBlock')>=0){console.log('ALREADY_V22_CLIENT');process.exit(0)}
const i=s.lastIndexOf('</body>');
if(i<0)throw new Error('NO_BODY_END');

const cssText=`<style id="v22ClientGuideCss">
.v22ReportNext{margin:0 0 14px;border:1px solid #D8E8E3;border-radius:12px;background:#F8FBF9;padding:12px 14px}
.v22H{font-size:14px;font-weight:600;color:#0F766E;margin-bottom:6px}
.v22Note{font-size:11px;color:#7A8B82;line-height:1.5;margin-bottom:8px}
.v22Row{display:flex;flex-wrap:wrap;gap:6px}
.v22Btn{display:inline-block;min-height:44px;line-height:44px;padding:0 16px;border:0;border-radius:10px;background:#0E7C71;color:#fff;font-size:13px;font-weight:600;cursor:pointer;margin:6px 6px 0 0}
.v22Btn.sec{background:#fff;color:#0E7C71;border:1px solid #CDE7DB}
.v22SlotT{font-size:13px;font-weight:600;color:#16332C}
.v22SlotS{font-size:11px;color:#7A8B82;margin:4px 0 2px;line-height:1.5}
@media(max-width:560px){.v22ReportNext{padding:10px}.v22Btn{width:100%;text-align:center;margin:6px 0 0}}
</style>`;

const jsBody=`(function(){
  if(window.__v22ClientGuideDone)return;window.__v22ClientGuideDone=true;
  var D=document,tries=0;
  function call(fn,args){try{if(typeof window[fn]==='function')return window[fn].apply(window,args||[])}catch(e){}return null}
  function closePanel(){call('chPanelClose',[])}
  function openPanel(k){closePanel();call('chPanelOpen',[k])}
  window.fhSvcGo=function(action,id){
    switch(action){
      case 'assess':
        if(id==='family'){call('chv3Mode',['family'])}
        else{call('chv3Scene',[id||'tanwei'])}
        break;
      case 'report': openPanel('reports'); break;
      case 'sku': openPanel('energy'); break;
      case 'plan': openPanel('energy'); break;
      case 'checkin': closePanel();call('openCheckinSummary',[]); break;
      case 'practice': openPanel('energy'); break;
      case 'reeval': openPanel('reports'); break;
      case 'advisor': closePanel();call('openNotifCenter',[]); break;
      case 'safety': openPanel('reports');setTimeout(function(){call('chRptSwitch',['anomaly'])},80); break;
      case 'family': openPanel('family'); break;
      default: break;
    }
    return true;
  };
  function slotButtons(){
    var hub=D.getElementById('v17ServiceHub');if(!hub)return;
    var slots=hub.querySelectorAll('.v17Slot');
    if(slots.length>0&&!D.getElementById('v22Slot1')){
      slots[0].innerHTML='<div class="v22SlotT">本周小事打卡</div><div class="v22SlotS">顾问未安排时保持空态，不显示假进度。</div><button type="button" id="v22Slot1" class="v22Btn" onclick="fhSvcGo(\\'checkin\\')" data-v22="slot1">去打卡</button>';
    }
    if(slots.length>1&&!D.getElementById('v22Slot2')){
      slots[1].innerHTML='<div class="v22SlotT">安全提示 / 关怀</div><div class="v22SlotS">需要人工跟进时，从这里联系顾问。</div><button type="button" id="v22Slot2" class="v22Btn sec" onclick="fhSvcGo(\\'advisor\\')" data-v22="slot2">请顾问跟进</button>';
    }
    if(slots.length>2&&!D.getElementById('v22Slot3')){
      slots[2].innerHTML='<div class="v22SlotT">复评与趋势</div><div class="v22SlotS">到 14 / 30 / 60 天节点时看变化。</div><button type="button" id="v22Slot3" class="v22Btn sec" onclick="fhSvcGo(\\'reeval\\')" data-v22="slot3">去看变化</button>';
    }
  }
  function nodeEmptyBtn(){
    var box=D.getElementById('v17NodeList');if(!box||D.getElementById('v22NodeBtn'))return;
    if(box.innerHTML.indexOf('顾问尚未安排陪跑服务')>=0){
      var b=D.createElement('button');b.type='button';b.id='v22NodeBtn';b.className='v22Btn sec';
      b.setAttribute('onclick',"fhSvcGo('advisor')");b.setAttribute('data-v22','node');
      b.textContent='请顾问跟进';box.appendChild(b);
    }
  }
  function wrapPanel(){
    if(window.__v22PanelWrapped)return;
    if(typeof window.chPanelOpen!=='function')return;
    window.__v22PanelWrapped=true;
    var orig=window.chPanelOpen;
    window.chPanelOpen=function(kind){
      var r=orig.apply(this,arguments);
      try{if(kind==='reports')setTimeout(reportCard,0)}catch(e){}
      return r;
    };
  }
  function reportCard(){
    var body=D.getElementById('chPanelBody');if(!body||D.getElementById('v22ReportNext'))return;
    var h='<div id="v22ReportNext" class="v22ReportNext" data-v22="report">'
      +'<div class="v22H">下一步 · 从异常到改善</div>'
      +'<div class="v22Note">指标以报告原文为准；这里只给下一步动作，不显示虚构数值。</div>'
      +'<div class="v22Row">'
      +'<button type="button" class="v22Btn" onclick="fhSvcGo(\\'sku\\',\\'body_signal\\')" data-v22="report-explain">找原因 · 解读报告</button>'
      +'<button type="button" class="v22Btn sec" onclick="fhSvcGo(\\'sku\\',\\'adult_consult\\')" data-v22="report-consult">请顾问精读</button>'
      +'<button type="button" class="v22Btn sec" onclick="fhSvcGo(\\'plan\\')" data-v22="report-plan">匹配改善方案</button>'
      +'<button type="button" class="v22Btn sec" onclick="fhSvcGo(\\'reeval\\')" data-v22="report-reeval">复评与趋势</button>'
      +'</div></div>';
    body.insertAdjacentHTML('afterbegin',h);
  }
  function tick(){tries++;slotButtons();nodeEmptyBtn();if(tries>80)clearInterval(t)}
  tick();var t=setInterval(tick,150);
  wrapPanel();
  try{
    var MO=window.MutationObserver||(D.defaultView&&D.defaultView.MutationObserver);
    if(MO){var mo=new MO(function(){slotButtons();nodeEmptyBtn()});
      var hub=D.getElementById('v17ServiceHub');if(hub)mo.observe(hub,{childList:true,subtree:true});}
  }catch(e){}
  window.__v22ClientGuideApi={go:window.fhSvcGo,slotButtons:slotButtons,nodeEmptyBtn:nodeEmptyBtn,reportCard:reportCard};
})();`;

const js=['<script id="v22ClientGuideBlock">'].concat(jsBody.split(LF)).concat(['</script>']);
const block=NL+cssText.split(LF).join(NL)+NL+js.join(NL)+NL;
fs.writeFileSync(FILE,s.slice(0,i)+block+s.slice(i),'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('V22_CLIENT_INJECTED',crypto.createHash('md5').update(Buffer.from(out)).digest('hex'),Buffer.byteLength(out,'utf8'),'loneLF=',(out.match(/(?<!\r)\n/g)||[]).length);
