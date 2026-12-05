# FHES relay 隐私加固 设计底稿 V1.0（只读取证·未实施·待授权）

- 日期：2026-12-04
- 状态：**设计底稿；零代码改动；仅取证 + 方案；实施与部署均未授权**
- 取证方式：Grep/Read 逐段精读；中文 UTF-8 字节用 `md5sum` + `wc -c` + Node `Buffer.from(s,'utf8')` 核验，禁用 `string.length` / `len(str)`。
- 前置基线：`docs/FHES_D4aD4b_双向可见_权威对账底稿_V1.1_2026-12-04.md` §9 拍板「维持 relay 零改——D4b 复用 `/api/all` 读链，隐私加固留作后续独立议题」；§7 P1-1 建议项「新增只读 `GET /api/records/journey`（JWT + b3CallerOwns + fidAccessibleBy）」。
- 需求原话：`/api/users` 在 READ_TOKEN_EXEMPT 匿名全量可读 selfData，存在隐私风险；加固候选新增 `GET /api/records/journey`（JWT + b3CallerOwns 归属内核隔离）；冲突：D4a/D4b 拍板 relay 零改，此项要破例。

## 0. 结论摘要

1. **隐私风险属实且范围更大**：不仅 `/api/users`（L1267）匿名全量可读，`/api/all`（L1228-1246）的 `ALL_PUBLIC_COLS` 也含 `users`，且开闸态只对 `submits` 做行级过滤、**users 从不过滤**。即两读链均泄漏全量 selfData。详见 §1。
2. **"破 relay 零改"必要性判断**：**新增只读端点是必要破例**——因为保持"relay 零改"则 D4b 顾问端只能继续走 `/api/all` 匿名读全量 users，隐私风险无法在服务端根除；前端脱敏（备选方案B）无法防止直接 GET 端点的数据外泄。**但破例仅限"新增一个只读端点 + 不改任何既有端点行为"，爆炸半径可控**。是否破例须主理人授权。
3. **新端点设计**：`GET /api/records/journey?uid=<数字uid>`，JWT 校验（`verifyUserSession` L858-874）+ `b3CallerOwns`（L528-533）+ `fidAccessibleBy`（L1036-1044）三重归属判定，返回字段白名单裁剪（只含旅程进度合法字段，不含 raw/分值/工具名/其他 selfData 键）。
4. **影响面**：新端点为**增量**，不改既有调用；但若要真正收敛隐私，须推动顾问端 D4b 读链（`syncAll` L8294 的 `/api/all`）改走新端点——这触及顾问端 20+ 处 `/api/all` 调用，属大改动，建议**分期**：先加端点（零破坏），再灰度迁读链。
5. **当前权威源指纹**：`_publish_relay_newcloud/server.js` = `<TOKEN_REDACTED>` / 352,926B（`fhes-relay-svc/server.js` 为冻结源 136,924B，禁改）。

## 1. 现状证据表

| # | 事实 | 源码位置（权威源 `_publish_relay_newcloud/server.js`） | 复核结论 |
|---|---|---|---|
| B1 | `/api/users` 在 READ_TOKEN_EXEMPT，匿名全量读 | L443：`READ_TOKEN_EXEMPT = [..., '/api/users', ...]`；L1267：`GET /api/users` → `send(res,200,DB.users)` **无任何 token/归属校验** | ✅ 成立 |
| B2 | `/api/all` 同样含 users 且 users 不过滤 | L1232-1246：`ALL_PUBLIC_COLS = ['submits','users','books','assess','transfers']`；开闸态 L1236-1244 仅对 `submits` 做 `b3RowVisible` 过滤，`users` 整表原样返回 | ✅ 成立（范围大于已知） |
| B3 | READ_TOKEN_REQUIRED 开关默认关闭 | L436-442：默认 false，`relay_read_token_required` 文件当前内容 `'1'` 但**权威源注释声明本轮不设 env/不建文件**；关闸态 L1229 对 exempt 端点直接放行 | ✅ 成立（即使开闸，`/api/users` 仍豁免） |
| B4 | JWT 校验已具备（双云信任） | `verifyUserSession()` L858-874：`x-fhes-user-token` → 云 `/user/me` Bearer 校验，allowSecondCloud 时追加第二朵云 | ✅ 成立（可复用） |
| B5 | JWT sub 提取已具备 | `decodeJwtSub()` L881-888：解析 `payload.sub \|\| user_id`；`clientJwtFromReq()` L877-879 | ✅ 成立（可复用） |
| B6 | 归属内核已具备 | `b3CallerOwns()` L528-533（本人 OR `DB.advisor_of` 绑定顾问）；`b3RowVisible()` L473-491；`fidAccessibleBy()` L1036-1044（owner/member/shared） | ✅ 成立（可复用） |
| B7 | 客户端已具备带 token 的 apiGet | 部署版 `fhes-workspace.html:19163-19166` `apiGet()` 经 `fhesAiUserToken()`（`fhesAuth().getSession().accessToken`）注入 `x-fhes-user-token` | ✅ 成立（新端点可被客户端调用） |
| B8 | 双端重度依赖 `/api/users` 与 `/api/all` | 客户端 `src/client/app.js`：`/api/users` 至少 6 处（L817/2586/2614/2985/4120/10677）、`/api/all` 3 处（L10341/10458…）；顾问端 `src/consultant/app.js`：`/api/all` 20+ 处（含 L8294 syncAll） | ✅ 成立（影响面大） |
| B9 | 提交读回双通道 | `/api/all` L1232-1244 原样读回（含自定义字段）；`GET /api/submit/<id>` L1343 五字段投影 | ✅ 成立 |
| B10 | D4b 现走匿名全量读 | `app.js:8294` `syncAll()` → `apiGet('/api/all')` → `:8358/8386` `pickSelfJourney(u.selfData)` | ✅ 成立（隐私链路的具体消费者） |

