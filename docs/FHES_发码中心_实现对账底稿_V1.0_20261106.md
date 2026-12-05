# FHES 发码中心 · 权威实现对账底稿 V1.0

> ⚠️ **历史口径 · 已被 V5.0.41 追认（2026-11-17）**：本文件记录 2026-11-06（V5.0.26）当时状态，保留作历史留档，**不作现状依据**。现行口径以 `docs/FHES_产品码与角色码模块_文档升版追认声明_V5.0.41_V1.0.md` 及 V5.0.41 真码为准：发码已双集合（`kind='role'`→rolecodes，其余→productcodes）、发码中心已新增第三类「服务次数码」（写云 `kind='phone'`，默认 12 次/年）；本文「版本戳维持 V5.0.26 不升」等表述已失效。

> 日期：2026-11-06　代号：XYG-FW-DES 交易闭环 · 发码中心改造
> 状态：主理人已拍板 4 项决策，工程师据此实现；**本轮不含部署**（部署须主理人当轮单独授权）
> 真根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`

---

## 0. 主理人原始需求（逐字）

1. 目前产品码生成里面没有把所有产品放入，且产品后续还会增加或者下线，现有的顾问端结构是不合适的。
2. 顾问端还有一个角色授权码，这个实际上也是客户购买后，才会有的，这个建议合并到一起。
3. 先生成一个虚拟的订单号，我手工使用自己的手机号来验证。

需求 3 已交付：虚拟订单号 `VX-20261106-S3P5BN`，由主理人在线上产品码页手工填自己手机号验证，无需开发。

---

## 1. 已拍板决策（不得自行更改）

| # | 决策项 | 结论 |
|---|---|---|
| D1 | 「所有产品」初始目录口径 | **48 项全量灌入云端主数据，默认只上架付费项**；免费项默认下架但可手动上架 |
| D2 | 角色授权码合并深度 | **统一「发码中心」页面 + 同一张 `productcodes` 表**；旧 `fhes_role_codes` / `fhes_role_grants` / 客户端 `roleCodeRedeem` **只读保留** |
| D3 | 客户端激活页 | **本轮不做**；不触碰任何客户端文件 |
| D4 | 合并后发码权限 | **取 1（资深顾问及以上）** |

### 主理人未反对即执行的默认口径（如反对须明确提出）

- **P1**：产品下线**只从「新发码下拉」移除**，历史已发出的码**仍可校验通过**。`verify` 保持纯三元组匹配，禁止增加「产品当前在售才放行」的回查。
- **P2**：虚拟订单号固定 `VX-` 前缀，便于识别与清理。

---

## 2. 实证事实（只读测绘，带文件:行号）

### 2.1 产品码页现状

| 项 | 位置 | 事实 |
|---|---|---|
| 导航 / 分组 / 权限 | `src/consultant/app.js` L605 / L613 / L819 | `prodcode` 归「运营与交付」，`PAGE_PERM prodcode:0` |
| 分发 | L803 `refreshCur()` / L879 `switchPage()` | `renderProdCode()` |
| 页面容器 | `src/consultant/index.html` L72 | `page-prodcode` |
| 码生成 | L10064–10075 | `PC_CHARSET` 32 位无歧义集 + `crypto.getRandomValues`，16 位纯随机，**无产品/角色语义** |
| **产品下拉（病根）** | **L10087** | **硬编码 5 个中文品类**：`测评套餐 / 专项模块 / 家族顾问 / 孝心礼盒 / 自定义`；线上实证同 5 项 |
| 发码 | L10099–10121 | `apiPost('/api/productcode',{code,order,phone,product,advisor})` |
| 订单号输入 | L10085 | 纯手工输入框，仅 L10106 校验非空，**无格式/唯一性校验、无自动生成函数** |

### 2.2 产品主数据（已存在，但未被产品码页使用）

| 项 | 位置 | 事实 |
|---|---|---|
| `FHES_SKU` 客户端 | `publish-client-v412/fhes-workspace.html` L7014–7063 | **48 项**，含 `B01`（L7062） |
| `FHES_SKU` 顾问端 | `src/consultant/app.js` L8162–8210 | **47 项，缺 `B01`** → 双端不一致，须收敛 |
| `PM_STATUS` | L695 | `['草稿','配置上架','上架','下架']` |
| `pmBaseList()` | L719–727 | 仅遍历 `FHES_SKU` 硬编码键，**无「新增产品」入口** |
| `pmSaveCloud()` | L700–718 | `POST /api/submit/fhes_product_master`，`ver+1` 整数版本戳仲裁，保存前重拉 |
| `mergeOv()` | L698 | 纯浅合并，**支持任意 key** → 云端 map 可直接承载新增产品 |
| `renderProdMaster()` | L728–780 | 可编辑 name/price/desc/status + 上架勾选、全量上下架、恢复默认 |
| 客户端消费链 | `fhes-workspace.html` `applyProductMaster` L7124 / `fhesSkuView` L7112 / `fhesSkuVisible` L7111 | 已按 `status==='下架'` 过滤 |
| **线上云端覆盖层** | `GET /api/all` 实测 | **`submits['fhes_product_master']` 不存在**（从没保存过），当前为空壳机制 |

### 2.3 角色授权码（独立模块，V5.0.7）

| 项 | 位置 | 事实 |
|---|---|---|
| 导航 / 权限 | L604 / L614 / L819 / L878 | `rolecodes` 归「产品与系统」，`PAGE_PERM rolecodes:1`，`renderRoleCodes()` L5773 |
| 模块主体 | L5357–5933（约 577 行） | 状态机 active/disabled/exhausted/revoked、发码/停用/收回/用尽、有效期、次数、绑定 |
| 云表 | L5362–5363 | `fhes_role_codes` / `fhes_role_grants`，走 `POST /api/submit/…` + `GET /api/all` |
| 码值格式 | L5366 | `H-(FAM|BIZ|SVC)-[A-Z0-9]{1,12}` 语义码 |
| 落库字段 | L5800–5801 | `{code,role,status,validFrom,validTo,maxUses,usedCount,boundUid,boundPhone,note,issuedBy,issuedAt,ver,at}` |
| 客户端兑换 | `fhes-workspace.html` `roleCodeRedeem` L11254–11290 | **与购买/订单完全无关联**（无 order、无金额、手机号可空） |
| 容器 | `src/consultant/index.html` L78 | `page-rolecodes` |

### 2.4 relay 后端

| 项 | 位置 | 事实 |
|---|---|---|
| DB 结构 | `fhes-relay-svc/server.js` L22 / L59 | `productcodes` 为 DB 顶层集合，云端 `fhes_relay_store` 通用 `collection/key/data(JSONB)` 三段式 |
| `GET /api/productcode/verify` | L205–213 | `['order','phone','code']` 任意 ≥2 项 `every` 相等 → `matched:true`；**不查目录、不查 status、不查有效期** |
| `GET /api/productcode` | L214–220 | 按 order/phone/code/advisor 过滤，`created_at` 倒序 |
| `POST /api/productcode` | L280–288 | `prow` **6 列** `{code,order,phone,product,advisor,created_at}`；仅校验 `code` 必填，`product` 自由文本透传 |
| relay API 封装 | `app.js` L6387–6392 | `API_BASE` / `RELAY_SHARECODE='VKBTMFSNEY'` / `_relayUrl()` / `apiGet` / `apiPost` / `cloudReady()` |
| **线上存量** | `fhes_relay_store where collection='productcodes'` 实测 | **0 行** → 历史兼容风险为零，无需迁移/赔付预案 |
| 客户端激活入口 | `fhes-workspace.html` 全文 | `/api/productcode`=0、`productcode/verify`=0、`订单号`=0、`激活购买`=0 → **明确缺失** |

---

## 3. 方案选型（含对架构师原案的一处修正）

| 方案 | 产品增减/下线 | 新增云端对象 | 治理性 | 结论 |
|---|---|---|---|---|
| **A′ 复用 `fhes_product_master` + 主数据页加「新增产品」行** | 纯云端操作，**零发版** | **0**（复用已有 `/api/submit/` + `/api/all`） | **单一主数据源**，双端同消费一份 | **采用** |
| A 新建 `fhes_product_catalog` collection（架构师原案） | 零发版 | 1 个 collection | 与 `fhes_product_master` 形成双主数据 | 不采用 |
| B 独立 `product-catalog.js` 常量 | 每次重建→刷 5+ 基线→三份同源→发版 | 0 | 病根换个位置 | 不采用 |
| C 新增后台 CRUD 端点 | 首次仍要发版 | 1 端点 + UI + 契约点 | 最重，relay 为哑 KV 无鉴权 | 不采用 |

**采用 A′ 的理由**：项目已有 `fhes_product_master`（上下架 + 版本戳仲裁 + 双端互锁消费链），再建 collection 会形成两套产品主数据，违反「容易治理和管理」。真实缺口只有两处——`pmBaseList()` 无新增入口、发码下拉不读这份数据。补上即可全云化。

---

## 4. 实现清单（工程师逐项执行）

### 4.1 `src/consultant/app.js`

1. **补 `B01`**：在 `FHES_SKU`（L8162–8210）末尾补入客户端 L7062 的定义（逐字）：
   `B01:{id:'B01',name:'个人创业赋能',price:'¥680起',form:'解读',tier:2,status:'在线',desc:'针对个人创业者/自由职业者的时间自主、收入多元与心力耗损，做系统性调养与显化。'}` → 顾问端 47→48，与客户端对齐。
2. **导航合并**：`NAV_ITEMS` L605 的 `n` 改为「发码中心」；L604 `rolecodes` 导航项移除（**函数、`page-rolecodes` 容器、云表全部保留**）；`NAV_GROUPS` L613/L614 两组合并到同一处。
3. **权限**：`PAGE_PERM`（L819）`prodcode:0` → `prodcode:1`；`rolecodes:1` 保留（旧代码路径不可达但不动）。
4. **新增 `pcCatalogLoad()`**：`apiGet('/api/all')` 取 `submits['fhes_product_master'].map` 作为覆盖层，与 `pmBaseList()` 的 48 项基线合并；`mergeOv` 语义（覆盖层可带基线之外的新 key = 新增产品）。过滤规则：`visible !== false && status !== '下架' && status !== '草稿'`。
   - **降级**：云端无 `fhes_product_master` 时，用本地基线 48 项，按 D1 规则（免费项默认不显示）过滤，保证功能立即可用。
   - **免费项判定**：`price` 以「免费」开头（参考 L738 的 `/^(免费|¥)/` 口径）。
5. **重写 `renderProdCode()`（L10076–10098）**：
   - 页内 Tab：`产品码` / `角色权益`；另设「历史角色授权码（只读）」入口，复用 `renderRoleCodes()` 渲染到 `page-rolecodes` 或只读折叠区。
   - 产品下拉由 `pcCatalogLoad()` 动态生成，选项文本 `id · name · price`，`value` = SKU id。
   - **禁止**再出现 5 个硬编码 `<option>`。
6. **改 `pcGenerate()`（L10099–10121）**：POST 增列 `kind`('product'|'role')、`product_id`、`product_name`（发码时快照）、`role`（角色权益时取 family/entrepreneur/advisor，产品码时空串）。订单号与手机号仍必填；不新增格式校验。
7. **改 `renderProdMaster()`（L728–780）/ `pmBaseList()`（L719–727）**：
   - 渲染时把云端 map 中基线之外的新 key 也列为可编辑行（新增产品）。
   - 增加「新增产品」输入行（id / name / price / status / 上架），保存走既有 `pmSaveCloud()`（已支持任意 key）。
   - 增加「初始化产品目录（48 项）」按钮：**不自动写生产库**，由顾问手动点一次灌入；付费项 `visible:true`，免费项 `visible:false`。

### 4.2 `src/consultant/index.html`

- L72 `page-prodcode`、L78 `page-rolecodes` **均保留**（后者供只读兼容）。若新增 Tab 容器，追加在 L72 内。

### 4.3 `fhes-relay-svc/server.js`

1. **`POST /api/productcode`（L280–288）**：`prow` 增列，**全部可选、带默认值，旧 6 列一字不改**：
   `kind`(默认 `'product'`)、`product_id`(默认 `''`)、`product_name`(默认 `''`)、`role`(默认 `''`)、`status`(默认 `'active'`)、`valid_from`(默认 0)、`valid_until`(默认 0)。
2. **`GET /api/productcode/verify`（L205–213）**：`resolved` 回传增列（`kind/product_id/product_name/role/status`），但 **`_provided` 与 `every` 匹配规则一字不改**，仍只作用于 `order/phone/code`；**禁止**回查产品目录或状态。
3. **`GET /api/productcode`（L214–220）**：可选增加 `kind` 过滤；现有 4 个过滤字段行为不变。
4. ⛔ **不新增端点、不新增 collection、不新增物理表**。

### 4.4 构建与基线刷新

1. `node _rebuild_cons_p202.js` → `publish-consultant/fhes-consultant-platform.html`
2. `cp -p` 同步 → `publish-advisor/index.html` + `fhes-relay-svc/public/index.html`（**三份同源逐字节一致**）
3. 刷 `contract_points.json` 的 `consultant_md5_lock.expectMd5`
4. 刷 `_preflight_consultant_src.js` L23 `ONLINE_MD5`
5. 刷 `_verify_advisor_slot.js` ZERO_REG 中：`src/consultant/app.js`、三份 HTML、`contract_points.json` 的 md5 + 字节（**刷 `contract_points.json` 时须同步更新 ZERO_REG 里它自身那条，易漏**）
6. **版本戳维持 V5.0.26 不升**（沿用批次 A 先例），四戳互锁不动
7. CRLF 纯；`_verify_cloud_sep.js` ㉗ 只要不动 `fhesCloudCons()` 即保持绿

### 4.5 禁止改动（零回归红线）

- ⛔ **任何客户端文件**：`publish-client-v412/`、`publish-client/`、`publish-personal/`、`web-client/`、包根 `fhes-workspace.html`
- ⛔ `fhesCloudCons()` / `fhesAuthCons()` / `API_BASE` / `RELAY_SHARECODE` / `_relayUrl()`（保 ㉗ 与 relay 连通）
- ⛔ 旧角色码模块 `fhes_role_codes` / `fhes_role_grants` / `roleCodeRedeem` 及其云表数据
- ⛔ `fhes-data.*.js`；禁跑 `_build.js` / `_sync_all92.js` / `fhes_minify.js`
- ⛔ **不部署、不发 OTP、不写生产云库**（实现阶段本地验证可用独立测试集合）

---

## 5. 验收标准

| # | 断言 |
|---|---|
| V1 | 发码中心下拉展示 48 项中的**默认上架付费项**，每项含 id / name / price；无 5 个硬编码品类 |
| V2 | 云端 `fhes_product_master` 为空时降级本地基线，页面不报错 |
| V3 | 新增产品 / 上架 / 下架均为纯云端操作，**不需要重建、刷 md5、三份同源或发版** |
| V4 | 产品码与角色权益均能生成 16 位码并写入 `productcodes`，带 `kind` 等新列 |
| V5 | `verify` 任意两项仍 `matched:true`，`resolved` 带新列；**下架产品对应的历史码仍通过** |
| V6 | 旧 `fhes_role_codes` / `fhes_role_grants` / 客户端 `roleCodeRedeem` 零改动，已兑换账号无影响 |
| V7 | 三份同源逐字节一致；CRLF 纯 |
| V8 | `fhes_release_gate.js` **18/0/0 GREEN**；`_preflight_consultant_src.js` 5/5；`_verify_cloud_sep.js` 29/29 |
| V9 | 顾问端 `FHES_SKU` 补 `B01` 后与客户端 48 项对齐；**客户端 SKU 指纹门禁不受影响**（`fhes_sku_fingerprint.json` 只抽客户端） |

---

## 6. 已知边界与风险（必须在 UI 或交付说明中标注）

1. **新发「角色权益」码目前客户端无消费入口**：客户端只有旧 `roleCodeRedeem`（兑换 `fhes_role_codes`），不认识 `productcodes` 里的 `kind='role'`。本轮**仅落库**，客户端消费须与激活页同批实现。发码中心须明确提示，避免顾问误以为发了即可用。
2. 线上 `productcodes` **0 行**，无历史兼容负担；`fhes_product_master` 云端**不存在**，首次灌入由顾问手动触发（不自动写库）。
3. `verify` 无鉴权、按任意两项匹配，属既有设计；本轮不扩大也不收紧。
4. 本轮不含部署。改造完成后须主理人**当轮显式授权**才重发 `fhes-relay-svc/` → lrDReX。

---

## 7. 流程

架构师只读测绘（已完成）→ **本底稿落盘** → 工程师按本底稿实现 + 自验（含构建/基线刷新）→ QA 独立验证（含变异防假绿）→ 主理人授权部署 → 线上只读取证。
