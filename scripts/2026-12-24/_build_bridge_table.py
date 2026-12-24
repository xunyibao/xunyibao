# -*- coding: utf-8 -*-
"""新建「四面弱项→动作/练习/产品」桥接表（21子项逐项映射 + 家庭面两级阶梯）
所有动作/练习/产品 ID 与文案均引用在链权威资产 JSON，零臆造；不露价、不写疗效。
"""
import json, os, hashlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

D = r"C:/Users/24826/WorkBuddy/2026-12-05-22-34-25"
cli = json.load(open(os.path.join(D, "_bridge_assets_cli.json"), encoding="utf-8"))
mod = json.load(open(os.path.join(D, "_bridge_cases_model.json"), encoding="utf-8"))
CASES = {c["sCode"] + ":" + c["id"]: c for c in mod["cases"]}
CASE_BY_S = {}
for c in mod["cases"]:
    CASE_BY_S.setdefault(c["sCode"], c)  # A/B 唯一 sCode 首条
RULES = {r["c"]: r for r in mod["rules"]}
PS = cli["PRACTICE_SEED"]; SKU = cli["FHES_SKU"]
GTP = cli["GATE_TO_PRACTICE"]; GTD = cli["GATE_TO_DEEPTEST"]
HK = {k["key"]: k for k in cli["HUNPO_KEYS"]}
TI = {t["name"]: t for t in cli["TQ_INDICES"]}

def act(sCode):
    c = CASE_BY_S[sCode]
    return "%s / %s [%s级]｜%s｜%s" % (c["sCode"], c["id"], c["evidence"], c["scene"], c["action"])

def prac(ids):
    if not ids: return "无在链专属练习（不臆造）"
    return " ｜ ".join("%s %s·%s（%s/%s分钟/%s天）" % (k, PS[k]["name"], PS[k]["action"], PS[k]["freq"], PS[k]["durationMin"], PS[k]["streakTarget"]) for k in ids)

def sku(ids):
    return " ｜ ".join("%s %s" % (k, SKU[k]["name"]) for k in ids)