## 2. 方案设计

### 2.1 新端点：`GET /api/records/journey`

**路径与参数**：
```
GET /api/records/journey?uid=<客户数字uid>&mid=<可选:旅程mid>&fid=<可选:家庭fid>
Header: x-fhes-user-token: <JWT accessToken>
```
- 不接收前端传入 owner 覆盖参数；`uid` 仅为"目标客户"，归属由 JWT sub 判定。

**校验链（fail-closed，全部失败返回 401/403）**：
1. `tok = clientJwtFromReq(req)`；空 → 401。
2. `await verifyUserSession(req, true)` 失败 → 401（信任双云，与 `/api/fid/*` L2454 口径一致）。
3. `caller = decodeJwtSub(tok)`；空 → 401。
4. `target = req.query.uid`；确定目标客户数字 uid。
5. **归属判定**：`b3CallerOwns(caller, target)` 为 true（本人 OR 绑定顾问）才放行；否则 → 403。
   - 家庭轨（`fid` 参数）：追加 `fidAccessibleBy(fid, caller)` 判定（owner/member/shared）为 true 才放行。
6. 通过后只从 `DB.users[target].selfData.data` 读取 `journey_` 键族，按白名单裁剪返回。

**返回字段裁剪（防越权/防 raw 泄漏）**：
```
{
  ok: 1,
  uid: <target>,
  journeys: [
    {
      mid: <mid>,
      updatedAt: <Number>,
      stages: [
        { id, period, goal, done:Boolean, doneTs, status,
          actions: [{ text, done:Boolean, doneTs }] }   // 与顾问端 pickSelfJourney L1304-1314 同构
      ]
    }
  ]
}
```
- **只含** `journey_` 键族白名单字段；**不含** `raw/score/sev/分值/工具名/内部键名/其他 selfData 键（如 _family、会员、_rpt_ 等）`；`text` 经人的语言过滤（复用 `d4bJourneySafeText` 同款正则）。
- 无 token / 归属不符 / 目标不存在 → 统一 404/403（不泄露"目标是否存在"差异，防枚举）。

**实现位置**：在 `server.js` GET 分支 L1267（`/api/users`）之后新增一个 GET 分支；纯新增，不改 L1228-1246 `/api/all` 与 L1267 `/api/users` 任何一行。

### 2.2 「破 relay 零改」必要性论证

- **反证**：若维持 relay 零改，则 D4b 顾问端读客户旅程只能继续走 `/api/all`（L8294），而 `/api/all` 的 users 永不过滤（B2），任何匿名请求 `GET /api/all` 都能拿到全量客户 selfData。前端脱敏只管"显示"，管不到"数据已下载"——攻击者直接 curl 端点即可绕过前端。**故服务端根除必须动 relay**。
- **破例边界**:本设计把破例压缩到最小——**只新增 1 个只读端点**（约 25-40 行 GET 分支 + 复用现成 helper），**不改任何既有端点行为**，不改存储结构，不改鉴权开关，关闸态（READ_TOKEN_REQUIRED=false）下新端点仍强制 JWT（因其不在 READ_TOKEN_EXEMPT 且自身校验），对现网零行为影响。
- **结论**：建议主理人批准"有限破例"——授权新增 `GET /api/records/journey` 一个端点；是否进一步要求顾问端迁读链（§2.3）单独授权。

### 2.3 影响面分析（哪些端点/客户端调用要改）

| 层次 | 改动点 | 是否必须 | 说明 |
|---|---|---|---|
| relay | 新增 `GET /api/records/journey` | 是（核心） | 纯新增，零既有改动 |
| relay | `/api/users`、`/api/all` 是否收紧 | **否（本期不动）** | 保持现网行为零变化；若未来要根治，需另轮将 `/api/users` 移出 READ_TOKEN_EXEMPT 并改 `/api/all` users 投影，影响 6+20 处调用，风险高，单列 |
| 顾问端 | `syncAll()` L8294 改走新端点 | **建议灰度，非首期必须** | 首期新端点可与旧链并存；迁读链才真正收敛隐私，但触 20+ 处 `/api/all`，须分期 |
| 客户端 | `apiGet('/api/records/journey')` 新增调用 | 否（可选） | 客户端本就拥有自身数据，暂不需要；新端点主要服务顾问端受控读取 |
| 门禁 | `_verify_advisor_slot.js` 等契约点 | 是（若实施） | 新端点指纹/契约点需纳入门禁锁刷新 |

