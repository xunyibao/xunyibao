# -*- coding: utf-8 -*-
"""仅①部署源剥离还原逐字节校验：剥离①改动后应 == M2基线（逐字符）。
relay 的 R7 块复用构造脚本里的 old_r7/new_r7 常量做严格反向替换，避免块截取歧义。"""
import io, hashlib
D='.temp8_m2r3_deploy_only1_20261219'
BK='.temp8_m2r3_local_baseline_20261219'
def rd(p): return io.open(p,'r',encoding='utf-8',newline='').read()
def norm(x): return x.replace('\r\n','\n').replace('\n','\r\n')
def rev(s,old,new,tag,cnt=1):
    old,new=norm(old),norm(new); n=s.count(old)
    if n!=cnt: raise SystemExit('STRIP_ANCHOR_FAIL %s count=%d exp=%d'%(tag,n,cnt))
    return s.replace(old,new,cnt)
def md5s(s): return hashlib.md5(s.encode('utf-8')).hexdigest()[:8]

# 复用构造脚本 R7 常量
src=io.open('FHES_M2余三项_仅①部署源构造.py',encoding='utf-8').read()
i=src.index('old_r7 = """'); j=src.index('s = rep(s, old_r7, new_r7',i)
ns={}; exec(src[i:j],ns)
old_r7,new_r7=ns['old_r7'],ns['new_r7']

# ---- relay ----
r=rd(D+'/relay/server.js'); base_relay=rd(BK+'/relay/server.js')
r=rev(r,new_r7,old_r7,'R7')
r=rev(r,
    "const P3_SCOPES = { assess:1, profile34:1, disease_bind:1, journey:1, temp8:1 }; // __FHES_TEMP8_SCOPE_V1__",
    "const P3_SCOPES = { assess:1, profile34:1, disease_bind:1, journey:1 };",'R1')
print('relay strip==baseline:',r==base_relay,md5s(r),md5s(base_relay)); assert r==base_relay,'RELAY MISMATCH'

# ---- CLI ----
c=rd(D+'/cli/index.html')
c=rev(c,
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"journey\"> 改善旅程</label> '\n      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"temp8\"> 8点温度基线</label>'",
    "      +'<label><input type=\"checkbox\" class=\"fhesConsentScope\" value=\"journey\"> 改善旅程</label>'",'C1')
SS='  function sessSave(a){try{a=a.slice(-50);localStorage.setItem(SK,JSON.stringify(a))}catch(e){}}'
t8ck_c='''
  /* __FHES_TEMP8_CONSENT_V1__ ①客户键：CLI=本人 uid（自签 temp8 授权） */
  function t8ck(sess){
    var k=(sess&&(sess.customer_key||sess.cid))||'';
    if(k)return String(k);
    try{ if(typeof window.curUid==='function'){var u=window.curUid();if(u)return String(u)} }catch(e){}
    try{ if(typeof window.cloudUid==='function'){var cc=window.cloudUid();if(cc)return String(cc)} }catch(e){}
    return '';
  }'''
c=rev(c,SS+norm(t8ck_c),SS,'C2')
c=rev(c,'cloudScore({readings:rds,durationSec:dur,mode:"manual",customer_key:t8ck(null)},','cloudScore({readings:rds,durationSec:dur,mode:"manual"},','C3call',2)
c=rev(c,'var p=apiPost("/api/model/temp8/evaluate",{customer_key:(sess.customer_key||t8ck(null)),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});','var p=apiPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});','C3p')
c=rev(c,'cloudPost("/api/model/temp8/evaluate",{customer_key:t8ck(sess),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){','cloudPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){','C4e')
c=rev(c,'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report,customer_key:t8ck(sess)};','var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report};','C4s')
base_cli=rd(BK+'/cli/index.html')
print('cli  strip==baseline:',c==base_cli,md5s(c),md5s(base_cli)); assert c==base_cli,'CLI MISMATCH'

# ---- ADV ----
a=rd(D+'/adv_public/index.html')
t8ck_a='''
  /* __FHES_TEMP8_CONSENT_V1__ ①客户键：ADV=当前选中客户 cid */
  function t8ck(sess){
    var k=(sess&&(sess.customer_key||sess.cid))||'';
    if(k)return String(k);
    try{ if(t8State&&t8State.cid)return String(t8State.cid) }catch(e){}
    return '';
  }'''
a=rev(a,SS+norm(t8ck_a),SS,'A1')
a=rev(a,'cloudScore({readings:rds,durationSec:dur,mode:"manual",customer_key:cid},','cloudScore({readings:rds,durationSec:dur,mode:"manual"},','A2call',2)
a=rev(a,'var p=apiPost("/api/model/temp8/evaluate",{customer_key:(sess.customer_key||t8ck(null)),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});','var p=apiPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"});','A2p')
a=rev(a,'cloudPost("/api/model/temp8/evaluate",{customer_key:t8ck(sess),readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){','cloudPost("/api/model/temp8/evaluate",{readings:sess.readings,durationSec:sess.durationSec,mode:sess.mode||"manual"},function(d){','A3e')
a=rev(a,'var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report,customer_key:t8ck(sess)};','var slim={id:sess.id,ts:sess.ts,durationSec:sess.durationSec,isReferenceOnly:sess.isReferenceOnly,readings:sess.readings,scores:sess.scores,report:sess.report};','A3s')
blk_start=a.find('<script id="fhesAdvTemp8ConsentBlock">')
# 构造时插入 norm(block)，block 以 \n 开头(→\r\n)、以 </script>\n 结尾(→</script>\r\n)
# 故剥离范围 = 前导\r\n 起，到 </script>\r\n 止（含尾部\r\n）
if blk_start>=2 and a[blk_start-2:blk_start]=='\r\n':
    blk_start-=2
blk_end=a.find('</script>',blk_start)+len('</script>')
if a[blk_end:blk_end+2]=='\r\n':
    blk_end+=2
assert blk_start>=0 and blk_end>blk_start,'ADV consent block not found'
a=a[:blk_start]+a[blk_end:]
base_adv=rd(BK+'/adv_public/index.html')
print('adv  strip==baseline:',a==base_adv,md5s(a),md5s(base_adv)); assert a==base_adv,'ADV MISMATCH'

# model 零改
m=rd(D+'/model/server.js'); mb=rd(BK+'/model/server.js')
print('model ==baseline:',m==mb,md5s(m),md5s(mb)); assert m==mb,'MODEL MISMATCH'

print('\nALL STRIP VERIFY PASS: ONLY-1 sources reduce byte-identical to M2 baseline')
