# D4b 路线A 独立怀疑式交叉验证报告（d4b-verify / fresh eyes）

- 日期：2026-12-04
- 验证人：d4b-verify（独立 QA，不信任实施工程师自测，全部自己重证）
- 对象：D4b 路线A「客户旅程进度在顾问端可见」本地改动（实施人 d4b-impl-eng）
- 方式：**全程只读**；不写真源、不部署、不碰线上、不刷任何门禁锁、不 git commit；变异在内存副本 / vm 沙箱做
- 权威底稿：`docs/QA_D4b_routeA/D4B_ROUTEA_IMPL_REPORT.md`；备份基线 `_bak_d4b_routeA_20261204_010100/`

---

## 结论：VERDICT = **PASS**

| 关键交付问题 | 结论 |
|---|---|
| D4b 在真实环境能否读到客户旅程进度？ | **能**（读链四段闭合，键族/值结构/挂载/展示全实证；详见 §2） |
| 门禁锁状态是否正确？ | **正确**（有意锁旧值未刷，两门禁恰为 4/5 与 23/24，仅 B3/A23 红；详见 §7） |
| 独立变异真红零假绿？ | **是**（自写 4 项变异全 TRUE_RED，控制组 FALSE_GREEN=0；详见 §8） |

验证断言总计 **36/36 PASS**；门禁 2 个独立运行符合预期；变异 4/4 TRUE_RED。

---

## §1 指纹、字节、编码、语法（独立 md5sum + wc -c + Buffer 逐字节）

| 项 | 实测 | 期望 | 判定 |
|---|---|---|---|
| `src/consultant/app.js` | `<TOKEN_REDACTED>` / 1,003,411 B | 同 | PASS |
| 改前基线 `_bak_.../app.js` | `<TOKEN_REDACTED>` / 998,695 B | 同 | PASS |
| 字节增量（Buffer.byteLength 精确） | +4,716 B | +4,716 B | PASS |
| 四副本 HTML 全等 | `<TOKEN_REDACTED>` / 1,065,304 B ×4 | 同 | PASS |
| 纯 CRLF | app.js CRLF=13,280、bareLF=0、bareCR=0；HTML bareLF=0 | 全 CRLF | PASS |
| UTF-8 roundtrip | `Buffer.from(s,'utf8')` 与原 Buffer 逐字节相等 | true | PASS |

四副本：`publish-consultant/fhes-consultant-platform.html`、`fhes-relay-svc/public/index.html`、`publish-advisor/index.html`、`_publish_relay_newcloud/public/index.html`。

**语法说明（重要澄清）**：`app.js` 是构建真源，含 `</script><script src=...></script><script>` 分段边界（L11849/11850/11851/11867），直接 `node --check src/consultant/app.js` 会在 L11849 报 `Unexpected token '<'`——这是构建源格式所致，**非语法缺陷**。正确做法是对重建后 HTML 的每个内联 `<script>` 块单独语法检查：实测 3 个块（899,478B / 796B / 125,647B）全部 `new vm.Script()` 解析通过，BAD=0。

字节计数全程用 `Buffer.byteLength` / 原始 Buffer.length，未用 `string.length` / `len(str)`。

## §2 关键问题：真实环境读链是否闭合（逐段实证）

旅程进度从客户到顾问端的完整链路，逐段钉死：

1. **客户端写键格式**：`publish-personal/fhes-journey.b57a69ce.js` 的 `personalKey()`（L195-211）产出 `wb_fhes_` + `u_` + `uid` + `_journey_` + `mid`。当 `entNid≠curUser().id` 时走 `P+'u_'+uid+'_...'` 分支（用 curUser().id），否则用 `w3dlvKey('journey',mid)`=`PREFIX+'u_'+entNid()+'_journey_'+mid`。两条路都使最终云键为 `wb_fhes_u_<用户id>_journey_<mid>`——**这正是实施报告 §8.2 担心的 entNid≠cloudUid 风险，实测已被客户端 personalKey 分支消解**。
2. **值结构**：`pushPersonal()`（L321-324）`JSON.stringify({v:1,mid,updatedAt,stages:[...]})`，与 `pickSelfJourney` 期望结构一致。
3. **入 selfData 并上云**：`selfCloudData()`（客户端 L10489）按前缀 `PREFIX+'u_'+u.id+'_'` 收集 localStorage 键（含旅程键）→ `pushSelfCloud()` POST `/api/user/<id>` → relay 逐键合并进 `DB.users[id].selfData.data`（`_publish_relay_newcloud/server.js` L376-394）。
4. **顾问端读整表**：`syncAll()` L8294 `apiGet('/api/all')`；relay `/api/all`（server.js L1228-1241）原样投影 `DB.users`（含 selfData.**data**），**不是** `/api/submit/<id>` 的五字段投影。
5. **解析与挂载**：`pickSelfJourney(u.selfData)` 用真实 `_parseObj`（L7737，`JSON.parse`）解析值，坏 JSON 返回 null 并跳过；已有客户分支 L8357-8360 与新建客户分支 L8386 **两处都挂** `cloudJourney`；`_setFields`（L8279）按 Object.keys 全量拷贝，含 `cloudJourney`（无白名单漏字段）。
6. **展示可达**：`renderDeliverables()` 经导航 `id==='delivery'` 可达（L874），L4369 `try{h+=consJourneyProgressHtml(cid)}catch(e){}` 挂载于合规提示行之前。

