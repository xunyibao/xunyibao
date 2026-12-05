# FHES 验证码「限流误报」修复 · 实施底稿 V1.0

> 日期：2026-12-04　授权：主理人当轮明确「授权完整修复+部署」（AskUserQuestion）
> 依据：`docs/FHES_验证码发送失败_只读取证与绕过方案_V1.0_2026-12-04.md`
> 真源根：`E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/`
> 目标：把 429 按号限流从「发送失败，请重试」里分离，显示准确提示；**零新增采集、算法不动**。

---

## 1. 权威前提（已实证，非推断）

### 1.1 SDK 429 错误对象结构（`publish-personal/workbuddy-cloud-sdk.js` md5 `c52b7ce1`/71891B，不改）

`request()` 对非 2xx → `qe(n.status, body)` → `h(...)`；SDK 本体实测（连发同号触发 429）捕获：

```
error KEYS  = ["kind","message","status","code","cause"]
status      = 429
kind        = "rate-limited"
code        = "resource_exhausted"
message     = "Your phone can receive up to 1 text message per minute."
```

→ 判据可靠：`e.status===429 || e.kind==='rate-limited' || /per minute/i.test(e.message)`。

### 1.2 服务端限流事实（连发探测实证）

- 同一手机号 1 分钟内最多 1 条；首次 200、同号第 2 次必 429。
- 6QA9X 通道本身健康（首次请求恒拿到 verification_id）。

---

## 2. 改动范围（唯一文件，两处回调）

**唯一改动文件**：`publish-personal/fhes-workspace.html`（当前 `aff9bc89`/1849532B，纯 CRLF）
**不碰**：SDK、任何外置 JS、relay、云端数据、顾问端、门禁三锁。

### 2.1 新增共用判定函数（放 L16328 `_authOtp` 声明之前，紧跟 `qtAcctMsg` 之后）

```js
function sendOtpErrMsg(r){
var e=r&&r.error;
if(e&&(e.status===429||e.kind==='rate-limited'||/per minute/i.test(e.message||'')))return '操作太频繁，请1分钟后再试';
return '发送失败，请重试';
}
```

### 2.2 改动点 A — `qtAcctSend()` L16315（云端账户绑定弹窗）

改前：
```js
if(r.error){err.textContent='发送失败，请稍后重试';if(btn){btn.disabled=false;btn.textContent='获取验证码';}return;}
```
改后：
```js
if(r.error){err.textContent=sendOtpErrMsg(r);if(btn){btn.disabled=false;btn.textContent='获取验证码';}return;}
```
（catch L16319 保持 `err.textContent='发送失败，请重试'` 不变——catch 是网络层异常，非 429。）

### 2.3 改动点 B — `authSmsSend()` L16336（登录主表单，截图对应处）

改前：
```js
if(r.error){authSmsMsg('发送失败，请重试');if(btn){btn.disabled=false;btn.textContent='获取验证码';}return;}
```
改后：
```js
if(r.error){authSmsMsg(sendOtpErrMsg(r));if(btn){btn.disabled=false;btn.textContent='获取验证码';}return;}
```
（catch L16339 保持不变。）

---

## 3. 体积预算（硬约束）

| 项 | 字节 |
|---|---|
| 当前产物 | 1849532 B |
| 客户端上限 | 1850000 B |
| 余量 | **468 B** |
| 本改动净增（估） | 约 +160~200 B（函数体 + 两处文案替换，旧文案缩短抵消部分） |

改后须实测 `≤1850000`；若超限，先用「删空行/缩短注释」等量瘦身，不动任何逻辑。

---

## 4. 执行顺序（铁律）

1. **备份**三副本到 `_bak_client_otpmsg_20261204_<HHMMSS>/`（cp -p，保留 CRLF）。
2. **字节级改码**：用 Node Buffer 脚本精确替换两处锚点 + 插入函数；校验锚点唯一、`crlf=lf+1`、`loneLf=0`、`loneCr=1`、末字节 `0x0D`。
3. **三副本同步**：`cp -p` fhes-workspace.html → family.html、index.html，md5 全等。
4. **语法隔离**：3 个内联 script 块用 `vm.Script` 分别解析，零语法错。
5. **独立 QA**（新 agent，变异真红）：控制组验证改动生效；变异组把 `sendOtpErrMsg` 改回原样必须 FALSE→真红；判据 `status429/kindRL/perMin` 三分支各自变异必须真红；零假绿。
6. **主理人已授权部署** → `workbuddy_sites_deploy`（directory=`publish-personal`，entry=`index.html`，domainPrefix=`xunyibao-family-health`）覆盖 6QA9X，链接不变。
7. **线上逐字节取证**（Node https 带 sharecode + 时间戳绕 CDN）：三 HTML md5/字节全等 + 新函数/新文案命中。
8. **刷锁判定**：客户端无 md5 锁（grep `aff9bc89`/`1849532` 在门禁脚本零命中）；顾问端三锁本轮不涉，复核不回归即可。
9. **日志追加**。

---

## 5. 验收判据

| # | 判据 | 期望 |
|---|---|---|
| V1 | 三副本 md5 全等 | PASS |
| V2 | 纯 CRLF（crlf=lf+1/loneLf=0/loneCr=1/末0x0D） | PASS |
| V3 | 产物字节 ≤1850000 | PASS |
| V4 | 3 script 块零语法错 | PASS |
| V5 | 429 → 显示「操作太频繁，请1分钟后再试」 | PASS |
| V6 | 401/网络错 → 仍显示「发送失败，请重试」 | PASS |
| V7 | 变异真红 + FALSE_GREEN=0 | PASS |
| V8 | 线上三 HTML 逐字节 = 本地 | PASS |
