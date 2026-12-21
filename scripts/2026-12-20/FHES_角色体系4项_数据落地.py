# -*- coding: utf-8 -*-
"""第3项数据落地：张之千 2126021601588674560 绑自己为客户。
精确 upsert relay 本地 sqlite（kv.users + kv.advisor_of），同步 data.json 容灾备份。
真实身份表（云端 user_roles/users/profiles）零改。支持 DRY_RUN=1 只读预演。"""
import os, sqlite3, json, hashlib, datetime

DBP = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\relay-data.db'
JSONP = r'E:\询祐阁文件\中间件\FHES家庭健康赋能系统\询易宝小程序-数据包\_publish_relay_newcloud\data.json'
UID = '2126021601588674560'
DRY = os.environ.get('DRY_RUN') == '1'

def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()

print('BEFORE db md5', md5(DBP), 'json md5', md5(JSONP))
c = sqlite3.connect(DBP)

# 只读确认现状
before_users = list(c.execute("SELECT data FROM kv WHERE collection='users' AND key=?", (UID,)))
before_adv = list(c.execute("SELECT data FROM kv WHERE collection='advisor_of' AND key=?", (UID,)))
print('existing users row:', before_users)
print('existing advisor_of row:', before_adv)
print('users count', c.execute("SELECT count(*) FROM kv WHERE collection='users'").fetchone()[0])
print('advisor_of count', c.execute("SELECT count(*) FROM kv WHERE collection='advisor_of'").fetchone()[0])

if not DRY:
    now = datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')
    # users: 保留已有字段，仅合并 bound_advisor_id（当前无该 key → 新建最小记录）
    u = json.loads(before_users[0][0]) if before_users else {'id': UID}
    u['bound_advisor_id'] = UID
    c.execute("INSERT INTO kv(collection,key,data,updated_at) VALUES('users',?,?,?) "
              "ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at",
              (UID, json.dumps(u, ensure_ascii=False, separators=(',', ':')), now))
    # advisor_of: B3-P0 可信顾问关系表，与 bind 端点同构
    a = json.loads(before_adv[0][0]) if before_adv else {}
    a['advisor'] = UID
    a.setdefault('src', 'manual_role_system_20261220')
    a.setdefault('boundAt', int(datetime.datetime.now().timestamp() * 1000))
    c.execute("INSERT INTO kv(collection,key,data,updated_at) VALUES('advisor_of',?,?,?) "
              "ON CONFLICT(collection,key) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at",
              (UID, json.dumps(a, ensure_ascii=False, separators=(',', ':')), now))
    c.commit()

    # 同步 data.json 容灾备份（结构与 kv 一致：JSON parse → 顶层对象按 collection.key）
    try:
        j = json.load(open(JSONP, encoding='utf-8'))
        # data.json 结构探测：dict of collections
        if isinstance(j, dict):
            j.setdefault('users', {})[UID] = u
            j.setdefault('advisor_of', {})[UID] = a
            with open(JSONP, 'w', encoding='utf-8') as f:
                json.dump(j, f, ensure_ascii=False, separators=(',', ':'))
            print('data.json synced')
    except Exception as e:
        print('data.json sync skipped:', e)

    # 验证
    vu = c.execute("SELECT data FROM kv WHERE collection='users' AND key=?", (UID,)).fetchone()
    va = c.execute("SELECT data FROM kv WHERE collection='advisor_of' AND key=?", (UID,)).fetchone()
    print('AFTER users:', vu[0])
    print('AFTER advisor_of:', va[0])
    print('users count', c.execute("SELECT count(*) FROM kv WHERE collection='users'").fetchone()[0])
    print('advisor_of count', c.execute("SELECT count(*) FROM kv WHERE collection='advisor_of'").fetchone()[0])
    print('AFTER db md5', md5(DBP), 'json md5', md5(JSONP))
c.close()