结论：链路 1→6 闭合；**在客户已登录并完成旅程打卡、selfData 已上云的前提下，顾问端能读到并展示旅程进度**。剩余唯一依赖是运行时条件（客户端 cloudReady + 已打卡 + 已同步），非代码缺陷。

## §3 正则命中实证（vm 沙箱直接执行真源正则）

| 测试 | 结果 |
|---|---|
| `wb_fhes_u_<EXAMPLE_UID>_journey_c1` 命中，捕获组=`c1` | PASS |
| 快照判新键 `wb_fhes_journey_snapat_c1`（无 `u_` 前缀）不命中 | PASS |
| 家庭轨键 `wb_fhes_fid_F123_journey_f` 不命中 | PASS |
| 报告授权键 `wb_fhes_u_<uid>_rptconsent` 不命中 | PASS |

`SELF_JOURNEY_RE=/^wb_fhes_u_.+?_journey_(.+)$/` 精确字面量在真源出现且仅出现 1 次。snapat 键不会被误解析。

## §4 读链 / 解析正确性（vm 执行真源函数）

- 空 `sd` / 无 `data` → `{}` PASS
- 合法样本按 `mid` 分桶只产出 `c1`（snapat/fid/rptconsent 全部排除）PASS
- 阶段/动作规范化字段齐全（id/period/goal/done/doneTs/status/actions）PASS
- `updatedAt` 透传 PASS
- 坏 JSON → 跳过并返回 `{}` PASS；值为数组 → 跳过 PASS；`stages:[]` → 跳过 PASS
- **已有客户分支真实 try 块执行**：有旅程时 `up.cloudJourney` 被写入；无旅程时不制造空键 PASS

## §5 展示合规

- 未选客户（`cid` 空）→ 返回空串，不渲染 PASS
- 渲染含人的语言阶段标签（如「第1周 · 降低执行难度」）、已完成动作、完成时间、「最近同步」PASS
- 只展示已完成动作，未完成动作不出现 PASS
- 无旅程数据显示「客户尚未同步旅程进度。」PASS
- XSS：`<script>` 被转义为 `&lt;script&gt;`，无裸 `<script>` PASS
- raw 分值/工具名过滤：「得分/severity/tanwei」被过滤、人的语言动作保留 PASS
- 内部键名不泄漏：`cloudJourney`/`updatedAt`/`doneTs`/`wb_fhes_u_` 均不出现在输出 HTML PASS
- 展示只用 `d4bJourneyLabel(st)`（id 映射或经 `d4bJourneySafeText` 过滤的 period）与动作文本，`goal`/`status` 不直接渲染 PASS

## §6 禁改复验（只读取证）

| 项 | 实测 | 判定 |
|---|---|---|
| `_publish_relay_newcloud/server.js` | `<TOKEN_REDACTED>` | 未变 PASS |
| 客户端 journey 外置件（旧） | `publish-personal/fhes-journey.d46189b6.js`=`<TOKEN_REDACTED>` | 未变 PASS |
| 客户端 journey 外置件（D4a 新） | `publish-personal/fhes-journey.b57a69ce.js`=`<TOKEN_REDACTED>` | 未变 PASS |
| `_publish_relay_newcloud/data.json` | `<TOKEN_REDACTED>`，mtime 2026-11-29（早于 D4b） | 未碰 PASS |
| `station.svc` | 全盘不存在（无该文件可碰） | N/A |
| relay / 客户端真源 / 采集 | OLD 备份中 `SELF_JOURNEY_RE`/`pickSelfJourney`/`consJourneyProgressHtml`/`d4bJourneySafeText`/`cloudJourney` 命中均 0；本次改动文件面仅 app.js + 4 HTML | 改动受限 PASS |
| `publish-personal/fhes-workspace.html` | `8303f0df…`/1,849,396B，script src=`fhes-journey.b57a69ce.js` | 系 D4a 新值，非 D4b 漂移（按 team-lead 澄清，不计回归） |

