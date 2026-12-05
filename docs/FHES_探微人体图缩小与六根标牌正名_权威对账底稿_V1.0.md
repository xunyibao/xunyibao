# FHES 探微人体图缩小 + 六根标牌正名 · 权威对账底稿 V1.0

> 编制：team-lead｜日期：2026-11-18｜真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 本底稿是本次改动**唯一实施规格**。工程师不得扩大范围；QA 以 §7 验收判据为准。

---

## 1. 需求来源与三项拍板

用户上传截图（探微人体图，电脑端占满整屏被裁切）并提出三点：

> 1. 这个图在电脑端太大了，要缩小，否则操作很不方便。另外六根不是"意观气本势予"，正确的是"眼耳鼻舌身意"，你不要盲目创造。这个是 18 题的内容。
> 2. 36 题的"三魂七魄"测评也同样直接用图在这一页显示，方便客户直接测试。

两路只读取证（`tanwei-figure-map` + `sanhun-map`）+ lead 亲自复核，结论：

| 诉求 | 真码实情 | 本轮处置 |
|---|---|---|
| ① 电脑端图太大 | `.twl-stage` 宽 100% + `aspect-ratio:720/1051`，外层 `.container` max 680px → 桌面约 680×993px，接近整屏被裁切 | **改**：加 max-width 缩到约 420px 居中 |
| ② 六根应是眼耳鼻舌身意 | 底层 `LG_ZONE_OF_ROOT`/`LIUGEN_DIMS` 本来就是眼耳鼻舌身意（正确）；错的是图上六个标牌后缀「意/观/势/气/本/予」（自创字，展示层死命名） | **改**：仅 18 题态标牌按既有映射换成六根名 |
| ③ 36 题三魂七魄用图在探微页 | **已实现**：36 题作答复用同一人体图（`renderTanweiLight` 双口径），嵌在探微「身心根基自查」页 `#twLightMount`；旧独立 hunpo 入口已废弃拦截 | **不动**（本就有，无需新增） |

**主理人三项拍板**（AskUserQuestion）：
1. 看图版本 → **旧版/缓存，刷新再看**（用户看到的是上线前旧版；当前 V5.0.49 已非截图那版）
2. 图缩小 → **约 420px 宽居中**（手机端自适应不受影响）
3. 六根标牌 → **18 题标牌改六根名**（按六根映射，36 题态保持身体分区名）

---

## 2. 改动前基线（权威指纹）

| 项 | 值 |
|---|---|
| 客户端真源 | `publish-client-v412/fhes-workspace.html` |
| md5 | `<TOKEN_REDACTED>` |
| 字节 | 1,847,363 B |
| 版本 | V5.0.49 |
| 资产闸 | ≤1,850,000 B（余量 2,637 B） |
| 行数 | 24,443 行；CSS 集中在第 16 行（71,172 字符） |
| 7 条 HTML 路径 | 全部同 md5、同字节、纯 CRLF |

**7 条路径清单**：`fhes-workspace.html`、`publish-client/fhes-workspace.html`、`publish-client-v412/fhes-workspace.html`(真源)、`publish-personal/index.html`、`publish-personal/family.html`、`publish-personal/fhes-workspace.html`(第7条旧深链，不在 SIXG 清单须人工 cp)、`web-client/family.html`。

改前备份：`_work_tanwei/baseline_before_tanwei.html`（工程师动码前须先建并核对 md5）。

---

## 3. 实施规格

### 3.1 改动 A：人体图缩小到约 420px 居中

**位置**：第 16 行 CSS 中的 `.twl-stage` 规则，原文（逐字）：

```css
.twl-stage{position:relative;width:100%;aspect-ratio:720/1051;overflow:hidden;border-radius:var(--r-md);background:var(--color-brand-weak)}
```

**改法**：在 `width:100%` 之后、`aspect-ratio` 之前插入 `max-width:420px;margin-inline:auto;`，改为：

```css
.twl-stage{position:relative;width:100%;max-width:420px;margin-inline:auto;aspect-ratio:720/1051;overflow:hidden;border-radius:var(--r-md);background:var(--color-brand-weak)}
```

**硬约束**：
- `aspect-ratio:720/1051` 这个子串**必须原样保留**——`_preflight_local133.js:94` 是子串断言 `cli.indexOf('aspect-ratio:720/1051') >= 0`，删改即转红。
- 只加 `max-width` + 居中，**不改** SVG 内部坐标（720×1051）、`BODYMAP_URI`、`TW_LIGHT_POINTS`、标牌 rect 百分比、点灯热区——全部零改动。
- 手机端屏宽 < 420px 时 `width:100%` 生效、`max-width` 不触发，行为不变。
- 桌面端 `.container` max 680px，图限 420px 居中，高度约 420×1051/720 ≈ 613px，一屏可见。
- 标牌按钮定位基于 `.twl-stage` 百分比（left/top/width/height 均 %），随容器等比缩放，比例关系不变。
- 只缩 `.twl-stage`，不动进度条/按钮/面包屑容器宽度。

