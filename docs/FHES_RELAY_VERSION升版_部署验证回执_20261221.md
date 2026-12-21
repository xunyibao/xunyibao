# FHES RELAY_VERSION 升版 — 部署验证回执（2026-12-21）

## 目的
上一轮「授权即绑定」部署后，因 `RELAY_VERSION` 仍为 `1.1.11` 且线上 server.js 不可 HTTP 直取，缺少单一线上指纹证明新代码块生效。本轮把版本戳从 `1.1.11` 升到 `1.1.12`，使 `/api/bootinfo` 的 `version` 成为线上可观测指纹，再部署验证。主理人「升版后重新部署一次验证」＝显式授权。

## 改动（仅两处版本号 + 版本行注释，功能零改）
- `_publish_relay_newcloud/server.js` 第 21 行：`RELAY_VERSION = '1.1.11'` → `'1.1.12'`，注释同步标注授权即绑定。
- `_publish_relay_newcloud/package.json` 第 3 行：`version: 1.1.11` → `1.1.12`（两处一致）。
- 授权即绑定逻辑（`__FHES_CONSENT_BIND_V1__`×1、`consent_auto_bind`×3）原样保留，零改动。

## 核验（部署前，全通过）
| 项 | 结果 |
|---|---|
| 新 `server.js` 指纹 | `23ad3421a8dc2923edbf28d6b87df665` / 410,118 B（较 `672c4a4a` 410,157B 少 39B，全部来自版本行注释缩短） |
| 新 `package.json` 指纹 | `57fb347a34b2edec647c0fd4a533fc69` / 254 B |
| `node --check server.js` | PASS |
| 版本两处一致 | server.js L21 = `1.1.12`，package.json L3 = `1.1.12` |
| 旧版本残留（排除种子） | 0 |
| CRLF 行数 | 3534 → 3534（不变，换行符保真） |
| 逐字节可逆 | 版本行还原后 md5 = `672c4a4a`（上一轮线上版）；package.json 还原 = `e2f25966` |
| 回退点 | `.relay_version_bump_baseline_20261221/{server.js,package.json}` = `672c4a4a` / `e2f25966`（完好） |

## 部署
整目录 node，`verified:true`、`deployedAs:http-service`、sandbox `d4946504`、链接 `https://xunyibao-test.app.workbuddy.host/?sharecode=7JURFAAY5E` 不变。CLI `18e4767f`、ADV 前端 `86e8fb3f`、灰度 `609d2b06`、model `98cf2882` 均零改。

## 线上验证（关键：version 指纹生效）
| 探测 | 结果 | 判读 |
|---|---|---|
| `GET /api/bootinfo?sharecode=...` | `{"source":"sqlite","users":8,"events":9,"sqlite":true,"cloud":true,"version":"1.1.12"}` | **version 由 1.1.11 升为 1.1.12，线上指纹建立成功**，证明新 server.js 已生效 |
| `GET /api/health?sharecode=...` | `fhes-sync-bridge ok (cloud=on)` | node 在跑，未降级静态 |
| `GET /api/model/version?sharecode=...` | `ok:true, version:0.2.0, llmConfigured:true, deepseek-chat` | 模型云代理未退化 |
| `OPTIONS /api/fhes/consent?sharecode=...` | 204 | CORS 预检前置放行仍在 |
| `POST /api/fhes/consent`（裸路径无 sharecode） | 403 | 与上一轮一致，平台网关 sharecode 闸未变 |
| `POST /api/fhes/consent?sharecode=...`（无 token） | 401 | 穿透到 node 层后全局 token gate 拒绝；`__p3Deny` 的 403 仅用于 `not_self` 代签场景，无 token 走 401 属预期，**非退化** |

401 与上一轮 403 的差异来自请求是否带 sharecode（拦截层不同：平台网关 403 vs node 全局 gate 401），非代码退化——本轮相对上一轮线上版逐字节仅版本行不同，鉴权逻辑零改。

## 取证边界
线上 server.js 源码仍不可 HTTP 直取；但本轮 version 指纹从 1.1.11→1.1.12 的可见跃迁，已能证明部署的是含授权即绑定的新代码。真机业务行为（授权页填 `212602` 签署后顾问审核面板显示「已绑定」）仍交主理人/独立 QA，未在生产写测试数据。

## 回退
- 回退到「授权即绑定 + 旧版本 1.1.11」：`.relay_version_bump_baseline_20261221/server.js`（`672c4a4a`）+ `package.json`（`e2f25966`）覆盖后重新部署（需显式授权）。
- 回退到授权即绑定之前：`.consent_bind_baseline_20261221/server.js`（`1c0a9a1c`）。

## 管理入口
**前往「设置—数据管理—应用」中管理**。
