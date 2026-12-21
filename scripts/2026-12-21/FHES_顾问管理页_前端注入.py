# -*- coding: utf-8 -*-
"""FHES 顾问管理页 · 前端注入：新增独立页 advisors（顾问管理）。CRLF 保真，唯一锚点，向后兼容（旧页零改）。"""
import sys, hashlib

HTML = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/public/index.html"
MARK = "__FHES_ADVISOR_MGR_V1__"

def E(s): return s.encode("utf-8")

def main():
    b = open(HTML, "rb").read()
    if b.count(E(MARK)) >= 1:
        print("ALREADY_INJECTED; abort"); sys.exit(2)

    edits = []

    # 1) NAV_ITEMS：在 users 项之后新增 advisors（用该行结尾 `...'/>` + 换行 的字节锚点）
    # users 整行形态：{id:'users',n:'人员管理',ic:'<path .../>'}, 紧接 \r\n
    user_line_start = E("{id:'users',n:'人员管理',ic:")
    s = b.find(user_line_start)
    assert s >= 0, "NAV users anchor"
    line_end = b.find(E("\r\n"), s)
    assert line_end >= 0, "users line CRLF end"
    insert_at = line_end + 2  # 定位到下一行行首
    newnav = E("{id:'advisors',n:'顾问管理',ic:'<path d=\"M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4 0-7 2-7 5v1h14v-1c0-3-3-5-7-5z\"/>'}, /* " + MARK + " */\r\n")
    b = b[:insert_at] + newnav + b[insert_at:]

    # 2) NAV_GROUPS 运营组纳入 advisors
    a2 = E("'prodops','users','tags','rulesalgo','datamgr','fbinbank']}")
    assert b.count(a2) == 1, "NAV_GROUPS anchor"
    b = b.replace(a2, E("'prodops','users','advisors','tags','rulesalgo','datamgr','fbinbank']}"), 1)

    # 3) PAGE_PERM 新增 advisors:2
    a3 = E("users:2,cmr:0")
    assert b.count(a3) == 1, "PAGE_PERM anchor"
    b = b.replace(a3, E("users:2,advisors:2,cmr:0"), 1)

    # 4) page 容器
    a4 = E('<div class="page" id="page-users"></div>')
    assert b.count(a4) == 1, "page container anchor"
    b = b.replace(a4, a4 + E('\r\n<div class="page" id="page-advisors"></div>'), 1)

    # 5) refreshCur 分发
    a5 = E("else if(state.page==='users')renderUsers();")
    assert b.count(a5) == 1, "refreshCur anchor"
    b = b.replace(a5, a5 + E("\r\nelse if(state.page==='advisors')renderAdvisors();"), 1)

    # 6) mgRenderSub 分发
    a6 = E("else if(id==='users')renderUsers();")
    assert b.count(a6) == 1, "mgRenderSub anchor"
    b = b.replace(a6, a6 + E("\r\nelse if(id==='advisors')renderAdvisors();"), 1)

    # 7) renderAdvisors 函数：插在 consFetchUsers 之前
    a7 = E("function consFetchUsers(){")
    assert b.count(a7) == 1, "consFetchUsers anchor"
    FN = (
"// ===== " + MARK + " 顾问管理页：只读查看顾问/资深顾问名册与绑定统计 =====\r\n"
"async function renderAdvisors(){\r\n"
"if(typeof canAccess==='function'&&!canAccess('advisors')){var box=$('page-advisors');if(box)box.innerHTML='<div class=\"note\">无顾问管理权限（advisors:2 门禁未通过）</div>';return}\r\n"
"var box=$('page-advisors');if(!box)return;\r\n"
"box.innerHTML='<div class=\"card\"><div class=\"card-h\">顾问管理 <span class=\"badge b-blue\" style=\"font-size:10px;margin-left:8px\">只读查看</span></div>'\r\n"
"  +'<div class=\"note\">顾问身份以云端 profiles 为准；绑定客户数来自授权即绑定 / 绑定端点。管理写操作仍走既有端点（设置管靠 / 角色晋升），需超级管理员。</div>'\r\n"
"  +'<div class=\"note\" id=\"advRosterSync\" style=\"color:#64748b;font-size:12px\"></div><div id=\"advRosterBody\">加载中…</div></div>';\r\n"
"var sync=$('advRosterSync'), body=$('advRosterBody');\r\n"
"try{\r\n"
"var j=await consAdminApi('/api/advisor/roster',{},'GET');\r\n"
"var list=(j&&j.advisors)||[];if(sync)sync.textContent='数据源：'+(j&&j.source||'?')+(j&&j.degraded?'（云端降级·本地兜底）':'')+' · 共 '+list.length+' 人';\r\n"
"if(!list.length){if(body)body.innerHTML='<div class=\"empty\">暂无顾问名册数据</div>';return}\r\n"
"var h='<div class=\"tbl-w\"><table class=\"tbl\"><thead><tr><th>工号</th><th>姓名</th><th>角色</th><th>手机</th><th>绑定客户</th><th>白名单</th><th>UID</th></tr></thead><tbody>';\r\n"
"list.forEach(function(a){\r\n"
"a=a||{};var role=a.role==='senior'?'资深顾问':(a.role==='admin'?'超级管理员':'顾问');\r\n"
"var rc=a.role==='admin'?'b-orange':(a.role==='senior'?'b-purple':'b-blue');\r\n"
"var ph=a.phone?escHtml(String(a.phone).replace(/^(\\d{3})\\d{4}(\\d{4})$/,'$1****$2')):'-';\r\n"
"h+='<tr><td>'+escHtml(String(a.code||'—'))+'</td><td>'+escHtml(String(a.name||'—'))+'</td><td>'+badge(role,rc)+'</td><td>'+ph+'</td><td>'+Number(a.boundClients||0)+'</td><td>'+(a.whitelisted?'<span class=\"badge b-green\">在册</span>':'<span class=\"badge\">—</span>')+'</td><td style=\"font-size:10px;color:#94a3b8\">'+escHtml(String(a.uid||'').slice(0,8))+'</td></tr>';\r\n"
"});\r\n"
"h+='</tbody></table></div>';if(body)body.innerHTML=h;\r\n"
"}catch(e){if(sync)sync.textContent='';if(body)body.innerHTML='<div class=\"note\" style=\"color:#b91c1c\">名册读取失败：'+escHtml((e&&e.message)||String(e))+'</div>'}\r\n"
"}\r\n"
"\r\n"
)
    b = b.replace(a7, E(FN) + a7, 1)

    open(HTML, "wb").write(b)
    print("INJECTED", MARK)
    print("md5", hashlib.md5(b).hexdigest(), "bytes", len(b))

if __name__ == "__main__":
    main()
