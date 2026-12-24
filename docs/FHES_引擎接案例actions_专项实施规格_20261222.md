# FHES 引擎接案例 · actions 按 caseIds 填动作 · 专项实施规格

日期：2026-12-22　编制：星衡　状态：**文档先行 · 待本地实施 · 未部署**

> 主理人授权：「引擎接案例，actions 按 caseIds 填动作」。这是产品判断 §5 方案层兑现的关键一跳——让 `chModelExplain()` 输出的 `actions` 从恒空变成"按该异常的 caseIds 取案例动作"。

---

## 0. 一句话范围

**只改引擎一处函数**：在 `chModelExplain()` 通过合规闸后，按 `base.caseIds` 查 `chModelLiveCases()`，把命中案例的 `action` 填入 `base.actions`（结构化），带免责尾注与合规二次校验。**不改解释文本 `base.text`、不改风控闸、不改 `chModelSanitize`、不改 `ring6()` 展示、不改案例库数据**——展示层兜底仍是未拍板项。

---

## 1. 取证依据

| # | 事实 | 锚点 |
|---|---|---|
| F1 | `base.actions` 初始化为 `[]`，模型段内 `actions` 仅出现 1 次，**无任何消费方** | `chModelExplain @1703893` / `actions @1707664` |
| F2 | `base.caseIds` 由 `_chMeQuad(rule)` 透出，已可用 | `chModelExplain` 内 `var quad=_chMeQuad(rule)` |
| F3 | `chModelLiveCases()` 钩子已就绪（上批补建），返回 7 条候选案例 `MC_0101–0107` | CLI 真源 |
| F4 | 合规闸 `chModelSanitize` 仅作用于 `base.text`（白名单开头 `CH_ME_ALLOW_HEAD` + `CH_ME_BAN_BOTH` + client 端 `CH_ME_BAN_CLIENT`），动作字段不进 text | `@1706486` |
| F5 | `CH_ME_BAN_CLIENT` 含 `\b[0-9]+分\b`，动作里的"1分钟/10分"会被误伤；故**动作字段不套 text 合规闸**，用专用二次校验 | `@1705116` |
| F6 | `CH_ME_DISCLAIM` 固定尾注；`CH_ME_BAN_BOTH` 红线词表（诊断/确诊/处方/治愈/根治等） | `@1705346` / `@1704991` |
| F7 | 插入锚点 `base.text=g.text;base.compliance='pass';base.ok=true;` 唯一，行尾 `\r\r\n` | 字节取证 |
| F8 | 风控闸(R14)/缺 raw(R12)/未生效(R4) 分支均提前 return，不产 actions——正确，风险态不给行动建议 | `chModelExplain` |

---

## 2. 改动设计

### 2.1 填动作逻辑（插入 `base.ok=true;` 之后）

设计成**独立 try-catch 只读辅助函数 + 一行调用**，不侵入原函数体结构：

```js
/* --- R19 方案层兑现：按 caseIds 取案例动作（只读，风险/未生效分支已提前 return 不会到此） --- */
function chModelFillActions(caseIds,evidence,view){
 var out=[];
 if((evidence==='C')||!Array.isArray(caseIds)||!caseIds.length)return out;
 var lib=(typeof chModelLiveCases==='function')?chModelLiveCases():[];
 for(var i=0;i<caseIds.length;i++){
  var cid=caseIds[i],cs=null;
  for(var k=0;k<lib.length;k++){if(lib[k].id===cid){cs=lib[k];break;}}
  if(!cs||cs.evidence==='C')continue;
  /* 动作字段专用合规：红线词 + 术语黑名单（不套 text 的白名单开头/数字分规则） */
  var body=String(cs.action||'')+' '+String(cs.scene||'');
  var bad=false;
  for(var b=0;b<CH_ME_BAN_BOTH.length;b++){if(CH_ME_BAN_BOTH[b].test(body)){bad=true;break;}}
  if(bad)continue;
  if(/六维|五层|七魄|尸狗魄|伏矢魄|三魂七魄|算命|命运|吉凶/.test(body))continue;
  out.push({caseId:cs.id,sCode:cs.sCode||'',scene:cs.scene||'',action:cs.action||'',
            freq:cs.freq||'',evidence:cs.evidence||'',disclaimer:cs.disclaimer||CH_ME_DISCLAIM});
 }
 return out;
}
```