# 21 子项逐项映射（面 / 分组模块 / 子项 / 判弱阈值 / 数据源 / 动作sCode / 练习PS或GTP / SKU / 等级 / 依据与边界）
ROWS = [
 # Y面 五层能量场 5
 ("Y 表层","五层能量场","生理机能层（能量底座）","<50 留意","layerScore(body)", "S01","P03","MP03,P4,N03","候选·语义近邻",
  "动作取A级MC_0101睡眠关机仪式（RULES.layer=['body'],awareDim=体）；练习P03为vitality练习近邻，非五层一对一；产品不露价、不写疗效。"),
 ("Y 表层","五层能量场","感官体验层（五大能量门户）","<50 留意","layerScore(sense)", "S32","P02","N13,P9,MP02","候选·语义近邻",
  "动作取B级MC_0032视疲劳（awareDim=觉/社）；练习P02为情绪觉察近邻，非一对一；五层客户词取自Excel专名，不对客露体觉行社环。"),
 ("Y 表层","五层能量场","能量管理层（收支账本）","<50 留意","layerScore(action)", "S19","P07","N03,PR2,F6","候选·语义近邻",
  "动作取B级MC_0019运动不足（awareDim=行）；练习P07 21天核心习惯固化近邻；收支账本为对客比喻，不做医学判断。"),
 ("Y 表层","五层能量场","身心投射层（情绪转化器）","<50 留意","layerScore(social)", "S02","P02","P9,PR1,MP02","候选·语义近邻",
  "动作取A级MC_0102情绪波动（RULES.layer=['sense']）；练习P02身体情绪扫描近邻；情绪转化器保守口径，禁好转/排毒/瞑眩。"),
 ("Y 表层","五层能量场","身心平衡层（情绪总开关）","<50 留意","layerScore(balance)", "S23","GTP:shi","P4,N03,MP03","候选·语义近邻",
  "动作取A级MC_0106作息紊乱（breakKey=shi）；练习复用现成GATE_TO_PRACTICE.shi；环层30分制折算见chV2Scores，算法不动。"),
 # X面 六维本源 6
 ("X 本体","六维本源","身心和谐","<70 偏低","memberTanwei().indices[harmony]","S31","P01,P02","PR1,MP01,MP02,P9","现成（练习）",
  "PRACTICE_SEED P01/P02 ix=harmony 为代码现成挂接（enterWendaoPractice 按 score<70 自动选）；动作S31 A级语义近邻；产品为生活方式参考。"),
 ("X 本体","六维本源","活力指数","<70 偏低","memberTanwei().indices[vitality]","S03","P03,P04,P05,P06","PR2,MP03,MP04,MP05,MP06,N09","现成（练习）",
  "PRACTICE_SEED P03–P06 ix=vitality 现成挂接；动作S03 B级精力透支近邻；饮食补血等仅食养习惯，非疗效。"),
 ("X 本体","六维本源","自我成长","<70 偏低","memberTanwei().indices[growth]","S10","P07,P08","P1,MP07,MP08,N15","现成（练习）",
  "PRACTICE_SEED P07/P08 ix=growth 现成挂接；动作S10 B级认知模糊近邻；训练类练习为习惯固化，不做能力评判。"),
 ("X 本体","六维本源","生活丰盈度","<70 偏低","memberTanwei().indices[abundance]", "S13", None,"N15,W03","候选（产品）",
  "PRACTICE_SEED 无 ix=abundance 专属练习，不臆造补建；动作S13 B级意义感近邻；产品仅列在链SKU，不露价。"),
 ("X 本体","六维本源","洞察判断力","<70 偏低","memberTanwei().indices[insight]","S10","P09","MP09,P5,N05","现成（练习）",
  "PRACTICE_SEED P09 ix=insight 现成挂接；动作S10 B级近邻；行业信息源扫描为生活方式练习，非诊断。"),
 ("X 本体","六维本源","社会影响力","<70 偏低","memberTanwei().indices[influence]","S11", None,"PR1,B01,P5","候选（产品）",
  "PRACTICE_SEED 无 ix=influence 专属练习，不臆造补建；动作S11 B级社交回避近邻；产品不接支付、不露价。"),
 # Z面 十维生命状态 10（34项RULES与十维无一对一映射，全部候选/不臆造）
 ("Z 内核","十维生命状态","意识清晰","<50 留意","hunpoOf('me').taiguang","S10","P08","P1,N05,MP08","候选·语义近邻",
  "HUNPO_KEYS grp=benyuan；34项RULES无十维一对一映射，动作S10为语义近邻（非权威对应）；无专属练习，P08仅候选。"),
 ("Z 内核","十维生命状态","思维有序","<50 留意","hunpoOf('me').shuangling","S10","P07","P1,N05,MP07","候选·语义近邻",
  "grp=benyuan；动作S10语义近邻；P07习惯固化候选；不对客露体系词，禁能力评判。"),
 ("Z 内核","十维生命状态","生命热忱","<50 留意","hunpoOf('me').youjing","S12","P07","N15,P1,MP07","候选·语义近邻",
  "grp=benyuan；动作S12 B级动力缺失语义近邻；P07仅候选；不写疗效。"),
 ("Z 内核","十维生命状态","睡眠觉醒","<50 留意","hunpoOf('me').shigou","S01","P03","P4,MP03,N03","候选·语义近邻",
  "grp=shenti；动作S01 A级MC_0101睡眠关机仪式（breakKey=shi）强语义近邻；P03腹式呼吸候选；产品不露价。"),
 ("Z 内核","十维生命状态","代谢净化","<50 留意","hunpoOf('me').fushi","S08","P05,GTP:qi","N09,MP05,P3","候选·语义近邻",
  "grp=shenti；动作S08 B级代谢状态近邻；P05饮食补血+GATE_TO_PRACTICE.qi候选；禁好转/排毒/瞑眩表述。"),
 ("Z 内核","十维生命状态","生殖内分泌","<50 留意","hunpoOf('me').queyin","", None,"P4","无直接对应·不臆造",
  "grp=shenti；34项CASES/RULES无对应项，禁补动作、禁医学/疗效表述；P4仅作息节律支持候选，非专项。"),
 ("Z 内核","十维生命状态","免疫防御","<50 留意","hunpoOf('me').tunzei","S09","P03","N10,P4,MP03","候选·语义近邻",
  "grp=shenti；动作S09 B级MC_0009免疫低下（awareDim=体）强语义近邻；P03候选；N10日常养护，非医学宣称。"),
 ("Z 内核","十维生命状态","散结化解","<50 留意","hunpoOf('me').feidu","", "P04","P6,N12,MP04","无直接对应·不臆造",
  "grp=shenti；34项A/B级无散结对应，C级不进对客主链（G2）；禁疗效/散结宣称；P04/P6/N12仅候选舒缓通络。"),
 ("Z 内核","十维生命状态","排泄净化","<50 留意","hunpoOf('me').chuhui","S20","P04,GTP:qi","N09,MP04,P3","候选·语义近邻",
  "grp=shenti；动作S20 A级MC_0105肠道不适（breakKey=qi）强语义近邻；P04/微行动候选；禁排毒表述。"),
 ("Z 内核","十维生命状态","呼吸循环","<50 留意","hunpoOf('me').choufei","S06","P03","MP03,P4,F6","候选·语义近邻",
  "grp=shenti；动作S06 B级MC_0006呼吸相关体感反馈（awareDim=体）强语义近邻；P03腹式呼吸候选；非医学判断。"),
]

