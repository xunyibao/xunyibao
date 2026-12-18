# -*- coding: utf-8 -*-
"""阶段A补丁：recommend 推荐文本接入模型云个性化解读，降级回退模板，医疗边界不减。幂等。"""
import io, os
P = r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\server.js"
MARK = "__FHES_DEID_TEXT_V1__"
with io.open(P, "r", encoding="utf-8", newline="") as f: s = f.read()
EOL = "\r\n" if s.count("\r\n") > (s.count("\n") - s.count("\r\n")) else "\n"
if MARK in s:
    print("already patched, skip"); raise SystemExit(0)
old = EOL.join([
    "            var base = '结合您历次测评与特征表现，建议从作息、饮食、运动与情绪管理四方面循序渐进调整；';",
    "            if (hasSelf) base += '并参考您登记的疾病信息/自述进行风险提示，';",
    "            base += '本建议仅供健康管理参考，不构成医学诊断，不承诺疗效；如有不适请及时就医。';"
])
assert old in s, "anchor base block missing"
new = EOL.join([
    "            // " + MARK + "：优先用模型云基于脱敏画像的个性化解读；降级回退模板，医疗边界不减",
    "            var cloudText = '';",
    "            try { cloudText = (modelOut && modelOut.data && modelOut.data.interpretation && modelOut.data.interpretation.text) || ''; } catch(e){}",
    "            var base = '';",
    "            if (!degraded && cloudText) {",
    "              base = String(cloudText).slice(0, 1200);  // 个性化主体来自模型云",
    "            } else {",
    "              base = '结合您历次测评与特征表现，建议从作息、饮食、运动与情绪管理四方面循序渐进调整；';",
    "              if (hasSelf) base += '并参考您登记的疾病信息/自述进行风险提示，';",
    "            }",
    "            base += '本建议仅供健康管理参考，不构成医学诊断，不承诺疗效；如有不适请及时就医。';"
])
s = s.replace(old, new, 1)
with io.open(P, "w", encoding="utf-8", newline="") as f: f.write(s)
print("patched; CRLF=%d bareLF=%d" % (s.count("\r\n"), s.count("\n") - s.count("\r\n")))
