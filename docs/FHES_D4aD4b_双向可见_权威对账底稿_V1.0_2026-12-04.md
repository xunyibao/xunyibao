# FHES D4a/D4b 双向可见 权威对账底稿 V1.1（定稿·已拍板）

- 日期：2026-12-04
- 状态：**主理人已拍板（路线A / 个人轨先行 / relay 零改）→ 本地实施待派 / 部署未授权**
- 变更：V1.0→V1.1 锁定三项拍板结果；补入追加取证的键族源码实证订正、行号订正、entNid 口径风险、指纹异常标注。
- 取证方式：四路只读取证（文档 / 客户端 / 顾问端 / relay），md5sum + wc -c + grep -niE(UTF-8) + 逐段精读；未用 JS string.length / Python len(str) 计算中文 UTF-8 字节数
- 需求原话：「让客户履约回执在顾问端可见，同时让顾问端给客户的服务进程及内容在客户端也要可见。」

## 0. 真源指纹（落盘时复核，无漂移）

| 文件 | MD5 | 字节 |
|---|---|---|
| publish-personal/fhes-workspace.html | <TOKEN_REDACTED> | 1,849,396（上限 1,850,000，余 604B） |
| src/consultant/app.js | <TOKEN_REDACTED> | 998,695 |
| _publish_relay_newcloud/server.js（权威源） | <TOKEN_REDACTED> | 352,926 |
| fhes-relay-svc/server.js（冻结源，非部署目标） | <TOKEN_REDACTED> | 136,924 |
| publish-personal/fhes-journey.d46189b6.js（已落地外置件） | <TOKEN_REDACTED> | 32,560 |

## 1. 需求与术语裁定

1. **补齐 D4a 定义**：既有文档体系只有 D4（客户端部署）与 D4b（顾问端回执可见），无 D4a。全库检索 `D4a` 唯一命中 `docs/assertion-changes.md:155` 的色值 `#D4A843`，系假阳性。本底稿定义：**D4a = 顾问端给客户的服务进程及内容在客户端可见；D4b = 客户履约回执在顾问端可见。**
2. 「双向可见」在既有文档中本就是**两条独立链**，键族与通道不同、不可混用：客户→顾问走 selfData `journey` 键族，顾问→客户走 `psvc_<cid>` submit 记录（PERSVC3 契约）。

## 2. 取证证据链（四路）

### 2.1 文档侧
- 干预旅程 origin：`FHES_P2_#4-3_干预旅程_mini-PRD`，键 `fhes_intervention_journey_<mid>`，纯本地，明确非目标含「跨账户/云端同步/顾问编排」（正是 D4a/D4b 要补的缺口）。
- PERSVC3 三端履约闭环底稿 §4：`psvc_<cid>` 存 `db.submits`，顾问写 `POST /api/submit/psvc_<cid>`，客户端 `apiGet` 读 report；已拍板「三端联动造真内容、不用占位」。
- 定稿 V1.1 §5.2/§6：D4b 定义为顾问端加 `pickSelfJourney()` + 客户履约展示区 + 新云部署，独立授权；P3-A 本地+云双写。
- 派单 V1.0 §7：D4b 明确「另轮授权」，relay server.js 零改动。
- 术语重大分歧：文档里的 journey 回执键族出现三种写法，见 §3-C1。