def resolve(sc, pr, sids):
    a = act(sc) if sc else "无在链A/B级对应动作（不臆造，C级draft不进对客主链）"
    parts = []
    for tok in (pr.split(",") if pr else []):
        if tok.startswith("GTP:"):
            k = tok.split(":")[1]; parts.append("GATE_TO_PRACTICE.%s（现成微行动）｜%s" % (k, GTP[k]))
        else:
            parts.append(prac([tok]))
    p = " ｜ ".join(parts) if parts else "无在链专属练习（不臆造）"
    return a, p, sku(sids.split(",") if sids else None)

wb = Workbook()
# ---- Sheet 0 总览与口径 ----
ws0 = wb.active; ws0.title = "00_总览与口径"
H1 = Font(bold=True, size=14, color="0F766E")
H2 = Font(bold=True, size=11, color="0A5D55")
NORM = Font(size=10)
rows0 = [
 ["FHES 四面弱项→动作/练习/产品 桥接表（21子项逐项映射 + 家庭面两级阶梯）", ""],
 ["日期 / 基线", "2026-12-24；CLI 83a3eb60 / 2,523,552B（改前线上 0688b8b9）；模型云 actions.js d08af67a（ACT/1.1）"],
 ["定位", "只读口径底稿（映射登记），不写 localStorage、不进评分主链、不改算法/题量/接口；对客展示落码须逐项单独授权"],
 ["四面 = 21 子项", "Y表层·五层能量场 5 + X本体·六维本源 6 + Z内核·十维生命状态 10 = 21；家庭面（家庭能量场）为聚合分，不逐项出子项，另列两级阶梯"],
 ["判弱口径", "五层/十维 <50 留意（chV2Scores/_chTenDimHtml/reportTen）；六维 <70 偏低（enterWendaoPractice）；家道六维 GATE 五档见 gateScore"],
 ["动作权威", "模型云 actions.js CASES A/B级（26条唯一sCode）+ RULES（34条）；C级 draft 不进对客主链（G2）；source 不对客"],
 ["练习权威", "CLI PRACTICE_SEED P01–P09（ix=harmony/vitality/growth/insight 现成挂接）+ GATE_TO_PRACTICE（家道六维6项微行动）"],
 ["产品权威", "CLI FHES_SKU（48项）；独立SKU走外部收款+产品码核销，不接支付、不露价、不写疗效、不 push 进 PRODUCTS/POST_SHEETS"],
 ["映射等级说明", "现成（练习）=代码已有字段挂接；候选·语义近邻=仅语义相近、无一对一权威映射；无直接对应·不臆造=在链无对应项，禁补"],
 ["统计", "现成（练习）4项 / 候选·语义近邻13项 / 候选（产品）2项 / 无直接对应·不臆造2项 = 21子项；家庭面两级阶梯1行"],
 ["免责尾句", "仅为生活方式自我观察参考，不构成医学或心理诊断。"],
 ["红线", "算法不动；不写疗效/好转/排毒/瞑眩；不对客露时气形神场空、魂魄、六根；作息规律统一为作息节律"],
]
for i, (k, v) in enumerate(rows0, 1):
    ws0.cell(i,1,k); ws0.cell(i,2,v)
    ws0.cell(i,1).font = H1 if i==1 else H2
    ws0.cell(i,2).font = NORM
    ws0.cell(i,2).alignment = Alignment(wrap_text=True, vertical="top")
