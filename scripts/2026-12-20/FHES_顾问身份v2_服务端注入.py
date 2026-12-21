# -*- coding: utf-8 -*-
"""FHES 顾问身份体系统一 v2 · 服务端注入（relay server.js）
变更（bytes 层、CRLF 保真、唯一锚点断言）：
  1) loadAdvisorAllowlist 默认值：单 uid -> 云端实测在册 2 uid（212602/212675），env 可覆盖增补。
  2) __p3ResolveAdvisorCode resolved 审计补 resolved_uid_hash + roles_note（多角色口径说明）。
不改查码 role=eq.consultant（正确）、不改授权校验链、不改端口/配置。
"""
import sys
sys.stdout.reconfigure(encoding='utf-8')

P = r'E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud/server.js'

with open(P, 'rb') as f:
    b = f.read()

orig = b

def ascii_bytes(s):
    return s.encode('ascii')

# ---- 变更前行尾基线 ----
crlf0 = b.count(b'\r\n'); lf0 = b.count(b'\n') - crlf0; cr0 = b.count(b'\r') - crlf0
print('BEFORE bytes=%d CRLF=%d loneLF=%d loneCR=%d' % (len(b), crlf0, lf0, cr0))

# ===== 注入1：白名单默认值扩为在册 2 uid =====
old1 = ascii_bytes(
    "  if (raw === undefined) return ['2126755838533046272'];"
)
new1 = ascii_bytes(
    "  if (raw === undefined) return ['2126021601588674560','2126755838533046272']; // __FHES_ADVISOR_ALLOWLIST_V2__ "
) + '在册顾问(云端profiles实测2人); env 覆盖增补'.encode('utf-8')
c1 = b.count(old1)
assert c1 == 1, 'anchor1 count=%d' % c1
b = b.replace(old1, new1)

# ===== 注入2：注释更新（路径D 说明默认含2人）=====
old2 = '// 默认含主理人资深顾问 uid（zzq=2126755838533046272）；env 逗号分隔可增补；'.encode('utf-8')
new2 = (
    "// 默认含在册顾问 uid（云端profiles实测：212602 张之千 / 212675 zzq）；env 逗号分隔覆盖增补；"
).encode('utf-8')
c2 = b.count(old2)
assert c2 == 1, 'anchor2 count=%d' % c2
b = b.replace(old2, new2)

# ===== 注入3：resolved 审计补字段 =====
old3 = ascii_bytes(
    "  __p3Audit('advisor_code_resolved', ck, ck, { code_hash: __p3Hash(s) });"
)
new3 = ascii_bytes(
    "  __p3Audit('advisor_code_resolved', ck, ck, { code_hash: __p3Hash(s), resolved_uid_hash: __p3Hash(String(uid)), roles_note: 'user_roles_multi_role_ok' });"
)
c3 = b.count(old3)
assert c3 == 1, 'anchor3 count=%d' % c3
b = b.replace(old3, new3)

# ---- 变更后行尾必须完全一致（无裸LF/裸CR引入）----
crlf1 = b.count(b'\r\n'); lf1 = b.count(b'\n') - crlf1; cr1 = b.count(b'\r') - crlf1
print('AFTER  bytes=%d CRLF=%d loneLF=%d loneCR=%d' % (len(b), crlf1, lf1, cr1))
assert (lf1, cr1) == (lf0, cr0) == (0, 0), 'line-ending contamination!'

with open(P, 'wb') as f:
    f.write(b)

print('OK anchor1=%d anchor2=%d anchor3=%d delta=%+dB' % (c1, c2, c3, len(b) - len(orig)))
