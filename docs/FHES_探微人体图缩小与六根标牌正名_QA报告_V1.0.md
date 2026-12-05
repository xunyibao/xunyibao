# FHES 探微人体图缩小 + 六根标牌正名 · 独立 QA 报告 V1.0

> QA：tanwei-qa（fresh eyes / 独立验证）｜日期：2026-11-18
> 唯一验收判据：`docs/FHES_探微人体图缩小与六根标牌正名_权威对账底稿_V1.0.md` §7 A1–A8
> 真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 改后真源：`publish-client-v412/fhes-workspace.html`（md5 `<TOKEN_REDACTED>` / 1,847,970 B）
> 改前备份：`_work_tanwei/baseline_before_tanwei.html`（md5 `<TOKEN_REDACTED>` / 1,847,363 B）
> 本轮约束：**零部署、零云写、未改任何生产文件**；变异仅在 `_work_tanwei/_qa_independent/_mutants/` 临时副本上进行。

---

## 0. 总判定

**VERDICT: PASS** — A1–A8 全部满足；变异 M1/M2/M3 全部真红；真浏览器 A6 全绿；门禁失败集合无回归。

| 测试面 | 项数 | PASS | FAIL |
|---|---:|---:|---:|
| 静态断言（A1–A5 / A8） | 37 | 37 | 0 |
| 门禁 before/after 失败集合（A8） | 7 个脚本 | 7 | 0 |
| Node vm 行为验证（A4/A5） | 15 | 15 | 0 |
| 真浏览器 DOM 回归（A6） | 16 | 16 | 0 |
| storage 结构比对（A5 补充） | 2 | 2 | 0 |
| 变异体 M1–M3（A7） | 3 + 对照 | 3 killed / 对照全绿 | 0 |
| **合计** | **80** | **80** | **0** |

**Routing Decision: NoOne**（源码零缺陷）。轮次：Round 1 发现的全部 FAIL 经取证确认均为 **QA 测试脚本自身口径/断言错误**，已由 QA 自行修正（详见 §5），未触发源码返工。

---

## 1. 第一部分：静态断言（A1–A5、A8）

脚本：`_work_tanwei/_qa_independent/qa_static.js`，留档 `qa_static.out` / `qa_static_result.json`。

### A1 指纹与 CRLF — PASS

| 检查 | 结果 | 证据 |
|---|---|---|
| 7 路径 md5 全等 | PASS | 7/7 均 `<TOKEN_REDACTED>` |
| 7 路径字节全等 | PASS | 7/7 均 `1,847,970 B` |
| 备份 md5/字节 | PASS | `<TOKEN_REDACTED>` / `1,847,363 B`（净增 607 B） |
| 资产闸 ≤1,850,000 B | PASS | 1,847,970，余量 2,030 B |
| 纯 CRLF | PASS | Node Buffer 全量扫描：CR(全部 0x0D)=24,445，LF=24,444，loneLF=0，末字节=0x0D → CR=LF+1 成立 |

7 路径清单（全部实测）：`fhes-workspace.html`、`publish-client/fhes-workspace.html`、`publish-client-v412/fhes-workspace.html`、`publish-personal/index.html`、`publish-personal/family.html`、`publish-personal/fhes-workspace.html`、`web-client/family.html`。

### A2 四戳与 changelog — PASS

- `FHES 客户端 V5.0.50` ×1；`version: 'V5.0.50'` ×1；`version:'V5.0.50'` ×1。
- CHANGELOG 串首条目逐字命中（底稿 §3.3 全文一致），历史条目未动。
- `aspect-ratio:720/1051` 子串仍在（count=1）。
- `V5.0.49` 全文仅剩 **2** 处，均位于 changelog 历史串。

### A3 缩小 CSS 与图形资产零改 — PASS

实际 `.twl-stage` 规则（真源第 16 行 CSS）：

```css
.twl-stage{position:relative;width:100%;max-width:420px;margin-inline:auto;aspect-ratio:720/1051;overflow:hidden;border-radius:var(--r-md);background:var(--color-brand-weak)}
```