调用（`base.ok=true;` 之后插入一行）：

```js
base.actions=chModelFillActions(base.caseIds,base.evidence,view);
```

### 2.2 行为结果

- A 级 7 条（有 caseIds + 案例库命中）→ `base.actions` 填入 1 条结构化动作（含 scene/action/freq/免责）。
- B 级 19 条（caseIds 指向 MC_0003–0034，库中无定义）→ 查不到案例 → `actions` 仍 `[]`（诚实，不编造）。
- 风控/缺 raw/未生效分支 → 提前 return，`actions` 保持 `[]`（安全）。
- `view` 参数保留（当前不区分，预留 client/consultant 差异扩展），动作字段对两端一致。

---

## 3. 明确不动（边界）

- **不动** `base.text` / `chModelSanitize` / `CH_ME_BAN_*` / 风控 R14 / 缺 raw R12 / R4 筛选——解释文本与合规闸逐字不变。
- **不动** `CH_MODEL_CASES_SEED` 案例数据（上批已建，本批只读取）。
- **不动** `ring6()` / `paneHtml()` 展示逻辑——"顾问未发布是否自动兜底"属服务定位，主理人未拍板，本轮保持现状空态。
- **不动** `_chMeQuad` / `axes` / `pattern` / `conductionMode` 等引擎其余语义。
- **不动** relay / 模型云 / ADV / 评分内核 / 五档 / 题库。
- **不部署**：改完停部署闸口，线上 CLI 仍 `afe186c1`。

---

## 4. 合规口径（强制）

1. 动作是"生活方式自我观察动作"，非诊断/治疗/处方——`CH_ME_BAN_BOTH` 二次拦截，命中即跳过该条。
2. 术语黑名单拦截六维/五层/七魄等内部术语进入动作字段。
3. 每条动作带免责尾注（`cs.disclaimer` 缺失时回落 `CH_ME_DISCLAIM`）。
4. `source`（含书名章节）**不进** `base.actions` 输出——对客零来源泄露。
5. 仅 A/B 级可填（C 级排除）；候选案例不改 status、不冒充顾问终审。

---

## 5. 实施纪律

- 回退点：`.engine_actions_baseline_20261222/cli/index.html`（须与当前 `1b9862de` md5 全等）。
- 字节级 patch，保真混合行尾；唯一锚点 + count 断言。
- 验收：md5 跃迁、逐字节剥离还原回基线、script 块 `node --check` 零错、变异反证零假绿、行为级验证（A 级填动作/B 级空/风险态空/红线不进/来源不泄）。

---

## 6. 验收清单（预期全绿）

1. 基线回退点 md5 = `1b9862ded9c35f2dc9cb11b3007179b4`
2. `chModelFillActions` 定义恰好 1 处、调用恰好 1 处
3. `base.text` / `chModelSanitize` / `ring6()` 逐字节不变（剥离新增段后与基线一致）
4. 逐字节剥离还原回基线（删辅助函数 + 删调用行）
5. 89 个 script 块 `node --check` 零 BAD
6. 行为验证：模拟 A 级 S01 → actions 含 MC_0101 动作+免责；B 级 caseIds→空；C 级→空；红线注入→跳过；source 不进输出
7. 变异反证：改坏调用/删合规拦截能检出

---

## 7. 后续（未授权不做）

- `ring6()` 展示层接 actions（顾问未发布兜底）——需主理人拍板服务定位。
- 其余 27 条案例补齐——后续批次。
- 部署上线——本轮停闸口。

---

## 8. 变更记录

| 日期 | 版本 | 变更 | 动码/部署 |
|---|---|---|---|
| 2026-12-22 | V1 | 建规格：引擎按 caseIds 填 actions，合规二次校验，展示层不碰 | 无 / 无 |
