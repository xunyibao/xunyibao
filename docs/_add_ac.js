const fs = require('fs');
const p = 'PRD_角色登录与资质识别_V5.0.7.md';
let L = fs.readFileSync(p, 'utf8').split('\n');
const idx = L.findIndex(x => x.startsWith('| **AC-42**'));
if (idx < 0) { console.error('ANCHOR MISS'); process.exit(3); }
L[idx + 1] = ''
  + '| **AC-43** | 表 A 有 `H-FAM-01`（`role=family`、`status=active`、`validTo=0`、`maxUses=0`、`boundUid=当前 uid`）；表 B **无**该 uid 的 `family` 记录（顾问端未落库） | 输 `H-FAM-01` → `roleCodeSubmit()` | ①兑换全程 **`POST` 请求计数 = 0**（拦 fetch 统计所有 `POST /api/submit/*`，⛔ 含不得出现的新请求键）②`roleGrantOf(\'family\')` ⇒ **`{granted:true, why:/'ok\', code:/'H-FAM-01\'}`**（来源为表 A）③`canShowLevel(\'L2\')===true` 且 `#l2Workbench` 非空 ⇒ 证明「零写 + 即时生效」并存 |\n'
  + '| **AC-44** | 表 A `H-FAM-01` 仍 `status=active` 且 `boundUid=当前 uid`；**同时**表 B 该 uid 的 `family.state=\'revoked\'`（否决位与绑定位并存） | 登录 / `roleGrantPull(true)` | `roleGrantOf(\'family\')` ⇒ **`{granted:false, why:/'revoked\'}`**（第 ⑤ 步否决优先于第 ⑦ 步绑定）；`canShowLevel(\'L2\')===false` 且 `#l2Workbench` 为空 ⇒ 证明「收回即关入口」不被旧绑定反向覆盖 |';
L.splice(idx + 1, 0, ...[]);
// 修正标题
const t = L.findIndex(x => x.startsWith('## 10. 验收标准'));
L[t] = '## 10. 验收标准（AC-01 ~ AC-44）';
fs.writeFileSync(p, L.join('\n'));
console.log('ok');
