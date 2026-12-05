# FHES 阶段 C 相位 3 客户端 V5.0.29 独立 QA 报告 V1.0

| 项 | 值 |
|---|---|
| 报告名称 | FHES_阶段C_相位3_独立QA报告_V1.0_2026-11-12.md |
| 被测对象 | 阶段 C 相位 3 客户端 V5.0.29（G5 UTM 采集 / G6 长辈安康巡访 S4-2 / ③-P2-3 转移申诉入口） |
| 执行日期 | 2026-11-12 |
| 执行者 | wavec-qa-p3（独立 QA，非实施方） |
| 取证性质 | 全部只读取证 + 本地隔离（vm 沙箱）验证；零真实云写、零产品代码改动 |
| 真根（唯一权威） | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`（下称 `ROOT`） |
| 结论 | **PASS**（详见 §6；附 §5 残留风险与无法验证项，非"只报绿灯"） |
| 变异组数 | 6 组（G5×2 / G6×2 / ③-P2-3×2），真红 6/6、复绿 6/6 |

> 本报告用于补齐「阶段 C 相位 3」缺失的独立 QA 底稿，作为后续放行任何新动码的证据链依据。
> 编写原则：**真实、可复跑、能捕获真实失败**；禁止以「文件存在」充当断言；发现真实失败如实记录、不粉饰。
> 本报告首轮变异中确有一次「断言假绿」被框架捕获并修正，全过程在 §4.2 如实披露。

---

## §1 范围与边界

### 1.1 被测范围（本轮声称落地的三项功能）
1. **G5 UTM 采集 `ev()`**：`utm_source` / `utm_medium` / `utm_campaign` → `payload.channel` + `localStorage.FHES_TRACK_CHANNEL`；`_trackFlush` 的 `_attr` 放宽为 `boundCode 或 channel`。
2. **G6 长辈安康巡访 S4-2 单档**：礼盒购买钩子 + 档位持久化 `fhes_elder_plan_<uid>`（仅 storage、无网络）。
3. **③-P2-3 用户侧转移/申诉入口**：`fhesTransferAppealQuery` GET `/api/code/transfer/status`、`fhesTransferAppealSubmit` POST `/api/code/transfer/appeal`。

### 1.2 已由 team-lead 确认、本报告复验的事实基线
- 客户端 6 副本当前 md5 `<TOKEN_REDACTED>` / 1,791,818 B / V5.0.29 / 纯 CRLF。
- 真源 `publish-client-v412/fhes-workspace.html`。
- 现有证据仅为当日日志自报「9 门禁 PASS」+ 门禁锁值/版本戳旁证，`docs/` 下缺独立 QA 报告 —— 本报告补齐该缺口。

### 1.3 硬边界（禁令清单，全部遵守）
| 禁令 | 执行情况 |
|---|---|
| ⛔ 禁止整跑 `fhes_release_gate.js`（`:76-81` / `scriptPass`→`execSync`，含真实云写 + `DELETE fhes_relay_events`，会抹 P2-02 归因史） | **未运行**。仅只读该文件与 `contract_points.json` 取证禁用依据（§3.4.2） |
| ⛔ 禁止任何真实云写 / 产品码核销 / `notify_send` / OTP | 未发生。所有网络面均为 vm 内存 mock |
| ⛔ 禁用 Python 文本模式 `len(s)` 取字节数（CRLF 折叠 + 中文多字节造假红灯） | 字节数一律 `wc -c`（二进制）；CRLF 用 `open(path,'rb')` 二进制 Buffer 逐字节统计 |
| ⛔ 不得污染真源 6 副本 | 运行前后 6 副本 md5 去重均为 `2935af...`，未被触碰 |
| ⛔ 不得跑 `_sync_all92.js` | 未运行 |
| ⛔ 不得改 `fhes-data.*.js` | 未改；md5 复验 `bd0d5f9e...` 一致 |
| ⛔ 临时产物一律放临时目录并清理 | 输出/脚本均置于系统 TEMP，末尾 `rm -rf` 清除（旧临时目录亦已清除） |
| ⛔ 不要修改任何产品代码 | 全程只读；变异仅在内存字符串/隔离副本 |

### 1.4 6 副本清单（本报告实测定位，全部 1,791,818 B）
| # | 相对 ROOT 路径 | 角色 |
|---|---|---|
| 1 | `fhes-workspace.html` | 根副本 |
| 2 | `publish-client/fhes-workspace.html` | 发布副本 |
| 3 | `publish-client-v412/fhes-workspace.html` | **真源 / 比对基准** |
| 4 | `publish-personal/family.html` | 个人版部署件 |
| 5 | `publish-personal/index.html` | 个人版入口 |
| 6 | `web-client/family.html` | 6QA9X 槽位真身 |

### 1.5 执行环境
Windows 11 / Git Bash；`md5sum`、`wc`、`cmp`、`od`、`grep`、`find` 可用；Node `v22.22.2`、Python `3.13.12`。中文真根以 UTF-8 绝对路径操作；脚本输入使用相对路径（ASCII）规避编码歧义。

---

## §2 方法

1. **逐字节全等**：`find -size 1791818c` 定位全部等长文件 → `md5sum` 全等 → `wc -c`（二进制）确认字节数 → `cmp -s` 将 5 个副本逐一与真源逐字节比对。md5 全等 + cmp 全等构成「逐字节全等」双重证据。
2. **纯 CRLF**：Python `open(p,'rb')` 读二进制 Buffer，统计 `LF`、`CR`、`CRLF` 计数与 `bareLF = LF - CRLF`、`bareCR = CR - CRLF`；`PURE_CRLF = (bareLF==0 且 bareCR==0)`。**不使用文本模式 `len(s)`**。
3. **四戳 / 源级真值**：`grep -n` 定位版本戳与三项功能关键标识符的**精确行号**；逐项核对代码片段确认非注释/死代码，并核对 HTML `onclick` 绑定与业务调用点证明为「活代码」。
4. **边界零漂移**：对 relay / 顾问端 / fhes-data 三文件取 `md5` + `wc -c`，与基线指纹逐位比对。
5. **门禁子集复跑**：先列出 ROOT 实存脚本；据 `contract_points.json` 的 `scriptPass` 命令面，仅挑选**纯本地只读/零云端副作用**的客户端与资产相关项复跑，逐项记录 EXIT 与输出摘要；对脚本先做写操作/网络/外部进程关键字扫描，确认不会污染副本；运行前后复核 6 副本 md5。
6. **变异测试（关键）**：Node `vm` 沙箱，从**物理隔离副本**（`cp 真源 → $TMP/isolated_src.html`）只读抽取目标函数源码；`localStorage`/`location`/`document`/`fetch`/`apiPost`/`fhesCloud` 全部内存 mock。每组执行 `baseline(原码) → mutant(定点破坏) → restored(原码)`，要求 `baseline=PASS`、`mutant=FAIL(真红)`、`restored=PASS(复绿)`；断言一律为**行为断言**（值相等 / 调用次数 / 端点全等），**不以「文件存在」充当断言**。变异锚点缺失即抛错（防假绿）。
7. **可复跑**：全部命令内联于 §7，验证脚本全文见附录 A；临时产物用后即清。

---

## §3 逐项结果（行号 / 指纹 / 断言）

### 3.1 6 副本字节级核验 —— PASS
断言：6 副本 `md5 == <TOKEN_REDACTED>`、`wc -c == 1791818`、与真源 `cmp -s` 全等、纯 CRLF。

| 副本（相对 ROOT） | md5 | wc -c | cmp vs 真源 | LF / CR / CRLF | bareLF / bareCR | PURE_CRLF |
|---|---|---|---|---|---|---|
| `fhes-workspace.html` | `<TOKEN_REDACTED>` | 1791818 | IDENTICAL | 23620 / 23620 / 23620 | 0 / 0 | True |
| `publish-client/fhes-workspace.html` | `<TOKEN_REDACTED>` | 1791818 | IDENTICAL | 23620 / 23620 / 23620 | 0 / 0 | True |
| `publish-client-v412/fhes-workspace.html`（真源/基准） | `<TOKEN_REDACTED>` | 1791818 | REF | 23620 / 23620 / 23620 | 0 / 0 | True |
| `publish-personal/family.html` | `<TOKEN_REDACTED>` | 1791818 | IDENTICAL | 23620 / 23620 / 23620 | 0 / 0 | True |
| `publish-personal/index.html` | `<TOKEN_REDACTED>` | 1791818 | IDENTICAL | 23620 / 23620 / 23620 | 0 / 0 | True |
| `web-client/family.html` | `<TOKEN_REDACTED>` | 1791818 | IDENTICAL | 23620 / 23620 / 23620 | 0 / 0 | True |

> `find ROOT -type f -size 1791818c` 全盘扫描结果恰为上述 6 个文件，无第 7 个等长 HTML；`wc -c` 合计 10,750,908 B（= 1,791,818 × 6）。

### 3.2 V5.0.29 四戳 —— PASS
`grep -n "V5.0.29" 真源` 恰好 4 处命中，行号与基线完全一致：

| 戳位 | 行号 | 代码片段（节选） |
|---|---|---|
| 可见版本标签 | `:292` | `<div ...>FHES 客户端 V5.0.29</div>` |
| 配置对象 | `:488` | `version: 'V5.0.29',` |
| CHANGELOG | `:500` | `var FHES_CHANGELOG='V5.0.29 ① 阶段C 相位3 客户端：G5 UTM 渠道采集注入（零改 relay）；G6 长辈安康巡访档位（S4-2 单档）触发与展示；③-P2-3 我的转移/申诉状态入口（复用 relay /api/code/transfer/*）。; ...'` |
| 运行时版本 | `:7443` | `version:'V5.0.29',` |

### 3.3 源级真值核验（三项功能，均确认为活代码非死代码）—— PASS

#### G5 UTM 采集
| 行号 | 关键标识符 / 片段 | 判定 |
|---|---|---|
| `:22345` | `function ev(code,payload){...}` 内 `_utmGet('utm_source'/'utm_medium'/'utm_campaign')`；`payload.channel=(_utm_src+'/'+_utm_med+'/'+_utm_cmp)`；`localStorage.setItem('FHES_TRACK_CHANNEL', payload.channel)`；无 UTM 时 `_stored=localStorage.getItem('FHES_TRACK_CHANNEL')` 回填 | 主逻辑命中 |
| `:22346` | `function _trackFlush(uid){ try{ if(typeof fhesCloud!=='function')return; ...` | flush 定义 |
| `:22347` | `var _attr=_evRows.filter(function(r){return !!(r&&r.payload&&(r.payload.boundCode\|\|r.payload.channel));}); if(_attr.length){ apiPost('/api/events',{events:_attr}); }` | **`_attr` 放宽为 `boundCode 或 channel`** 命中 |
| `:22429` | 启动期遍历 `_ev_buf` 调 `_trackFlush(...)` | 自举调用 |
| 活代码证据 | `grep -c "\bev\('" 真源` = **24** 处业务调用；例 `:7579 ev('report_view',{...})`、`:16004 ev('bind_consultant',{boundCode:code,channel:'advisor_invite'})` | 非死代码 |

#### G6 长辈安康巡访 S4-2 单档
| 行号 | 关键标识符 / 片段 | 判定 |
|---|---|---|
| `:22615` | `/* ===== 阶段四 孝心礼盒 / 长辈安康订阅（过渡客户端实现，内联追加，T87） ===== */` | 区块起点 |
| `:22651` | `onclick="fhesFilialGiftBuy()"` 购买并开通（长辈安康） | HTML 绑定 |
| `:22658` | `function fhesFilialGiftBuy(){` | 购买函数定义 |
| `:22691` | `if(isElder){ fhesElderOpen(u.id,code); try{ fhesElderPlanPersist(u.id,code); }catch(e){} }` | **礼盒购买钩子精确命中（基线「约 :22691」）** |
| `:22716` | `巡访档位：S4-2（12 次/年 · 超次 ¥199/次）` + `onclick="fhesElderPlanConfirm()"` 确认档位 | 档位 UI + 绑定 |
| `:22746` | `function fhesElderPlanPersist(uid,code){ var plan={tier:'S4-2',freq:'12 次/年 · 每月 1 次',overRate:199,confirmed:false,...}; localStorage.setItem('fhes_elder_plan_'+uid, JSON.stringify(plan)); }` + `function fhesElderPlanConfirm(){ ... plan.confirmed=true; ... }` | **档位持久化键族 `fhes_elder_plan_<uid>` 命中**；仅 `localStorage`、无 `fetch`/`apiPost`/`.insert` |

> 「仅 storage、无网络」经 §4 变异沙箱动态复核：调用 `fhesElderPlanPersist` + `fhesElderPlanConfirm` 后 `fetch`/`apiPost` 调用数 = **0**。

#### ③-P2-3 转移/申诉入口
| 行号 | 关键标识符 / 片段 | 判定 |
|---|---|---|
| `:291` | UI 卡片「授权码转移 / 申诉」：`<input id="fgTransferId">` + `onclick="fhesTransferAppealQuery()"` 查询状态 + `<div id="fgTransferMsg">` | 用户侧入口 + HTML 绑定 |
| `:22746` | `function fhesTransferAppealQuery(){ ... fetch(_relayUrl('/api/code/transfer/status?transfer_id='+encodeURIComponent(id)),{method:'GET',...}) ... }` | **GET `/api/code/transfer/status`** 命中 |
| `:22746` | `function fhesTransferAppealSubmit(){ ... apiPost('/api/code/transfer/appeal',{transfer_id:id,uid:uid,reason:reason}) ... }`，`reason='用户自助申诉：转移后无法自助撤回，超 24h 未决'` | **POST `/api/code/transfer/appeal`** 命中 |
| `:22746` | 条件满足时动态生成 `onclick="fhesTransferAppealSubmit()"` 提交申诉按钮（`can = csr===false && base && (now-base)>24h`） | 活代码 |

> 注：`:22746` 为单行超长行，G6 的 `fhesElderPlanPersist`/`fhesElderPlanConfirm` 与 ③-P2-3 的 `fhesTransferAppealQuery`/`fhesTransferAppealSubmit` 共 4 个函数同处该行，与基线「约 :22746」一致。

### 3.4 门禁子集复跑 —— PASS（8/8）

#### 3.4.1 实际复跑的隔离子集（均为纯本地只读 / 零云端副作用）
先对候选脚本做关键字扫描：`_preflight_local133.js`、`_verify_cloud_sep.js`、`_verify_webclient_slot.js`、`_verify_wypool_equiv.js`、`_verify_p2_02_attr.js`、`_pw_p1_03_events_mutation.js`、`fhes_sku_export.js`、`_check_syntax.js` 均**不含** `fs.write*`/`copy*`/`unlink*`/`execSync`/`spawn`/`fetch`/`require(http|https|supabase)` 等外部副作用；`_verify_cloud_sep.js` 命中的 `WebSocket`/`XMLHttpRequest` 为 vm 沙箱**占位 stub**（`:140`），非真实调用。据此判定可安全复跑。

| 项 | 命令 | EXIT | 输出摘要（判定） |
|---|---|---|---|
| G1 | `node fhes_sku_export.js --check publish-client-v412/fhes-workspace.html` | 0 | `{"md5":"<TOKEN_REDACTED>","version":"V5.0.29","count":48}` |
| G2 | `node _preflight_local133.js V5.0.29` | 0 | `预检: 总 68 | 通过 68 | 失败 0 ALL PASS ✓`；顾问端源漂移守卫 `5 ok / 0 fail`；`B3 线上真品 md5 恒等于锁定值 <TOKEN_REDACTED>` |
| G3 | `node _verify_cloud_sep.js` | 0 | `"total": 30, "pass": 30, "fail": 0, "result": "PASS"`（四副本字节等价 / CRLF 纯 / 资产闸 / 改绑断言） |
| G4 | `node _verify_webclient_slot.js` | 0 | `PASS=26 FAIL=0 SLOT_GATE=GREEN`；含 `fhes-data.28a5157fbb2c.js [bd0d5f9e]` md5 对齐、资产闸 `1791818 B (余量 58182)` |
| G5 | `node _verify_wypool_equiv.js` | 0 | `总: 11 | 通过: 11 | 失败: 0 | 全部通过` |
| G6 | `node _verify_p2_02_attr.js` | 0 | 3 组变异 `MUTATION_OK`（A1_attr_injection / A2_bind_code_registered / A3_relay_push，`realPass=true, mutantFails=true`），`GATE=GREEN` |
| G7 | `node _pw_p1_03_events_mutation.js` | 0 | 3 组变异 `MUTATION_OK`（M1/M2/M3），`GATE=GREEN` |
| G8 | `node _check_syntax.js publish-client-v412/fhes-workspace.html` | 0 | `ALL OK`（6 个 inline `<script>` 全部 `new vm.Script` 通过） |

- 运行前 6 副本 md5 去重：`<TOKEN_REDACTED>`；运行后复验：**同一值**（证门禁未污染副本）。
- 运行后边界 3 文件 md5 复验：与 §3.5 完全一致。
- 各脚本 stdout 收于系统 TEMP 临时目录，取证后 `rm -rf` 清除。

#### 3.4.2 明确排除、未运行的脚本（附依据）
| 脚本 | 排除依据 |
|---|---|
| `fhes_release_gate.js`（整跑） | `:56-64 scriptPass` 经 `execSync` 执行 `contract_points.json` 登记命令。其中 `sep01_live_proof`(`:99-105`)「真实线上 Origin 下 INSERT→SELECT→DELETE 走通 6QA9X」、`relay_cloud_store`(`:139-145`)「真实往返 … DELETE 测试行」、`p1_03_cloud_probe`(`:115-121`) 真实云写、`p2_02_acq_relay`(`:131-137`) 拉真实 relay HTTP 集成、`p1_04_notification`(`:147-153`) 拉 relay 通知 —— 均违反禁令，且 `DELETE fhes_relay_events` 会抹 P2-02 归因史 |
| `_verify_online_sep01.js` / `_verify_relay_cloud.js` / `_verify_p1_03_events_probe.js` / `_verify_p2_02_acq_relay.js` / `_verify_p1_04_notification.js` | 同上，真实云写 / 真实 relay 集成，逐一排除 |
| `_verify_fhes_events_schema.js` | vm 内注入 `WebSocket`/`XMLHttpRequest` 占位且「动态抽取客户端云端配置」，谨慎排除 |
| `_verify_deadcode.js` / `_check_dom_nesting.js` | 面向旧 `src/client/app.js` / 旧 tab 缺陷分析，非本轮真源门禁 |
| `_sync_all92.js` | 明令禁止 |

> 说明：team-lead 背景提及「当日日志自报 9 门禁 PASS」。本报告**不引用该自报结论**，而是独立列出 ROOT 实存脚本、独立筛选隔离子集、独立复跑并逐项记录输出；上表 8 项 + §3.1/§3.2 的等价内联断言（fileSizeLE / crlfPure / fileMd5 / versionMatch / 源漂移）共同覆盖发布闸口的本地断言面。

### 3.5 边界零漂移 —— PASS
断言：relay / 顾问端 / fhes-data 三文件本轮未被改动，md5 与字节数等于基线。

| 文件（相对 ROOT） | 基线 md5（前 8 位） | 基线 B | 实测 md5（完整） | 实测 B | 结论 |
|---|---|---|---|---|---|
| `fhes-relay-svc/server.js` | `c10c4a46…` | 72,604 | `<TOKEN_REDACTED>` | 72,604 | 零漂移 |
| `src/consultant/app.js` | `708acc6c…` | 896,736 | `<TOKEN_REDACTED>` | 896,736 | 零漂移 |
| `fhes-data.28a5157fbb2c.js` | `bd0d5f9e` | 353,088 | `<TOKEN_REDACTED>` | 353,088 | 零漂移 |

> 三项在 §3.4 门禁复跑后再次复验，md5 不变；G2 预检内「顾问端源漂移守卫 5 ok / 0 fail」与 G4「fhes-data md5 bd0d5f9e 对齐」为旁证交叉印证。

---

## §4 变异真红证据（关键）

- 隔离方式：真源只读 → `cp` 到系统 TEMP 的**物理隔离副本** `isolated_src.html`（实测 md5 `<TOKEN_REDACTED>`）；脚本从副本抽取函数源码到 Node `vm`；破坏/恢复在内存源码副本完成，**不写回任何 HTML、不触碰 6 副本**。
- 全部网络面为内存 mock：`fetch` / `apiPost` 仅记录调用（返回 never-resolve thenable），`fhesCloud` 返回内存桩；**零真实云写 / 零核销 / 零 notify / 零 OTP**。
- 判定口径：每组须同时满足 `baseline=PASS`、`mutant=FAIL(真红)`、`restored=PASS(复绿)`；变异锚点若未命中则脚本抛错退出（防假绿）。

### 4.1 六组变异结果（最终复跑，`MUT_EXIT=0` / `VERDICT=ALL_OK`）

| 组 | 功能 | 破坏点 | 断言 | baseline | mutant | restored | VERDICT |
|---|---|---|---|---|---|---|---|
| G5-M1 | G5 UTM 采集 | `payload.channel=(_utm_src+'/'+_utm_med+'/'+_utm_cmp)` → `payload.channel='MUTATED'` | `ev('pv',{})` 后 `rec[3].payload.channel==='wechat/social/autumn'` 且 `FHES_TRACK_CHANNEL` 同值 | PASS `channel=wechat/social/autumn` | **FAIL 真红** `channel=MUTATED` | PASS `channel=wechat/social/autumn` | OK |
| G5-M2 | `_trackFlush._attr` 放宽 | `r.payload.boundCode\|\|r.payload.channel` → `r.payload.boundCode` | 预置「仅 channel、无 boundCode」事件，`_trackFlush('u1')` 后须 `apiPost('/api/events',{events})` 且事件数 ≥1 | PASS `推送事件数=1` | **FAIL 真红** `推送事件数=0` | PASS `推送事件数=1` | OK |
| G6-M1 | G6 档位 S4-2 | `plan={tier:'S4-2',...}` → `tier:'MUTATED'` | `tier==='S4-2' & freq 含 12 次/年 & overRate===199 & confirmed===false；confirm 后 confirmed===true；网络调用数===0` | PASS `tier=S4-2 confirmed=true 网络调用=0` | **FAIL 真红** `tier=MUTATED ...` | PASS `tier=S4-2 ...` | OK |
| G6-M2 | G6 键族写入 | 删除 `localStorage.setItem('fhes_elder_plan_'+uid, ...)`（persist 处） | `localStorage['fhes_elder_plan_u1']` 必须存在且可解析 | PASS `存在` | **FAIL 真红** `(不存在)` | PASS `存在` | OK |
| P23-M1 | ③-P2-3 Query | `/api/code/transfer/status` → `/api/code/transfer/status_MUT` | `fhesTransferAppealQuery()` 须 GET 且 URL `split('?')[0] === '/api/code/transfer/status'`（精确全等） | PASS `GET 命中端点=/api/code/transfer/status?transfer_id=u1` | **FAIL 真红** `GET 命中端点=无` | PASS `GET 命中端点=.../status?transfer_id=u1` | OK |
| P23-M2 | ③-P2-3 Submit | `/api/code/transfer/appeal` → `/api/code/transfer/appeal_MUT` | `fhesTransferAppealSubmit()` 须 `apiPost('/api/code/transfer/appeal',{transfer_id,uid,reason})` 且 reason 含「自助申诉」 | PASS `POST 命中端点=/api/code/transfer/appeal` | **FAIL 真红** `POST 命中端点=无` | PASS `POST 命中端点=/api/code/transfer/appeal` | OK |

汇总输出：
```
========== 变异测试汇总 ==========
组数=6 | 真红捕获=6/6 | 复绿=6/6 | VERDICT=ALL_OK
MUT_EXIT=0
=== 运行后 6副本 md5 去重 === <TOKEN_REDACTED>
=== 临时目录已清理 ===
```

### 4.2 首轮「断言假绿」发现与修正（如实披露，非产品缺陷）
首轮执行时 `P23-M1` **未真红**（`mutant=PASS`），汇总为 `组数=6 | 真红捕获=5/6 | VERDICT=HAS_NG`。根因：

- 首轮断言写成 `String(c.url).indexOf('/api/code/transfer/status') >= 0`（前缀子串匹配）；
- 破坏后的 URL 为 `/api/code/transfer/status_MUT?transfer_id=u1`，**仍包含** `/api/code/transfer/status` 这一子串 → 被误判为 PASS（假绿）。

这说明：**宽松断言会漏捕获真实破坏**，恰是「能捕获真实失败」要检验的反面。处置：
1. 不粉饰、不删除该轮输出，如实记录首轮 `HAS_NG`；
2. 将 `P23-M1` 断言收紧为端点 **pathname 精确全等**：`String(c.url).split('?')[0] === '/api/code/transfer/status'`；
3. 以物理隔离副本重跑 → `6/6 真红 + 6/6 复绿 / ALL_OK / MUT_EXIT=0`。

> 该事件是 **QA 自身断言强度缺陷**，已闭环修正；**不是产品代码失败**。它同时反向证明本变异框架确实能把「不严谨断言」暴露为红灯，而非无条件报绿。

---

## §5 残留风险与无法验证项

1. **未做真实线上/浏览器端到端验证**。本轮按禁令仅做只读取证 + 本地隔离验证；背景所述「6QA9X 部署 + CDN 逐字节取证通过」属历史证据，本次未复验，亦不将其计入本报告结论。
2. **真实云写类门禁未运行**。`sep01_live_proof` / `relay_cloud_store` / `p1_03_cloud_probe` / `p2_02_acq_relay` / `p1_04_notification` 涉及线上 INSERT/DELETE、relay 集成、通知，按 §1.3 禁令排除；其「线上通路可用」结论本报告**无法验证、不背书**。
3. **③-P2-3 的 relay 服务端行为未实跑**。仅在客户端源码层（`:291`、`:22746`）与 vm mock 网络层验证「调用面/端点/方法/载荷」；`/api/code/transfer/status`、`/api/code/transfer/appeal` 的**服务端真实可用性、返回字段契约、24h 超时判定**未做真实 HTTP 验证。`server.js` 仅做边界零漂移（字节未改），未验证端点逻辑。
4. **G5 云端落库未验证**。`_trackFlush` 的 `quick_life_results` / `fhes_events` 双写及 `apiPost('/api/events')` 在沙箱内为 mock；真实云表写入、`uid_hash` 脱敏、归因聚合落库未验证。
5. **G6 礼盒购买完整链路未端到端验证**。仅验证「购买钩子 `:22691` 调用 `fhesElderPlanPersist`」的接线、档位持久化字段与「仅 storage、无网络」；`fhesFilialGiftBuy()` 本身若含下单/网络动作，其真实链路不在本轮范围。
6. **门禁子集为独立筛选，非整跑 gate**。§3.4 的 8 项 + 内联断言覆盖发布闸口的本地断言面，但与「整跑 `fhes_release_gate.js`」不等价（且整跑被明令禁止）；`contract_points.json` 中其余 required 契约点的线上结论不在本报告覆盖范围。
7. **首轮假绿已修正**（§4.2），最终以修正后脚本为交付口径；附录 A 为修正后版本。

---

## §6 结论

| 维度 | 结果 |
|---|---|
| 6 副本 md5 / 字节数 / `cmp` 逐字节全等 / 纯 CRLF（bareLF=0, bareCR=0） | **PASS** |
| V5.0.29 四戳（`:292/:488/:500/:7443`） | **PASS** |
| G5 / G6 / ③-P2-3 源级真值（行号命中 + 活代码接线 + 非注释/死代码） | **PASS** |
| 边界零漂移（relay / 顾问端 / fhes-data，md5 + 字节数） | **PASS** |
| 门禁隔离子集复跑（8 项，EXIT=0，含 6 组既有 MUTATION_OK） | **PASS** |
| 变异测试（6 组：真红 6/6 + 复绿 6/6，含 1 次断言假绿自检并修正） | **PASS** |
| 禁令遵守（未整跑 gate / 未真实云写 / 未污染 6 副本 / 未改产品代码 / 临时产物已清理） | **PASS** |

**总体结论：PASS。**

- 在「只读取证 + 本地隔离验证」的边界内，阶段 C 相位 3 客户端 V5.0.29 的三项功能在真源与 6 副本中真实存在、逐字节一致、版本戳正确、边界零漂移，且经 6 组定点变异证明断言可捕获真实破坏、恢复后复绿。
- 该结论**附带 §5 的残留风险与无法验证项**：线上云写通路、relay 端点服务端行为、真实浏览器 E2E 不在本轮验证范围，放行新动码时仍需按既有部署/线上取证流程另行确认。
- 本报告**未发现产品代码的真实失败**；唯一一次红灯（首轮 `P23-M1` 假绿）为 QA 断言强度缺陷，已如实披露并修正闭环。

---

## §7 可复跑命令

> 全部命令在 `ROOT` 下执行；`ROOT` 为 UTF-8 绝对路径。字节数一律 `wc -c`（二进制），禁用 Python 文本模式 `len(s)`。

### 7.1 6 副本 / CRLF / 四戳 / 标识符 / 边界
```bash
cd "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
SRC="publish-client-v412/fhes-workspace.html"
COPIES="fhes-workspace.html publish-client/fhes-workspace.html publish-client-v412/fhes-workspace.html publish-personal/family.html publish-personal/index.html web-client/family.html"

# (1) 定位全部 1791818B 文件 + md5 全等
find . -type f -size 1791818c -printf "%p\n" | while IFS= read -r f; do md5sum "$f"; done
# (2) 二进制字节数
wc -c $COPIES
# (3) 逐字节全等
for f in $COPIES; do cmp -s "$SRC" "$f" && echo "IDENTICAL $f" || echo "DIFF $f"; done
# (4) 纯 CRLF（python 二进制 Buffer）
python -c '
import sys
for p in sys.argv[1:]:
    b=open(p,"rb").read(); crlf=b.count(b"\r\n"); lf=b.count(b"\n"); cr=b.count(b"\r")
    print(f"{p} bytes={len(b)} LF={lf} CR={cr} CRLF={crlf} bareLF={lf-crlf} bareCR={cr-crlf} PURE={lf-crlf==0 and cr-crlf==0}")
' $COPIES
# (5) 四戳
grep -n "V5.0.29" "$SRC"
# (6) 三项功能标识符坐标
grep -nE "FHES_TRACK_CHANNEL|utm_source|utm_medium|utm_campaign|_trackFlush|boundCode|fhes_elder_plan_|fhesTransferAppealQuery|fhesTransferAppealSubmit|/api/code/transfer/status|/api/code/transfer/appeal" "$SRC"
# (7) 边界零漂移
md5sum fhes-relay-svc/server.js src/consultant/app.js fhes-data.28a5157fbb2c.js
wc -c  fhes-relay-svc/server.js src/consultant/app.js fhes-data.28a5157fbb2c.js
```

### 7.2 门禁隔离子集（纯本地只读；⛔ 切勿整跑 fhes_release_gate.js）
```bash
cd "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
node fhes_sku_export.js --check publish-client-v412/fhes-workspace.html
node _preflight_local133.js V5.0.29
node _verify_cloud_sep.js
node _verify_webclient_slot.js
node _verify_wypool_equiv.js
node _verify_p2_02_attr.js
node _pw_p1_03_events_mutation.js
node _check_syntax.js publish-client-v412/fhes-workspace.html
```

### 7.3 变异测试（物理隔离副本 + vm 沙箱）
```bash
cd "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
TMP="$(mktemp -d)"
cp publish-client-v412/fhes-workspace.html "$TMP/isolated_src.html"
# 将「附录 A」保存为 "$TMP/qa_mut.js"
node "$TMP/qa_mut.js" "$TMP/isolated_src.html"; echo "MUT_EXIT=$?"
rm -rf "$TMP"    # 清理临时产物
```
预期：`组数=6 | 真红捕获=6/6 | 复绿=6/6 | VERDICT=ALL_OK`、`MUT_EXIT=0`。

---

## 附录 A：变异测试脚本全文（修正后版本，对应 §4 最终复跑）

> 保存为 `$TMP/qa_mut.js` 后按 §7.3 运行。隔离方式、mock 说明见脚本头注释。

```javascript
#!/usr/bin/env node
/* FHES 阶段C 相位3 客户端 V5.0.29 —— 独立 QA 变异测试（真红/复绿证据）
 * 隔离：Node vm 沙箱；localStorage/location/document/fetch/apiPost/fhesCloud 全部内存 mock。
 *       真源只读；变异仅内存字符串替换；零真实网络/云写/产品代码改动/核销/notify/OTP。
 * 用法：node qa_mut.js <真源或隔离副本 fhes-workspace.html 路径>
 * 退出：全部「真红+复绿」成立 → 0；否则 → 1。 */
'use strict';
const fs = require('fs');
const vm = require('vm');

const SRC = process.argv[2];
if (!SRC) { console.error('用法: node qa_mut.js <fhes-workspace.html>'); process.exit(2); }
const html = fs.readFileSync(SRC, 'utf8');
const lines = html.split(/\r?\n/);

function findLine(pred, label) {
  const l = lines.find(pred);
  if (!l) throw new Error('未找到源码行: ' + label);
  return l;
}
const evSrc = findLine(l => l.trimStart().startsWith('function ev(code,payload)'), 'ev()');
const flushIdx = lines.findIndex(l => l.trimStart().startsWith('function _trackFlush(uid)'));
if (flushIdx < 0) throw new Error('未找到 _trackFlush 定义');
const flushSrc = lines[flushIdx] + '\n' + lines[flushIdx + 1];
const p3Src = findLine(l => l.indexOf('function fhesElderPlanPersist') >= 0, 'G6/③-P2-3 函数组');

function assertParse(src, label) {
  try { new vm.Script(src, { filename: label }); }
  catch (e) { throw new Error('抽取源码语法不完整 [' + label + ']: ' + e.message); }
}
assertParse(evSrc, 'ev'); assertParse(flushSrc, '_trackFlush'); assertParse(p3Src, 'p3Group');

function makeCtx() {
  const store = {};
  const calls = { fetch: [], apiPost: [], showToast: [] };
  const NEVER = { then() { return NEVER; }, catch() { return NEVER; } };
  const ctx = {
    console: { warn() {}, log() {} }, window: {},
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; },
      key: i => Object.keys(store)[i],
      get length() { return Object.keys(store).length; }
    },
    location: { search: '?utm_source=wechat&utm_medium=social&utm_campaign=autumn' },
    FHES_EVENT_CODES: { pv: 1, report_view: 1, bind_consultant: 1 },
    qtAcctState: () => ({}), hashUid: u => 'h_' + u, curUser: () => ({ id: 'u1' }),
    showToast: m => { calls.showToast.push(m); }, escHtml: s => String(s), _relayUrl: p => p,
    apiPost: (path, body) => { calls.apiPost.push({ path, body }); return NEVER; },
    fetch: (url, opt) => { calls.fetch.push({ url, opt }); return NEVER; },
    document: { getElementById: () => ({ value: 'u1', innerHTML: '', textContent: '', disabled: false, style: {} }) },
    _trackFlush: () => {}
  };
  return { ctx, store, calls, NEVER };
}
function execCase(c, src) {
  const m = makeCtx();
  if (c.prepare) c.prepare(m);
  const sandbox = vm.createContext(m.ctx);
  vm.runInContext(src, sandbox, { timeout: 3000 });
  try { return c.run(m); }
  catch (e) { return { pass: false, actual: 'EXCEPTION ' + e.message }; }
}
function mutateSrc(c) {
  if (!c.src.includes(c.need)) throw new Error('变异锚点未命中（防假绿）: ' + c.id + ' -> ' + c.need);
  const out = c.src.replace(c.need, c.repl);
  if (out === c.src) throw new Error('变异未产生任何变化（防假绿）: ' + c.id);
  return out;
}

const CASES = [
  {
    id: 'G5-M1', feature: 'G5 UTM 采集 ev()',
    src: evSrc,
    need: "payload.channel=(_utm_src+'/'+_utm_med+'/'+_utm_cmp);", repl: "payload.channel='MUTATED';",
    point: "把 ev() 内 UTM 拼接赋值改为常量 'MUTATED'",
    assert: "ev('pv',{}) 后 rec[3].payload.channel==='wechat/social/autumn' 且 FHES_TRACK_CHANNEL 同值",
    prepare(m) { m.ctx._trackFlush = () => {}; },
    run(m) {
      m.ctx.ev('pv', {});
      const buf = JSON.parse(m.store['u_u1_ev_buf'] || '[]');
      const rec = buf[buf.length - 1]; const ch = rec && rec[3] && rec[3].channel;
      return { pass: ch === 'wechat/social/autumn' && m.store['FHES_TRACK_CHANNEL'] === 'wechat/social/autumn',
               actual: 'channel=' + ch + ' | FHES_TRACK_CHANNEL=' + m.store['FHES_TRACK_CHANNEL'] };
    }
  },
  {
    id: 'G5-M2', feature: 'G5 _trackFlush 归属过滤 _attr 放宽为 boundCode 或 channel',
    src: flushSrc,
    need: 'r.payload.boundCode||r.payload.channel', repl: 'r.payload.boundCode',
    point: "把 _attr 过滤条件退回为仅 boundCode（channel-only 事件被丢弃）",
    assert: "预置仅含 channel 的事件，_trackFlush('u1') 后须 apiPost('/api/events',{events}) 且事件数>=1",
    prepare(m) {
      m.ctx.fhesCloud = () => ({ database: { from: () => ({ insert: () => ({ then(cb){ cb({}); return { catch(){} }; }, catch(){} }) }) } });
      m.store['u_u1_ev_buf'] = JSON.stringify([['pv', 0, 'h_u1', { channel: 'wechat/social/autumn' }]]);
    },
    run(m) {
      m.ctx._trackFlush('u1');
      const hit = m.calls.apiPost.find(c => c.path === '/api/events' && c.body && c.body.events && c.body.events.length >= 1);
      return { pass: !!hit, actual: '/api/events 推送事件数=' + (hit ? hit.body.events.length : 0) };
    }
  },
  {
    id: 'G6-M1', feature: 'G6 长辈安康巡访档位 S4-2（仅 storage 无网络）',
    src: p3Src,
    need: "{tier:'S4-2',freq:", repl: "{tier:'MUTATED',freq:",
    point: "把 fhesElderPlanPersist 写入 plan 的 tier:'S4-2' 改为 'MUTATED'",
    assert: "tier==='S4-2' & freq 含 12 次/年 & overRate===199 & confirmed===false；confirm 后 confirmed===true；网络调用数===0",
    run(m) {
      m.ctx.fhesElderPlanPersist('u1', 'S4-2');
      const p1 = JSON.parse(m.store['fhes_elder_plan_u1'] || 'null');
      const a = !!(p1 && p1.tier === 'S4-2' && String(p1.freq).indexOf('12 次/年') >= 0 && p1.overRate === 199 && p1.confirmed === false);
      m.ctx.fhesElderPlanConfirm();
      const p2 = JSON.parse(m.store['fhes_elder_plan_u1'] || 'null');
      const b = !!(p2 && p2.confirmed === true);
      const net = m.calls.fetch.length + m.calls.apiPost.length;
      return { pass: a && b && net === 0, actual: 'tier=' + (p1 && p1.tier) + ' confirmed=' + (p2 && p2.confirmed) + ' 网络调用=' + net };
    }
  },
  {
    id: 'G6-M2', feature: 'G6 档位键族 fhes_elder_plan_<uid> 写入动作',
    src: p3Src,
    need: "localStorage.setItem('fhes_elder_plan_'+uid, JSON.stringify(plan));",
    repl: "/* MUT: 持久化动作被移除 */;",
    point: "删除 fhesElderPlanPersist 的 localStorage.setItem(fhes_elder_plan_+uid,...)（第一处命中即 persist）",
    assert: "persist 后 localStorage['fhes_elder_plan_u1'] 必须存在且可解析",
    run(m) {
      m.ctx.fhesElderPlanPersist('u1', 'S4-2');
      const raw = m.store['fhes_elder_plan_u1'];
      let ok = false; try { ok = !!(raw && JSON.parse(raw).tier === 'S4-2'); } catch (e) { ok = false; }
      return { pass: ok, actual: 'fhes_elder_plan_u1=' + (raw === undefined ? '(不存在)' : '存在') };
    }
  },
  {
    id: 'P23-M1', feature: '③-P2-3 fhesTransferAppealQuery → GET /api/code/transfer/status',
    src: p3Src,
    need: '/api/code/transfer/status', repl: '/api/code/transfer/status_MUT',
    point: "把查询端点路径改为 /api/code/transfer/status_MUT",
    assert: "fhesTransferAppealQuery() 须 GET 且 URL 的 pathname 全等于 /api/code/transfer/status（split('?')[0] 精确全等，防前缀假绿）",
    run(m) {
      m.ctx.fhesTransferAppealQuery();
      const q = m.calls.fetch.find(c => String(c.url).split('?')[0] === '/api/code/transfer/status' && c.opt && c.opt.method === 'GET');
      return { pass: !!q, actual: 'GET 命中端点=' + (q ? q.url : '无') };
    }
  },
  {
    id: 'P23-M2', feature: '③-P2-3 fhesTransferAppealSubmit → POST /api/code/transfer/appeal',
    src: p3Src,
    need: '/api/code/transfer/appeal', repl: '/api/code/transfer/appeal_MUT',
    point: "把申诉端点路径改为 /api/code/transfer/appeal_MUT",
    assert: "fhesTransferAppealSubmit() 须 apiPost('/api/code/transfer/appeal',{transfer_id,uid,reason}) 且 reason 含「自助申诉」",
    run(m) {
      m.ctx.fhesTransferAppealSubmit();
      const s = m.calls.apiPost.find(c => c.path === '/api/code/transfer/appeal' && c.body && c.body.transfer_id && String(c.body.reason).indexOf('自助申诉') >= 0);
      return { pass: !!s, actual: 'POST 命中端点=' + (s ? s.path : '无') };
    }
  }
];

let allOk = true, red = 0, green = 0;
for (const c of CASES) {
  const base = execCase(c, c.src);
  const mutatedSrc = mutateSrc(c);
  const mut = execCase(c, mutatedSrc);
  const rest = execCase(c, c.src);
  const verdict = base.pass === true && mut.pass === false && rest.pass === true;
  if (!verdict) allOk = false;
  if (mut.pass === false) red++;
  if (rest.pass === true) green++;
  console.log('');
  console.log('===== [' + c.id + '] ' + c.feature + ' =====');
  console.log('  断言     : ' + c.assert);
  console.log('  破坏点   : ' + c.point);
  console.log('  baseline : ' + (base.pass ? 'PASS' : 'FAIL') + '  (' + base.actual + ')');
  console.log('  mutant   : ' + (mut.pass ? 'PASS' : 'FAIL  <<< 真红') + '  (' + mut.actual + ')');
  console.log('  restored : ' + (rest.pass ? 'PASS' : 'FAIL') + '  (' + rest.actual + ')');
  console.log('  VERDICT  : ' + (verdict ? 'OK（真红 + 复绿均成立）' : 'NG !!!'));
}
console.log('');
console.log('========== 变异测试汇总 ==========');
console.log('组数=' + CASES.length + ' | 真红捕获=' + red + '/' + CASES.length + ' | 复绿=' + green + '/' + CASES.length + ' | VERDICT=' + (allOk ? 'ALL_OK' : 'HAS_NG'));
process.exit(allOk ? 0 : 1);
```
