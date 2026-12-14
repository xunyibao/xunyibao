# FHES 顾问端侧栏滚动修复规格 V6.0

- 编号：ADV-SIDESCROLL-V6-SPEC-20261214
- 时间：2026-12-14
- 对象：顾问端（xunyibao-test / `wbapp_VTpCS5dkUaWmo6a6m2t7S9`）
- 基线：V5 验证态已上线 `bbc1e3b9`（1,531,281 B）

## 一、反馈与取证

反馈：截图中红框圈的「②预约与活动」卡看不全，怀疑下面还有内容。

取证（CDP 实测线上 DOM 几何）：
- `#side`：`display:flex; flex-direction:column; height=900px(100vh); overflow-y=visible`（不滚动），`scrollHeight=1798`。
- 子元素：`.side-h`(97px) / `#advHubRoot`(1638px) / `#sideFoot`(59px)。
- `#advHubRoot` 内五卡高度：①205 ②180 ③274 ④193 ⑤174，总 `advBizRoot`=1133px；第②卡底 1098px，已在 900px 视口外；③④⑤卡完全不可见。
- 结论：**内容一条没少，是 `#side` 固定高度且不滚动，工作台容器溢出被裁且无滚动条**。根因在 V1 `hubMount()` 把工作台容器作为 `#side` 直属子节点插入，而基类滚动区 `.side-nav{flex:1;overflow-y:auto}` 已被 V1 导航折叠取代，没有承接滚动。

## 二、拍板口径

1. 修复范围：**仅工作台区滚动**（`#advHubRoot` 限高 + 内部滚动），标题栏 `.side-h` 与底栏 `#sideFoot` 固定不动。
2. 卡片密度：**保持现状只加滚动**，不改任何卡片内容与排版。

## 三、方案

追加幂等样式块 `<style id="advSideScrollCss">`（独立 `<script>` 块内注入 style，遵循既有追加块模式）：
```css
#advHubRoot{max-height:calc(100vh - 160px)!important;overflow-y:auto!important;overscroll-behavior:contain!important}
```
- `160px` = 标题栏 97 + 底栏 59 + 安全余量 4，保证侧栏三块总和恰在 100vh 内。
- `overscroll-behavior:contain` 防止滚动穿透到页面。
- 幂等：注入前检测 `#advSideScrollCss`，存在则不重复创建。
- 不改 V1-V5 任何注入块；原 HTML 字节逐字保留，仅追加一个 `<script>` 块到最后一个真实 `</body>` 前（`lastIndexOf` + 前串 `</script>` 锚点，沿用 V3-V5 校验）。

## 四、可行性实测（追加前，页面内临时注入验证）

| 状态 | side.ovY | host.clientH | host.scrollH | canScroll | 滚到底第⑤卡 |
|---|---|---|---|---|---|
| 修复前 | visible | 1638 | 1638 | false | top1348（视口外，不可见） |
| 方案C注入后 | auto(advHubRoot) | 739 | 1851 | true | top236/bottom459（**完整可见**） |

## 五、验收标准

- 注入块唯一、整页 script 编译 bad=0、CRLF loneLF=0、去块后与基线逐字全等。
- 专项含变异零假绿：缺失 max-height / overflow / overscroll / 幂等检测，变异必须被捕获。
- V1-V5 专项兼容（补剥 V6 块）、语法守卫、全套回归全绿。
- CDP 无头真行为：标题栏与底栏位置固定、工作台区可滚、滚到底第⑤卡完整可见、幂等不重复注入、JS 异常 0。
- 未授权不上线；客户端零改动。

## 六、回滚

回滚备份 `_bak_advside_v6_20261214/advisor.html`（`bbc1e3b9`），去追加块即恢复。
