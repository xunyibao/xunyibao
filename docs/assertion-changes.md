# 断言变更登记表（Assertion Change Registry）

> 归属：FHES UI 优化波次 A · V3.9.90
> 依据：`18-UI优化方案\架构师_增量设计与任务清单.md` §6.2（R11–R14）
> 基线快照：`_baseline_v3989.txt`（100 套件 / 3174 断言 / 0 失败）

## 0. 强制规则（违反=返工）

1. **双证人规则（R11）**：任何断言变更，必须同时提交
   - (a) **实现侧 diff**：文件 + 行号 + 旧值 → 新值；
   - (b) **独立验证**：运行时 `getComputedStyle` / 截图 / 独立 `_audit_*.js` 之一。
   二者缺一不得登记。
2. **禁止项（R12）**：禁删整条断言；禁放宽阈值（如 4.5:1 → 2:1）；禁把 `===` 改 `!==`。
3. **断言只增不减（R13）**：`_smoke_all.js` 汇总的「断言通过」数 **不得低于** `_baseline_v3989.txt`。减少即 BLOCK。
4. **分批提交（R14）**：`assert:` 与 `feat/fix:` 分离；先改实现跑红 → 再改断言转绿。
5. **自证（R12）**：每条变更须能用 `_negcheck.js <key>` 证明「注旧值 → 断言变红 → 还原 → 变绿」。

## 1. 登记表