## §7 门禁锁状态（未部署正确态）

锁文件（与备份逐字节全等，未刷）：

- `_verify_advisor_slot.js` ZERO_REG 仍锁 `app.js=eaaa908d/998695B`、三副本=`816c57f3/1060588B`
- `_preflight_consultant_src.js` `ONLINE_MD5='<TOKEN_REDACTED>'`
- `contract_points.json` `consultant_md5_lock` 仍锁旧值（`contract_points.json` md5 `3c4067d1…` 未动）

独立运行（脚本经确认无写副作用，纯只读）：

| 门禁 | 结果 | 红项 | 判定 |
|---|---|---|---|
| `_preflight_consultant_src.js` | 4/5 | 仅 B3（线上真品 md5 仍锁旧值 `816c57f3…`） | 符合预期 PASS |
| `_verify_advisor_slot.js` | 23/24 | 仅 A23（ZERO_REG 锁旧指纹；不一致项正好是 app.js + 两份 HTML 共 3 个 D4b 有意改动文件） | 符合预期 PASS |

**其余项全绿**。这是「本地已改、线上未部署、锁有意未刷」的正确态，**不是回归**。若部署后不刷锁才会误判；本轮不刷锁正确。

## §8 独立变异测试（自写，不用实施工程师脚本）

在**内存源码副本 + vm 沙箱**做，不写真源。每项验证「预期断言转红」=TRUE_RED；真源码控制组 FALSE_GREEN=0。

| 变异 | 改动 | 转红断言 | TRUE_RED |
|---|---|---|---|
| M1 | 正则 `journey→rpt`（键不再命中） | F1, P3, MO1 | ✅ |
| M2 | 去已有客户分支挂载（删 `up.cloudJourney` 赋值） | MO1 | ✅ |
| M3 | 破坏 raw 分值/工具名合规过滤 | D6 | ✅ |
| M4 | 去 XSS 转义（`escHtml(items[ii])→items[ii]`） | D5 | ✅ |

控制组（真源码）：36/36 PASS，FALSE_GREEN=0，BUILD_FAIL=0。OLD 反向对照：改前备份无任何 D4b 标记，若用它跑本 harness 会在抽取阶段失败（非假绿）。

## §9 铁律复核

- 零新增采集、relay 零改、未改 server.js、未碰 data.json / station.svc、未建回执签署对象。
- 只改顾问端真源 + 其构建产物四副本；OLD 备份中 D4b 标记全 0；改动文件面受限。
- 全程只读；门禁脚本确认无写副作用后运行；变异只在内存/vm；未部署、未刷锁、未 git commit。
- 中文 UTF-8；字节计数用 Buffer，未用 string.length/len(str)。

## §10 剩余风险 / 待授权（非本轮 FAIL）

1. **部署与刷锁未授权**：本地态；上线须另轮显式授权，部署后逐字节取证并统一刷 `contract_points.json` / ZERO_REG / ONLINE_MD5 三处锁。届时门禁应由红转绿（属正确闭环，非本轮范围）。
2. **运行时依赖**：需真实客户已登录、已打卡、selfData 已上云，顾问端才能显示；entNid≠cloudUid 的代码风险已由客户端 `personalKey()` 分支消解，但仍建议线上以真实客户数据做一次端到端确认。
3. `publish-personal/fhes-workspace.html` 既有指纹（`8303f0df…`）与旧底稿不符系 D4a 改动，按 team-lead 澄清不计 D4b 回归。

---

## 证据文件

- 本报告：`docs/QA_D4b_routeA/QA_D4b_ROUTEA_VERIFY_REPORT.md`
- 独立 harness（自写）：`_work_d4b_verify/verify_d4b.js`
- 结构化结果：`_work_d4b_verify/verify_result.json`（36 断言 + 4 变异明细）
