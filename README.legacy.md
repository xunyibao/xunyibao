# README.legacy.md · 原 README 历史口径说明（2026-12-05）

本仓库现定位为「可运行源码包 + 资料库」。根目录 `README.md` 是首次提交（HEAD `cc20cce0416f`）时的**数据包交付说明**，其中「13 类 435 文件 / 8 个 JS 数据模块 / FHES 19 项 / 17 项异常特征」等 19/17 项口径内容，是 **V3.0（2026-08-22）历史记录**，不是当前业务现状，也不是运行入口说明。

本轮处置：

1. `README.md` **正文原样保留**，仅在顶部插入仓库定位声明（只加不删）；声明接管口径，正文中的 19/17 项陈述按历史记录阅读。
2. `LEGACY_INDEX.md` 接管陈旧/legacy 项的逐项标注：含新鲜度审计 §3 的 12 个语义陈旧文件、19 项 legacy 文件族、H-FAM-01 老码、9800 NO-GO 旧文件、旧版外置件。
3. 当前权威运行时链在 `runtime-web/`（34 项四常量唯一权威源 `fhes-data.28a5157fbb2c.js` + HTML 当前引用外置件），引用链、命名/版本陷阱与 S17 join-key 缺陷见 `runtime-web/_REFERENCE_CHAIN.md`。
4. 本轮未改动原 322 个提交文件的任何字节，也未改动 `runtime-web/` 13 个运行时文件的任何字节；新增说明文件仅用于标注，不改变历史事实。

如需了解当年数据包目录结构与字段约定，可继续阅读 `README.md` 正文，但请以 `README.md` 顶部声明、`LEGACY_INDEX.md` 与 `runtime-web/_REFERENCE_CHAIN.md` 为现状判据。