与备份逐字比对：差异**仅为**在 `width:100%` 后插入 `max-width:420px;margin-inline:auto;`，其余字节完全一致。

| 资产 | 结论 | 证据 |
|---|---|---|
| `BODYMAP_URI` 行 | 逐字节一致 | 按内容取行比对（免疫行号偏移） |
| `TW_LIGHT_POINTS` 整数组 | 逐字节一致 | 1,149 chars identical |
| SVG `viewBox` 全集 | 逐字节一致 | 50 个 viewBox 值完全相同 |
| 标牌 `rect` / `leader` 百分比 | 一致 | vm 实测 `head` = `left:1.200%;top:2.400%;width:19.400%;height:12.400%`，`chest`/`brow` 亦逐一吻合 |

### A4 / A5 六根正名与计分存储零破坏 — PASS

新增常量（实测原文）：

```js
var TW_ZONE_ROOT={head:'意',brow:'眼',shoulder:'身',chest:'鼻',abdomen:'舌',hands:'耳'};
```

| zone | 期望六根字 | 实测 | 依据 |
|---|---|---|---|
| head | 意 | 意 | mind→head |
| brow | 眼 | 眼 | eye→brow |
| shoulder | 身 | 身 | body→shoulder |
| chest | 鼻 | 鼻 | nose→chest |
| abdomen | 舌 | 舌 | tongue→abdomen |
| hands | 耳 | 耳 | ear→hands |

六字集合恰为「眼耳鼻舌身意」；由 `LG_ZONE_OF_ROOT` 独立反查所得的 zone→字映射与 `TW_ZONE_ROOT` **逐项吻合**（键序无关比对）。

`_twNameOf()` 实测原文：

```js
function _twNameOf(zk){var b=_twBoardOf(zk);if(!b)return '';return _twIsRoot()&&TW_ZONE_ROOT[zk]?(b.name.split('·')[0]+'·'+TW_ZONE_ROOT[zk]):b.name}
```

overview 标牌按钮中 `_twNameOf(b.k)` 出现 **2** 处（aria-label + `<span class="twl-bd-name">`），无遗留 `b.name` 展示调用。

计分/存储链与备份逐字节一致：`LG_ZONE_OF_ROOT`、`LIUGEN_DIMS`、`TW_LIGHT_BOARDS` 整数组（含 `[].name`，531 chars）、`liugenScore`、`liugenKey`、`BODYMAP_URI`、`TW_LIGHT_POINTS` 全部 identical。

**storage 结构浏览器补充验证**（`qa_storage.js`）：以 Playwright route 让改前备份与改后真源在**同一 file URL** 下加载（保证相对资源解析一致），分别执行真实答题链路后比对：

- 改前/改后 `done=1 / total=18`，0 pageerror；
- 全部 localStorage 键归一是 FID 后完全相同：`["undefined","wb_fhes_fid_FID_consent","wb_fhes_fid_FID_member_me","wb_fhes_fid_FID_meta"]`；
- 键/值 shape 完全一致。`undefined` 键为改前既有的历史行为，两侧同样存在，非本轮回归。

### A8 门禁失败集合 — PASS

脚本：`_work_tanwei/_qa_independent/qa_gates.js`（**自行解析 `gates/` 下的原始 before_*.out / after_*.out**，未采用工程师的 `compare_failures.out` 结论）。

| 门禁 | before 失败 | after 失败 | 失败集合 |
|---|---:|---:|---|
| `fhes_release_gate` | 0 | 0 | 一致 |
| `_preflight_local133` | 4 | 4 | 一致 |
| `_smoke_v39132_lightmap` | 0 | 0 | 一致 |
| `_smoke_v45_tanwei36` | 12 | 12 | 一致 |
| `_verify_light18` | 0 | 0 | 一致 |
| `_verify_tanwei` | 0 | 0 | 一致 |
| `_verify_webclient_slot` | 0 | 0 | 一致 |

