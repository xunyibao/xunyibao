# FHES 客户端安全 compress 压缩 · 动码清单（2026-12-12）

> 基线：`536a992111ed04d28d95bc9abd31c03a`（2,065,477 B，瘦身版已上线态）
> 备份：`_bak_slimcompress_20261212_143803`（回滚 `536a9921`，双副本全等）
> 路线：路线 A（唯一零功能损失路径）——逐 script 块 terser `compress:{}` + `mangle:false`
> 状态：**待动码 → 验证态 → 真机回归 → 授权部署**

## 一、取证依据（为何禁止改名）

| 取证项 | 数量 | 后果 |
|---|---|---|
| 内联事件（onclick 等）调用函数且有定义 | 405 | mangle 顶层必失效 |
| `window.XXX` 引用 | 100 | 跨块契约断裂 |
| 跨 script 块引用名字 | 434（35/36 块存在） | 逐块改名必断链 |

→ **`-m --toplevel` / `mangle` 绝对禁用**。仅用 `compress:{}` 默认档（不改名、不删顶层定义）。

## 二、压缩边界

1. 只处理内联 `<script>` 块（跳过带 `src` 的外链块，外部 JS 不动）。
2. 每块独立 `terser.minify(body, {compress:{}, mangle:false})`；仅当输出更短才替换；失败/空输出保留原样。
3. HTML 结构、CSS、字符串内容不改写；CRLF 保真（裸 LF 归一为 CRLF）。
4. 幂等设计：已压缩块二次压缩收益≈0，重跑指纹不变。

## 三、实测收益上限（dry-run 已做）

| 档位 | 省 | HTML 预估 |
|---|---|---|
| compress 默认 | ~135KB | ~1.93M |
| passes:3 | ~136KB | ~1.93M |
| unsafe | ~140KB | ~1.93M（有风险，不采用） |

→ 采用默认档，目标 ~1.93M。距 1.5M 仍差约 430KB，属题库/底库/产品库数据体量，需削功能才能达成，本轮不做（见方案文档路线 B）。

## 四、验证门禁（四件套 + 取证）

| # | 门禁 | 判定 |
|---|---|---|
| 1 | 逐块 terser 规范化等价：原块与压缩块各自规范化后逐字节一致（36/36） | 语义零变化 |
| 2 | 405 个内联函数名 100% 存活 | onclick 全在 |
| 3 | 100 个 `window.XXX` 引用 100% 存活 | 跨块契约在 |
| 4 | 434 个跨块名字 100% 存活 | 跨块调用在 |
| 5 | 关键功能锚点（chatKwScript/chatReconnectScript/chatMvpFixScript/chReturnFixScript/chMenuFixScript/MAX_SILENT=2/window.authAfterLogin=function）全命中 | 新功能未损 |
| 6 | vm.Script 全块语法校验 bad=0；script/style 标签配对一致 | 结构完整 |
| 7 | 双副本 md5 全等 + cmp IDENTICAL；裸 LF=0 | 保真 |
| 8 | 二次压缩幂等（指纹不变） | 可重复 |

## 五、回滚

`_bak_slimcompress_20261212_143803`（`536a9921`）随时可回滚；上一回滚点 `_bak_slim_20261212_134629`（`d33d9549`）。
