# FHES · P2-S5 端到端取证 · 对账与回滚底稿 V1.0（2026-11-12）

> 配套：V1.1 增量 PRD / 增量架构设计 O-1 / 阶段 B 权威对账底稿 V1.0。
> 本文件记录 fid 归户串行阶段最后一环 P2-S5 的取证结果、不可自动化边界与回滚备。

## 0. 授权与铁律边界

- 主理人于 2026-11-12 经 AskUserQuestion 显式授权：「授权 P2-S5 端到端取证（推荐）」。
- 铁律约束：**零产品码消耗、零真实业务副作用、零真实云写残留**。
- 不可自动化约束（见 §4）：平台 OAuth 客户端绑定阻断服务端令牌换取（N1 已穷尽），
  **真实 JWT 无法在本环境 mint**，故「真实登录态用户闭环写」列为待真实用户联调复验项。

## 1. 取证范围与方法

| 子项 | 方法 | 云写 | JWT 需求 |
|---|---|---|---|
| Part A-lite · 真云 RLS（anon） | 直连 PostgREST 打 `fhes_fid_registry`（带网关头、无 Authorization、无 sharecode） | 否（被 RLS 拒） | 无 |
| Part C · 本地 relay + 本地 mock BaaS | 隔离起 relay（=部署态 server.js 1.1.3）+ 受控 mock BaaS，双身份 U_TEST / U_OTHER | 否（打 mock） | 受控假 JWT（mock 自签） |
| Live gate · 线上部署态闸口 | 直打已上线 lrDReX `/api/health` + `/api/fid/*` | 否 | 无 |

## 2. 结果明细

### 2.1 Part A-lite（真云 RLS · anon 阻断）✅
```
POST https://xunyibao-advisor-workbench.app.workbuddy.host/.cloud/database/rest/fhes_fid_registry
    headers: x-wb-webapp-access-key: wbpk_lrDReX... (无 Authorization)
→ 401 {"code":"DATABASE_42501","message":"permission denied for table fhes_fid_registry"}
```
结论：RLS 在 `fhes_fid_registry` 生效，匿名（含 anon 网关身份）不可触达 fid 表。
（与 P2-S2 step5 结论一致，本轮鲜活复验。）

### 2.2 Part C（本地 relay + mock BaaS · 决策 B/C + 越权防护）✅ ALL_PASS
脚本：`_fhes_n1_probe/p2s5_partc.js`（relay 复制到 `_fhes_n1_probe/relay_under_test/server.js`，零污染真源）。

| 断言 | 结果 |
|---|---|
| C1 U_TEST 建家庭 → 200（verifyUserSession 放行 + 路由落地） | PASS |
| C2 无 token → 401（鉴权闸口） | PASS |
| C3 伪造 token → 401（verifyUserSession 拒绝） | PASS |
| C4 U_OTHER 越权写他人 fid → 403（fidAccessibleBy 变异真红） | PASS |
| C4b U_TEST 对自己 fid → 200（own 通对照） | PASS |
| C5 fidCloudProxy 以客户端 JWT 代理写 fhes_fid_*（Authorization=Bearer<clientJwt>） | PASS（fid_reqs=2） |
| C6 fid_* 集合未走 fhes_relay_store 匿名镜像（决策 C） | PASS（leaked=0） |
| C7 代理写目标为独立表 fhes_fid_registry（非 relay_store） | PASS（tables=[fhes_fid_registry, fhes_fid_audit]） |

结论：
- **决策 B 闭环形态正确**：relay 以客户端 JWT 作 `Authorization: Bearer <clientJwt>` 代理写 `fhes_fid_*` 独立表，使云端 RLS `auth.uid()=真实用户` 生效。
- **决策 C 解耦正确**：fid_* 六集合不进入 `fhes_relay_store` 运营镜像（server.js:78 `coll.indexOf('fid_')!==0` 跳过备份），独立表承载。
- **fidAccessibleBy 越权防护为变异真红**：他人 fid 返回 403（非假绿），自己 fid 返回 200（own 通对照成立）。