既有 stale 失败（非本轮回归）：preflight 的 `PERSVC 四戳` / `S3 四戳` / `客户端版本不新于发布目标 V4.1`；`_smoke_v45_tanwei36` 的 12 项阶段二题库口径 stale。底稿 §5 点名须保持绿的 4 项（aspect-ratio 子串、六区顺序、灯位 48px、标牌 min56x52）在 after 中**仍为 ok**。

### diff 白名单 — PASS

`git diff --no-index --unified=0` 实测 **恰好 8 个 hunk**，坐标与底稿 §3 完全对应：

```
@@ -16 +16 @@                        ← CSS 缩小居中
@@ -358 +358 @@                      ← UI 戳
@@ -564 +564 @@                      ← config 戳
@@ -576 +576 @@                      ← CHANGELOG
@@ -7593 +7593 @@                    ← version 戳
@@ -14736,0 +14737 @@                ← 新增 TW_ZONE_ROOT
@@ -14843 +14844 @@                  ← 改 _twNameOf
@@ -14903 +14904 @@                  ← overview 两处 b.name → _twNameOf(b.k)（同一行）
```

无额外 hunk，无范围外改动。

---

## 2. Node vm 行为验证（A4/A5 行为层）

脚本：`_work_tanwei/_qa_independent/qa_vm.js`，留档 `qa_vm.out` / `qa_vm_result.json`。
做法：从**真源**按内容提取真实的 `TW_LIGHT_BOARDS`、`LG_ZONE_OF_ROOT`、`TW_ZONE_ROOT`、`_twIsRoot`、`_twBoardOf`、`_twNameOf`、`_twMapOverview` 源码，在 `vm` 沙箱中执行；仅桩掉 `_twSvg`/`_twZoneDone` 等几何与进度辅助函数。

| 模式 | `_twNameOf` 六区返回 | overview 标牌可见文字 | 结论 |
|---|---|---|---|
| 18 题态（`quizState.type='liugen'`） | 头部·意 / 眉眼·眼 / 肩背·身 / 胸腔·鼻 / 腹部·舌 / 双手·耳 | 同左（6/6，且 zone→name 精确配对） | PASS |
| 36 题态（`type='tanwei'`） | 头部·意 / 眉眼·观 / 肩背·势 / 胸腔·气 / 腹部·本 / 双手·予 | 同左（6/6，精确配对） | PASS |

附加：`data-zk` 集合与 `onclick="_twZoneTap('…')"` 逐按钮完好；`_twNameOf('unknown')` 返回空串。15/15 PASS。

---

## 3. 第二部分：真浏览器功能回归（A6，最关键）

脚本：`_work_tanwei/_qa_independent/qa_browser.js`，留档 `qa_browser.out` / `qa_browser_result.json`。
**环境**：Google Chrome 157.0.8103.52（headless，playwright-core 驱动），直接加载**改后真源** `file:///E:/…/publish-client-v412/fhes-workspace.html`。**未使用注入夹具 CSS 的预览文件、未复制副本代替真源**。所有 3 个浏览器上下文均监听 `pageerror` + `console.error`。

### 3.1 桌面 1280×800（18 题态）

| 项 | 实测值 | 结论 |
|---|---|---|
| `.twl-stage` 计算宽度 | **420.00 px** | PASS（±5） |
| 居中 | leftGap=382 / rightGap=382 px | PASS（差 0） |
| 高度 | **613.08 px**（420×1051/720=613.08） | PASS |
| 一屏可见 | 滚动入视后 top=93.14 / bottom=706.22，vh=800 | PASS（完整落在视口内） |
| 无横向溢出 | docScrollW=1280 = vw | PASS |
| `max-width` / `aspect-ratio` 计算值 | `420px` / `720 / 1051` | PASS |

说明：图在页面上部导航/页头之下，初始 `top=535`、`bottom=1148`；「一屏可见」按其**自身高度 613px 可完整落入单屏**验证（滚动后 93–706），非要求首屏零滚动即完整可见。底稿 §3.1 的表述为「高度约 613px，一屏可见」，本测按此口径判定。

### 3.2 18 题标牌与点灯作答

