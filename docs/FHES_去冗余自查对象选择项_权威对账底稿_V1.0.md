# FHES 去冗余「自查对象」选择项 · 权威对账底稿 V1.0

> 编制：team-lead｜日期：2026-11-18｜适用真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 本底稿是本次改动**唯一实施规格**。工程师不得超出本底稿范围改动；QA 以本底稿验收判据为准。

---

## 1. 需求来源与判定结论

用户上传截图（自查入口「选择自查人」下拉 + 「自查对象可在页头身份胶囊中切换，一次选定全站生效 / 谭艳嫦（爱人·45岁·成年人）」）并明确：

> 「这个选择项目取消掉应该已经没有用了，你评估一下，不要了，可行的话实施。」

**只读取证结论（已完成）**：可安全移除。依据：

1. 下拉 `quizFor(mid)` 与页头身份胶囊 `pickIdentityMember(mid)` 底层写**同一份全局成员状态**：`CUR_MEMBER`、`quizState.memberId`、`KEYS.curMember`（`quizFor` 经 `_applyGlobalMember(mid)` 落盘）。两者功能完全重叠。
2. 状态初始化 `load(KEYS.curMember)`、进入自查入口均不依赖该下拉。
3. 相关 JS 函数均带 null 守卫：
   - `renderQuizMemberSelect()` L8644 `var el=...;if(!el)return;`
   - `mountGlobalMemberBar()` L8707 `if(q){...}`（q=null 时整段跳过）
4. 主门禁链 `_preflight_local133.js`、`_verify_child_s24.js`、`_verify_elder_s25.js`、`_verify_cloud_sep.js`、`_verify_webclient_slot.js`、`fhes_release_gate.js` 对相关文案/节点 **0 命中**，不受影响。

---

## 2. 改动前基线（权威指纹）

| 项 | 值 |
|---|---|
| 客户端真源 | `publish-client-v412/fhes-workspace.html` |
| md5 | `<TOKEN_REDACTED>` |
| 字节 | 1,847,860 B |
| 版本 | V5.0.48 |
| 资产闸上限 | 1,850,000 B（余量 2,140 B，本轮净腾空间，无超限风险） |
| 7 条 HTML 路径 | 全部同 md5、同字节（含第 7 条旧深链覆盖件 `publish-personal/fhes-workspace.html`） |

**7 条路径清单**（同步目标）：

1. `fhes-workspace.html`
2. `publish-client/fhes-workspace.html`
3. `publish-client-v412/fhes-workspace.html`（真源）
4. `publish-personal/index.html`
5. `publish-personal/family.html`
6. `publish-personal/fhes-workspace.html`（不在 SIXG 清单，须人工 cp）
7. `web-client/family.html`

---

## 3. 实施规格（真源 `publish-client-v412/fhes-workspace.html`）

### 3.1 必删（3 处）

**D1 · 提示语 div（现 L394）** —— 整行删除：

```html
    <div class="mem-hint" style="font-size:14px;color:var(--text-light);margin-bottom:8px">选择自查人</div>
```

**D2 · 遗留注释（现 L395）** —— 整行删除（其描述的下拉已不存在）：

```html
    <!-- V3.9.73：成员选择由平铺 chip 改为下拉框，不再横向铺开占空间 -->
```

**D3 · 下拉 select（现 L396）** —— 整行删除：

```html
    <select id="quizMemberSelect" class="mem-sel" onchange="quizFor(this.value)" aria-label="选择本次生活习惯复盘的对象"></select>
```

删除后 `#quizIntro` 内保留 `#quizResumeBox`、`#quizSteps`、`#quizCategoryPreview` 等节点，顺序不变。

### 3.2 必删（运行时死代码 1 处）

**D4 · 文案改写嵌套 try-catch（现 L8716–L8724，位于 `mountGlobalMemberBar()` 内）** —— 整段删除：

```js
  try{
    var intro=document.getElementById('quizIntro');
    if(intro&&intro.children){
      for(var i=0;i<intro.children.length;i++){
        var c=intro.children[i];
        if(c&&c.tagName==='DIV'&&(c.textContent==='选择自查人'||c.textContent==='自查对象在页头选择，一次选定全站生效')){c.textContent='自查对象可在页头身份胶囊中切换，一次选定全站生效';break}
      }
    }
  }catch(e1){}
```

理由：其唯一作用是改写 D1 提示语，D1 删除后永远匹配不到，为死代码。删除后 `mountGlobalMemberBar()` 的**外层 try 块（现 L8705 起）必须完整保留**——其后仍有 `load(KEYS.curMember)`、`_applyGlobalMember`、`renderQuizMemberSelect()`、`renderIdentityPanel()`、`__idpBound` 绑定等身份胶囊初始化逻辑。

### 3.3 保留清单（严禁删除/改写）

