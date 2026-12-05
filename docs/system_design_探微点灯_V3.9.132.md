# 探微自查趣味化改版 · 方案A「识海点灯」系统设计与任务分解（V3.9.132）

> 架构师：高见远（Bob） ｜ 输入：主理人已拍板需求 + PRD 现状核对 ｜ 状态：设计定稿待评审  
> 结论先行：**总体沿用主理人技术方向**（AI 基准图 + SVG 覆盖层 + base64 内联），仅对「36 个可点节点直铺人体图」做一处必要调整（几何论证见 §1.3），并修正两处上游事实认知（§1.1/§1.2）。

---

## 0. 现状核对结论（必须先读，两条纠正 + 一条几何硬结论）

### 0.1 纠正一：36 题指数分布不是六指数均衡 6/6/6/6/6/6

用 Node 直接解析 `app.js` 中 `var QBANK`（L6232 起）实测 `b==='tanwei' && core===1` 的 36 题：

| 指数 | harmony | vitality | growth | abundance | insight | influence | 合计 |
| -- | ------- | -------- | ------ | --------- | ------- | --------- | -- |
| 题数 | **7**   | **8**    | **5**  | 6         | **5**   | **5**     | 36 |

（与 app.js L6768 注释一致：harmony7 vitality8 growth5 abundance6 insight5 influence5。）

**推论**：「六区 = 六指数、每区 6 题」在数据上不成立。本设计改为 **l3（三级维度）→ 区** 的整组映射：20 个 l3 组整组入区，六区各恰好 6 题，指数分布零变化（§3）。

### 0.2 纠正二：现行探微 36 题「不含反向题」，采集层也没有反向换算代码

- 全 tanwei 题库 152 题中有 10 道 `rev:1`，全部属于 l3「思绪干扰度（反向）」，该 l3 **不在** core 抽题池（TANWEI_NEED 仅含 20 个 core l3 组，各组候选池 rev=0，已逐组实测）。
- `finishTanwei()`（≈L5867-5909）直接 `sum+=v`，全库无 `6-v` 类换算。
- **设计口径**：不是「照旧做换算」，而是「当前无换算、且必须保持无换算」；同时在点灯提交单点预留 `_twNormScore(q,raw)`（rev=0 时恒等），若未来组卷引入 rev 题，换算只落在这一个函数，`answers` 永远存入库原始值。

### 0.3 几何硬结论：36 个可点节点直铺人体图违反热区硬约束（约束6）

移动端最小宽 320~375px，人形图按 90vw 显示（≈340px 宽、高 ≈494px，图纵横比 1024:1495）：

- 44px 热区直径 ≈ 图宽 12.9% ≈ 图高 8.9%；
- 「头部·意」与「眉眼·观」两区锚点在图上垂直间距仅 ≈4.3% 图高（≈21px）；头部区域在 340px 宽的图上仅约 56×62px，**最多放下 2×2=4 个互不重叠的 44px 热区，而头部两区合计 12 个节点**；
- 逐对核算六个解剖位区锚点间距（肩-胸 86 units、腹-手 95 units，viewBox 720 基），均小于 2×最小热区半径（≈100 units）。

**结论**：若坚持 36 节点全部可点且热区≥44px，数学上无解。采用**三层分离**方案（§2）：

> **36 盏灯 = 纯视觉层**（pointer-events:none，小半径，按解剖位散布，负责「点灯」心智与进度呈现）；  
> **6 个区入口 = 灯座栏 chips**（图下方，每枚高≥48px，恒显、带区内 6 灯微缩进度，负责交互入口）；  
> **人体图本体 = 1 个整图热区**（点击=「继续点亮：跳到下一未完成区」，零几何冲突）。  
> 交互流程完整保留 PRD 语义：点区→底部面板→5 档选分→**图上对应灯点亮**→面板自动滑向区内下一未答题→区满 6 盏出区域波纹→36 盏全亮进结果页。此为对本方向唯一调整点，其余照主理人框架细化。

---

## Part A · 系统设计

## 1. 总体架构

### 1.1 实现路径与选型理由

| 难点            | 决策                                                                                   | 理由                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 人体形象设计感（用户红线） | **位图基准图内联**（WebP/PNG-8 择优）+ SVG 交互覆盖层；**否决矢量重绘主案**                                   | 矢量重绘可把体积压到 <10KB 且缩放无损，但复现 AI 图的流金能量线/面部质感工时高、质感必降——用户原话「否则太丑了」说明质感是第一验收项。位图 720px 宽量化后预计 35~70KB，体积可控。SVG 重绘仅作为未来降体积备选（结论记录在案）。 |
| 单文件应用不能外链资源   | 图片在**构建期**由 `_build.js` 注入 `@@BODYMAP_URI@@` 占位                                      | 源码 `src/client/app.js` 保持干净（不塞 100KB+ base64 字符串），diff 可读；资产缺失时构建直接失败（fail-fast）。                                                |
| 覆盖层坐标系漂移      | `<image>` 与 36 灯、区光晕**同画在一个 SVG**，共用 `viewBox="0 0 720 1051"`                        | 传统「img + absolute 定位 div」方案在 aspect-ratio/缩放/安全区下必漂移；SVG 内部坐标随 viewBox 等比缩放，锚点一次标定永久对齐。                                          |
| 动效            | 纯 CSS（transition + @keyframes 波纹），`prefers-reduced-motion: reduce` 全量降级              | 满足约束7；零 rAF 循环，老年机不发热。                                                                                                           |
| 渲染出口          | 仍走单出口 innerHTML（`#quizContent.innerHTML`）                                            | 满足约束4；新模板串计入 DOM 计数哨兵，特性完成后一次性重基线（§6）。                                                                                           |
| 工具链           | **Python3 + Pillow**（本机 3.13.12 已装、WebP 支持已验证）做裁剪/量化/压缩/校验；Node 22 只做体积断言与 base64 组装 | 本机无 sharp、`convert` 是 Windows 系统命令（FAT 转换，非 ImageMagick，**禁止误用**）；Pillow 能力已实测（webp: True）。零新增 npm 依赖，符合「无 webpack」现状。           |

### 1.2 组件划分（五层）

```
┌─ L1 图片资产层  BODYMAP_URI（构建期注入 dataURI）
├─ L2 人体图层    _twMapSvg()：SVG(viewBox 720×1051) = image + 36灯 + 区光晕 + 整图热区
├─ L3 灯座栏      _twDockHtml()：6 枚区 chip（区名+微缩6灯进度+完成态流金描边）
├─ L4 答题面板    _twPanelHtml()/_twLightPick()：bottom-sheet，区内 6 题步进 + 5 档能量选分
├─ L5 状态机      quizState 扩展（mode/zoneCursor/qIdx）+ 灯态推导 + resume/提交链路
└─ 横切：合规文案、R6 冻结色板语义变量、无障碍（aria/44px/reduced-motion）、计数哨兵
```

### 1.3 与现有四态机/主流程的接入点（函数 + 实测行号，改码后行号会平移，以函数名+锚点注释为准）

| 接入点                                                                | 位置                                           | 改动                                                                                         |
| ------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `startQuiz(type)`                                                  | ≈L4907，tanwei 分支 ≈L4920                      | 分支后补一行：`quizState.mode=…('light'，读偏好)`；其余类型零改动                                             |
| `renderQuizQuestion()`                                             | ≈L4931，tanwei 分支 ≈L4977-4992                 | **保留不动**＝classic 降级视图路径；新增 `renderTanweiLight()`（建议紧随其后 ≈L5025）                            |
| `selectAnswer()` / `quizPrev()` / `quizNext()`                     | ≈L5026 / L5032 / L5036                       | classic 专用，**零改动**；新增 `_twLightPick(qid,v,el)` 与 selectAnswer 相邻                           |
| `saveQuizResume()`                                                 | ≈L4391-4396                                  | 存储对象**追加可选字段 `mode`**（旧记录无 mode → 默认 light，向后兼容）                                           |
| `resumeQuiz()`                                                     | ≈L4399-4416，关键行 L4412 `renderQuizQuestion()` | 前插分支：`type==='tanwei' && mode==='light'` → `renderTanweiLight()`；toast 改「已恢复点灯进度（已亮 N/36）」 |
| `finishQuiz()`                                                     | ≈L5067                                       | **零改动**；点灯 36/36 直接调用它                                                                     |
| `finishTanwei()`                                                   | ≈L5867-5909（落库 L5903 `tanweiKey`，渲染 L5904）   | **零改动**——提交链路不变性的锚                                                                         |
| `renderQuizSteps()` / `quizStageView` 四态机（entry/detail/sub/report） | ≈L7064/7072/7274                             | **零改动**：点灯视图是 `#quizMain` 内部视图，不进四态机                                                       |
| `startRootScan()`（跳过六根链路）/ `ROOTSCAN_MODE`                         | ≈L4446-4452                                  | **零改动**，回归项                                                                                |
| `checkQuizState()` / `renderQuizMemberSelect()` / 页头全局成员           | ≈L3920/3891/3933                             | **零改动**；切成员由既有 `quizFor`→`checkQuizState` 重建视图，`zoneCursor` 为会话内态不持久化，恢复时自动派生为「第一未完成区」     |
| `index.html` 骨架（quizMain/quizContent/quizFill/quizCount）           | L245-273                                     | **零改动**；`quizFill`/`quizCount` 复用为「N/36 盏」全局进度                                             |
| 顾问端 `src/consultant/*`、`styles.css` 其余区间                           | —                                            | **零改动**                                                                                    |

### 1.4 文件清单（全部改动面）

```
src/client/app.js                 常量表+状态扩展+4个渲染函数+作答流转+恢复分支（+约770行）
src/client/styles.css             L671 窗口新增 .twl-* 样式块（约+175行，其后零 font-size）
src/client/index.html             不改（确认项）
_build.js                         +@@BODYMAP_URI@@ 注入 + 体积守卫断言（+约18行）
_bump132.js                       新增（版本戳 V3.9.131→V3.9.132，约35行）
_tanwei_light_assets.py           新增（图片管线，约130行）
src/client/assets/body-map.*      新增（管线产物 png/webp + body-map.meta.json）
_smoke_v39132_lightmap.js         新增（专项冒烟，终版约260行）
_smoke_all.js                     登记新套件（+1行）
_v395_counts.js / _rebaseline_132.js / _verify_online132.js   门禁收口（§6/§7）
```

---

## 2. 图片资产管线（裁剪 → 压缩 → base64 内联）

### 2.1 管线（`_tanwei_light_assets.py`，Python3+Pillow）

```
输入 17-产品更新方案/_探微点灯人形参考/Minimal_…png（1024×1536 RGB，1.73MB）
① 裁水印：crop(0,0,1024,1495)   ← 水印带实测 y≈1498-1527（图底部右侧「AI生成」），
   脚底 y≈1454，1495 留 40px 安全冗余；裁后重开底带做方差校验（防漏裁）
② 重采样：LANCZOS → 720×1051（最终资产尺寸，viewBox 同步为 0 0 720 1051）
③ 多档量化择优（每档打印字节数，规则：取 ≤88KB 的最小者）：
   PNG-8 quantize(colors=128/96/64, method=2)  ← 平色插画首选，兼容性零风险
   WebP lossy q=80/72（无 alpha）
④ 产出 src/client/assets/body-map.png（或 .webp）+ body-map.meta.json
   {bytes,dims,format,sha256,crop:[0,0,1024,1495]}
⑤ 人工校验点：放大 200% 检查水印残留与脚底裁切；对照图核对 6 区锚点（§3）
```

**格式决策规则**：PNG-8 ≤88KB → 用 PNG-8（免兼容讨论）；否则 WebP + 容器白底 `mix-blend-mode:multiply`（米白底与卡片白底相乘后隐形，流金线保留；微信 webview/ iOS14+ 均支持）。两格式体积都在预算内，无需人工拍板。

### 2.2 内联与体积校验点（三道闸，全自动化）

