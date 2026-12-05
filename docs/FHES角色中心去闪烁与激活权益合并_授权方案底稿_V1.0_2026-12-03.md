# FHES 角色中心去闪烁 + 激活权益合并 · 授权方案底稿 V1.0

日期：2026-12-03
范围：客户端 6QA9X 静态源 `publish-personal/fhes-workspace.html` + 外置件
状态：**只读取证完成，待主理人拍板；未改真源、未部署、未线上写**

---

## 0. 用户原话

```text
1.@image#1:Clipboard_Screenshot.png 这个地方不停的刷新，晃眼睛。另外这个地方与能量站里面的激活权益能否合并一下，两个地方实际上说的是一个事情。
2.@image#2:Clipboard_Screenshot-1.png 这个弄个按钮可查就好了，别再直接显示了。
```

截图1：角色中心面板（"角色中心 · 切换身份使用其他产品"），4 角色卡带"阶段 · XX"进度条（32%/27%/26%/36%）、"进入工作台 / 输入授权码开通"按钮。
截图2：家庭数据变更留痕（fid 审计日志）长列表，一条条 `report_render · <EXAMPLE_UID>` 直接铺满屏。

---

## 1. 真源基线与字节闸（Node Buffer 实测，非自报）

| 项 | 值 |
|---|---|
| 真源 | `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/publish-personal/fhes-workspace.html` |
| md5 | `<TOKEN_REDACTED>`（三副本全等） |
| 字节 | 1,849,753 B |
| 闸上限 / 余量 | 1,850,000 B / **247 B** |
| CRLF | cr=24521 / 对=24520 / loneLf=0 / loneCr=1 / 末字节 0x0D |
| 外置件 homeia | `fhes-homeia.46a4d0e4.js` = `<TOKEN_REDACTED>` / 6030 B |
| 外置件 rs-fw | `fhes-rs-framework.065b9e1955b3.js` = `<TOKEN_REDACTED>` / 24656 B（HTML L549 唯一引用） |

字节闸极紧（余 247 B）——**任何 HTML 内改动必须净增 ≤ ~200 B**，超出部分须走外置件或先瘦身腾字节。

---

## 2. 问题A：角色中心"不停刷新晃眼"根因链

### 2.1 面板构成
- 渲染函数 `renderRoleCenterHtml()` L11588–11606，卡片构造器 `roleCenterCard()` L11573–11587。
- 挂载于 `renderMine()` L4382–4386：`_rcHost.innerHTML=renderRoleCenterHtml();`（整段重建）。
- 位于 `#homeSubMine`（"我的"→家庭详细子页），非首页常驻。
- **进度条不在 HTML 真源里**：由外置 `fhes-rs-framework.065b9e1955b3.js` 的 `renderRsStageBadge()` L256–282 运行时注入 `.rs-stage`；百分比 `fhesRsProgress()` L205–212 按角色数据权重计算（32/27/26/36 为真实数据，非硬编码）。

### 2.2 三层根因（可追溯，唯一可达链）
1. **重建销毁守卫**：`renderMine()` L4385 每次整段 `innerHTML=` 重建 → 4 个 `.rs-stage` 及其 `_rsSig` 签名守卫一起销毁。
2. **全局 observer + 自写入**：外置件 L294–307 挂 `MutationObserver`，`obs.observe(document.body,{childList:true,subtree:true})`（监听整个 body）；任何 DOM 变动 60ms 去抖后跑 `renderRsStageBadge()`；新盒子无 `_rsSig` → 必走 L279 `box.innerHTML=` 重建 4 条进度条；该写入本身又是 mutation，再触发一轮（靠 L277 守卫收敛为约 2 轮/次）。
3. **心跳持续制造 mutation**：
   - `setInterval(syncStatusUI,1000)` L19346 → 每秒重写 `#syncStatus`
   - `startGlobalSync()` L19340 → 每 2.5s `globalSync(true)` → L19726/L19260 `renderMine()`（云 ts 前进/新报告时）
   - `startHomeBeat()` L19215 → 每 3s `renderDashboard()`（多次 innerHTML 重写）
   - `startFamilyBeat()` L19232 → 每 20s `famCloudVerify(0)`
   - `renderMine()` 自激 L4363：`svcGrantPull().then()` 在授权变化时二次调用（通常收敛 2 次）