### 3.2 改动 B：18 题态六区标牌正名（自创字 → 六根名）

**根因**：六个标牌后缀「意/观/势/气/本/予」来自 `TW_LIGHT_BOARDS[].name`（L14724–14729）与死数据 `TW_LIGHT_POINTS[].short`（L14709–14720），是自创展示字。正确六根「眼耳鼻舌身意」已在 `LG_ZONE_OF_ROOT`（L14736）、`LIUGEN_DIMS`（L14666–14672）中，是答题维度与计分键。

**既有权威映射（不得自创，直接用）**：

```js
var LG_ZONE_OF_ROOT={eye:'brow',ear:'hands',nose:'chest',tongue:'abdomen',body:'shoulder',mind:'head'};
```

反查得 zone→六根字（本轮新增常量的依据，全部来自上面这行，非创造）：

| zone | 标牌部位 | 六根字 | 依据 |
|---|---|---|---|
| head | 头部 | 意 | mind→head |
| brow | 眉眼 | 眼 | eye→brow |
| shoulder | 肩背 | 身 | body→shoulder |
| chest | 胸腔 | 鼻 | nose→chest |
| abdomen | 腹部 | 舌 | tongue→abdomen |
| hands | 双手 | 耳 | ear→hands |

六区后缀恰好构成「眼耳鼻舌身意」六字集合（顺序按分区）。

**实现（最小改动，2 处 + 1 常量）**：

1. **新增常量**（紧邻 `LG_ZONE_OF_ROOT` L14736 之后，约 L14737）：
```js
var TW_ZONE_ROOT={head:'意',brow:'眼',shoulder:'身',chest:'鼻',abdomen:'舌',hands:'耳'};
```

2. **改 `_twNameOf()`**（现 L14843，逐字原文）：
```js
function _twNameOf(zk){var b=_twBoardOf(zk);return b?b.name:''}
```
改为（18 题态用"部位·六根字"，36 题态原样返回 b.name）：
```js
function _twNameOf(zk){var b=_twBoardOf(zk);if(!b)return '';return _twIsRoot()&&TW_ZONE_ROOT[zk]?(b.name.split('·')[0]+'·'+TW_ZONE_ROOT[zk]):b.name}
```

3. **overview 标牌按钮**（现 L14903，在 `_twMapOverview()` 内）：把两处 `b.name` 换成 `_twNameOf(b.k)`：
   - `aria-label="'+b.name+'：已点亮 ...` → `aria-label="'+_twNameOf(b.k)+'：已点亮 ...`
   - `<span class="twl-bd-name">'+b.name+'</span>` → `<span class="twl-bd-name">'+_twNameOf(b.k)+'</span>`

改后效果：
- 18 题态标牌显示：头部·意 / 眉眼·眼 / 肩背·身 / 胸腔·鼻 / 腹部·舌 / 双手·耳；放大图/面包屑/进度文案统一走六根名。
- 36 题态（`_twIsRoot()` false）全部保持原「头部·意/眉眼·观/肩背·势/胸腔·气/腹部·本/双手·予」，零影响。

**不计分、不碰存储**：`liugenScore()`(L8825–8834) 用 `LIUGEN_TEST[t].dim`（root 键 eye/ear/...）累加；storage 键 `liugenKey()`(L8810)=`PREFIX+'u_'+u.id+'_liugen_'+mid`，答案按数组下标存，与展示汉字无关。本改动只动展示函数，计分键、storage 键、`LG_ZONE_OF_ROOT`、`TW_LIGHT_BOARDS[].name` 本体全部零改，已有用户数据零破坏。

**不处理的死数据（登记，避免扩大改动面）**：`TW_LIGHT_POINTS[].short`（L14709–14720 的意/观/势/气/本/予）全文 0 处读取、`TW_ROOT_ZONE_NAME`（L14740）全文 0 处引用——均不可见、不参与逻辑，本轮保留不改。

### 3.3 改动 C：四戳升版 V5.0.49 → V5.0.50

| 戳 | 现位置 | 改法 |
|---|---|---|
| UI 显示 | L358 `FHES 客户端 V5.0.49` | → `V5.0.50` |
| config | L564 `version: 'V5.0.49'` | → `V5.0.50` |
| version 后段 | L7593 `version:'V5.0.49'` | → `V5.0.50` |
| CHANGELOG | L576 串首前置新条目 | 逐字见下 |

