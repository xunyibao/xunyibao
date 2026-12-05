# FHES 去冗余「自查对象」选择项 · 独立 QA 报告 V1.0

> 验证人：selclean-qa（第二层独立验证，fresh eyes）｜日期：2026-11-18
> 真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 唯一验收规格：`docs/FHES_去冗余自查对象选择项_权威对账底稿_V1.0.md`
> 取证脚本/输出目录：`_work_selclean/qa_selclean/`（本人独立编写，未复用工程师自验脚本）
> **原则**：不盲信工程师报告，全部结论自行取证；变异只在临时副本；未改真源、未部署。

---

## 0. 独立取证方法概览

| 部分 | 手段 | 证据落盘 |
|---|---|---|
| 静态 A1–A5 + 语法 | Node Buffer/md5 独立脚本 `qa_static.js` | `qa_static.out` |
| 主门禁 A8 | 6 门禁各跑 before/after，before 用 fs-read shim（`qa_shim_before.js`）把 7 条 HTML 路径重定向到基线备份，非侵入、不改真源 | `gates/*.before.out` / `*.after.out` |
| 功能 A6 | **真浏览器 Playwright Chromium headless** 加载改后真源 `file://`，在真实 DOM 上执行相关函数（非文本匹配、非纯 vm 桩） | `qa_functional.out`、`qa_browser_probe.js` |
| 变异 A7 | 4 个变异体写入临时目录 `mutants/`，用**同一套** `qa_static.js` 断言跑变异，验证真红 | `qa_mutation.out`、`M1..M4.out` |

环境取证：Node v22.22.2；Playwright Chromium 可无头启动（`chromium-1248/chrome-win64/chrome.exe`），Firefox/WebKit 未安装；无预置 CDP 端口（9222 未监听）。故功能回归采用 Playwright 直接启动无头 Chromium（真浏览器，非 CDP 附着），能力等价且更可控。

---

## 1. 第一部分：静态断言（对应底稿 §5 A1–A5、A8）

脚本 `qa_static.js` 全量结果：**TOTAL=45 PASS=45 FAIL=0**。关键证据摘录：

### A1 真源指纹/字节/CRLF/资产闸 —— PASS
```
PASS | A1 after md5 == 期望 | 实际=<TOKEN_REDACTED>
PASS | A1 after bytes == 期望 | 实际=1847363
PASS | A1 baseline md5 == 底稿基线 | 实际=<TOKEN_REDACTED>
PASS | A1 改后字节数较基线减少 | 1847363 < 1847860 (差 -497)
PASS | A1 单产物 ≤ 1850000 | 实际=1847363 余量=2637
PASS | A1 纯CRLF: CR=LF+1 | CR=24444 LF=24443
PASS | A1 纯CRLF: loneLF=0 | loneLF=0
PASS | A1 纯CRLF: 末字节=0x0D | last=0xd
```
独立 `md5sum`/`wc -c` 复核亦一致；字节数较基线**减少 497 B**，符合"净腾空间"预期。

### A2 7 条 HTML 路径 md5+字节全等 —— PASS
```
PASS | A2 fhes-workspace.html 全等且纯CRLF | f47813ee/1847363 CR-LF=1 loneLF=0
PASS | A2 publish-client/fhes-workspace.html 全等且纯CRLF | f47813ee/1847363 ...
PASS | A2 publish-client-v412/fhes-workspace.html 全等且纯CRLF | f47813ee/1847363 ...
PASS | A2 publish-personal/index.html 全等且纯CRLF | f47813ee/1847363 ...
PASS | A2 publish-personal/family.html 全等且纯CRLF | f47813ee/1847363 ...
PASS | A2 publish-personal/fhes-workspace.html 全等且纯CRLF | f47813ee/1847363 ...
PASS | A2 web-client/family.html 全等且纯CRLF | f47813ee/1847363 ...
PASS | A2 7 条路径统一为单一指纹 | distinct=1
```

### A3 四戳 V5.0.49 —— PASS
```
PASS | A3 UI戳 V5.0.49 命中 | 行=358
PASS | A3 UI戳 V5.0.48 零残留 | V5.0.48 UI 行数=0
PASS | A3 config戳 version: 'V5.0.49' 命中
PASS | A3 version戳 version:'V5.0.49' 命中
PASS | A3 changelog 串首逐字为新 V5.0.49 条目 | var FHES_CHANGELOG='V5.0.49 ① 自查入口去冗余：移除「选择自查人」…
PASS | A3 changelog 历史 V5.0.48 两条保留 | V5.0.48 ① 条目数=2
```
> **口径说明（重要）**：历史 V5.0.48 每条含前缀「V5.0.48 ①」+ 尾串「四戳升 V5.0.48」，故裸子串 `V5.0.48` 命中 4 次属正常，条目数应按「V5.0.48 ①」计为 2。见 §4 测试自纠。