| # | 套件 | 行号 | 原断言 | 新断言 | 变更理由 | 双证人证据 (a) 实现 diff | 双证人证据 (b) 独立验证 | 变异测试 (`_negcheck`) |
|---|---|---|---|---|---|---|---|---|
| 1 | `_smoke_redesign_v3920.js` | L58 | `t('nav_ai')==='面对面'` | `t('nav_ai')==='问顾问'` | 4.9 术语统一 | `fhes-workspace.html` L969: `UI_TERMS={nav_ai:'面对面',…` → `'问顾问',` | `_audit_contrast`/grep：源码唯一 `UI_TERMS={nav_ai:'问顾问',` | `term-nav-ai` ✓ |
| 2 | `_smoke_v3944.js` | L25 | `WANT_LABEL=['面对面',…]` | `WANT_LABEL=['问顾问',…]` | 4.9 术语统一 | 同上（PC+底部导航 `>问顾问</span>` ×2） | grep：`>问顾问</span>`=2、`>面对面</span>`=0 | `term-nav-ai` ✓ |
| 3 | `_smoke_v3963.js` | L15/L16 | `导航标签=面对面` / `UI_TERMS.nav_ai=面对面` | `问顾问` | 4.9 术语统一 | 同上 | grep 同上 | `term-nav-ai` ✓ |
| 4 | `_smoke_v3979.js` | L27 | `<h1>面对面</h1>` | `<h1>问顾问</h1>` | 4.9 页头 H1 统一 | `fhes-workspace.html` L639: `<h1>面对面</h1>` → `<h1>问顾问</h1>` | grep：`<div class="pg-head"><h1>问顾问</h1>` | `term-pghead` ✓ |
| 5 | `_smoke_v3953.js` | L40 | `.pl-i b{font-size:12.5px` | `.pl-i b{font-size:14px` | 4.7 非整数档归并 | `fhes-workspace.html` L211: `.phase-legend .pl-i b{font-size:12.5px…` → `14px`（§3.5 上取整至正文基线） | `_count_v3990`：源码 `font-size:12.5px`=0 | `type-scale-14` ✓ |
| 6 | `_smoke_v3974.js` | L20 | `cnt('12.5')===3` | `cnt('12.5')===0` | 4.7 12.5px 零残留 | 同上（3 处 12.5 → 14） | 同上 | `type-scale-14` ✓ |
| 7 | `_smoke_v3975.js` | L74/L77 | `cnt('12.5')===3` / `cnt('14')===552` | `===0` / `===555` | 4.7 归并后直方图 | 同上（14px: 552→555，+3） | 同上 | `type-scale-14` ✓ |
| 8 | `_smoke_v3978.js` | L46 | `countFs(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 9 | `_smoke_v3979.js` | L49 | `countFs(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 10 | `_smoke_v3980.js` | L146 | `countFs(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 11 | `_smoke_v3981.js` | L126 | `countFs(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 12 | `_smoke_v3982.js` | L92 | `cnt(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 13 | `_smoke_v3984.js` | L107 | `countFs(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 14 | `_smoke_v3987.js` | L66 | `countFs(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 15 | `_smoke_v3988.js` | L64 | `countFs(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 16 | `_smoke_v3989.js` | L173 | `cf(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 17 | `_smoke_v3990_ui.js` | L105 | `cf(14)===552` | `===555` | 4.7 同上 | 同上 | 同上 | `type-scale-14` ✓ |
| 18 | `_smoke_v3975.js` | L65 | `html.includes('font-size:12px;color:var(--text-light)">${m.at}')` | `html.includes('font-size:12px;color:var(--text-light)">') && html.includes("${fmt(m.at,'')}</div>")` | T-A5 5.4 空值兜底将 `${m.at}` 包为 `${fmt(m.at,'')}`，12px 未变 | `fhes-workspace.html` L3772：`>${m.at}<` → `>${fmt(m.at,'')}<` | 源码 grep：新串命中 1、旧串 `…">${m.at}` 命中 0 | 不适用（纯字符串同步，非阈值放宽） |
| 19 | `_smoke_v3990_ui.js` | L215 | `cc('FHES 顾问工作台') === 2` | `cc('FHES 顾问工作台') === 3` | 顾问端侧栏新增发布戳 `FHES 顾问工作台 V3.9.90`（带前缀 +1） | `fhes-consultant-platform.html` L340：`v1.0 · 本地存储` → `v1.0 · 本地存储 · FHES 顾问工作台 V3.9.90` | grep：`FHES 顾问工作台` 命中原 2 → 现 3（L322/L336/L340） | 不适用（净新增文本导致计数 +1） |
| 20 | `_smoke_v3990_ui.js` | L216 | `cc('顾问工作台') === 4` | `cc('顾问工作台') === 5` | 同上（发布戳含「顾问工作台」+1） | 同上 | grep：`顾问工作台` 命中原 4 → 现 5 | 不适用 |
| 21 | `_smoke_v3990_ui.js` | L106 | `html.indexOf('FHES 客户端 V3.9.89') >= 0` | `html.indexOf('FHES 客户端 V3.9.90') >= 0` | 发布戳 V3.9.89 → V3.9.90（波次 A 发布） | `fhes-workspace.html` L933：`FHES 客户端 V3.9.89` → `FHES 客户端 V3.9.90` | grep：客户端源码 `客户端 V3.9.89`=0、`客户端 V3.9.90`=1 | 不适用（版本戳同步，非阈值放宽） |
| 22 | 53 个套件/核验脚本 | 各 1–2 处 | `客户端 V3.9.89` / `\u...\u7aef V3.9.89` | `客户端 V3.9.90` / `\u...\u7aef V3.9.90` | 全库发布戳机械同步（共 54 处，见 §2.7） | 同上（唯一来源 = 客户端页脚 L933） | `_bump90.js` 扫尾：非白名单残留 0 处、白名单 3 处 | 不适用（机械同步） |
| 23 | `_smoke_v3990_ui.js` | L233 | `has('#tab-ai .chat-container{height:calc(100vh - 220px - 76px')` | `has('#tab-ai .chat-container{height:calc(100vh - 500px);min-height:300px}')` | 修复轮 N-3：5.1 覆盖层高度方向取反（636→432px，首屏输入框回到视口内）；旧过高公式归零 | `fhes-workspace.html` L706：`calc(100vh - 220px - 76px - env(…))` → `calc(100vh - 500px)` | `node _qa_ai_cmp.js`：`#chatInput.top` 1019 → **815**（<932） | 不适用（数值同步 + 另增回归守卫断言，非放宽阈值） |
| 24 | `_smoke_v3953.js` | L20 / L33 | `legendBody.includes("border-left:3px solid '+s.c+'")` / 渲染输出色条含 `#1F7A5C` | `includes("border-left:3px solid '+brandGraphic(s.c)+'")` / 色条①改 `var(--color-brand)` 并**另增**卡①文字 ink 断言 | 修复轮 N-1：`renderQuizPhaseLegend` 出口归一（文字 `brandColor`→ink、图形 `brandGraphic`→brand）；沙箱补 `brandColor/brandGraphic` 桩 | `fhes-workspace.html` L3829-3830：`'+s.c+'` → `'+brandGraphic(s.c)+'` / `'+brandColor(s.c)+'` | `_qa_v3990_result.json.contrast_evidence_quiz`：`<b …color:var(--color-brand-ink)>`，computed `rgb(22,86,65)` | 不适用（字符串同步 + 净增 1 条断言） |
| 25 | `_smoke_v3953.js` | L64 | `(seg.match(/<b style="color:var\(--primary\)">[①②③]/g)||[]).length===3` | 同左但 `var(--primary)` → `var(--color-brand-deep)` | 第五轮 N-2：三步走序号文字出口由 `--primary`（tab 内=#35B8A6，真机 2.22:1）收敛为 AA `--color-brand-deep` | `fhes-workspace.html` L963：`<b style="color:var(--primary)">①②③` → `<b style="color:var(--color-brand-deep)">`（3 处） | `node _qa_v3990.js`：quiz tab 三步走文字真机对比度 ≥4.5（23→0） | 不适用（字符串同步，非阈值放宽；断言数 1→1） |

> **T-A4 登记条数 = 17**（覆盖 20 处断言实例：v3963/v3975/v3979 各含 2 处）。
> 类别：**4.7 非整数档归并（12.5→14）**（#5–#17，14 条）；**4.9 术语统一（面对面→问顾问）**（#1–#4，4 条）。
> 两类均属架构师 §T-A4 明确列入的变更（4.7/4.9），非放宽阈值、非删断言（R12 合规）。
> **T-A5 登记条数 = 1**（#18，`_smoke_v3975.js` L65 时间戳兜底字符串同步）。
> **V3.9.90 发布轮登记条数 = 4**（#19–#22：顾问端发布戳计数 +1 ×2、版本戳同步 ×2）。
> 另**净新增断言 2 条**（非变更，R13 只增）：`_smoke_v3990_ui.js` L217「顾问端发布戳」、L107「无旧版本戳 V3.9.89 残留（拼接构造）」。
> **修复轮（QA FAIL → 复验）登记条数 = 1**（#23 数值同步）+ **净新增断言 10 条**（R13 只增，见 §2.9）：N-1 覆盖 4（`renderQuizPhaseLegend` 文字/图形静态 2 + 运行时 2）+ N-1 覆盖 3（`syncStatusUI` 静态 1 + 运行时 2）+ N-3 回归守卫 1 + O-1 覆盖 1 … 合计 10。`_smoke_v3990_ui.js` 断言 104 → **114**（`node _smoke_v3990_ui.js` = 114/0）。
> **第五轮（N-2 真机对比度 23→0）登记条数 = 0**（未改动任何既有断言期望值）+ **净新增断言 31 条**（`_smoke_v3990_ui.js §7`，含 `aaText` 运行时语义 4 条）：`_smoke_v3990_ui.js` 断言 114 → **145**（见 §2.10）。

## 2. 变更记录（追加式，勿删历史）

### 2.1 T-A4 · 4.7 非整数档归并（12.5px → 14px）

- **实现 diff**：`fhes-workspace.html` L211 `.phase-legend .pl-i b{font-size:12.5px;letter-spacing:.2px}` → `font-size:14px`；同步把 SVG `font-size="10"` → `font-size="12"`（5 处「已自查」标签，§4.7）。
- **依据**：架构师 §3.5 断档归并表（L340）+ 决策 U5（L674）：12.5 → **14**（上取整至正文基线，8 档；不新增 13 档）。
- **影响**：`font-size:14px` 计数 552 → **555**（+3），`font-size:12.5px` 计数 3 → **0**。
- **独立验证**：`_count` 直读源码：`font-size:\s*12\.5px`=0、`font-size:\s*14px`=555、`font-size="10"`=0。
- **自证**：`_negcheck.js type-scale-14`（把 `.pl-i b` 的 14px 改回 12.5px）→ v3974/3975/3978/3979/3953 变红 → 还原变绿。

### 2.2 T-A4 · 4.9 术语统一（面对面 → 问顾问）

- **实现 diff**（`fhes-workspace.html`）：导航 `>面对面</span>` → `>问顾问</span>`（PC+底部 ×2）；`<div class="pg-head"><h1>面对面</h1>` → `问顾问`；`UI_TERMS={nav_ai:'面对面',` → `'问顾问',`。
  （`fhes-consultant-platform.html`）：`FHES 顾问平台` → `FHES 顾问工作台`（h2/h1）；`管理端登录` → `顾问工作台`；`家庭健康赋能系统·管理端` → `· 顾问工作台`。
- **依据**：架构师 §T-A4 4.9（L160）——仅指定锚点：导航 L621/L821、`UI_TERMS.nav_ai` L969、`pg-head` L639、顾问端 L254/255/268/269；**副标题「生活习惯问答助手」保留**。
- **独立验证**：grep `>问顾问</span>`=2、`>面对面</span>`=0；顾问端 `顾问平台`=0、`管理端`=0、`顾问工作台`=4。
- **自证**：`_negcheck.js term-nav-ai` / `term-pghead` → 变红 → 还原变绿。

### 2.3 T-A4 · 4.1–4.5 对比度收敛（append-only 覆盖层，无断言改写）

- **实现**：新增 A4 / batch B / batch B2 覆盖层（`fhes-workspace.html`，token-only、零 font-size）：
  - hero 浅底深字（4.1）；次要文字 `#94A3B8`→`var(--color-text-subtle)`（4.2，29 处）；
  - 品牌文字 `#279C8C`/`#35B8A6` → `--color-brand-deep`（4.3）；警示文字 → `--color-warn-text`（4.4）；实心品牌底白字 → `--color-brand-deep`（4.5）。
- **新增令牌**：`--blue-700:#1E40AF` + 语义 `--color-info-strong:var(--blue-700)`（蓝色状态文字达 AA）。
- **独立验证**：`_audit_contrast.js`（级联感知）——客户端 152 个文本选择器，**正文 <4.5:1 = 0**（大字豁免 5 条，均 ≥3.0）。
- **自证**：`_negcheck.js contrast-batchB`（把实心底 `var(--color-brand-deep)` 回退为 `var(--primary)`）→ `_audit_contrast` 变红 → 还原变绿。
- **说明**：本组为 **净新增覆盖层**，未改动任何既有断言的期望值（`_smoke_v3990_ui.js` 新增覆盖断言属净新增）。

### 2.4 T-A4 · 覆盖层注释遮蔽修正（沿用 T-A2 经验）

- **问题**：A4 覆盖层注释原文含 `no font-size` 字面量，命中 `_smoke_v3990_ui.js` 的「覆盖层内零 font-size」红线（`indexOf('font-size')<0`）。
- **处置**：注释改为 `(append-only, token-only, size-neutral)`，使 `font-size` 字面量在覆盖层内**归零**。
- **自证**：`_smoke_v3990_ui.js` 该断言恢复绿。

### 2.5 T-A5 · 5.4 空值兜底（时间戳字符串同步，唯一断言变更）

- **实现 diff**：`fhes-workspace.html` L3772 `renderTimeline`：`>${m.at}</div>` → `>${fmt(m.at,'')}</div>`（12px 字号未变，仅对 `m.at` 加空值兜底）。
- **断言变更**：`_smoke_v3975.js` L65 —— 原 `html.includes('font-size:12px;color:var(--text-light)">${m.at}')`（写死字面串）改为
  `html.includes('font-size:12px;color:var(--text-light)">') && html.includes("${fmt(m.at,'')}</div>")`（同时校验 12px 仍在 + 兜底生效，**未放宽**）。
- **依据**：架构师 §T-A5 5.4（`undefined` 兜底 + 空态三段式）——`renderTimeline` / `renderToday` 的字段统一经 `fmt(v,fb)` 兜底。
- **双证人证据**：
  - (a) 实现 diff：见上（L3772 旧 `>${m.at}` → 新 `>${fmt(m.at,'')}`）；
  - (b) 独立验证：源码 grep `font-size:12px;color:var(--text-light)">${fmt(m.at,'')}` 命中 1 处；旧串 `font-size:12px;color:var(--text-light)">${m.at}` 命中 **0**。
- **变异测试结果**：不适用（纯字符串同步，非阈值放宽）。
- **R13 合规**：本变更为**断言数不变量**的字符串同步（1 条→1 条），断言总数不降。

## 2.6 T-A5 · 其余子项（净新增，无既有断言改写）

- 5.1 避让 / 5.2 首屏上提 / 5.3 触摸目标 / 5.5 加载骨架 / 5.6 弹窗语义 / 5.7 偏好媒体 —— 全部以**净新增 CSS/JS** 落地，未改动既有断言期望值；新增覆盖写入 `_smoke_v3990_ui.js §6`（净增断言）。
- 5.6 **焦点管理**（本轮补齐）：`modal()` / `#rptOverlay` 打开记 `document.activeElement`、聚焦首个可聚焦元素，关闭归还；R6 合规（`.focus()` 前 `if(!el)return;` + 整段 `try/catch`）；**不新增元素**（div/button/span 计数不变）。属净新增 JS，未改动既有断言。

### 2.7 V3.9.90 · 发布戳升级（V3.9.89 → V3.9.90）

- **脚本**：`_bump90.js`（以 `_bump89.js` 为范本）。
- **唯一来源**：客户端页脚 `fhes-workspace.html` L933：`FHES 客户端 V3.9.89` → `FHES 客户端 V3.9.90`。**命中数必须 = 1，否则 ABORT**（本次命中 1，通过）。
- **三写法处理**：
  - ① 字面 `'客户端 V3.9.89'` → 替换（53 个套件/核验脚本，共 52 处）；
  - ③ `\uXXXX` 转义 `FHES \u5ba2\u6237\u7aef V3.9.89`（`_smoke_v3972.js`）→ 替换（1 处）；
  - ② 拼接守卫 `'客户端 V3.9.' + 'NN'`（12 处，均为**负向**「旧戳必须不存在」断言）→ **故意不改写**（脚本匹配串要求 `客户端 V3.9.89` 连续，拼接形态天然不命中）。
- **特性注释白名单**（非发布戳，不得改动；扫尾计入白名单）：
  - 客户端 3 处：`V3.9.89 报告体系：生活化参考…`（L8274）、`V3.9.89 报告体系：个人报告…`（L8661）、`V3.9.89 报告终端四段式…`（L9017）；
  - 顾问端 2 处：`V3.9.89 家庭共性关注项…`（L1561）、`V3.9.89 报告体系：报告终端四段式…`（L1611）。
- **扫尾结果**：客户端源码剩余 `V3.9.89`：**非白名单 0 / 白名单 3（期望 3）**；顾问端：**非白名单 0 / 白名单 2（期望 2）**。升级后客户端源码 `V3.9.90` 计数 = 11（10 处波次 A 特性注释 + 1 页脚）。
- **负向断言治理**：本轮为 V3.9.90 新增守卫 `_smoke_v3990_ui.js` L107 `html.indexOf('FHES ' + '客户端 V3.9.' + '89') < 0`，**采用拼接构造**，防止朴素替换把「旧戳不存在」误改为「新戳不存在」（R11/R12）。
- **顾问端**：本轮发布戳为**新增**（已是 `.90`），升级时旧形态 `FHES 顾问工作台 V3.9.89` 命中 0，无需改（「顾问端戳同步升级」以新增即达成）。

### 2.8 顾问端发布戳（V3.9.90 新增）

- **实现 diff**：`fhes-consultant-platform.html` L340 `v1.0 · 本地存储` → `v1.0 · 本地存储 · FHES 顾问工作台 V3.9.90`（可被线上核验脚本识别）。
- **断言漂移（按 R11 登记 #19/#20）**：`_smoke_v3990_ui.js` L215 `cc('FHES 顾问工作台')` 2 → 3；L216 `cc('顾问工作台')` 4 → 5。
- **净新增断言**：`_smoke_v3990_ui.js` L217 `chas('FHES 顾问工作台 V3.9.90')`。
- **独立验证**：grep 顾问端 `FHES 顾问工作台`=3（L322/L336/L340）、`顾问工作台`=5；`sideFoot` 无任何套件引用（grep 0）。

### 2.9 修复轮 · QA FAIL 六项（N-1 / N-3 / N-4 / O-1 / O-3 / 审计扩展）

> 来源：`18-UI优化方案\QA_V3.9.90_验证报告.md` §四/§六；本轮**只**修此 6 项，N-2（23 处对比度）留待下一轮。

- **N-1 主题归一残留归零**（2 个遗漏渲染出口）：
  - `fhes-workspace.html` `syncStatusUI()`：`color:#1F7A5C` → `var(--color-brand-ink)`（L7650→7653）。
  - `fhes-workspace.html` `renderQuizPhaseLegend()`：`s.c` 同时供给「左色条（图形，L3826）」与「`<b>` 文字（L3827）」，按语境分流——文字 `brandColor(s.c)`（→ink）、图形 `brandGraphic(s.c)`（→brand）；数据层 `c:'#1F7A5C'` 字面量保留（满足 v3956 运行时契约）。
  - **独立验证**：`node _qa_legacy.js` → 4 tab `*_forced` = **0**（基线 5）。
  - **新覆盖**：`_smoke_v3990_ui.js` 新增 7 条（静态 3 + 运行时 4，详见 §1 备注）。
- **N-3 ai 首屏输入框（方向取反）**：`#tab-ai .chat-container` 覆盖层 `calc(100vh - 220px - 76px - env(…))`（=100vh−296，636px）→ `calc(100vh - 500px)`（432px）。`node _qa_ai_cmp.js`：#chatInput.top **1019 → 815**（<932），容器 432px ≥300px，输入框不再被 61px 底栏遮挡。断言同步 = 登记 #23 + 新增回归守卫 1 条。
- **N-4 `dynModal` Escape 焦点归还**：Escape 处理器对 `dynModal` 由 `mb.parentNode.removeChild(mb)` 改走 `closeModal()`（内含 `_dlgFocusBack()`）。`node _qa_v3990.js` → `dlg.arcAfterEsc.focusReturned === true`。
- **O-1 全局页脚避让（合规）**：新增 `#siteFooter{margin-bottom:calc(61px + 16px + env(safe-area-inset-bottom,0px))!important}`（`!important` 覆盖页脚内联 `margin`，**未改内联串**，`_smoke_v3975.js` 锚点保持）。`node _qa_v3990.js` → `overlap.pageOverlap === false`（`#siteFooter` bottom < 底栏 top），5 条隐私提示完整可见。
- **O-3 报告雷达无数据维度**：`fhes-workspace.html` L8263 拼接 `fill="'+(_nd?'#94A3B8':color)+'"` → `#64748B`。`_audit_contrast.js` 新增硬规则「SVG fill 拼接 #94A3B8 残留 = 0」锁定该形态。
- **审计工具扩展（item 6 · 工具诚实性）**：`_audit_contrast.js` 补齐**非级联颜色出口**扫描（内联 `style` / JS 字符串 / SVG `fill`·`stroke`，含拼接三元），并**显式标注覆盖边界**、与真实浏览器探针 `_qa_v3990_result.json`（真实 DOM <4.5:1 = 23）交叉核对；**CSS/SVG 门槛语义不变**（退出码仍由 `wsFail===0` 与硬规则决定，内联/JS 启发式失败默认不计退出码，`--strict` 可纳入）。此前「0」的假象由此变为「可见 + 边界声明」。

### 2.10 第五轮 · N-2 真机对比度 23 处清零（真机为准）

> 来源：team-lead 派工第五轮；唯一目标准入 = 浏览器真机（`node _qa_v3990.js` → `_qa_v3990_result.json.contrast` 失败数 = 0）。

- **系统性规则**：文字色用到 `var(--primary)` / `#35B8A6` / `#279C8C` → `var(--color-brand-deep)`；白字压实心薄荷 → 填充改 `var(--color-brand-deep)`；白字压实心琥珀 → `var(--color-warn-solid)`；琥珀/金/中性文字 → AA token。**不改** `--primary` 与 `:root` 原规则（冻结契约），**不改**字体字号、不增删标签。
- **新增 AA 文本/填充 token（两端同源 + `src/tokens.css`）**：`--color-warn-solid:#B45309`（白字压底 ≈5.02）、`--color-warn-ink:#7A3D00`、`--color-gold-text:#7A5A00`、`--color-slate-text:#4B5563`、`--color-tier-2-text:#1E40AF`、`--color-tier-3-text:#047857`、`--color-tier-4-text:#92400E`、`--color-tier-6-text:#1B7A6C`（各在自身浅底 ≥4.5，headless-Chrome 实测）。
- **实现 diff**（`fhes-workspace.html`）：
  - 仪表盘 `#fhi` 的 `.m-val`/`.m-sub` 内联 `var(--primary)` → `var(--color-brand-deep)`（L867）；`#sessRemain` 内联 `var(--amber)` → `var(--color-warn-ink)`（L869）。
  - 三步走 `①②③` 内联 `<b style="color:var(--primary)">` → deep（6 处）。
  - orch 行动按钮 / 自查徽标文字 / 本人账号 → deep；未成年 → warn-ink。
  - `brandColor()` 出口扩展：`#D4A843`→gold、`#9CA3AF`→slate、`#D97706`→tier-4（覆盖 role-card 评分 / 头像 / 图例④）；**新增** `aaText()` 出口供会员 7 档文字（徽标数字 / 名称 / 价格，保留浅底填充色不变）。
  - 门禁警示字 `#E8892B` → `var(--color-warn-text)`；门禁按钮 `#E8892B` 实心 → `var(--color-warn-solid)`；产品「预约」按钮实心 `var(--amber)`/`var(--primary)` → `var(--color-warn-solid)`/`var(--color-brand-deep)`。
- **独立验证**：`node _qa_v3990.js` → `contrast` 各 tab 失败数 = 0（**23 → 0**）；大字豁免逐条列出。
- **工具收紧（规则 6）**：`_audit_contrast.js` 启发式改为「仅内联 color + 同元素本地背景 + 仅实心浅底（亮度 ≥0.5）」判定；JS `color:'...'` 调色板字面量移出判定（仅计数）→ 误报 **43 → 26**（≈真机 23）；新增「真机 vs 静态」对照行 + 边界声明。
- **净新增断言**：`_smoke_v3990_ui.js §7` 共 **31 条**（含 `aaText` 运行时语义 4 条）；`_smoke_v3990_ui.js` 断言 114 → **145**。未改动任何既有断言期望值（R11/R12/R13 合规）。

## 3. 常用变异测试键（`_negcheck.js`）

| key | 目标文件 | 注入（模拟回退） | 期望变红套件 | 结果 |
|---|---|---|---|---|
| `root-primary` | fhes-workspace.html | `--primary:#1F7A5C;` → `--primary:#123456;` | `_smoke_v3951/3978/3982.js` | ✓ 红→绿 |
| `token-brand` | fhes-workspace.html | `--color-brand:#35B8A6` → `--color-brand:#010203` | `_smoke_v3990_ui.js` | ✓ 红→绿 |
| `regbadge-ink` | fhes-workspace.html | `background:#EAF4EF;color:var(--color-brand-ink)` → `…color:#1F7A5C` | `_smoke_v3990_ui.js` | ✓ 红→绿 |
| `hero-color-map` | fhes-workspace.html | `var color=brandColor({…}[st]);` → 还原为未包装硬编码 | `_smoke_v3990_ui.js` | ✓ 红→绿 |
| `cons-bridge` | fhes-consultant-platform.html | `:root{--primary:var(--color-brand);…}` → `--primary:#3b82f6;` | `_smoke_v3990_ui.js` | ✓ 红→绿 |
| `type-scale-14` | fhes-workspace.html | `.pl-i b{font-size:14px` → `font-size:12.5px` | v3974/3975/3978/3979/3953 | ✓ 红→绿 |
| `term-nav-ai` | fhes-workspace.html | `UI_TERMS={nav_ai:'问顾问',` → `'面对面',` | v3920/v3963 | ✓ 红→绿 |
| `term-pghead` | fhes-workspace.html | `<h1>问顾问</h1>` → `<h1>面对面</h1>` | v3979 | ✓ 红→绿 |
| `contrast-batchB` | fhes-workspace.html | `.chat-input button{background:var(--color-brand-deep)}` → `…var(--primary)}` | `_audit_contrast.js` | ✓ 红→绿 |

### 3.1 关键修正：注入注释不得携带生产 hex 字面量 / 红线关键词（避免「断言被字面量遮蔽」）

T-A2 首次注入的 token 注释中曾含 `--primary:#1F7A5C` / `--red:#E8892B` 字面量（文档性说明），导致 `_smoke_v3951.js` 的 `includes('--primary:#1F7A5C')` 在真声明被篡改后**仍为真**（注释命中），`root-primary` 变异无法变红（属 R11/R12 风险）。
处置：注释改写为 `Legacy root vars (brand / warn palette) …`（三处同源：两端 HTML + `src/tokens.css`）。
**T-A4 同源问题**：A4 覆盖层注释含 `no font-size`，命中 `_smoke_v3990_ui.js` 的 `indexOf('font-size')<0` 红线 → 注释改为 `size-neutral`（见 §2.4）。

> 另：`_negcheck.js` 已增加 **信号兜底**（SIGINT/SIGTERM 钩子还原）+ **启动自愈**（发现残留变异时自动还原），防止进程被打断时把变异遗留在产物文件中。

## 4. 附：基线快照校验

```
node _baseline_freeze.js        # 重新冻结（会覆盖 _baseline_v3989.txt）
node _negcheck.js --selftest    # 自证变异测试机制可用
node _negcheck.js --list        # 列出全部实现键
node _audit_contrast.js         # 对比度抽检（客户端 0 个 <4.5:1）
```