**分期建议**：
- **期1（本底稿建议首期）**：只加端点 + QA 验证，零既有调用改动，零行为影响，可独立部署。
- **期2（另轮授权）**：顾问端 `pickSelfJourney` 读链从 `/api/all` 灰度迁到 `/api/records/journey`，并逐步收敛 `/api/all` 的 users 投影。

## 3. 备选方案对比：维持现状 + 前端脱敏

| 维度 | 方案A（本设计：新增服务端隔离端点） | 方案B（维持 relay 零改 + 前端脱敏） |
|---|---|---|
| 隐私根除 | ✅ 服务端按归属返回，越权 403，curl 直连也拿不到他人数据 | ❌ 数据仍全量下载到前端，脱敏只改显示；直连端点可绕过 |
| 破 relay 零改 | 是（有限破例：1 个只读端点） | 否（完全遵守零改） |
| 改动量 | relay 1 端点 + 可选顾问端读链迁移 | 仅前端过滤函数（顾问端 `pickSelfJourney` 已只解析 `journey_`，但 `/api/all` 返回体仍含全量） |
| 爆炸半径 | 小（纯新增，零既有行为变化） | 零（relay 不动） |
| 合规说服力 | 强（真正归属隔离 + 数字 uid 验签） | 弱（"脱敏"不等于"不采集/不传输"） |
| 适用条件 | 主理人批准有限破例 | 本轮明确维持 relay 零改、隐私风险暂挂账 |

**裁决建议**：若隐私是硬要求 → 方案A；若本轮必须坚守 relay 零改 → 方案B（但须在文档显式标注"隐私风险未根除、仅前端收敛显示"），并把方案A 列作后续独立议题。

## 4. 铁律合规论证

- 零新增采集：新端点**只读**、不写任何数据，不新增采集 ✅
- 算法不改：不触碰评分/框架代码 ✅
- 不造第四类报告：返回旅程进度投影，非报告 ✅
- 归属隔离：`b3CallerOwns` + `fidAccessibleBy` 三重判定，本人/绑定顾问/家庭成员才可读 ✅
- 数字 uid 平台签发验签：`verifyUserSession` 校验平台 JWT，`decodeJwtSub` 取数字 uid ✅
- raw 不进客户视图 / 工具名不进客户视图：返回字段白名单裁剪 + 人的语言过滤 ✅
- 无总分 / 无医疗诊断 / 六链称谓：不涉及 ✅

## 5. 风险清单

| # | 风险 | 等级 | 缓解 |
|---|---|---|---|
| B-R1 | 破"relay 零改"拍板先例，引发范围争议 | **P0** | 主理人显式批准"有限破例"；限定只加 1 端点、不动既有 |
| B-R2 | 新端点成为越权读取新入口（若归属判定有漏洞） | **P0** | fail-closed；本人/顾问/成员白名单；统一 403/404 防枚举；QA 变异验证越权真红 |
| B-R3 | `/api/users`、`/api/all` 旧链仍泄漏（新端点不替代旧链） | P1 | 首期标注"隐私未根治"；期2 迁读链 + 收敛 users 投影 |
| B-R4 | 双云 JWT 信任范围过宽（allowSecondCloud=true） | P1 | 沿用既有 `/api/fid/*` 口径，不扩大 |
| B-R5 | `uid` 参数枚举 | P1 | 归属判定先于数据读取；不存在与越权同码（404） |
| B-R6 | 返回 `text` 含 raw/工具名 | P1 | 白名单 + `d4bJourneySafeText` 同款过滤 + QA 变异 |
| B-R7 | 门禁锁漂移（新端点未纳入契约点） | P2 | 实施时刷新 `_verify_advisor_slot.js` 等锁指纹 |

## 6. 实施前置与授权请求

**实施前置**：
1. 主理人批准"有限破例"（§2.2）；
2. 备份 `_publish_relay_newcloud/server.js`（当前 `1cd8d7a7…`/352,926B）；
3. 明确期1 边界：只加端点、不改 `/api/users`/`/api/all`、不改前端调用；
4. QA 隔离环境备好（越权真红 + 非假绿变异）。

**授权请求**：
1. **P0-A**：是否批准"有限破例"新增 `GET /api/records/journey`？（方案A vs 方案B 二选一）
2. **P0-B**：期1 是否仅加端点（零既有行为变化），还是当期即要求顾问端迁读链？
3. **P1-A**：`/api/users` 是否移出 `READ_TOKEN_EXEMPT`、`/api/all` users 是否收敛（影响 6+20 处调用）——建议另轮。
4. **P1-B**：家庭轨 `fidAccessibleBy` 是否本期纳入（本设计含，但家庭轨在路线A 为另轮范围）。

**声明**：本底稿未改任何代码、未部署。若 P0-A 选方案B，则本底稿归档为"隐私风险挂账 + 前端脱敏备选"，不进入实施。