ws0.column_dimensions["A"].width = 24; ws0.column_dimensions["B"].width = 118
ws0.row_dimensions[1].height = 26

# ---- Sheet 1 21子项逐项桥接 ----
ws1 = wb.create_sheet("01_21子项逐项桥接")
HEAD = ["#","面","分组模块","子项（对客词）","判弱阈值","在链数据源",
        "动作·在链锚点（模型云A/B级）","练习·在链锚点（PRACTICE_SEED/GATE_TO_PRACTICE）",
        "产品·在链SKU（ID+名，不露价）","映射等级","依据与边界"]
for j, h in enumerate(HEAD, 1):
    c = ws1.cell(1, j, h); c.font = Font(bold=True, color="FFFFFF")
    c.fill = PatternFill("solid", fgColor="0F766E"); c.alignment = Alignment(wrap_text=True, vertical="center")
ws1.row_dimensions[1].height = 34
THIN = Border(*[Side(style="thin", color="D8E8E3")]*4)
FILL_Y = PatternFill("solid", fgColor="F0F9FF"); FILL_X = PatternFill("solid", fgColor="ECFDF5")
FILL_Z = PatternFill("solid", fgColor="F5F3FF")
for idx, row in enumerate(ROWS, 1):
    face, modname, item, thr, src, sc, pr, sids, grade, note = row
    a, p, s = resolve(sc, pr, sids)
    vals = [idx, face, modname, item, thr, src, a, p, s, grade, note]
    for j, v in enumerate(vals, 1):
        c = ws1.cell(idx+1, j, v); c.font = NORM; c.border = THIN
        c.alignment = Alignment(wrap_text=True, vertical="top")
    ws1.cell(idx+1,2).fill = FILL_Y if face.startswith("Y") else (FILL_X if face.startswith("X") else FILL_Z)
    ws1.row_dimensions[idx+1].height = 66
# 第22行 家庭面两级阶梯
fam = ["22","家庭面","家庭能量场（聚合分·0独立子项）","家庭地基六项：作息节律/饮食结构/动静平衡/情绪代谢/家庭协同/环境共振",
       "GATE五档（gateScore）","gateScore().dims",
       "GATE_TO_DEEPTEST（6项现成深测引导）：" + " ｜ ".join(k+":"+GTD[k] for k in ["shi","qi","xing","shen","chang","kong"]),
       "GATE_TO_PRACTICE（6项现成微行动）：" + " ｜ ".join(k+":"+GTP[k] for k in ["shi","qi","xing","shen","chang","kong"]),
       sku(["PR3","N02","P8","N07"]), "现成（两级阶梯引导）",
       "一级=GATE 27题地基入门自测（户主一人）→ 引导开通家庭主理人（openRoleIntentQuiz，ROLE_CODE_PREFIX.FAM→family）→ 二级=家庭六6卷116题 → 完整六指数报告+家庭会议升级产品；两级非一一对应，禁硬凑映射。"]
for j, v in enumerate(fam, 1):
    c = ws1.cell(23, j, v); c.font = NORM; c.border = THIN
    c.alignment = Alignment(wrap_text=True, vertical="top")
ws1.cell(23,2).fill = PatternFill("solid", fgColor="FEF3C7"); ws1.row_dimensions[23].height = 120
widths = [5,10,14,22,12,26,52,52,38,18,52]
for j,w in enumerate(widths,1): ws1.column_dimensions[get_column_letter(j)].width = w
ws1.freeze_panes = "E2"; ws1.auto_filter.ref = "A1:K23"