| 符号 | 现位置 | 理由 |
|---|---|---|
| `renderQuizMemberSelect()` | L8642 | 有 null 守卫；`quizFor()` 仍调用；其他入口可能复用 |
| `quizFor()` | L8658 | 身份切换/历史 smoke 可能调用；保留无害 |
| `_applyGlobalMember()` | L8684 | 全局成员落盘核心 |
| `setGlobalMember()` | L8693 | 身份胶囊写入口 |
| `mountGlobalMemberBar()` 外层 try 整体（含现 L8706–L8715 的 `if(q){...}` 防御守卫） | L8704 | 身份胶囊初始化主路径；`q=null` 时守卫自然早退，零风险 |
| `pickIdentityMember()` | L8798 | 页头身份胶囊选择入口（本次功能承接方） |
| `.mem-sel` / `.mem-hint` CSS | 样式区 | 其他界面复用，保留 |
| `quizIntro` 内其余节点 | L397+ | 不动 |

> **注意**：现 L8706–L8715 的 `var q=document.getElementById('quizMemberSelect'); if(q){...}` 段**保留不动**。删除下拉后 `q=null`，`if(q)` 自然跳过。QA 断言口径见 §6 A4。

### 3.4 版本升级（四戳同步 V5.0.48 → V5.0.49）

| 戳 | 现位置 | 改法 |
|---|---|---|
| UI 显示文案 | L358 `FHES 客户端 V5.0.48` | → `V5.0.49` |
| config version | L567 `version: 'V5.0.48'` | → `V5.0.49` |
| CHANGELOG 串 | L579 `var FHES_CHANGELOG='V5.0.48 ① …'` | 在串首**前置** V5.0.49 新条目（见下），其余历史条目一字不动 |
| version（后段） | L7596 `version:'V5.0.48'` | → `V5.0.49` |

新增 CHANGELOG 条目（逐字）：

```
V5.0.49 ① 自查入口去冗余：移除「选择自查人」下拉与提示语（与页头身份胶囊功能完全重叠，二者写同一全局成员状态）；自查对象统一由页头身份胶囊一次选定全站生效；相关渲染/切换函数保留供其他入口复用；四戳升 V5.0.49。;
```

> changelog 现存两条 V5.0.48 条目（W45 遗留登记）**保留不修**，本轮只在串首加 V5.0.49 一条。

### 3.5 副本同步（禁用同步脚本）

真源改完后，用 `cp -p` 将其余 6 条路径同步为真源字节，`publish-personal/fhes-workspace.html` 必须人工 cp（不在 SIXG 清单）。

**严禁运行 `_sync_all92.js`**（跳转壳，非 6 副本同步器）。

---

## 4. 指纹 / 格式硬约束

- 指纹一律 `md5sum` + `wc -c` + Node Buffer 二进制取证；禁 Python `len(s)`。
- 纯 CRLF 判据：CR = LF + 1、loneLF = 0、末字节 `0x0D`。
- 7 条路径 md5 + 字节全等。
- 单产物 ≤ 1,850,000 B（本轮净减字节，必过）。

---

## 5. 验收判据（QA 与 lead 复核共用）

| 编号 | 判据 |
|---|---|
| A1 | 真源 md5 变化、字节数**减少**；纯 CRLF（CR=LF+1、loneLF=0、末 0x0D）；≤1,850,000 B |
| A2 | 7 条 HTML 路径 md5 + 字节全等 |
| A3 | 四戳 V5.0.49 命中（L358/L567/L7596 + changelog 串首）；V5.0.48 仅余 changelog 历史条目与保留的旧文案（若 QA 需要区分，以「UI/config/version 三戳」为准） |
| A4 | HTML 层 `id="quizMemberSelect"` 0 命中、`选择自查人` 字面量 0 命中、`自查对象可在页头身份胶囊中切换` 0 命中；**允许** JS 防御守卫内 `getElementById('quizMemberSelect')` 存在（见 §3.3） |
| A5 | 保留函数/节点全在：`renderQuizMemberSelect`/`quizFor`/`_applyGlobalMember`/`setGlobalMember`/`mountGlobalMemberBar`/`pickIdentityMember` 定义均 1 处；`quizIntro` 内 `quizResumeBox`/`quizSteps`/`quizCategoryPreview` 在 |
| A6 | 身份胶囊切换后自查流程零回归：切换成员 → 进入自查 → 状态生效；真浏览器（CDP）复验，禁夹具代替真源 |
| A7 | 变异测试真红：故意回退任一删除项，A4 必失败（证明断言捕获真实失败，零假绿） |
| A8 | 主门禁链 before/after 失败集合一致（4 个 stale FAIL 属既有版本戳问题，非本轮回归） |

---

## 6. 部署边界

- 本底稿**仅授权本地实施 + QA**。
- **部署须主理人当轮显式授权**（客户端 6QA9X 静态站，源 `publish-personal/`）。未授权不得部署、不得触碰线上。
- 部署后须线上逐字节取证：7 条线上路径（含旧深链）返回 V5.0.49 且与本地逐字节一致。

---

## 7. 已知取舍 / 登记

- `mountGlobalMemberBar()` 内 `quizMemberSelect` 的 `getElementById` 防御守卫保留为死代码（零风险、最小改动）；如未来彻底清理 quiz 链路可一并删除。
- 历史 smoke 脚本（ `_smoke_v39101.js`/`_smoke_v3953.js` 等）硬编码旧文案，若在回归链中需刷新；当前主门禁链 0 命中，不受影响。
- 版本戳刷新不纳入本轮（4 个 stale 门禁属独立候选任务）。

---

**底稿状态**：V1.0 落盘，待工程实施。
