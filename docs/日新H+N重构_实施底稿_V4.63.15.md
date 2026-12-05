# 日新自查 H+N 重构 · 实施底稿 V4.63.15

> 合并两份评估底稿（日新测评重构_跳过已问三级分类与四模块分数统一汇总 + A+B链均衡重抽_vs_跳过已问统一汇总）为实施稿。  
> 用户拍板：用 H+N 组合部署日新自查。

## 0. 设计决策（已定）

| 项    | 决策                                                            |
| ---- | ------------------------------------------------------------- |
| 日新组卷 | 跳过已问三级分类（l3）；首次全量基线 N / 常态周期 H 卷 18                           |
| N 基线 | 问所有未被「探微+问道+家道六维」覆盖的 l3（动态计算，典型 ~71 题）                        |
| H 卷  | 固定 18 题（家庭4+家族5+本源3+身体2+关系2+事业2），六指数各 ≥2，家庭/家族主责              |
| 统一汇总 | 日新结果页顶部出「四模块统一汇总」：探微/问道/日新（六指数加权口径）+ 家道六维（时气形神场空加权），取各模块综合分均值 |
| 合规改词 | 2 题走运行时文本覆盖（不动 data 文件 md5）：FBVI0052 / FBHA0047               |
| 版本   | 客户端 V4.63.11 → V4.63.15                                       |

## 1. H 卷 18 题精确清单（构造解，0 冗余 / 6 链 / 六指数各 ≥2）

| #  | 题号       | l3        | ix        | 链  |
| -- | -------- | --------- | --------- | -- |
| 1  | FBHA0077 | 事业支持力度    | harmony   | 家庭 |
| 2  | FBHA0082 | 情绪支持水平    | harmony   | 家庭 |
| 3  | FBHA0087 | 竞争与共生平衡   | harmony   | 家庭 |
| 4  | FBHA0097 | 家庭安全感水平   | harmony   | 家庭 |
| 5  | FBAB0047 | 物质资源互助水平  | abundance | 家族 |
| 6  | FBAB0052 | 家族信息共享效率  | abundance | 家族 |
| 7  | FBAB0062 | 家族人脉资源整合  | abundance | 家族 |
| 8  | FBIN0142 | 家族归属感强度   | influence | 家族 |
| 9  | FBIN0137 | 家族责任承担平衡  | influence | 家族 |
| 10 | FBGR0012 | 人生故事连贯性   | growth    | 本源 |
| 11 | FBGR0047 | 决策判断核心标准  | growth    | 本源 |
| 12 | FBHA0032 | 直觉力培养及认可  | harmony   | 本源 |
| 13 | FBVI0012 | 血虚表现      | vitality  | 身体 |
| 14 | FBVI0017 | 血瘀表现      | vitality  | 身体 |
| 15 | FBGR0097 | 人际关系信任基线  | growth    | 关系 |
| 16 | FBIN0062 | 核心支持系统规模  | influence | 关系 |
| 17 | FBIN0007 | 市场需求与赛道前景 | insight   | 事业 |
| 18 | FBIN0022 | 系统博弈能力    | insight   | 事业 |

指数计数：harmony5 / abundance3 / influence3 / growth3 / vitality2 / insight2（全部 ≥2，无 noData）。  
链计数：家庭4 / 家族5 / 本源3 / 身体2 / 关系2 / 事业2。

## 2. 已覆盖 l3（排除集）依据（来自 \_cov7.js 实算）

- 问道已答 l3（精确同名+近名）：27 严格同名 + 5 近名（跨界生态赋能×2 / 主要能量消耗源清单 / 睡眠质量指标 / 人脉信息资源价值）。→ 运行时按 `memberWendao.answers` → `TQ_Q.l3` 动态取。
- 探微已答 l3：20 个系统级词表与 bank 零字面重叠，机制保留（运行时按 `memberTanwei.answers` → `TW_BANK.l3`），实际贡献 0。
- 家道六维覆盖（静态语义映射 15 名，全部命中 bankL3）：  
  `睡眠质量指标 / 饮食结构均衡度 / 生活方式干预力度 / 情绪表达自由度 / 快速能量恢复方法 / 情感资源支持力度 / 执行稳定性表现 / 每日精力曲线 / 休息优先级设定 / 压力耐受阈值 / 主要能量消耗源清单 / 亲密关系指数 / 情绪信号觉察能力 / 收支管理精细化程度 / 人脉信息资源价值`  
  → 仅当 `gateDone(curFamilyId())` 为真时加入排除集。
- N 池 = `WY_BANK.filter(q => !covered[q.l3])`，典型 65 l3 / ~71-75 题；六指数各 ≥5。

## 3. 代码改动点（客户端真源 publish-client-v412/fhes-workspace.html）

1. **L9529 `weiyishengPickOf`**：重写为 H/N 分流 + 运行时文本覆盖（WY_TEXT_OVERRIDE）。新增常量 `WY_H_ROLL`(18 ID)、`WY_JIADAO_COVERED_L3`(15 名)、函数 `wyCoveredL3(mid)`（探微/问道动态 + 家道静态条件）。N：取未覆盖池；H：固定 18（不套排除）。
2. **L8158 `finishWeiyisheng`**：在 `wy={...}` 增加 `mode:(prev?'H':'N')`；prev 判据保持 cycle+1 逻辑。
3. **L8203 / L8215 / L8219 `renderWeiyishengResult`**：「固定 18 题（每指数 3 题）」文案改为按 `wy.mode` 动态（N：首次全量基线·跳过已测三级分类 X 题；H：周期校准卷·家庭+家族主责 18 题）。
4. **新增 `renderWyUnifiedSummary(mid)`**：四模块统一汇总块（探微/问道/日新 via `memberTanwei/memberWendao/memberWeiyisheng` 的 `total`；家道 via `gateLoad(curFamilyId()).total`），取均值；插入 rpt-ovw 之后、rpt-interp 之前。
5. **L11113 阶段三介绍屏**：「固定 18 题（每指数 3 题）」改为按 `memberWeiyisheng(mid)` 是否存在动态文案。
6. **L1300 版本戳**：`FHES 客户端 V4.63.11` → `FHES 客户端 V4.63.15`。

> 顾问端（V4.63.14 `fe566f50`）本次不动：日新统一汇总为客户端侧能力，顾问端已通过 quick_life_results 消费家道/周自查。三副本同步仅客户端（真源→包根 fhes-workspace.html→publish-personal/family.html）。data 文件不改（合规走文本覆盖）。

## 4. 门禁与回归

- 实跑：`_check_syntax.js` / `_count_now.js`（若新增结果页 DOM 改变首屏计数则 rebaseline）/ `_preflight_local133.js V4.63.15` / `_verify_wypool_equiv.js`（三副本 data+html 等价）/ `_smoke_qbank_compliance.js`（合规 143·154 零新增）/ playwright 功能验证（N 首跑取未覆盖池、H 复跑取 18、统一汇总块出现、合规改词生效）。
- 变异测试：针对性 M（weiyishengPickOf 分支、renderWyUnifiedSummary 四模块读取）——取真实 exit，md5 精确回归。
- 已知限制：N 基线（~71 题）为单次会话完成，未做「可分两次提交」断点续答；列为后续增强。

## 5. 部署

- 同步客户端三副本 → `workbuddy_sites_deploy` 发布 `publish-personal/`（顾问端两文件保持 `fe566f50` 不变）→ `verify_online`（设 `ONLINE4604_LOCAL=1`）取证。
