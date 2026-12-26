# -*- coding: utf-8 -*-
"""隔离确定性 DOM 验收：补丁核心回填链 + 变异对照（零假绿）"""
import re, subprocess, tempfile, os, json

PATCHED = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html"
raw = open(PATCHED, encoding="utf-8").read()
m = re.search(r"<script>(/\* __FHES_ACCT_REBIND_V1__[\s\S]*?)</script>", raw)
assert m, "patch block not found"
PATCH_JS = m.group(1)

HARNESS = r"""<!doctype html><html><body>
<div id="fhesAcctCloudCard">
  <div class="profile-row"><span class="pl">云端账户</span><span class="pv">☁ 张之千</span></div>
  <div class="profile-row"><span class="pl">手机号</span><span class="pv">-</span></div>
  <div class="profile-row"><span class="pl">绑定顾问</span><span class="pv">未绑定</span></div>
  <button class="mini-btn">绑定顾问</button><button class="mini-btn">切换云端账户</button>
</div>
<input id="fhesAcctConsentTo"><div id="fhesAcctConsentMsg"></div>
<input class="fhesAcctScope" type="checkbox" value="assess">
<input class="fhesAcctScope" type="checkbox" value="profile34">
<input class="fhesAcctScope" type="checkbox" value="disease_bind">
<input class="fhesAcctScope" type="checkbox" value="journey">
<input class="fhesAcctScope" type="checkbox" value="temp8">
<script>
window.__ST__={uid:'2120857388729761792',phone:'',name:'',boundId:null,boundCode:''};
function qtAcctState(){return window.__ST__}
function curUser(){return {name:'张之千',phone:'18875926867'}}
function fhesAuth(){return {getSession:function(){return Promise.resolve({data:{session:{user:{id:'2120857388729761792',phone:'18875926867'}}}})}}}
function apiGet(path){return Promise.resolve({'2120857388729761792':{bound_advisor_id:'2126021601588674560'}})}
window.__fhesConsent={status:function(){return Promise.resolve({ok:1,authorized:true,detail:{scope:['assess','profile34','disease_bind','journey','temp8'],version:10}})}};
window.chPanelOpen=function(kind){return 'opened:'+kind};
</script>
__PATCH__
<script>
chPanelOpen('acct');
setTimeout(function(){
  var s=qtAcctState(), checked=[];
  document.querySelectorAll('.fhesAcctScope').forEach(function(x){if(x.checked)checked.push(x.value)});
  var card=document.getElementById('fhesAcctCloudCard').innerText.replace(/\s+/g,' ');
  window.__RESULT__={boundId:s.boundId,phone:s.phone,name:s.name,cardText:card,
    consentMsg:document.getElementById('fhesAcctConsentMsg').textContent,
    consentTo:document.getElementById('fhesAcctConsentTo').value,checkedScopes:checked,
    patchActive:!!window.__FHES_ACCT_REBIND_V1__};
},1200);
</script>
</body></html>"""

RUNNER = r"""
const {spawn}=require("child_process"),os=require("os"),path=require("path"),fs=require("fs");
const HTML=process.argv[2];
const f=path.join(os.tmpdir(),"iso-"+Date.now()+".html");fs.writeFileSync(f,HTML,"utf-8");
const CHROME="C://Program Files//Google//Chrome//Application//chrome.exe";
const CDP=Number(process.argv[3]),profile=fs.mkdtempSync(path.join(os.tmpdir(),"isoprof-"));
const chrome=spawn(CHROME,["--headless=new","--disable-gpu","--no-sandbox","--no-first-run","--remote-debugging-port="+CDP,"--user-data-dir="+profile,"file:///"+f.replace(/\\/g,"/")],{stdio:"ignore"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let u;for(let i=0;i<120;i++){try{const r=await fetch("http://127.0.0.1:"+CDP+"/json/list"),j=await r.json(),t=j.find(x=>x.type==="page");if(t&&t.webSocketDebuggerUrl){u=t.webSocketDebuggerUrl;break}}catch(e){}await sleep(200)}
 const ws=new WebSocket(u);await new Promise(r=>ws.onopen=r);let id=0;const pend=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
 const send=(m,p)=>new Promise(r=>{const i=++id,o={id:i,method:m};if(p&&Object.keys(p).length)o.params=p;pend.set(i,r);ws.send(JSON.stringify(o))});
 await send("Runtime.enable");
 for(let i=0;i<60;i++){const r=await send("Runtime.evaluate",{expression:"!!window.__RESULT__",returnByValue:true});if(r.result.result.value===true)break;await sleep(200)}
 const r=await send("Runtime.evaluate",{expression:"window.__RESULT__",returnByValue:true});
 console.log(JSON.stringify(r.result.result.value));
 chrome.kill();process.exit(0);
})().catch(e=>{console.error(e);try{chrome.kill()}catch(x){}process.exit(1)});
"""

runner = tempfile.NamedTemporaryFile("w", suffix=".js", delete=False)
runner.write(RUNNER); runner.close()

def run(patch):
    html = HARNESS.replace("__PATCH__", patch)
    out = subprocess.run(["node", runner.name, html, "9901" if patch else "9902"],
                         capture_output=True, text=True).stdout.strip()
    return json.loads(out)

normal = run("<script>" + PATCH_JS + "</script>")
mutant = run("")
print("NORMAL", json.dumps(normal, ensure_ascii=False))
print("MUTANT", json.dumps(mutant, ensure_ascii=False))

checks = [
    ("patch active", normal["patchActive"] is True),
    ("boundId restored", normal["boundId"] == "2126021601588674560"),
    ("phone restored from local", normal["phone"] == "18875926867"),
    ("card shows bound", "已绑定" in normal["cardText"] and "换绑顾问" in normal["cardText"]),
    ("consent 5 scopes checked", len(normal["checkedScopes"]) == 5),
    ("consent version 10 shown", "版本 10" in normal["consentMsg"]),
    ("consent to filled", normal["consentTo"] == "2126021601588674560"),
    ("MUTANT still unbound", mutant["boundId"] is None and "未绑定" in mutant["cardText"]),
    ("MUTANT no scopes", len(mutant["checkedScopes"]) == 0),
]
P = sum(1 for _, c in checks if c); F = len(checks) - P
for name, c in checks: print(("PASS " if c else "FAIL ") + name)
print("ISOLATED DOM %d/%d" % (P, F))
os.unlink(runner.name)