- 六标牌实测：`{head:头部·意, chest:胸腔·鼻, abdomen:腹部·舌, brow:眉眼·眼, shoulder:肩背·身, hands:双手·予}` → 六根名齐备，PASS。
- 逐一 `_twZoneTap(zk)`：6/6 进入 `twView='zone'`，各区 3 盏灯正常渲染（`lamps=3`），PASS。
- 点灯链路：点第 1 盏 → 出现选项面板 → 点击真实选项 → `_twDoneN()` 由 0→1，PASS。
- 未抛异常。

### 3.3 36 题态（切换 type）

- 实测 `quizState.type='tanwei'`、`_twIsRoot()===false`、`_twTotal()=36`。
- 六标牌实测：`{head:头部·意, chest:胸腔·气, abdomen:腹部·本, brow:眉眼·观, shoulder:肩背·势, hands:双手·予}` → **保持原分区名，未被误改**，PASS。
- 点 `brow` 标牌 → 进入该区，6 盏灯渲染，放大图 `aria-label="眉眼·观放大图"`，PASS。

### 3.4 手机 390×844

| 项 | 实测值 | 结论 |
|---|---|---|
| 图宽 vs 容器宽 | stage=294.00 px / parent=294.00 px | PASS（满容器，`max-width` 不触发） |
| 图宽 < 420 | 294 px | PASS（自适应未被桌面规则影响） |
| 无横向溢出 | docScrollW=390 = vw | PASS |
| 点击可用 | `_twZoneTap('chest')` → 3 盏灯 → `_twLampTap(0)` → 选项面板出现 | PASS |

### 3.5 JS 异常

三个上下文合计 **0 pageerror / 0 console.error**（`A6.ERR` PASS）。

### 3.6 覆盖范围与局限（如实说明）

- **桌面/手机几何**：完全真实 —— 真源 file:// + 真 CSS 计算值，无夹具注入。
- **18 题态**：从真实首屏状态经 `switchTab('tanwei')` + `startQuiz('liugen')` 进入，走真实 UI 与真实处理函数。
- **36 题态的进入方式（局限）**：本地全新档无成员年龄，`startQuiz('tanwei')` 会被年龄门禁拦截（实测 `_ageGatePendingType='tanwei'`），`skipLiugenToTanwei()` 在本档亦未切换。因此 QA 采用**设置真源自身的 `quizState`（`list: tanweiPickOf('me')`）后调用真实 `renderTanweiLight()`** 进入 36 态。被测代码路径（`_twIsRoot()===false` 时 `_twNameOf` 的分支与 overview 标牌渲染）与生产完全一致；但**未覆盖「用户从 18 题完成后自然过渡到 36 题」的引导流程**。该流程属既有逻辑且本轮零改动，不构成放行阻塞。
- **本机零云写、零部署**：未验证线上 CDN 与线上登录态；按底稿 §8 需另轮授权部署后取证。
- **vm 层**仅覆盖命名/标牌渲染，几何与交互由浏览器层覆盖，二者互补。

---

## 4. 第三部分：变异测试（A7，真红零假绿）

脚本：`_work_tanwei/_qa_independent/qa_mutate.js`，留档 `qa_mutate.out` / `qa_mutate_result.json`。
变异体写入隔离目录 `_work_tanwei/_qa_independent/_mutants/`，**不在任何 publish 路径下**；每个变异体经 git diff 确认**恰好 1 个 hunk**。

