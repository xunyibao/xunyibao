# -*- coding: utf-8 -*-
"""W1-2 字节安全补丁：rag.js 增动作标签交叉信号 + actionHits（不动 RBAC/双阈值/门禁/红线/溯源）。
纯 LF 零漂移；可从 .w12_baseline_20261222/src/rag.js 反复重放。"""
import io, os, hashlib

ROOT = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/fhes-rag-local'
P = os.path.join(ROOT, 'src', 'rag.js')
BASE = 'C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/.w12_baseline_20261222/src/rag.js'

def md5(b): return hashlib.md5(b).hexdigest()[:8]
def linecheck(b):
    crlf=b.count(b'\r\n'); lf=b.count(b'\n'); cr=b.count(b'\r')
    assert crlf==0 and cr==0, ('line-ending drift', crlf, lf, cr)
    return lf

orig = io.open(BASE, 'rb').read().decode('utf-8')
s = orig

# 1) 加载单一权威词表
anchor = "const DISCLAIMER = pmod.exports.DISCLAIMER;\n"
assert s.count(anchor) == 1
s = s.replace(anchor, anchor +
"// W1-2 措施化：单一权威词表（由 gen_action_vocab.py 从 actions.js 确定性派生），只读\n"
"const VOCAB = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'action_vocab.json'),'utf8'));\n"
"function queryActionTags(q){\n"
"  const t=String(q||'');\n"
"  return {\n"
"    sCodes: Object.keys(VOCAB.S_KW).filter(c=>VOCAB.S_KW[c].some(w=>t.indexOf(w)>=0)),\n"
"    actionTypes: Object.keys(VOCAB.ACTION_TYPE).filter(a=>VOCAB.ACTION_TYPE[a].some(w=>t.indexOf(w)>=0))\n"
"  };\n"
"}\n")

# 2) Rerank 增加动作标签交叉信号（温和加权，不改 cover/双阈值/分区）
anchor = "  // Rerank：交叉特征（BM25 归一 + 向量相似 + 查询词覆盖 + 文档权威）\n"
assert s.count(anchor) == 1
s = s.replace(anchor, "  const qAct = queryActionTags(query);\n" + anchor)
old = "    c.rerank = c.bm*0.15 + c.cos*0.55 + cover*0.30;\n    c.cover = cover;\n"
assert s.count(old) == 1
new = ("    // W1-2 动作标签重叠加权（仅影响排序，不触碰 cover 与双阈值拒答判定）\n"
       "    const at=c.c.actionTags||{sCodes:[],actionTypes:[]};\n"
       "    const sHit=(at.sCodes||[]).filter(x=>qAct.sCodes.indexOf(x)>=0).length;\n"
       "    const tHit=(at.actionTypes||[]).filter(x=>qAct.actionTypes.indexOf(x)>=0).length;\n"
       "    const actBoost=Math.min(0.06, sHit*0.02 + tHit*0.02);\n"
       "    c.rerank = c.bm*0.15 + c.cos*0.55 + cover*0.30 + actBoost;\n"
       "    c.actBoost=actBoost; c.cover = cover;\n")
s = s.replace(old, new)

# 3) answer() 返回体新增 actionHits（仅 A/B 级权威动作，C 级与 source 不进对客字段）
old = "  let txt = assemble(r.hits, query);\n  const pp = postProcess(txt, opts);\n  return {answer:pp.text, hits:r.hits.map(h=>({id:h.c.chunk_id, doc:h.c.doc_title, chapter:h.c.chapter, clearance:h.c.clearance, score:Number(h.rerank.toFixed(4)), cover:Number(h.cover.toFixed(3))})), refuse:false, zones:r.zones, redlineHits:pp.redlineHits, remain:pp.remain};\n"
assert s.count(old) == 1
new = ("  let txt = assemble(r.hits, query);\n  const pp = postProcess(txt, opts);\n"
       "  // W1-2 命中动作：由允许分区内命中 chunk 的 sCodes 反查 actions.js A/B 级权威动作\n"
       "  const _seen={}, actionHits=[];\n"
       "  r.hits.forEach(h=>{ ((h.c.actionTags&&h.c.actionTags.sCodes)||[]).forEach(c=>{\n"
       "    (VOCAB.AB_BY_S[c]||[]).forEach(a=>{ if(!_seen[a.id]){ _seen[a.id]=1; actionHits.push({id:a.id, sCode:c, sid:a.sid, evidence:a.evidence, scene:a.scene, action:a.action, freq:a.freq, caliber:a.caliber}); } });\n"
       "  }); });\n"
       "  return {answer:pp.text, hits:r.hits.map(h=>({id:h.c.chunk_id, doc:h.c.doc_title, chapter:h.c.chapter, clearance:h.c.clearance, score:Number(h.rerank.toFixed(4)), cover:Number(h.cover.toFixed(3)), actionTags:h.c.actionTags||null})), actionHits:actionHits.slice(0,6), refuse:false, zones:r.zones, redlineHits:pp.redlineHits, remain:pp.remain};\n")
s = s.replace(old, new)

# 4) 导出 queryActionTags 供契约测试
old = "module.exports = {retrieve, answer, allowedZones, postProcess, normalizeTiers, tokens, load,\n"
assert s.count(old) == 1
s = s.replace(old, "module.exports = {retrieve, answer, allowedZones, postProcess, normalizeTiers, tokens, load, queryActionTags, VOCAB,\n")

b = s.encode('utf-8')
lf = linecheck(b)
with io.open(P, 'wb') as f: f.write(b)
print('patched rag.js', md5(b), 'LF', lf, 'bytes', len(b))
