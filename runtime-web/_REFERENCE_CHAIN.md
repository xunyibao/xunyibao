# runtime-web 权威引用链说明（2026-12-05）

本目录是线上客户端**最小可运行集**：主源 `fhes-workspace.html` + HTML 当前实际加载的 12 个外置件，全部从真根根目录逐字节复制（`cp -p`），本轮**未改动任何一个运行时文件字节**。
本文件只做引用链与缺陷说明，不改变 HTML/JS 内容。

## 1. HTML L550-561 的 12 条 script src 与 `?v=` 参数逐条映射

| # | script src（HTML 原样） | `?v=` | 本目录文件实测 md5（前 8 位与 `?v=` 对应） | 作用 |
|---|---|---|---|---|
| 1 | `fhes-data.28a5157fbb2c.js?v=bd0d5f9e` | `bd0d5f9e` | `bd0d5f9e9e9108b4…` | 34 项权威运行时数据源（四常量 + EB_PARTS） |
| 2 | `fhes-rs-framework.065b9e1955b3.js?v=065b9e19` | `065b9e19` | `065b9e1955b3c6e8…` | 能量站框架 |
| 3 | `fhes-rx-shelf.7c4e1a9b3f2d.js?v=39958795` | `39958795` | `399587955f66a436…` | 货架/资源 |
| 4 | `fhes-records.f228f0c2.js?v=058d8ab4` | `058d8ab4` | `058d8ab460e1e3ca…` | 三类记录 |
| 5 | `fhes-eval-p0.517e00aeaf7b.js?v=517e00ae` | `517e00ae` | `517e00aeaf7bdfe2…` | P0 评估守卫 |
| 6 | `fhes-v30-derive.4f38b801f1bd.js?v=4f38b801` | `4f38b801` | `4f38b801f1bd3772…` | V3.0 派生算法 |
| 7 | `fhes-chain6-copy.687b65e9b9e3.js?v=687b65e9` | `687b65e9` | `687b65e9b9e3b580…` | 六链文案 |
| 8 | `fhes-elder-s25.08093a33.js?v=08093a33` | `08093a33` | `08093a3306f8842a…` | 长辈 S25 |
| 9 | `fhes-child-s24.a98e0e8b.js?v=a98e0e8b` | `a98e0e8b` | `a98e0e8b597b5faa…` | 儿童 S24 |
| 10 | `workbuddy-cloud-sdk.js?v=c52b7ce1` | `c52b7ce1` | `c52b7ce1534b3ad1…` | 云 SDK |
| 11 | `fhes-homeia.1091cfb1.js?v=1091cfb1` | `1091cfb1` | `1091cfb1ec945bfe…` | 家庭 IA（HTML 当前引用版） |
| 12 | `fhes-journey.36bc168d.js?v=36bc168d` | `36bc168d` | `36bc168d39370aa4…` | 路线B 回执（HTML 当前引用版） |

主 HTML：`fhes-workspace.html`，1,849,724 B，md5 `66ab456572646c674da8c3d829ed1ce3`。13 文件完整 md5/字节见本文件 §5。

## 2. 34 项四常量权威定义

权威源唯一为 `fhes-data.28a5157fbb2c.js`（353,088 B / md5 `bd0d5f9e9e9108b40609a9012fa8898a`）：

- `window.ITEMS`：34 项条目，定义 **1 次**（无重复定义）。
- `window.COMORBID`：并发/矩阵数据，定义 **1 次**。
- `window.SPEC_SHEETS`：专项前置表 34 项，定义 **1 次**。
- `window.POST_SHEETS`：专项后置表 34 项，定义 **1 次**。
- 另含 `window.EB_PARTS`（19 部位，供人体 SVG 标记）。

旧提交集中的 `fhes-questionnaire.js` 等 19 项题库不是 34 项权威源；19→34 是同体系替换（S01–S19 保留为子集，+15 项），**禁止臆造「34 项版 fhes-questionnaire.js」**。陈旧项索引见仓库根 `LEGACY_INDEX.md`。

## 3. ★S17 join-key：数据层缺陷真实，但运行时经 alias 桥已全链闭环（无码可动）

**下标口径订正**：S17 是特征编号（1-based），不是数组下标。vm 实 eval 四常量（各 34 项）实测：
- `ITEMS[16]`：`id:'stress'`，`name:'工作压力'`，`cat:'环境'`，`dimension:'环'`（`BC_ITEM_CODE` 中 `stress:"S17"`）。
- `SPEC_SHEETS[31]`：`id:"stress"`，`name:"工作压力"`，`cat:"环境"`。
- `POST_SHEETS[31]`：`id:"workpressure"`，`name:"工作压力"`，`cat:"心理"`。
- `COMORBID` 各症状的 `sec` 引用一律为 `"stress"`。
- （旧稿写的 `[17]` 为 S17 特征编号口径，易被误读为数组下标，已按实测订正为 16/31/31。）

**数据层缺陷**：同为「工作压力 / S17」，后置表用 `workpressure`，其余全用 `stress`；若直接按 id join 必漏 S17 后置表。缺陷本身真实，非复制失真。

**运行时已闭环（非待办）**：主 HTML `fhes-workspace.html` 内置 `PRE_POST_ALIAS={workpressure:'stress'}`（L9740），配套 `postIdOfPre()`（L9237）/`preSpecSidOf()`（L9741）/`_postIdOfPre()`（L15975）双向映射；全部 9 条 PRE→POST join 路径（L4304/6283/6838/9221/9262/9280/9341/9364/16005）均走此桥，POST 直接比较仅 `postSheetById()` 一处且入参已是 POST id。受控变异测试：CONTROL（有 alias）→ `stress→workpressure→POST.name=工作压力` = JOIN_OK；MUTANT（移除 alias）→ `stress→stress→POST.name=NULL` = JOIN_BROKEN，`VERDICT=ALIAS_EFFECTIVE_AND_CLOSED`（真红零假绿）。

**四层指纹一致**：真源＝发布槽位＝线上＝GitHub 远端均为 `fhes-workspace.html` md5 `66ab4565…` / 1,849,724 B，且均含该 alias；线上实测 HTTP 200、md5 逐字节一致。追溯 D4a 前备份 `8284fce2` 及 `82c36356`/`8303f0df`/`aff9bc89` 等历史版本均已含 alias。

**结论**：alias 非「待授权动码」事项，而是早已落地；任何"补加 alias"都会制造 GitHub 副本与线上真源的字节分歧。本节状态由「待单独授权动码轮次执行」订正为「已闭环、无码可动」。

## 4. 两个陷阱

**命名陷阱（文件名 hash ≠ 内容 md5，历史命名规则，非篡改）**

| 文件名 | 文件名 hash | 内容 md5 前 8 | HTML `?v=` |
|---|---|---|---|
| `fhes-data.28a5157fbb2c.js` | `28a5157f` | `bd0d5f9e` | `bd0d5f9e` |
| `fhes-rx-shelf.7c4e1a9b3f2d.js` | `7c4e1a9b` | `39958795` | `39958795` |
| `fhes-records.f228f0c2.js` | `f228f0c2` | `058d8ab4` | `058d8ab4` |

以 **HTML `?v=` 参数 + 实测 md5** 为准，不以文件名 hash 为准。

**版本陷阱**：真根存在 `fhes-journey` 三版（`36bc168d` / `b57a69ce` / `d46189b6`）、`fhes-homeia` 两版（`1091cfb1` / `46a4d0e4`）。本目录只收 HTML 当前引用版：`fhes-journey.36bc168d.js` 与 `fhes-homeia.1091cfb1.js`；其余版本列为 legacy，见 `LEGACY_INDEX.md`。

**截图文案异文裁决**：截图为「④身心觉察策略 / 接受体系透明（能量偏好工作法，默认仅作参考）」，当前真源为「④身心觉察图 / 接受体系语境（能量层可作主因…）」。主理人拍板**以当前真源为准（④身心觉察图 / 接受体系语境），不改名**；本轮不改任何文案字节。

## 5. 本目录 13 文件实测指纹（与真根逐字节一致）

| 文件 | 字节 | md5 |
|---|---:|---|
| `fhes-workspace.html` | 1849724 | `66ab456572646c674da8c3d829ed1ce3` |
| `fhes-data.28a5157fbb2c.js` | 353088 | `bd0d5f9e9e9108b40609a9012fa8898a` |
| `fhes-rs-framework.065b9e1955b3.js` | 24656 | `065b9e1955b3c6e8360e74e832da57b5` |
| `fhes-rx-shelf.7c4e1a9b3f2d.js` | 107450 | `399587955f66a43617026e20a871d844` |
| `fhes-records.f228f0c2.js` | 8102 | `058d8ab460e1e3ca38e131f54a0c5f17` |
| `fhes-eval-p0.517e00aeaf7b.js` | 12224 | `517e00aeaf7bdfe2c669f91f989a5915` |
| `fhes-v30-derive.4f38b801f1bd.js` | 453189 | `4f38b801f1bd377269ab9a2202725451` |
| `fhes-chain6-copy.687b65e9b9e3.js` | 985 | `687b65e9b9e3b5804f6ac4eb9c8b5278` |
| `fhes-elder-s25.08093a33.js` | 7758 | `08093a3306f8842a0ba160f9b3125423` |
| `fhes-child-s24.a98e0e8b.js` | 7038 | `a98e0e8b597b5faa93a78174473c3ebb` |
| `workbuddy-cloud-sdk.js` | 71891 | `c52b7ce1534b3ad118d567fbfcc77365` |
| `fhes-homeia.1091cfb1.js` | 7514 | `1091cfb1ec945bfecee28af0c6acd0f6` |
| `fhes-journey.36bc168d.js` | 50104 | `36bc168d39370aa429a3b52ce014d2b1` |

（依据：`docs/FHES_GitHub提交集新鲜度审计_底稿_V1.0_2026-12-05.md` §4.1、`docs/FHES_GitHub_UI反向全量差距审计_底稿_V1.0_2026-12-05.md` §2-§4，以及真根 HTML L550-561 实测。）
