# -*- coding: utf-8 -*-
"""五层 / 六维两份独立报告 + 三档门槛 + 家道六维雷达移位（字节级定点替换）"""
P = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_oldcloud_export\index.html'
b = open(P, 'rb').read()


def rep(old, new, cnt=1):
    global b
    ob, nb = old.encode('utf-8'), new.encode('utf-8')
    got = b.count(ob)
    assert got == cnt, 'anchor count %d != %d for %r' % (got, cnt, old[:90])
    b = b.replace(ob, nb)


BLOCK = r'''<script id="fhesFiveSixReportBlock">
/* __FHES_FS_REPORT_V1__ 五层 / 六维两份独立报告 · 三档门槛 · 不推断不补值 */
(function(){
  function E(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function assess(){try{return typeof memberAssessment==='function'?memberAssessment('me'):null}catch(e){return null}}
  function ansCount(a){if(!a)return 0;var r=a.results;if(!r)return 0;if(Array.isArray(r))return r.length;if(typeof r==='object')return Object.keys(r).length;return 0}
  function chainTop(sid){try{var c=typeof causeChainOf==='function'?causeChainOf(sid):null;return c&&c.path&&c.path[0]||''}catch(e){return ''}}
  function hits34(kind){
    var a=assess(),n=ansCount(a),seen={},hits=[];
    if(a&&Array.isArray(a.abnormal))a.abnormal.forEach(function(it){
      var sid=it&&it.id||'';if(!sid)return;
      var k=kind==='five'?((typeof CH_AWARE==='object'&&CH_AWARE[sid])||''):((typeof CH_SUP==='object'&&CH_SUP[chainTop(sid)])||'');
      if(k&&!seen[k]){seen[k]=1;hits.push(k)}
    });
    return {n:n,hits:hits};
  }
  function gateLast(){try{if(typeof gateHistory!=='function'||typeof famData!=='function')return null;var f=famData(),h=gateHistory(f&&f.id||'');return h&&h.length?h[h.length-1]:null}catch(e){return null}}
  function radar(vals,names,missing,partial){
    var n=names.length,cx=140,cy=112,R=72,grid='',pts=[],labels='',i,a;
    for(var f=25;f<=100;f+=25){var r=R*f/100,ring=[];for(i=0;i<n;i++){a=-Math.PI/2+i*2*Math.PI/n;ring.push((cx+r*Math.cos(a)).toFixed(1)+','+(cy+r*Math.sin(a)).toFixed(1))}grid+='<polygon points="'+ring.join(' ')+'" fill="none" stroke="#E2E8F0" stroke-width="1"/>'}
    for(i=0;i<n;i++){a=-Math.PI/2+i*2*Math.PI/n;grid+='<line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+R*Math.cos(a)).toFixed(1)+'" y2="'+(cy+R*Math.sin(a)).toFixed(1)+'" stroke="#E2E8F0" stroke-width="1"/>'}
    for(i=0;i<n;i++){
      a=-Math.PI/2+i*2*Math.PI/n;
      var v=partial?(missing[i]?0:55):(Math.max(0,Math.min(100,Number(vals[i])||0)))/100;
      pts.push((cx+R*v*Math.cos(a)).toFixed(1)+','+(cy+R*v*Math.sin(a)).toFixed(1));
      var lx=cx+(R+18)*Math.cos(a),ly=cy+(R+18)*Math.sin(a);
      labels+='<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="middle" dominant-baseline="middle" font-size="11" fill="'+(missing[i]?'#B6C4BE':'#64748B')+'">'+E(names[i])+(missing[i]?' · 待补':'')+'</text>';
    }
    return '<svg viewBox="0 0 280 232" role="img" aria-label="证据雷达" style="width:100%;max-width:300px;height:auto;display:block;margin:0 auto">'+grid+'<polygon points="'+pts.join(' ')+'" fill="'+(partial?'rgba(148,163,184,0.12)':'rgba(31,122,92,0.18)')+'" stroke="'+(partial?'#94A3B8':'#1F7A5C')+'" stroke-width="2"/>'+labels+'</svg>';
  }
  function gateNote(){var g=gateLast();if(!g||!g.dims)return '';return '<div class="ch-brief-sub">家道六维参考：'+Object.keys(g.dims).map(function(k){return E(k)+' '+E(g.dims[k])}).join(' / ')+'（非本体系实测，不用于完整分析）。</div>'}
  function prepare(kind){
    var names=kind==='five'?['体','觉','行','社','环']:['时','气','形','神','场','空'],vals=[],missing=[],mode='none',source='',weak=[],tags=[];
    if(kind==='five'){
      var ls=null;try{if(typeof layerScore==='function')ls=layerScore('me')}catch(e){}
      if(ls&&ls.scores){var keys=['body','sense','action','social','balance'];vals=keys.map(function(k){return Math.round(Number(ls.scores[k]||0)/(k==='balance'?30:15)*100)});mode='measured';source='六根体感实测';var mm={body:'体',sense:'觉',action:'行',social:'社',balance:'环'};(ls.imbalanced||[]).forEach(function(k){weak.push(mm[k]||k)})}
    }else{
      var tw=null;try{if(typeof memberTanwei==='function')tw=memberTanwei('me')}catch(e){}
      var idx=tw&&tw.indices&&tw.indices.length?tw.indices:null;
      if(idx){vals=names.map(function(_,i){return Math.round(Number((idx[i]&&idx[i].score)||0))});mode='measured';source='探微六指数实测';var ps=vals.map(function(v,i){return {n:names[i],v:v}}).sort(function(x,y){return x.v-y.v});weak=ps.slice(0,2).map(function(x){return x.n})}
    }
    if(mode==='none'){
      var o=hits34(kind);
      if(o.n>=3&&o.hits.length>=1){mode='partial';source='34 项部分作答（'+o.n+' 项）· 定稿标签映射';tags=o.hits;names.forEach(function(nm,i){var hit=o.hits.indexOf(nm)>=0||o.hits.indexOf(nm+'层')>=0;vals.push(hit?55:0);missing.push(!hit)})}
    }
    if(mode==='none'){
      var g=gateLast();
      if(g&&g.dims){mode='reference';source='家道六维映射参考（非本体系实测）';var gk=['shi','qi','xing','shen','chang','kong'];vals=kind==='six'?gk.map(function(k){return Number(g.dims[k]||0)}):[0,0,0,0,0];missing=kind==='six'?vals.map(function(v){return !v}):[true,true,true,true,true]}
    }
    return {names:names,vals:vals,missing:missing,mode:mode,source:source,weak:weak,tags:tags};
  }
  var GATE='<div class="ch-brief-sub">出图条件：① 完成六根体感 / 探微测评 → 实测雷达与分析；② 34 项已作答 ≥3 项且 ≥1 项达证据门槛 → 部分证据轴（灰轴待补，填充不代表分值）；③ 仅有家道六维 → 参考映射，明示非本体系实测；④ 无数据 → 仅显示本说明与下方入口。未做的项目不推断；非诊断。</div>';
  function links(kind){return '<div class="ch-brief-acts"><button type="button" class="ch-jump" onclick="chatHomeMe()">去'+(kind==='five'?'六根体感 / 探微':'探微测评')+' →</button><button type="button" class="ch-jump" onclick="chatHomeTest()">去做 34 项 →</button><button type="button" class="ch-jump" onclick="chatHomeJump()">查看完整报告 →</button><button type="button" class="ch-close" onclick="chPanelClose()">收起</button></div>'}
  function report(kind){
    var d=prepare(kind),title=kind==='five'?'五层能量场 · 独立报告':'六维本源 · 独立报告';
    var h='<div style="font-size:16px;font-weight:700;color:#1F7A5C;margin-bottom:6px">'+title+'</div>';
    h+='<div class="ch-brief-sub">'+(d.mode==='none'?'当前未读到可出图的真实数据。':'数据来源：'+E(d.source))+' · 非诊断，以完整报告为准。</div>';
    h+=GATE;
    if(d.mode==='measured'){
      h+='<div style="margin:6px 0">'+radar(d.vals,d.names,d.missing,false)+'</div>';
      h+='<div class="ch-brief-body">相对需要留意：<b>'+(d.weak.length?d.weak.map(E).join('、'):'暂无明显偏向')+'</b>。可优先做小幅、可控的调整并观察变化。</div>';
    }else if(d.mode==='partial'){
      h+='<div style="margin:6px 0">'+radar(d.vals,d.names,d.missing,true)+'</div>';
      h+='<div class="ch-brief-body">已观察到：'+d.tags.map(E).join('、')+'。灰轴为待补，图上填充仅表示有证据、<b>不代表分值高低</b>；本档不出完整分析。</div>';
    }else if(d.mode==='reference'){
      h+='<div style="margin:6px 0">'+radar(d.vals,d.names,d.missing,false)+'</div>';
      h+='<div class="ch-brief-body">当前仅有家道六维数据，下面按维度名作参考映射，<b>不是探微六指数 / 六根体感实测</b>，不用于完整分析。</div>'+gateNote();
    }else{
      h+='<div class="ch-empty">完成下列任一测评后，这里会出图与分析；在此之前不推断、不补值。</div>';
    }
    h+=links(kind);return h;
  }
  window.chFiveReportHtml=function(){return report('five')};window.chSixReportHtml=function(){return report('six')};
  if(typeof chPanelMount==='function'){
    chPanelMount('fiveLayer',{title:'五层能量场报告',render:function(){return report('five')}});
    chPanelMount('sixRoot',{title:'六维本源报告',render:function(){return report('six')}});
  }
})();
</script>'''.replace('\n', '\r\n')

