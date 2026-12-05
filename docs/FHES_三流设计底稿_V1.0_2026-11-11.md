# FHES 三流设计底稿 V1.1（②③④ 综合 · **定稿**）

> **日期**：2026-11-11　**状态**：主理人四项裁决已下达（见 §11），本稿**已定稿**，作为工程师动码的唯一权威依据。① 全量部署已闭环；②③④ 中本轮**仅启动 ④ 阶段 C**，② / ③ 零动码。
> **上位输入**：`docs/FHES_三流实现指令_V1.0_2026-11-11.md`（文内已升 V1.1）、`docs/FHES_阶段B_权威对账底稿_V1.0_2026-11-11.md`、`docs/FHES_遗留问题对账与下一步计划_V2.0_2026-11-10.md`。
> **三路调研**：`d2-g1-design`（档2 归户 + JWT claim）、`s3-key-design`（S3 键族与 PIPL）、`stagec-ui-design`（阶段 C 三项 UI）。三者全程只读，零写盘、零部署、零云库读写。
> **主理人本轮裁决**：① 确认全量部署（已执行，见 §0）；②③④ 推进深度＝**设计定稿后直接动码**；G6「频段」语义＝**干预/陪跑频次档位**（非消息推送频率、非会员/服务包档位）。
> **铁律**：所有部署须主理人当轮显式授权；工程师动码须待本稿定稿；部署授权不跨轮。

---

## 0. 本轮已闭环基线（2026-11-11 全量部署）

| 对象 | md5 / 字节 | 线上取证 |
|---|---|---|
| 客户端 6QA9X · V5.0.28 | `<TOKEN_REDACTED>` / 1,785,644B | HTTP 200，与本地 6 副本逐字节一致；三处版本戳 V5.0.28 |
| 顾问端 lrDReX | `<TOKEN_REDACTED>` / 950,980B | HTTP 200，与本地 3 副本逐字节一致 |
| relay `server.js` | `<TOKEN_REDACTED>` / 45,719B | `/api/health` 200 `cloud=on`；`productcode`/`notifications` 200；`acq` 带 `code` 200 |
| 真源 / 契约 | `src/consultant/app.js` `4cecf411…`/890,076B；`contract_points.json` `a54eedb8…`/9,834B；`fhes_sku_fingerprint.json` `2c07e3a7…`/130B | GATE A 5/5、GATE B 24/24、客户端隔离子集门禁全绿 |

- 部署目标以 `.genie` 为准；`.workbuddy/applications.yaml` 顾问端仍指已吊销 VAhX，属 stale，不予采信。
- `/api/acq` 裸 GET 400 = `code required`（`server.js:320` 正常参数校验），带 `code` 才 200，不可据此判定回归。
- **任务 #169 已关闭**。以下三流均基于「线上已是上述终态」这一前提。

---

## 1. 三路调研共同揭示的四条承重事实

| # | 事实 | 证据 | 影响 |
|---|---|---|---|
| F1 | **唯一跨端通道 = relay `/api/*`（lrDReX 域）**；`selfData` 同步本身就是 `POST /api/user/:id`，不是第二条通道；**不存在跨云直写 6QA9X** | `fw.html:18404-18409`/`:18956`；`server.js:410-411`/`:125-130`/`:84-87`；`app.js:6493-6496` | `阶段B底稿:14`「落 6QA9X」口径错误，须订正 |
| F2 | **SDK 登录后自动附 `Authorization: Bearer <JWT>`**，`fhesCloudCons()` 零改；但 `auth.jwt()->>'family_id'` 在仓库内**无任何注入点** | `SDK@2866` `createCloudFetch`；SDK 全文 `claim/jwt/app_metadata/setSession/currentUser` 0 命中；`anonymousTokenProvider=()=>Promise.resolve(void 0)` 恒空 | G3①「改 fhesCloudCons 携带 JWT」是过时待办；claim 只能靠平台 OAuth Hook，**平台能力未证实** |
| F3 | **`fhes_events`(6QA9X) 已 RLS 全锁**（`relrowsecurity=true` + `pg_policies` 空，仅 service_role/owner 可访问）；`fhesFunnelAggCloud` 读空、`_trackFlush` 直写失败 | A17(b) 收口终态；`fw.html:22346-22347`/`:22371-22418` | G5 UTM 事件必须落 relay `fhes_relay_events`（经既有 `POST /api/events`） |
| F4 | **契约自指闭环**：`contract_points.json` 既是契约点注册表，又被 `_verify_advisor_slot.js:82` ZERO_REG 锁 md5；改其 `:62` 版本戳必同步刷新 ZERO_REG expect | `_verify_advisor_slot.js:78-82`（实测 **4 行**）；A23 零回归断言 `:279-289` | 每轮 bump 都有固定连锁动作，见 §6 |

> ⚠️ **ZERO_REG 实测只有 4 行**：`src/consultant/app.js`、`publish-consultant/fhes-consultant-platform.html`、`fhes-relay-svc/public/index.html`、`contract_points.json`。**`publish-advisor/index.html` 未在册**——文档「6 处锁 / 3×HTML」表述有出入，动码时以脚本实测断言为准，勿凭文档臆断。

---

## 2. ② 档2 `family_id` 归户 + JWT claim

### 2.1 真码现状（worker 报告 + lead 独立复核一致）

| 项 | 真实坐标 | 状态 |
|---|---|---|
| SDK 句柄绑 lrDReX、anon publishableKey | `app.js:10531-10542` | 零改即可带 JWT（F2） |
| `fhes_visits` 三策略 | `SQL:15-21`（advisor_owner / family_read / service_all）；anon 已 REVOKE | anon INSERT → 42501 |
| `visitCreate.family_id` | `app.js:7710` 恒 `''` | **未注入** |
| `consVisitCloudUpsert` snap | `app.js:7606` 仅 `advisor_id=_sid` | 档1 已落地；**family_id 未注入** |
| `visitWriteBackToFamily` | `app.js:8031-8054` **非空实现**；调用点 `:7784`（仅 `done`）；幂等键 `wb_fhes_fid_<fid>_visit_<vid>` | 走 relay selfData；`:8048` `apiPost` fire-and-forget → **写失败不可观测**；`:8030` 注释「占位空实现」过时 |
| `apiPost` / `apiGet` | `app.js:6515-6516` `.catch(()=>null)` 静默吞错 | `apiFetchWithRetry` 仅网络层重试，HTTP 4xx/5xx 不重试 |
| relay 权威 fid | `server.js` 全文无 `fid`、无 `/api/fid/*`；`rebuildFrom()`（`:97-115`）白名单 11 类无 `fid_*` | **档2（#162）确未落地** |
| 真实 JWT 探针 | `_work_stageB_s5/s5_jwt_rls_template.cjs` 全为 `REPLACE_WITH_REAL_JWT` 占位，无 report | G3④ **变异真红未跑** |

