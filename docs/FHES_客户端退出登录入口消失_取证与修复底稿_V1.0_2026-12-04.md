# FHES 客户端「退出登录入口消失」取证与修复底稿 V1.0

- 日期：2026-12-04
- 触发：主理人反馈「你把客户端退出的按钮都给弄没了，导致我想重新登录云都搞不定了。」
- 状态：**只读取证完成，未动码、未部署、未刷锁。** 待主理人拍板。

---

## 一、结论先行

| 项 | 判定 |
|---|---|
| 退出按钮是否被删除 | **否**。源码与线上均完好存在 |
| 退出逻辑是否被破坏 | **否**。`doLogout()` 完整，含 signOut + 清会话 + reload |
| 主理人感受「按钮没了」的真实原因 | **入口被 IA 重构藏深**：主页子导航 6+2→4 后，通往「我的」子页的直达 tab 被删，退出按钮缩进二级/三级路径 |
| 是否 D4a/D4b 引入 | **否**。系 12-03 家主页 IA 重构（4 目录）历史遗留；D4a 仅改 L560 一行外置件引用，与导航/退出无关 |
| 线上与本地是否一致 | **是**，逐字节一致（见 §2） |

---

## 二、逐字节取证（线上 vs 本地）

线上（Node https，带 sharecode `KZGFZR2XWI`，时间戳绕 CDN）：

```
HTTP=200 BYTES=1849396 MD5=<TOKEN_REDACTED>
退出登录=2  账户安全=1  我的资料=3
data-sub=main,journey,report,records,prod,memb,prac,task,act
```

本地三副本：

```
<TOKEN_REDACTED>  publish-personal/fhes-workspace.html
<TOKEN_REDACTED>  publish-personal/family.html
<TOKEN_REDACTED>  publish-personal/index.html
1849396 B each
```

**线上 = 本地 = `8303f0df` / 1,849,396 B，三副本全等。** 字节预算：上限 1,850,000 B，余量 **604 B**。

> 说明：curl 在本沙箱返回 HTTP=000（工具/网络层问题），改用 Node https 取证成功，结论以 Node 结果为准。

---

## 三、退出按钮与逻辑（完好，逐行）

`publish-personal/fhes-workspace.html`：

- **L355**（按钮本体，位于 `#mineTierAcct`「账号安全」面板）：
  ```html
  <button ... onclick="doLogout()">退出登录</button>
  ```
- **L1190-1197**（`doLogout()`）：
  ```js
  function doLogout(){
    if(!confirm('确定退出登录？将同时退出云端账户（本机数据保留，重新登录可继续使用）'))return;
    try{var fa=fhesAuth();if(fa)fa.signOut().then(function(){}).catch(function(){});}catch(e){}
    var s=qtAcctState();s.uid=null;s.phone='';s.name='';s.boundId=null;s.boundCode='';
    try{roleLogoutCleanup()}catch(e){}
    localStorage.removeItem(AU.session);
    location.reload();
  }
  ```
- 切换云端账户：`qtAcctSwitch()` L16395-16399，`renderMineCloud()` L5300 挂「切换云端账户」按钮。

---

## 四、根因：入口被 IA 重构藏深

### 4.1 主页子导航已被砍成 4 项（无 mine）

L187-195，注释明写「V4.63.10 架构合并：子页 6+2→4」：

```html
<div class="home-subnav" id="homeSubNav">
  <button class="hs-btn on" data-sub="main"    ...>家庭看板</button>
  <button class="hs-btn"    data-sub="journey" ...>干预旅程</button>
  <button class="hs-btn"    data-sub="report"  ...>画像与报告</button>
  <button class="hs-btn"    data-sub="records" ...>记录查询</button>
</div>
```

**没有 `data-sub="mine"` 按钮**——原来通往「我的/家庭详细」的直达 tab 在这次重构中被移除。

### 4.2 但 mine 子页底层仍在

- L5405 `HOME_SUB_MAP` 仍含 `mine:'homeSubMine'`
- L5439 `switchHomeSub('mine')` 仍会 `renderMine()`
- L305-358 `#homeSubMine` 及 5 个 tier 面板完整存在，`#mineTierAcct` 含退出按钮

即：**功能没删，只是没有主导航入口能进去。**

### 4.3 残留入口（可达但藏深）

| 入口 | 位置 | 路径深度 |
|---|---|---|
| 顶部「我的」头像 → 身份面板 →「我的资料 ›」 | L134 `userChip` → L8738 → `openHomeMine()` L5474 | 3 级 |
| 会员卡内「查看完整『我的』档案与会员详情 →」 | L4461 → `openHomeMine()` | 2 级 |
| 角色中心 L1「进入个人工作台」 | L11646 → `switchHomeSub('mine')` | 2 级 |

进入 `#homeSubMine` 后还需**再点第 5 个 tier「账户安全」**（L311）才能看到退出按钮。用户主观上即为「退出按钮没了」。

---

## 五、临时绕过（无需改码，立即生效）

给主理人的即时操作指引：

1. 点页面**右上角「我的」头像**（userChip）→ 弹出身份面板；
2. 点面板顶部**「我的资料 ›」**→ 跳到「我的」子页；
3. 点该页第 5 个页签**「账户安全」**→ 即可见「退出登录」与「切换云端账户」；
4. 或：会员卡内点**「查看完整『我的』档案与会员详情 →」**直达第 2 步。

> 此路径全程用现有代码，不需部署。可立即解决「重新登录云」的阻塞。

---

## 六、永久修复候选方案（待拍板，均未实施）

| 方案 | 做法 | 优点 | 代价/风险 | 字节估算 |
|---|---|---|---|---|
| **A 恢复主导航入口** | `home-subnav` 加回第 5 个 `data-sub="mine"` 按钮「账户安全」 | 最直观，1 级可达；与既有 `switchHomeSub('mine')` 零冲突 | 改变 IA 4 目录设计决策 | ~90-120 B，余量 604 B 可容纳 |
| **B 身份面板前置** | 在 `renderIdentityPanel()` 头部加「退出登录 / 切换云端账户」两个按钮 | 不破坏 4 目录；入口在最常用头像下拉里 | 需在面板内新增 onclick 绑定 | ~150-250 B，需实测 |
| **C 最小提示** | 仅在身份面板「我的资料 ›」旁加文字提示「退出/切换账号在此」 | 改动最小 | 仍需 3 级点击，未根治 | ~40-80 B |

三方案均需走：底稿→拍板→单改真源→三副本同步→QA 真红→授权部署→线上逐字节取证→刷锁。

---

## 七、待主理人拍板

1. **是否永久修复**，以及选 A / B / C 哪个方案（或维持现状、仅用临时绕过）。
2. 若授权修复，是否同轮处理「切换云端账户」入口一并前置（与退出同区域）。
3. 授权范围仅限本地改动 + QA，还是含部署 6QA9X（部署需当轮单独授权）。

---

## 八、边界声明

- 本轮**未修改任何源码、未部署、未碰线上、未刷锁**。
- 未借机处理权威源回填、web-client 槽位、sep01 JWT 等挂账项。
- 线上取证为只读 HTTPS GET，无写操作。