# ---- Sheet 2 在链资产索引 ----
ws2 = wb.create_sheet("02_在链资产索引")
r = 1
def sect(title, heads, data):
    global r
    ws2.cell(r,1,title).font = H2; r+=1
    for j,h in enumerate(heads,1): ws2.cell(r,j,h).font = Font(bold=True,color="FFFFFF"); ws2.cell(r,j).fill=PatternFill("solid",fgColor="334155")
    r+=1
    for row in data:
        for j,v in enumerate(row,1): ws2.cell(r,j,v).font=NORM; ws2.cell(r,j).alignment=Alignment(wrap_text=True,vertical="top")
        r+=1
    r+=1
sect("A/B级动作（模型云 actions.js CASES，26条唯一sCode）", ["sCode","案例ID","等级","breakKey","场景","动作","频次"],
     [[c["sCode"],c["id"],c["evidence"],c["breakKey"],c["scene"],c["action"],c["freq"]] for c in mod["cases"]])
sect("21天练习（CLI PRACTICE_SEED，9条）", ["ID","ix","链名","动作","频次","分钟","目标天数"],
     [[k,v["ix"],v["name"],v["action"],v["freq"],v["durationMin"],v["streakTarget"]] for k,v in PS.items()])
sect("产品SKU（CLI FHES_SKU，48项；不露价列仅ID+名）", ["ID","名称","形态","Tier","状态"],
     [[k,v["name"],v["form"],v["tier"],v["status"]] for k,v in SKU.items()])
for j,w in enumerate([12,16,10,18,38,66,22],1): ws2.column_dimensions[get_column_letter(j)].width=w

# ---- Sheet 3 口径红线与授权边界 ----
ws3 = wb.create_sheet("03_口径红线与授权边界")
notes = [
 ["1. 本表性质", "只读口径底稿（映射登记），供主理人逐条定口径；未改评分内核、未挂对客展示、未部署。"],
 ["2. 零臆造", "21子项与动作/练习/产品无现成一对一权威映射的，一律标「候选·语义近邻」或「无直接对应·不臆造」，不写死为已生效结论。"],
 ["3. 练习现成挂接", "仅 PRACTICE_SEED ix=harmony/vitality/growth/insight 对应六维本源4项为代码现成（enterWendaoPractice 按 score<70 自动选）；其余为候选。"],
 ["4. 十维边界", "Z面十维来自 hunpoOf('me')，34项 CASES/RULES 无十维一对一映射；生殖内分泌、散结化解无A/B级对应，C级 draft 不进对客主链（G2）。"],
 ["5. 产品合规", "独立SKU不push进PRODUCTS/POST_SHEETS；CTA走外部收款+产品码核销；不接支付、不露价、不写疗效；健康口径保守，禁好转/排毒/瞑眩。"],
 ["6. 对客词", "对客彻底隐藏时气形神场空、三魂七魄、六根、体觉行社环；作息规律统一为作息节律；免责尾句逐字「仅为生活方式自我观察参考，不构成医学或心理诊断。」"],
 ["7. 授权边界", "任何对客落码（把本表挂进报告/卡片「弱项→练习/产品」）与部署上线，均须主理人逐项单独显式授权；本轮不部署。"],
 ["8. 真值优先级", "动作以模型云 actions.js（ACT/1.1）为唯一权威；练习/产品/SKU以CLI在链资产为准；代码与文档不一致时以代码为准。"],
]
for i,(k,v) in enumerate(notes,1):
    ws3.cell(i,1,k).font=H2; ws3.cell(i,2,v).font=NORM
    ws3.cell(i,2).alignment=Alignment(wrap_text=True,vertical="top"); ws3.row_dimensions[i].height=42
ws3.column_dimensions["A"].width=20; ws3.column_dimensions["B"].width=118

OUT = os.path.join(D, "FHES_四面弱项_动作练习产品桥接表_20261224.xlsx")
wb.save(OUT)
print("XLSX", OUT, os.path.getsize(OUT), hashlib.md5(open(OUT,'rb').read()).hexdigest()[:8])

