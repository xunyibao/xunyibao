# FHES 发码期限灵活可配 + 登录免重输 + 临期提醒 · 实施对账底稿 V1.0

> ⚠️ **历史口径 · 已被 V5.0.41 追认（2026-11-17）**：本文件记录 2026-11-07（V5.0.26 批次）当时状态，保留作历史留档，**不作现状依据**。现行口径以 `docs/FHES_产品码与角色码模块_文档升版追认声明_V5.0.41_V1.0.md` 及 V5.0.41 真码为准：角色授权态仍为内存镜像 + 四本地键 + 统一 300s TTL；本文门禁版本参数（V5.0.26 / 65-65）已失效。

> 版本：V5.0.26 批次延续 · 日期：2026-11-07（续「激活与角色码消费」轮）
> 真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 本底稿为「实质整改」阶段权威源；代码为权威，文档与代码不一致时以代码为准。
> 所有**部署**（6QA9X 客户端 / lrDReX relay）须经主理人当轮显式授权（本轮已授权双端部署）。

---

## 0. 三项需求与根因（代码为权威源）

| # | 主理人诉求 | 根因（代码实证） |
|---|-----------|------------------|
| 1 | 发码中心部分产品有使用/激活期限（如「家庭主理人」「创业者」按年），须灵活可配、不能写死 | `pcGenerate` 生成码 payload 未带 `valid_from/valid_until/max_uses`；relay `verify` 不校验期限，过期码仍 `matched:true`。 |
| 2 | 客户输入角色权益码后再次登录仍须重输（不对），应持久保持，除非设定日期权限过期 | 新 16 位 `kind=role` 码的有效期只存 relay `productcodes`；`roleMirrorApply` 仅从旧表 `fhes_role_codes` 建 `codes[code]`，新码不进内存镜像 → 重登录 `codes[code]` 为 undefined → `roleGrantOf` 判 `revoked`，被迫重输。 |
| 3 | 「产品到期前提醒」功能须再核对是否落地，未落地则落地且与现有规则匹配 | 会员/家庭组到期提醒已落地（`memberRenewStatus` L6788 + `renderMineCeo` L5599，复用 `RENEW_REMIND_DAYS=30`）；**角色码 `validTo` 临期提醒原本缺失**。 |

### 0.1 设计决策（AskUserQuestion 拍板）
| 维度 | 决策 |
|------|------|
| 有效期默认值 | **按年默认 + 可改**：家庭主理人/创业者默认 365 天；其余默认 0=长期；发码时均可手填任意天数。产品主数据加 per-product `validDays`，选产品时自动带出。 |
| 部署授权 | **授权双端部署**：本地门禁全绿后，授权客户端 6QA9X + 顾问端/relay lrDReX 双端重发上线 + 线上取证 + 文档沉淀。 |

---

## 1. 双端改动清单

### 1.1 relay 服务端 `fhes-relay-svc/server.js`（Task #57 · 已完成）
- **`/api/productcode/verify`**（原 L205-212）重写：服务端**强制校验** `valid_from/valid_until/max_uses/used_count/status`；
  - `status!=='active'` → `matched:false, reason:'revoked'`
  - `valid_from>now` → `reason:'notyet'`（未生效）
  - `valid_until>0 && now>valid_until` → `reason:'expired'`
  - `max_uses>0 && used_count>=max_uses` → `reason:'used'`
  - 通过 → `matched:true`；`resolved` 回传 `validFrom/validTo/maxUses/usedCount/boundUid`。
- **POST `/api/productcode`**（原 L281-296）落库补全：`status/valid_from/valid_until/max_uses/used_count/bound_uid`（原仅落 7 列，现补全 13 列）。

### 1.2 relay UI `fhes-relay-svc/public/index.html`（顾问端真源，Task #58 · md5=`503a44b8`）
- 发码中心表单（`renderProdCode`）：生成按钮前新增「有效期(天,0=长期;家庭主理人/创业者默认365)」`pcValidDays` 与「可用次数(0=不限)」`pcMaxUses` 两输入框。
- `pcRole` 加 `onchange="pcRoleDefault()"`、`pcProduct` 加 `onchange="pcProductDefault()"`；catalog `<option>` 加 `data-vd` 属性。
- 新增 `pcRoleDefault()`（family/entrepreneur→365，其余→0，仅当前为 0 时默认）+ `pcProductDefault()`（读选中 option 的 `data-vd`，>0 则填入 `pcValidDays`）。
- `pcTab`/catalog 加载回调调用 `pcProductDefault()/pcRoleDefault()` 智能带出默认值。
- 角色码警告框由「仅落库无消费入口」改为「现已生效：客户在客户端「我的→角色授权」输入即可开通，过期/用尽服务端强制校验」。
- `pcGenerate`（L10864）：读 `pcValidDays/pcMaxUses` 算 `valid_from=Date.now()`、`valid_until=vdays>0?now+vdays*86400000:0`，payload 补 `valid_from/valid_until/max_uses/used_count:0/bound_uid:''`；结果 tag 与 toast 显示有效期/次数。
- 产品主数据 `pmBaseList`（L1299）记录加 `validDays`；云覆盖层 extra 记录加 `validDays`；`renderProdMaster` 表格加「有效期(天)」列（`.pm-vdays` 可编辑 input）；`pmSaveAll/pmAddProduct/pmInitCatalog48` 均写 `validDays`；CSS grid 6→7 列。

