function v19NormStages(x){if(x==null||x==="")return[];return Array.isArray(x)?x.slice():[x]}
function pickV19Layer(p){p=p||{};
var a=Number(p.age),band=p.lifeBand||(a>=60?"senior":a>=36?"adult":a>=18?"youth":a>0?"child":"");
var st=v19NormStages(p.lifeStage),work=!!p.stillWorking,has=function(x){return st.indexOf(x)>=0};
if(band==="senior"){
if(work||has("career"))return{model:"B",gate:"poju",reason:"年长仍在职/创业，按破局期口径，不按普通退休"};
if(has("care"))return{model:"B",gate:"poju",reason:"年长承担赡养责任，按破局期口径"};
if(has("transition"))return{model:"B",gate:"poju",reason:"年长转型突破，按破局期口径"};
return{model:"C",gate:"rongtong",reason:"退休/空巢，按融通期口径"};
}
if(band==="child"||band==="youth"||has("study"))return{model:"A",gate:"chuji",reason:"求学/年轻筑基期"};
if(has("transition"))return{model:"B",gate:"poju",reason:"转型期寻求突破，按破局期口径"};
if(has("career")||has("family")||has("care")||p.familyPhase==="childhood"||p.familyPhase==="school")return{model:"B",gate:"poju",reason:"事业冲刺/育儿/赡养，按破局期口径"};
if(has("retire"))return{model:"C",gate:"rongtong",reason:"退休/子女独立，按融通期口径"};
return{model:"A",gate:"chuji",reason:"未登记人生期，默认筑基期"};
}
