# FHES 12 个外链 JS · sharecode 生效核对回执（2026-12-24）

## 一、结论
**生效，且是按平台设计的「会话 Cookie」机制生效，不依赖在每个 JS URL 拼 sharecode。**
线上 `index.html` 的 12 个 `<script src>` 原文均只带 `?v=<hash>`、不含 sharecode 参数，这是正常的；客户浏览器打开 `?sharecode=VKBTMFSNEY` 后，平台下发 HttpOnly 会话 Cookie，后续 12 个同源 JS 请求自动携带该 Cookie 并全部放行加载。

## 二、HTML 中 12 个外链 JS 原文（`src` 均不带 sharecode）
1. `fhes-data.28a5157fbb2c.js?v=bd0d5f9e`
2. `fhes-rs-framework.065b9e1955b3.js?v=065b9e19`
3. `fhes-rx-shelf.7c4e1a9b3f2d.js?v=39958795`
4. `fhes-records.f228f0c2.js?v=058d8ab4`
5. `fhes-eval-p0.517e00aeaf7b.js?v=517e00ae`
6. `fhes-v30-derive.4f38b801f1bd.js?v=4f38b801`
7. `fhes-chain6-copy.687b65e9b9e3.js?v=687b65e9`
8. `fhes-elder-s25.08093a33.js?v=08093a33`
9. `fhes-child-s24.a98e0e8b.js?v=a98e0e8b`
10. `workbuddy-cloud-sdk.js?v=c52b7ce1`
11. `fhes-homeia.1091cfb1.js?v=1091cfb1`
12. `fhes-journey.36bc168d.js?v=36bc168d`

## 三、四场景实测对照（同一 JS `fhes-data.28a5157fbb2c.js?v=bd0d5f9e`）
| 场景 | 请求 | HTTP | 结果 |
|---|---|---|---|
| ① 裸主页面（无 sharecode 无 Cookie） | `/` | **403** (3174B) | 入口闸生效，sharecode 是唯一入口 |
| ② 主页面带 sharecode | `/?sharecode=VKBTMFSNEY` | **200** (2544712B) | 下发 HttpOnly Cookie `__wb_rsc` |
| ③ 裸直取 JS（无 sharecode 无 Cookie，带页面 Referer 亦然） | `/fhes-data...js?v=bd0d5f9e` | **403** (3174B) | 未持有 sharecode 会话时拒绝 |
| ④ 带 sharecode 会话 Cookie 裸取 JS（不加 sharecode 参数） | `/fhes-data...js?v=bd0d5f9e` + `__wb_rsc` | **200** (353088B) | 浏览器真实加载场景，放行 |

Cookie：`__wb_rsc`（HttpOnly，path `/`，secure，域名 `xunyibao-advisor-workbench.app.workbuddy.host`）。

## 四、全 12 JS 按浏览器真实场景逐字节核对
用「主页面带 sharecode 换发的 `__wb_rsc` Cookie」+「HTML 原样 src（不带 sharecode 参数）」逐一拉取，全部 HTTP200 且与本地真源逐字节全等（`ALL_12_VIA_SHARECODE_COOKIE_EXACT=True`）：

| # | 文件 | HTTP | 字节 | md5 |
|---|---|---|---|---|
| 1 | fhes-data.28a5157fbb2c.js | 200 | 353088 | bd0d5f9e |
| 2 | fhes-rs-framework.065b9e1955b3.js | 200 | 24656 | 065b9e19 |
| 3 | fhes-rx-shelf.7c4e1a9b3f2d.js | 200 | 107450 | 39958795 |
| 4 | fhes-records.f228f0c2.js | 200 | 8102 | 058d8ab4 |
| 5 | fhes-eval-p0.517e00aeaf7b.js | 200 | 12224 | 517e00ae |
| 6 | fhes-v30-derive.4f38b801f1bd.js | 200 | 453189 | 4f38b801 |
| 7 | fhes-chain6-copy.687b65e9b9e3.js | 200 | 985 | 687b65e9 |
| 8 | fhes-elder-s25.08093a33.js | 200 | 7758 | 08093a33 |
| 9 | fhes-child-s24.a98e0e8b.js | 200 | 7038 | a98e0e8b |
| 10 | workbuddy-cloud-sdk.js | 200 | 71891 | c52b7ce1 |
| 11 | fhes-homeia.1091cfb1.js | 200 | 7514 | 1091cfb1 |
| 12 | fhes-journey.36bc168d.js | 200 | 50104 | 36bc168d |

## 五、口径纠偏（重要）
此前批量取证时为绕开单文件 403，采用的是「在每个外链 JS URL 上追加 `&sharecode=VKBTMFSNEY`」的取法。真实机制并非 URL 参数放行，而是**主页面 sharecode 换发的 HttpOnly 会话 Cookie 放行同源资源**；线上 HTML 的 `src` 不带 sharecode 属正常设计，客户正常打开分享链接即可完整加载全部 12 个 JS。裸 curl 单个 JS 得 403 是既有访问策略，非线上故障。

## 六、边界
本轮为纯只读取证，零改码、零部署；线上仍 `f6e502fa` / 2,544,712B，ADV / relay `047806b1` / 模型云全零改。
