# FHES 客户端 chatHome 主区 V2 重做（真功能零丢失）动码清单 · 2026-12-11

## 一、问题定位
- 用户截图反馈「和一开始设计的页面不一样」。取证：线上渲染真源指纹 `cff25c64` 与本地部署源逐字节一致，**部署无问题**。
- 根因：上一轮「先动 chatHome」只落地了 V2 **侧栏**（chSideV2），主内容区仍是更早的 chatHome v1 四组平铺索引；设计稿 V1/V2 的主区（大标题＋个人/家人切换＋三场景卡＋输入框）从未写进真源。
- 用户二次拍板：按 V2 重做，且截图框选的四组卡（②③④⑤⑥：标题+小字、从最近困扰切入5卡、今天想从哪儿聊起9卡、你想拿到什么结果5卡、系统自查2卡）**必须保留**，不能因换视觉丢真功能。

## 二、方案（视觉到位 + 真功能零丢失）
| 区域 | 处理 | 说明 |
|---|---|---|
| 侧栏 chSideV2 | 不动 | V2 侧栏（快测/工作台/任务进度/五层六维家庭场/最近对话）原样 |
| ch-hd 旧标题块 | 替换为 V2 视觉区 | 大标题「今天，想从哪儿聊起？」+ 为我自己/为家人切换 + 探微/问道/微壹生三场景卡 + 话题 chip |
| 首登索引 chOnboard | 原样保留 | chatHomeRender() 照常渲染 |
| 四组卡 chGrp1-4（21 卡） | 原样保留 | 整体收入默认展开的「34 项主题索引」区，含 CH_G1-4 数据与 chCard 渲染，一卡不少 |
| chBrief 轻报告摘要 | 原样保留 | 五层/六维标签版摘要 |
| ch-foot 旧按钮 | 替换为底部输入框 | 输入即聊，工具栏含 34 项自查/直接测试/报告摘要/更多 |
| chScript / chV2Script | 不动 | 所有真函数体零改动 |

## 三、真实接线（新增 chV3Script 只做编排，全部接回既有真函数）
- 三场景卡 → `chatHomeGo('tanwei'|'wendao'|'weiyisheng')` → switchTab 真入口
- 话题 chip → `chatHomePick(topic,sub)` → fhesAgentOpen + 预填 aiChatIn
- 底部输入框 → `chv3Ask()` → fhesAgentOpen 真 LLM 抽屉 + 预填；空输入拦截提示
- 工具栏：34 项自查 → `chatHomeTest()`；直接测试 → `chatHomeMe()`；报告摘要 → `chatHomeBrief()`；更多 → `chatHomeMore()`
- 更多面板 7 入口（快查34项/探微/问道/微壹生/能量站/家主页/创业者）全部保留，创业者仍受 roleNavVisible 闸
- 四组 21 卡：chCard 依 item.brief/test 分别接 chatHomeBrief()/chatHomeTest()/chatHomePick()，与改造前完全一致

## 四、备份与指纹
- 备份目录：`_bak_chv2main_20261211_004200/`（index.html + family.html 均 `cff25c64`，可一键回退）
- 改造前真源：`cff25c64`（1,? B）
- 改造后真源：`c04a208f64978a3125d8a0185c915a9a`（2,014,446 B）
- index.html 与 family.html 逐字节全等（cmp 通过），CRLF 纯（换行数=CRLF 数）

## 五、验证结果（零假绿）
- 基线断言：**67/67 PASS**（新 DOM marker、三场景、V3 脚本、四组21卡完整、首登索引、摘要host、真函数接线、侧栏未动、更多面板、CRLF）
- 变异测试：**10/10 全捕获**（删场景卡/假tab/断chip对话/断LLM/V3脚本删/删四组索引/删首登索引/破坏侧栏/裸LF/删真函数）
- VM 语法检查：**3/3 PASS**（chScript / chV2Script / chV3Script）
- DOM stub 烟测：**9/9 PASS**（chip渲染、真对话入口、个人家人切换、场景触达真tab、空输入拦截、非空调LLM、预填、清空）
- md5 逐字节：index=family，备份仍原始态

## 六、待办
- [x] 主理人显式授权部署（2026-12-11 部署闸口请示，选「授权部署上线」）
- [x] 部署 `_publish_relay_oldcloud_export`（static / entryHtml=index.html / domainPrefix=xunyibao-advisor-workbench / userAskedToPublish=true），verified=true，链接不变 `?sharecode=VKBTMFSNEY`
- [x] 线上取证：HTTP200 / 2,014,446 B / md5=`c04a208f64978a3125d8a0185c915a9a` 逐字节全等 / 10 个 marker 全命中 / 旁链 family.html HTTP200