### 2.2 客户端侧（fhes-workspace.html + 外置件）
- 旅程两层 UI：① 家主页一级子页「干预旅程」`homeSubJourney`→`journeyRoot`（`:187-195`、`:360`、`:5405`、`:5443`），由外置件 `fhes-journey.d46189b6.js` 的 `render()`/`renderShell()`（L586-633）渲染；② 家庭看板静态卡 `interventionJourneyCard`（`:253`、`:17309`）。
- 数据源单一：报告快照 `KEYS.syncReport.snap`（`wb_fhes_u_<uid>_sync_report`），`planStepsFromSnap()` 从 `snap.testPlan.stages[].tests[].n/name/desc` 派生三阶段动作名；无结构化 testPlan 时回退 `journeyPlanSteps()`。
- 落地键族（代码实证）：个人轨 `personalKey()` L197-210 = `wb_fhes_u_<uid>_journey_<mid>`；家庭轨 `familyKey()` L211 = `wb_fhes_fid_<fid>_journey_f`；快照判新 `wb_fhes_journey_snapat_<mid>` L31 / `wb_fhes_fid_journey_snapat` L32；旧键 `fhes_intervention_journey_<mid>` L22 + 迁移 L214-236。
- 云写链：`pushPersonal()` L316-332（w3dlvSet/_syncWrite + pushSelfCloud）、`pushFamily()` L337-357（_syncWrite + fidAudit + pushFamilyNow），均为 selfData 通道。
- **旅程页不含顾问服务进程**：`renderShell()` 六区块只有时间轴/动作清单/指标/家庭矩阵/三跳转按钮；「查看顾问方案」`openPlanSheet()` L655-667 只读 `snap.op.main/advice` 静态结论。
- 客户端已有可复用原型但未接入旅程：交付回执徽章 `renderDlvReceipt()`（`:19233`，读 `snap.deliverables`）；PERSVC 面板 `renderPersvcPanel()`（`:10931`）+ `persvcContentLoad()`（`:10927`，读 `apiGet('/api/submit/psvc_<nid>_<c>')`）。
- **客户端无任何回执确认/上传入口**：全 `publish-personal/` 检索「履约回执/服务回执/确认回执/上传回执」0 命中；`persvcStep()` 的 `rcpt:''` 无消费方。

### 2.3 顾问端侧（src/consultant/app.js）
- 三种 journey 回执键族（`pickSelfJourney`/`journeyp`/`journey_p`/`_journey_`）在顾问端**全部 0 命中**——不是「写法冲突选哪个」，而是三条都缺实现。
- 现成解析模板 `pickSelfDeliverables()` L1279-1291：`SELF_DLV_RE=/^wb_fhes_u_.+?_(weekly|brief|meeting)_(.+)$/`，`sd.data[key]` 存 JSON 字符串，`_parseObj()` L7655 解析分桶；挂载点 `syncAll()` L8273（已有客户）+ L8304（新建客户）。
- **关键通道澄清**：`L11284`「整条记录（含 cfg 字段）经 POST /api/submit/<id> 落库后由 GET /api/all 原样读回」，`L11287`「/api/submit/<id> 只回固定五字段投影」。故写走 `/api/submit/<id>`、读固定走 `/api/all`，D4b 回执读回通道可行，无需把数据塞进 report。
- 现有 `receipt` 是顾问单方 `consDlvConfirm()` L4236-4253 写的「已交付」标记，**非客户回执**；`gift`「礼盒回执」在 `DLV_SUBS` L4071 声明但 `SELF_DLV_RE` 不解析、顾问看不到。
- 顾问端「服务进程」三链：链A 付费服务跟踪台 `station.svc`（`stSaveSvc()` L4567-4584，含 logs/prog/status）**纯本地 localStorage、无 apiPost、不上云**；链B 客户旅程产品购买服务进程 `journeySvcCard()` L12988-13018（只读订单状态）；链C 服务交付正文 `psvc_<cid>_<cat>`（consPersvcSave L4193-4235，唯一上云链）。

### 2.4 relay 侧（_publish_relay_newcloud/server.js）
- 两 server.js 均无 journey/receipt/回执/服务进程专用端点，旅程数据寄生通用 selfData KV 通道，relay 是「哑 KV 中转」。
- 写 `POST /api/user/:id` L1719-1767（**纯写入端点，返回体不含 selfData，不能拿它读回**）→ `mergeSelfData()` L376-396 逐键并入 `DB.users[uid].selfData.data`（`data`/`kts` 逐键合并、ts 取 max、顶层写入显式排除 selfData 与 bound_advisor_id 防覆盖；全文件无其他写/删 selfData 路径）；读 `GET /api/users` L1267（`send(res,200,DB.users)`）、`GET /api/all` L1228-1246。
- submit 读链：`GET /api/all` L1232-1244 对 submits 是**整表对象原样赋值**（非五字段裁剪，仅开闸态按 `b3RowVisible` 做行级 key 过滤），故 `db.submits[k].receipt/receiptAt/kind/by/at/owner_id` 写入即可读回；五字段投影只在 `GET /api/submit/<id>` L1343（`{opinion,status,publishedAt,report,reportToken}`，旧版 L1091），与 `/api/all` 是两条不同读链，不矛盾。
- 主存储本地 SQLite `relay-data.db`，data.json 容灾，云端 `fhes_relay_store` 仅可选镜像。
- 归属内核 `b3CallerOwns()` L528-533、`canWriteUser()` L891-896、`b3RowVisible()` L473-492（仅用于 submits）。
- **隐私风险**：`/api/users` 在 `READ_TOKEN_EXEMPT` L443 中，匿名全量可读 selfData；`/api/all` 开闸态只过滤 submits，users 不过滤。
- **文档错误**：定稿所述家庭轨 `/api/fid/:fid` GET 端点不存在，只有 `/api/fid/resolve` 与 5 个 POST 端点。