### 2.2 方案对比

| | A · 平台自定义 claim + SDK 直写 | B · 成员关系表 + RLS 子查询 | C · relay 服务侧旁路、不动 claim |
|---|---|---|---|
| 做法 | 平台 Access Token Hook 写 `family_id` 进 JWT；snap 增 `family_id=resolveFid(owner_id)` | 新建 `fhes_family_members`，`family_read` 改 `EXISTS` 子查询 | relay 新增 `/api/fid/*` + 6 个 `fid_*` 权威集合 + `FID_BRIDGE_ENABLED` 灰度；用 service_role 旁路 PATCH `fhes_visits.family_id`；跨家庭可见性由服务端按 uid→fid 强制过滤 + fid_audit |
| 触碰 | 平台 auth（仓库外）+ `app.js` → 3 副本 + 6 锁 | 云端 DDL（新表 + GRANT/POLICY + 改现网策略）+ `server.js` + `app.js` → 3 副本 + 6 锁 | **仅 `server.js` 单文件**（S1，零副本、零 6 锁） |
| 硬阻塞 | **平台 claim 能力未证实**；单值 claim 无法表达一人多家庭；token 有效期内 claim 陈旧须 refreshSession | **DDL 授权轮**（D-2 零 DDL 边界、D-7 建议不纳入本轮）；改现网策略 | **N1 service_role 凭证迁移**（见 2.3）；须扩 `rebuildFrom` 白名单否则重启丢数据 |
| 定位 | 中期完整 G3 | 中期正统（claim 完全不需要） | **本轮唯一零副本零锁可落地形态**（前提成立时），对齐 D-6「短期 C → 中期 A」 |

### 2.3 ⛔ 硬阻塞：N1 relay service_role 凭证仍是死结

- `loadCloudKey()`（`server.js:18-26`）优先级：`SERVICE_ROLE_KEY` → `RELAY_CLOUD_KEY` → 本地密钥文件 → **兜底硬编码 anon publishableKey**（`:25` 自带 WARN）。
- lead 独立实测：`fhes-relay-svc/relay_secret.key.txt` **0 字节**；目录内无 `.relay_secret` / `.env` / 部署配置；`package.json` 仅 `node server.js`。线上 env 是否注入 `SERVICE_ROLE_KEY` **未证实**。
- ⇒ 源码形态下 relay 走 anon；而 `fhes_visits` 已 REVOKE anon 且三策略无 anon 通路 → **服务侧旁路写 `fhes_visits` 当前必然 42501**。
- 这一步正是上一轮判定死结、主理人选择「放宽 N1 锁定」时跳过的 S1′/S2′（任务 #161 仍 in_progress，仅有设计 `docs/FHES_N1_relay凭证迁移设计_V1.0_2026-11-11.md`，零 DDL 落地）。
- **可降级形态（待裁决）**：`/api/fid/*` 只写 relay 自有 `fid_*` 集合（anon 仍可写，因其余 9 表未被收紧），**不 PATCH `fhes_visits`** → 权威 uid→fid 映射可落地、`family_id` 字段仍空。可绕开凭证死结，但 G3④ 的 RLS 闭环仍未完成。

### 2.4 依赖链（权威顺序）

```
凭证迁移(#161) → S1 relay /api/fid/* 端点就绪 → S3 客户端去桩(若选) → S2 app.js family_id 注入 → S5 真实 JWT 探针
```
`N1:100` 明确「S3 去桩须在档2 relay 端点就绪后」；`PRD:286` G3 依赖 G1；`架构:719-722,769` S2 才触发 3 副本 + 6 锁。

---

## 3. ③ 客户端 S3 档案明细去桩

### 3.1 六条硬阻断（推翻 V1.1 P3-2 原方案）

1. 桩注释 `cl.db.set('wb_fhes_fid_'+fid+'_member_'+mid,data)` 是 `/* */` 内**死构想**（`fw.html:23366-23368`）；6QA9X SDK 侧 `.db.set` 零调用。照注释实现会写出「无 kts、无 LWW 仲裁、无 push 触发」的孤儿键。
2. 调用点 `fw.html:23540` `saveToFid(null,uid,arc)` **fid 恒 null**（`:23531` `arc.fid=cur.fid||null`），且返回值被 `try{}catch{}` 吞掉 → 无可信 fid、无失败反馈。
3. `_member_<mid>` 键已被 `fidMirror()`（`fw.html:954`）占用为成员主索引镜像；`saveStore()`（`:1384`）每次保存家庭都重写；顾问端 `app.js:4124` 按该前缀扫描渲染成员快照。复用即互相覆盖。
4. `arc`（`fhesEmptyArchive` `:23344`）含 `medicalHistory / medications / allergies / diagnosis` 四类 **PIPL 敏感个人信息（医疗健康）** + `redFlags=['PHQ9_9TH_POS']` **极敏感（自伤/自杀意念，UI 已强制转介）**；当前本地键 `fhes_archive_<uid>` 不在同步域、不上云。
5. relay 全文无 `fid`、无 `/api/fid/*`、`rebuildFrom` 白名单无 `fid_*` → 档2 未落地，`_curFid()`（`:16159`）只是本地自动建组 id，**不是权威 family_id**。
6. 升版须改 `contract_points.json:62`，而它被 ZERO_REG:82 锁 md5 → 直接动码必红。

### 3.2 真实写入链（对 V1.1 的三处修正）