### 1.3 客户端真源 `publish-client-v412/fhes-workspace.html`（Task #59 · md5=`28124bf5`）
- **E8 `roleGrantShape`**（L11031）：返回对象新增 `validFrom/validTo/maxUses/boundUid`。
- **E9 `roleMirrorApply`**（L11051）：建完 `grants` 后新增 `for(k in grants){...}` 循环，由授予记录 `grants[k]` 回填 `codes[g0.code]=roleCodeShape({...,validFrom/validTo/maxUses/boundUid})` —— **核心修复点2**，使新码有效期进入内存镜像、跨登录持久化、`validTo` 过期才失效。
- **E10 `roleGrantPost`**（L11240）：签名改 `(uid,role,code,codeVer,meta)`，`roles[role]` 写入 `validFrom/validTo/maxUses/boundUid`。
- **E11 `roleCodeRedeemNew`**（L11335）：按 relay verify 回传 `resolved` 的 `validFrom/validTo/maxUses/usedCount/boundUid` 做本地二次校验，并把 `_meta` 传给 `roleGrantPost`。
- **E14 `roleCodeExpiryRemind`**（L11510，新增，点3 落地）：扫描 `ROLE_GRANT_MEM.codes` 中 `validTo`，距到期 ≤ `RENEW_REMIND_DAYS`(=30) 天则 `showToast` 提醒；仅展示，不参与放行。
- **E12 `roleGateBoot`**（L11529）：`roleGrantPull(false)`→`roleGrantPull(true)`（**强制登录联网恢复**镜像，修复点2 恢复不可靠）；调用 `roleCodeExpiryRemind()`；`roleLandingRestore`：`granted` 直达、`expired` 提示「已到期请重新输入激活码」+弹码窗、否则弹码窗。
- **E13 `roleSwitchTo`**（L11772）：新增 `else if(g.why==='expired')` 分支（提示到期 + 弹 `openRoleCodeModal`）。

---

## 2. 构建管线修正（关键 · 防源漂移）

本轮在 `fhes-relay-svc/public/index.html` 直接改了顾问端真身（该文件即顾问端/relay 部署件），但据铁律「顾问端真源 `src/consultant/app.js` → `_rebuild_cons_p202.js` → `publish-consultant/fhes-consultant-platform.html` → cp 到 `publish-advisor/index.html` + `fhes-relay-svc/public/index.html`」，`fhes-relay-svc/public/index.html` 应为源构建产物副本。直接改它导致 `src/consultant/app.js` 与部署件**漂移**，`_preflight_consultant_src.js` 的 `ONLINE_MD5` 锁 + A2/B2/B3 全红。

**合规修复（支持机制）**：运行 `node _recover_consultant_src.js`，以当前 `publish-consultant/fhes-consultant-platform.html`(=`503a44b8`) 为唯一权威源，反解 `reverseFbin` + 拆解三段写回 `src/consultant/{styles.css,app.js,index.html}`（app.js → 848,407B / `c2bebe61`），使源重新成为单一事实源。

---

## 3. 同步与字节一致（CRLF · 不压 CSS）

### 3.1 客户端 5 副本 + 真源共 6 处全等
`cp -p publish-client-v412/fhes-workspace.html` →
包根`/fhes-workspace.html` + `publish-client/` + `publish-personal/family.html` + `publish-personal/index.html` + `web-client/family.html`
→ 全部 **md5=`6a246d79`**，字节一致（含本批「角色授权码兑换成功但界面未切换」Bug 修复，见 §7）。

### 3.2 relay 2 副本 + 真源共 3 处同源
`cp -p fhes-relay-svc/public/index.html` → `publish-advisor/index.html` + `publish-consultant/fhes-consultant-platform.html`
→ 全部 **md5=`503a44b8`**（909,270B），与 `src/consultant/app.js` 构建产物逐字节等价（`_preflight_consultant_src.js` A2/B2/B3 全绿）。

