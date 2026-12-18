# FHES 独立模型云 P1 — /v1/interpret 与 /v1/batch/evaluate 实装规格

> 日期：2026-12-18　专家：星衡
> 前置：P0 已上线（`fhes-model-svc` / appId `tAnCM5F402F3Ri2f2fqsZG` / sharecode `M4RPGIZME6`），单一权威内核对拍 60/60。
> 本轮：把两个 501 骨架端点转实装。**不建应用、不改双端、不动线上**，仅本地建模 + 验收，部署另行授权。

## 一、铁律（不可破）
1. **单一权威内核**：两个端点一律复用 `kernel.diag` / `kernel.composeReport`，零算法重复；不得另写一套评分。
2. **评分与解读解耦**：interpret 的评分/报告结构永远返回；解读失败（无凭证/调用失败/超时）只置 `interpretation.available=false` 与明确降级文案，不影响评分、不静默、不拿旧缓存冒充。
3. **同输入同输出**：评分确定性由内核保证；解读缓存 key 必须含 algo/题库/报告模板/提示词四版本 + mid + model + role + audience + 规范化 answers，任一版本变化即失效。
4. **提示词集中**：提示词模板、版本、降级文案统一在 `prompts.js`，两端不得各存一份。
5. **合规**：解读文案禁疗效/治疗/诊断承诺，强制带 disclaimer；LLM 凭证只从 env 或同目录文件读，绝不回显。

## 二、/v1/interpret 契约
- 方法：POST；鉴权：`x-fhes-model-key`（同 P0）。
- 入参：`{system, answers, mid, model, role?, audience?}`（同 diagnose），`role=self|consultant`，`audience=client|internal`。
- 出参（HTTP 200）：
  ```
  { ok:true, version, traceId,
    data:{ scoring:{systems,fused,any}, report:{blocks,...},
           interpretation:{ available, text, source:llm|degraded-no-key|degraded-error|cache,
                            model?, promptVersion, reason? },
           cache:{hit,key}, mid, model } }
  ```
- 流程：校验 → `diag` → `composeReport` → 算缓存 key → 命中则回（标 `source:cache`）→ 未命中且有凭证则构建提示词并 `fetch` LLM（OpenAI 兼容 `/chat/completions`，AbortController 超时）→ 成功写缓存 → 失败走降级。
- 无凭证：不调 LLM，返回结构化降级 + 完整评分（HTTP 200，非 501/500）。
- 参数错误：非法 system/model 仍按 P0 返回 400。

## 三、/v1/batch/evaluate 契约
- 方法：POST；鉴权同上。
- 入参：`{items:[{mid,system,answers,model}, ...], model?, withReport?}`；`items` 为非空数组且 ≤200。
- 出参（HTTP 200）：
  ```
  { ok:true, version, traceId,
    data:{ batch:true, summary:{total,succeeded,failed},
           items:[{index,ok,mid,system,model,systems,fused,any,report?} |
                  {index,ok:false,error:{code,msg}}] } }
  ```
- 单条失败隔离：坏数据只让该项 `ok:false`，不影响整批；整批参数错误（非数组/超上限）返回 400。
- 不做 LLM 解读（保持确定性与解耦）；`withReport:true` 时每条附 `composeReport` 结构，供顾问端批量出报告。

## 四、验收标准（本地）
- 对拍：`test_crosscheck.js` 60/60 不退化（kernel.js 不动）。
- API 自检：原有全过；interpret 不再 501（无凭证 200 + 降级 + 评分在）；batch 逐字段与单条 diagnose 一致、单条失败隔离、超限 400。
- LLM 真链路：`test_llm_mock.js` 起本地 mock LLM（OpenAI 兼容），注入凭证后验证：调用成功、提示词带合规口径、缓存命中第二次不再请求、换 mid/source 失效、调用失败走降级、凭证不回显。
- 变异测试：改一处 interpret 解耦逻辑/batch 隔离逻辑，断言必须 FAIL，恢复后全绿（零假绿）。
- 语法：`node --check` 全过。

## 五、回滚与闸口
- 回滚点：`_bak_model_p1_20261218/`（kernel/server/test_api/surveys/package/svc.key，指纹见备份校验）。
- 部署：本轮不部署。授权后按 node 服务覆盖 `fhes-model-svc` 独立应用（同 appId/sharecode/域名复用），线上取证 health/version/interpret/batch + key 校验。
