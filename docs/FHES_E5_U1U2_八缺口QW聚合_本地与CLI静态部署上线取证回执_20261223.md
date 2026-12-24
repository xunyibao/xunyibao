# FHES E5 · U1 本地落地 + U2 CLI 静态部署上线取证回执

> 日期：2026-12-23（18:3x–18:5x）　编制：星衡
> 授权：主理人 17:58 逐条批复《FHES部署逐条批复单_20261223.docx》——G1/G3–G8/U1/U2 全项同意 +「确认全项同意·串行推进」。
> 依据：`FHES_34项_QW六指数_E5八组_授权底稿_20261223.md`、`FHES_34项_QW六指数多因素绑定_E1定案_20261223.md`、`FHES_34项_QW六指数_E5近义组多因素绑定_定案_20261223.md`。
> 范围：**仅 CLI 静态一 end**；ADV/relay/模型云/Excel V1.5 全零改。G2 已归 R0–R3 执行，U1 不重复。

## 一、落地内容（E5 G1/G3–G8 八组 QW 缺口，按 E1 多因素绑定纯追加）
8 个 QW 缺口项＝`S04 digestion` / `S20 bowel` / `S22 nutrition` / `S23 rhythm` / `S27 stamina` / `S28 activity` / `S31 loneliness` / `S32 eye`。
按 E1「一项＝主绑定＋多因素/情境关联」聚合到六键，**仅追加去重、不改既有顺序、不删既有锚点**：

| 六键 | U1 新增 sid（按 E1 聚合） |
|---|---|
| harmony | digestion, bowel, nutrition, rhythm, loneliness, eye |
| vitality | digestion, bowel, nutrition, rhythm, stamina, activity, eye |
| growth | stamina, activity |
| abundance | digestion, bowel, nutrition, rhythm, loneliness |
| insight | eye |
| influence | loneliness |

- 仅改 `QW_TO_SPEC_TRUTH` / `QW_TO_SPEC` / `QW_REASON` 三表；`QW_REASON` 对 `vitality`/`abundance`/`influence` 三键最小保守扩写「可按需完成相关前置自查」（与 R1 的 `harmony`/`growth`/`insight` 风格统一，六键一致）。
- 既有 6 锚点（含 R1 补入的 `addiction`/`substance`）恒保留；`TW_SPEC_TRUTH` 运行时真值源不变；算法/评分内核/三轴主映射/免责尾句一行未改；红线词（疗效/治愈/诊断/治疗/好转/排毒/瞑眩/六维/五层/时气形神场空）增量 0。

## 二、U1 本地验收（全绿）
| 项 | 结果 |
|---|---|
| 指纹 | `afefb954`/2,513,651 B → **`b49de4f1`/2,514,203 B**（delta +552） |
| 行尾零漂移 | CRLF6301 / 裸LF63 / 裸CR96（与 U1 基线全等） |
| 契约与纯追加 | 两表六键既有前缀逐键全等、顺序不变，新增项精确等于 E1 聚合 |
| 三表之外全文逐字零改 | PASS（算法 `quickHealth5`/`specSeverity`、`HUNPO_34_MAP`、`LIUGEN_MAP`、`CHAIN6`、`TW_SPEC_TRUTH` 生成链、S15/S29 C级 draft、免责尾句、既有 A/B 规则全等） |
| script 块语法隔离 | 90 块 / 0 错 |
| 变异反证 | 抹除 `insight.eye` 后断言成功捕获回退（非假绿） |
| 双向逐字节重放 | 逆向回 `afefb954` YES；正向得 `b49de4f1` YES |
| 本地真 DOM（Chrome+CDP） | **19 PASS / 0 FAIL**（8 缺口项两表真 DOM 全落 + R1 既有保留 + 红线词 0 + 免责逐字 + `quantOf` 在链） |

## 三、U2 CLI 静态部署上线取证
- 部署参数同 R2：`directory=_publish_relay_oldcloud_export` / `language=static` / `entryHtml=index.html` / `domainPrefix=xunyibao-client`；`verified=true` / `deployedAs=web-page`；沙箱 `bf417f7e…`、appId `wbapp_lrDReXkYidh0zgWetbmYVG`、分享链接全复用不变。
- 链接：https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY
- 管理入口：**前往「设置—数据管理—应用」中管理**

| 项 | 结果 |
|---|---|
| 改前线上/U1 基线 | `afefb954` / 2,513,651 B（与 `.e5_u1_baseline_20261223/cli_index.html` 逐字节全等） |
| 改后线上（r1/r2 两轮独立抓取） | **`b49de4f1` / 2,514,203 B** |
| cmp r1 ↔ r2 ↔ 本地 SRC | YES / YES；cmp r1 ↔ 基线 = NO（确已切换） |
| 行尾零漂移 | CRLF6301 / 裸LF63 / 裸CR96 |
| 线上真 DOM（Chrome+CDP） | **14 PASS / 0 FAIL**（8 缺口项线上真 DOM 全落 + R1 既有保留 + `TW_SPEC_TRUTH` 零波及 + `QW_REASON` 六键红线词 0 + **`FHES_QUANT.quantOf` 线上 vs 基线逐值完全一致** + 免责尾句逐字） |

## 四、零改项线上回归（全等）
| 项 | 结果 |
|---|---|
| ADV 线上 | `088e150e` / 1,884,521 B（未变） |
| relay `/api/health?sharecode=7JURFAAY5E` | `fhes-sync-bridge ok (cloud=on)`（E 盘 `047806b1` 未改） |
| 模型云 `/v1/model/version` | `XYZMAP/1.1`+`true`、`CONCEPT/1.0`+`true`、`ACT/1.1` digest `6bd12d82e2f6605d`、`FHES_SIX_SYSTEM/v1`、`IPT/1.2`、`RAG/1.0`（server `265771a0` / manifest `71874aa6` / xyzmap `1497b4f6` / actions `d08af67a` / kernel `5ae90138` 全零改） |
| Excel V1.5 | 零改 |

## 五、回退与边界
- 回退点 `.e5_u1_baseline_20261223/cli_index.html` = `afefb954`（逐字节等于本轮改前线上态，可逆向回退）。
- G2 归 R0–R3 已执行，U1 仅处理 E5 G1/G3–G8 八组 QW 缺口；本轮仅解释/核验口径层，不改评分内核、不升格 C 级 `evidence`、不硬填留白 `path`、不对客诊断、不写疗效。
- 真机专人验收为既有质量边界，线上 DOM/契约全绿不得替代真机 Pass。

免责：仅为生活方式自我观察参考，不构成医学或心理诊断。
