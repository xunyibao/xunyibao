# -*- coding: utf-8 -*-
"""temp8Algo 多算法版本并存 · 服务端注入（D1-D7 推荐口径）
D1 未知版本 400 拒绝 / D2 独立配置 / D3 历史记 algo / D4 只搭框架 / D6 分端 / D7 不重算
仅改 model server.js + relay server.js + 新增 fhes_temp8_algo.json；v1 内核逐字不动。
全 CRLF 保真：normalize→替换→还原，断言每个锚点唯一。
"""
import os

BASE = 'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包'
MODEL = BASE + '/fhes-model-svc/server.js'
RELAY = BASE + '/_publish_relay_newcloud/server.js'
ALGO_CFG = BASE + '/_publish_relay_newcloud/fhes_temp8_algo.json'


def apply(path, pairs):
    raw = open(path, 'rb').read().decode('utf-8')
    crlf = raw.count('\r\n')
    s = raw.replace('\r\n', '\n')
    for old, new, tag in pairs:
        cnt = s.count(old)
        assert cnt == 1, 'ANCHOR [%s] count=%d in %s' % (tag, cnt, path)
        s = s.replace(old, new)
    out = s.replace('\n', '\r\n')
    open(path, 'wb').write(out.encode('utf-8'))
    print('OK %s  crlf %d -> %d  bytes %d' % (os.path.basename(path), crlf, out.count('\r\n'), len(out.encode('utf-8'))))


# ---------------- 模型云 ----------------
model_pairs = []

# 1. 注册表（v1 内核逐字不动）
model_pairs.append((
    "let temp8 = require('./temp8-core'); // __FHES_TEMP8_CLOUD_V1__ 8点温度算法权威（逐字同源两端）\n",
    "let temp8 = require('./temp8-core'); // __FHES_TEMP8_CLOUD_V1__ 8点温度算法权威（逐字同源两端）\n"
    "// __FHES_TEMP8_ALGO_V1__ 多算法版本并存：注册表（v1 内核逐字不动，新版本在此登记）\n"
    "var TEMP8_ALGOS = Object.freeze({ 'TEMP8/1.0': temp8 });\n"
    "var TEMP8_ALGO_DEFAULT = 'TEMP8/1.0';\n"
    "function t8AlgoOf(req){\n"
    "  var _h = (req && req.headers && req.headers['x-fhes-temp8-algo']) ? String(req.headers['x-fhes-temp8-algo']) : '';\n"
    "  return _h || TEMP8_ALGO_DEFAULT;\n"
    "}\n",
    'model-registry'))

# 2. version 端点口径
model_pairs.append((
    "channel:'stable',systems:Object.keys(ALLOWED),temp8Algo:'TEMP8/1.0'})); return;\n",
    "channel:'stable',systems:Object.keys(ALLOWED),temp8Algo:TEMP8_ALGO_DEFAULT,temp8Algos:Object.keys(TEMP8_ALGOS)})); return;\n",
    'model-version'))

# 3. evaluate 版本路由 + D1 未知版本 400
model_pairs.append((
    "      const score = temp8.score({readings:readings, durationSec:dur, mode:body.mode||'manual'});\n"
    "      send(res,200,ok({score:score, algo:'TEMP8/1.0', source:'model-cloud'},tid)); return;\n",
    "      var _algo = t8AlgoOf(req), _impl = TEMP8_ALGOS[_algo];\n"
    "      if(!_impl){ send(res,400,err('UNKNOWN_TEMP8_ALGO','unknown temp8 algo: '+_algo,tid)); return; }\n"
    "      const score = _impl.score({readings:readings, durationSec:dur, mode:body.mode||'manual'});\n"
    "      send(res,200,ok({score:score, algo:_algo, source:'model-cloud'},tid)); return;\n",
    'model-evaluate'))

# 4. session POST 白名单增 algo
model_pairs.append((
    "    var WHITE = ['id','ts','durationSec','isReferenceOnly','readings','scores','report'];\n",
    "    var WHITE = ['id','ts','durationSec','isReferenceOnly','readings','scores','report','algo'];\n",
    'model-session-post-white'))

# 5. session POST 写入版本（带未知版本头→400；缺省→default）
model_pairs.append((
    "    rec.recvAt = Date.now(); rec.traceId = tid;\n",
    "    var _algo2 = t8AlgoOf(req);\n"
    "    if(!TEMP8_ALGOS[_algo2]){ send(res,400,err('UNKNOWN_TEMP8_ALGO','unknown temp8 algo: '+_algo2,tid)); return; }\n"
    "    if(!rec.algo) rec.algo = _algo2;\n"
    "    rec.recvAt = Date.now(); rec.traceId = tid;\n",
    'model-session-post-write'))

# 6. session GET 白名单增 algo
model_pairs.append((
    "    var tid=traceId(), WHITE=['id','ts','durationSec','isReferenceOnly','readings','scores','report','recvAt','traceId'];\n",
    "    var tid=traceId(), WHITE=['id','ts','durationSec','isReferenceOnly','readings','scores','report','recvAt','traceId','algo'];\n",
    'model-session-get-white'))

# 7. GET 旧记录无 algo 按 default 解释
model_pairs.append((
    "    var sess={}; WHITE.forEach(function(k){if(k in found)sess[k]=found[k]});\n"
    "    send(res,200,ok({found:true,session:sess},tid)); return;\n",
    "    var sess={}; WHITE.forEach(function(k){if(k in found)sess[k]=found[k]});\n"
    "    if(!sess.algo) sess.algo = TEMP8_ALGO_DEFAULT;\n"
    "    send(res,200,ok({found:true,session:sess},tid)); return;\n",
    'model-session-get-default'))

apply(MODEL, model_pairs)


# ---------------- relay ----------------
relay_pairs = []

# 1. 独立版本配置 + 选择器（D2；fhesGrayHash 为 hoisted function 声明可复用）
relay_pairs.append((
    "var TEMP8_GRAY_STAT={hit:0,miss:0}; // ③ 灰度命中统计（供 /api/model/gray 核对）\n",
    "var TEMP8_GRAY_STAT={hit:0,miss:0}; // ③ 灰度命中统计（供 /api/model/gray 核对）\n"
    "// __FHES_TEMP8_ALGO_V1__ D2 独立版本配置（default+routes，与放量 ratio 解耦；空 routes=与现状等价）\n"
    "var FHES_TEMP8_ALGO_CFG = { default:'TEMP8/1.0', routes:[] };\n"
    "function fhesTemp8AlgoConf(){\n"
    "  var raw=''; try{ raw=fs.readFileSync(path.join(__dirname,'fhes_temp8_algo.json'),'utf8').trim(); }catch(e){}\n"
    "  if(!raw) return FHES_TEMP8_ALGO_CFG;\n"
    "  var c; try{ c=JSON.parse(raw); }catch(e){ return FHES_TEMP8_ALGO_CFG; }\n"
    "  var d=String(c.default||'TEMP8/1.0'); if(!/^TEMP8\\//.test(d)) d='TEMP8/1.0';\n"
    "  var rs=Array.isArray(c.routes)?c.routes.filter(function(r){return r&&r.algo&&typeof r.ratio==='number'}):[];\n"
    "  return { default:d, routes:rs };\n"
    "}\n"
    "function t8SelectAlgo(_ck){\n"
    "  var c=fhesTemp8AlgoConf(), key=String(_ck||'');\n"
    "  for(var i=0;i<c.routes.length;i++){\n"
    "    var r=c.routes[i];\n"
    "    if(Array.isArray(r.ckWhitelist)&&r.ckWhitelist.indexOf(key)>=0) return String(r.algo);\n"
    "    if(r.ratio>0 && fhesGrayHash(key)<r.ratio) return String(r.algo);\n"
    "  }\n"
    "  return c.default;\n"
    "}\n",
    'relay-algo-selector'))

# 2. gray 端点口径
relay_pairs.append((
    "      temp8:{ mode:_g.mode, ratio:_g.ratio, algo:'TEMP8/1.0', hits:TEMP8_GRAY_STAT.hit, misses:TEMP8_GRAY_STAT.miss } });\n",
    "      temp8:{ mode:_g.mode, ratio:_g.ratio, algo:fhesTemp8AlgoConf().default,\n"
    "        algoRoutes:fhesTemp8AlgoConf().routes.map(function(r){return {algo:r.algo,ratio:r.ratio}}),\n"
    "        hits:TEMP8_GRAY_STAT.hit, misses:TEMP8_GRAY_STAT.miss } });\n",
    'relay-gray-endpoint'))

# 3. 注入真实版本头
relay_pairs.append((
    "          var _r=await fhesModelProxy(isEval?'/v1/temp8/evaluate':'/v1/temp8/session', _fwd, {'x-fhes-temp8-algo':'TEMP8/1.0'});\n",
    "          var _algo=t8SelectAlgo(_ck);\n"
    "          var _r=await fhesModelProxy(isEval?'/v1/temp8/evaluate':'/v1/temp8/session', _fwd, {'x-fhes-temp8-algo':_algo});\n",
    'relay-algo-header'))

# 4. degraded 出参回带 algo
relay_pairs.append((
    "            send(res,200,{ ok:false, degraded:true, reason:_r.reason, grayHit:true }); return;\n",
    "            send(res,200,{ ok:false, degraded:true, reason:_r.reason, grayHit:true, algo:_algo }); return;\n",
    'relay-degraded-algo'))

# 5. 审计 + 成功出参回带 algo
relay_pairs.append((
    "          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', grayHit:true, ok:!!(_r&&_r.ok) });\n"
    "          send(res,200,Object.assign({},_r,{ source:'relay', grayHit:true }));\n",
    "          __p3Audit('temp8_access', _caller, _ck, { action:isEval?'evaluate':'session', grayHit:true, algo:_algo, ok:!!(_r&&_r.ok) });\n"
    "          send(res,200,Object.assign({},_r,{ source:'relay', grayHit:true, algo:_algo }));\n",
    'relay-audit-algo'))

apply(RELAY, relay_pairs)


# ---------------- 独立配置文件（D2，初值空 routes=与现状等价）----------------
cfg = '{"default":"TEMP8/1.0","routes":[]}\r\n'
open(ALGO_CFG, 'wb').write(cfg.encode('utf-8'))
print('OK fhes_temp8_algo.json bytes %d' % len(cfg.encode('utf-8')))
print('DONE')