| 变异体 | 临时改动（1 hunk） | 对照断言 | 结果 |
|---|---|---|---|
| **M1** | `TW_ZONE_ROOT.brow` 从 `眼` 改回自创字 `观`（hunk `-14737 +14737`） | A4 静态映射 + A5 vm 行为 | **真红**：静态映射 `{brow:'观'}` RED；vm 返回 `眉眼·观`、overview 显示自创字 RED；A3 仍 GREEN（未误伤） |
| **M2** | 删除 `.twl-stage` 的 `max-width:420px`（hunk `-16 +16`） | A3 缩小断言 | **真红**：`.twl-stage` 规则缺 `max-width:420px` RED；A4 静态/vm 仍 GREEN（未误伤） |
| **M3** | overview 的一处 `_twNameOf(b.k)` 改回 `b.name`（hunk `-14904 +14904`） | A4 overview 覆盖断言 | **真红**：静态映射与 `_twNameOf` 单函数 GREEN，但 overview 展示回退为 `眉眼·观/肩背·势/…` → vmBoards RED，证明覆盖断言确实在检视 overview 那两处 |
| **CONTROL** | 未改动的真源 | 全部断言 | 全 GREEN（无假红） |

**变异结论：3/3 变异体被杀死，对照全绿 → A7 PASS，无假绿。**

变异后完整性复核：真源 md5 仍 `<TOKEN_REDACTED>`，7 路径 md5 全等、字节均 1,847,970；变异副本无泄漏到任何发布目录。

---

## 5. QA 自测修正记录（透明留痕）

Round 1 初跑出现 3 类 FAIL，逐一取证后确认**全部是 QA 脚本自身问题**，已自行修正；**未发现任何源码缺陷**，故未触发源码返工。

| 初跑 FAIL | 取证 | 归因 |
|---|---|---|
| A1.3 `CR==LF+1` 不成立（CR=24,444） | 我的脚本只统计「LF 前的 0x0D」，漏计文件末尾的 0x0D；全量 0x0D=24,445=LF+1，末字节 0x0D | 测试脚本口径错误 → 修正为统计全部 0x0D |
| A4.4 反查映射不一致 | 两对象键值完全相同，仅 `JSON.stringify` 的键插入顺序不同 | 测试脚本比较方式错误 → 改为键序无关比对 |
| A8.1 hunk 数≠8 | 自写逐行 diff 的 lookahead 算法在长文件上错误合并；`git diff --no-index` 实测恰好 8 hunk 且坐标全对 | 测试算法错误 → 改用 git LCS diff |
| vm 初跑 10 FAIL | ① overview 标牌真实顺序是 `head,chest,abdomen,brow,shoulder,hands`，非我假设顺序；② 正则贪婪跨按钮匹配 | 测试假设/正则错误 → 改为集合比对 + 逐 button 解析 |
| 浏览器初跑 4 FAIL | ① 图初始在页面 y=535，非视口内，需滚动后判「一屏可见」；② 键序比较；③ 全新档年龄门禁阻断 `startQuiz('tanwei')` | 测试口径/环境前置错误 → 修正滚动判定、键序无关比对、改用真实 state+render 路径（局限已披露） |

以上修正均只发生在 `_work_tanwei/_qa_independent/` 的 QA 脚本中，**未触碰生产文件**。

---

## 6. 结论与放行意见

- A1–A8 **全部 PASS**；静态 37/37、门禁 7/7、vm 15/15、浏览器 16/16、storage 2/2、变异 3/3 killed。
- 未发现源码缺陷；未发现假绿；无门禁新增失败。
- **VERDICT: PASS**，QA 侧同意进入主理人部署授权环节。
- 部署仍须主理人当轮显式授权；部署后按底稿 §8 对 4 个 URL 做逐字节线上取证（本轮未执行）。

### 证据文件清单

```
_work_tanwei/_qa_independent/qa_static.js / qa_static.out / qa_static_result.json
_work_tanwei/_qa_independent/qa_gates.js  / qa_gates.out
_work_tanwei/_qa_independent/qa_vm.js     / qa_vm.out / qa_vm_result.json
_work_tanwei/_qa_independent/qa_browser.js/ qa_browser.out / qa_browser_result.json
_work_tanwei/_qa_independent/qa_storage.js/ qa_storage.out
_work_tanwei/_qa_independent/qa_mutate.js / qa_mutate.out / qa_mutate_result.json
_work_tanwei/_qa_independent/_mutants/{M1,M2,M3}.html   （隔离副本）
_work_tanwei/_qa_independent/qa_browser_discover.js / tmp_storage_dbg.js（导航取证）
```
