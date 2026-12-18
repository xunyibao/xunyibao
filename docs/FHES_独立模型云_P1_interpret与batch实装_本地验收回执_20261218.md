# FHES 独立模型云 P1 — interpret / batch 实装 · 本地验收回执

> 日期：2026-12-18　专家：星衡　状态：**本地建模完成，未部署、未改双端、未动线上**（部署须另行授权）

## 一、本轮完成
把独立模型云两个 501 骨架端点转为实装：
- `POST /v1/interpret`：LLM 解读，**与评分完全解耦**。
- `POST /v1/batch/evaluate`：批量评估，逐条复用单一内核，**单条失败隔离**。

## 二、铁律执行
1. **单一权威内核**：两端点一律调 `kernel.diag` / `kernel.composeReport`。`kernel.js` 逐字节未改（`5ae90138`，cmp 全等），对拍 60/60 不退化。
2. **解耦**：interpret 无论解读成功/失败/无凭证，评分与报告结构永远返回；失败仅置 `interpretation.available=false` + 明确降级文案，HTTP 200，非 501/500，不静默、不以旧缓存冒充。
3. **缓存**：key 含 algo/svcVersion/题库/RPT 模板/提示词四版本 + mid + model + system + role + audience + 规范化 answers；换 mid 即失效；只缓存成功解读，失败不缓存。
4. **提示词集中**：新增 `prompts.js` 唯一来源（SYSTEM_PROMPT 含医疗边界与 disclaimer，IPT/1.0），两端不各存。
5. **凭证不回显**：llm key 仅从 env/`llm_key` 文件读，响应体零出现（测试断言）。

## 三、交付物指纹
| 文件 | md5(8) | 字节 | 说明 |
|---|---|---|---|
| kernel.js | 5ae90138 | 8106 | **未改**（对拍基准） |
| prompts.js | 7ffa158b | 2971 | 新增：提示词模板/版本/降级文案 |
| server.js | fb829845 | 12345 | 实装两端点 + LLM 调用 + 缓存 + 凭证兜底 |
| surveys.json | df3434ed | 157755 | 未改 |
| test_crosscheck.js | 04a97e50 | 6316 | 未改 |
| test_api.js | 76b57f5d | 5766 | 更新：interpret/batch 断言 |
| test_llm_mock.js | 817742d9 | 5382 | 新增：LLM 真链路 mock 测试 |
| svc.key | 2b64a9c0 | 37 | 未改 |

## 四、验收结果（全绿）
| 项 | 结果 |
|---|---|
| 内核对拍 | **60/60**（内核未动，零漂移） |
| API 自检 | **22/22**（含 interpret 非501/解耦/降级、batch 汇总/逐字段/隔离/空数组与超限 400/withReport、key 403） |
| LLM 真链路 mock | **14/14**：真调用成功→提示词版本随响应→凭证不回显→缓存命中不再请求且评分仍本次重算→换 mid 失效重请求→调用失败降级 200 且评分完整→batch 与单条逐值一致 |
| 语法 | server/prompts/kernel/test_api/test_llm_mock 全 `node --check` 通过 |
| 变异测试（零假绿） | ①降级 source 伪造 llm → `interpret 降级明确` FAIL；②batch 失败项伪造 ok:true → `batch 失败项隔离` FAIL；③缓存命中禁用 → 缓存两断言 FAIL（calls=4）；恢复后 60/60+22/22+14/14 全绿 |

## 五、回滚点
`_bak_model_p1_20261218/`：kernel(5ae90138)/server(271d67cf)/test_api(1dcd23a6)/surveys/package/svc.key，改动前原样。`server.js` 回滚即恢复 P0 骨架态。

## 六、部署闸口（待授权）
本轮**不部署**。授权后按 node 服务整目录覆盖 `fhes-model-svc` 独立应用（appId `tAnCM5F402F3Ri2f2fqsZG` / sharecode `M4RPGIZME6` / 域名前缀 `fhes-model-svc` 全部复用），线上取证：health/version（llmConfigured=false 缺省）/interpret 降级 200/batch/key 403。
- 备注：LLM 凭证当前**未配置**，interpret 上线即走明确降级（评分照常）。要启用真实解读，需在部署目录放 `llm_key`（+可选 `llm_url`/`llm_model`）后重部署，或届时注入 env。合规边界已内置提示词。
