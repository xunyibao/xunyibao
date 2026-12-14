const fs=require('fs');
const W='C:/Users/24826/WorkBuddy/2026-12-05-22-34-25/';
const BASE=W+'_v22_base_client.html';
for(const name of ['_v20_test.js','_v21_test.js']){
  const s=fs.readFileSync(W+name,'utf8');
  const out=s.replace(/const FILE='[^']+';/, "const FILE='"+BASE+"';");
  const dest=W+name.replace('.js','_v22base.js');
  fs.writeFileSync(dest,out);
  console.log('PATCHED',dest);
}
