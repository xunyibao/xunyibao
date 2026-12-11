# FHES 客户端 chatHome 去重与索引下移 · 动码清单（2026-12-11）

## 一、主理人诉求
1. 图中两处内容重复：主区「先花一分钟，把基础信息备好」（个人信息 / 家庭信息 / 开始测评）与左侧栏「个人资料 / 家庭档案」重复 → **保留左边框（侧栏）**，删主区那一块。
2. 四组 21 卡（从最近困扰切入 / 今天想从哪儿聊起 / 你想拿到什么结果 / 系统自查）现压在输入框上方、界面拥挤 → **移到对话框（输入框）下方**。

## 二、改动范围（只动 DOM 结构，零函数/CSS/视觉改动）
- 基准真源：`c04a208f64978a3125d8a0185c915a9a`（index/family 双副本全等）
- 改动后：`4018fe9b236bec6c8ae863c1bcab6062`（2,014,357 B，index/family 全等）

| 项 | 操作 | 说明 |
|---|---|---|
| `chOnboard` 整块 | 删除 DOM | `<section class="ch-onboard" id="chOnboard">` 整行移除；`chatHomeOnboard()` 函数保留且有 `if(!host)return` 保护，不报错 |
| `chv3Index`（标题+四组21卡） | 整块下移 | 从 `chBrief` 之前移到 `chv3Composer` 之后、`chMorePanel` 之前 |
| `chv3Stage`（V2 视觉区） | 不动 | 大标题 / 个人-家人切换 / 探微问道微壹生三卡 / 话题 chip 全保留 |
| 侧栏 `chSideV2` | 不动 | 个人资料 `chatHomeProfile()` / 家庭档案 `chatHomeFamily()` 真入口保留 |
| 三块脚本 | 不动 | `chScript` / `chV2Script` / `chV3Script` 一行未改，全部真函数保留 |

## 三、功能零丢失取证
- 个人信息 → 侧栏「个人资料」`chatHomeProfile()`（保留）+ 侧栏任务进度区
- 家庭信息 → 侧栏「家庭档案」`chatHomeFamily()`（保留）
- 开始测评 → 顶部三场景卡（探微/问道/微壹生）+ 输入框工具栏「直接测试」+「更多」面板
- 34 项自查 → 输入框工具栏「34 项自查」`chatHomeTest()` 保留

## 四、验证结果
- 基线验证：**60/60** 全过
- 变异测试：**8/8** 全捕获（复活onboard / 索引移回输入框前 / 删组卡 / 删侧栏双入口 / 删真函数 / 破CRLF / 删V3脚本），零假绿
- DOM stub 烟测：**7/7**（三脚本语法、chip 渲染、输入框调真 LLM、onboard 缺 DOM 不报错）
- CRLF 纯、index/family 逐字节全等
- 备份 `_bak_chv3move_20261211_011000` 保留原始 `c04a208f`，可一键回退

## 五、部署闸口（已完成 2026-12-11）
- [x] 主理人显式授权部署
- [x] 部署 `_publish_relay_oldcloud_export`（static / entryHtml=index.html / domainPrefix=xunyibao-advisor-workbench / userAskedToPublish=true）
- [x] 线上取证：HTTP 200 / 2,014,357 B / md5 `4018fe9b` 逐字节全等 / chOnboard退场 / 顺序 输入框<索引区<更多面板 / 四组卡+侧栏 marker 命中 / 旁链 family.html HTTP 200
- 链接不变：https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY
