# FHES 批次4 收费达标闭环 · 权威对账底稿 V1.0

- 日期：2026-11-21
- 基线：主包 `publish-personal/family.html` md5=`<TOKEN_REDACTED>`/1,844,246B（纯CRLF，7副本全等，闸余5,754B）；relay `fhes-relay-svc/server.js` md5=`ca235ae9…`/116,903B；顾问端 `src/consultant/app.js` md5=`e7841bd3…`/935,140B。
- 取证：两路只读取证（硬前置金额来源、C1/C3/C4承载点）+ lead 真码核验；坐标精确到当前真码；云端仅 mode=read/list_tables；零修改。

## 0. 决定性结论：C2 硬前置 NO-GO

**客户累计付款金额 ¥9,800 的"金额来源"全链路不存在。** C2「累计达标聚合」当前无法落地；C3「自动达标触发申请资格」依赖 C2，随之阻塞。C1 可独立先行；C4 无独立价值（随 C3 携带）。

## 1. 硬前置取证：金额字段全链路缺失（逐环节证据）

| 环节 | 坐标 | 原文要点 | 金额字段 |
|---|---|---|---|
| 客户端上报 | family.html `:18536` | `apiPost('/api/payment/claim',{order:o,phone:ph,owner_id:oid,product:'',product_name:''})` | 无，连 product 都空串 |
| relay 挂账写入 | server.js `:1264-1275` | `_row={order,phone,owner_id,product,product_name,paidAt,status,fulfilledAt,fulfillCode,created_at}` | **无 amount/price/fee** |
| relay 挂账读 | server.js `:1029-1032` | `GET /api/payment/pending`→`Object.keys(DB.pendingIssues).map` 按 paidAt 排序 | 零聚合 |
| relay 发码 | server.js `:1208-1224` | `prow={code,order,phone,product,advisor,created_at,kind,product_id,product_name,role,status,valid_from,valid_until,max_uses,used_count,bound_uid}` | 无金额/plan |
| relay 核销 | server.js `:1326-1387` | `/api/productcode/redeem` used_count+1，resolved 返回次数 | 无金额 |
| 客户端权益 | family.html `:10940` | `m[sku]={sku,right,kind,grantedAt,source,ref,expiry,...,cat}` | 无金额/SKU价 |
| 云端表 | list_tables 16张 | 仅 `fhes_relay_store`(collection/key/data/updated_at)；实际集合 notifications/productcodes/redeems/rolecodes，**连 pending_issues 都未上云**；无 payments/orders 表 | 无金额表 |

唯一带 `amount` 的是顾问端本地服务台账 `stData().svc`（app.js `:3613-3618` 定义、`:4115` 写入），但为顾问人工录入的本地 state，未与 relay 挂账链/客户 owner_id 打通，**不构成客户累计付款的权威来源**。

### 金额口径四方案（供拍板）
| 口径 | 可靠性 | 改造面 | 说明 |
|---|---|---|---|
| A 挂账记录补 amount 字段 | 中（自报需审核兜底） | 小：relay `_row`+claim入参+fulfill回写+云快照 3~4处 | 最小数据底座 |
| B 按 SKU→TIERS.price 推断 | **低**（价格含"起/区间/年"，SKU与档位不映射） | 大 | **不推荐** |
| C 外部平台(汇啊商城)回传 | 最高 | 最大（回调/验签，当前零接口） | 长期目标，非本期 go 依据 |
| **D 客户自填+顾问审核** | 中（依赖人审） | **最小**：复用顾问端含amount的stData().svc台账，按owner_id累计 | 与"只给申请资格、须申请+审核"口径天然契合 |

**推荐：D 先行（客户主动上报+顾问审核确认入账），A 并行补数据底座（为 C 留对账锚）；明确不用 B。**

## 2. C1 补产品码/plan 映射（可独立先行）

- 现状：`ENT_BY_ID`（family.html `:10864-10895`）31条 SKU，**仅3条带 plan**：N04=`annual`、P8=`family_vip`、P7=`annual`。缺 free/normal/junior/senior/family_basic 五档映射。
- 白名单 `MEMBER_LEI_MAP`（`:6473-6481`）已含 7 档 key；写入链 `:10942→:6502 setMemberExpiry()` 已通。
- 最小改动：给 `ENT_BY_ID` 缺 plan 的 SKU 按口径补 `plan` 字段（5~6行）；relay/顾问端零改。
- **口径风险待确认**：P8 现挂 `family_vip`(¥24,000)；补 `family_basic`(¥9,800) 时须确认哪类 SKU 归 family_basic，避免与 P7/P8 的 annual/family_vip 冲突。
- 字节：约 +100~150B，闸内。客户可见性：间接（影响核销后 group.plan，进而 currentTier 档位显示）。

## 3. C3 开通申请单（骨架可先行，资格判定被 C2 卡）

- 客户端申请表单可复用模板： `fhesPayClaim()`（family.html `:18531-18539`，现仅 prompt 订单号）；会员中心/能量站可挂载。
- 顾问端审核队列可复用：P0-A1 已落地的 pendingIssues/挂账队列卡片（app.js）。
- 两种形态：
  - **客户主动上报版**（D口径，可先行）：客户填订单/金额/联系方式 → 提交 → 顾问审核入账。不依赖 C2。
  - **自动达标触发版**（依赖 C2）：累计≥¥9,800 自动置申请资格标志。当前 NO-GO。
