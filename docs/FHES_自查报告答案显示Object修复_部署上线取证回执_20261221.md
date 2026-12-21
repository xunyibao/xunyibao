# FHES 自查报告答案显示 [object Object] 修复 — 部署上线取证回执

- **日期**：2026-12-21
- **授权**：主理人明确指令「部署」（CLI static 一次）
- **性质**：纯前端单点解包修复上线，三朵云/后端零改

---

## 一、部署动作

| 项 | 值 |
|---|---|
| 部署方式 | CLI static（整目录 `_publish_relay_oldcloud_export`，entryHtml=index.html） |
| 部署前源指纹 | `f354c3f797b9d93f9b545d6cafbefa9b` / 2,413,907 B（解包行 L2005 已在位、导航锚点 0） |
| 沙箱 | `bf417f7ee2164cf497578ccdce7d7255`（复用） |
| 链接 | https://xunyibao-advisor-workbench.app.workbuddy.host/?sharecode=VKBTMFSNEY |
| verified | true（deployedAs: web-page，链接不变） |

## 二、线上逐字节铁证

| 校验项 | 结果 |
|---|---|
| HTTP / 体积 | 200 / 2,413,907 B |
| LIVE md5 | `f354c3f797b9d93f9b545d6cafbefa9b` |
| SRC md5 | `f354c3f797b9d93f9b545d6cafbefa9b` |
| LIVE vs SRC | **`BYTE_IDENTICAL=True`** |
| 修复行在线 | L2005 `if(v&&typeof v==="object")v=v.v;` ✅ |
| 双导航锚点 | 线上 `id=tabNav` / `id=bottomNav` = **0** |
| 删除标记 | `FHES_SINGLE_NAV_V1` 两处各 1（top / bottom） |

## 三、不退化核验（后端链路未受纯前端部署影响）

| 项 | 结果 |
|---|---|
| relay health | `fhes-sync-bridge ok (cloud=on)` / HTTP 200 |
| relay bootinfo | `{"source":"sqlite","users":8,"events":9,"sqlite":true,"cloud":true,"version":"1.1.11"}` / HTTP 200 |
| consent OPTIONS 预检 | HTTP **204**（前置放行仍在） |
| consent POST 无 token | HTTP **403**（鉴权闸口在挡，拒绝写入） |

三端零改：ADV `5964be4c` / relay `1c0a9a1c` / 灰度 `609d2b06` / model `98cf2882`。

## 四、修复内容（回顾）

专项问卷作答写入为 `ans[qi]={v:值}`（对象）；`ring1()`（服务逻辑链①现状·我的前置自述）渲染漏解包，直接 `hsc(v)=String(v)` → `[object Object]`。在 L2005 过滤行前插入唯一一行 `if(v&&typeof v==="object")v=v.v;`，与同文件 L1789 既有范式一致。数据完好，非丢失。

## 五、回退与验收资产

- 回退点：`.ring1_answer_fix_baseline_20261221/`（index `5764fb10` / 2,413,865 B + family）
- 回退方式：`cp -p` 回退点 index 覆盖真源后重部署 CLI static 一次
- 规格/本地验收回执：`FHES_自查报告答案显示Object修复_{专项实施规格_待授权,本地实施验收回执}_20261221.md`
- 注入脚本：`FHES_自查报告答案显示Object修复_注入.py`；验收：`_ring1fix_verify.js`（19 PASS / 0 FAIL）

## 六、待主理人真机确认

Ctrl+F5 强刷后进入「自查报告 → 服务逻辑链」，原 ` [object Object] ` 的答案列应显示真实作答文本（填空显示文字、选择题显示选项）。若仍异常，贴截图与控制台存储 `wb_fhes_u_<uid>_spec_<mid>` 的 `ans` 结构，据实定位，不乱改码。