## 3. 关键冲突澄清（代码实证裁决）

| 编号 | 冲突 | 裁决 |
|---|---|---|
| C1 | journey 回执键族三写法：`_journey_p_<mid>` / `w3dlvKey('journeyp',…)` 正则 `_journeyp_(.+)` / `_journey_<mid>` | **以已落地键为准**：个人 `wb_fhes_u_<uid>_journey_<mid>`、家庭 `wb_fhes_fid_<fid>_journey_f`。前两种未落地，废弃。顾问端解析正则须用 `^wb_fhes_u_.+?_journey_(.+)$`，否则必读空。 |
| C2 | `/api/submit/<id>` 五字段投影 vs `/api/all` 原样读回 | 两条不同读链，均成立：写走 `/api/submit/<id>`（`POST` 整条落库），读若需自定义字段（receipt 等）固定走 `/api/all`（L1232-1244 原样赋值），只走 `/api/submit/<id>` 才会被 L1343 裁成五字段。通道可行，无需改造存储。 |
| C3 | 定稿称家庭轨走 `/api/fid/:fid` | 该 GET 端点不存在，家庭轨只能走 selfData / `wb_fhes_fid_<fid>_journey_f` 键族。 |
| C4 | 两库物理隔离 | 客户端与顾问端数据库 host/publishableKey 不同（不能直接互读），但 relay API 同为 `xunyibao-test` + sharecode `7JURFAAY5E` → 同一 relay，业务数据互通，无需新建中继。 |

## 4. 核心语义分歧（必须主理人拍板）

取证揭示：用户用词与系统实物存在层次错位，直接决定工作量与改动范围。

### 4.1 「客户履约回执在顾问端可见」的两种含义

- **轻量（旅程进度可见）**：客户旅程打卡进度已通过 selfData 上云，只是顾问端没有 `pickSelfJourney()` 解析与展示区。补解析函数 + 展示位即可，relay 零改。这是定稿 V1.1 §5.2 的既定口径。
- **重量（真回执闭环）**：客户端目前**没有任何回执确认/上传入口**，顾问端 `receipt` 只是顾问自证「已交付」。真正的「客户验收/签署回执」数据对象**根本不存在**，需新建：客户端确认入口 + 数据契约 + 写入/上云链 + 顾问端解析展示。

### 4.2 「顾问服务进程及内容在客户端可见」的两种含义

- **轻量（服务内容映射展示）**：顾问服务内容 `psvc_<cid>`（plan/review/report/schedule 等）已上云、客户端已有 PERSVC 面板可读，只是没接入旅程页。在 `fhes-journey` 外置件 `renderShell()` 增区块按阶段映射展示即可，relay 零改。
- **重量（服务进程上云）**：顾问手录的「服务进程」`station.svc`（logs/prog/status/wait_pay→running→done）**纯本地、不上云，客户完全看不到**。要可见需新建顾问端写入 selfData 的逻辑 + 键族 + 客户端读取展示。这是真正的「服务进程」，但也是最大的硬缺口。

### 4.3 两条路线对照

| 维度 | 路线A（轻量·补展示） | 路线B（重量·建闭环） |
|---|---|---|
| D4b 做法 | 顾问端加 `SELF_JOURNEY_RE`+`pickSelfJourney()`，挂 L8273/L8304，扩展「服务交付」页展示客户旅程进度 | 客户端新建回执确认/上传入口 + 新键族 + 上云链，顾问端解析展示真回执 |
| D4a 做法 | 旅程页增区块，复用 `persvc_content`/`deliverables` 读取链按阶段映射 | `station.svc` 服务进程改为上云，客户端旅程页读取展示进度流水 |
| relay | 零改动 | 可复用 selfData，但需在顾问端加写入逻辑（不改 server.js） |
| 新数据采集 | 零新增 | 有新增（回执签署、服务进程字段） |
| 改动面 | 顾问端 app.js + 客户端外置件 | 两端 + 新数据契约 |
| 契合 Nine 铁律 | 完全契合（零新增采集） | 需复核「零新增采集」边界 |
| 交付可见性 | 快，数据已就位 | 慢，需新建多环节 |