**结论**：进度条被"销毁→重注入"反复触发，内联样式无 transition，"跳动"来自元素被重建而非 CSS 动画。治本须切断"重建销毁守卫"或"全局监听"。

### 2.3 治本方案（二选一，待拍板）

**方案 A（推荐）—— HTML 侧加签名守卫，不动外置件：**
把 L4385 改为：
```js
var _rch=renderRoleCenterHtml();
if(_rcHost._sig!==_rch){_rcHost._sig=_rch;_rcHost.innerHTML=_rch;}
```
- 效果：开通状态不变时 `renderRoleCenterHtml()` 返回字符串相同 → 不重建 → `.rs-stage` 盒子与 `_rsSig` 保留 → observer 即便被其它心跳触发，L277 守卫也能挡住无谓重写 → 晃眼消失。
- 进度条数据真变化时：外置件对存活盒子比较 `_rsSig`，仅 pct 变化才更新（正确行为保留）。
- 成本：改 1 行，净增约 **+62 B**，不动外置件 hash、不动文件名。
- 风险：`renderRoleCenterHtml()` 返回值必须稳定（无时间戳/随机）；经核 L11588–11606 只依赖 `curUser/canShowLevel/canShowSvc/evStore().roleIntent`，稳定。

**方案 B —— 外置件侧治本：**
- B1：把 `_rsSig` 守卫从可替换的 `.rs-stage` 盒子移到不可替换的 `.rc-card`（外置件 L277–279）；
- B2：observer 监听范围从 `document.body` 收窄到 `#mineRoleCenterHost` + `#rolePageLayer`。
- 效果：更彻底，但改外置件须重算 md5、改文件名 hash、改 HTML L549 script src（净字节 0，但动件多、回归面大）。

---

## 3. 问题A′：角色中心 与 能量站"激活·权益"合并

### 3.1 重叠与差异（只读取证）
| 维度 | 角色中心（截图1） | 能量站"激活·权益"（L477–492） |
|---|---|---|
| 角色码开通 | 有：`openRoleCodeModal()` L11579 | 有：`openRoleCodeModal()` L490（**同一函数**） |
| 4 角色开通状态 / 进度条 | 有 | 无 |
| 进入工作台 / 探索产品 | 有 | 无 |
| 产品码核销（订单/手机/产品码） | 无 | 有：`activateVerify()` L484 |
| 底层数据源 | `ROLE_GRANT_KEY` | 同 `ROLE_GRANT_KEY` + 权益键族（同源） |

**判定**：用户说"说的是一个事情"在**角色码开通**这一条上完全成立（同函数、同数据键）；但两者并非完全等同——角色中心还承担"身份切换/工作台入口"，能量站还承担"产品码核销"。**属部分重叠，合并方式需主理人拍板。**

### 3.2 合并方案（待拍板方向）

**方向甲（推荐）—— 能量站收敛到角色中心（弹页复用）：**
把 `#actRoleCard`（L487–491）从"激活角色权益码"卡改为"打开角色中心"卡：
```html
<div class="card" id="actRoleCard">
  <div class="card-title">角色中心 · 开通与切换</div>
  <div style="...">查看 4 个角色开通状态与阶段进度，输入角色权益码开通，或进入对应工作台。</div>
  <button class="btn-pri" style="background:var(--color-brand-deep);width:100%"
    onclick="window.__homeia.openFullSheet('角色中心 · 切换身份使用其他产品',renderRoleCenterHtml)">打开角色中心 →</button>
</div>
```
- 效果：开通角色码入口统一到角色中心（全屏弹页，含 4 卡 + 进度条 + 工作台入口）；能量站只保留"产品码核销"（那是另一件事）。
- 复用 `window.__homeia.openFullSheet()`（homeia L20–50，已导出 L124），零新建容器、零复制渲染逻辑。
- 成本：约 **+60~100 B**。

**方向乙 —— 角色中心收敛到能量站：** 把角色中心"输入授权码开通"按钮改为跳能量站激活权益；但会丢失角色中心的身份切换/工作台语义，且 #psAct 是静态 HTML，改动更大，不建议。

**方向丙 —— 双向互链 / 只做晃眼不合并：** 保留两处，各加跳转按钮；或本轮只治闪烁，合并另议。

---

## 4. 问题B：fid 审计日志改按钮弹页