---

## 4. 门禁结论（本地闭环）

| 门禁 | 结果 | 备注 |
|------|------|------|
| `_preflight_local133.js` (V5.0.26) | **65/65 ALL PASS** | 含顾问端源漂移守卫（recover 后 5/5） |
| `_verify_advisor_slot.js` | **24/24 ALL_PASS** | A23 ZERO_REG 基线刷新为本轮 4 文件新 md5 |
| `_verify_cloud_sep.js` | **30/30 PASS** | 双云隔离未受影响 |
| `fhes_release_gate.js` | **RED**：PASS=17 / FAIL=1 | 唯一 FAIL=`sep01_live_proof`（线上 6QA9X 仍为上一轮 `7f0f6307`，未部署本轮 `6a246d79`）——属「未部署」预期态，非代码回归。其余 17 契约点全 PASS（含 `consultant_md5_lock` 已刷新 `503a44b8`）。 |

### 4.1 同步刷新的本地锁
- `contract_points.json` `consultant_md5_lock.expectMd5`：`084804da…` → `<TOKEN_REDACTED>`
- `_preflight_consultant_src.js` `ONLINE_MD5`：`084804da…` → `<TOKEN_REDACTED>`
- `_verify_advisor_slot.js` `ZERO_REG`：4 文件基线（src/consultant/app.js `c2bebe61`/848407B、publish-consultant `503a44b8`/909270B、fhes-relay-svc `503a44b8`/909270B、contract_points.json `f9227617`/9749B）
- relay `server.js` 语法校验通过（纯 Node 文件，`node --check` OK）。

---

## 5. 部署与线上取证（✅ 已部署上线 · 2026-11-07 续轮）

genie 标记已正确指向部署源（无需改动）：
- 客户端 6QA9X：`.wbapp_6QA9X2U5Kqo9y3DJ62Ehxf.genie` → `localDir=publish-personal`（入口 `index.html`=全量 app `6a246d79`）。
- relay lrDReX：`.wbapp_lrDReXkYidh0zgWetbmYVG.genie` → `localDir=fhes-relay-svc`（含 `server.js`，deployAs=http-service，`503a44b8`）。

部署动作（平台触发后）：
1. 客户端 6QA9X 重发 `publish-personal/`；relay lrDReX 重发 `fhes-relay-svc/`。
2. 线上取证：`sep01_live_proof` 重跑应转 21/21 GREEN（线上 family.html md5 对齐 `6a246d79`；真实 Origin INSERT→SELECT→DELETE 走通 6QA9X）；relay `/api/productcode/verify` 过期码 → `matched:false,reason:'expired'`；角色码端到端（发码→登录恢复→过期重输→**首次兑换即时切到「已开通」工作台，验证 §7 Bug 修复**）实证。
3. `fhes_release_gate.js` 预期 **18 PASS/0 FAIL/0 WARN GREEN**。

> ⚠️ 部署工具报 `SITES_START_FAILED`(port 探测) 可能是假报警；须穿透 CDN 实际取证证伪，不可当真失败。

### 5.1 ✅ 部署实证（2026-11-07 续轮 · 经 workbuddy_sites_deploy 复用既有 .wbapp 上线）
- 客户端 6QA9X：`publish-personal/` → 全量 app `6a246d79`（1,795,659B），shareLink `https://xunyibao-family-health.app.workbuddy.host/`。
- relay lrDReX：`fhes-relay-svc/` → `503a44b8`（909,270B，`deployedAs=http-service`），shareLink `https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY`。
- `fhes_release_gate.js` 重跑：**18 PASS / 0 FAIL / 0 WARN GREEN**（sep01_live_proof 21/0 转绿）。
- relay 线上复测：`/api/health`→`fhes-sync-bridge ok (cloud=on)`；`/api/productcode/verify?kind=role`（无效码）→`{"ok":0,"matched":false}`（客户端真实调用方式验证通过）；`/api/notifications`、`/api/acq` 均 200 正常。
- §7 Bug 修复端到端：客户端已线上含乐观填充修复（`roleCodeRedeemNew` L11352），忠实逻辑仿真 Scenario B 已证 `roleGrantOf('family')` 即时 `granted:true`；浏览器侧「首次兑换即时切到已开通工作台」需主理人在线上 app 实兑一张家庭主理人码确认（代码层已闭环）。

---

