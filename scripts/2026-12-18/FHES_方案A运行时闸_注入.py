# -*- coding: utf-8 -*-
"""
方案A运行时闸注入：CLI + ADV
- 评分入口 diag 体首注入同步闸 __FHES_SCORE_GATE_V1__
- shadow 块重写为唯一权威 + 禁本地回落 + 降级状态机 + 友好话术浮层
- 严格行尾保真：CLI 裸LF=60/CRLF保真；ADV 全CRLF
- 幂等：已有标记则跳过
"""
import io, os, hashlib

ROOT = r"E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
CLI = ROOT + "/_publish_relay_oldcloud_export/index.html"
ADV = ROOT + "/_publish_relay_newcloud/public/index.html"

GATE_MARK = "__FHES_SCORE_GATE_V1__"
CLI_MARK = "__FHES_GATE_CLI_V1__"
ADV_MARK = "__FHES_GATE_ADV_V1__"


def read(p):
    with io.open(p, "r", encoding="utf-8", errors="replace", newline="") as f:
        return f.read()


def write(p, s):
    with io.open(p, "w", encoding="utf-8", newline="") as f:
        f.write(s)


def md5(p):
    return hashlib.md5(open(p, "rb").read()).hexdigest()[:8]


# 注入到 diag 函数体首的同步闸（两端共用逻辑，函数名/宿主不同）
def score_gate_code(mid_expr):
    return (
        "  /* " + GATE_MARK + " 云端唯一权威闸：未登录/降级禁止评分，绝不返回本地分 */\n"
        "  try{\n"
        "    var __gate=(typeof window.__FHES_SCORE_GATE==='function')?window.__FHES_SCORE_GATE:null;\n"
        "    if(__gate){\n"
        "      var __gr=__gate(system,mid,model);\n"
        "      if(__gr&&__gr.blocked)return __gr.shell;\n"
        "      if(__gr&&__gr.ok&&__gr.data)return __gr.data;\n"
        "    }\n"
        "  }catch(__ge){}\n"
    )


# ---------- CLI ----------
def patch_cli():
    s = read(CLI)
    before = md5(CLI)
    if CLI_MARK in s and GATE_MARK in s:
        print("CLI: already patched, skip")
        return before, md5(CLI), "SKIP"

    # 1) famSixSystemBlock diag 体首注入闸（这是取证偏差的关键：绕过包装的本地卡）
    anchor_cli = "function diag(system,mid,model){\r\n    mid=mid||midOf();system=system||'all';model=model||'A';"
    if anchor_cli not in s:
        # 兼容裸LF版本
        anchor_cli_lf = anchor_cli.replace("\r\n", "\n")
        if anchor_cli_lf not in s:
            raise SystemExit("CLI: diag anchor NOT FOUND")
        nl = "\n"
    else:
        nl = "\r\n"
    gate = score_gate_code("midOf()").replace("\n", nl)
    repl = anchor_cli + nl + gate.rstrip(nl)
    s = s.replace(anchor_cli if nl == "\r\n" else anchor_cli_lf, repl, 1)
    print("CLI: diag gate injected")

    # 2) 重写 shadow 块：在最外层 IIFE 内注入 gate 定义 + 闸包装 + 话术浮层
    #    采用"追加增强块"方式，不破坏原 shadow 结构（保留 ORIG_DIAG/权威缓存/版本角标）
    shadow_anchor = "(function(){\r\n  if(window.__FHES_MODEL_CUTOVER_V2__) return; window.__FHES_MODEL_CUTOVER_V2__=true;"
    if shadow_anchor not in s:
        raise SystemExit("CLI: shadow anchor NOT FOUND")

    gate_enhance_cli = r"""
/* __FHES_GATE_CLI_V1__ 运行时闸：唯一权威 + 禁止本地回落 + 友好话术（DOM 零交集，仅 #sixSystemCard） */
(function(){
  if(window.__FHES_GATE_CLI_V1__) return; window.__FHES_GATE_CLI_V1__=true;
  var D=document, lastNotice=0;
  function readMode(){ try{return (localStorage.getItem('fhes_model_read_mode')||'').toLowerCase()}catch(e){return ''} }
  function loggedIn(){
    try{
      if(typeof fhesAuth==='function'){var a=fhesAuth();var s=a&&a.getSession&&a.getSession();if(s&&(s.accessToken||s.token))return true;}
    }catch(e){}
    try{var raw=localStorage.getItem('fhes_auth_session')||localStorage.getItem('fhes_auth')||'';if(raw&&raw.length>20)return true;}catch(e){}
    return false;
  }
  function shell(system,mid,model,reason){
    return {mid:mid||'me',system:system||'all',algo:'FHES_SIX_SYSTEM/v1',ts:Date.now(),model:model||'A',
      systems:{},fused:null,any:false,__blocked:true,__reason:reason,
      disclaimer:'本结果仅供参考，不构成医疗诊断或疗效承诺',hotline:'如有不适请及时就医'};
  }
  function notice(reason){
    var now=Date.now(); if(now-lastNotice<60000) return;
    var host=D.getElementById('quizIntro'); if(!host) return;
    lastNotice=now;
    var g=D.getElementById('fhesModelGate');
    if(!g){ g=D.createElement('div'); g.id='fhesModelGate';
      g.style.cssText='position:relative;z-index:60;margin:10px 0;padding:12px 14px;border:1px solid #0F766E;border-radius:10px;background:#F0FDF4;color:#0F3D33;font-size:13px;line-height:1.7';
      host.insertBefore(g,host.firstChild); }
    var loginBtn='<button type="button" class="mini-btn" data-fhes-gate="login" style="background:#2D8B6F;color:#fff;border:none;padding:4px 12px;border-radius:6px;margin-left:8px;cursor:pointer">去登录</button>';
    var retryBtn='<button type="button" class="mini-btn" data-fhes-gate="retry" style="background:#2D8B6F;color:#fff;border:none;padding:4px 12px;border-radius:6px;margin-left:8px;cursor:pointer">重试</button>';
    g.innerHTML = reason==='auth'
      ? '<div>为生成云端专属测评结果，请先登录。'+loginBtn+'</div>'
      : '<div>模型服务暂时忙，请稍后重试；重新登录也可恢复服务。'+retryBtn+'</div>';
    g.querySelectorAll('[data-fhes-gate]').forEach(function(b){
      b.addEventListener('click',function(){
        var k=b.getAttribute('data-fhes-gate');
        try{ if(k==='login'){ if(typeof openLogin==='function')openLogin(); else location.reload(); }
             else { window.__FHES_MODEL_AUTHORITATIVE={}; g.remove(); lastNotice=0; if(typeof window.__fhesModelShadow==='function')window.__fhesModelShadow('personal','me','A'); } }catch(e){ location.reload(); }
      });
    });
  }
  // 同步闸：diag 调用时按 本地回退 > 权威缓存 > 空壳 判定
  window.__FHES_SCORE_GATE=function(system,mid,model){
    mid=mid||'me'; model=model||'A';
    if(readMode()==='local') return {ok:false,blocked:false,local:true}; // 代码级回退：放行原内核
    var key=[system,mid,model].join('~');
    var a=(window.__FHES_MODEL_AUTHORITATIVE||{})[key];
    if(a&&a.systems&&typeof a==='object') return {ok:true,data:a};
    var reason=loggedIn()?'degraded':'auth';
    notice(reason);
    return {ok:false,blocked:true,shell:shell(system,mid,model,reason),reason:reason};
  };
  // 注：diag 体首已注入闸（覆盖所有调用路径，含绕过包装的 #sixSystemCard）；
  //     此处不二次包装，避免与原 shadow 包装叠加破坏代码级回退链。
})();
""".replace("\n", "\r\n")

    # 插到 shadow 块 IIFE 之前（保证 diag 包装覆盖 shadow 的包装；gate 先定义）
    s = s.replace(shadow_anchor, gate_enhance_cli + shadow_anchor, 1)
    print("CLI: shadow gate enhance injected")
    write(CLI, s)
    return before, md5(CLI), "OK"


# ---------- ADV ----------
def patch_adv():
    s = read(ADV)
    before = md5(ADV)
    if ADV_MARK in s and GATE_MARK in s:
        print("ADV: already patched, skip")
        return before, md5(ADV), "SKIP"

    # 1) advSixSystemKernel diag 体首注入闸（全CRLF）
    anchor_adv = "function diag(system,mid,model){\r\n    mid=mid||midOf();system=system||'all';model=model||'A';"
    if anchor_adv not in s:
        raise SystemExit("ADV: diag anchor NOT FOUND")
    gate = score_gate_code("midOf()").replace("\n", "\r\n")
    repl = anchor_adv + "\r\n" + gate.rstrip("\r\n")
    s = s.replace(anchor_adv, repl, 1)
    print("ADV: diag gate injected")

    shadow_anchor = "(function(){\r\n  if(window.__FHES_MODEL_CUTOVER_V2__) return; window.__FHES_MODEL_CUTOVER_V2__=true;"
    if shadow_anchor not in s:
        raise SystemExit("ADV: shadow anchor NOT FOUND")

    gate_enhance_adv = r"""
/* __FHES_GATE_ADV_V1__ 运行时闸：唯一权威 + 禁止本地回落 + 友好话术（DOM 零交集，仅 #detailBody） */
(function(){
  if(window.__FHES_GATE_ADV_V1__) return; window.__FHES_GATE_ADV_V1__=true;
  var D=document, lastNotice=0;
  function readMode(){ try{return (localStorage.getItem('fhes_model_read_mode')||'').toLowerCase()}catch(e){return ''} }
  function loggedIn(){
    try{
      if(typeof fhesAuth==='function'){var a=fhesAuth();var s=a&&a.getSession&&a.getSession();if(s&&(s.accessToken||s.token))return true;}
    }catch(e){}
    try{var raw=localStorage.getItem('fhes_auth_session')||localStorage.getItem('fhes_auth')||'';if(raw&&raw.length>20)return true;}catch(e){}
    return false;
  }
  function shell(system,mid,model,reason){
    return {mid:mid||'me',system:system||'all',algo:'FHES_SIX_SYSTEM/v1',ts:Date.now(),model:model||'A',
      systems:{},fused:null,any:false,__blocked:true,__reason:reason,
      disclaimer:'本结果仅供参考，不构成医疗诊断或疗效承诺',hotline:'如有不适请及时就医'};
  }
  function notice(reason){
    var now=Date.now(); if(now-lastNotice<60000) return;
    var host=D.getElementById('detailBody'); if(!host) return;
    lastNotice=now;
    var g=D.getElementById('fhesModelGate');
    if(!g){ g=D.createElement('div'); g.id='fhesModelGate';
      g.style.cssText='position:relative;z-index:60;margin:10px 0;padding:12px 14px;border:1px solid #0F766E;border-radius:10px;background:#F0FDF4;color:#0F3D33;font-size:13px;line-height:1.7';
      host.insertBefore(g,host.firstChild); }
    var loginBtn='<button type="button" class="mini-btn" data-fhes-gate="login" style="background:#2D8B6F;color:#fff;border:none;padding:4px 12px;border-radius:6px;margin-left:8px;cursor:pointer">去登录</button>';
    var retryBtn='<button type="button" class="mini-btn" data-fhes-gate="retry" style="background:#2D8B6F;color:#fff;border:none;padding:4px 12px;border-radius:6px;margin-left:8px;cursor:pointer">重试</button>';
    g.innerHTML = reason==='auth'
      ? '<div>为生成云端专属测评结果，请先登录。'+loginBtn+'</div>'
      : '<div>模型服务暂时忙，请稍后重试；重新登录也可恢复服务。'+retryBtn+'</div>';
    g.querySelectorAll('[data-fhes-gate]').forEach(function(b){
      b.addEventListener('click',function(){
        var k=b.getAttribute('data-fhes-gate');
        try{ if(k==='login'){ location.reload(); }
             else { window.__FHES_MODEL_AUTHORITATIVE={}; g.remove(); lastNotice=0; if(typeof window.__fhesModelShadow==='function')window.__fhesModelShadow('personal','me','A'); } }catch(e){ location.reload(); }
      });
    });
  }
  window.__FHES_SCORE_GATE=function(system,mid,model){
    mid=mid||'me'; model=model||'A';
    if(readMode()==='local') return {ok:false,blocked:false,local:true};
    var key=[system,mid,model].join('~');
    var a=(window.__FHES_MODEL_AUTHORITATIVE||{})[key];
    if(a&&a.systems&&typeof a==='object') return {ok:true,data:a};
    var reason=loggedIn()?'degraded':'auth';
    notice(reason);
    return {ok:false,blocked:true,shell:shell(system,mid,model,reason),reason:reason};
  };
  // diag 体首闸覆盖全部路径；原 shadow 包装的 ORIG_DIAG 捕获的是带闸原始 diag，链路一致。
})();
""".replace("\n", "\r\n")

    s = s.replace(shadow_anchor, gate_enhance_adv + shadow_anchor, 1)
    print("ADV: shadow gate enhance injected")
    write(ADV, s)
    return before, md5(ADV), "OK"


if __name__ == "__main__":
    for label, fn in [("CLI", patch_cli), ("ADV", patch_adv)]:
        b, a, st = fn()
        print("%s: %s -> %s [%s]" % (label, b, a, st))
    # 行尾复核
    for label, p in [("CLI", CLI), ("ADV", ADV)]:
        data = open(p, "rb").read()
        crlf = data.count(b"\r\n")
        lf = data.count(b"\n") - crlf
        print("%s lineends: CRLF=%d bareLF=%d size=%d" % (label, crlf, lf, len(data)))
