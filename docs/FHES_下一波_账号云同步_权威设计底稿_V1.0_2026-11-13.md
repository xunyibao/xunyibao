# FHES 账号云同步（Plan B）· 权威设计底稿 V1.0

> 文号：FHES_下一波_账号云同步_权威设计底稿_V1.0_2026-11-13
> 真源：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/publish-client-v412/fhes-workspace.html`
> 当前基线：V5.0.36 / md5 `<TOKEN_REDACTED>` / 1,810,373B / 纯 CRLF
> 目标版本：V5.0.37
> 配套任务（拟）：#238 设计落码 / #239 升版四戳 / #240 六副本同步 / #241 门禁子集 / #242 部署授权（待主理人显式授权）

---

## 0. 需求原文（主理人 2026-11-13）

> 账号云同步，让家庭数据随账号上云、跨设备自动同步，且登录的时候要判断是老用户还是新用户，不能重复建档。

拆为三条可验收项：

| 编号 | 需求 | 验收判据 |
|---|---|---|
| B1 | 家庭数据随账号上云 | 同账号在任意设备写入的家庭/成员数据，云端 `selfData` 记录 key 稳定，可被其它设备 `pullSelfCloud` 拉回 |
| B2 | 跨设备自动同步 | 设备 A 改动家庭数据后，设备 B（同账号）在 `startGlobalSync`（2.5s 轮询 + 登录即拉）内收敛到同一份数据 |
| B3 | 老/新用户判定 + 不重复建档 | 登录时用 `otp.isExistingUser` 区分；同云账号在任何浏览器只产生一条本地用户记录，不产生随机 id 副本 |

---

## 1. 现状代码测绘（行号取自 V5.0.36 真源）

### 1.1 身份两轨
- **本地身份 `lu`**（不稳定）：`authAfterLogin`(:15956) 中 `lu.id=(u&&u.id)||uid()`；`uid()`(:977)＝`'U'+Date.now().toString(36)+Math.random()…`，每浏览器每次新建皆不同。
- **云身份 `cu`**（稳定）：`fhesAuth()`(:15830) 返回 `c.auth`；登录后 `qtAcctAfterLogin`(:15988) 置 `qtAcctState().uid = u?u.id:null`（:15990），且 `profiles.upsert({id:a.uid,…})`(:15995) 以稳定云 uid 建键。二者同源，但**本地命名空间从未使用 `cu`**。

### 1.2 命名空间锁定在本地 id
| 函数 | 行 | 当前命名空间 |
|---|---|---|
| `setKeys(user)` | :987–:1005 | `PREFIX+'u_'+user.id+'_'`（用 `lu.id`） |
| `isSyncKey(u,k)` | :962 | `PREFIX+'u_'+((u&&u.id)||'')+'_'` |
| `selfCloudData()` | :18859 | `var pre=PREFIX+'u_'+u.id+'_'` |
| `pushSelfCloud()` | :19130 | `apiPost('/api/user/'+u.id,{id:u.id,…})` |
| `pullSelfCloud(users)` | :19137 | `users[u.id]||users[u.phone]` |

→ 结论：本地所有 `u_<id>_*` 键（含 `KEYS.family`＝`u_<id>_family`、fid 镜像）与云端 `selfData` 记录，全部以**不稳定本地 id** 为锚。跨浏览器拿到不同 `lu.id` ⇒ 不同家庭库、云端不同记录。

### 1.3 同步引擎（可复用，无需重写）
- `startGlobalSync()`(:18732)：登录后 `enterApp`(:1135) 启动；每 2.5s `globalSync(true)`(:18749)，并监听 `bcastSync` 即时刷新。
- `globalSync()`(:18650)：`apiGet('/api/users')` → `pullSelfCloud(users)`(:18692) + 合并云端用户入本地 `getUsers()`(:18705)。
- `pullSelfCloud(users)`(:19135)：按 `u.id` 取云端 `selfData` → `arbitratePull` 合并回本地。
- `pushSelfCloud()`(:19117)：`selfCloudData()` → `arbitratePush` → `apiPost('/api/user/'+u.id,…)`；`schedulePushSelf()`(:19134) 3s 防抖，已在 `saveFam→saveStore`(:1389) 等家庭写点广泛挂载（:1188/:1200/:2866/:3202/:3957/:15457/:18889/:18918/:18924/:19379/:19445/:22354）。

→ 同步管道本身健全，只需把"锚"从 `lu.id` 换为稳定云 `cu`，即可让管道在账号维度收敛。

### 1.4 老/新用户信号已由 SDK 提供
- `authSmsVerify()`(:15949) 调 `a.verifyOtp({…,isExistingUser:_authOtp.isExistingUser,…})`；`_authOtp.isExistingUser` 来自 OTP 请求回执(:15934)。`qtAcctVerify`(:15981) 同构。
- `authAfterLogin(u,otp,name)`(:15956) 收 `otp` → `otp.isExistingUser` 可直接判定老/新。

---

## 2. 根因精确定位

家庭数据"绑定浏览器而非账号"的根因 = **同步命名空间锚定在每浏览器本地随机 `lu.id`，而非稳定云 `cu`**。表现为：
1. 新浏览器首次登录 → `getUsers()` 无匹配 phone → `lu.id=uid()`（随机）→ 家庭库 `u_<随机>_family` 为空；
2. `pushSelfCloud` 把数据推到云端 `/api/user/<随机>`，与另一浏览器的 `<随机2>` 互不相交；
3. `pullSelfCloud` 按 `u.id=<随机>` 取云端 → 永远取不到对方的库。

→ 修复方向不是重写同步，而是**让命名空间与云身份 `cu` 绑定 + 登录时把 legacy 随机 id 数据迁移到 `cu` + 用 `otp.isExistingUser` 去重建档**。

---

## 3. Plan B 设计

### 3.1 稳定身份解析器（新增，单点真理）
新增函数（置于 `isSyncKey` 附近，:962 后）：
```
function cloudUid(){
  try{ var s=qtAcctState(); if(s&&s.uid) return s.uid; }catch(e){}
  try{ var u=curUser(); if(u&&u.uid) return u.uid; }catch(e){}
  return null;
}
```
解析优先级：`qtAcctState().uid`（登录后由 `qtAcctAfterLogin` 稳定写入）> `curUser().uid`（本地冗余备份）> null。

### 3.2 命名空间改用 `cu`
| 函数 | 行 | 改为 |
|---|---|---|
| `setKeys(user)` | :987 | `var nid=(user&&(user.uid||user.id))||''; ... PREFIX+'u_'+nid+'_'` |
| `isSyncKey(u,k)` | :962 | `var nid=(u&&(u.uid||u.id))||''; return !!k&&(k.indexOf(PREFIX+'u_'+nid+'_')===0||k.indexOf(FID_PREFIX)===0);` |
| `selfCloudData()` | :18859 | `var nid=(u.uid||u.id); var pre=PREFIX+'u_'+nid+'_';` |
| `pushSelfCloud()` | :19130 | `apiPost('/api/user/'+nid,{id:nid,…})`（`nid=u.uid||u.id`） |
| `pullSelfCloud(users)` | :19137 | `var nid=(u.uid||u.id); var rec=users[nid]||users[u.phone];` |

> 关键点：`curUser()` 返回的 `u` 经 3.3 迁移后必然带 `uid`，故 `u.uid||u.id` 永远解析到稳定 `cu`。

### 3.3 登录/恢复时迁移 legacy 随机 id → `cu`（单点，enterApp 顶部）
新增 `ensureUserCloudUid(user)`（置于 `enterApp` 前，:1117 前），在 `enterApp` 首行调用：
```
function ensureUserCloudUid(user){
  if(!user) return user;
  var cu=cloudUid();
  if(cu && user.id!==cu){
    var oldPre=PREFIX+'u_'+user.id+'_', newPre=PREFIX+'u_'+cu+'_';
    for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);
      if(k&&k.indexOf(oldPre)===0){var nk=newPre+k.substring(oldPre.length);
        try{localStorage.setItem(nk,localStorage.getItem(k));localStorage.removeItem(k);}catch(e){}}}
    user.id=cu; user.uid=cu;
    var us=getUsers(); for(var j=0;j<us.length;j++){if(us[j].phone===user.phone){us[j]=user;break;}} setUsers(us);
    save(AU.session,cu);
  } else if(cu && !user.uid){ user.uid=cu; }
  return user;
}
```
- **幂等**：迁移后 `oldPre` 不再存在，重复进入无副作用。
- **覆盖两条入口**：`enterApp` 被登录路径(:15968 `authAfterLogin`)与恢复路径(:1050/:1102/:22342)共用 → legacy 已登录会话在下一次 `enterApp` 即收敛到 `cu`（前提是 `qtAcctState().uid` 已就绪；首屏若未就绪则延后至下次登录/刷新，不丢数据）。
- `enterApp`(:1117) 第一行插入 `user=ensureUserCloudUid(user);`，其后 `save(AU.session,user.id)`/`setKeys(user)`/各渲染照常，`user.id` 此时已是 `cu`。

### 3.4 老/新用户判定 + 不重复建档（`authAfterLogin` :15956）
改动要点：
```
function authAfterLogin(u,otp,name){
  var phone=(otp&&otp.phone)||'';
  var cu=(u&&u.id)||null;                       // 稳定云 uid（verifyOtp 回执）
  var us=getUsers(),lu=null,isNew=false;
  // ① 先按云 uid 去重（跨浏览器同账号唯一本地记录）
  if(cu){ for(var i=0;i<us.length;i++){ if(us[i].uid===cu){lu=us[i];break;} } }
  // ② 再按 phone 去重（兼容 cu 未知的老记录）
  if(!lu){ for(var i=0;i<us.length;i++){ if(us[i].phone===phone){lu=us[i];break;} } }
  if(!lu){
    isNew=true;
    lu={id:cu||uid(),uid:cu||null,name:name||('用户'+phone.slice(-4)),phone:phone,pass:'',ph:'',gender:'',age:'',emergencyName:'',emergencyPhone:'',createdAt:Date.now()};
    us.push(lu);setUsers(us);
    apiPost('/api/user/'+lu.id,{id:lu.id,name:lu.name,phone:phone,gender:'',age:'',ph:'',registeredAt:Date.now()});
  } else {
    // 已存在：补写 cu（若此前缺），绝不新建重复记录
    if(cu && !lu.uid){lu.uid=cu;}
    if(name&&name!==lu.name){lu.name=name;}
    setUsers(us);
  }
  save(AU.session,lu.id);
  // ③ 老/新判定以 SDK isExistingUser 为准（优于本地 isNew 猜测）
  var existing = !!(otp&&otp.isExistingUser);
  qtAcctAfterLogin(u,{phone:phone});            // 内部置 qtAcctState().uid=cu，写 profiles
  enterApp(lu);
  showToast(existing? ('欢迎回来，'+lu.name) : (isNew?('注册成功，欢迎 '+lu.name):('欢迎回来，'+lu.name)));
}
```
- **不重复建档**：① 按 `cu` 命中即复用，② 按 phone 命中即复用，③ 仅当二者皆无才 `uid()` 新建；`profiles.upsert({id:cu})`(在 `qtAcctAfterLogin`) 幂等，云端不重。
- **老/新判定**：`otp.isExistingUser`（SDK 权威）驱动问候语；本地 `isNew`（phone/cu 均未命中）仅作兜底。

### 3.5 跨设备自动同步（复用既有管道，无需新增）
- 登录即：`enterApp`→`startGlobalSync`→`globalSync(true)`→`pullSelfCloud(users)` 按 `cu` 拉取云端 `selfData`（含 `u_<cu>_family` 与 fid 镜像）合并本地。
- 改动即推：家庭写点已挂 `schedulePushSelf()`→`pushSelfCloud()`，现以 `cu` 为 key 推到云端同一记录，2.5s 轮询 + `bcastSync` 即时刷新双保险。
- 因 `cu` 跨设备恒一致，`users[cu]` 成为账号级唯一真相源，B1/B2 自然成立。

---

## 4. 改动清单（精确落码坐标）

| 区 | 函数/位置 | 行 | 动作 |
|---|---|---|---|
| 新增 | `cloudUid()` | :962 后插入 | 稳定云 uid 解析器 |
| 新增 | `ensureUserCloudUid(user)` | :1117 前插入 | legacy 随机 id→cu 迁移（幂等） |
| 改 | `enterApp` | :1117 首行 | `user=ensureUserCloudUid(user);` |
| 改 | `setKeys` | :987 | `nid=(user.uid\|\|user.id)` |
| 改 | `isSyncKey` | :962 | `nid=(u.uid\|\|u.id)` |
| 改 | `selfCloudData` | :18859 | `nid=(u.uid\|\|u.id)` |
| 改 | `pushSelfCloud` | :19130 | `nid=u.uid\|\|u.id` 用于 apiPost |
| 改 | `pullSelfCloud` | :19137 | `nid=(u.uid\|\|u.id)` 用于 users 查找 |
| 改 | `authAfterLogin` | :15956 | 3.4 去重 + 老/新判定 |

> 字符数影响：净增约 0.9–1.2KB（在中文字符 + 函数体）。资产闸余量当前 39,627B，升版后须仍 ≤1,850,000B（纯客户端文件由 `_preflight_local133.js` 负责）。

---

## 5. 升版 V5.0.37（四戳 + 指纹 + 两门禁引用）

沿用 #234 范式（已实证 md5 不变项：`fhes_sku_export.js` 仅对 `FHES_SKU` 计 md5，`bf561b9e…` 不变，仅改 `version`）：
1. 四戳：
   - :297 页脚 `FHES 客户端 V5.0.37`
   - :493 `version:'V5.0.37'`（config）
   - :505 `FHES_CHANGELOG` 头插 `V5.0.37 ① 账号云同步：家庭数据随稳定云账号上云、跨设备自动同步；登录以 isExistingUser 判定老/新用户并去重建档。;`
   - :7452 `version:'V5.0.37'`（REPORT_BASELINE）
2. `fhes_sku_fingerprint.json`：`version`→`V5.0.37`（md5 不变 `bf561b9e…`）。
3. `contract_points.json:62`：`cmd`→`node _preflight_local133.js V5.0.37`。
4. `_verify_cloud_sep.js:108`：断言⑧改为 `version:'V5.0.37'`。

---

## 6. 六副本同步（#240）
真源改完 → `cp -p` 到其余 5 副本（包根 `fhes-workspace.html`、`publish-personal/{index,family}.html`、`publish-client/fhes-workspace.html`、`web-client/family.html`、外加第 6 副本按 #9 既有清单）。校验：6 副本 md5 全等、纯 CRLF（bareLF=0）、资产闸 ≤1,850,000B。**禁跑 `_sync_all92.js`**（覆盖 487B 跳转壳）。

---

## 7. 门禁子集（#241，全绿方可部署）
- `_preflight_local133.js V5.0.37`：68/68（四戳 + 纯 CRLF + 资产闸）
- `_verify_cloud_sep.js`：30/30（含⑧版本戳）
- `_verify_wypool_equiv.js`：11/11（副本等价）
- `webclient_slot` 门禁：26/26
> 注：纯客户端文件不进 `_verify_advisor_slot.js` ZERO_REG（仅锁顾问端）。

---

## 8. 部署授权闸门（#242，铁律）
- 源：`publish-personal/` → 6QA9X（`xunyibao-family-health.app.workbuddy.host`，`?sharecode=KZGFZR2XWI`）。
- 必走 `_preview_6qa9x_deploy.js` 预演（真实 INSERT→SELECT→DELETE 走 6QA9X；4 项绑定断言须 PASS；沙箱空 localStorage 下匿名 INSERT 报 42501 为既有产物，非回归）。
- **任何部署须主理人当轮显式授权**（与 #237 同闸门）。

---

## 9. 验证方案（B 方法，铁律：真实 JWT 仅主理人 Console 执行）
助手交付自包含探针 + 判读，token 不出浏览器：
1. **跨设备收敛实证**：设备 A（账号 X）写入家庭成员 → 设备 B（同账号 X，另一浏览器）登录后 `pullSelfCloud` 应拉回同一 `u_<cu>_family`；判据 `status===200 && !json.unavailable && 云端 selfData 含该成员 fid`。
2. **老/新判定实证**：首次 OTP（isExistingUser=false）问候"注册成功"；二次同号 OTP（isExistingUser=true）问候"欢迎回来"，且 `getUsers()` 中该 phone 仅一条（uid===cu）。
3. **不重复建档实证**：三浏览器各登录同号 → 本地 `getUsers()` 各仅一条、uid 相同；云端 `profiles` 仅一条（upsert 幂等）。
4. **负向**：未登录/空 token 调 `/api/user/<cu>` 应 401（既有守卫，非本次改动范围，仅回归确认）。

---

## 10. 风险与回滚
- **风险 R1（迁移竞态）**：`ensureUserCloudUid` 在 `qtAcctState().uid` 未就绪的首屏可能跳过；缓解＝幂等 + 下次登录/刷新必收敛，不丢数据。
- **风险 R2（双写孤儿）**：legacy 随机 id 的云端 `/api/user/<随机>` 记录遗留；缓解＝无害（被 `cu` 记录取代），可后续清理脚本（不在本轮）。
- **回滚**：保留 `_bak_l1_20261113/` 式备份；若线上异常，`publish-personal/` 回退 V5.0.36 源重部署 6QA9X。

---

## 11. 挂起 / 后续（非本轮）
- G2 激活验证（真实家庭绑定后 family_id 落点，零代码改动，待真实数据）。
- legacy 云端孤儿记录清理（可选，另轮）。
- 若主理人要求"即时合并历史多设备数据"，需在 `authAfterLogin` 增加"按 phone 拉取所有 cu 候选记录并 `arbitratePull` 合并"——本轮默认不引入，待裁决。

---

## 12. 裁决请求（待主理人确认）
1. 是否按本底稿落码 V5.0.37（含 3.1–3.4 全部改动）？
2. 老/新用户问候语是否采用 SDK `isExistingUser`（推荐，见 3.4）？
3. 是否授权 #242 部署 6QA9X（需部署前 `_preview_6qa9x_deploy.js` 预演 PASS）？