### A4 删除项 0 命中（含 changelog 口径例外）—— PASS
```
PASS | A4 HTML层 id="quizMemberSelect" 0 命中 | 全文件命中=0
PASS | A4 "选择自查人" 仅存于 changelog 新条目（HTML/JS 文案层 0） | 全文件=1 文案层=0 changelog=1
PASS | A4 "自查对象可在页头身份胶囊中切换" 0 命中 | 命中=0
PASS | A4 D1 原文 0 命中
PASS | A4 D2 原文 0 命中
PASS | A4 D3 原文 0 命中
PASS | A4 D4 运行时文案改写块 0 命中 | D4签名命中=false
PASS | A4 JS 防御守卫 getElementById 保留 2 处 | 实际=2
```
已按 team-lead 口径提醒处理：新 changelog 条目逐字含「选择自查人」属预期，故按"文案层 0 + changelog=1"判定，未误判 FAIL。两处 `getElementById('quizMemberSelect')` 防御守卫（约 L8641/L8703）保留。

### A5 保留函数/节点 —— PASS
```
PASS | A5 定义恰 1 处 function renderQuizMemberSelect() | 实际=1
PASS | A5 定义恰 1 处 function quizFor( | 实际=1
PASS | A5 定义恰 1 处 function _applyGlobalMember( | 实际=1
PASS | A5 定义恰 1 处 function setGlobalMember( | 实际=1
PASS | A5 定义恰 1 处 function mountGlobalMemberBar( | 实际=1
PASS | A5 定义恰 1 处 function pickIdentityMember( | 实际=1
PASS | A5 mountGlobalMemberBar 内 if(q) 守卫结构完整 | var q=...;\n  if(q){\n ...
PASS | A5 节点保留 quizResumeBox / quizSteps / quizCategoryPreview | 各 id 命中=1
```

### 语法健全（D4 删除未破坏函数结构）—— PASS
独立写花括号配平抽取器（跳过字符串/模板/注释），分别抽取改前/改后 `mountGlobalMemberBar()` 函数体并用 `new Function()` 编译：
```
PASS | 语法编译 mountGlobalMemberBar() before(基线) | 函数体 1495 字符
PASS | 语法编译 mountGlobalMemberBar() after(改后) | 函数体 1140 字符
```
改后函数体较改前少 355 字符（D4 块），编译通过，证明删除 D4 未破坏函数结构；外层 try + `if(q){...}` 守卫完整。

### A8 主门禁链 before/after 失败集合一致 —— PASS（非回归）
before 状态用 `qa_shim_before.js` 非侵入重定向 7 条 HTML 读取到基线备份；shim 自检通过（读真源得基线 md5 `dff7f88e…`/1847860，含 V5.0.48 不含 V5.0.49；非目标文件正常读取）。6 门禁各跑 before/after：

| 门禁脚本 | before | after | 失败集合是否一致 |
|---|---|---|---|
| `_preflight_local133.js` | 89 总/86 通过/**3 失败** | 89/86/**3 失败** | 一致（仅明细串 V5.0.48→V5.0.49） |
| `_verify_child_s24.js` | 66/64/**2 失败** | 66/64/**2 失败** | 一致（C 四戳 V5.0.41、F 6 副本四戳 V5.0.41） |
| `_verify_elder_s25.js` | 74/73/**1 失败** | 74/73/**1 失败** | 一致（C 四戳 V5.0.41） |
| `_verify_cloud_sep.js` | 30 总/**1 失败** | 30/**1 失败** | 一致（⑧版本戳 V5.0.41） |
| `_verify_webclient_slot.js` | **PASS=30 FAIL=0** | **PASS=30 FAIL=0** | 一致（全绿） |
| `fhes_release_gate.js` | PASS=13/**FAIL=6**/WARN=1 | PASS=13/**FAIL=6**/WARN=1 | 一致（同一批契约点；仅 fingerprint 明细版本串变化） |

所有失败均为**既有 stale 版本戳问题**（门禁硬编码 V5.0.41 / V4.1，与底稿 §7「4 个 stale FAIL 属独立候选任务」一致），before/after 失败集合完全相同，非本轮回归。release gate 用 `NODE_OPTIONS=--require=shim` 使 execSync 子进程同样加载 before 状态，已核实。

