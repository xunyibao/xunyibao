# FHES 批次3 会员档位口径统一 · 权威对账底稿 V1.0

- 日期：2026-11-21
- 基线：`publish-personal/family.html` md5=`<TOKEN_REDACTED>` / 1,844,786 B（批次2后），纯 CRLF，7 副本全等；资产闸余 5,214 B。
- 外置 rx-shelf：`fhes-rx-shelf.7c4e1a9b3f2d.js` 内容 md5=`<TOKEN_REDACTED>` / 107,574 B（3 目录全等）。
- 取证方式：两路只读取证（E2+C5 会员中心、E3 会员话术）+ lead 真码核验，坐标精确到当前真码，零修改。

## 0. 主理人拍板（本底稿的范围边界，不可越界）

1. **范围 = 主包 + 外置一次做净**：family.html 会员中心改 TIERS 7档 + 话术统一；同时改 rx-shelf 的 `FHES_MEMBER` 中性化 + 方案书赠品 M6 话术。口径彻底统一，无残留漏出。
2. **升级进度行处理 = 保留状态档进度，标为能力非价格**：7档价格档位照 TIERS 显示；升级进度行保留但明确为"能力进阶（L级）"口径，与价格档位分离。符合"能力阶段≠权益档位不打通"。
3. 三项同批：E2 解绑旧 LEI 段位改用 TIERS 7档 + E3 会员话术统一 + C5 会员中心改 7档。

## 1. 权威口径锚点

- 唯一对外报价 `TIERS`（`family.html:771-779`）7档：free ¥0 / normal ¥9.90起 / junior ¥199 / senior ¥980起 / annual ¥9,800/年 / family_basic ¥9,800/年 / family_vip ¥24,000/年。每档字段：`key/name/price/color/bg/desc`（**无 unlock、无 LEI 段位字段**）。
- `currentTier()`（`family.html:6488-6491`）：现成的 plan→TIERS 函数，读 `famData().group.plan` 匹配 `TIERS[i].key`，返回档对象。**真相源 = `fm.group.plan`**（写入仅 `setMemberExpiry()`:6507 由 :10947 核销调用 + 默认值 :1299 `family_basic`）。新逻辑必须走它，禁止另起等级源。
- `MEMBER_LEI_MAP`（`:6478-6486`）7个 key 与 TIERS 完全一致，`currentTier().key` 天然闭环。
- 旧体系：`FHES_MEMBER M0–M6`（外置 rx-shelf `:343-350`）+ `fhesMemberLevel()`（`:7770-7775`）+ `fhesMemberProgress()`（`:7776-7783`）+ `LEI_TIERS L1–L5`（`:6468-6474`，已 `VOIDED_BY_RS_V1`）。

## 2. E2+C5：会员中心 `renderMemberCenterBox`（:4453-4485）

### 当前状态（客户可见，两个入口）
- 入口一：「我的」`switchHomeSub('mine')`→`renderMine`:4372→`:4449 renderMemberCenterBox('mineMemberBox')`。
- 入口二：能量站→会员子页 `#psMemb`(:471-473)→`switchProdSub('memb')`(:18778)→`:18798 renderMemberCenterBox('psMembBox')`。
- 当前展示 M0–M6 + L1–L5 双轨混合，`priceTier` 为"自查档¥199起/专项档¥680起/家族顾问档¥9800起/运营顶档"，与 TIERS 报价冲突。

### 逐行替换表（函数体 :4457-4482）
| 行 | 原文要点 | 改为 | 口径 |
|---|---|---|---|
| :4457-4461 | `_mTier/_mTotal` 由 `computeLEI` 推 1-5 | 保留计算（进度行仍用），但不再作价格档数据源 | 能力/价格分离 |
| :4462-4463 | `_mb=fhesMemberLevel(_mTier,_refCount)` / `_mp=fhesMemberProgress` | `_mb` 改由 `currentTier()` 取档对象；`_mp` 保留（能力进度用） | E2 解绑 |
| :4464-4465 | `_unlockHtml` 从 `_mb.unlock` 拆 SKU | 改用 TIERS `desc` 的权益文案呈现（或保留 SKU badge 逻辑但数据源换档对象） | C5 |
| :4466 | `会员中心 · '+_mb.level+' '+_mb.name+'` | `会员中心 · '+档.name`（TIERS 名），无 M 级 | C5 |
| :4467 | `当前状态 LEI xx · L?级` | `能力状态 LEI xx · L?级`（标签中性化，值保留为能力切片） | 保留进度 |
| :4468 | `会员权益 '+_mb.benefit` | 改 TIERS 档 `desc`（7档权益） | C5 |
| :4469 | `已解锁 '+_unlockHtml` | 保留（SKU badge 不违规） | 保留 |
| :4470 | `价格档 '+_mb.priceTier` | `价格档位 '+档.price`（TIERS 报价） | C5 核心 |
| :4471-4473 | `对应状态档 '+_mcl.name`（P1-01） | 保留（能力状态旁证，不冲突） | 保留 |
| :4474-4476 | 到期日 | 保留 | 保留 |
| :4477 | 复测建议 | 保留 | 保留 |
| :4478/4479 | `升级进度 距…还需提升 LEI N分 / 已达当前体系顶阶` | 标签改 `能力进阶`；文案去"顶阶"改 L5 能力口径（`已达能力最高阶段`） | 标注能力非价格 |
| :4480 | `_mTier>=5 && _refCount<1` → `已达当前体系顶阶；转介绍与内容共创权益…` | 删除此行（`_refCount` 恒 0 永不触发，且 M6 话术应清） | 去 M6 话术 |
| :4481 | 查看完整「我的」按钮 | 保留 | 保留 |

