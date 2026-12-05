# QA_退出入口修复_独立QA报告_V1.0_2026-12-04

## 0. 独立性与取证边界

- 本 QA 未参与本轮改码，以怀疑态度独立验证；未修改任何业务源码、未部署、未访问线上、未刷任何门禁锁。
- 生产文件仅以 `fs.readFileSync` 读取；M1–M4 变异全部在内存 Buffer 中构造并即时断言，未写回任何真源/副本。
- 证据脚本：`docs/_qa_mineentry/verify.js`；机器可读结果：`docs/_qa_mineentry/result.json`。
- 取证时间：2026-12-04（脚本内 UTC 时间戳 2026-12-04T08:29:23.821Z）。

## 1. 控制组逐条结论（全部 PASS）

| 编号 | 断言 | 结论 | 实测证据 |
|---|---|---|---|
| A1 | 改后三副本 md5/字节全等 | **PASS** | `fhes-workspace.html` / `family.html` / `index.html` 均 `<TOKEN_REDACTED>`、1849532 B |
| A2 | 改前基线备份 = 8303f0df / 1849396 B | **PASS** | `_bak_client_mineentry_20261204_162624/fhes-workspace.html` 实测 `<TOKEN_REDACTED>`、1849396 B |
| A3 | 纯 CRLF | **PASS** | Node Buffer 逐字节扫描：`crlf=24516`、`loneLf=0`、`loneCr=1`、`lastByte=0x0D`；未用 `string.length` / `len` 计算中文 UTF-8 字节 |
| A4 | 新按钮精确匹配且在 `.home-subnav` 内 | **PASS** | `publish-personal/fhes-workspace.html:195` 整行与规格逐字节相同；位于 `#homeSubNav`（L187–L196）内；全文件出现 1 次 |
| A5 | onclick 同时调两个函数 | **PASS** | 该行含 `switchHomeSub('mine')` 与 `switchHomeTier('mine','mineTierAcct')` |
| A6 | 仅新增一行，DELTA=136 B | **PASS** | `1849532-1849396=136`；以唯一锚点（records 按钮行）在基线 Buffer 插入 `BTN+CRLF` 后与改后文件**整文件逐字节相等**；新行出现 1 次、基线出现 0 次，无其它改动 |
| A7 | 19 个内联 script 零语法错 | **PASS** | 正则提取 19 块 `vm.Script` 全部解析通过，`errors=[]` |
| A8 | 依赖链完整 | **PASS** | 9 项子断言全真（见下） |
| A9 | 功能可达性 | **PASS（模拟执行）** | Node `vm` + 自建最小 DOM stub 跑真实函数体，9 项运行时断言全真（见下） |

A8 子断言：`navBtn` 新增 mine 按钮存在；`logoutBtn` 退出按钮 `onclick="doLogout()"`；`doLogout` 含 signOut + 清 session（`localStorage.removeItem(AU.session)`）+ `location.reload()`；`switchHomeTierDef` 定义接受 `(sub,tier)` 并写 `_mineTier=tier` 且轮询 `[id^="mineTier"]`；`homeSubMap` 含 `mine:'homeSubMine'`；`acctPanel` `#mineTierAcct` 面板内确有退出按钮；`mineBranch` `switchHomeSub` 的 mine 分支调 `renderMine()`+`switchHomeTier('mine',_mineTier)`；`homeSubMine` 容器存在；`acctTierBtn` 账户安全 tier 按钮存在。

A9 运行时链（静态函数体 + DOM stub，非真浏览器）：点击新按钮 → `switchHomeSub('mine')` 使 `#homeSubMine` 去隐藏、`#homeSubMain` 隐藏、触发 `renderMine()`（`__renderMineCalled=true`）→ 首次 `switchHomeTier('mine',_mineTier)` 被第二次调用覆盖，`_mineTier==='mineTierAcct'` → `#mineTierAcct` 可见、`#mineTierProfile` 隐藏、账户安全 tier 按钮 `.on` → 其内退出按钮可见。全部 9 项断言为真。

## 2. 变异测试（防假绿，均在内存副本进行）

| 变异 | 操作 | 目标断言 | 观测 | 判定 |
|---|---|---|---|---|
| M1 | 删除新增 mine 按钮整行 | A4/A5 | A4=false、A5=false；长度回落 1849396 B | **TRUE_RED** |
| M2 | 按钮 onclick 中 `mineTierAcct`→`mineTierXxx` | A5 | A5=false（A4 亦=false）；长度 1849531 B | **TRUE_RED** |
| M3 | 退出按钮 `doLogout()`→`nope()` | A8 | A8=false（`logoutBtn`、`acctPanel` 均 false）；长度 1849528 B | **TRUE_RED** |
| M4 | 插入一个 lone LF 破坏 CRLF | A3 | A3=false（`loneLf=1`）；长度 1849533 B | **TRUE_RED** |

**FALSE_GREEN = 0。**

## 3. 怀疑式追加核查

1. 结构包含关系：`#homeSubMine`（`publish-personal/fhes-workspace.html:306`）→ `#mineTierAcct`（同文件 L347）→ 退出按钮（同文件 L356），三层嵌套成立；L303 的 `<!-- /homeSubMine -->` 为基线既有陈旧注释，非本轮引入。
2. `applyNavVisibility()`（L10317）只遍历 `.tab-btn,.bn-item` 与 `[data-role]`，新按钮为 `.hs-btn` 且无 `data-role`，不会被角色可见性逻辑隐藏；`syncReportLockBtn()` 只改 `[data-sub="report"]`，不影响新按钮。
3. QA 运行前后三副本与备份 md5 复核一致，证明取证过程零污染。

## 4. 限制（不得夸大为线上结论）

- 环境无 `jsdom`，A9 采用 Node `vm` + 自建 DOM stub 模拟执行，属强静态/运行时证据，**不等同真浏览器点击**。
- 未做线上取证；`doLogout()` 内含 `confirm()` 确认弹窗及既有 signOut/reload 行为未在本次改动面内，未做真浏览器端到端确认。
- 结论仅覆盖本轮新增一行及其依赖链，不背书历史问题。

## 5. 结论与部署闸口意见

**VERDICT = PASS**（控制组 9/9 PASS；变异 4/4 TRUE_RED，FALSE_GREEN=0）。

**部署闸口意见：同意进入部署闸口（本地放行）。** 上线后必须补只读取证：三副本线上 md5 必须等于 `<TOKEN_REDACTED>`；真浏览器确认首页出现第 5 个「账户安全」子导航、点击后退出登录按钮可见、点击退出能完成 signOut + reload 并回到可重新登录云端状态。任一不符即回滚，不得放行。

## 6. 末尾指纹

- 改后三副本（`publish-personal/fhes-workspace.html`、`family.html`、`index.html`）：md5 `<TOKEN_REDACTED>`，字节数 `1849532`。
- 改前基线（`_bak_client_mineentry_20261204_162624/fhes-workspace.html`）：md5 `<TOKEN_REDACTED>`，字节数 `1849396`。
- 证据脚本 `docs/_qa_mineentry/verify.js`：md5 `<TOKEN_REDACTED>`。
- 机器结果 `docs/_qa_mineentry/result.json`：md5 `<TOKEN_REDACTED>`，字节数 `2685`。