**架构师建议**：路线A 先行——数据已就位、relay 零改、能快速交付可验证的双向可见；路线B 作为独立需求分期（真正的回执/服务进程闭环）。但因用户明确使用「履约回执」「服务进程」二词，须主理人确认是否接受「以旅程进度代回执、以服务内容代服务进程」，还是必须做到重量闭环。

## 5. 数据契约（三族键，互不冲突）

| 族 | 键 | 值结构 | 写方→读方 |
|---|---|---|---|
| 旅程进度（个人） | `wb_fhes_u_<uid>_journey_<mid>` | `{version,track:'p',updatedAt,sourceHash,stages:[{id,period,goal,actions:[{id,text,done,checkinId,doneTs}],status,threshold,doneTs}],cloudSynced}` | 客户端 pushSelfCloud → 顾问端 pickSelfJourney |
| 旅程进度（家庭） | `wb_fhes_fid_<fid>_journey_f` | 同上 `track:'f'` + 成员矩阵 | 客户端 pushFamilyNow → 顾问端按 fid 聚合 |
| 服务内容 | `psvc_<cid>[_<cat>]`（relay submit） | `{kind:'persvc_content',cat,cid,by,at,ver,steps:{...},report,owner_id}` | 顾问 consPersvcSave → 客户端 persvcContentLoad（读 report） |

- 注意 `entNid()` 与 `curUser().id` 可能不等：派单 §3.4 陷阱1 要求个人轨用 `curUser().id` 手工拼键，保证推拉同键；D4b 正则须能覆盖实际落键。
- 禁写 `users.selfData` 正文（会被 pushSelfCloud 覆盖）、禁混入 `dlv_<cid>`（已被 delivery_receipt 占用）。

## 6. 资产闸与合规红线

- 主 HTML 仅余 604B，任何新 UI/逻辑必须走外置件（新 hash 版本），主 HTML 仅 Buffer 字节级定点替换（每 old 串命中恰好 1 次，先 dryrun 后 apply）。
- 九铁律：无总分/无医疗诊断/raw 不进客户视图/工具名不进客户视图/六链称谓/算法不改/不造第四类报告/归属隔离/零新增采集（路线B 须复核最后一条）。
- 客户端主 HTML 纯 CRLF、末字节 0x0D、6 副本 `cp -p` 全等；顾问端 app.js 四副本 + 指纹锁；禁 `_sync_all92.js`。
- 客户视图正文须 `escHtml` 防 XSS；云写失败降级本地 + `cloudSynced:false`，显示「客户尚未同步/顾问尚未录入」。

## 7. 待拍板清单

| # | 级别 | 问题 | 建议 |
|---|---|---|---|
| P0-1 | 必须 | 走路线A（补展示，零新增采集）还是路线B（建真回执+服务进程上云闭环）？ | A 先行，B 分期 |
| P0-2 | 必须 | 是否接受「以客户旅程进度代履约回执」？若否，须新建回执签署对象（客户端入口+数据契约） | 由 P0-1 决定 |
| P0-3 | 必须 | D4b 部署顾问端到新云 7JURFAAY5E 是否当轮授权（独立授权，不并入客户端） | 待授权 |
| P1-1 | 建议 | relay 隐私加固：是否新增只读 `GET /api/records/journey`（JWT + `b3CallerOwns` + `fidAccessibleBy`）限制 selfData 读？ | 与「relay 零改」权衡后拍板 |
| P1-2 | 建议 | 家庭轨是否纳入本期 D4a/D4b，还是仅做个人轨先行 | 个人轨先行 |
| P1-3 | 建议 | `gift` 礼盒回执是否补进 `SELF_DLV_RE` 解析（现声明但不可见） | 顺带修 |
| P2-1 | 可选 | K4 快照 ts bug（外置件已用 publishedAt 绕过）是否本期修 | 维持挂账 |

## 8. 授权闸建议

1. 主理人先拍板 §7 的 P0-1/P0-2（业务语义路线）→ 决定底稿升级为实施规格。
2. 若走路线A：D4b = 顾问端 app.js 加解析+展示+四副本+部署新云；D4a = 外置件增区块+主 HTML 定点替换+部署客户端 6QA9X。两端部署**分别显式授权**。
3. QA：控制组全绿 + OLD 反向真红 + 变异 TRUE RED（FALSE_GREEN=0）；线上取证逐字节；真浏览器验收。
4. 全程遵守：备份→底稿→真源单改→QA真红→授权部署→线上取证→刷双锁→真浏览器。

## 9. 主理人拍板结果（2026-12-04）

| 决策项 | 拍板 |
|---|---|
| 实施路线 | **路线A 轻量补展示**——以客户旅程打卡进度代回执、以已上云的 psvc 服务内容代服务进程；两端补解析+展示，零新增采集、relay 零改 |
| 家庭轨范围 | **个人轨先行**——本轮只做个人 uid 轨，家庭 fid 轨另轮 |
| relay 隐私 | **维持 relay 零改**——D4b 复用 `/api/all` 读链，与 dlv_/psvc 同口径；隐私加固留作后续独立议题 |

据此，路线B（新建回执签署对象 + station.svc 上云）整体挂账，不在本轮范围。

## 10. 追加取证订正（V1.1）

### 10.1 键族源码实证——三写法只一成立
客户端 `fhes-journey.d46189b6.js` 全文 grep：`journey_` 仅 personalKey L198 拼 `wb_fhes_u_`+`journey_`+mid；`_journey_p`=0、`journeyp`=0、`_journeyp_`=0；relay 两 server.js 亦 0。文档中另两种写法从未落地。§3-C1 裁决由此坐实：唯一合法键 `wb_fhes_u_<uid>_journey_<mid>`。

### 10.2 entNid 口径风险（实施必查）
`w3dlvKey()`（fhes-workspace.html L10873）内部 `nid=entNid()||uid()`，但 `isSyncKey()`（L10876-10878）白名单前缀用 `wb_fhes_u_`+`cloudUid()` 判定。若 `entNid()≠cloudUid()`，用 entNid 拼的 journey 键会被 `isSyncKey` 判为非白名单→不推送云端→顾问端永远读不到。实施前须实测两者是否恒等；不等则个人轨统一改用 `curUser().id` 拼键（派单 §3.4 陷阱1）。

### 10.3 行号订正
- relay 五字段投影确切位置：权威源 `_publish_relay_newcloud/server.js` L1343，旧 `fhes-relay-svc/server.js` L1091。此前 d4b-cons-map 口述的 L765-770 是顾问端 `consSetCurCid()`，行号记混，作废。
- `/api/user/:id` POST 为纯写入端点，返回体不含 selfData，不可用于读回。
- `mergeSelfData()` 逐键合并、ts 取 max、顶层写回显式排除 selfData 与 bound_advisor_id 防覆盖；全文件无其他写/删 selfData 路径。

### 10.4 取证异常标注
d4b-cons-map 本轮报 `fhes-workspace.html` 指纹 `<TOKEN_REDACTED>`/1,849,964B（记忆中已作废旧版），与其余三路及主理人复核的 `8284fce2…`/1,849,396B 冲突。其 app.js（eaaa908d）与 relay 结论经交叉验证无误、予以采信；所报 HTML 行号不采信，客户端行号一律以 d4a-client-map（8284fce2 基线）为准。

## 附录 A：四路取证证据索引
- 文档：`FHES_P2_#4-3_干预旅程_mini-PRD`、`FHES_专注力成长计划面板三端履约闭环_权威对账底稿_V1.0`、`FHES家庭端IA重构与干预旅程流程执行_设计底稿/定稿_V1.1`、`FHES干预旅程实施规格_工程派单_V1.0`。
- 客户端：`fhes-workspace.html`（`:187-195/:360/:5405/:5443/:1004/:1051/:19242/:19233/:10927/:10931/:17309/:17347`）、`fhes-journey.d46189b6.js`（L22/L31-32/L78-177/L180-192/L197-236/L316-357/L508-667）。
- 顾问端：`app.js`（L808/L837/L874/L1279-1291/L4071-4074/L4165-4176/L4193-4292/L7655-7664/L8207-8304/L11225-11227/L11284-11287/L11487-11488/L1214/L12979-13018/L13117-13192）。
- relay：`_publish_relay_newcloud/server.js`（L13/L106/L113-149/L378-396/L443/L459-533/L574-608/L891-896/L1036-1048/L1228-1345/L1354-1415/L1719-1770）。