### 4.1 现状（只读取证）
- 渲染函数 `renderFamilyAudit()` L1679–1693：直接输出"家庭数据变更留痕（fid 审计日志）"标题 + 最近 30 条 `时间 · action · by` 列表。
- 唯一调用点 L1677：`}).join('')+renderFamilyAudit();`（内联追加在家庭成员列表末尾，故满屏铺开）。
- 数据源：`load(fidAuditKey(fid))`（localStorage），倒序取 30 条。

### 4.2 改造方案
把 `renderFamilyAudit()` 从"直接铺列表"改为"一行按钮"：
```js
function renderFamilyAudit(){
  try{
    var fm=famData(),fid=(fm&&fm.id)||'';if(!fid)return '';
    var n=(load(fidAuditKey(fid))||[]).length;
    if(!n)return '';
    return '<div style="margin-top:14px;border-top:1px dashed #E2E8F0;padding-top:10px">'
      +'<button type="button" class="mini-btn" onclick="window.__homeia.openFullSheet(\'家庭数据变更留痕（fid 审计日志）\',renderFidAuditSheet)">查看家庭数据变更留痕（'+n+' 条）→</button></div>';
  }catch(e){return ''}
}
```
`renderFidAuditSheet()`（大 HTML 体，约 20 行）放**外置件**（homeia 或新小件），把原 L1683–1690 的列表逻辑原样迁入，避免撑爆 247 B 余量。
- 成本：HTML 侧删长列表、加按钮，净变化约 **+60 B**（外置件不占闸）。
- 风险：见 §5。

---

## 5. 风险与注意点

1. **`openFullSheet` 的 `__rp=1` 不可逆**：homeia 打开弹页时置 `window.__rp=1` 阻断 `openReportView` 2.5s 重试，但 `closeReportView()` 不重置 `__rp`。本轮两个弹页（角色中心、fid 日志）会置该标志；若用户在同会话随后点"正式报告"，可能受影响。属 homeia 既有行为，需在 QA/真浏览器中专门验一条"弹页关闭后正式报告仍可打开"。若验证失败，须在方案里补 `__rp` 复位。
2. **外置件 hash 命名**：若走方案 B 或新增外置件，必须重算 md5 → 改文件名 hash 前缀 → 改 HTML script src（净字节 0）；同步工作区源副本。
3. **变异真红**：QA 必须对每条断言做变异（改回 OLD 必须真红），FALSE_GREEN=0 才算通过。
4. **字节闸**：任何组合改动后产物必须 ≤ 1,850,000 B 且 CRLF 纯（loneLf=0）。

---

## 6. 字节账预估（组合：方案A + 方向甲 + 问题B）

| 改动 | HTML 净字节 |
|---|---|
| 方案A 签名守卫（L4385） | +62 |
| 方向甲 能量站卡改按钮（L487–491） | +60~100 |
| 问题B 审计日志按钮化（L1679–1693 + 外置 renderFidAuditSheet） | +60 |
| **合计** | **约 +182~222 B** |
| 余量 247 B 减合计 | 剩约 25~65 B（偏紧但可行） |

若超闸：把 `renderFidAuditSheet` 与方向甲按钮文案进一步外置，或删冗余空格，确保净增 ≤ 200 B。

---

## 7. 回滚与 QA / 部署边界

- **回滚**：改前备份三副本 + 涉及外置件到 `_bak_client_rcfid_20261203_*`；逆向替换复原至 `6c342391...`。
- **QA**：fresh-eyes，控制组全绿 + OLD 反向真红 + 变异真红（含 `__rp` 复位专项）；报告落 `_qa_rcfid/QA_REPORT.md`。
- **真浏览器**：验证晃眼是否消失（连续观察 10s 进度条不重建）、弹页打开/关闭、关闭后正式报告可打开、按钮可见可点。
- **部署**：须主理人**当轮显式授权**；部署到 6QA9X `publish-personal/`；线上逐字节取证；真浏览器验收。
- **授权前**：不改真源、不部署、不刷锁、不线上写。

---

## 8. 待主理人拍板

1. 晃眼修复：**方案 A（HTML 守卫，推荐）** / 方案 B（外置件治本） / 先只浏览器实测
2. 合并方向：**方向甲（能量站收敛到角色中心弹页，推荐）** / 方向乙（角色中心收敛到能量站） / 丙（双向互链）/ 本轮不合并
3. 本轮范围：是否授权"实施 + QA"（部署另行授权）
