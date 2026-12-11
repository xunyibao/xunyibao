# FHES chatHome 侧栏改造 · 上线取证回执（2026-12-11）

## 一、结论
已上线，链接不变：https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY
线上 HTTP200 / 2,005,139B / md5 `cff25c64`，与本地产物逐字节全等。旁链顾问端 `xunyibao-test` HTTP200 未受影响。

## 二、本轮落地（设计稿 V2 三项侧栏补充）
| 补充 | 实现 | 数据源 |
|---|---|---|
| ① 快测放左栏 | 侧栏顶部琥珀卡「快测 · 34 项自查 / 约 3 分钟」，点击 `chatHomeTest()` 走真自查 | 复用既有真入口 |
| ② 任务及进度 | 5 项（个人资料 / 家庭信息 / 34项快测 / 探微测评 / 邀请家人），完成数/5 进进度条 | `curUser()` + `onboardState()` + `memberAssessment('me')` + `memberTanwei('me')` 真实判定 |
| ③ 能量场得分+引导 | 五层（体觉行社环微条+真实分）、六维（六指数真实微条）、家庭能量场（需家人测评聚合）；各带「如何获得 / 去测评 / 邀请家人完成」链接 | `layerScore('me')` + `memberTanwei('me').indices` 真实值；无数据明确「未测评」 |

## 三、硬约束兑现
- **不动 `chScript` 任何函数体**：对话引擎（`chatHomePick`→`fhesAgentOpen`）、标签版摘要（`chatHomeBrief`）、跳转、登录闸、上轮三修复（`myPathUi`/`fhesHomeChrome`）、rel 成果全部保留（线上 marker 均命中）。
- **不造假**：无数据的五层/六维显示「未测评 + 去测评」，家庭能量场恒「需家人测评 + 邀请」，进度无数据 0/5；明确声明「不推算、不补齐、不编造」。
- 未碰顾问端 / relay / 模型；未部署 family-health 老链。

## 四、验证
- 语法：`chScript`(10546) + `chV2Script`(6147) 均 `node --check` 通过。
- DOM stub：**48 PASS / 0 FAIL**（有数据态 / 无数据降级 / 抽屉 / 登录闸 / 上轮成果保留）。
- 变异零假绿：**TRUE**，10 个变异体（侧栏DOM/快测指向/任务容器/得分容器/五层源/六维源/进度计数/无数据降级/抽屉/不造假声明）逐一篡改均被精确定位捕获。
- CRLF：bareLF=0（26616 CRLF）；四副本逐字节全等 `cff25c64`；体积 +15,360B。

## 五、动码与回滚
- 基底 `27bbc986` → 产物 `cff25c64`。清单 `FHES_chatHome侧栏改造_动码清单_20261211.md`。
- 备份 `_bak_chv2_20261211_002500/`（双副本四文件）；如需回滚用该备份整目录重部署。
- 注入脚本 `_chv2_inject.py`；验证 `_chv2_verify.js` / `_chv2_mutant.py`。