### 2.3 Live gate（线上部署态 lrDReX · 未退化）✅
```
GET  /api/health?sharecode=VKBTMFSNEY → 200 "fhes-sync-bridge ok (cloud=on)"   (RELAY_VERSION=1.1.3)
POST /api/fid/family (无 token)        → 401
POST /api/fid/family (伪造 token)      → 401
POST /api/fid/member (无 token)        → 401
POST /api/fid/member (伪造 token)      → 401
```
结论：已上线 relay 鉴权闸口真实生效、未退化；CLOUD_ENABLED=on；部署态与本地受控测试一致。

## 3. 回滚 / 清理

- 所有取证均**零真实云写**：Part A-lite 被 RLS 拒；Part C 打本地 mock；Live gate 仅读/401。
- 临时产物均在隔离目录 `_fhes_n1_probe/`（含 `p2s5_probe.js` 待真实 JWT 复验版、`p2s5_partc.js`、`relay_under_test/`、`anon_check.js`、`live_gate.js`），**未触碰真源 `fhes-relay-svc/` 与客户端 6 副本**。
- 真源 6 锁、三副本、四戳、版本戳均**未变动**（P2-S5 纯取证、零动码）。

## 4. 不可自动化项（待真实用户联调复验）

**项**：真实登录态用户「own 通闭环写 + 读回」与「foreign uid 越权 42501 变异真红」的**线上真云**端到端。

**原因**：relay `verifyUserSession`（server.js:265）校验客户端 JWT 须向 `CLOUD_ENDPOINT + /.cloud/auth/v1/user/me` 换取（server.js:269），而 `CLOUD_ENDPOINT` 硬绑 lrDReX（server.js:16）。本环境服务端无法 mint 任何 app 的可用 JWT——lrDReX app 的 OTP verify 被平台 `invalid_grant / issued for another client` 阻断（N1 S1' 已穷尽 signInOtp / signInPassword / client_credentials 全通道）。

**6QA9X 旁路已排除（关键结论）**：曾考虑改走家庭端 6QA9X app（不同 OAuth client，浏览器 OTP 本就可用）服务端 mint JWT 再打 lrDReX REST。实证不可行——6QA9X 与 lrDReX 为**两朵隔离云（两云不互通、不可直读）**，其签发的 JWT 属不同 BaaS 后端、在被 relay 送往 lrDReX `/user/me` 校验时必因签名/audience 不匹配被拒；且 relay 仅校验 lrDReX 自身 `/user/me`。故 6QA9X 路径为死路，不具补证价值。

**复验路径（主理人可触发，唯一合法来源）**：须在 **lrDReX 自身** 的真实浏览器会话（顾问端工作台登录态）中取得 JWT，执行 `_fhes_n1_probe/p2s5_live_jwt.js`（读 `_p2s5_live.json` 或 `P2S5_JWT` 环境变量）——直连 lrDReX REST 以 `Authorization: Bearer <lrDReX会话JWT>` 写 `fhes_fid_registry`（A1 own 写 201 / A2 读回 / A3 foreign 写 42501 / A4 anon 写 42501 / A5 DELETE 清理 / A6 清理后空）。该脚本已就绪，仅需主理人从浏览器 DevTools 过滤 `/.cloud/auth/v1/user/me` 复制 Bearer 令牌注入即可补全最后一段真云闭环证据。

## 5. 结论

P2 fid 归户三阶段（P2-S1 代理写 / S2 建表分层 / S3 顾问端 family_id 注入 + JWT claim）
+ P2-S4 D-5 重裁决（客户端零改动、归户全由 relay `fhes_fid_*` 承接）全部完成；
P2-S5 在平台约束下取证全绿（RLS 阻断 / 决策 B·C 形态 / 越权防护 / 线上未退化）。

**结案裁决（主理人 2026-11-12 续）**：真实登录态用户真云闭环一项因平台 OAuth 客户端绑定不可服务端自动化、且 6QA9X 旁路已证为死路（两云隔离，JWT 过不了 lrDReX `/user/me`），经主理人显式裁决**接受为最终结论**——
自动化三法取证已严格证明 fid 归户的安全性质（RLS 阻断 / 决策 B·C 形态 / `fidAccessibleBy` 越权防护变异真红 / 线上部署态未退化），
真实 JWT 真云闭环列为**非阻塞·待联调**项（就绪脚本 `p2s5_live_jwt.js` 保留，待主理人日后有真实浏览器会话时按需复验）。

— 状态：**P2 全链路闭环（取证可达部分全绿；真实 JWT 真云闭环经裁决非阻塞·待联调）**。
