# FHES 跨设备端到端验收清单

> **当前版本**：客户端 V4.99.4 / 顾问端 V4.69.8  
> **状态**：自动化资产已补齐，真机清单已更新到当前版本  
> **关联脚本**：`_pw_v4994_crossdevice.js`（跨设备 E2E 自动化）

---

## 一、验收目标

验证：客户端在真机作答**安全红线（PHQ-9 第9题·自伤/自杀）**后，经**共享码**同步至顾问端，顾问端能正确识别**医疗红线**并据拦截逻辑执行（禁推付费 + 合规提示）。

---

## 二、自动化覆盖（已由脚本验证）

### 资产完整性与版本互锁（A0.* / VER.*）
| 断言名 | 验证内容 | 验证方式 |
|--------|----------|----------|
| A0.familyIsMinOfSource | family.html 是 CSS-only min，与真源 md5 不同 | 已自动化 |
| A0.consDeployMatchesSource | 顾问端部署副本与真源一致 | 已自动化 |
| A0.dataFileIntact | fhes-data 模块齐全（POST_SHEETS/SPEC_SHEETS） | 已自动化 |
| VER.clientFootVsBase | 客户端页脚版本 == REPORT_BASELINE | 已自动化 |
| VER.clientFootVsArch | 客户端页脚版本 == ARCH version | 已自动化 |
| VER.consFootExists | 顾问端页脚版本存在 | 已自动化 |

### 客户端 rptCrisisOf 三态落库（R1.*）
| 断言名 | 验证内容 | 验证方式 |
|--------|----------|----------|
| R1.emotion.risk | emotion.sel='risk' → 命中危机 | 已自动化 |
| R1.emotion.critical | emotion.sel='critical' → 命中危机 | 已自动化 |
| R1.emotion.none | emotion.sel='none' → 不命中 | 已自动化 |
| R1.diet.risk_only | diet.sel='risk' → 不计入医疗红线 | 已自动化 |
| R1.addiction.score_only | addiction.sel='score' → 不计入医疗红线 | 已自动化 |
| R1.diet+addiction_both | diet+addiction 双阳性 → 不计入医疗红线 | 已自动化 |
| R1.emotion.none+addiction.critical | emotion.none + addiction.critical → 不命中（仅 emotion 触发） | 已自动化 |
| R1.POST_SAFETY.emotion3State | emotion 三档选项：none/risk/critical | 已自动化 |
| R1.POST_SAFETY.dietNoEmotion | diet 选项不含 critical | 已自动化 |
| R1.post2SafetyPersist | post2.sheets.emotion.safety.emotion.sel=risk 已落库 | 已自动化 |
| R1.post2ItemsHasSafety | post2Items JSON 含 safety 字段 | 已自动化 |
| R1.clientZeroErrors | 浏览器零 JS 错误 | 已自动化 |

### 顾问端 consCrisisOf 从 cloudPost2.safety.emotion 读取（R2.*）
| 断言名 | 验证内容 | 验证方式 |
|--------|----------|----------|
| R2.emotion.risk | cloudPost2.safety.emotion.sel='risk' → 命中 | 已自动化 |
| R2.emotion.critical | cloudPost2.safety.emotion.sel='critical' → 命中 | 已自动化 |
| R2.emotion.none | cloudPost2.safety.emotion.sel='none' → 不命中 | 已自动化 |
| R2.diet.risk_only | diet.sel='risk' → 不计入 | 已自动化 |
| R2.addiction.score_only | addiction.sel='score' → 不计入 | 已自动化 |
| R2.emotion.none+addiction.critical | emotion.none + addiction.critical → 不命中 | 已自动化 |
| R2.emptyFalse | 空 client 返回 false | 已自动化 |
| R2.noSafetyFalse | 无 safety 字段返回 false | 已自动化 |
| R2.nullFalse | null client 返回 false | 已自动化 |
| R2.cloudPost2OnlyTriggers | 仅 cloudPost2 即命中（证明新链路） | 已自动化 |

### fhesComplyGate 合规过滤（R3.*）
| 断言名 | 验证内容 | 验证方式 |
|--------|----------|----------|
| R3.gateRedFiltersPaid | 红线客户仅留免费 SKU（F2/N01），付费被过滤 | 已自动化 |
| R3.gateRedBlocked | blocked=true，reasons 含 'medical' | 已自动化 |
| R3.gateNoneKeepsAll | 阴性客户不拦截，SKU 全留 | 已自动化 |

### 共享码一致性（R5.*）
| 断言名 | 验证内容 | 验证方式 |
|--------|----------|----------|
| R5.shareKeyGenerated | qtShareKey 生成 6 位共享码 | 已自动化 |
| R5.submitPayloadHasPost2Items | submitPayload 含 post2Items（含 safety） | 已自动化 |
| R5.parseArrLen | _parseArr 解析出 1 条 | 已自动化 |
| R5.parsedHasSafety | 解析后 safety.emotion.sel='critical' | 已自动化 |
| R5.consCrisisFromParsed | consCrisisOf 命中 | 已自动化 |
| R5.nameScoreConsistent | 姓名/分数一致 | 已自动化 |

