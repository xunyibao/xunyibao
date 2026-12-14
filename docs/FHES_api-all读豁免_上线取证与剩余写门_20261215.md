# FHES /api/all 读豁免上线取证 + 剩余写门发现（2026-12-15）

## 本轮改动（第 1 条，已上线）
按主理人「走第 1 条，把 /api/all 加入豁免白名单」授权，对 relay server.js 做两处一致性改动：
1. `READ_TOKEN_EXEMPT` 增加 `'/api/all'`（原来含 productcode/verify、override、override/hist、acq、users、health）。
2. `/api/all` 分支的 B3 owner 行级过滤加 `&& !_allIsExempt` 跳过条件（与 401 闸同一豁免判据）——否则匿名读回的 submits 会被过滤成残缺，破坏「六读链依赖匿名全量读」（server.js 458 行注释原意）。

- 改动前 server.js `a1921461`/358,818B → 改动后 `723e24ec`/359,060B；CRLF 保真（loneLF=0），node --check 通过。
- 备份 `_bak_api_all_exempt_20261215/server.js.before`（a1921461）；补丁脚本 `_api_all_exempt_patch.js`；诊断脚本 `_authcode_repro*.js`。
- 整目录 node 部署到 VTpCS（xunyibao-test / wbapp_VTpCS5dkUaWmo6a6m2t7S9）：verified=true / http-service / sandbox d4946504… / 链接不变；genie 仍整目录映射（无 entryHtml）。顾问端页面 public/index.html 仍 `43b7de6c` 未回退。

## 取证（全绿）
- `/api/all?sharecode=...` 匿名：**改动前 401 → 改动后 HTTP200**，返回 5 集合全量（1,629,493B），submits 保留 `fhes_role_grants`（核销所需）。
- 本地副本验证：匿名 /api/all 200 全量、verify 豁免通、非豁免写端点无 token 仍 401（鉴权隔离未误伤）。
- `/api/productcode/verify?code=Q9MCE3BKZKLPNPJP&kind=role`：仍豁免，HTTP200 `ok:1,matched:true`。
- 写端点 `POST /api/productcode` 无 token：仍 401（未误伤）。
- health `fhes-sync-bridge ok (cloud=on)`；bootinfo sqlite users7/events9/cloud=true/v1.1.11。
- 双端页面 md5 不变：ADV `43b7de6c`、CLI `250c55ea`。旁链 CLI 零误伤。
- 真实浏览器完整核销链：offline 提示**已消失**；链走到 verify 成功（ok:1）→ /api/all 200 → submit 写阶段。

## 新发现：核销链还剩第二道「写门」（未处理，超出第 1 条范围）
真浏览器核销最终报 `nouid`「请先登录云端账号后再开通角色」。定位：
- 前端 `roleGrantPost` → `apiPostRetry('/api/submit/fhes_role_grants')`，写返回 401 时 `_c.authReject=true` → 报该文案。
- 后端 `POST /api/submit/:key`（server.js 1901 行）是**硬编码** `await verifyUserSession(req,true)`，**不受 READ_TOKEN_EXEMPT 豁免**（豁免白名单只对 GET 读端点生效）。
- 跨云不匹配（根因同前）：客户端 CLI 短信登录走 **lrDReX 云**（`wbpk_lrDReX…e043KRaQ9iuHZ3R6c`），token 由该云签发；后端 `verifyUserSession` 只校验 **xunyibao-test**（wbpk_VTpCS）+ **xunyibao-family-health**（wbpk_6QA9X），**不含 lrDReX** ⇒ 客户端 token 过不了写门 → 401。
- 注：核销链里 submit 先发 OPTIONS 预检（204）再 POST（401），204 非写入成功。

⇒ **结论**：第 1 条解决了「读授权 offline」，但真实短信登录用户要完成角色开通，还需处理写门鉴权（让后端认可 lrDReX token，或让角色授权写走豁免通道）。这属于动鉴权内核/写侧，超出本次授权范围，未改。

## 状态
- 未改任何前端代码；未碰鉴权内核写侧；未动其他域；未推 GitHub。
- 新码 `Q9MCE3BKZKLPNPJP` 有效（verify ok:1），无需重发。