---

## 2. 第二部分：功能回归 A6（真浏览器 DOM，最关键）

**执行方式**：Playwright 直接启动无头 Chromium，加载改后真源 `file:///…/publish-client-v412/fhes-workspace.html`（阻断网络避免外链挂起）。探测确认：全部 14 个相关函数均为真实 `function`（非桩），`#quizMemberSelect` 不存在，`#quizIntro` 存在且含 `quizResumeBox/quizSteps/quizCategoryPreview` 三节点，**页面加载 0 个 pageerror**。

脚本 `qa_functional.js` 结果：**TOTAL=21 PASS=21 FAIL=0**。

| 场景 | 断言 | 结果 |
|---|---|---|
| A6.1 | 加载真源无 `#quizMemberSelect` | PASS |
| A6.1 | `mountGlobalMemberBar()` 在无 select 时不抛异常（null 守卫生效） | PASS（threw=null） |
| A6.1 | 执行后仍未凭空生成 select | PASS |
| A6.3 | `renderQuizMemberSelect()` 无 select 时直接 return 不抛 | PASS（threw=null） |
| A6.3b | 保留函数在有 select 时仍能真实渲染 4 个 option（证明守卫路径而非死代码） | PASS（optCount=4） |
| A6.2 | `pickIdentityMember('m-spouse')` 不抛 | PASS |
| A6.2 | `KEYS.curMember` 落盘为 m-spouse | PASS |
| A6.2 | `quizState.memberId` 写为 m-spouse | PASS |
| A6.2 | `CUR_MEMBER` 全局写为 m-spouse | PASS |
| A6.2 | `quizFor(m-spouse)` 在下拉不存在时不抛 | PASS（threw=null） |
| A6.2 | 进入自查后 `#quizIntro` 可见（hidden 移除）、`#quizMain` 收起 | PASS |
| A6.2 | 全程未生成 select | PASS |
| A6.4 | 多成员连续切换（me→child→spouse→me）全程不抛、状态一致落盘 | PASS |
| A6.4 | 特殊字符 memberId（`m-special"<&`）切换不抛、状态正确落盘 | PASS |
| A6.4 | 无家庭成员（空数组归一为默认成员）路径全程不抛、不生成 select | PASS |
| A6.0 | 全程 0 个未捕获 pageerror | PASS |

**核心链路结论**：身份胶囊切换 → 全局成员状态（`KEYS.curMember`/`quizState.memberId`/`CUR_MEMBER`）正确写入 → 进入自查 `#quizIntro` 可见、`quizFor()` 可调且 null 守卫生效，全链路零回归。

### 覆盖范围与局限（如实说明）
- **覆盖**：真实 Chromium 引擎、真实 HTML/CSS/JS 全量加载、真实 `localStorage`、真实 DOM 节点与 class 操作、真实事件绑定路径；被测函数 `mountGlobalMemberBar`/`renderQuizMemberSelect`/`quizFor`/`_applyGlobalMember`/`setGlobalMember`/`pickIdentityMember` 均为页面原生函数，未 mock、未替换。
- **夹具边界**：为可控复现，注入了登录用户 + 4 成员家庭到 `localStorage`，并在注入后调用源码自带的 `setKeys(curUser())` 重绑动态键（源码在 load 期按 `curUser()` 绑定 `KEYS.family`）。这是数据层夹具，**不改变被测函数逻辑**。
- **局限**：
  1. 网络请求被阻断（外链云 SDK/统计等未验证）——与本改动无关（仅涉及身份/自查本地状态）。
  2. 使用无头 Chromium 而非 CDP 附着真实用户会话；视口/触摸交互未逐一枚举，但本改动为 DOM 删节点 + null 守卫，与视口无关。
  3. 未覆盖真实云同步回写（本改动不涉及云端字段）。
  4. Playwright Firefox/WebKit 未安装，仅 Chromium 单引擎验证（已如实记录，充足于本改动范围）。

---

## 3. 第三部分：变异测试 A7（真红零假绿）

在临时目录 `_work_selclean/qa_selclean/mutants/` 生成 4 个变异体（**未改真源**），用**同一套** `qa_static.js` 断言跑变异。结果：**ALL 4 MUTANTS TRUE-RED（零假绿）**。