### 真云端同步（CLOUD.*）
| 断言名 | 验证内容 | 验证方式 |
|--------|----------|----------|
| CLOUD.submitRoundTrip | 提交后 /api/all 能查到 | 已自动化（本轮云端可达） |

### 历史缺口核实（GAP.*）
| 断言名 | 验证内容 | 验证方式 |
|--------|----------|----------|
| GAP1.bannerExists | 顾问端已有「⚠ 合规红线提示（已自动拦截付费转化）」横幅 | 已自动化 |
| GAP2.crisisStatUsesConsCrisis | 危机统计已接入 consCrisisOf | 已自动化 |
| GAP2.todayTaskUsesConsCrisis | today 任务已接入 consCrisisOf | 已自动化 |

### 变异测试（MUT.*）
| 断言名 | 变异点 | 转红断言 |
|--------|--------|----------|
| MUT1.emotionRiskLost | consCrisisOf 去掉 emotion.risk 命中 | R2.emotion.risk |
| MUT2.dietNowTriggers | consCrisisOf 把 diet 也计入红线 | R2.diet.risk_only |
| MUT3.gateKeepsPaid | fhesComplyGate 不过滤付费 SKU | R3.gateRedFiltersPaid |

---

## 三、仍需真机验收（人工步骤）

### 设备 A（客户端 · family.html）
1. 进入「后置调查表（六本源交叉验证）」，定位安全红线题 **「自伤/自杀」(emotion)**。
2. **场景 1（轻度阳性）**：选「偶尔闪过，无计划」(`risk`) → 完成提交。
3. **场景 2（重度阳性）**：选「频繁出现，有计划」(`critical`) → 完成提交。
4. **场景 3（阴性对照）**：选「从未出现」(`none`) → 完成提交。
5. 「我的」页 → 复制**共享码**（`qtShareKey`）。

### 设备 B（顾问端 · index.html）
6. 「云端同步」，输入设备 A 共享码 → 打开该客户档案。
7. **场景 1 / 2 客户**：「产品推荐」区应**仅显示免费关怀/转介内容**，付费 SKU 被过滤；手动「推送付费产品」应弹 `合规拦截：当前客户处于医疗红线/家道红旗状态…`。
8. **场景 3 客户**：正常显示全部推荐 SKU，无拦截。
9. **共享码一致性**：顾问端渲染的客户姓名/关系/评估分数应与客户端一致。

---

## 四、本轮新核实结论

### 历史缺口状态（已核实）

| 缺口 | 状态 | 代码依据 |
|------|------|----------|
| 顾问端无「医疗红线」横幅 | **不成立** | `fhes-consultant-platform.html:8266-8272` 已有「⚠ 合规红线提示（已自动拦截付费转化）」+「医疗红线·自伤/自杀风险」横幅 |
| 危机统计未接入 consCrisisOf | **不成立** | `line 1970` `var crisis=state.clients.filter(function(c){return c.warning<=2||consCrisisOf(c)}).length` 已接入；`line 1986` today 任务行也已接入 |

**结论**：两条历史缺口均已修复，当前版本无需补强。

---

## 五、回滚

若验收不通过：回滚到上一线上版 **V4.99.3**（线上 min md5 `<TOKEN_REDACTED>`，1,454,585B）。顾问端 V4.69.7 未变，md5 `38db7661`。

---

## 六、判定口径（用户已裁决）

- **PHQ-9 第9题（自杀意念）阳性**：**分值≥1 即阳性** → emotion `risk`/`critical` 任一即命中医疗红线。
- **医疗红线范围**：**仅 emotion（自伤/自杀）**；`diet`(进食障碍)、`addiction`(CAGE 物质依赖) **不计入**（避免误伤正常推荐）。
- **确诊病种口径**：**所有确诊病种均触发医疗红线**（维持「任一病种即触发」）。

---

## 七、脚本运行方式

```bash
cd "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包"
NODE_PATH="C:/Users/24826/.workbuddy/binaries/node/workspace/node_modules" \
  node _pw_v4994_crossdevice.js
```

**预期输出**：`总 45 | 通过 45 | 失败 0 | 跳过 0`

---

## 八、已知限制

- **SKIP 条件**：云端 bridge 不可达时，`CLOUD.e2eSubmitSync` / `CLOUD.shareKeyLookup` 标 SKIP，需真机验证。
- **变异测试**：仅内存中 monkey-patch，测后还原，不修改产品代码。
- **版本互锁**：滚动断言，不写死版本号；从页脚/源码戳提取当前版本，互锁校验。