# 1) 在家庭能量场块后追加两份独立报告脚本块
anchor = "chPanelMount('familyField',{title:'家庭能量场',render:function(){setTimeout(paint,0);return html()}});\r\n})();\r\n</script>"
rep(anchor, anchor + '\r\n' + BLOCK)

# 2) 服务专区两行「如何获得」分别跳两份报告
btn_old = '<button type="button" class="chSvLink" onclick="chatHomeBrief()">如何获得 →</button>'
parts = b.decode('utf-8').split(btn_old)
assert len(parts) == 3, 'expect 2 buttons, got %d' % (len(parts) - 1)
b = (
    parts[0] + "<button type=\"button\" class=\"chSvLink\" onclick=\"chPanelOpen(\\'fiveLayer\\')\">查看五层报告 →</button>" +
    parts[1] + "<button type=\"button\" class=\"chSvLink\" onclick=\"chPanelOpen(\\'sixRoot\\')\">查看六维报告 →</button>" +
    parts[2]
).encode('utf-8')

# 3) 轻报告摘要两轴：标签 + 各自报告入口；家道六维雷达移出
start = 'var mains=Object.keys(hitMain),sups=Object.keys(hitSup);'
end = '/*FHES_LITE_RADAR_V1*/h+=chGateRadarHtml();'
s = b.decode('utf-8')
i, j = s.index(start), s.index(end) + len(end)
new_seg = (
    "var mains=Object.keys(hitMain),sups=Object.keys(hitSup);"
    "h+='<div class=\"ch-sec-t\">觉察主轴 · 五层（体 / 觉 / 行 / 社 / 环）</div>';"
    "h+='<div class=\"ch-tag-sum\">'+(mains.length?mains.map(function(x){return'<span class=\"ch-tag ch-tag-main\">'+chEsc(x)+\"</span>\"}).join(\"\"):'<span class=\"ch-empty-inline\">未读到五层证据，点下方看门槛</span>')+' <button type=\"button\" class=\"ch-jump\" onclick=\"chPanelOpen(\\'fiveLayer\\')\">五层报告 →</button></div>';"
    "h+='<div class=\"ch-sec-t\">本源补充轴 · 六维（时 / 气 / 形 / 神 / 场 / 空）</div>';"
    "h+='<div class=\"ch-tag-sum\">'+(sups.length?sups.map(function(x){return'<span class=\"ch-tag ch-tag-sup\">'+chEsc(x)+\"</span>\"}).join(\"\"):'<span class=\"ch-empty-inline\">未读到六维证据，点下方看门槛</span>')+' <button type=\"button\" class=\"ch-jump\" onclick=\"chPanelOpen(\\'sixRoot\\')\">六维报告 →</button></div>';"
    "/*FHES_LITE_RADAR_V1*/ /* chGateRadarHtml 已移入家庭能量场专属页 */"
)
b = (s[:i] + new_seg + s[j:]).encode('utf-8')

# 4) 家道六维雷达挂到家庭能量场「总览」下方
old = "+box('家庭总览','来自成员各自测评 · 不单人推算',overview())"
rep(old, old + "+box('家道六维 · 状态雷达','你的家庭地基评估 · 两轮差异',chGateRadarHtml())")

open(P, 'wb').write(b)
print('patched bytes', len(b))