新增 CHANGELOG 条目：
```
V5.0.50 ① 探微人体图电脑端缩至约420px宽居中（保留等比与点灯坐标，手机端自适应不变）；六根自查18题六区标牌按既有 LG_ZONE_OF_ROOT 映射正名为眼/耳/鼻/舌/身/意（计分与存储零改，36题态保持原分区名）；36题三魂七魄图已在探微页复用同一人体图，本轮零改动。四戳升 V5.0.50。;
```
历史条目一字不动。

### 3.4 改动 D：cp -p 同步 7 条路径

真源改完后用 `cp -p` 覆盖其余 6 条，**严禁 `_sync_all92.js`**。第 7 条 `publish-personal/fhes-workspace.html` 必须人工 cp（不在 SIXG 清单）。

---

## 4. 硬约束

- 指纹：`md5sum` + `wc -c` + Node Buffer；禁 Python `len(s)`。
- 纯 CRLF：CR = LF + 1、loneLF = 0、末字节 0x0D。
- 资产闸 ≤ 1,850,000 B（本轮预计净增约 400–600 B，余量充足）。
- 门禁 `aspect-ratio:720/1051` 子串必须保留。
- 不改计分链、storage 键、`LG_ZONE_OF_ROOT`、`LIUGEN_DIMS`、`TW_LIGHT_BOARDS[].name` 本体、SVG/点位/rect/热区。

---

## 5. 门禁 before/after（工程师必须跑）

在动码前对以下脚本各跑一次留 before，改完后跑 after，**失败集合必须一致**（允许既有 stale FAIL，不允许新增）：

- `_preflight_local133.js`（注意：:94 aspect-ratio 子串、:87 六区顺序、:95 灯位48px、:96 标牌min56x52 —— 本轮都要保持绿）
- `_smoke_v39132_lightmap.js`（参数化比例，检查 `.twl-stage` 存在、36 点、六区点数）
- `_verify_light18.js`（root?18:36 口径、禁全渲 36 点）
- `_smoke_v45_tanwei36.js`、`_verify_tanwei.js`、`fhes_release_gate.js`、`_verify_webclient_slot.js`

如某个门禁因版本戳 V5.0.50 硬编码而转红，属于预期，记录并在 after 说明；不得为"修绿"而回退本轮改动。

---

## 6. -tag 备份

工程师动码前先建 `_work_tanwei/baseline_before_tanwei.html`，核对 md5 = `<TOKEN_REDACTED>`。

---

## 7. 验收判据（QA 与 lead 共用）

| 编号 | 判据 |
|---|---|
| A1 | 真源 md5 变化、字节 ≤1,850,000；纯 CRLF；7 路径 md5+字节全等 |
| A2 | 四戳 V5.0.50 命中；changelog 串首逐字；`aspect-ratio:720/1051` 子串仍在 |
| A3 | `.twl-stage` 含 `max-width:420px` 与 `margin-inline:auto`；SVG 坐标/点位/rect/BODYMAP_URI 字节零改 |
| A4 | 18 题态六区标牌后缀 = 眼/耳/鼻/舌/身/意（`_twNameOf`、`_twMapOverview` 标牌按钮均命中）；36 题态标牌仍为原六字 |
| A5 | 计分/存储零回归：`liugenScore`/`liugenKey`/`LG_ZONE_OF_ROOT`/`LIUGEN_DIMS`/`TW_LIGHT_BOARDS[].name` 字节零改；答题后 storage 键值结构不变 |
| A6 | 真浏览器（CDP）验证：桌面视口下图宽约 420px、一屏可见、六个标牌可点击进入对应区、点灯作答正常；手机视口下图宽满屏（自适应）、点击正常 |
| A7 | 变异真红：故意把 `TW_ZONE_ROOT` 改回自创字 → A4 失败；故意删 `max-width` → A3 失败 |
| A8 | 门禁 before/after 失败集合一致（既有 stale 不算回归） |

---

## 8. 部署边界

- 本底稿**仅授权本地实施 + QA**。
- 部署须主理人当轮显式授权（客户端 6QA9X 静态站，源 `publish-personal/`）。
- 部署后线上逐字节取证：4 个 URL（`/`、`/index.html`、`/family.html`、`/fhes-workspace.html`）返回 V5.0.50 且与本地逐字节一致。

---

## 9. 已知取舍 / 登记

- 用户截图（头脑意/咽喉受/脾脏气/肾骨志、全局图、意观气本势予连写）为上线前旧版，当前 V5.0.49 真码无这些字面串；本轮以真码为准。用户已选「刷新后再看」。
- 36 题三魂七魄作答图已复用同一人体图，本轮零改动；若用户刷新后仍反馈"36 题看不到图"，另轮排查入口引导（非本轮范围）。
- 死数据 `TW_LIGHT_POINTS[].short`、`TW_ROOT_ZONE_NAME` 含自创字但 0 引用、不可见，本轮保留。

---

**底稿状态**：V1.0 落盘，待工程实施。