```
save(k,v) [fw.html:970] / _syncWrite(k,v) [:968]
  → _ktsStamp(k) [:961-967]（判定 :964 直接 indexOf(FID_PREFIX)，非 isSyncKey）
  → selfCloudData() [:18683-18694] 以 isSyncKey [:957] 过滤收集
  → schedulePushSelf() [:18960, 3s debounce, 11 处显式调用]
  → pushSelfCloud() [:18943-18959]（门控 cloudReady / _selfPulled）
  → apiPost('/api/user/'+uid, {selfData:{ts,data,kts}}) [:18956]
  → relay server.js:410-411 merge → pUpsert → lrDReX fhes_relay_store.users
```
- **修正 (a)**：`isSyncKey` 不在 `_ktsStamp` 链上，是 `selfCloudData()` 收集过滤（条件等价、位置不同）。
- **修正 (b)**：`save()` **不自动 push**，须 `schedulePushSelf()` 显式触发；且必须走 `_syncWrite` 产生 kts，否则 `arbitratePush`（`:18867`）LWW 幂等失效。
- **修正 (c)**：终点是 relay selfData REST（advisor-workbench 域），**不是** 6QA9X SDK 的 `db.set`；桩注释把两套云混为一谈。
- 运行时另有 `SELF_SIZE_HARD=1,000,000`（`:18682`）：selfData 超 1MB 整包静默不推，与资产闸是两个不同上限。

### 3.3 方案重排（V1.1 的「方案 B 完整设计」作废）

| | A · FID_PREFIX 新后缀 `_arc_<mid>` | B · 本人 `u_` 键 `wb_fhes_u_<uid>_arc_<mid>` | C · 档2 独立 `/api/fid/*` + 云表 + RLS |
|---|---|---|---|
| 与 `fidMirror._member_` 隔离 | ✅ | ✅（前缀即不同族） | ✅ |
| 被顾问端 `pickSelfFidData`（`app.js:6590-6599`，`SELF_FID_RE` **无白名单**）自动收走 | ❌ **会**，医疗明细进家庭级快照页，违背 §8.4 | ✅ 不会 | ✅ 受 RLS 控制 |
| 撞 ZERO_REG md5 锁 | ❌ 撞（`app.js` 须加白名单） | ✅ 不撞 | ❌ 撞（多文件） |
| 需改 relay / 顾问端 | 顾问端要改 | **零 relay、零顾问端** | 都要 |
| 需档2 权威 fid | 是 | 否（退化为「本人云备份」） | 是（自带） |
| PIPL 合规度 | 低（自动扩散） | 中（仍在 selfData blob） | **高**（服务端 RLS + 可审计 + 可撤回） |
| 定位 | **不推荐**（V1.1 原方案作废） | **最小切片**，须明确定位「本人档案云备份」而非归户 | **终态合规** |

### 3.4 不可省略的设计要件
- **gate 判据**必须是「已取得档2 权威 family_id」，**不是** `_curFid()!==''`；否则写假 fid 形成孤儿键/双份数据。建议组合：`权威fid && consentStatus==='granted' && 档2端点就绪 && cloudReady() && _selfPulled`。
- **必须 consent gate**：`unrecorded` 一律回落本地 `fhes_archive_<uid>`，不写同步域键。
- **PIPL 最小化**：只上传去标识化摘要/派生布尔（参照 `fhesBuildDoctorSummary`）；`redFlags` **不入库、不上传**，本地保留 + 强制转介；同意可撤回，撤回须云端 tombstone（否则 `pullSelfCloud` 拉回）。
- **调用点须同步改**：`:23540` 传可信 fid + **消费返回值**（失败回落本地，不再静默吞掉）。
- **未证实**：`uid`(`fhesSelfUid()` `:23336`，取 `curUser().uid||'me'`) 与 `user.id` / `fidMirror._m.id` 是否同一命名空间；`arc.fid` 的权威落点。

---

## 4. ④ 阶段 C 三项净新增 UI

### 4.1 G5 渠道分布卡 + UTM 采集
- **客户端 0 命中**：`utm_` / `UTM` / `FHES_TRACK_CHANNEL` / `渠道分布` / `byChannel` / `/api/acq` 全 0 → 确为净新增。
- **后端已齐备（复用）**：`server.js:230-259` `aggregateAcq()` 已产出 `byChannel`（按 `payload.channel` 分组，缺失归 `(未分类)`）；`GET /api/acq` `:317-327` 已支持 `?channel=`；`POST /api/events` `:426-440` → `fhes_relay_events`。
- **埋点入口（复用）**：`ev(code,payload)` `fw.html:22345`（自动注入 `boundCode` 且 `channel='advisor_invite'` 写死）；`FHES_EVENT_CODES` `:22338-22344`（15 码，新码须登记否则软告警）；`_trackFlush` `:22346-22347` 三写。
- **顾问端最优挂载（复用）**：`app.js:10570-10589` `renderAdvisorAcqBoard()`，容器 `consAcqBoard` `:10557`，`apiGet('/api/acq?code='+a.code)` `:10575`，卡片原语 `acqStat()` `:10590-10595`；**当前渲染 6 个 stat 但未消费 `d.byChannel`** → 追加渲染块即可。
- ⛔ **最大功能缺口**：`_trackFlush:22347` 的 `_attr` **只筛带 `boundCode` 的事件**；UTM 落地事件（首次访问、未绑顾问）无 boundCode → 不进 relay → `byChannel` 统计不到。三条候选（须裁决）：A 给落地事件附约定渠道锚 + `aggregateAcq` 按锚过滤；B 放宽 `_attr`，把带 `utm_*`/`channel` 的事件一并 PUSH（须验证 `aggregateAcq` 的 `boundCode` 过滤不串数）；C 改从 `quick_life_results` 统计（**可写性未证实**）。
- ⛔ 若复用 `renderCloudFunnelReport` 骨架，其取数 `fhesFunnelAggCloud`（`:22371`）读全锁的 `fhes_events` 必空 → **必须换源为 `GET /api/acq`**。
- 统计口径：`byChannel` 是**事件数**口径，非独立用户数；`uniqueUsers` 是全局口径，卡片须标注避免混淆。

### 4.2 G6 礼盒购买触发线 + 干预/陪跑频次档位
- **重要修正：礼盒购买链路已存在（非纯净新增）**。`fw.html:22615-22616` T87 注释；`fhesIsElderProduct` `:22617-22626`；`fhesFilialGiftRedeem` `:22627-22630`；`fhesFilialGiftOpen` `:22631-22656`；`fhesFilialGiftBuy` `:22658-22695`；**购买成功钩子 `:22691` `if(isElder){fhesElderOpen(u.id,code);}`**；`fhesElderOpen/Confirm` `:22697-22738`；`fhesElderWeeklyReport` `:22747-22767`（`delivery:'inapp'`）。
- 缺的是「购买成功 → **自动派发巡访计划**」+「**档位可调 UI**」，不是购买页。权威定义 `docs/FHES_PRD阶段四_孝心礼盒_增量PRD_V1.0.md:45-49`（开通父母侧 + 创建巡访计划 + 订阅周报）、`:15-17`（L10087 ¥9,800/年，每月 1 次 / 全年 12 次，每周《长辈周报》）。
- **最小接入**：在 `:22691` 或 `fhesElderConfirm` 末尾（`:22731-22737`）追加触发钩子；**不碰 `FHES_SKU` / `activateVerify` 实现体**（T87 注释约束）；**不新建端点、不新建支付**（产品码＝付费凭证铁律）。礼盒＝P7 营销包装，**不新增 SKU**（避免连锁 `fhes_sku_fingerprint.json` md5/count + `contract_points.json` 契约点）。
- ⚠️ **档位枚举在代码中无正式产品定义**。真实可引用来源仅三处：① **S4-2 权威口径**（`PRD-002闭合台账:81`）：主理人 2026-11-09 拍板 M-2 方案 A＝**12 次/年（每月 1 次）**，`max_uses=12` + 365 天，**超次发新码补购 ¥199/次**；T94 已派 `VISIT12-20261109-001`；② `CHECKIN_PRODUCTS[].freq` 五档 `daily/weekly/monthly/quarterly/yearly`（`fw.html:13631-13641`，仅可作 UI 控件技术参照，**不得冒充产品档位**）；③ 报告复盘节奏文字（`:20750-20767` / `:20774`）。→ **档位取值须主理人定稿**。
- 永久裁决复核通过：唯一正式触达=inapp（`server.js:225-227` `notify_send` 拒绝 sms）；永久不设折扣；不走预付卡；「频段」在客户端 0 命中。
- 档位持久化建议用**独立 storage key**，勿复用 `fhes_elder_profile_<uid>` 引 PIPL 争议。

### 4.3 ③-P2-3 申诉视图
- **客户端 0 命中**（`申诉`/`appeal`/`code/transfer`/`transfer_status` 全 0）→ 确为净新增。
- **后端数据结构已完整（复用）**：`DB.transfers`（`server.js:33`）+ `rebuildFrom` 白名单含 `transfers`（`:110`）；`POST /api/code/transfer` `:547-575` → `pending_confirm`；`/confirm` `:577-606` → `confirmed`；`/revoke` `:608-628`（仅 `confirmed` 且 **24h 内**，超 24h 返回 `403 {err:'exceeded 24h; submit appeal for admin'}` `:614`）；`GET /api/code/transfer/status` `:375-381` 返回 `appeal_at` + `can_self_revoke`。
- ⚠️ **`appeal_at` 已预留但零写入**：全 `server.js` 仅 `:566` 初始化 `0`、`:381` 读取，**无任何 `appeal_at=Date.now()` 或申诉路由** → 申诉提交/裁决为净新增。
- **建议（非既有事实，须产品定稿）**：申诉挂既有 `transfers[_tid]` 记录，新增 `appeal_at/appeal_reason/appeal_status/appeal_by/appeal_resolved_at` + `history[]` 节点，**不新建 collection**（避 N-07「新增 collection 不扩白名单重启即丢」，T94 `redeems` 已踩坑）；状态机 `confirmed → appeal_pending → appeal_approved/rejected`；管理员视图挂顾问端，客户端提供「我的转移/申诉状态」入口复用 `status` 接口。
- ⚠️ `notify_send()` 会触发 ACTIVE 的 Agent Mail 每小时真实外发副作用（N5），申诉通知/验证必须隔离。

### 4.4 写冲突矩阵 → 必须按文件组重排，不能按三项拆

| | relay `server.js` | 顾问端 `app.js` → 3 副本 + 6 锁 | 客户端 6 副本 |
|---|---|---|---|
| G5 UTM 采集 | — | — | ✅ |
| G5 渠道分布卡 | 复用，不改 | ✅ `renderAdvisorAcqBoard` | 可选 |
| G6 礼盒触发线 + 档位 UI | 复用，不改 | — | ✅ |
| ③-P2-3 申诉路由 | ✅ | — | — |
| ③-P2-3 管理员视图 | — | ✅ | — |
| ③-P2-3 用户入口 | 复用 `status` | — | ✅（可选） |

⇒ **G5 与 ③-P2-3 同写 `app.js`；G5 / G6 / ③-P2-3 同写客户端 6 副本** → 三项两两写冲突，不可并行独立发版。

**方案 A（推荐）· 按文件组三相位串行**（对齐 `三流实现指令:12-20` 权威模板）：

| 相位 | 文件 | 落地 | 维护动作 |
|---|---|---|---|
| 1 · relay-only | `fhes-relay-svc/server.js`（仅追加路由，挂既有 `transfers`） | ③-P2-3 申诉提交/裁决 + `appeal_at` 写入 | `node --check` + 隔离子集；**不扩 `rebuildFrom` 新 collection** |
| 2 · 顾问端 | `src/consultant/app.js` | G5 `byChannel` 块 + ③-P2-3 管理员视图 | `_rebuild_cons_p202.js` 重建 3 副本 + 刷 6 锁 + GATE A 5/5 + GATE B 24/24 |
| 3 · 客户端 | 真源 `fhes-workspace.html` → `cp` 5 副本 | G5 UTM 注入 + G6 钩子/档位 UI + ③-P2-3 用户入口 | 6 副本 md5 全等 + bareLF=0 + 四戳 bump + 资产闸 |

- 方案 B（客户端/顾问端两条独立轨道）：**两次 bump 四戳 + 两次刷 ZERO_REG 自指闭环**，`contract_points.json` 被两轨道各改一次，md5 连锁易错 → 不推荐。
- 方案 C（三项一次发版）：`contract_points.json` 同时被 `:54`/`:62`/ZERO_REG `:82` 引用，blast radius 最大 → 不推荐。
- **资产闸余量仅 64,356B**（1,850,000 − 1,785,644）；三项客户端净新增须实测字节，逼近即按削减顺序回退，或把 G5 看板/P2-3 管理视图全压到顾问端（不占客户端闸）。

### 4.5 授权边界待裁决
主理人原话是「三项净新增 UI」，但实证 G5 看板与 ③-P2-3 后端落在**顾问端 3 副本 + relay server.js**；`遗留清单:81,115` 明确要求改顾问端 app.js → 刷锁 → 部署。**须明确是否授权触碰顾问端/relay**。

---

## 5. 跨流依赖、写冲突与建议实施序列

### 5.1 依赖链
```
N1 service_role 凭证迁移(#161，当前死结)
   └→ ② 档2 S1: relay /api/fid/* + fid_* 权威集合 + rebuildFrom 白名单 + 灰度开关
        └→ ③ S3 去桩（gate 判据＝权威 fid 已就绪）
             └→ ② 档2 S2: app.js family_id 注入 + visitWriteBack 重试/可观测
                  └→ ② S5: 真实 JWT 探针 P0–P5 + 变异真红

④ 阶段 C（三相位）── 与上述链条无硬依赖，可并行/先行
   └→ 相位1 relay → 相位2 顾问端 → 相位3 客户端
```

### 5.2 跨流写冲突（关键）
| 流 | relay server.js | app.js / 3 副本 / 6 锁 | 客户端 6 副本 / 四戳 |
|---|---|---|---|
| ② 档2 | ✅ S1 | ✅ S2 | ❌（档1 口径零客户端改动） |
| ③ S3 | 视方案 C | 视方案 A/C | ✅ |
| ④ 阶段 C | ✅ 相位1 | ✅ 相位2 | ✅ 相位3 |

⇒ **②③④ 不能同轮动码**；② 与 ④ 抢 `app.js`，③ 与 ④ 抢客户端 6 副本；每轮都要 bump 版本戳 + 刷 ZERO_REG 自指闭环。**必须完全串行分轮，每轮单独验收 + 单独部署授权**。

### 5.3 建议序列（lead）
1. **先做 ④ 阶段 C**（不依赖 N1 凭证死结、后端多数已复用、纯增量），按方案 A 三相位；本轮即可进入动码。
2. **② 档2** 待主理人裁定如何破 N1 凭证死结（或采纳 2.3 降级形态）后单独一轮。
3. **③ S3 去桩** 必须在 ② S1 就绪、且 §3.4 五项设计要件定稿后单独一轮。
4. 每轮产物**另轮显式部署授权**；线上取证穿透 CDN 逐字节比对。

---

## 6. 每轮动码的固定动作清单（防漏）

| # | 动作 | 坐标 / 说明 |
|---|---|---|
| 1 | 四戳 bump V5.0.(y+1) | `fw.html:292` 页脚、`:488` `version: 'V…'`、`:7443` `version:'V…'`、`:500` CHANGELOG 头部前置新条目（保留全部历史）；**禁 `-refactor`** |
| 2 | SKU 指纹 version | `fhes_sku_fingerprint.json` `version`（`versionMatch` 契约）；SKU 主数据 md5/count 未变则不动 |
| 3 | 客户端预检命令 | `contract_points.json:62` `node _preflight_local133.js V5.0.(y+1)` |
| 4 | 云分离门禁 | `_verify_cloud_sep.js:108` 硬编码版本戳 |
| 5 | **自指闭环** | `contract_points.json` 内容变 → 实时算新 md5/字节 → 回写 `_verify_advisor_slot.js` ZERO_REG 第 4 行（顺序：先改 cp.json，后算回写） |
| 6 | 顾问端 6 锁（若改 app.js） | `contract_points.json:54` expectMd5、`_preflight_consultant_src.js:23` ONLINE_MD5、`_verify_advisor_slot.js:78-82` 四行 |
| 7 | 副本等价 | 6 副本 / 3 副本 md5 逐字节全等、纯 CRLF（bareLF=0）、资产闸 ≤1,850,000B |
| 8 | 隔离子集门禁 | GATE A 5/5、GATE B 24/24、`_preflight_local133.js`、`_verify_cloud_sep.js`、`_verify_webclient_slot.js`、`_verify_wypool_equiv.js`、SKU `--check`；⛔ **禁整跑 `fhes_release_gate.js`**（真实云写 + DELETE 整表） |
| 9 | 变异验证 | 真红零假绿；隔离临时目录；零真实写云库、零产品码消耗；⛔ 禁触发 `notify_send()` 真实外发 |
| 10 | 部署 | **另轮当轮显式授权**；穿透 CDN 逐字节取证 + `/api/health` 只读探针 |

> ⛔ 禁跑 `_sync_all92.js`；禁改 `fhes-data.28a5157fbb2c.js`（`bd0d5f9e`/353,088B）与带 hash 资产 `fhes-rx-shelf.7c4e1a9b3f2d.js`；禁 `color:#94A3B8`（既有 41 处不可动，新增用 `var(--color-text-subtle)`）。

---

## 7. 待主理人裁决点

### A 组 · 阻塞性（决定本轮能否动码）
| # | 裁决点 | 备选 |
|---|---|---|
| A1 | **N1 service_role 凭证死结如何破** | ① 维持死结、② 暂缓，本轮先做 ④（推荐）／② 重新尝试凭证迁移（须主理人提供 key 或核实平台能力）／③ ② 改走 2.3 降级形态（只建权威映射、不 PATCH `fhes_visits`） |
| A2 | **本轮动码起始相位** | ① ④ 阶段 C 三相位（推荐）／② ② 档2 优先／③ 仅定稿不动码 |
| A3 | **④ 授权边界** | ① 授权 relay + 顾问端 3 副本 + 客户端 6 副本全三相位（推荐）／② 仅客户端 6 副本／③ 仅设计 |
| A4 | **②③④ 是否分轮串行** | ① 是，每轮单独验收与部署授权（推荐，写冲突决定）／② 否 |

### B 组 · ④ 阶段 C 口径
| # | 裁决点 | 备选 |
|---|---|---|
| B1 | G5 渠道分布卡归属 | ① 顾问端 `renderAdvisorAcqBoard` 追加 `byChannel`（推荐，复用）／② 客户端新建 |
| B2 | G5 `_attr` 过滤缺口解法 | ① 放宽 `_attr` 让带 `utm_*`/`channel` 事件进 relay（推荐）／② 给落地事件附渠道锚 + `aggregateAcq` 按锚过滤／③ 改从 `quick_life_results` 统计（可写性未证实） |
| B3 | G6 档位定义 | ① 维持 S4-2 单档「12 次/年 + 超次 ¥199/次」，UI 只做展示/确认（推荐）／② 扩成多档（须主理人给档位枚举与定价）／③ 本轮只做触发线、不做档位 UI |
| B4 | ③-P2-3 申诉落点 | ① 挂既有 `transfers.appeal_at`、不新建 collection（推荐）／② 新建 collection（须扩 `rebuildFrom` 白名单） |
| B5 | ③-P2-3 是否改顾问端 + relay | ① 授权（推荐，符合遗留清单）／② 仅做客户端入口 |

### C 组 · ②③ 口径
| # | 裁决点 | 备选 |
|---|---|---|
| C1 | S3 键族方案 | ① 暂缓去桩、维持桩不动（推荐，待档2）／② 最小切片方案 B（本人 `u_` 键，定位「本人档案云备份」）／③ 终态方案 C |
| C2 | PIPL 口径 | `redFlags` 是否不入库/不上传、是否只传去标识化摘要、consent gate 与撤回 tombstone（须明确） |
| C3 | `visitWriteBackToFamily` 触发时机 | ① 仍仅 `done` + 补失败重试/入队与错误可观测／② 扩到状态变更 |
| C4 | G3④ 真实 JWT 探针 | 是否授权在已登录环境补跑 P0–P5（禁触发 OTP） |
| C5 | 平台 claim 能力（O-2） | 是否向平台核实 / 解码一份真实 JWT 确认（决定 A 方案可行性） |

---

## 8. 口径订正清单（写入定稿，防止工程师按过时注释动码）

| # | 位置 | 错误表述 | 订正 |
|---|---|---|---|
| 1 | `阶段B底稿:14` | 档2 跨云写回落 **6QA9X** 家庭成员 selfData | 实际写 **relay / lrDReX `fhes_relay_store.users.selfData`**，不存在跨云直写 6QA9X |
| 2 | `app.js:8030` 注释 | 「占位空实现，family_id 空跳过」 | `:8031-8054` **已非空实现**；代码无 `if(!fid)return` |
| 3 | `SQL:37` 待办① | 「改 `fhesCloudCons()` 携带用户 JWT」 | `createCloudFetch` 登录后自动附 Bearer，`fhesCloudCons()` 零改 |
| 4 | `三流实现指令 V1.1` P3-2 方案 B | 新增 `wb_fhes_fid_<fid>_archive_<mid>` | **作废**：撞顾问端 ZERO_REG md5 锁 + 被 `pickSelfFidData` 无白名单自动扩散医疗明细到家庭快照页，违背 §8.4 |
| 5 | 文档「6 处锁 / 3×HTML」 | 隐含 3 个 HTML 均在册 | ZERO_REG 实测 **4 行**，`publish-advisor/index.html` **未在册**，以脚本实测断言为准 |
| 6 | `V1.1` P3 worker 初判 | 去桩＝接通末端 writer / `fhesCloud.db.set` | 真实链路见 §3.2；SDK 侧 `.db.set` 零实现 |

---

## 9. 未证实项（禁止当作事实，须探针/平台核实）

1. 平台 OAuth 是否支持自定义 `family_id` claim / Access Token Hook（决定方案 A）。
2. 线上 relay env 是否注入 `SERVICE_ROLE_KEY` / `RELAY_CLOUD_KEY`（决定方案 C 硬前置）。
3. 网关是否以 Bearer 优先判 `authenticated`；`auth.uid()` 是否等价于 `session.user.id`。
4. `quick_life_results`（6QA9X，`owner_id=auth.uid()`）对 `_trackFlush` 写入行是否可写。
5. relay `fhes_relay_events` 对 UTM 事件端到端可写/可读（本轮零云库读写，未取证）。
6. 「干预/陪跑频次档位」可选档位正式产品定义（代码中无）。
7. 礼盒「自动派发巡访计划」在运营后台未建时的过渡落点。
8. 申诉裁决状态机（无既有接口，§4.3 全为建议）。
9. G5 复用既有 `POST /api/events` 是否触 `阶段B架构设计:18`「禁止写 fhes_relay_events」的 G1 相位约束（本稿判为「复用既有通道、非新增端点」，须设计 owner 确认）。
10. `uid`（`fhesSelfUid()`）与 `user.id` / `fidMirror._m.id` 命名空间一致性；`arc.fid` 权威落点。
11. `VISIT12-20261109-001` 当前有效性与余量（零云库读写，未查）。
12. `_sync_all92.js` 禁跑约束的真码出处（来自项目铁律，worker 未定位）。
13. relay `pUpsert` 层是否有 CAS/版本号（就 `merge` `:144-147` 而言未见）。

---

## 10. 结论

- **① 已闭环**（全量部署 + 穿透 CDN 取证 + 记忆/日志刷新）。
- **②③④ 的设计输入已齐，但「直接动码」存在两个必须前置的条件**：(a) ② 被 N1 凭证死结硬卡，且 ③ 硬依赖 ②；(b) ②③④ 两两写冲突，必须分轮串行。
- **唯一可在本轮无阻塞启动的是 ④ 阶段 C**（方案 A 三相位，后端多数已复用），建议以此为首轮动码相位。
- 主理人四项裁决已于 2026-11-11 下达（§11.1），本稿升 **V1.1 定稿**，工程师据此动码。动码产物上线仍须**另轮显式部署授权**。

---

## 11. 裁决结果与实施规格（V1.1 定稿 · 2026-11-11）

### 11.1 主理人四项裁决

