# FHES 对话赋能与失效恢复变更 · GitHub 入库回执（2026-12-12）

- 时间：2026-12-12 03:06（GMT+8）
- 授权：用户明确「把刚刚的变更内容及代码更新到 GitHub 仓库」
- 目标仓库：`xunyibao/xunyibao`（main），身份 xunyibao（owner，API 实测）

## 一、范围与清单

| 项 | 值 |
|---|---|
| 推送总数 | 27 项，4,474,614 B |
| 构成 | HTML 双副本 2（2,163,259 B×2）+ 文档 13 + 验证脚本 12 |
| 覆盖内容 | 对话赋能 MVP、就地对话两问题修复、关键词+导航补全、对话失效恢复与自动重连 |
| 远端旧 HEAD | `c5bfa7e68d45f5bc38a65800bf15d43645d4690b`（回执定稿，API 实测） |
| 敏感扫描 | 0 命中（GH PAT / fine PAT / 私钥 / 硬编码 token 四规则） |
| dry-run | batch1=25 项 148,096 B；batch2=2 项 4,326,518 B |

## 二、路径映射

| 类别 | 本地 | 远端 |
|---|---|---|
| HTML 双副本 | `_publish_relay_oldcloud_export/index.html`、`family.html`（`d33d9549`） | `runtime-web/index.html`、`family.html`（覆盖旧 `eb0eccac` 方案A版） |
| 设计/动码/回执文档 | 工作区 13 份 `FHES_*20261212.md` | `docs/*.md`（全部 NEW） |
| 验证脚本 | `_chatmvp_*` / `_chatmvpfix_*` / `_chatkw_*` / `_chreconn_*` | `scripts/2026-12-12/`（12 项全 NEW） |

## 三、推送结果（两批）

| 批次 | 内容 | 文件数 | commit | ref_http |
|---|---|---|---|---|
| docs | 文档 13 + 脚本 12 | 25 | `54e640f8e75b` | 200 |
| html | runtime-web 双页 | 2 | `53aefb7a7063` | 200 |

- **仓库最终 HEAD：`53aefb7a7063b54ee66b4da7927027b1ec689304`**（API 实测，无强推、无换仓换分支）。
- 本回执补推后 HEAD 将前移，以 API 实测为准。

## 四、全量取证（API 实测）

| 项 | 实测 | 判定 |
|---|---|---|
| 远端 HEAD | `53aefb7a7063` == 推送结果 | ✅ |
| 逐文件 blob SHA | **27/27** 与本地 manifest 一致 | ✅ |
| HTML index/family | blob `a84d522bc3b...`，2,163,259 B（git blob SHA 双页全等） | ✅ 现行态 `d33d9549` |
| 重复/冲突 | 0 | ✅ |

## 五、过程留痕

- manifest：`gh_staging_manifest_chatfix.json`；推送结果：`gh_push_results_chatfix.json`
- 脚本：`_gh_staging_chatfix_1212.py`、`_gh_push_chatfix_1212.py`
- token 经 git credential 运行时读取，不落盘、不回显。

## 六、边界

- 本轮只做 GitHub 入库，**未动线上**（线上仍 `d33d9549`，已上线态）、未改任何本地代码。
- 两批 ref_http 均 200，无强推、无换仓换分支。