| 变异体 | 篡改内容（临时副本） | 期望触发断言 | 实际 |
|---|---|---|---|
| M1 | 把 D3 `<select id="quizMemberSelect">` + 提示语加回 HTML | A4「id=… 0 命中」「D3 原文 0 命中」 | **RED ✓**（28 总/24 过/4 败，另含 D1/文案层命中） |
| M2 | 把 D4 文案改写 try-catch 加回 `mountGlobalMemberBar()` | A4「D4 文案 0 命中」「自查对象可在… 0 命中」 | **RED ✓**（28/25/3） |
| M3 | 篡改保留函数定义名 `function quizFor` → `quizFor_TAMPERED` | A5「定义恰 1 处 function quizFor(」 | **RED ✓**（28/27/1） |
| M4 | 篡改 UI 版本戳 V5.0.49→V5.0.48 | A3「UI戳 V5.0.49 命中」「V5.0.48 零残留」 | **RED ✓**（28/26/2） |

```
===== A7 变异测试矩阵 =====
M1 => RED ✓ / RED ✓  (TOTAL=28 PASS=24 FAIL=4)
M2 => RED ✓ / RED ✓  (TOTAL=28 PASS=25 FAIL=3)
M3 => RED ✓          (TOTAL=28 PASS=27 FAIL=1)
M4 => RED ✓ / RED ✓  (TOTAL=28 PASS=26 FAIL=2)
===== 变异测试总判定: ALL 4 MUTANTS TRUE-RED (零假绿) =====
```
证明断言确实捕获真实缺陷，非"永远绿"的空断言。变异后真源复核：`md5=<TOKEN_REDACTED>`（未变），7 条路径仍全部 `f47813ee`，无变异文件泄漏到真源路径。

---

## 4. 测试自纠记录（QA 自身断言 bug，非源码 bug）

按"smart routing"，以下两处第一轮失败经取证确认是**我的断言/夹具写错**，已自行修正并复跑，不属源码缺陷、不派回工程师：

1. **changelog 历史条目计数**：初版断言按裸子串 `V5.0.48` 计数期望=2，实际=4 误报 FAIL。取证：每条目含前缀+尾串两个标记，`V5.0.48 ①` 条目数正好=2，源码正确。已改为按「V5.0.48 ①」计数。
2. **功能夹具键名**：初版夹具在家庭注入后未重绑 `KEYS.family`（源码在 load 期由 `setKeys(curUser())` 绑定为 `wb_fhes_u_<uid>_family`），导致家庭数据写错键、`famData()` 只剩默认 `me`，6 条状态断言误报 FAIL。取证：调用 `setKeys(curUser())` 后 fixture 正常加载 4 成员、状态写入全部正确。已修正夹具（数据层），被测函数未动。

两轮：Round 1（自纠）→ Round 2（全绿）。未进入第三轮。

---

## 5. 逐项汇总表

| 判据 | 项目 | 结果 | 证据 |
|---|---|---|---|
| A1 | 指纹/字节/CRLF/资产闸 | PASS | qa_static.out |
| A2 | 7 路径全等 | PASS | qa_static.out |
| A3 | 四戳 V5.0.49 | PASS | qa_static.out |
| A4 | 删除项 0 命中（含 changelog 口径） | PASS | qa_static.out |
| A5 | 保留函数/节点 | PASS | qa_static.out |
| 语法 | mountGlobalMemberBar 编译 | PASS | qa_static.out |
| A6 | 身份胶囊切换零回归（真浏览器） | PASS（21/21） | qa_functional.out |
| A7 | 变异真红 M1–M4 | PASS（4/4 真红） | qa_mutation.out |
| A8 | 主门禁 before/after 失败集合一致 | PASS | gates/*.out |

---

## 6. 总判定

```
============================================================
 静 态 : 45/45 PASS
 功 能 : 21/21 PASS (真 Chromium DOM)
 变 异 : 4/4 TRUE-RED (零假绿)
 门 禁 : before/after 失败集合一致 (非回归)
 真 源 : 未被篡改 (md5 f47813ee…)，变异仅临时副本，未部署
------------------------------------------------------------
 VERDICT: PASS
============================================================
```

**结论**：删除冗余「自查对象」下拉的改动通过全部独立验证——静态删除/保留/四戳/CRLF/多副本全等无误，真浏览器下身份胶囊切换自查全链路零回归，4 个变异体全部真红证明断言有效，主门禁链无新增失败。**未发现源码缺陷，予以放行（本地范围）**。

**部署边界**：依底稿 §6，本报告仅授权本地实施 + QA；部署客户端 6QA9X 静态站须主理人当轮显式授权，未授权不部署。部署后须线上逐字节取证 7 条路径返回 V5.0.49。