| # | 裁决点 | 裁定 |
|---|---|---|
| A2 | 本轮动码起始相位 | **先做 ④ 阶段 C**（② 待 N1 凭证死结裁决，③ 待 ② S1 就绪） |
| A3 | ④ 授权边界 | **全三相位**：relay `server.js` + 顾问端 3 副本/6 锁 + 客户端 6 副本 |
| B1+B2 | G5 归属与 `_attr` 缺口 | **顾问端 `renderAdvisorAcqBoard` 追加 `byChannel` + 放宽 `_trackFlush` 的 `_attr` 过滤**（让带 `utm_*`/`channel` 的事件一并进 relay `POST /api/events`） |
| B3 | G6 档位 | **维持单档**：S4-2「12 次/年（每月 1 次）+ 超次发新码补购 ¥199/次」；UI 只做展示/确认，不引入多档定价 |

按推荐固化、未逐项再问：B4 申诉挂既有 `transfers`、不新建 collection；B5 授权改顾问端 + relay；C1 ③ S3 本轮**维持 `fid_not_ready` 桩不动**；A4 ②③④ 分轮串行；采用方案 A（按文件组三相位）。

### 11.2 相位 1 · relay-only（本轮唯一允许首先动的文件）

**文件**：`fhes-relay-svc/server.js`（基线 `<TOKEN_REDACTED>` / 45,719B / **737 行纯 CRLF**：字节级实测 CRLF 对=737、bareLF=0、bareCR=0、末尾 `0d0a`）。⛔ 新增行一律 CRLF、既有字节零改动，**绝不转 LF**。
> ⚠️ 2026-11-11 订正：派单初稿曾记「裸 LF」，系 PortableGit `$'\r'` ANSI-C quoting 失效导致 `grep -c $'\r'` 误返 0 的误判；lead 已用 Node Buffer 字节级 + `od` 双证复核并订正。已完成的部署与 CDN 取证对象本就是这个 CRLF 文件，不受影响。

**真码锚点（lead 已复核）**：
- `rebuildFrom()` `:97-115`，`:110` 白名单**已含 `transfers`** → 申诉字段挂既有 collection，**禁止扩白名单 / 新建 collection**（N-07 重启即丢，T94 `redeems` 已踩坑）。
- `POST /api/code/transfer` `:547-576`：建 `DB.transfers[_tid]`（`:566` 字段含 `appeal_at:0`），`pUpsert('transfers',_tid,_rec)` `:571`。
- `POST /api/code/transfer/confirm` `:577-606`：→ `confirmed`，写 `confirmed_at`。
- `POST /api/code/transfer/revoke` `:608-628`：`:614` 超 24h 返回 `403 {err:'exceeded 24h; submit appeal for admin'}`；`:617-622` 回退范式（`_rr.phone=original_phone`、`assigned_uid=purchaser_uid`、`transfer_status='none'`）。
- `GET /api/code/transfer/status` `:375-381`：已返回 `appeal_at` / `can_self_revoke`。

**新增两个端点（仅追加路由，不改既有路由体）**：
1. `POST /api/code/transfer/appeal` — 入参 `{transfer_id, uid, reason}`；校验 transfer 存在、`status==='confirmed'`、确已超 24h（`Date.now()-confirmed_at > 24*3600*1000`）、`uid` ∈ `{purchaser_uid, assigned_uid}`；写 `_tr.appeal_at=Date.now()` / `appeal_reason` / `appeal_status='pending'` / `appeal_by` / `history[]` 追加 `{at,from:'confirmed',to:'appeal_pending',by:'user',note}`；`pUpsert('transfers', tid, _tr)`；返回 `{ok:1,status:'appeal_pending',appeal_at}`。重复提交 → 409。
2. `POST /api/code/transfer/appeal/resolve` — 入参 `{transfer_id, decision:'approve'|'reject', admin}`；须 `appeal_status==='pending'`；写 `appeal_status` / `appeal_resolved_at` / `appeal_by_admin` / `history[]`；`approve` 时**复用 `:617-622` 回退逻辑**并置 `_tr.status='revoked'` / `revoked_at=Date.now()`；`reject` 保持 `confirmed`；`pUpsert` 落库；返回 `{ok:1,status,decision}`。
3. （可选）`GET /api/code/transfer/status` 响应补 `appeal_status` / `appeal_reason` / `appeal_resolved_at`，缺失给 `''`/0，保持向后兼容。

**⛔ 禁止**：
- **调 `notify_send()`**（`:199-217`；email 入 `email_queue` 会触发 ACTIVE 的 Agent Mail 每小时真实外发，N5）。新增路由**零通知**，结果由相位 3 前端读 `status` 展示。
- 写 `fhes_relay_events` / `email_queue` / `notifications`；**不新建 collection、不发码、不核销、不改产品码主数据字段**（`used_count` / `status` / `max_uses` / `bound_uid` 等）。
  - ⚠️ **例外（lead 裁决 2026-11-11，消除 R7 字面张力）**：`approve` 分支复用 `:617-622` 回退范式时，**允许** `pUpsert(codeCollectionName(kind), code, _rr)` 写既有 `productcodes` / `rolecodes` 的 `phone` / `assigned_uid` / `transfer_status` 三字段——这是验收③「approve 必须回退 `transfer_status='none'`」所必需，与既有 `/revoke` 同构。原「不写 productcodes/rolecodes」措辞过宽，以此条为准。
- 不改 `rebuildFrom` 白名单。
- 改 `cloudReq()`（`:38-83` 超时重试）、`/api/productcode/redeem`（`:504` `assigned_uid` 补齐）、`:86-88` 三字面量（P2-02 铁律）及任何既有路由体。
- 不碰 `fhes-relay-svc/public/index.html`（相位 2 才重建）。

**验收**：`node --check` PASS；隔离子集变异至少 3 组真红（①删 `pUpsert`→不落库 ②删 24h 校验→未超 24h 也能申诉 ③删 `decision` 分支→approve 不回退）；零真实云写、零产品码消耗；上报 md5/字节 + **字节级行尾核算**（CRLF 对 / bareLF / bareCR / 末尾 hex），保持**纯 CRLF 且 bareLF=0**。