**边界**：`:4478/:4479` 是批次2与批次3交接点，本批次改写属计划内，非回滚批次2。

## 3. E3：会员话术散点（函数外，客户可见）

| 行 | 原文 | 改为 | 判据 |
|---|---|---|---|
| :4765 | `<span class="pl">会员级</span><span class="pv">'+(_ml?(_ml.level+' '+_ml.name):'-')+'</span>` | `<span class="pl">价格档位</span><span class="pv">'+(currentTier()?currentTier().name:'—')+'</span>`（new 方案B不加行，或方案A新增 `var _mt=currentTier()`） | `_ml=fhesMemberLevel(_tier4,0)` 改后无引用则删；`_mp`（:4762）保留供 :4766 |
| :4766 | `LEI 进阶 … 已达顶阶` | 标签明确 `能力进阶（非价格档）`；"已达顶阶"→"已达能力最高阶段" | 标为能力 |
| :5334 | `会员等级：<b…>'+_mt.name+'</b>　对应状态档：<b…>'+(_ml?_ml.name:'—')` | 标签 `会员等级：`→`价格档位：`；值 `_mt.name` 已是 TIERS（不动）；"对应状态档"是能力切片保留 | 标签统一 |

**保留不改（泛称/资格/三档服务价格）**：`:422/:425` 会员体系泛称、`:439-441` 自查¥199起/专项¥680起/家族顾问¥9800起（三档服务定价，用户明确保留）、`:4476` 到期日、`:5738/:11605/:11623` 泛称、`:23745/:23790` 连续会员专享资格、L1–L5 能力段位（批次2已裁决）、全部 `VOIDED_BY_RS_V1` 注释。

**三档服务价格 vs 会员7档判据**：看数据归属容器不看数字。`FHES_SKU.price`（¥199/¥680/¥9800）是按项服务定价，不改；`TIERS.price`/`_mb.priceTier` 是会员档位定价，按7档统一。数字相同≠口径相同。

## 4. 外置 rx-shelf 中性化（客户可见漏点）

| 文件:行 | 原文 | 改为 |
|---|---|---|
| rx-shelf `:21` | `gift:'转介绍成1人→M6 生态合伙人'`（经 `:88` 方案书客户可见） | `gift:'转介绍成1人→年度服务权益'`（去 M6 硬编码，中性；不改价） |
| rx-shelf `:343-350` | `FHES_MEMBER M0–M6` 的 `priceTier`（自查档¥199起/专项档¥680起/家族顾问档¥9800起/运营顶档） | 全部改 `'—'` 或中性描述，去与 TIERS 冲突的价格 |
| rx-shelf `:350` | M6 `name:'生态合伙人'`, `benefit:'共益裂变 + 推荐返佣 + 内容共创'` | name 中性化（如 `顶阶用户`），benefit 去"推荐返佣/内容共创"营销话术 |

改后 `fhesMemberLevel()` 在客户端无客户可见调用点（:4462/:4761 均已改），FHES_MEMBER 仅作防御性中性化，防未来复用漏出。

## 5. 门禁锁刷新清单（rx-shelf 内容变 → 内容指纹变；文件名后缀 `7c4e1a9b3f2d` 稳定不改）

1. 主包 `:551` `<script src="fhes-rx-shelf.7c4e1a9b3f2d.js?v=c528b10b">` → `?v=<新md5前8>`。
2. `_preflight_local133.js:179` `rx-shelf ?v=c528b10b` 断言 → 新值。
3. `_qa_evalp0_indep/verifyA.js:23` rx-shelf 条目 md5 全值+字节 → 新值；`:50` `rxTag ?v=c528b10b` → 新值。
4. `_qa_evalp0_indep/verifyA.js:18-19` A1 主包 md5/bytes → 新值（family.html 改了）。
5. `_qa_a1a3/A_fingerprint.js:30` client EXP md5/bytes → 新值。
6. `fhes_release_gate.js` 的 `?v=`↔md5 是动态断言，自动适配，**不改**。
7. `_verify_webclient_slot.js` ASSETS 按文件名（不带 ?v），**不改**；contract_points.json **不改**。
8. 已知过期红非本轮引入：`_qa_a9_align/:112` 期望 `1e0375d9`、`_qa_d67f2/A_static.js:81`+`B_lib.js:255` 期望 `1e0375d9`、`verifyA.js:89` A2 依赖旧基线——一律不刷，报告中标注。
9. rx-shelf 改后 3 目录 cp -p 全等；family.html 改后 7 副本 cp -p 全等、纯 CRLF。

## 6. 字节预估

- family.html：会员中心重构（去 LEI 推导/双轨）净减；话术微调净 ±几十 B；整体预计净减或 +<500 B。rx-shelf 内容变但独立文件不计入 family.html 闸。
- 资产闸余 5,214 B，无需外置腾位。

## 7. 验收判据

- 7 副本 md5/字节全等、纯 CRLF（loneLF=0、末 0x0D）；rx-shelf 3 目录全等、`?v=`==md5前8。
- 客户可见面无 M级名（M0–M6/生态合伙人/共益会员）、无冲突价格档（¥199起/¥680起/¥9800起/运营顶档出现在会员档位字段）；会员中心显示 TIERS 7档 name/price/desc。
- 三档服务价格（自查¥199起/专项¥680起/家族顾问¥9800起）保持不动。
- 门禁：A_fingerprint、webclient_slot、verifyA（除已知 A2）、preflight_local133 全绿；总闸 asset_query_version_match checked=8 全匹配。
- 独立 QA 变异真红零假绿；授权后部署 + 线上 8 资产逐字节取证 + 会员中心/方案书话术在线核验。
