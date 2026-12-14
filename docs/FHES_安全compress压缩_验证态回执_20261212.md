# FHES 客户端安全 compress 压缩 · 验证态回执（2026-12-12）

> 主理人指令：「就按路线 A，先删能安全省的那 135KB」
> 基线：`536a992111ed04d28d95bc9abd31c03a`（2,065,477 B，瘦身版已上线态）
> 本地成果：**`5d7808209c1e1fad2e2bd8e6e742167b`（1,929,114 B）**
> 备份：`_bak_slimcompress_20261212_143803`（回滚 `536a9921`，双副本全等）
> 状态：**验证态全绿，等主理人真机回归 + 授权部署**。线上仍为 `536a9921`，未改动。

## 一、做法（路线 A：唯一零功能损失路径）

- 逐 `<script>` 内联块（跳过 12 个 `src` 外链块）用 terser `compress:{}` + `mangle:false` 压缩，**迭代到收敛**（单轮不完全幂等，多轮再省 875 B）。
- 35/36 块压缩，1 块保留，0 失败。**不改名**——取证已证 405 个 onclick 函数 + 100 个 window 引用 + 434 个跨块名字依赖原名。
- HTML 结构/CSS/字符串不改；CRLF 保真（裸 LF=0）；HTML 注释数=0（上轮已清）。

## 二、收益

| 项 | 前 | 后 | 省 |
|---|---|---|---|
| HTML 单文件 | 2,065,477 B | **1,929,114 B** | **136,363 B（6.6%）** |
| 发布目录 | 5.1M | 4.8M | — |

距 1.5M 仍差约 429KB——属 456 题题库 + 34 项底库 + 8 项产品库的数据体量，需削实质功能才能达成，本轮不做（见 `FHES_全量onclick取证与1.5M压缩方案_20261212.md` 路线 B）。

## 三、验证（四件套全绿）

| 门禁 | 结果 |
|---|---|
| 逐块语义等价（terser 规范化 3 次后逐字节比对） | **36/36 一致，bad=0** ← 最强保真证据 |
| onclick 调用的 `window.__g1/__g2` 方法配套定义 | 10/10 方法名全命中，missingDef=0 |
| window.XXX 引用 | 100 个，countReduced=0 |
| 跨块引用名字 | 434 个，absent=0 |
| 关键功能锚点 | chatKwScript / chatReconnectScript / chatMvpFixScript / chReturnFixScript / chMenuFixScript / authAfterLogin / switchTab / chatHomeShow / chFnlOpen 全命中 |
| 语义锚点（常量内联等价） | `MAX_SILENT=2`→`i>=2` / `maxSilent:2`（terser 常量折叠，逐块等价已证明），toRelogin / 「没能自动连上」文案存活 |
| 语法 vm.Script | 双版各 36 块 bad=0；script 48/48、style 28/28 配对一致 |
| 双副本 | index==family md5 全等 + cmp IDENTICAL；裸 LF=0 |
| 幂等 | 二次压缩 extra saved=0，IDEMPOTENT=YES |

## 四、验证过程中的三处假阳性（已查实，非生产缺陷）

1. **`MAX_SILENT=2` 文本锚点消失**：terser 把常量内联为字面量 `2`（`i>=2`、`maxSilent:2`），语义完全等价，逐块规范化证明。锚点已改逻辑等价检查。
2. **6 个内联函数名（answer/back/home/member/report/skip）消失**：它们是 `window.__g1/__g2` 的对象方法，terser 把 `function answer(){}`+对象组装折叠成 `answer:function(){}`——方法仍在，且 AFTER 比 BEFORE 更完整（enter/full/side 也被规范化为显式 key）。已改用 onclick 方法配套性精确检查，10/10 命中。
3. **定义集合减少 1002 个**：compress 内联局部函数/规范化对象方法的正常结果，逐块语义等价已证零功能损失。

## 五、回滚

`_bak_slimcompress_20261212_143803`（`536a9921`）。上一回滚点 `_bak_slim_20261212_134629`（`d33d9549`）。

## 六、真机回归清单（部署前建议）

1. 对话框输入「心累」「去探微」「查报告」→ 关键词 + 导航直达；
2. 会话过期 → 自动弹登录框、短信验证码 → 验证后回到对话；
3. 右下角返回浮标 → 清场回首页；
4. 「为家人」主区换屏、家庭会议打卡入口；
5. 「我的」账号菜单、激活码后服务互动界面；
6. 更多菜单 5 项跳转。

脚本：`_slim_compress_apply.js` / `_slim_compress_verify.js` / `_slim_audit_onclick.py` / `_slim_crossblock.py` / `_slim_compress_probe.js`；取证 JSON：`_slim_onclick_audit.json` / `_slim_crossblock.json`。
