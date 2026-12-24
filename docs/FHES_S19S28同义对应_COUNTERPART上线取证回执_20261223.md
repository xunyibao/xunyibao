# FHES S19↔S28 同义对应命名与模型云口径层上线取证回执（2026-12-23）

> 授权：主理人 11:3x 拍板命名 `S19_S28_COUNTERPART`（中文口径「运动—活动同义对应」）+「本地落地并立即整目录部署上线」。
> 依据：`FHES_S19与S28_全量对应关系复核清单_20261223.md`（12 处对照，6 同构 / 6 不对称）。

## 一、命名与口径版本
- 常量名：`S19_S28_COUNTERPART`（`COUNTERPART/1.0`），中文口径「运动—活动同义对应」。选用 `COUNTERPART` 而非 `SYNONYM`：表达「成对对应、互为参照但各自独立」，避免被误读为可合并（铁律：S19/S28 是两条独立 S 码）。
- 口径版本：`XYZMAP/1.0` → `XYZMAP/1.1`（`server.js` 零改，`/v1/model/version` 自动回显新版本）；manifest `xyzmapVer` 同步升 `XYZMAP/1.1`。

## 二、改动（仅只读登记层，主映射零改）
| 文件 | 改前 | 改后 | 改动 |
|---|---|---|---|
| `fhes-model-svc/xyzmap.js` | `a98b7049` / 6,311 B（纯 CRLF 130/0/0） | `1497b4f6` / 8,427 B（纯 CRLF 160/0/0） | 版本升 `XYZMAP/1.1`；新增 `S19_S28_COUNTERPART` 只读常量 + `module.exports` 挂载 |
| `model-manifest.json` | `2f13426b` / 336 B（纯 LF 13） | `71874aa6` / 336 B（纯 LF 13） | `xyzmapVer: XYZMAP/1.1` |
| `server.js` | `265771a0` / 36,675 B（纯 CRLF 598/0/0） | 未改 | 零改 |

`S19_S28_COUNTERPART` 内容：VERSION `COUNTERPART/1.0`、mode（只读登记不进主映射/不合并/不改三表）、a/b 身份、sameFields（13/18 同构）、diffFields（5 异）、referable（X 同归 `xing`、六链 `body`、五层 `行 action`/活动状态、案例同源 BK01 §9.2 微运动、`MC_0028` 跨引 `SPEC:exercise-H4`）、notReferable（Z 十维不对称禁止反推、QW 不对称不改权重、ITEM_ALIAS 差异不补别名）、gapRegister（5 处原无法对应漏洞）、candidates `['ear:p1','mind:p1']`、status（候选登记·待确认）、disclaimer（免责逐字）。

**零改**：`LIUGEN_MAP`、`QW_TO_SPEC_TRUTH`、`HUNPO_34_MAP`、`CH_MODEL_RULES_SEED`、`actions.js d08af67a`、`kernel.js 5ae90138`、`prompts.js 88a46266`、`concepts.js 24f45e9b`；评分内核与算法一行不动；S28/QW 仍为「登记/待确认」。

## 三、验收（全绿）
- 行尾零漂移（xyzmap.js 纯 CRLF 160/0/0、server.js 598/0/0、manifest 纯 LF 13）、`node --check` 双文件通过、模块加载 `VERSION XYZMAP/1.1` + `COUNTERPART/1.0`。
- `/v1/model/version` 本地真运行 HTTP 200 回显 `XYZMAP/1.1`+`true`，零改项全等。
- **变异反证**：把 server.js version 回显临时改为 `'MUTATED'`，断言 `xyzmapVersion==='XYZMAP/1.1'` 必 FAIL（非假绿），已恢复。
- 逆向重放逐字节回基线：`xyzmap.js`→`a98b7049`、`manifest`→`2f13426b`。
- 部署 `verified:true` / `http-service`，链接 `https://fhes-model-svc.app.workbuddy.host/?sharecode=M4RPGIZME6` / appId `tAnCM5F402F3Ri2f2fqsZG` / 沙箱全复用不变。
- **线上两轮** `/v1/model/version` `data` 20 字段逐字段一致，跃迁出 `xyzmapVersion: XYZMAP/1.1`、`xyzmapLoaded: true`；零改项线上全等（algo `FHES_SIX_SYSTEM/v1`、prompt `IPT/1.2`、rag `RAG/1.0`、actions `ACT/1.1` digest `6bd12d82e2f6605d`、concept `CONCEPT/1.0`+`true`）；health `ok`。
- 三端线上指纹零触碰：CLI `d4d3a5d3` / 2,513,190 B、ADV `088e150e` / 1,884,521 B、relay `047806b1`。

## 四、回退点与边界
- 回退点 `.xyzmap11_baseline_20261223/`（`xyzmap.js a98b7049`、`model-manifest.json 2f13426b`、`server.js 265771a0`）。
- S28 Y 六根补测 `ear:p1`/`mind:p1` 与 QW 20 项解释补充仍挂起「登记/待确认」，启用须逐项单独显式授权；`COUNTERPART` 仅登记关系与漏洞，不改任何主映射与权重。

免责：仅为生活方式自我观察参考，不构成医学或心理诊断。