### 11.3 相位 2 · 顾问端（相位 1 验收通过后启动）
- `src/consultant/app.js`：`renderAdvisorAcqBoard()` `:10570-10589` 在既有 6 个 `acqStat()` 后追加 `byChannel` 渲染块（数据源 `d.byChannel`，口径标注「事件数」）；新增「申诉管理视图」（列 `appeal_status='pending'` 的 transfers，调用相位 1 的 `appeal/resolve`，提供 approve/reject）。
- 重建：`_rebuild_cons_p202.js`（⛔ 不跑 `_build.js`）→ 3 副本 `cp` 同步 → 刷 6 锁，含 `contract_points.json` 自指闭环（先改 cp.json → 实时算新 md5/字节 → 再回写 `_verify_advisor_slot.js` ZERO_REG 第 4 行）。
- GATE A 5/5 + GATE B 24/24；变异验证真红零假绿。

### 11.4 相位 3 · 客户端（相位 2 验收通过后启动）
- 真源二进制编辑保持纯 CRLF：
  1. **G5**：`ev()` `:22345` 区域注入 UTM（`location.search` 解析 `utm_source/medium/campaign/content/term` → 持久化 `FHES_TRACK_CHANNEL` 于 localStorage → **仅在确有 `utm_*` 时写入 `payload.channel`**，且显式 channel 不覆盖；写入点须在任何 `boundCode` 默认值赋值之前，以保住 `_verify_p2_02_attr.js` A1 对「无显式 channel 时 `advisor_invite`」的断言）；`FHES_EVENT_CODES` `:22338-22344` 登记渠道/落地码（实测 16 码，文档「15 码」stale）；**放宽 `_trackFlush` `:22347` 的 `_attr` 过滤**，让带 `utm_*`/`channel` 但无 `boundCode` 的事件也 PUSH `POST /api/events`（须验证 `aggregateAcq` `:232` 的 `boundCode` 严格过滤不串数）。
     > ⚠️ **G5 口径裁决订正（2026-11-12，主理人裁定「零改 server.js」）**：绑定态事件天然带 `boundCode`、天然进 relay（`:22347` 的 `_attr` 本就只滤 `boundCode`），故**渠道统计由 `payload.channel` 经 `aggregateAcq.byChannel` `:255` 分组达成**，口径＝「该顾问码带来的归因用户来源渠道分布」，**零改 `fhes-relay-svc/server.js`**。放宽 `_attr` 的真实价值＝未绑定落地事件留痕（进 `fhes_relay_events`、不进任何 `/api/acq` 聚合、不串数），非渠道统计。⇒ 相位 3 只改客户端；② 档2 与 R5 鉴权硬闸口未闭合前亦不补 `server.js`。
  2. **G6**：在 `:22691` `if(isElder){fhesElderOpen(u.id,code);}` 成功分支追加「创建巡访计划/档位持久化」钩子；档位 UI 按 **S4-2 单档**（12 次/年、每月 1 次、超次 ¥199/次）只做展示/确认；用独立 storage key，勿复用 `fhes_elder_profile_<uid>`；⛔ 不碰 `FHES_SKU` / `activateVerify`，不新增 SKU、不新建端点/支付。
  3. **③-P2-3**：「我的转移/申诉状态」入口，复用 `GET /api/code/transfer/status` 展示 `status/appeal_at/appeal_status/can_self_revoke`；超 24h 且 `can_self_revoke=false` 时提供 `POST /api/code/transfer/appeal` 提交。
- 四戳 bump **V5.0.29** + §6 十步清单全部执行；6 副本 md5 全等、bareLF=0、资产闸 ≤1,850,000B（余量 64,356B）。
- 隔离子集门禁全绿 + 变异验证（含「`fhes_events` 全锁下主链路仍落库」用例）。

### 11.5 边界
- 三相位**串行**，同文件组不并行；每相位独立验收后再进下一相位。
- **部署另轮显式授权**；本轮动码产物不得自动上线。
- ② / ③ 本轮**零动码**：② 的 N1 service_role 凭证死结、③ 的键族/PIPL 设计（§3）留待后续轮裁决。

### 11.6 部署前硬闸口（2026-11-11 独立验证披露，未闭合不得上线）

独立验证者 `stagec-p1-qa` 对相位 1 给出 **PASS 可放行相位 2**（8/8 规格项、42 条 vm 断言 0 FAIL、4 组反向变异全真红、构造性还原逐字节等于基线），但披露以下真实风险：

| # | 风险 | 坐标 / 实证 | 处置 |
|---|---|---|---|
| **R5 ★** | **`POST /api/code/transfer/appeal/resolve` 无任何鉴权**：不传 `admin`、不带任何密钥头仍返回 200 并触发产品码归属回退 | `server.js:650-677`；QA vm 实证 | **不在相位 1 假闭合**。项目现成 `checkNotifyAuth()`（`:175-180`）在 `RELAY_NOTIFY_SECRET` 未配置时 `return true`，复用＝假鉴权；真鉴权所需服务端凭证基础设施尚未建立（与 N1 凭证迁移死结同源），而把密钥放进纯前端顾问端 HTML 等于直接暴露。⇒ **登记为部署前必须闭合的硬闸口，随 N1 凭证迁移轮统一解决**。本轮产物不部署，线上不受影响。 |
| R1b | `resolve` 仅校验 `appeal_status==='pending'`，不校验 `status`；畸形脏数据（`status='revoked'` 且 `appeal_status` 被重置为 `'pending'`）可二次回退 | `:655` | 随 R5 轮一并加 `status==='confirmed'` 前置 |
| R6 | `appeal` 空 `uid` 理论越权窗口：畸形 `assigned_uid=''` 时用 `uid:''` 绕过 403 | `:638-639` | 随 R5 轮一并加非空 uid 防御校验 |
| R7 | §11.2 禁止清单与「复用 `:617-622` 回退」字面张力 | §11.2 | 已在 §11.2 就地订正 |

- ⛔ **上线判定**：三相位产物完成后，若 N1 凭证迁移与 resolve 鉴权未闭合，**不得部署 lrDReX relay**，亦不得开放相位 2 的申诉管理视图。部署授权轮须显式复核此表。
- 相位 2 照规格实现 approve/reject 按钮（供沙箱验证与后续联调），但须明确其调用的是**待鉴权端点**，UI 不得暗示已具备管理员鉴权。
