# FHES 绑定顾问 / 数据授权 uid 漂移修复 B · ADV/relay 整目录部署上线取证回执（2026-12-26）

## 一、授权与部署
- 主理人显式授权「授权部署上线(推荐)」；整目录 node 部署 `E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_newcloud` 到 VTpCS。
- 返回 `verified=true`，sandbox `d494650417ac4790bdcaee3b3b25da8a`，shareLink `https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E` 未变，genie `.wbapp_VTpCS5dkUaWmo6a6m2t7S9.genie`。
- 部署前三向对账：线上 `bootinfo` users=8、`/api/users` 无 212085、ADV 前端 1,889,539B；本地 `server.js` `89d54c99`/433,263B、`relay-data.db` `b3c0aca3`/1,699,840B(+11行)、`public/index.html` `5768866e`。

## 二、上线取证全绿（12/0 + 复核）
- ADV 前端两轮逐字节 EXACT：`5768866e`/1,889,539B，`__wb_rsc` Cookie 在链。
- `/api/bootinfo` 两轮：`source=sqlite, cloud=true, version=1.1.15, users=9`（8→9，证明重启从云备份镜像幂等补回 212085）。
- `/api/users` 两轮：出现 `2120857388729761792` 且 `bound_advisor_id=2126021601588674560`；既有 `UMTLI6RD877J`/`UMUPER2XHG1P` 全保留、零覆盖。
- 鉴权闸保留：匿名 `GET /api/fhes/consent?customer_key=2120857388729761792&grant_to=2126021601588674560` 返回 401/403（未放越权）。
- CLI 线上零漂移：`9cc97e45`/2,632,762B。relay 版本 `1.1.15` 未变。

## 三、效果与边界
- 线上 relay 主源已恢复 `2120857388729761792` 的绑定（212602 / 工号 212602）与 consent 5 项授权（assess/profile34/disease_bind/journey/temp8，explicit、未撤销）；客户端账户与安全页 `loadConsentStatus()` 从 `/api/users[uid].bound_advisor_id` 回填 boundId 并读 consent，两处回显恢复。
- 云 `profiles.bound_consultant_id` 未写（RLS auth.uid()=真实用户、relay 无 service_role，不可 anon 伪造）；如需写回须真实登录态触发正常绑定流程。
- 真实付费账号＋安卓/iOS 真机专人复测仍为质量边界；手机端旧版缓存需用户侧清理。

## 四、资产
- 上线脚本 `_verify_bind_reconcile_online.py`（12/0）；本地契约 `_verify_bind_reconcile.py`（38/0）、smoke `_smoke_bind_reconcile.py`（7/0）、变异 `_mutate_bind_reconcile.py`（3/0）、补丁 `_patch_bind_reconcile.py`。
- 回退点 `.bind_reconcile_baseline_20261226/{server.js=047806b1, relay-data.db=8dd4efdf}`；本地改码验收回执 `FHES_绑定顾问与数据授权uid漂移修复B_本地改码验收回执_20261226.md`。
