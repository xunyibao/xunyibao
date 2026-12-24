/* 从 CLI 真源导出桥接表所需在链资产为 JSON（只读） */
const fs = require("fs"), vm = require("vm");
const P = "E:/询祐阁文件/中间件/FHES家庭健康赋能系统/询易宝小程序-数据包/_publish_relay_oldcloud_export/index.html";
const s = fs.readFileSync(P, "utf8");
function grab(name, oc, cc) {
  const i = s.indexOf(name + "=" + oc);
  if (i < 0) throw new Error("not found " + name);
  let d = 0, instr = null, esc = false;
  for (let j = i + name.length + 1; j < s.length; j++) {
    const c = s[j];
    if (instr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === instr) instr = null; }
    else { if (c === '"' || c === "'" || c === "`") instr = c;
      else if (c === oc) d++;
      else if (c === cc) { d--; if (d === 0) return s.slice(i + name.length + 1, j + 1); } }
  }
  throw new Error("unclosed " + name);
}
const ctx = {};
vm.createContext(ctx);
for (const [n, oc, cc] of [["PRACTICE_SEED","{","}"],["FHES_SKU","{","}"],
                            ["GATE_TO_PRACTICE","{","}"],["GATE_TO_DEEPTEST","{","}"],
                            ["GATE_DIMS","[","]"],["HUNPO_KEYS","[","]"],["TQ_INDICES","[","]"]]) {
  vm.runInContext("var " + n + "=" + grab(n, oc, cc) + ";", ctx);
}
const out = {
  PRACTICE_SEED: ctx.PRACTICE_SEED, FHES_SKU: ctx.FHES_SKU,
  GATE_TO_PRACTICE: ctx.GATE_TO_PRACTICE, GATE_TO_DEEPTEST: ctx.GATE_TO_DEEPTEST,
  GATE_DIMS: ctx.GATE_DIMS, HUNPO_KEYS: ctx.HUNPO_KEYS, TQ_INDICES: ctx.TQ_INDICES
};
fs.writeFileSync("_bridge_assets_cli.json", JSON.stringify(out, null, 1), "utf8");
console.log("EXPORTED", Object.keys(out).map(k => k + "=" + (Array.isArray(out[k]) ? out[k].length : Object.keys(out[k]).length)).join(","));