- 待拍板：申请单是否与现有「待发码挂账」共用 `pending_issues`（共用则 relay 零新增；独立则新建集合+端点）。

## 4. C4 服务端/顾问端提醒（无独立价值，随 C3）

- relay 通知端点 `/api/notification`（server.js `:1168`）+ `notify_send`（`:759`）：现成，relay 改动为零。
- 顾问端站内通知收件箱（P1-04 已落地）：现成。
- >24h黄/>48h红 分级（app.js `:3907`）：现成，可复用到申请单审核超时。

## 5. 三项可先行性判定

| 项 | 是否在 C2 NO-GO 下可先行 | 最小改动面 | 三端归属 |
|---|---|---|---|
| C1 | **可独立先行**（仅待 P8/family_basic 归属确认） | ENT_BY_ID 补5~6行 plan | 客户端单端 |
| C3 | **主动上报版可先行**；自动达标版阻塞 | 申请表单+复用审核队列 | 客户端+顾问端 |
| C4 | 无独立价值 | 复用现有通知端点，relay零改 | 随 C3 |

## 6. 主理人拍板（2026-11-21，四项全采纳推荐）
1. **金额口径 = D 先行 + A 并行补底座**：客户申请自填订单+金额、顾问审核确认入账（复用顾问端已含 amount 的 stData().svc / BK 台账）按 owner_id 累计；同时 relay claim `_row` 补 `amount` 数值字段作权威底座，为未来外部回传留对账锚。**达 ¥9,800 只置申请资格，不自动放行**。
2. **C3 形态 = 客户主动上报版先行**：客户填订单/金额/联系方式提交→顾问审核入账，不依赖系统自动累计；自动达标触发待金额底座数据积累后再加。
3. **申请单复用 `pending_issues`**：relay 零新增集合/端点，用 `kind` 字段区分 `qualify`（达标申请）与 `claim`（待发码挂账）。
4. **C1 family_basic 归属 = 留给家庭基础年护 SKU**：P8 维持 family_vip，family_basic(¥9,800) 映射家庭年度守护类 SKU，与 annual(个人年度¥9,800) 并存面向不同主体。

## 7. 批次拆分（按拍板定稿）
- **批次4A（本轮实施）**：
  - C1：ENT_BY_ID 补 plan 映射（free/normal/junior/senior/family_basic 五档；P8 维持 family_vip，family_basic 给家庭守护类 SKU）。客户端单端，~100-150B。
  - A 口径底座：relay `/api/payment/claim` `_row` 补 `amount`(数值)/`currency`/`source`/`kind`(:1264-1275)；客户端 claim 入参带上 amount(:18536)。
  - C3 主动上报版：扩展 `fhesPayClaim()`(:18531-18539) 为申请表单（订单号+金额+联系方式+kind=qualify），提交到现有 claim 端点（复用 pending_issues）；顾问端挂账队列(:3897-3954) 按 kind 区分展示达标申请。
  - C4 通知复用：达标申请上报走现有 `/api/notification`(server.js:1168)+notify_send(:759) 通知顾问；>24h黄/>48h红 复用 app.js:3907 分级。
  - relay 改动约束：**零新增端点**，扩展现有 claim/fulfill 端点字段写回。
- **批次4B（后续）**：C2 自动达标聚合——待金额底座积累足够确认数据后，实现按 owner_id 求和 + ≥¥9,800 自动置资格标志 + C3 自动触发。
- **C 外部回传（长期候选）**：汇啊商城支付回调/验签，本期不做。

## 8. 实现级关键约束（工程必读）
1. **relay 零新增端点**：现有 `/api/payment/pending`(GET,:1029) 返回全部 pendingIssues，客户端/顾问端本地按 `owner_id`+`kind='qualify'`+`reviewStatus='confirmed'`+`amount>0` 过滤求和即得累计金额——无需新增求和端点。
2. **"顾问确认入账"写回机制**：现有 `/api/payment/fulfill`(:1281) 仅置 status='fulfilled'。扩展它可选接受 `reviewStatus:'confirmed'`/`confirmedAmount`/`confirmedAt` 写回对应 pendingIssues 行（算改现有端点，不算新增）。顾问"确认金额+发码"一次动作完成入账确认。
3. **累计金额口径**：`sum(amount where owner_id=X && kind='qualify' && reviewStatus='confirmed')`。达 ¥9,800 仅置资格标志 `qualifiedAt`，**不自动放行任何权益**；申请+审核+发码链保持原样。
4. **金额可信度**：客户端自报金额属"待确认"，未经顾问 reviewStatus='confirmed' 不计入累计。relay `_row` 的 amount 为 self-reported，仅作底座与对账锚，权威值以顾问确认为准。
5. **dedup 按 order**：现有 claim 按 order 去重(:1242)，达标申请单须避免与待发码挂账 order 冲突（建议 qualify 单 order 前缀 `Q-` 区分）。