# md 底稿
md = ["# FHES 四面弱项→动作/练习/产品 桥接表（2026-12-24）","",
      "> 只读口径底稿（映射登记）；不写 localStorage、不进评分主链、不改算法/题量/接口；对客落码与部署须逐项单独显式授权。","",
      "## 一、四面与 21 子项","- Y 表层·五层能量场 5：生理机能层 / 感官体验层 / 能量管理层 / 身心投射层 / 身心平衡层（<50 留意）",
      "- X 本体·六维本源 6：身心和谐 / 活力指数 / 自我成长 / 生活丰盈度 / 洞察判断力 / 社会影响力（<70 偏低）",
      "- Z 内核·十维生命状态 10：意识清晰 / 思维有序 / 生命热忱 / 睡眠觉醒 / 代谢净化 / 生殖内分泌 / 免疫防御 / 散结化解 / 排泄净化 / 呼吸循环（<50 留意）",
      "- 家庭面·家庭能量场：聚合分（0 独立子项），按两级阶梯引导（GATE 27题 → 家庭主理人 → 家庭六 6卷116题）。","",
      "## 二、21 子项逐项桥接","| # | 面 | 子项 | 判弱 | 动作（模型云A/B级） | 练习（PRACTICE_SEED/GTP） | 产品（SKU ID+名） | 等级 |",
      "|---|---|---|---|---|---|---|---|"]
for idx,row in enumerate(ROWS,1):
    face,modname,item,thr,src,sc,pr,sids,grade,note = row
    a,p,s = resolve(sc,pr,sids)
    a_short = (CASE_BY_S[sc]["sCode"]+"/"+CASE_BY_S[sc]["id"]+"["+CASE_BY_S[sc]["evidence"]+"级] "+CASE_BY_S[sc]["scene"]) if sc else "无A/B级对应（不臆造）"
    p_short = pr if pr else "无专属练习（不臆造）"
    s_short = sids
    md.append("| %d | %s | %s | %s | %s | %s | %s | %s |" % (idx,face,item,thr,a_short,p_short,s_short,grade))
md += ["","## 三、家庭面·两级阶梯（第22行）",
       "- 一级：家道六维 27 题地基入门（作息节律/饮食结构/动静平衡/情绪代谢/家庭协同/环境共振），现成 `GATE_TO_PRACTICE` 6项微行动 + `GATE_TO_DEEPTEST` 6项深测引导。",
       "- 引导：开通家庭主理人（`openRoleIntentQuiz` / `ROLE_CODE_PREFIX.FAM→family`）。",
       "- 二级：家庭六 6 卷 116 题 → 完整六指数报告 + 家庭会议升级产品；产品候选 `PR3 家庭链练习包 / N02 家庭地基改善计划 / P8 家族年度顾问 / N07 家庭周表协同版`。",
       "- 两级是「浅层地基 → 深层家庭能力」递进，非一一对应，禁硬凑映射。","",
       "## 四、统计与红线",
       "- 映射等级分布：现成（练习）4 / 候选·语义近邻 13 / 候选（产品）2 / 无直接对应·不臆造 2 = 21 子项；家庭面两级阶梯 1 行。",
       "- 动作权威=模型云 `actions.js`（ACT/1.1）A/B级 26 条唯一 sCode + RULES 34 条；C级 draft 不进对客主链（G2）。",
       "- 练习权威=CLI `PRACTICE_SEED` P01–P09 + `GATE_TO_PRACTICE`；产品权威=CLI `FHES_SKU` 48 项（不露价、不写疗效、不接支付、独立SKU不push进PRODUCTS/POST_SHEETS）。",
       "- 红线：算法不动；禁疗效/好转/排毒/瞑眩；不对客露时气形神场空、魂魄、六根、体觉行社环；作息规律统一作息节律；免责尾句逐字「仅为生活方式自我观察参考，不构成医学或心理诊断。」",
       "- 退化点：`.ladder_order_baseline_20261224/cli_index.html`=`0688b8b9`；CLI 改后 `83a3eb60`/2,523,552B（行尾6301/63/96零漂移、免责73处不变）。"]
MDOUT = os.path.join(D, "FHES_四面弱项_动作练习产品桥接表_20261224.md")
open(MDOUT,"w",encoding="utf-8").write("\n".join(md)+"\n")
print("MD", MDOUT, os.path.getsize(MDOUT))