## 6. 待办
- [ ] 平台触发双端部署（主理人已授权）。
- [ ] 部署后重跑 `fhes_release_gate.js` 取 `sep01_live_proof` GREEN，回填 §4 状态并刷新 `MEMORY.md §4` 当前线上状态。
- [ ] relay 无 DELETE `/api/productcode` 路由：删测试码须直连云库 DELETE `/.cloud/database/rest/fhes_relay_store?collection=eq.productcodes&key=eq.<CODE>`(204) + 重发 relay 清进程内存副本。

---

## 7. Bug 修复：角色授权码兑换成功但界面仍「尚未开通」

### 7.1 现象（主理人截图实证）
输入新生成的「家庭主理人」角色授权码，弹框提示"兑换成功"，但 R2 家庭工作台仍显示「家庭健康主理人 · 尚未开通」，未切换到已开通工作台。

### 7.2 根因（代码实证，禁止猜测）
调用链：`roleCodeSubmit`(L11661) → `roleSwitchTo(rrole,true)`(L11772) → `openRolePage('L2')`(L11932) → `canShowLevel('L2')`(L10718，已正确 OR `roleGrantOf('family').granted`) → `roleGrantOf`(L11168)。

- `roleGrantOf(role)`（L11193-11198）：当 `grants[role].state==='granted'` 时，仍要求 `codes[g.code]`（旧 `fhes_role_codes` 表镜像）存在，否则判 `revoked`。
- **新 16 位 `kind=role` 码走 relay `productcodes` 表，从不写入旧 `fhes_role_codes` 镜像** → `codes[code]` 恒为 undefined → `roleGrantOf('family')` 永远 `revoked` → `canShowLevel('L2')`=false → `openRolePage('L2')` 落到 `renderRoleLockedHtml('L2')`="尚未开通"。
- 弹框"成功"只因 `roleGrantConfirm` 校验的是 `grants` 表（已写入），与 `codes` 镜像判据脱钩。
- 叠加因素：首次兑换 `roleGrantConfirm` 重试 3 次若云端写未即时可见（写入延迟）则 `conf=false`，E9 反向回填尚未把新授予写进内存镜像即触发 `roleSwitchTo`，界面仍锁。

### 7.3 修复（客户端真源 `publish-client-v412/fhes-workspace.html`，`roleCodeRedeemNew` L11352 回调内）
在 `roleGrantConfirm(role,code,3)` 的 `.then` 中、当 `conf!==true` 时**乐观写入内存镜像**，确保 `roleSwitchTo→openRolePage` 即刻切到「已开通」工作台，不受云端读回竞态影响；后续 `roleGrantPull` 仍会以云端真值为准覆盖。

```js
if(conf!==true){
  try{
    if(!ROLE_GRANT_MEM.grants||typeof ROLE_GRANT_MEM.grants!=='object')ROLE_GRANT_MEM.grants={};
    ROLE_GRANT_MEM.grants[role]=roleGrantShape({role:role,code:code,codeVer:0,state:'granted',src:'client_redeem',at:Date.now(),by:'client',ver:1,validFrom:_meta.validFrom,validTo:_meta.validTo,maxUses:_meta.maxUses,boundUid:_meta.boundUid});
    if(!ROLE_GRANT_MEM.codes||typeof ROLE_GRANT_MEM.codes!=='object')ROLE_GRANT_MEM.codes={};
    if(!ROLE_GRANT_MEM.codes[code])ROLE_GRANT_MEM.codes[code]=roleCodeShape({code:code,role:role,status:'active',validFrom:_meta.validFrom,validTo:_meta.validTo,maxUses:_meta.maxUses,boundUid:_meta.boundUid});
    ROLE_GRANT_MEM.confirmed=true;ROLE_GRANT_MEM.online=true;ROLE_GRANT_MEM.checkedAt=Date.now();
  }catch(e){}
}
```
> 旧码路径 `roleCodeRedeem`(L11403) **不**加此填充：旧 `H-` 码本就写入 `fhes_role_codes` 镜像，`codes[code]` 已存在，无需乐观回填（避免重复/竞态逻辑）。

### 7.4 验证
- `_check_syntax.js` 客户端真源：`ALL OK`（script #1 OK 1396573 chars）。
- 6 副本 + 真源重 `cp -p` 同步：**md5 全部 `6a246d79`**（1,795,659B），字节一致。
- 本地四门禁全绿：preflight 65/65、advisor_slot 24/24、cloud_sep 30/30；release_gate 17 PASS/1 FAIL（唯一 FAIL=`sep01_live_proof`，因线上未部署本轮 `6a246d79` 属预期，非回归）。
- 线上实证待部署后由「角色码端到端」覆盖（首次兑换应即时切到「已开通」工作台）。
