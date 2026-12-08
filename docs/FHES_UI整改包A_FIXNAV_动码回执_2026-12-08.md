# FHES UI 整改 · 包 A `FIX-NAV` 动码回执

日期：2026-12-08
授权：主理人「按方案1开始落地实施」（方案 1 = 两包：A FIX-NAV → BCD GUIDE+FOCUS）
基线：relay `16f2e54e` / 1,913,316B；personal `a3c2bdb6` / 1,913,268B
备份：`_bak_ui_fixnav_20261208_105854`（E 盘真源包内，relay/personal 各 2 文件，md5 与基线全等，可整目录回滚）

## 一、取证（动码前）

| 项 | 结果 |
|---|---|
| 四文件指纹 | relay `16f2e54e` ×2、personal `a3c2bdb6` ×2，与 L3 回执一致 |
| CSS 锚点 | `@media(min-width:700px){.l3-more-panel...}</style>` 各文件唯一命中 |
| JS 锚点 | `for(var j=0;j<btns.length;j++){btns[j].style.display='none'}` 各文件唯一命中 |
| CRLF | 4/4 纯 |
| genie 绑定 | 新链 `lrDReX` localDir 仍指向 `_publish_relay_oldcloud_export`（本轮未碰绑定） |

## 二、改了什么（纯增量，只动两处）

1. `l3Style` 追加 2 行：
   ```css
   #tabNav .tab-btn[data-l3-hidden="1"],
   #bottomNav .bn-item[data-l3-hidden="1"]{display:none !important}
   ```
2. `l3NavRender()` 循环 1 行 → 4 行：设置 `data-l3-hidden="1"` 属性，保留原 inline `display:none`。

**未改**：`switchTab()`、`applyNavVisibility()` 函数体、题库/计分/存档逻辑、tab-content 结构、L1/L2 API。
**根因闭环**：`applyNavVisibility()` 仍会写回 `style.display=''`，但属性选择器 + `!important` 使旧 tab 保持隐藏。

## 三、校验

| 项 | 结果 |
|---|---|
| dry-run | 4 文件预期 `16f2e54e→431205ab`、`a3c2bdb6→f0c079a2`，各 +171B，无异常 |
| 静态回归 `_ui_fixnav_verify.py` | **ALL_PASS**：指纹符合预期 ×4、CRLF 纯 ×4、前置锚点（L1/L2/L3/两函数）全在、新增锚点唯一、标记总数=3、旧 for 行已替换、`!important` 生效、diff removed 仅旧行 1 行 / added 仅 6 行、医疗词 0、零写回、`node --check` 4/4 |
| 行为冒烟 `_ui_fixnav_smoke.js` | **12/12 ALL_PASS**：API 完整、g1 API 未污染、两套导航 3 主入口、更多菜单 5 项、旧按钮标记+inline 隐藏、CSS `!important`、模拟 `applyNavVisibility()` 后标记仍在、重绘幂等、开合可恢复、`saveCalls=0` |
| 中途拦截 | 首轮 verify 1 项 FAIL：把通用闭合行 `    }` 当作唯一锚点（全文件多处），属校验脚本断言过严；改为整块唯一断言后 ALL_PASS。**动码内容未因此改动，非带病落盘** |

## 四、指纹演进

| 文件 | 动码前 | 动码后 | 字节 |
|---|---|---|---|
| relay/index.html | `16f2e54e` | `431205ab` | 1,913,316 → 1,913,487 |
| relay/family.html | `16f2e54e` | `431205ab` | 1,913,316 → 1,913,487 |
| personal/index.html | `a3c2bdb6` | `f0c079a2` | 1,913,268 → 1,913,439 |
| personal/family.html | `a3c2bdb6` | `f0c079a2` | 1,913,268 → 1,913,439 |

## 五、未做（按方案 1 的闸口）

- **未部署**：新链线上仍为 `16f2e54e`，本地包 A 为 `431205ab`；等主理人显式授权后按 genie 核验 → 部署 → 线上取证。
- **未做包 BCD**：其基线应为包 A 的已上线指纹，故在包 A 上线取证后才启动。
- 老链 `TirD7x`、顾问端 `VTpCS` 未碰；未推 GitHub。
- 375/768/1024/1440 真机/浏览器复核未执行（回执不写成已通过）。

## 六、产物

- 脚本：`_ui_fixnav_apply.py` / `_ui_fixnav_verify.py` / `_ui_fixnav_smoke.js`
- 备份路径记录：`_bak_ui_fixnav_path.txt`
- 上游：`FHES_UI整改拆包方案_20261208.md`、`FHES_UI整改规格_首访弹窗与个人线_20261208.md`
