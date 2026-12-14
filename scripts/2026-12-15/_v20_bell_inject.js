// V20 客户端通知铃铛精修：独立追加块，CRLF 保真、幂等、可剥离
const fs=require('fs'),crypto=require('crypto');
const FILE='E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html';
const CR=String.fromCharCode(13),LF=String.fromCharCode(10),NL=CR+LF;
const s=fs.readFileSync(FILE,'utf8');
if(s.indexOf('v20BellRefineBlock')>=0){console.log('ALREADY_V20');process.exit(0)}
const i=s.lastIndexOf('</body>');
if(i<0)throw new Error('NO_BODY_END');
const svg='<svg class="v20BellIco" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>';
const css=[
'<style id="v20BellCss">',
'.v20BellBtn{position:relative;display:inline-flex!important;align-items:center;justify-content:center;width:44px!important;height:44px!important;min-width:44px;min-height:44px;padding:0!important;margin:0!important;border:0!important;border-radius:12px;background:transparent;color:#33453E;cursor:pointer;box-shadow:none;transition:background .16s ease,color .16s ease,transform .12s ease;-webkit-tap-highlight-color:transparent}',
'.v20BellBtn:hover{background:#EAF4EF;color:#163A2D}',
'.v20BellBtn:active{background:#DCEBE3;transform:scale(.96)}',
'.v20BellBtn:focus-visible{outline:2px solid #1C6B4C;outline-offset:2px}',
'.v20BellIco{display:block;width:22px;height:22px;flex:0 0 auto}',
'.v20BellBadge{position:absolute;top:3px!important;right:2px!important;min-width:16px;height:16px;line-height:16px;background:#C8352B;color:#fff;border-radius:999px;font-size:10px;font-weight:700;text-align:center;padding:0 3px;box-shadow:0 0 0 2px #fff;box-sizing:border-box}',
'.v20BellSr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}',
'.topbar .actions #notifBell.v20BellBtn{margin-left:2px!important}',
'.chTopV2 #chNotifyEntryBtn.v20BellBtn{margin-left:auto!important}',
'.chPanelHd #v20PanelBell{margin-left:auto!important}',
'.chPanelHd .chPanelClose{margin-left:0!important}',
'@media(prefers-reduced-motion:reduce){.v20BellBtn{transition:none}}',
'</style>'
].join(NL);
const js=[
'<script id="v20BellRefineBlock">',
'(function(){',
'  if(window.__v20BellRefineDone)return;window.__v20BellRefineDone=true;',
'  var D=document,ICO='+JSON.stringify(svg)+',tries=0;',
'  function badgeState(id){var b=D.getElementById(id);return b?{txt:b.textContent||"0",on:b.style.display!=="none"}:{txt:"0",on:false}}',
'  function badgeHtml(id,st){return "<span id=\\""+id+"\\" class=\\"v20BellBadge\\" style=\\"display:"+(st.on?"inline-block":"none")+"\\">"+st.txt+"</span>"}',
'  function decorate(b){if(!b||b.getAttribute("data-v20-bell")==="1")return false;b.classList.add("v20BellBtn");b.setAttribute("data-v20-bell","1");b.style.cssText="position:relative;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;margin:0;border:0;border-radius:12px;background:transparent;color:#33453E;cursor:pointer;white-space:nowrap";b.setAttribute("title","站内通知");b.setAttribute("aria-label","站内通知");return true}',
'  function top(){var b=D.getElementById("notifBell");if(!b||b.querySelector(".v20BellIco"))return;var st=badgeState("notifBadge");decorate(b);b.innerHTML=ICO+badgeHtml("notifBadge",st)}',
'  function chat(){var b=D.getElementById("chNotifyEntryBtn");if(!b||b.querySelector(".v20BellIco"))return;var st=badgeState("chNotifyEntryBadge");decorate(b);b.innerHTML=ICO+"<span class=\\"v20BellSr\\">站内通知</span>"+badgeHtml("chNotifyEntryBadge",st)}',
'  function panel(){var hd=D.querySelector(".chPanelHd");if(!hd||D.getElementById("v20PanelBell"))return;var b=D.createElement("button"),cl=D.getElementById("chPanelClose");b.type="button";b.id="v20PanelBell";b.setAttribute("title","站内通知");b.setAttribute("aria-label","站内通知");b.onclick=function(){try{openNotifCenter()}catch(e){}};cl?hd.insertBefore(b,cl):hd.appendChild(b);decorate(b);b.innerHTML=ICO+badgeHtml("v20PanelBadge",{txt:"0",on:false})}',
'  function syncChat(){var b=D.getElementById("chNotifyEntryBtn"),q=D.getElementById("chNotifyEntryBadge"),src=D.getElementById("notifBadge");if(!b||!q)return;var on=!!(src&&src.style.display!=="none"&&src.textContent);q.textContent=src?src.textContent:"0";q.style.display=on?"inline-block":"none"}',
'  function syncPanel(){var b=D.getElementById("v20PanelBell"),src=D.getElementById("notifBadge");if(!b)return;var q=D.getElementById("v20PanelBadge"),on=!!(src&&src.style.display!=="none"&&src.textContent);if(!q)return;q.textContent=src?src.textContent:"0";q.style.display=on?"inline-block":"none"}',
'  function tick(){tries++;top();chat();panel();syncChat();syncPanel();if(tries>60)clearInterval(t)}',
'  tick();var t=setInterval(tick,150);',
'})();',
'</script>'
].join(NL);
const block=NL+css+NL+js+NL;
fs.writeFileSync(FILE,s.slice(0,i)+block+s.slice(i),'utf8');
const out=fs.readFileSync(FILE,'utf8');
console.log('V20_INJECTED',crypto.createHash('md5').update(out).digest('hex'),Buffer.byteLength(out),'loneLF=',(out.match(/(?<!\r)\n/g)||[]).length);
