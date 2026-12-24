# -*- coding: utf-8 -*-
"""V1.4 快照契约层 · 只读引用现成结果 · 字节安全补丁 (S1)
严格保持双端行尾零漂移；仅新增纯内存只读投影函数 window.evalSnapOf，
不改任何现成函数/真值/DOM/存储/端点。
"""
import os, hashlib

B = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/'
CLI = B + '_publish_relay_oldcloud_export/index.html'
ADV = B + '_publish_relay_newcloud/public/index.html'

def line_sig(b):
    crlf = b.count(b'\r\n'); lf = b.count(b'\n'); cr = b.count(b'\r')
    return (crlf, lf, cr, lf - crlf, cr - crlf)

def md5(b):
    return hashlib.md5(b).hexdigest()[:8]

# ---- 新增代码块（全部 \r\n 行尾，绝不引入裸 LF/裸 CR） ----
# CLI 侧：只读引用 CLI 现成 raw；derivedFrom 标 CLI 承载语义
CLI_BLOCK = '''/* === V1.4 快照契约层 · 只读引用现成结果 evalSnapOf (2026-12-23 · S1) === */
(function(){
  function _esProj(raw,paths,src,derived){
    var i,j,p,o,v=null;
    if(raw&&typeof raw==="object"){
      for(i=0;i<paths.length;i++){
        p=paths[i].split(".");o=raw;
        for(j=0;j<p.length;j++)o=(o==null)?null:o[p[j]];
        if(o!=null&&typeof o!=="object"&&isFinite(Number(o))){v=o;break;}
      }
    }
    return {value:v,sourceRef:src,basis:(v==null?"not_collected":"measured"),derivedFrom:derived||null};
  }
  var FL=["body","balance","aware","action","social","env"];
  var ROOT=["eye","ear","nose","tongue","body","mind"];
  var TEN=["taiguang","shuangling","youjing","shigou","fushi","queyin","tunzei","feidu","chuhui","choufei"];
  window.evalSnapOf=function(raw){
    var r={fiveLayer:{},sixRoot:{},sixOriginAttention:null,tenLifeState:{}},k,i;
    for(i=0;i<FL.length;i++){k=FL[i];r.fiveLayer[k]=_esProj(raw,["fiveLayer."+k],"raw.fiveLayer."+k,"Y显化·身心觉察EB/awareDim");}
    for(i=0;i<ROOT.length;i++){k=ROOT[i];r.sixRoot[k]=_esProj(raw,["sixRoot."+k,"liugen.scores."+k],"raw.sixRoot."+k,"Y能力·六根LIUGEN_TEST");}
    r.sixOriginAttention=_esProj(raw,["sixOriginAttention","tenLifeState.youjing"],"raw.sixOriginAttention","Z内核·幽精/关系链");
    for(i=0;i<TEN.length;i++){k=TEN[i];r.tenLifeState[k]=_esProj(raw,["tenLifeState."+k,"hunpo."+k],"raw.tenLifeState."+k,"Z内核·HUNPO_KEYS/deriveHunpoTen");}
    return r;
  };
})();
/* === END V1.4 快照契约层 === */
'''

# ADV 侧：只读引用 ADV rawOf(c) 现成结果；derivedFrom 标 ADV 云端派生语义
ADV_BLOCK = '''  /* === V1.4 快照契约层 · 只读引用现成结果 evalSnapOf (2026-12-23 · S1) === */
  function _esProj(raw,paths,src,derived){
    var i,j,p,o,v=null;
    if(raw&&typeof raw==="object"){
      for(i=0;i<paths.length;i++){
        p=paths[i].split(".");o=raw;
        for(j=0;j<p.length;j++)o=(o==null)?null:o[p[j]];
        if(o!=null&&typeof o!=="object"&&isFinite(Number(o))){v=o;break;}
      }
    }
    return {value:v,sourceRef:src,basis:(v==null?"not_collected":"measured"),derivedFrom:derived||null};
  }
  var ES_FL=["body","balance","aware","action","social","env"];
  var ES_ROOT=["eye","ear","nose","tongue","body","mind"];
  var ES_TEN=["taiguang","shuangling","youjing","shigou","fushi","queyin","tunzei","feidu","chuhui","choufei"];
  window.evalSnapOf=function(raw){
    var r={fiveLayer:{},sixRoot:{},sixOriginAttention:null,tenLifeState:{}},k,i;
    for(i=0;i<ES_FL.length;i++){k=ES_FL[i];r.fiveLayer[k]=_esProj(raw,["fiveLayer."+k],"rawOf().raw.fiveLayer."+k,"Y显化·cloudFiveLayer");}
    for(i=0;i<ES_ROOT.length;i++){k=ES_ROOT[i];r.sixRoot[k]=_esProj(raw,["sixRoot."+k],"rawOf().raw.sixRoot."+k,"Y能力·cloudLiugen.scores");}
    r.sixOriginAttention=_esProj(raw,["sixOriginAttention","tenLifeState.youjing"],"rawOf().raw.sixOriginAttention","Z内核·consHunpoScores/幽精");
    for(i=0;i<ES_TEN.length;i++){k=ES_TEN[i];r.tenLifeState[k]=_esProj(raw,["tenLifeState."+k],"rawOf().raw.tenLifeState."+k,"Z内核·cloudTanwei.hunpo/consHunpoScores");}
    return r;
  };
  /* === END V1.4 快照契约层 === */
'''

def to_crlf(text):
    # 统一规范化后全部用 CRLF，绝不产生裸 LF/裸 CR
    return text.replace('\r\n', '\n').replace('\r', '\n').replace('\n', '\r\n').encode('utf-8')

def patch(path, anchor, block_text, tag):
    raw_b = open(path, 'rb').read()
    sig_before = line_sig(raw_b)
    anchor_b = anchor.encode('utf-8')
    assert raw_b.count(anchor_b) == 1, (tag, 'anchor count', raw_b.count(anchor_b))
    assert b'evalSnapOf' not in raw_b, (tag, 'already patched')
    ins = to_crlf(block_text)
    # 插在锚点之前（ADV 锚点是函数声明行首，避免拆散函数体）
    idx = raw_b.find(anchor_b)
    new_b = raw_b[:idx] + ins + raw_b[idx:]
    sig_after = line_sig(new_b)
    assert sig_after[3] == sig_before[3] and sig_after[4] == sig_before[4], (tag, 'bare line drift', sig_before, sig_after)
    open(path, 'wb').write(new_b)
    print('%s  %s -> %s  bytes %d -> %d  sig %s -> %s' % (
        tag, md5(raw_b), md5(new_b), len(raw_b), len(new_b), sig_before, sig_after))

if __name__ == '__main__':
    patch(CLI, '/* === END FHES_QUANT 体系扩展 === */\r\n', CLI_BLOCK, 'CLI')
    patch(ADV, '  function quantOfClient(c)', ADV_BLOCK, 'ADV')
