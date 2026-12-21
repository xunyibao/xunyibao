# -*- coding: utf-8 -*-
"""停用旧 H- 码发码入口：4 处 bytes 层唯一锚点替换，CRLF 保真。
   只改字符串字面量内部/独立拼接项，不触碰三元表达式，确保语法安全。"""
import io, os, sys, hashlib

SRC = os.environ.get(
    "ADV_SRC_OVERRIDE",
    r"E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\public\index.html",
)

with open(SRC, "rb") as f:
    b = f.read()

def E(s):
    return s.encode("utf-8")

def rep(old, new, tag):
    global b
    n = b.count(E(old))
    if n != 1:
        print("FAIL anchor", tag, "count", n)
        sys.exit(2)
    b = b.replace(E(old), E(new), 1)
    print("OK", tag)

# ---- 1) renderRoleCodes 占位说明：明示 H- 码已停用（独立 p.innerHTML 字符串内部）----
rep(
    '<div style="font-size:12px;color:#64748B;margin-bottom:8px">说明：此码为客户付费解锁 L2/L3/L4 工作台的角色权益码（H-FAM/H-BIZ/H-SVC），与 6 位顾问工号、顾问角色无关，不可混用。</div>',
    '<div style="font-size:12px;color:#B45309;background:#FFFBEB;border:1px solid #FCD34D;border-radius:6px;padding:8px 10px;margin-bottom:8px">⚠ 旧 H- 格式角色授权码已全面停用、客户端不可兑换。新码请到「发码中心 → 角色权益」生成 16 位角色权益码。本页仅供历史 H- 码查询、停用与留痕。</div>',
    "1_占位说明改停发",
)

# ---- 2) roleCodesPaint 说明字符串内部并入停发提示（不动三元表达式）----
rep(
    '角色授权码仅用于角色解锁，不构成医疗或投资依据。能力与身份由企业线下核实后发码，平台不做线上证件审核。',
    '旧 H- 码发码入口已停用（历史码客户端已不可兑换），新码请用「发码中心 → 角色权益」；本页仅保留存量码的停用 / 收回 / 查询。角色授权码不构成医疗或投资依据。',
    "2_说明并入停发",
)

# ---- 3) 发码表单卡 → 停发说明卡（移除 roleCodesFormHtml() 调用点）----
rep(
    "+'<div style=\"margin-top:14px;padding-top:14px;border-top:1px solid var(--bd)\">'+roleCodesFormHtml()+'</div>'",
    "+'<div style=\"margin-top:14px;padding-top:14px;border-top:1px solid var(--bd)\"><div style=\"font-size:13px;color:#475569;line-height:1.7\">旧 H- 码发码功能已停用。请前往 <b>发码中心 → 角色权益</b> 生成 16 位角色权益码（客户端可兑换）。</div></div>'",
    "3_发码表单调用移除",
)

# ---- 4a) 移除「一键导入示例码」按钮行 ----
rep(
    "+'<button class=\"btn btn-sm\" onclick=\"roleCodeSeedDemo()\">一键导入示例码'+(roleCodesSeedMissing(codes)?('（缺 '+roleCodesSeedMissing(codes)+' 条）'):'（三条齐备）')+'</button>'",
    "",
    "4a_示例按钮移除",
)

# ---- 4b) 提示文案改为只读说明 ----
rep(
    "+'<span style=\"font-size:12px;color:var(--mut)\">只补缺失，不覆盖已有。</span>'",
    "+'<span style=\"font-size:12px;color:var(--mut)\">历史 H- 码只读，不再新增示例码。</span>'",
    "4b_提示改文案",
)

# ---- 5) 空码表引导块：去掉"请在上方发码"与第二个示例码按钮 ----
rep(
    "return '<div style=\"font-size:13px;color:var(--mut);line-height:1.8\">暂无角色授权码，请在上方发码。</div>'",
    "return '<div style=\"font-size:13px;color:var(--mut);line-height:1.8\">暂无历史角色授权码。旧 H- 码已停用，新增请到「发码中心 → 角色权益」。</div>'",
    "5_空表引导文案",
)
rep(
    "+'<button class=\"btn btn-sm btn-pri\" onclick=\"roleCodeSeedDemo()\">一键导入示例码</button>'",
    "",
    "6_空表示例按钮移除",
)

with open(SRC, "wb") as f:
    f.write(b)

print("WROTE", SRC)
print("md5", hashlib.md5(b).hexdigest())
print("bytes", len(b), "CRLF", b.count(b"\r\n"), "bareLF", b.count(b"\n") - b.count(b"\r\n"))