| 闸  | 位置                          | 断言                                                                                    |                                                        |
| -- | --------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 闸1 | 管线脚本退出码                     | 资产 ≤ 88,000B（超限自动降档：64 色 → 600px 宽重试）                                                 |                                                        |
| 闸2 | `_build.js` 注入后             | `Buffer.byteLength(fhes-workspace.html) ≤ 1,500,000` 否则 throw；`@@BODYMAP_URI@@` 必须已替换 |                                                        |
| 闸3 | `_smoke_v39132_lightmap.js` | 产物含 \`data:image/(png                                                                 | webp);base64,\` 且长度 ∈ [40,000, 125,000]；产物 ≤1,500,000B |

**体积预算明细**（现产物 1,359,986B，目标 ≤1,500,000B）：

| 项              | 预算                                               |
| -------------- | ------------------------------------------------ |
| 图 raw          | ≤88,000B → base64 ≈ 117,400B                     |
| 新增 JS（约770行源码） | ≈14,500B                                         |
| 新增 CSS（约175行）  | ≈4,600B                                          |
| 合计预估           | ≈1,496,500B，余量 ≈3.5KB（紧张但够用；若超限第一刀砍图宽度至 640/600） |

---

## 3. 36 锚点坐标方案

### 3.1 坐标系

- 最终资产 720×1051，SVG `viewBox="0 0 720 1051"`；锚点表一律用**归一化 (x,y)∈[0,1]** 存储，渲染时 ×(720,1051)。
- 下表 y 值已按「裁掉底部 41px 水印带」折算（原图归一化 y × 0.974），可直接使用；T01 产出资产后人工微调一次并回写本表。

### 3.2 六区归属表（20 个 l3 整组入区，每区恰 6 题）

> ⚠️ **本节已被 §11 / §11.2 取代，仅作归档。** T02 实际落码的常量是：  
> `TW_ZONE_OF_L3`（20 项 l3→区）、`TW_ZONE_OF_IX`（6 项指数→区兜底）、`_twZoneOf(q)`（含 `家族位置确认` 特判 → hands）。  
> ⛔ **不存在 `TW_LIGHT_ZONES` / `TW_ZOOM_BOX` / `_twAnchorOf`** —— 这三个符号是早期草稿名，已在设计中删除；锚点由查表取得，不再由"簇半径 + 排列公式"推导。  
> **点位坐标一律见真源** `17-产品更新方案/_锚点标定审计报告_V3.9.132.md` §6，**本节的簇中心/簇半径是已作废的旧值，禁止使用**。下表仅保留「l3→区」的归属关系与指数构成，这部分仍然有效。

| # | 区 key    | 区名   | 归入的 l3（题数）                                                         | 指数构成                     |
| - | -------- | ---- | ------------------------------------------------------------------ | ------------------------ |
| 1 | head     | 头部·意 | 内在指引感知度(1)、静心入定能力(2)、意识清晰·生命活力意志(1)、思维有序·智慧直觉(1)、季节节律敏感度(1)        | harmony×6                |
| 2 | brow     | 眉眼·观 | 职业定位清晰度(5)、生命热忱·本能平衡度(1)                                           | insight×5 + harmony×1    |
| 3 | shoulder | 肩背·势 | 工作能量收支(5)、散结化解系统(1)                                                | influence×5 + vitality×1 |
| 4 | chest    | 胸腔·气 | 睡眠觉醒·睡眠警觉系统(1)、免疫防御·免疫清除系统(1)、呼吸循环·呼吸节律系统(1)、运动与身体活动(1)、消耗性关系识别(2) | vitality×4 + growth×2    |
| 5 | abdomen  | 腹部·本 | 代谢净化·消化转化系统(1)、排泄净化·净化代谢系统(1)、生殖内分泌·生殖能量系统(1)、核心家庭状态(3)            | vitality×3 + abundance×3 |
| 6 | hands    | 双手·予 | 核心支持者评估(3)、家族位置确认(3)（族位置确认由 `_twZoneOf` 特判直接归 hands，不走 IX 兜底）      | growth×3 + abundance×3   |

**全局指数校验**：harmony 6+1=7 ✓ ｜ vitality 1+4+3=8 ✓ ｜ growth 2+3=5 ✓ ｜ abundance 3+3=6 ✓ ｜ insight 5 ✓ ｜ influence 5 ✓ —— 与 QBANK 实测完全一致，评分口径零漂移。

### 3.3 灯位几何与防重叠规则（程序化，进冒烟断言）

> ⚠️ **本节整体已被 §11.2 取代，仅作归档。** 下面的「区中心 C + 半径 (rx,ry) + 等分角 θᵢ」是**已废止的旧公式**（对应已删除的 `_twAnchorOf`）；现行坐标一律查 `TW_LIGHT_POINTS` 表，取值**只看真源 §6.2**，禁止从本节或 §3.2 取数。  
> 防重叠的**有效断言**在 `_tw_anchor_selfcheck.py`（见 §11.9）：聚焦灯距 ≥52px、总览同区 ≥2r+1px、跨区 ≥max(r_a,r_b)+2px。下面的旧阈值仅存档，**不再执行**。

- **灯位生成（已废止的旧方案）**：区中心 C、半径 (rx,ry)，第 i 题灯位 = C + (rx·cosθᵢ, ry·sinθᵢ)，θᵢ = -90°+i·60°（i=0..5，顶部起顺时针）；hands 区左簇 3 灯（θ=-90°,150°,30°）右簇镜像。
- **灯体尺寸（已废止的旧取值）**：灯圆 r=12 units（≈5.6px@340px 宽），外圈光晕 r=20 units；`pointer-events:none`。
- **防重叠断言（旧文案，仅存档）**：① 同区六点两两间距 ≥15u；② 跨区任两灯间距 ≥20u；③ 双掌两簇中心距 ≥400u。→ 现行执行版本是上面的 `_tw_anchor_selfcheck.py`（见 §11.9），这三句不再被引擎使用。
- **热区规则**：图上唯一热区=整图（`role="button"` + aria-label「继续点亮，下一区：XX」）；灯座 chip 高≥48px、宽≥64px；面板档位按钮高≥48px。**全页无任何 <44px 可点目标** → 约束6 达成方式写入冒烟注释。

### 3.4 「题目→区→灯位」程序化映射（**T02 实际落码形态**）

```js
var TW_ZONE_OF_L3={ …20 项 l3→区…, '核心支持者评估':'hands', '家族位置确认':null };
var TW_ZONE_OF_IX={harmony:'head',insight:'brow',influence:'shoulder',vitality:'chest',
                   growth:'chest',abundance:'abdomen'};
function _twZoneOf(q){
  if(!q)return 'chest';
  if(q.l3==='家族位置确认')return 'hands';   // ⚠️ 特判必须先于 IX 兜底，否则被 abundance→abdomen 吃掉
  return TW_ZONE_OF_L3[q.l3]||TW_ZONE_OF_IX[q.ix]||'chest';
}
// ⛔ 见下方禁令：必须走当前施测 list，不得硬取 TANWEI_CORE
function _twCurList(){ return quizState.type==='tanwei'&&quizState.list.length===36 ? quizState.list : TANWEI_CORE; }
function _twZoneQIds(zk,side){ /* 按出现序收集 _twZoneOf(q)===zk 的 id；hands 按 side 切前3/后3 */ }
```

> ⛔ **`_twZoneQIds` 必须走 `_twCurList()`（当前施测 list），不得硬取 `TANWEI_CORE`。**  
> 原因：`tanweiPickOf()` 会按 l3 **保持题数做随机抽题**并按成员持久化，实际题面可能根本不是 `TANWEI_CORE`；而灯位是按 `_twZoneQIds` 的返回顺序与 `pts` 下标一一对应的 —— 若灯位按 CORE 排布，**写回的 `answers` 键就会与本轮 `list` 不一致**，表现为"点了第 3 盏灯，存的却是另一道题"。这类错误不会崩、也不会报错，只会静默串号。  
> `TANWEI_CORE` 只作为 `_twCurList()` 在会话外的**退化兜底**存在（用于 PPT/预览等非作答语境）。

- 区内灯位序 = 题在 `_twCurList()` 中的出现序；`tanweiPickOf()` 断点续答按持久化 key 复现同一批 id → **灯位跨会话稳定**；换批重测（完成后再测）自动全灰。
- `tanweiDrawIds()` 只从 20 个 core l3 组抽题（L6770-6781 实证），映射表完备性有数据保证；冒烟断言「36 题 → 六区各 6、无遗漏无越界」。

---

## 4. 状态与数据流

### 4.1 quizState 扩展（兼容优先，新增字段最小化）

```js
quizState = { type:'tanwei', list:[…36], answers:{qid:1..5}, memberId, current:0,
  mode:'light'|'classic',        // 新增：light 默认；classic=降级逐题
  zoneCursor:'head'|null,        // 新增：会话内面板当前区（不持久化）
  qIdx:0 }                       // 新增：区内题游标（不持久化）
```

- **已点亮集合不落盘**：`lit = answers 中存在的 qid 集合`，纯推导态，零迁移成本；断点续答恢复 answers 即恢复灯阵。
- `current` 继续与灯阵同步（= 当前区首未答题的 flat 下标），旧 resume 行/旧冒烟断言不破。


### 4.2 断点续答恢复逻辑（改 ≈L4399-4416）

```
resumeQuiz() → startQuiz('tanwei')（mode=light，list 由 tanweiPickOf 复现同批）
→ quizState.answers = r.answers  ← 旧字段原样兼容
→ 分支：mode==='light' ? renderTanweiLight() : renderQuizQuestion()
→ renderTanweiLight 内部：lit=derive(answers) → zoneCursor=第一个未满区 → qIdx=区内第一个未答题
→ toast「已恢复点灯进度（已亮 N/36）」
```

saveQuizResume 追加 `mode` 字段；旧记录缺省按 light 处理（旧行的 current 仍被钳制使用，无副作用）。

### 4.3 反向题换算位置（单点收口）

```js
function _twNormScore(q,raw){ return q.rev ? 6-raw : raw; }  // 当前 36 题 rev≡0 → 恒等，行为与现状 bit 级一致
```

调用点唯一：`_twLightPick()` 写入 `answers[qid]=_twNormScore(q,v)` 之前；classic 路径暂不挂（保持现行为），注释注明未来统一收口至此。**提交链路不变性**：`finishQuiz→finishTanwei` 读 `answers+list` 计分、`tanweiKey` 落库、`tw` 结构、结果页 `renderTanweiResult` 全部零改动 → 报告/问道门禁/顾问端/三源比对（tanweiTruthFlags）不受影响。

### 4.4 作答流转（面板内自动步进）

```
点档位 N → _twLightPick(qid,N,el)
  ├ answers[qid]=_twNormScore(q,N)；saveQuizResume()
  ├ 图上灯点亮（SVG circle class 切换，CSS transition 流金 + 光晕）
  ├ quizFill=N/36、quizCount 更新；区 chip 微缩进度更新
  ├ 区内还有未答 → qIdx 滑向下一未答题（面板内容 innerHTML 重渲 + CSS slide-in）
  ├ 区满 6/6 → 波纹动效（@keyframes twl-ripple，animationend 移除）→ toast「XX·X 已点亮」→ 面板收起
  │   └ 灯座栏下一未完成 chip 呼吸提示（.twl-next 呼吸动画）
  └ 36/36 → finishQuiz()（复用）→ finishTanwei() → 结果页（口径不变）
