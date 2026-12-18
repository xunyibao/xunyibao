# -*- coding: utf-8 -*-
"""层3b：两端彻底移除 fhes_model_read_mode 代码级回退开关
- 增强块：删 readMode() 定义 + __FHES_SCORE_GATE 内 local 分支
- shadow 原始块：删 readMode()/forcedLocal() 定义 + 简化 if(!forcedLocal()) 包装
- 注释：保留历史说明但去掉 localStorage key 字面量（彻底移除 key 引用）
- 行尾：CLI 裸LF=60 / ADV 全CRLF 保真
"""
import io, hashlib

ROOT = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
FILES = [
    ("CLI", ROOT + "/_publish_relay_oldcloud_export/index.html"),
    ("ADV", ROOT + "/_publish_relay_newcloud/public/index.html"),
]
MARK = "__FHES_SKINNY_NOREVERT_V1__"

def md5(s): return hashlib.md5(s.encode("utf-8")).hexdigest()[:8]

READMODE_DEF = "  function readMode(){ try{return (localStorage.getItem('fhes_model_read_mode')||'').toLowerCase()}catch(e){return ''} }\r\n"
FORCEDLOCAL_DEF = "  function forcedLocal(){ return readMode()==='local'; }\r\n"
LOCAL_BRANCH_CLI = "    if(readMode()==='local') return {ok:false,blocked:false,local:true}; // 代码级回退：放行原内核\r\n"
LOCAL_BRANCH_ADV = "    if(readMode()==='local') return {ok:false,blocked:false,local:true};\r\n"
IF_FORCED = "        if(!forcedLocal()){\r\n          var a=window.__FHES_MODEL_AUTHORITATIVE[[system,mid,model].join('~')];\r\n          if(a&&a.systems) return a;\r\n        }\r\n        return ORIG_DIAG.apply(window.__sixSysApi,arguments);"

for label, P in FILES:
    s = io.open(P, encoding="utf-8", errors="replace", newline="").read()
    if MARK in s:
        print("=== %s already injected, skip ===" % label)
        continue
    before = s.count("fhes_model_read_mode")

    # 1) 删两处 readMode 定义
    assert s.count(READMODE_DEF) == 2, label + " readMode defs != 2: " + str(s.count(READMODE_DEF))
    s = s.replace(READMODE_DEF, "", 2)

    # 2) 删 forcedLocal 定义
    assert FORCEDLOCAL_DEF in s, label + " forcedLocal missing"
    s = s.replace(FORCEDLOCAL_DEF, "", 1)

    # 3) 删 __FHES_SCORE_GATE 的 local 分支
    local_branch = LOCAL_BRANCH_CLI if label == "CLI" else LOCAL_BRANCH_ADV
    assert local_branch in s, label + " local branch missing"
    s = s.replace(local_branch, "", 1)

    # 4) 简化 shadow 包装：直接判定权威缓存，无本地回落（ORIG_DIAG 已是带闸 diag；本地区已删）
    if label == "CLI":
        if_forced = "        if(!forcedLocal()){\r\n          var a=window.__FHES_MODEL_AUTHORITATIVE[[system,mid,model].join('~')];\r\n          if(a&&a.systems) return a;\r\n        }\r\n        return ORIG_DIAG.apply(window.__sixSysApi,arguments);"
        repl = "        var a=window.__FHES_MODEL_AUTHORITATIVE[[system,mid,model].join('~')];\r\n        if(a&&a.systems) return a;\r\n        return ORIG_DIAG.apply(window.__sixSysApi,arguments);"
    else:
        if_forced = "        if(!forcedLocal()){\r\n          var a=window.__FHES_MODEL_AUTHORITATIVE[[system,m,model].join('~')];\r\n          if(a&&a.systems) return a;\r\n        }\r\n        return ORIG_DIAG.apply(window.__advSixSysApi,arguments);"
        repl = "        var a=window.__FHES_MODEL_AUTHORITATIVE[[system,m,model].join('~')];\r\n        if(a&&a.systems) return a;\r\n        return ORIG_DIAG.apply(window.__advSixSysApi,arguments);"
    assert if_forced in s, label + " if(!forcedLocal()) block missing"
    s = s.replace(if_forced, repl, 1)

    # 5) 注释去 localStorage key 字面量
    s = s.replace("一键回退 localStorage fhes_model_read_mode=local。", "本地回退开关已移除，评分权威唯一走模型云。")

    # 6) 打标记（在 shadow block 开头注释后）
    anchor = "/* FHES P2 · 模型云灰度切流"
    assert anchor in s, label + " shadow comment anchor missing"
    s = s.replace(anchor, "/* " + MARK + " 本地回退开关彻底移除 */\r\n" + anchor, 1)

    after = s.count("fhes_model_read_mode")
    io.open(P, "w", encoding="utf-8", newline="").write(s)
    b = open(P, "rb").read()
    print("=== %s ===" % label)
    print("  read_mode refs: %d -> %d" % (before, after))
    print("  md5:", md5(s))
    print("  CRLF=%d bareLF=%d" % (b.count(b"\r\n"), b.count(b"\n") - b.count(b"\r\n")))
    print("  mark:", s.count(MARK))