```

- 重答已亮灯：点 chip 重开面板，档位回填选中态，覆盖 `answers[qid]`（与 classic 可回改行为一致）。
- 视图偏好：`PREFIX+'u_'+uid+'_tanweiview'={mode}`；点灯页顶部小链接「切换为逐题模式」双向切换。

---

## Part B · 任务分解

## 5. 所需包/依赖

- **零新增 npm/pip 依赖**。工具链：Node ≥18（现有 22）、Python3 + Pillow（本机 3.13.12 已验证 WebP 支持）。
- 若 Pillow 缺失的备份机：`pip install pillow`（唯一可能安装项，标注可选）。

## 6. 任务清单（5 个，按依赖排序；行数为预估净增）

> T01 基础设施先行；T03/T04 在 T02 契约（§4.1 函数签名）确定后**可并行**；T05 收口。

| ID      | 任务                                                    | 文件与改动要点                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 依赖      | 优先级 | 预估行数                                 |
| ------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --- | ------------------------------------ |
| **T01** | **基础设施：图片管线 + 构建注入 + 版本戳**                            | ① 新增 `_tanwei_light_assets.py`（§2.1 五步管线+三档量化择优+水印方差校验）；② 新增产物 `src/client/assets/body-map.(png\|webp)`+`body-map.meta.json`；③ 改 `_build.js`：读资产→`@@BODYMAP_URI@@` 函数式替换（沿用现有函数式 replace 防 `$` 破坏）+ ≤1,500,000B 守卫 throw；④ `src/client/app.js` 加占位常量 `var BODYMAP_URI='@@BODYMAP_URI@@';`（建议放 QBANK 之后 ≈L6585）；⑤ 新增 `_bump132.js`（拷 `_bump131.js`，注意修正其 L23-24 的 `replace(/v39131/g,'v39131')` 无效自替换 bug → `v39131→v39132`）                                                                                                                                                                                           | 无       | P0  | py≈130 + build≈18 + bump≈35 + app≈2  |
| **T02** | **数据层：区/映射常量 + 状态机扩展 + 恢复分支**（实际落地见 §11.3 的 35 个函数清单） | 改 `src/client/app.js`：① 常量 `TW_ZONE_OF_L3` / `TW_ZONE_OF_IX` / `TW_LIGHT_POINTS` / `TW_LIGHT_BOARDS` / `TW_ZONE_ORDER` / `TW_MERIDIAN`（**坐标见真源，**&#x672C;文档不抄\*\*）；② 函数 `_twZoneOf/_twViewKey/_twLampList/_twCurList/_twZoneQIds/_twNormScore`；③ `startQuiz` tanwei 分支挂 `mode`；④ `saveQuizResume` 增 `mode` 字段、`resumeQuiz` L4412 前插 light 分支与恢复 toast。改 `_smoke_all.js` 登记 `_smoke_v39132_lightmap.js`。                                                                                                                                                                                                               | T01     | P0  | app≈260 + 套件≈120 + 登记1               |
| **T03** | **渲染层：人体图 SVG + 灯座栏 + 底部面板 + 动效**（与 T04 并行）           | 改 `src/client/app.js`：`renderTanweiLight()`（quizFill/quizCount 复用为 N/36 盏）、`_twMapSvg()`（viewBox 720×1051、role="img"+动态 aria-label、`<image>`+36 circle+区光晕+整图热区、xlink:href 兼容旧 webview）、`_twDockHtml()`、`_twPanelHtml()/_twOpenZone/_twClosePanel/_twLightPick/_twPanelNext/_twPanelPrev/_twRipple`（面板复用 TQ_SCALE 与现有 tanwei 题面口径文案、`.quiz-opt a11y-btn` 档位）。改 `src/client/styles.css`：`.twl-*` 全部新样式**只插在 L670 `:root{--color-brand:#35B8A6}` 之后、L672 T-A3 注释之前**（约175行；波纹/呼吸/滑入 keyframes + `prefers-reduced-motion` 降级；此窗口之后零新增 font-size，新 JS 模板串零 inline font-size）。扩 `_smoke_v39132_lightmap.js` 渲染断言           | T02     | P0  | app≈420 + css≈175 + 套件≈80            |
| **T04** | **兼容与降级：classic 切换 + 续答/跳过六根回归**（与 T03 并行）            | 改 `src/client/app.js`：点灯页「切换为逐题模式」链接→`_twSetView('classic')`→既有 `renderQuizQuestion` 路径（prev/next/保存全复用）；classic 页对称入口；ROOTSCAN_MODE 全链路走查（L4446-4452/L5906）；切成员重建视图验证。改 `src/client/styles.css`：切换链接样式（同 T03 窗口内）。扩 `_smoke_v39132_lightmap.js`：classic↔light 往返、resume 旧行（无 mode 字段 fixture）、跳过六根后直达探微、`finishTanwei` 关键源码串未被破坏（`tanweiKey(mid);if(k)save(k,tw)`）                                                                                                                                                                                                                                                   | T02（契约） | P1  | app≈90 + css≈25 + 套件≈60              |
| **T05** | **门禁收口：冒烟终版 + 计数重基线 + 体积 + 发布取证**                     | ① `_smoke_v39132_lightmap.js` 终版（≈260行：体积三闸、aria/reduced-motion/热区规则、BODYMAP 断言）；② 跑 `_v395_counts.js` 取新基线 → 写 `_rebaseline_132.js`（照 `_rebaseline_125.js` 模式： div 1452→新值、button 277→、span 353→、svg 31→32、fs14 689（**目标 0 漂移**，若 T03 守住零 inline font-size 则 fs 全系不动））；③ `_v395_counts.js` 同步新基线；④ `_bump132.js` 执行（V3.9.132）；⑤ `_build.js`→`_sync_all91.js`→手工 cp 四目录（web-client/web-consultant/publish-client/index.html/publish-consultant/index.html）→ 双端发布 → 新增 `_verify_online132.js`（拷 `_verify_online131.js` 改版本串与探微点灯特征串）；⑥ 全量门禁：`_smoke_all.js`（117 套件全绿）+ `_smoke_compliance.js`（152 项）+ `_v393_guard.js` | T01-T04 | P0  | 套件终版≈260 + rebaseline≈80 + verify≈40 |

**并行性**：T01 与 T02 的代码部分可并行；T03 ∥ T04（以 T02 的函数签名为契约）；T05 必须最后。

## 7. Shared Knowledge（跨任务约定）

- 所有新文案走「点亮 / 留意 / 能量 / 体感」口径；**低分端（1-2 档）视觉与高分同色同亮**（点亮=完成作答，不表达好坏），文案用「能量偏低 · 值得留意」，禁用「异常/风险暗示加重词/病灶类词」——`_smoke_compliance.js` 全量扫产物，新增词自动被 69 项禁用词+限制词表拦截。
- 新颜色只允许语义变量出口：主 #1F7A5C→`var(--primary)`、辅 #35B8A6→`var(--color-brand)`、警示 #E8892B→`var(--red)`、流金 #C49A4A 允许作为**灯点亮色字面量**（SVG fill，非文本色，不进 CSS token 冻结区），需在 T05 冒烟登记计数。
- SVG 无障碍沿用现有模式：`role="img"`/`role="button"` + aria-label；装饰性元素 `aria-hidden="true" focusable="false"`。
- 日期/时间戳、`{code,data,message}` 无后端交互，本题不涉及；落库一律经 `save(key,obj)` 既有通道。

---

## 8. 风险清单与回归要点

| #   | 风险                                                      | 等级 | 缓解                                                                                        |
| --- | ------------------------------------------------------- | -- | ----------------------------------------------------------------------------------------- |
| R1  | **DOM 计数哨兵漂移**：新模板串新增 `<div>/<button>/<span>/<svg>` 字面量 | 高  | 特性完成前**禁止**提前重基线；T05 一次性 `_rebaseline_132.js`；尽量复用 `.quiz-opt/.mini-btn/.q-cat` 等既有类减少新标签 |
| R2  | **fs14/fs12 字号计数漂移**（零 font-size 红线）                    | 高  | 硬规约：新 JS 模板零 inline font-size、新 CSS 带字号规则只进 L671 窗口；T05 验证 fs14=689 不变则该项免重基线             |
| R3  | **体积超预算**（余量仅 ≈3.5KB）                                   | 高  | 三道闸自动化；超限降图宽 640→600；CSS 可再压注释；最后一刀是图改 WebP q72                                           |
| R4  | 水印残留/裁切伤脚                                               | 中  | 管线方差校验 + 人工 200% 放大检查（T01 验收项）                                                            |
| R5  | **低分端病灶暗示**                                             | 中  | 灯亮态与分值解耦（§7）；档位按钮中性样式；文案负面词过滤；QA 专项走查 1-2 档视觉                                             |
| R6  | 锚点与裁剪后资产错位                                              | 中  | 锚点定义在最终资产坐标系；T01 产出后人工校准回写；同 SVG viewBox 杜绝运行时漂移                                          |
| R7  | 老年用户可用性（小目标/层级深）                                        | 中  | 灯座 chip ≥48px、档位 ≥48px、面板一屏一题、自动步进省点击、整图一键「继续点亮」；`prefers-reduced-motion` 降级              |
| R8  | 旧 resume 行/历史数据兼容                                       | 低  | mode 缺省→light；lit 纯推导；落库键与 tw 结构零改动；classic 全路径保留                                         |
| R9  | `tanweiPickOf` 换批后灯阵复用旧答案键                              | 低  | 换批必换 qid（id 随机抽取），天然全灰；冒烟覆盖两次抽题                                                           |
| R10 | 旧 webview 不支持 WebP/SVG image                            | 低  | PNG-8 优先决策；`<image>` 同时给 `href`+`xlink:href`；冒烟断言双属性                                      |
| R11 | 重基线脚本误伤（照抄 bump131 的自替换无效 bug）                          | 低  | `_bump132.js` 修正替换对（v39131→v39132），T05 验证替换计数>0                                           |

**回归要点（必过）**：`_smoke_all.js` 117 套件全绿（重点 `_smoke_tanwei34.js`、`_smoke_v3917.js` 题库、`_smoke_v3990_ui.js` 字号红线、`_smoke_rand_v3918.js` 抽题不变式）；`_smoke_compliance.js` 152 项；`_v393_guard.js`。

---

## 9. QA 验收清单

**功能**

- [ ] 六区各 6 盏、共 36；随机抽题 10 次映射恒成立（套件自动化）
- [ ] 点档位 N=入库 N；`answers[qid]∈[1,5]` 原始值；`tanweiKey` 键与 tw 结构逐字节同构（对照旧快照）
- [ ] 面板自动滑向区内下一未答题；区满波纹+toast；36/36 自动进结果页，结果页与改版前**像素级同口径**（雷达/总分/校验 flags）
- [ ] 断点续答：杀进程→重进→灯阵/面板位置恢复，toast 显示已亮 N/36；旧 resume 行（无 mode）可恢复
- [ ] classic↔light 双向切换，classic 全流程（prev/next/校验/完成）不受影响
- [ ] 跳过六根 → 直达探微点灯；ROOTSCAN_MODE 完成提示链路不变
- [ ] 换批重测：完成后再次自查灯阵全灰、题面为新一批

**兼容**

- [ ] 320px 宽机型无横向滚动；375px / iPad / 桌面居中布局正常
- [ ] 微信 webview（Android 低版含 `xlink:href` 回退）+ iOS Safari 实机过
- [ ] PNG-8/WebP 决策落地与 `mix-blend-mode` 回退表现

**无障碍**

- [ ] SVG `role="img"` aria-label 动态含 N/36；chips/档位均为 button + aria-label；焦点环可见
- [ ] 全页无可点目标 <44px；`prefers-reduced-motion` 下波纹/呼吸/滑入全停
- [ ] 流金 #C49A4A 仅作图形色，文本对比度全部走既有白字/深底组合（≥4.5:1）

**合规**

- [ ] `_smoke_compliance.js` 152 项全过；新增文案人工复核禁用词/限制词；低分端文案走查（R5）
- [ ] 免责声明与「非医学」口径在面板/入口不缺位

**性能/体积**

- [ ] 产物 ≤1,500,000B（三道闸全过）；资产 ≤88KB；首屏点灯视图 innerHTML 一次成型无重排抖动
- [ ] 动效全 CSS；无 rAF/setInterval；低端机滑动 60fps 抽查

---

## 10-R1（修订说明）

> 用户对 UNCLEAR#1 拍板：**全身图总览 + 点区放大后逐灯点**。本节 §1.2 组件划分、§3 锚点/热区、§5 的 T03/T04、§6 风险、§7 QA 已被 **§11 修订版 R1** 替换；T01（资产管线）、T02（数据层）、暴露性疾病映射、体积三闸、提交链路不变性均不变（仅闸1 阈值由 88KB 下调为 80KB，见 §11.6）。

## 10. Anything UNCLEAR（假设与待确认）

1. **36 节点可点性**（§0.3）：已按几何论证改为「36 视觉灯 + 灯座 chips + 整图热区」。若主理人坚持每题一个可点节点，唯一可行变体是「区聚焦放大二级视图」，层级+1 且老年可用性下降——不建议，请确认。
2. **锚点初值**基于当前基准图人工标定；T01 资产出片后需 10 分钟人工微调回写（已列为验收项）。
3. **视图偏好键**（classic 记忆）默认做，若主理人认为多余可砍（-30 行）。
4. 假设探微入口只有 `startQuiz('tanwei')` 一个代码入口（已全库 grep 证实：L3324/L4451/L5236 三处调用全走它），无遗漏入口。
5. 假设本版不做「结果页点灯回放」（结果页口径冻结），仅作未来 backlog。

## 附：图（另存 mermaid 文件）

- `docs/sequence-diagram-tanwei-light.mermaid` ｜ `docs/class-diagram-tanwei-light.mermaid`
- **R1.2 已同步为双视图版**（总览↔聚焦↔面板↔面包屑/焦点管理；类图含 `TWViewStack`/`TWOverview`/`TWZoneFocus`/`ZOOMBOX`）。

---

# 11. 修订版 R1：全身图总览 + 点区放大后逐灯点（用户拍板）

> 替换 §1.2（组件划分）、§3（锚点与热区）、§5 的 T03/T04、§6（风险）、§7（QA）。未提及部分一律沿用原设计。

## 11.1 修订后的组件划分（新增「视图栈/导航」层）

```
L0 视图栈/导航层（新增）  _twNav*：twView('overview'|'zone') + twZone + twHand
                          面包屑 render、焦点转移表、视图切换过渡、区完成回流
├─ L1 图片资产层   BODYMAP_URI（构建期注入，不变）
├─ L2 图形层（SVG, role="img"）  图像 + 36 灯 + 引线 + 区光晕 + 波纹；全部 pointer-events:none
├─ L3 交互层（HTML <button> 覆盖，新增）  总览=6 枚区标牌；聚焦=6 盏灯按钮（+ 双手左/右 tab）
├─ L4 答题面板（bottom-sheet）  复用 TQ_SCALE/现有题面口径，区内逐灯步进
└─ L5 状态机（quizState 扩展 + 灯态推导 + resume/提交链路）
```

- **仍是 `#quizMain` 内部视图**：两个视图都由单入口 `renderTanweiLight()` 渲染进 `#quizContent`（复用 `quizFill`/`quizCount` 显示 N/36），视图切换只改 `quizState.twView/twZone` 并重渲该子树；**不引入路由、不监听 hashChange、不触碰 `quizStageView` 四态机（entry/detail/sub/report 由 renderQuizSteps≈L7274 + syncQuizStageView≈L7072 管，零改动）**，与 §1.3 接入点表完全一致。
- **图形/交互分离的关键决定**：图形（图+灯+引线+动效）画在 SVG 内并用 `viewBox` 保证缩放不漂移；**所有可点目标改为 HTML `<button>` 覆盖层**，位置由归一化坐标算百分比 `left/top`，容器用 `aspect-ratio:720/1051` 锁定（SVG 与容器完全贴合、无 letterbox → 百分比精确）。收益：热区尺寸由 CSS 直接保证 `min-width/min-height:48px`（不受缩放影响）、焦点/键盘/读屏语义原生可用（避免 SVG 内 `<g role=button>` 在部分读屏上的兼容坑）。

## 11.2 修订 §三：zoomBox 包围盒 + 区热区形制与互不重叠证明

> ⛔ **本节只承载「为什么」，不承载「是什么」。**  
> 历史上本节曾抄写过五份坐标（锚点、聚类中心、zoomBox、标牌矩形、灯半径），它们与最终落码值发生漂移后**没有任何机制能察觉**。故全部删除。
>
> **坐标唯一真源与三件套：**

| 用途        | 文件                                  | 看哪里                                                                      |
| --------- | ----------------------------------- | ------------------------------------------------------------------------ |
| **唯一真源**  | `17-产品更新方案/_锚点标定审计报告_V3.9.132.md`   | §6：`TW_LIGHT_POINTS` 终版 / `TW_LIGHT_BOARDS` 终版 / 终检指标 / 遗留问题裁定           |
| **设计侧校验** | `17-产品更新方案/_tw_final_verify.py`     | 自带 POINTS 表，做候选取值的**寻优与论证**；必须 0 失败、退出码 0；每次运行导出 `_tw_light_points.json` |
| **落码侧校验** | `17-产品更新方案/_tw_anchor_selfcheck.py` | **取证式**：不持证书任何坐标，从 `src/client/app.js` 抓真正在 Ship 的常量再回验资产，专抓漂移。详见 §11.9  |
| **目视验收**  | `17-产品更新方案/_tw_layout_preview.html` | 人眼过一遍的对版面；有数字争议时以脚本为准                                                    |

> **明令：任何人不得在本文档再抄第二份坐标数字。** 需要数字时必须引用上表三者之一。  
> 下方保留的全部内容只有「约束从哪来、为什么这条不能改」的推理，以及不依赖具体取值的**不变量**。

**几何基准（推导式，不是抄数）**：320px 视口、卡片左右 padding 16px → 容器 288px 宽；容器高 = 288×1051/720（CSS 必须写 `aspect-ratio:720/1051`，**绝不要写死 420**，否则聚焦视图有 ≈0.6px letterbox）→ 1 viewBox unit = 0.4px；48px = 120u；52px = 130u。


### (A-0) 锚点校准（➜ 坐标见真源 §6）

- **判墨口径（两档，别混）**：① 灰度 < 200 判墨迹，点位及其 ±1px 邻域必须全命中——这是**能不能落码**的下限；② 灯是**有半径的控件**，故另需「与真实渲染等大的灯体圆盘」对外部背景连通域零溢出——这是**好不好看**的上限。两档的取舍沿革与最终裁定见真源 §6.4/§6.5。
- **历史上抓到过的三类失效**（换图后必须全部重验）：节点落到白底 / 上排灯被斜边削角 / 相邻区节点越过解剖边界。修正结论与最终值均在真源。
- ⛔ **修正动作的唯一发起方**：断言 FAIL 时**由架构侧重发点位表**，工程师不得自行微调坐标——"灯骑轮廓"是肉眼不易发现、功能却完全正常的隐性缺陷，一旦放行无人回头。

### (A-1) `TW_LIGHT_POINTS` —— 36 点位（➜ 坐标见真源 §6.2）

> 从"椭圆环 / 三角簇"改为**逐区定死的显式坐标**：① 解剖贴合度可控；② 排版不再随半径变化；③ 断言可直接逐点比对，不再依赖"同一个公式是否会算出同一个值"。

- **结构**：`{viewKey: {name, short, side?, pts:[[x,y]×n], r, box:[x,y,w,h]}}`；视图 key 共 **7 个**——五个普通区各一个，`hands` 拆为 `hands.L` / `hands.R` 两个**假切片**（二者共享同一个区 key `hands`，不是真区，目的只是让单掌只承载 3 盏）。
- ⛔ **渲染层禁止自行算坐标**——一律走 `_twViewKey` / `_twLampList` 查表（见 §11.3）。「簇半径 + 排列公式」推导**已废止**（含 `_twAnchorOf`）。
- **灯半径分档的道理**：头部空间最紧 → 最小档；掌心更小 → 次小档；躯干/肩背 → 较大档。**这是总览"远看"的星点美学**，逐盏细节在聚焦视图呈现。
- **总览不粘连判据（不变量）**：① 同区最小灯距 ≥ `2r+1`px；② 跨区最小灯距 ≥ `max(r_a,r_b)+2`px。实测值由 `_tw_anchor_selfcheck.py` 打印，不再手抄。

### (A) zoomBox（➜ 坐标见真源 §6.2）

**形制硬约束：归一化 `w == h`（正方形）。** 这段证明务必保留，它是换图重算时第一个会踩的坑：

> 框像素比 = `(w×720)/(h×1051)`，容器比 = `720/1051` —— **两者相等的充要条件就是归一化 w==h**。原表曾用各不相同的宽高比，`preserveAspectRatio` 默认 `xMidYMid meet` 会产生 **letterbox，导致 HTML 覆盖层的百分比定位与 SVG 内部坐标整体错位**。改为正方形后同时得到：① 无 letterbox；② 聚焦视图容器尺寸恒等于总览 → **视图切换零跳动**；③ CSS 只需一个 `aspect-ratio:720/1051`，不必按区动态设置。

**其余约束（不变量）**：① 框完全落在 `[0,1]²` 内；② 本区全部点位落在框内；③ 框的宽度**反过来决定**聚焦视图的缩放倍数（框越窄＝放大越多）→ 直接影响「聚焦最小灯距」，与本节顶部的 52px 判据联动。给某个区调 box 宽度时，必须意识到这是在改它的可点性预算。

- **自洽性**：聚焦视图「48px 热区」与「灯距 ≥52px」天然相容（间距 > 直径，余 4~14px 间隙）。
- **双手区 tab（R16，结构必需）**：两只手掌在图上相距很远，**单框同时放下会导致缩放倍数被拉低、灯距掉到 ≪52px** → 故聚焦视图必须提供**左掌/右掌 tab**（默认进入"未完成的第一只手"），zoomBox 随 tab 切换；单 tab 3 盏灯做完**自动切到另一掌**；成本 ≈20 行。
- 聚焦视图内**其他区灯以 opacity .25 显示**作为上下文（不可点），避免"灯浮在空白"的失重感。
- **聚焦视图灯的视觉尺寸固定**（不随缩放变）：HTML 按钮 `48×48px`、内嵌灯圆直径 ≈32px + 光晕；总览灯见 (A-1)。

### (A-2) 自检清单 —— 已落地为**两道离线闸**（➜ 指标见真源 §6.4）

清单本身不再抄在这里。实际执行者是下面两个脚本，**它们互为补充，不能只跑一个**：

| 闸   | 脚本                                  | 立场                                    | 何时跑                   |
| --- | ----------------------------------- | ------------------------------------- | --------------------- |
| 设计侧 | `17-产品更新方案/_tw_final_verify.py`     | **自带 POINTS 表** → 论证某个候选取值可行          | **动坐标之前**             |
| 落码侧 | `17-产品更新方案/_tw_anchor_selfcheck.py` | **不持证书任何坐标**，从 `app.js` 取证后回验 → 抓落码漂移 | **改完 app.js 之后、提测之前** |

> **这两者的差值正是本项目踩过的坑**：曾出现"总闸脚本已改判某组常量，但 `app.js` 仍 Ship 着旧值"，而当时没有任何一道闸能抓到。`_tw_anchor_selfcheck.py` 就是补上这道闸。

**覆盖的几何断言**（详见 §11.9）：落墨零容差、点位总数与分组、**box 归一化 w==h**、框不越界、点位在框内、聚焦最小灯距 ≥52px、总览同区/跨区不粘连、六枚标牌两两不相交、标牌↔灯群净距 >0、标牌最小边 ≥48px、双手严格镜像、CSS 的 `aspect-ratio` 与 48px 热区交叉校验。

> **换图 / 重跑资产管线后的唯一动作**：重跑上面两道闸；FAIL 时**由架构侧重发点位表**，工程师不得自行微调坐标。

### (B) 总览区热区形制：rounded-rect 标牌 + 引线（➜ 矩形见真源 §6.3）

**为什么不用"覆盖灯群的椭圆"**：头部与眉眼两区灯群中心垂直间距远小于"两枚区热区互不重叠"所需的中心距 —— **数学无解**（这正是原 §0.3 的结论）。故总览改用「半透明 rounded-rect 标牌 + 细引线」：标牌位置脱离解剖点、可自由排布以满足 48px 与互不重叠，引线连回该区灯群中心，灯群仍压在解剖位（`pointer-events:none`，36 盏全可见）。（两区在**聚焦视图**里各自放大到独立 zoomBox，故近距离不影响可点性。）

**形制**：`rect=[x0,y0,x1,y1]` 归一化（左列三枚 / 右列两枚 / hands 居中一枚，见真源）；每枚带区名与「n/6」微标；引线从牌边中点连到该区灯群中心（hands 为**双引线**到左右掌）。

**互不重叠 + ≥48px 的判据（这些都是不变量，与具体取值无关）**

1. **尺寸**：标牌 `min-width/min-height` 由 CSS 硬保证 ≥48px，**随缩放不缩水**（实测最小边由 `_tw_anchor_selfcheck.py` 打印）。
2. **同列相邻**：相邻标牌中心距 > 牌高 → 纵向不重叠。
3. **跨列**：左右列水平中心距 ≫ 标牌宽 → 横向不重叠。
4. **标牌 vs 36 灯**：所有灯心到任一牌矩形的**净距 > 0**，一盏都不能被遮；脚本会打印最紧的一对供肉眼复核。> 历史注记：早期较宽的标牌会与掌灯"擦边"（净距不到 1px），故后来**收窄并把左右列再向外推**——调牌宽/位置时记得这条。
5. **引线零交叉**：左列牌右边界 < 右列牌左边界；同列两牌 y 区间不交；hands 双引线（向左下 / 右下）全程位于 abdomen 引线（水平向左）**上方**。
6. 上述全部已进 `_tw_anchor_selfcheck.py`，人工不必再算。

## 11.3 重写 T03（渲染层：双视图 + 导航 + 焦点）

**实际落码清单：46 个**（`_tw*` 前缀 45 个 + `renderTanweiLight`）

> ✅ 逐个在 `src/client/app.js` 上核实：**全部存在且唯一定义**（对每个函数核 `grep -c "^\s*function NAME(" == 1`）。  
> ⚠️ 曾有一版清单只列了 35 个，**漏了 11 个**：`_twBackOverview` / `_twLampPos` / `_twNrm2Pct` / `_twPanelHtml` / `_twBoardOf` / `_twNameOf` / `_twQById` / `_twNextZone` / `_twHandDone` / `_twReduced` / `_twSvg`。  
> 漏的原因大概率是这些函数在源码里**带前导缩进**，用锚定的 `^function` 会漏掉。故本节一律用**允许前导空白**的 `^\s*function NAME(` 抽取，这才是可靠口径。  
> ⛔ 真正的废弃对象只有 `TW_LIGHT_ZONES` / `TW_ZOOM_BOX` / `_twAnchorOf` 三个（见 §3.2），**函数层面没有废弃项**。

**常量（6 个）**

| 常量                | 职责                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `TW_ZONE_OF_L3`   | 20 项 l3→区；`家族位置确认` 显式置 `null`，交给 `_twZoneOf` 的 hands 特判                                                     |
| `TW_ZONE_OF_IX`   | 6 项指数→区兜底（harmony/insight/influence/vitality/growth/abundance）                                              |
| `TW_ZONE_ORDER`   | 六区顺序，驱动区进度、波纹、"下一个未完成区"                                                                                     |
| `TW_LIGHT_POINTS` | **7 个视图 key** 的点位表（五个普通区 + `hands.L`/`hands.R` 两个假切片，各 3 点）。**坐标见真源，本文档不抄**                                 |
| `TW_LIGHT_BOARDS` | 总览 6 枚标牌 `{k,name,rect:[x0,y0,x1,y1],leader:[x,y]}`，即 **`TW_LIGHT_BOARDS`**。⚠️ hands **一枚牌要画两条引线**（分别到左/右掌） |
| `TW_MERIDIAN`     | 6 段装饰性脉络 SVG path，补下肢无灯的观感空档（见 §11.10）                                                                      |

**数据层（T02）— 6 个**

| 函数                     | 职责                                                                         |
| ---------------------- | -------------------------------------------------------------------------- |
| `_twZoneOf(q)`         | 题→区 key。⚠️ `家族位置确认` 特判**必须先于** IX 兜底，否则被 `abundance→abdomen` 吃掉            |
| `_twViewKey(zk,side)`  | 区 key + side → **视图 key**（普通区原样返回；`hands` 落到 `hands.L` / `hands.R`）        |
| `_twLampList(zk,side)` | 视图 key → 点位数组。**渲染层禁止自行算坐标，一律查表**                                          |
| `_twCurList()`         | 当前施测 list（`type==='tanwei' && list.length===36`），退化到 `TANWEI_CORE`         |
| `_twZoneQIds(zk,side)` | 区→题 id 数组；`hands` 按 side 切前 3 / 后 3。**返回下标与 `pts` 严格一一对应（第 i 盏灯 = 第 i 题）** |
| `_twNormScore(q,v)`    | 归一化计分**唯一收口点**。core 池无反向题故恒等返回 v；将来抽到反向题只改这一处                              |

> ⛔ **`_twZoneQIds` 必须走 `_twCurList()`，不得硬取 `TANWEI_CORE`**。  
> 因为 `tanweiPickOf()` 会按 l3 **保持题数做随机抽题**并按成员持久化，实际题面可能不是 `TANWEI_CORE`；而灯位序与 `_twZoneQIds` 返回序一一对齐 —— 硬取 CORE 会导致**写回的 `answers` 键与本轮题面不一致**（点了第 3 盏却存了另一道题）。不崩、不报错，只会静默串号。完整说明见 §3.4。

**渲染层（T03）— 32 个**

| 函数                         | 职责                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `renderTanweiLight()`      | **单入口**：按 `twView` 分派；复用 quizFill/quizCount（N/36）；渲染面包屑与 `aria-live` 状态条                     |
| `_twAns()`                 | 取 `quizState.answers`（空对象兜底）                                                                 |
| `_twCore()`                | 取 `TANWEI_CORE`（会话外/预览语境用）                                                                   |
| `_twDoneN()`               | 全局已答数 N（36 盏的总计数）                                                                            |
| `_twZoneIds(zk)`           | 本区题 id；`hands` 按 `quizState.twHand` 取当前掌的 3 道                                                |
| `_twZoneDone(zk)`          | 本区已答数 M                                                                                      |
| `_twZoneTotal(zk)`         | 本区题数（由 `_twZoneQIds` 推出，**从不写死 6**）                                                          |
| `_twHandDone(sd)`          | 单掌已答数（hands 专用于 L/R tab 上的「n/3」微标）                                                           |
| `_twBoardOf(zk)`           | 区→标牌对象（查 `TW_LIGHT_BOARDS`）                                                                  |
| `_twNameOf(zk)`            | 区→区名（面包屑/标题复用，避免其他地方再抄一份名字）                                                                  |
| `_twQById(id)`             | id→题对象（面板题面渲染用）                                                                              |
| `_twNextZone()`            | 按 `TW_ZONE_ORDER` 求**第一个未完成区**（"下一个未完成区"播报与回流都走它）                                            |
| `_twReduced()`             | `prefers-reduced-motion` 探测，供所有延时/动效分支统一取用                                                   |
| `_twNrm2Pct(x,y,box)`      | **归一化→容器百分比**的唯一换算（总览传全图框、聚焦传 zoomBox）                                                       |
| `_twLampPos(vk,i)`         | 视图 key + 灯下标 → `left/top` 百分比（内部走 `_twNrm2Pct`）                                              |
| `_twSvg(vb,zoneDim,label)` | 生成 SVG 外壳：`role="img"` + 动态 `aria-label` + viewBox（总览/聚焦共用一套写法）                              |
| `_twMapOverview()`         | 总览：SVG（图 + 36 灯 + 6 条引线 + 脉络）+ 6 枚 HTML 标牌（含「n/6」微标）+ 首次引导提示                                 |
| `_twZoneView(zk)`          | 聚焦：SVG viewBox = zoomBox（他区灯 `.twl-dot-dim` 透明）+ 本区 HTML 灯按钮（hands 带 L/R tab，单 tab 3 盏）+ 区进度 |
| `_twPanelHtml(zk)`         | 答题面板 HTML（复用 TQ_SCALE 与现有 tanwei 题面口径）                                                       |
| `_twFocusAfter(kind,zk)`   | 焦点转移表执行者（见下）                                                                                 |
| `_twZoneTap(zk)`           | 进入区视图；写入 `twZone` 并重渲                                                                        |
| `_twBackOverview(zk)`      | 返回总览：清 `twZone`/`_twOpenLamp`/`_twRippling`，并登记回焦区 `zk`                                      |
| `_twHandTab(sd)`           | 仅 hands：左/右掌切换（重置 `_twOpenLamp`）                                                             |
| `_twLampTap(i)`            | 打开第 i 盏的答题面板（`_twOpenLamp=i`）                                                                |
| `_twClosePanel()`          | 关闭面板（`_twOpenLamp=-1`）                                                                       |
| `_twCrumbHtml(zk)`         | 面包屑 `<nav aria-label="点灯导航">全身图 › 头部·意</nav>`（`aria-current`）                                |
| `_twLiveTxt(zk)`           | `aria-live="polite"` 播报文案「已点亮 N/36 · 本区 M/6」                                                 |
| `_twGuideKey()`            | 首次引导的 localStorage 键（按成员隔离）                                                                  |
| `_twGuideSeen()`           | 引导是否已看过                                                                                      |
| `_twGuideHide()`           | 记住"不再显示"                                                                                     |
| `_twEnterLight()`          | classic → light 的统一入口（含 `twView='overview'` 重置）                                              |
| `_twLightPick(id,v)`       | 选档写 answers（经 `_twNormScore`），区内自动滑向下一未亮灯                                                    |

**兼容降级（T04）— 8 个**

| 函数                     | 职责                                             |
| ---------------------- | ---------------------------------------------- |
| `_twCanLight()`        | 本会话能否进入点灯视图（资产/条件齐备判定）                         |
| `_twModeKey()`         | 视图偏好 localStorage 键（按成员隔离）                     |
| `_twModePref()`        | 读偏好（缺省 light，回落 classic 兼容旧用户）                 |
| `_twModeSet(m)`        | 写偏好                                            |
| `_twLandZone()`        | 断点续答落点推导：**第一个未完成区**（全部完成则回总览）                 |
| `_twSwitchToClassic()` | light→classic：把 `current` 设为「当前区首未答题的 flat 下标」 |
| `_twSwitchToLight()`   | classic→light：**一律回总览**（不还原二级视图，避免用户在错误的区迷路）   |
| `_twBackToLightHtml()` | classic 页上的"返回点灯"入口 HTML                       |

**焦点转移表（无障碍硬要求）**

| 场景                         | 焦点落点                                         |
| -------------------------- | -------------------------------------------- |
| 进入区视图 `_twZoneTap`         | 该区**首盏未亮灯**按钮；全亮则首盏                          |
| 返回总览 `_twBackOverview(zk)` | 刚离开区的**标牌**                                  |
| 区完成自动回总览                   | **下一个未完成区**标牌；全部完成则首区标牌                      |
| 换成员 / 重进 / classic→light   | 强制 `twView='overview'`，焦点到首枚标牌，`scrollTop=0` |
| 面板打开/关闭                    | 面板首元素 / 触发它的灯按钮                              |

**styles.css 插入窗口（不变）**：全部 `.twl-*` 只插在 `L670 :root{--color-brand:#35B8A6}` 之后、`L672 T-A3 注释`之前（含 `aspect-ratio`、标牌、灯按钮、面包屑、毛玻璃）；此窗口之后**零新增 font-size**，新 JS 模板串**零 inline font-size**（保 fs 计数 0 漂移）。

**动效清单（已按实际落码校正 —— 只有 4 个 keyframes）**

| keyframes     | 用在哪            | 时长    | 效果                                      |
| ------------- | -------------- | ----- | --------------------------------------- |
| `twl-on`      | `.twl-lamp-on` | .3s   | 灯点亮的淡入（opacity .4→1）                    |
| `twl-up`      | `.twl-sheet`   | .18s  | 答题面板滑入（translateY 12px→0 + 淡入）          |
| `twl-ripple`  | `.twl-ripple`  | 1.2s  | 区完成波纹（scale .6→1.35 同时淡出，`forwards`）    |
| `twl-breathe` | `.twl-next`    | 2s 循环 | 下一个未完成区标牌的阴影呼吸（`--sh-1` ↔ `--sh-brand`） |

> ⚠️ 早期草稿写到的 `twl-view-in/out`（视图切换）与 `twl-step-slide`（面板内切题）**没有实现**：视图切换是整棵子树重渲，没有跨视图动画；面板内切题也没有滑动。**这条主动记下来**——不动画是对老年用户的克制（少一次位移＝少一次眩晕风险），不是遗漏；将来要加必须先过 `prefers-reduced-motion`。  
> **降级**：`@media(prefers-reduced-motion:reduce){.twl-lamp-on,.twl-sheet,.twl-ripple,.twl-next{animation:none}.twl-ripple{display:none}}` —— 前三者停动画但仍保留静态态，波纹则**整体消失**（它只有在运动时才表达"这一区刚完成"）。自动返回延时同步 1.2s→0。  
> **不动画 viewBox / SVG 属性**（避免任何 JS 逐帧）。

**行/量估算**：app.js +≈830 行（原 420 → 新增聚焦视图≈155、导航与焦点≈120、标牌/引线≈90、过渡与引导≈45）；styles.css +≈220 行（原 175）。

## 11.4 修订 T04（classic↔light 语义 + 断点续答落点）

- **断点续答恢复到「当前未完成的第一个区的聚焦视图」**（采纳建议）。理由：① 与"自动滑向下一未点亮节点"同语义，0 点击续答；② 中途退出者多为"被打断"，最低摩擦路径优先；③ 退路已内建——面包屑首段「全身图」可点回总览。例外：36 题全答（未提交）→ 回总览并提示；旧 resume 行**无 mode 字段** → `mode='light'`、`twView` 由 lit 推导（**断言不崩**）；`twZone` 缺省由「第一未满区」推导。
- **classic↔light 切换语义**：light→classic：把 `current` 设为「当前区首未答题的 flat 下标」（原设计保留）；**classic→light：一律回总览**（不还原二级视图），理由：两视图模型维度不同（线性 vs 区域），强行把 classic 的 current 映射进某区聚焦视图会让用户在错误的区里迷路；进度由 answers 完整保留，零数据损失。切换入口**总览顶部 + 面包屑右侧各一处**（避免用户"困在"二级视图）。

## 11.5 区完成回流的建议（用户问项）

**建议：停留 1.2s 展示波纹 +「本区已点亮 6/6」，随后自动返回总览**。理由：① 总览是"进度主场"，每次回流都让用户看到整体 36 盏与下一区，老年用户不易迷路；② 自动返回省一次点击，与 PRD「自动滑向下一未点亮节点」在区级层面一致；③ 兜底：波纹期间同时显示「返回全身图」按钮（1.2s 内可点，点了即取消自动返回），兼顾想细看的用户。**最后一区 36/36 → 总览全亮波纹 1.5s → 自动 `finishQuiz()`**（仪式感 + 让用户看到全亮成就；reduced-motion 下跳过动画直接进结果页）。

## 11.6 新增/更新风险与体积预算

| #   | 风险                                | 等级 | 缓解                                                                                                                                                                                                         |
| --- | --------------------------------- | -- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R12 | **视图跳转认知负担（老年可用性）**               | 高  | 总览首屏一次性引导语「点身上任一区，放大后逐盏点亮」（可关闭、localStorage 记忆）；面包屑常显；返回按钮 ≥48px；区完成自动回总览；每枚标牌带「n/6」；区名 2 字+单字义（意/观/气/本/势/予）                                                                                               |
| R13 | **焦点管理与读屏连贯性**                    | 高  | §11.3 焦点转移表 5 条全覆盖；`aria-live="polite"` 播报「已点亮 N/36 · 本区 M/6」；面包屑 `nav+aria-current`；交互元素一律真 `<button>`（SVG 仅 `role="img"`）；冒烟断言焦点落点                                                                       |
| R14 | **视图切换动画性能**                      | 中  | 只动 opacity/transform（合成层），不动画 viewBox/SVG 属性；动画 ≤200ms；`animationend` 清理；reduced-motion 全停                                                                                                                 |
| R15 | **返回时 remembered position**       | 中  | 换成员/重进 → 强制总览 + scrollTop=0；区完成返回 → 该区标牌 `scrollIntoView({block:'center'})`（reduced-motion 下 `behavior:'auto'`）；不记忆上一视图内部滚动                                                                                |
| R16 | **双手区左右 tab 的额外层级（R1.2 升级为结构必需）** | 中  | 掌心实心区仅 ≈15×24px，放不下 6 盏不相切灯 → **6 题前 3 归左掌、后 3 归右掌**；默认进入"未完成的第一只手"，一侧 3 盏做完自动切另一侧；tab 为 2 枚 ≥48px 文字按钮；冒烟覆盖 L/R 各 3 盏与 6/6 回流                                                                             |
| R17 | **换图 / 重跑资产管线 → 36 点位整体失效（灯骑轮廓）** | 高  | 人形姿势一变，(A-1) 点位即可能落到白底或被斜边削角（本次实测已抓到 3 处：双掌落白底、肩部上排削角、眉眼落到下颌）。**缓解**：T05 落墨断言（36 点圆盘落墨率 =1.000）进门禁；任何换图/改 crop/改宽档后**必须**重跑该断言；FAIL 时由架构重发点位表，工程师不得自行微调坐标                                                  |
| R18 | **掌部 r=2px / 头部 r=2.5px 的小灯可见度**  | 中  | 这是"掌心仅 15px 宽"硬约束下的唯一解。视觉评审若嫌暗/小，**备选**：掌心改为「1 枚聚合光点 r=4px + 环形进度 n/3」（总览可见灯 36→30），需产品拍板；不做则按现方案出片，先上真机看                                                                                                  |
| R3' | **体积预算（更新，按实测值）**                 | 高  | 实测资产 **64,454B**（720 档第一档即达标，优于 80KB 阈值）→ base64 **85,962 字符**；产物 ≈1,359,986 + 85,962 + JS/CSS ≈ **1,471,700B，余量 ≈28.3KB ✓**（远好于 R1.1 估的 7.7KB）。**闸1 阈值维持 80KB 不变**，680/640 降档作为兜底暂不启用；若后续新增代码吃掉 >20KB 再启用 |


## 11.7 更新后的任务依赖、工时与并行结论

| 任务     | 变化                                                                                          | 预估                                         |
| ------ | ------------------------------------------------------------------------------------------- | ------------------------------------------ |
| T01    | **闸1 阈值 88KB→80KB**（其余不变；偷豆码实施中，已单独同步）                                                      | 不变                                         |
| T02    | 不变，另需新增 3 个状态字段（`twView/twZone/twHand`，会话内不持久化）与 `TW_LIGHT_POINTS`（36 点位定稿，含 r 与 zoomBox）常量 | +35 行                                      |
| T03    | 重写为双视图（§11.3）                                                                               | +≈410 行（JS 830 / CSS 220）                  |
| T04    | 二级视图下的切换语义与续答落点（§11.4）                                                                      | +≈60 行                                     |
| T05    | 跨视图冒烟（§11.8）+ 体积/重基线                                                                        | +≈50 行                                     |
| **合计** | 净增 ≈+265 行（原方案基础上）                                                                          | **≈+2 天**（1.5 天编码 + 0.5 天联调/无障碍走查），与用户预期一致 |

**并行结论（变更）**：原「T03 ∥ T04」**降级为「契约先行 + 尾段并行」**——T04 的续答落点与 classic↔light 语义直接依赖 T03 的 `twView/twZone/twHand` 字段与 `_twZoneTap/_twBackOverview` 签名，耦合变强。**可行安排**：T03 先落地"状态字段 + 函数签名 + 总览视图"（约 60% 工作量）→ T04 即可并行启动；T03 尾段（聚焦视图/焦点/动效）与 T04 并行推进，整体比串行快 ≈0.5 天。T01 与 T02/T03 代码部分仍可并行。

## 11.8 QA 新增：跨视图回归用例（追加到 §7）

1. 总览→头区→点第 2 盏→面板→选 4 档→灯亮→自动滑向第 3 盏（区内未亮）→6/6→波纹+「6/6」提示→1.2s 自动回总览→焦点落在下一未完成区标牌
2. 面包屑「全身图」可点返回；返回后焦点落在刚离开的区标牌
3. 再进同一区：已亮灯保持流金、档位回填、可改分且 answers 覆盖
4. Tab 焦点顺序：总览=标牌 1-6；区视图=面包屑返回→6 盏灯→面板档位；**无焦点陷阱、无 SVG 内不可达控件**
5. `prefers-reduced-motion`：波纹/呼吸/滑入/视图过渡全停，自动返回延时=0，链路功能不变
6. 老年首次引导：总览首屏提示语存在、可关闭、关闭后不再出现（localStorage）
7. 断点续答：杀进程→重进→落在**第一未完成区聚焦视图**；旧 fixture（无 mode 字段）不崩且进度正确
8. classic↔light 往返：light 聚焦态→classic→回 light 落在**总览**，进度零丢失
9. 双手区：L/R tab **各 3 盏**可达，一侧做完自动切另一侧，6/6 后回总览，标牌显示 6/6
10. 320px 屏实测（DOM 断言）：6 枚区标牌最小边 ≥48px、两两矩形不相交、36 盏灯与标牌净距 ≥2px；聚焦视图灯两两中心距 ≥52px
11. 换成员 → 强制回总览、灯阵按新成员 answers 重绘、scrollTop=0
12. 36/36 → 全亮波纹 1.5s → 自动进结果页，结果页口径与改版前一致
13. 体积三闸全过（资产 ≤80KB、产物 ≤1,500,000B、dataURI 长度区间）
14. **落墨断言（新增，离线脚本进冒烟）**：36 点位逐个取"渲染半径对应的资产像素圆盘"，落墨率必须 = 1.000；任一 <1 即 FAIL（防"灯骑轮廓"回归）
15. **换图/改资产回归（新增）**：改动 `cropRect` 或出图宽档后，重跑 14 + 断言 `meta.json.out === [720,1051]`、`viewBox === "0 0 720 1051"`；坐标契约一变，(A-1) 全部点位作废并重发
16. **跑 `_tw_anchor_selfcheck.py`（新增，替代手工核对）**：改完 `app.js` 里的坐标/标牌/`box` 后必须跑，`✅ N/N` + 退出码 0 才算完；FAIL 明细会指出是哪一盏灯、哪一个框坏掉。详见 §11.9。

---

## 11.9 坐标真源与两道离线闸（**改坐标前必读**）

**唯一的坐标真源**是 `17-产品更新方案/_锚点标定审计报告_V3.9.132.md` §6。本文档刻意不再抄写任何坐标。

| 闸   | 脚本                                  | 持不持坐标            | 干什么                                                                                | 什么时候跑                 |
| --- | ----------------------------------- | ---------------- | ---------------------------------------------------------------------------------- | --------------------- |
| 设计侧 | `17-产品更新方案/_tw_final_verify.py`     | **自己带一份 POINTS** | 在真源资产上**寻优 / 论证候选值可行**；导出 `_tw_light_points.json`                                  | **决定改坐标之前**           |
| 落码侧 | `17-产品更新方案/_tw_anchor_selfcheck.py` | **完全不带坐标**       | 用正则从 `src/client/app.js` 抓出 `TW_LIGHT_POINTS` / `TW_LIGHT_BOARDS`，再回验资产与 CSS 的几何契约 | **改完 app.js 之后、提测之前** |

**为什么两道都要有。** 只留设计侧那道是不够的：`_tw_final_verify.py` 验的是"它自己写进去的那份常量"，**验不到 `app.js` 里真正 Ship 出去的是什么**。本项目已经真实踩过一次——总闸脚本里的掌心取值与 `app.js` 里的取值不一致，而当时没有任何一道闸报警。`_tw_anchor_selfcheck.py` 就是为这个缝补的：它**取证式**地读产物，因此你改了 `app.js` 它就一定会变。

> **一句话纪律：动坐标的顺序是 —— 先 `final_verify`（论证），改完 `app.js` 后必须 `anchor_selfcheck`（取证）。反过来跑等于没跑。**

**`_tw_anchor_selfcheck.py` 的取证方式**

- 数据源优先 `src/client/app.js`，缺失时回落到 `fhes-workspace.html`；**不 eval JS**，用正则抓块 + 括号配平，并专门处理带引号的 key（`'hands.L'`）。
- 人形资产按 `body-map.meta.json` 的 `file/ext/mime/out` 定位；PNG 用 Python 标准库 `zlib`+`struct` **手写解码**（IHDR/PLTE/IDAT/五种行滤镜），**零第三方依赖** —— 这是刻意的：这台机器上有 Pillow，但换台机器不一定有，而这道闸必须随处能跑。
- 判墨：灰度 < 200 判墨迹，点位及其 ±1px 邻域必须全命中。

**断言覆盖**：点位总数 36；七组视图 key 齐全且无多余；五普通区各 6 点、双掌各 3 点；七个 `box` 归一化 `w==h` 且不越界且包住本区点位；±1px 零容差 36 点全落墨；聚焦最小灯距 ≥52px；总览同区 / 跨区不粘连；六枚标牌 k 覆盖六区且无重复、最小边 ≥48px、两两不相交、↔灯群净距 >0；**双手严格镜像**（`x→1-x, y` 同）；`styles.css` 里 `.twl-stage` 的 `aspect-ratio:720/1051` 与 `.twl-lamp` 的 48px 热区**交叉校验**（防 JS/CSS 两侧几何分叉）。

> 💡 有一类 bug 值得单独提：两侧各自排序后配对是**反序**的（`sorted(L)` 要配 `sorted(R, reverse)`）。第一版脚本正是这样把"数据其实严格镜像"误报成了 FAIL。写这类断言时务必注意。

**当前自跑结果**：`✅ 73/73 全部通过`，退出码 0（另有 1 条 WARN 与 1 条 INFO，均为已上线版本的历史遗留，见 §11.11）。

## 11.10 装饰性视觉：六区色调表 + 下肢脉络

### 11.10.1 六区装饰色调表（⛔ **只用于灯 / 光晕 / 脉络，严禁用于文字**）

**硬约束（写表之前先立规矩）**

1. **R6 冻结色板不得原地改**，只能**后置同选择器覆盖**：`--primary:#1F7A5C`、`--red:#E8892B`、`#tab-quiz{--primary:#35B8A6}`、`.side-f{…#94a3b8}`、`--pri:var(--color-brand-deep)` 均不可编辑。
2. **六色取值全部来自既有色阶**（`green-*`/`amber-*`/`--jin-d`/`--color-success`），**零新增 hex**，只是新增一层语义令牌 `--tw-hue-*`。这样既不违反 R6，也不会引入未经 AA 实测的色值。
3. **对比度铁律**：舞台背景是 `--color-brand-weak` = `green-100 #E8F7F4`（浅）。装饰图形属 UI graphics，门槛 3:1；**文字才要 4.5:1，而本表六色一律不得用于文字**。
4. **沟通给 Ryan 的既有结论（已复核，数字一致）**：深松底 `#165641` 上 `#94a3b8` = 3.35、`--jin #C49A4A` = 3.30，**均不达 AA**；文字侧只能用 `--side-text #C3D4CB`(5.57) / `--side-text-mute #B4C7BC`(4.85) / `--jin-lite #E4CE9A`(5.57) / `--side-text-on #F6F2E9`(7.70)。**金 / 橙只做装饰。**
5. 现有 `.twl-*` 位于 `src/client/styles.css` L678–713，**改动前先读它**，保持同风格（后置覆盖而非原地编辑）。
6. **偏差备案（队长已批准，2026-10-01）**：此处**故意不走** `--color-brand-*` 等八个语义出口，原因是其中 `--color-brand` = `#35B8A6` 在舞台底 `#E8F7F4` 上的对比度仅 **2.22 < WCAG 1.4.11 非文本对比 3:1**，不足以同时供给六个区。故改用既有色阶 (`green-*` / `amber-*` / `--jin-d`) 并在其上新增一层 `--tw-hue-*` 语义令牌。**R6 冻结变量未被触碰，文字仍走高对比令牌。** ⚠️ 后续若调舞台底色或替换这六色，**必须重测对比度与相邻区色差**，不得凭直觉改——否则会退化成审计会挑得出的问题。

| 区        | 区名   | 新增语义令牌              | 取自既有色阶        | hex       | 舞台底对比  | 白底对比 | 白字可用      |
| -------- | ---- | ------------------- | ------------- | --------- | ------ | ---- | --------- |
| head     | 头部·意 | `--tw-hue-head`     | `--green-800` | `#165641` | 7.80 ✓ | 8.60 | ✓         |
| brow     | 眉眼·观 | `--tw-hue-brow`     | `--green-500` | `#279C8C` | 3.06 ✓ | 3.38 | ✗ 圆内不可写白字 |
| shoulder | 肩背·势 | `--tw-hue-shoulder` | `--green-700` | `#1B7A6C` | 4.71 ✓ | 5.19 | ✓         |
| chest    | 胸腔·气 | `--tw-hue-chest`    | `--amber-700` | `#C2410C` | 4.70 ✓ | 5.18 | ✓         |
| abdomen  | 腹部·本 | `--tw-hue-abdomen`  | `--jin-d`     | `#8A6414` | 4.87 ✓ | 5.37 | ✓         |
| hands    | 双手·予 | `--tw-hue-hands`    | `--green-600` | `#1F7A5C` | 4.76 ✓ | 5.25 | ✓         |

**四列要素怎么用**

| 要素          | 取值                                                | 说明                                                                                          |
| ----------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **灯色（未点亮）** | 描边 `var(--color-brand-strong)` + 白填充              | 六区统一 —— 未点亮是**状态**，必须全区一致可读，不能按区变色                                                          |
| **已点亮态**    | 填充 `var(--tw-hue-<zone>)`                         | 六区各自色彩在此释放。**brow 因对比度仅 3.06，圆内不可写白字**，与其它区不一致，故 brow 建议沿用 `--color-brand-deep` 白字方案或干脆不写数字 |
| **光晕**      | 该区 hue 的淡化（建议 12%–20% 不透明度，或 `stroke-width` 加粗一圈） | 总览"星点美学"的主承载；**只做氛围，不承载任何信息**                                                               |
| **脉络增亮档**   | `opacity = 0.14 + 0.14 ×(本区已完成数 / 本区总数)`          | 见 11.10.2 —— 这是唯一与进度挂钩的色彩用法                                                                 |

**关于能否只用颜色区分六区（无障碍裁决）**

- 空间相邻对的最小色差：`head↔brow` ΔRGB 104、`shoulder↔chest` 200.9、`chest↔abdomen` 66.5、`abdomen↔hands` 130.8 —— **全部 ≥60，容易区分**。
- 全 15 对中最紧的是 `shoulder↔hands` ΔRGB 16.5。**这一对在图上相距最远（肩背 vs 手掌），且各自有区名文字与解剖位置双重标注，故不违反 WCAG 1.4.1**（不得**仅**以颜色传达信息）。
- ⛔ 反过来正是因为这条：**任何区都不能只靠颜色标识**，区名文字 / 面包屑 / `aria-label` 必须同时在场。

### 11.10.2 `TW_MERIDIAN` 下肢脉络（补下肢无灯的观感空档）

人形脚部是无灯的，若完全留白会显得"图没画完"。故加 6 段纵向短线做脉络装饰，同时**免费承担区级进度指示**。

```js
var TW_MERIDIAN=['M300 700 L296 1000','M320 700 L318 1000','M340 700 L344 1000',
                 'M380 700 L376 1000','M400 700 L402 1000','M420 700 L424 1000'];
```

| # | path                 | 腿    | 对应区（`TW_ZONE_ORDER[m]`，**下标一一对应**） |
| - | -------------------- | ---- | ---------------------------------- |
| 0 | `M300 700 L296 1000` | 左腿外侧 | head 头部·意                          |
| 1 | `M320 700 L318 1000` | 左腿中  | brow 眉眼·观                          |
| 2 | `M340 700 L344 1000` | 左腿内侧 | shoulder 肩背·势                      |
| 3 | `M380 700 L376 1000` | 右腿内侧 | chest 胸腔·气                         |
| 4 | `M400 700 L402 1000` | 右腿中  | abdomen 腹部·本                       |
| 5 | `M420 700 L424 1000` | 右腿外侧 | hands 双手·予                         |

**几何**（坐标均为 asset 像素，viewBox `0 0 720 1051`）：起点 `y=700`（髋带上沿）、止点 `y=1000`（接近脚踝；本图经 `crop(0,0,1024,1495)` 去水印后高度为 1051，故 1000 仍在画内且留有 51px 余量）。六段的 x 全部落在 296..424 之间，即两腿并拢后的纵向投影范围内；左右各 3 段、相邻间距约 20u，看上去是一组近乎平行、略向外张开的细线。

**增亮规则**（`_twMapOverview` 内联计算，≤10 行）：

```js
for(var m=0;m<TW_MERIDIAN.length;m++){
  var mz=TW_ZONE_ORDER[m];
  s+='<path class="twl-mer" d="'+TW_MERIDIAN[m]+'" style="opacity:'
     +(0.14+0.14*(_twZoneDone(mz)/Math.max(1,_twZoneTotal(mz)))).toFixed(2)+'"/>';
}
```

- **常显底噪 0.14**，每完成一区，该区段 `+0.14` 递增一档，全六区完成达到 `0.28`。
- `Math.max(1, total)` 防止本区题数为 0 时出现除零 NaN（否则 `opacity:NaN` 会被浏览器丢弃 → 整条脉络消失）。
- 样式在 `.twl-mer{stroke:var(--color-brand);stroke-width:6;stroke-linecap:round}`，现版本用统一的品牌色；若要按区上色，把 stroke 换成对应的 `var(--tw-hue-<zone>)` 即可（保持 opacity 算法不变）。
- **纯粹的装饰**：`pointer-events:none`（随 SVG 整体），不进 Tab 序列，`aria-label` 不提及。进度有标牌的「n/6」与 aria-live 播报负责，不依赖脉络。

---

## 11.11 遗留事项（需裁定，不影响上线版本使用）

| #  | 事项                                                                                                                                                                     | 状态                                      | 影响 |
| -- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -- |
| D1 | ~~`_tw_final_verify.py` 内的掌心常量与 Ship 的 `app.js` 取值不一致~~ —— **01:28 复测已一致**：`_tw_anchor_selfcheck.py` 的 `[7]` 段输出「落码掌心与总闸常量一致」（数值见脚本实时输出，此处不复读——遵守 §11.2 的「不抄第二份坐标」禁令）。 | **已消解**（保留行以便回溯；若后续再漂移，本行立刻由「一致」转 FAIL） | 无  |
| D2 | ~~掌心灯体越出人形轮廓~~ —— **01:28 复测 [1b] 段「聚焦视图最大溢出 = 0 px」，总览/聚焦双口径均零溢出**。                                                                                                   | **已消解**（判定以脚本实测为准，不再以早前的目视截图为准）         | 无  |
| D3 | 已发布产物按约束保持不动；上述两项若决定修改，需走一次完整发布流程。                                                                                                                                     | 待排期                                     | —  |

---

## 11.12 区级 vs 掌级计数契约（⛔ 改任何按灯/计分相关代码前必读）

双手区是唯一「一个区 = 两个视图切片（`hands.L` / `hands.R`）」的特例，因此**所有计数函数都必须先分清是区级还是掌级**。混用不会报错、不会崩，只会**静默吞题**——这是本节存在的全部理由。

### 11.12.1 两级口径的定义（V3.9.132 定稿，队长裁定 hands 不改）

> **引用方式约定**：**语义与真伪一律以函数签名为准；md5 与行号都只是「某次核验时的注记」，会随 src 改动而过期。**  
> 下表数值对应**最近一次核验**快照：`app.js` md5 `<TOKEN_REDACTED>`（**1 245 938 B，2026-10-01 02:22:47**）。  
> 历史快照沿革（同一批语义，只是行号平移，可作为「为什么不能直接引行号」的证据）：  
> `3d784741…`（1 244 847 B，01:47:38）→ `aff8b1c8…`（1 245 362 B，02:16:31）→ `816a38b2…`（1 245 938 B，02:22:47）。  
> **每次核验请把 md5 更新到本节，并同步下表行号。** 一键复算：
>
> ```bash
> md5sum src/client/app.js
> python - <<'PY'
> import io,re
> L=io.open(r'src/client/app.js',encoding='utf-8').read().split('\n')
> for n in ['_twZoneQIds','_twZoneIds','_twZoneDone','_twZoneTotal','_twHandDone']:
>     print(n,[i+1 for i,l in enumerate(L) if re.match(r'^\s*function '+n+r'\s*\(',l)])
> PY
> ```

| API                           | 定义位置（当前快照行号） | 粒度                | hands 区返回值                                            | 用途                         |
| ----------------------------- | ------------ | ----------------- | ----------------------------------------------------- | -------------------------- |
| `_twZoneQIds(zk)` **不传 side** | L6673        | **区级**            | **全 6 题**                                             | 区总量 / 区已答数（总览进度的唯一来源）      |
| `_twZoneQIds('hands', side)`  | L6673        | **掌级**            | `side==='R'` → `slice(3,6)`；否则 `slice(0,3)` → 3 题     | 掌级切片的底层实现                  |
| `_twZoneIds(zk)`              | L6706        | **掌级（仅 hands 时）** | `_twZoneQIds('hands', quizState.twHand\|\|'L')` → 3 题 | 聚焦视图当前掌的题序（与 `pts` 下标一一对应） |
| `_twZoneTotal(zk)`            | L6708        | **区级**            | 6                                                     | 总览分母                       |
| `_twZoneDone(zk)`             | L6707        | **区级**            | 已答数 /6                                                | 总览分子                       |
| `_twHandDone(sd)`             | L6709        | **掌级**            | 已答数 /3                                                | 单掌是否答完（驱动自动切掌）             |

> 关键分界就在 `_twZoneQIds` 的那行 `if(zk==='hands'&&side)` —— **只有同时满足「手区」且「显式传了 side」才切片**。不传 side 一律返回全 6 题。

### 11.12.1b 为什么 hands 无 side 必须是 6，而不能默认左掌 3（队长裁定要点）

`_twZoneTotal` / `_twZoneDone` 依赖它算出总览进度，这两个数是**唯一真相源**。若 hands 无 side 时退化成 3（哪怕是「默认左掌」这种看似合理的默认值）：

- `_twZoneDone('hands')` 会随 `quizState.twHand` **漂移**：当前 tab 在右掌时，它数的是右掌已答题，左掌的历史作答被排除在外；
- 左手 3 题答完 → `_twZoneDone===3` / `_twZoneTotal===3` → 标牌立刻判定 100% 完成并打勾（`.twl-board-full`）、`_twNextZone()` 跳过双手区；
- **右掌 3 题被静默吞掉**，`answers` 永久缺 3 条 → `_twDoneN()` 到不了 36 → **结果页不可达**。

属**丢进度**类故障，且不崩不报错。故裁定：**区级一律走 `_twZoneQIds(zk)`（不传 side），掌级一律走 `_twZoneIds` / `_twHandDone`，两者职责单一、不得混用。**

### 11.12.2 三条硬契约

**① 完成度计数必须走区级**  
`_twZoneTotal` / `_twZoneDone` 必须调用 `_twZoneQIds(zk)`（**不传 side**），绝不可换成 `_twZoneIds(zk)`。

> **失效机理**：一旦换成掌级，`hands` 的总数会被当成 3。用户答完左掌 3 题时 `_twZoneDone('hands')` 就已是 3/3 → 总览标牌立刻判定为 100% 完成并打勾（`.twl-board-full`）、`_twNextZone()` 跳过双手区、**右掌 3 题被静默吞掉**，`answers` 永久缺 3 条，`_twDoneN()` 永远到不了 36 → **结果页不可达**。全程不崩不报错，是最难靠肉眼发现的一类缺陷。


**② 灯位/作答必须用掌级**
`_twZoneView` 逐盏渲染用 `_twZoneIds(zk)`（按 `quizState.twHand` 切 3 题给 `pts` 下标），Tab 切换用 `_twHandTab`，单掌完成判定用 `_twHandDone(sd)`。
> 注意 `_twZoneIds` 的适用范围：`zk==='hands'` 时才降级为掌级，**其余五区它返回的就是区级 6 题**，因此对非 hands 区两者同义，不必刻意区分。

**③ 视图 overlay 依赖的 DOM 契约必须点名（N1 教训）**
5 个档位按钮**必须包进 `<div class="twl-sh-opts">`**，因为 `src/client/styles.css:697` 写着 `.twl-sh-opts{display:flex;flex-direction:column;gap:6px;margin:10px 0}` —— 竖向堆叠与 `gap` **只挂在这个容器上**。裸挂在 `.twl-sheet` 下时，`<button>` 的 inline-block 会让它横向排列再换行，且 `gap:6px`、`text-align:left` 全部失效。
> 这条正是由下文 §11.13 的 N1 事故换来的：**CSS 与 HTML 之间的单向契约，肉眼审计不出来，必须落到静态断言里常驻回归。**

---

## 11.13 已修复并落入口禁（V3.9.132 第二轮）

### N1 · 答题面板 5 档缺少 `.twl-sh-opts` 容器 —— **属实并已修复**

| 项 | 内容 |
|---|---|
| 现象 | `_twPanelHtml()` 产出的 5 个 `.twl-sh-opt` 裸挂在 `.twl-sheet` 下，未包 `styles.css:697` 所要求的 `.twl-sh-opts` 容器 → 竖向堆叠与 `gap:6px` 失效，退化为横向排列自动换行 |
| 级别 | **观感级，但可见**（用户在真机上直接看到档位不是竖排），故按 P1 处理，不因「不崩」而降级 |
| 发现 · 取证 | 架构师 reverse 取证：① `grep -c "twl-sh-opts" src/client/app.js` = **0**；② 抽出 `_twPanelHtml()` 整段函数体打印确认。取证态 = 01:20 版 `app.js`（**1 243 715 B**） |
| 修复 · 落地 | 工程师于 01:45–01:47 补容器并加注释；修复态 = 01:47 版 `app.js`（md5 `3d784741…`，**1 244 847 B**，较 01:20 版 +1132 B）。**落码主轴 = 函数 `_twPanelHtml()` 内的 `<div class="twl-sh-opts">` 那一行，不是某个固定行号** |
| **行号沿革（只读注记，勿当主键）** | 01:47 第二代：容器 `app.js:6789`、说明注释 6787–6788 → **02:22:47 第三代：说明注释 `app.js:6795-6796`、容器本体 `app.js:6797`**（md5 `<TOKEN_REDACTED>`，1 245 938 B）。容器在这两代之间**一字未改**，漂的只是它上方的行。**凡引用本节者请以函数签名为主键，需要行号时按 §11.12 的一键复算命令现取** |
| **口禁化** | `_smoke_v39132_lightmap.js` 新增 2 条该契约断言（**L230** 档位数 === 5、**L231** `class="twl-sh-opts"` 出现 === 1），并已注册进 `_smoke_all.js:114`，随全量常驻回归（`lightmap` md5 `<TOKEN_REDACTED>` / 30 256 B 时实测 **4439** 断言 / **0** 失败；断言总数会随套件增量而变，**以 `_smoke_all.js` 当次输出为准，勿把某次数值当常量**）。**L229 特意用带边界正则 `class="twl-sh-opt(?: on)?"`**——朴素 `split('class="twl-sh-opt')` 会把容器 `twl-sh-opts` 一起数进来导致假绿，这是断言自身的抗污染设计 |
| **独立佐证** | 回滚点 `_rollback_v39132/src_client_app.js`（00:23:24 快照，**1 243 110 B**，md5 `<TOKEN_REDACTED>`）全文 `twl-sh-opts` 命中 **0** 次，仅有 L6776 处的单数 `twl-sh-opt`。**这证明容器确实是后补的，本条发现成立而非误报** |
| **第三代复验** | 2026-10-01 02:35 于第三代 `app.js`（md5 `816a38b2…`）复跑：取证脚本 **75/75 EXIT=0**、lightmap **167/167 EXIT=0**、`_smoke_all.js` **118 套件 / 4432 断言 / 0 失败**、`_smoke_compliance.js` **152/152**。容器 L230/231 两条断言在第三代仍为绿，**说明该契约未被后续改动冲掉** |
| **复验（二次，取当前值）** | ⚠️ **上一行的 167/4432 已被 engineer 02:42 的 lightmap 第 12/13 节增量作废**：当前 `lightmap` md5 `<TOKEN_REDACTED>`（30 256 B）→ **174/174**，`_smoke_all.js` → **118 套件 / 4439 断言 / 0 失败**（均为架构师独立复跑实测，EXIT=0）。**L230/L231 行号未漂**（增量全在文件尾部追加），故本文档除断言总数外无需改动。**引用本表时一律用 174/4439，并顺带核对 lightmap md5** |

> **这条争议的价值不在归属，在流程**：三方（架构师 grep / 工程师自查 / 队长复核）一度得出三个结论，根因是**取样时刻不同**（文件在讨论期间被并发修改）。已固化为团队规矩：**驳回前必须先对齐取证时刻，且必须用独立证据源（回滚点 / md5 / 行号 + 大小 + mtime）复验，不得只凭自己刚跑的一次 grep 下结论。**

### N2 · `_twCanLight` 取值时序 —— **已修复**
`startRootScan` 中 `var _light=(…&&typeof _twCanLight==='function')` 存在两重问题：① 判 `typeof`（恒真）而非调用结果；② **更致命的是求值发生在 `quizState` 被替换之前**，此时读到的是上一份问卷的 list（先测六根 18 题再进探微 → 被误判 classic）。
**修复方式**：先置 `mode:'classic'`，新 `quizState` 就位后再按 `_twCanLight()` 的布尔结果升为 `'light'`。
> ⛔ **禁止「简化」回 `typeof→直接调用`**：只改判定式而不改求值位置，会把「假真值」换成「假假值」，**照样误判 classic**。必须保持「赋值后降级」的形态。
> **已落双保险口禁并做过变异测试**：`_smoke_v39132_lightmap.js` 新增针对该时序的回归断言，且工程师用两种退化实现做了反向验证——①「typeof 恒真版」②「判定搬到赋值前版」，**两种写法断言都会变红**，证明不是空跑。后续若有人想「简化」这两行，断言会当场拦住。
> **解释文案已裁定（2026-10-01，队长）：本轮不追加，转 N5 backlog。** 理由：① 本次修复的目标是**消除状态说谎**，`mode` 标记现已与视图同源，「没有提示」是体验瑕疵而非逻辑缺陷；② 加文案 = 再动 src + 重新构建 + **第四次发布**，而用户本轮只授权这一行修复，为纯文案再要一次授权不划算。详见下方 N5。

### N5 · `_twCanLight()` 门槛不通过时缺少解释文案 —— **已裁定：延期（backlog）**

| 项 | 内容 |
|---|---|
| 现象 | 门槛不通过时**静默**退回逐题视图，用户不知为何没进点灯模式 |
| 裁定 | **本轮不修**，与 N3 / N4 一并归档，等下一版有功能性改动时一起带出 |
| 裁定理由 | ① 目标达成判定：本轮要消除的是**状态说谎**（视图=逐题而标记=点灯），现已修复，「无提示」属体验瑕疵非逻辑缺陷；② 成本判定：追加文案须再改 src + 重新构建 + **第四次发布**，用户本轮仅授权这一行修复；③ 收益判定：改动量/发布次数 ≫ 收益 |
| **未来若补的正确位置** | **两处**：`function _twSwitchToLight()` 内的静默 return（第三代 `app.js` 实测 **L6925**：`if(!quizState||quizState.type!=='tanwei'||!_twCanLight())return;`）；以及 `function resumeQuiz()`（**L4399**）落到 classic 渲染分支 `renderQuizQuestion()`（**L4424**）之前 |
| ⛔ **禁止的做法** | **不要**在点灯渲染路径内部加 toast —— 那会在每次重绘时重复弹出，且把「为什么没让我点灯」的解释绑在「点灯视图」这个永远进不去的地方上，用户根本看不到 |
| 建议文案（届时统一口径） | 「本轮问卷题目数不满足 36 题，已为你切回逐题作答」 |
| 行号自洽性 | **完全自洽，无偏差**：队长给的 L6917 指的是**静默 return 那一行**（非函数体首行），再加他那两笔各 4 行的插入 → 6917 + 8 = **6925**，与第三代实测 return 行精确吻合。函数体首行则位于 **L6924**。这一例再次说明：**给数时必须标明「指的是哪一行」，否则极易造成"对不上"的假争议** |

---

## 11.14 取证与协作纪律（V3.9.132 历史缺陷沉淀）

本节记录本轮**四类协作失效**及其制裁手段。四者都**没有**靠事后追责解决，而是被独立证据（回滚点快照 / md5 三元组 / 带代次锚的行号表）当场抓出并修复 —— 这本身就是这套治理机制有效的直接证据。

| # | 失效类型 | 具体表现 | 制裁手段 |
|---|---|---|---|
| **①** | **报完成但零落盘** | 回报「已完成」，核对磁盘确认没有任何文件被改动（mtime / size / md5 全未变） | 交付必附三元组：md5 + 字节数 + mtime。**没有三元组 = 视同未交付** |
| ①-a | **复发实例（架构师本人，第二次）** | 队长要求「把 P0/P1 改写进 §11.15」，核查发现 **§11.15 从来没被写进过任何文档** —— 上一轮只在消息里报告了结论，磁盘上一行没有。**复发说明单条纪律压不住** | 任何人被要求「改写某节」时，**先 grep 确认该节是否真的存在**。不存在就明说「上一轮没落盘」，不要默默新建把账抹平 |
| **②** | **未验证的假阴性** | 「容器丢失」告警实为扫描路径命中了 `_rollback_v39132` 的历史快照；另一同类是 `cut -c` 按字符截断多字节造成假乱码，误判代码被污染 | 见下文硬规 A + B：**取证命令本身会骗人**，交叉验证必须换第二条路径 |
| **③** | **取样时刻错位** | 同一路径在不同时刻内容不同，三方（架构师 grep / 工程师自查 / 队长复核）一度得出三个结论 | 见下文硬规 B：驳回前必须对齐取证时刻 |
| ③-a | **复发实例：P0 线上取证异常** | 上报「`_verify_online132.js` errors: 12 / 0 条线上断言」。**根因是同名文件并发发散 + 二次回滚重写**：同一路径曾被两个副本交替落盘，按名编辑改到的未必是线上在用的那份。重写后 54/54 稳定可重跑。**本次未发生源码或门禁数据损伤、无需回滚** | 详见 §11.15.1 —— **不记为「已修复的缺陷」**。硬规新增：**以后 `find`/`grep -l` 按名定位文件得到 hits>1 时，不得直接编辑，先分辨哪个副本在被引用** |
| **④** | **省略度量这一步** | 把**记得的时间**当成**写盘时间**报出去（工程师报 lightmap mtime 02:44，实测 `02:42:01.597955700`）；同类还有把**引用的旧数字**当成**现值**继续用 | 见下文硬规 D：给别人的锚必须是 `stat` 原值（含纳秒），**估计值不是证据**；凡引用数字一律跨轮次重取 |

> ② 与 ④ 是同一个根的两面：**一个信了不该信的命令，一个信了不该信的记忆。** 共同制裁原则（工程师定稿）：**结论必须建立在可复现的精确度量上，不能建立在看上去合理的命令或印象上。**

> **关于本表的分类依据（易被误读，写在此处）**：四类**不是按后果严重度排序**，而是按**可防范性 / 普遍性**排序。工程师最初按「后果」排（CRLF 真实改了文件 ≫ 报错一个时间戳），架构师改按「普遍性」排 —— 理由是：**前三类靠禁用手法就能从机制上防住（`--exclude-dir` / `repr()` / 精确度量），第四类没有任何命令能兜底，只能靠纪律。** 越是防不住的，越要在文档里占一席之地。若有人按严重度重新排序，请连同本说明一起改。

### 硬规 A · 静态扫描的路径白名单（⛔ 必守）

> 任何对 `src/` 的静态扫描、数量统计、符号清单生成，**路径白名单必须显式排除** `_rollback_*`、`_archive_*`、以及 `17-产品更新方案/` 下的历史快照；否则会把历史版本当成现状，产生虚警。

这条与硬规 B 是同一个病根的两种表现 —— **证据必须来自「此刻的真源」，不能来自「某个时刻的快照」**。

落地写法（照抄，勿简化）：
```bash
# ✅ 正确：显式排除历史快照
grep -rn "twl-sh-opts" src/ --exclude-dir=_rollback_* --exclude-dir=_archive_*

# ❌ 错误：会把回滚点当成现状，产生虚警
grep -rn "twl-sh-opts" .
```

### 硬规 B · 驳回前必须对齐取证时刻

驳回他人的发现之前，必须满足两条：① 用 **md5 + 字节数 + mtime** 对齐取证时刻；② 至少用一条**独立证据源**（回滚点快照 / 他人重跑 / 他人的命令行日志）复验。**不得只凭自己刚跑的一次 grep 下结论。**

### 硬规 D · 禁止跨轮次引用数字，且锚必须给 `stat` 原值

> **⛔ 禁止跨轮次引用断言数 / 行数 / 字节数。** 凡被别人引用的产物都是漂移源：`src/client/app.js`、产物 `fhes-workspace.html`、门禁脚本 `_smoke_v39132_lightmap.js`、**以及本文档自身**。引用前必须重跑取当次输出。
>
> **给别人锚必须给 `stat` 原值**（md5 + 字节 + **含纳秒的 mtime**），不得给「我记得的改完时间」或「大约多大」。

**⛔ 双方已确权的禁用手法**（本轮各自栽过，勿复用）：

| 禁用手法 | 为什么骗人 | 用什么替代 |
|---|---|---|
| **`cut -c<N>` 看含中文的行** | 按**字节**截断，切开多字节字符 → 显示成 GBK 乱码，被误判为「文件被污染」（架构师撞 3 次） | 用 python `repr()` 或 Read 工具取原文 |
| **`grep -c` 判行尾 / 精确计数** | 返回的常常不是我以为的那个量（工程师据此误判一批文件是 CRLF，**并主动写了转换补丁污染仓库** —— 这是真实破坏，不是虚警） | 用 Node `str.split('\r\n').length-1` 之类**可复现的精确度量** |
| **给 mtime/size 的估计值** | 省略了度量这一步，把记忆当证据 | `stat -c '%s bytes  mtime=%y' <file>` 原值粘贴 |

### 硬规 E · 「断言没执行 / 存在假阴性」类主张必须附变异测试输出（⛔ 必守）

> **★ 任何「该断言没有执行 / 该门禁有假阴性 / 该脚本测不出来」的主张，一律要求附变异测试输出，不接受读后感。**
>
> 来源：本轮**第三次**同类复核 —— 第一次＝「3 个 smoke 未注册」实为 **1 个已注册**（`_smoke_v39132_lightmap.js` 在 `_smoke_all.js:114`）；第二次＝**P0 不可复现**（见 §11.15.1）；第三次＝「`_tw_anchor_selfcheck.py` 断言不执行」被**双变异测试**证伪（见 §11.15.3）。
>
> 变异测试的最低要求：① 沙箱在**系统临时目录**（`tempfile.mkdtemp()` / `os.tmpdir()`），**不碰交付目录**；② 至少给两种独立退化（如「整体平移」与「单点微移」）；③ 附退出码与 FAIL 计数。**没有变异输出 = 视同未取证。**

### 硬规 C · src 变更通知通道（队长宣布 Window）

队长写 `src/client/*` 前后须在 examiner 频道宣布，并于通知之时起开启如下**告警豁免窗口**：

| 阶段 | 队长广播内容 |
|---|---|
| 写前宣布 | 文件 + 行范围 + 原因 + 是否触发重新构建 + 是否触发发布 |
| 构建后 | `fhes-workspace.html` md5/字节 + `src/client/app.js` md5/字节 + `web-client/index.html` 是否同步 |
| 发布后 | `_verify_online132.js` 通过数 + 根/直取两个 BOM 值 |

> **在「宣布 → 发布完成」窗口内看到的文件变动，一律视为计划内，不发「并发写入」告警；窗口之外的任何变动才要告警。**

### 11.14.1 第三代快照锚（已发布终态）

> ⚠️ **本节所有数值都是「2026-10-01 02:22:47 那一版」的注记**，会随 src 改动过期。**语义一律以函数签名为准**，需要现取时按 §11.12 的一键复算命令执行。

| 锚 | 值 |
|---|---|
| `src/client/app.js` | md5 `<TOKEN_REDACTED>` · **1 245 938 B** · mtime 02:22:47 · CRLF=0 |
| `fhes-workspace.html` | md5 `<TOKEN_REDACTED>` · **1 477 106 B** · mtime 02:23:31 |
| `web-client/index.html` | 与上同 md5；7 处 publish/deploy/web 产物全部一致 |
| 线上地址 | https://xunyibao-family-health.app.workbuddy.host/ （同链接**第三次**覆盖） |
| 线上 `_verify_online132.js` | **54/54 ALL PASS**，根=MISS 直取=MISS |
| 全链路 | GUARD PASS / 合规 **152/152** / 冒烟 **118 套件 · 4439 断言 · 0 失败**（lightmap **174/174**）/ 本地预检 **41/41** / 掌心几何双锚 **75/75** |

> ⛔ **禁止跨轮次引用断言数**（本轮默认的硬规，工程师与架构师共同定稿）。
>
> **根因不是「谁写错了」，而是漂移源不止一个**：凡是被别人引用的产物，都是漂移源 —— `src/client/app.js`、产物 `fhes-workspace.html`、门禁脚本 `_smoke_v39132_lightmap.js`、**以及本文档自己**。本轮实证：工程师 02:42 给 lightmap 加第 12/13 节 → lightmap `167→174`、全量 `4432→4439`，**一次 +7**，导致所有引用旧值的文档数字全部作废。
>
> **正确引用姿势**：引用前现跑一次取当次输出，并核 lightmap 的 md5 —— 而不是把数字抄进别处当常量。
> ```bash
> md5sum src/client/app.js _smoke_v39132_lightmap.js
> node _smoke_all.js | tail -3
> ```
>
> 同理：**给别人的锚必须是 `stat` 原值**（md5 + 字节 + 含纳秒的 mtime），不是「我记得的改完时间」。本轮工程师把 lightmap mtime 估为 02:44、实测 `02:42:01.597955700`，性质上属于**省略度量这一步**。

**代次沿革**（供漂移归因）：`3d784741…`(1 244 847 B, 01:47:38) → `aff8b1c8…`(1 245 362 B, 02:16:31, +515 B：resumeQuiz 降级 Guard L4413-4416) → `816a38b2…`(1 245 938 B, 02:22:47, +576 B：`_twZoneQIds` 上方区/掌计数口径注释 4 行)。**两个 +4 行插入都在五个计数函数上方，合计 +8 —— 与 §11.12 行号表的 6665→6673 漂移算术自洽。**

---

## 11.15 交付后取证台账（更正、裁定与遗留项）

> ⚠️ **本节此前从未真正写盘**（上一轮只在消息里报告了结论，磁盘上一行没有）——本轮属 §11.14 第 ①-a 类复发的补录。本节所有数字已按硬规 D/E 独立复核后才落笔。
>
> 📌 范围说明：本节出现的 `0.2583 / 0.2683 / 0.5100` 是**掌心发布常量**（bw / R_TRI / 顶点，队长裁定口径原文如此），属测试夹具引用，**不属于** §11.2「不得再抄第二份坐标数字」所覆盖的 36 盏灯锚点坐标 —— 后者本文档仍为 0。

### 11.15.1 P0 · `_verify_online132.js` 线上取证异常 —— **不可复现，归档**

| 项 | 内容 |
|---|---|
| 现象（上报时） | errors: 12 / 0 条线上断言 |
| 根因（最终裁定） | **并发发散 + 二次回滚重写**：同名文件曾被两个副本交替落盘，按名编辑改到的未必是线上在用的那份。重写后 **54/54 稳定可重跑** |
| 损伤判定 | **本次未发生源码或门禁数据损伤、无需回滚** |
| 归档定性 | **不记为「已修复的缺陷」**，记为「不可复现 + 流程教训」 |
| 当前锚（stat 原值） | md5 `<TOKEN_REDACTED>` · **11 651 B** · mtime 2026-10-01 02:20:37.435789100（架构师连测 3 次同一值；`node --check` 通过；155 行；`T(` 断言 54） |
| md5 差异说明 | 队长侧曾测得 `<TOKEN_REDACTED>`（同 size 同 mtime）。按最终裁定归因于「二次回滚重写」——**两值对应两个不同代的副本**。引用时一律以当次 stat 原值为准 |
| ★ 流程规矩（已并入 §11.14 ③-a） | **以后 `find` / `grep -l` 按名定位文件得到 hits>1 时，不得直接编辑**，先分辨哪个副本在被引用 |
| 复核 | 架构师 2026-10-01 实跑 `node _verify_online132.js` → **总 54 / 通过 54 / 失败 0，ALL PASS，EXIT=0**（与队长同日结果一致） |


### 11.15.2 P1 · 门禁注册台账更正

「3 个 `_smoke_v39132_*` 未注册」**不成立**：本轮 `_smoke_v39132_*` 只有 **1 个**文件（`_smoke_v39132_lightmap.js`），且**已注册**于 `_smoke_all.js:114`（实测 `ls` 仅 1 个、`grep` 命中 L114）。

其余四项是**有意不注册**（队长裁定，逐项复核）：

| 工具 | 性质 | 有意不注册的理由 | 复核 |
|---|---|---|---|
| `_verify_online132.js` | 发布后取证工具 | 依赖网络与「已发布」状态，进 `_smoke_all.js` 会让**离线跑全量必红**；保持手动 | ✓ |
| `_preflight_local132.js` | 发布前哨兵 | 需独立跑以便**快速失败**，不并入全量 | ✓（队长复核 41/41 ALL PASS，含 resumeQuiz 降级断言 L31） |
| `_v395_counts.js` | **照表工具，不是门禁** | 无 `process.exit`（实测 `grep -c "process.exit"` = **0**），永远返回 0；它只回答「漂到哪儿」，合格证由负向断言出。⛔ **不得把它的「无报错输出」当成「通过」**——本轮把「只报错」当成「已修复」的病根之一就在这 | ✓ 实测 |
| `_tw_anchor_selfcheck.py` | Python 独立闸 | 与 `_smoke_all.js`（Node 套件）架构不同，注册不进去，保持独立跑；**退出码接线经变异测试证明正常（见 §11.15.3），不需要补 exit code 补丁** | ✓ 实测 |

### 11.15.3 Q2 · 「selfcheck 断言不执行 / 有假阴性」—— **不成立**（队长双变异测试证伪）

**真值：基线 75/75 真绿 + 双变异测试留档。**

| 取证 | 结果 |
|---|---|
| 静态（md5 `<TOKEN_REDACTED>` / 20 943 B / mtime 2026-10-01 01:21:33.375123200，全程未动） | 全文无入参、无 main()、无条件门控；L278 起七个顶层顺序区块（[0] 完整性 → [1] 落墨 → [1b] 圆盘硬闸 → [2] zoomBox → [3] 聚焦灯距 → [4] 总览灯距 → [5] 标牌 → [6] CSS → [7] 一致性），所有 `ck()` **无条件执行**；L507 `sys.exit(1 if FAIL else 0)` |
| 沙箱基线复跑（`%TEMP%`，不碰交付目录） | ✅ 75/75 EXIT=0 |
| 变异 A：36 个坐标全部 x+0.03 | ❌ 70/75，EXIT=1（镜像失配 / 落墨 / 溢出 / 框内 4 类 FAIL） |
| 变异 B：仅 hands.L 第一点 0.2583→0.2683（+2.9px） | ❌ 73/75，EXIT=1（严格镜像 + 最小灯距 47.8px 两条 FAIL） |

**结论：对坐标漂移有真实检测力，单点 3px 级都能打红。** ⛔ **禁止写「selfcheck 有假阴性」相关结论。**
架构师自补一验：变异版在 `sys.exit` 前注入一条 FAIL → **exit code = 1**，证明退出码接线正常（这是 §11.15.2 第四行的依据）。

### 11.15.4 行号引用标准（⛔ 必守，同一病根的第三次固化）

> **每个行号必须带「文件名 + 该文件 md5 前缀」；src 与产物行号不一致时各给一份。**

本轮三次同类教训：
1. 队长给 `app.js:6789`（第二代锚），第三代实测注释 6795-6796 / 容器 6797；
2. 队长给 `_twSwitchToLight` **L6917** 指的是 **return 行**，第三代实测函数体 6924 / return 6925（6917+8=6925，与两笔插入自洽）；
3. 架构师早前引 `_twFocusAfter` **7133/7152** —— 实测**既不在 src（6831/6850）也不在当前产物（8256/8260/8275）**，是更老一代产物的过期锚。

当前已核实基线（src `app.js` md5 `816a38b2…` / 产物 `fhes-workspace.html` md5 `5d77dc2d…`，均 2026-10-01 架构师复核）：

| 符号 | src 命中（app.js） | 产物命中 | 备注 |
|---|---|---|---|
| `_twModeKey` | L6888 定义 + L6889/L6890 调用（3） | 3 | — |
| `_twGuideKey` | L6875 定义 + L6876/L6877（3） | 3 | — |
| `_twFocusAfter` | L6835 定义 + L6831/L6850 调用（3） | 3（8256/8260/8275） | N4「聚焦 `.twl-lamp` 而非 sheet 首档」属实（L6839） |
| `_twCanLight` | 8 处（4416/4417/4936/4940/4944/6892/6925/6935） | 8 | — |
| `_twSwitchToLight` | L6924 定义 + L6936 调用（2） | 2 | — |
| `_twShowReason`（拟命名） | **0** | **0** | 命名不冲突（但已裁定不需要，见 §11.15.5） |
| `twl-sh-opts` | 2（注释 + 容器） | 3 | 产物多 1 处 = 内联的 styles.css 样式块，属正常 |
| `PREFIX` | L506 `const PREFIX='wb_fhes_'` | — | — |

### 11.15.5 遗留杂项（逐项收口）

| 项 | 状态 | 依据 / 教训 |
|---|---|---|
| `.404_retry2.part`（N2 曾建议清理） | **已不存在，无需处理** | 实测 `ls` = No such file（03:0x 已被删除）。教训保留：**重试类 curl 应用 `-o` 写到系统临时目录，不落交付目录** |
| `_probe_eval.txt`(43B) / `_probe_prerealm.txt`(20B) / 历史 `_probe_out.txt` / `_probe_realmerr.txt` | **保留待删，等用户意见；任何人现在不得动** | 队长保留待删、稍后征求用户意见 |
| 根目录 `tmp -> /tmp` 符号链接（Q1） | **不建** | 三条：① `/tmp` 在 Git Bash 下可写，`no such file` 的来源是 **Windows 版 python 不把 `/tmp` 翻译成临时目录**；② 交付清单与后续 zip 交付包会出现不可预期成员；③ 正确做法是脚本侧 `tempfile.mkdtemp()`（Node 侧 `os.tmpdir()`）兜底，并允许 `--tmpdir` 显式指定 |
| `_tw_palm_solve3.py`「临时目录兜底」补丁 | **建议撤单，待队长明确定夺** | 架构师实测：脚本自标「**只读**求解器」，全文唯一 `open` 是**读**（L29），**零临时目录依赖、零写盘**；实跑 EXIT=0 且精确复现发布常量（bw=0.130 → R=10.30、顶点 0.2583,0.5100）。`/tmp` 报错的真实来源是**探针命令 `cd /tmp`**，不是脚本。**给零写盘的已验证求解器打 tempfile 补丁 = 零收益 + 三常量回归风险**。当前锚：md5 `<TOKEN_REDACTED>` · 7 337 B · mtime 2026-10-01 01:16:31.259103200（未动） |
| N5 修法（裁定修正） | **不引入 `_twShowReason` helper** | 届时在两处**各加一行** `showToast('本轮问卷题目数不满足 36 题，已为你切回逐题作答')`：`function _twSwitchToLight()` 静默 return 处（src L6925）与 `resumeQuiz()` 落到 classic 的 `renderQuizQuestion()` 前（L4424 前）。**不抽象函数、不碰渲染路径** |
| N3 / N4 / N5 任务卡（Q3） | **本轮不建卡** | 权威落点 = 走查手册 §8 + MEMORY.md 已核实基线。建可领任务卡会让它们在队存续期间有「被自动领走改 src」的风险；用户裁定是「归档，等下一版功能性改动一起带出」，届时一次性建卡 |
