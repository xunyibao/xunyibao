// 从注入脚本提取 CSS/JS 块原文供单独语法检查（不读真源）
const fs=require('fs');
const src=fs.readFileSync('_p1b_p2_adv_inject.js','utf8');
const cut=src.indexOf("let s=fs.readFileSync(FILE,'utf8')");
const defs=src.slice(0,cut);
const mod=defs+'\nmodule.exports={CSS:CSS,JS:JS,BLOCK:BLOCK,START:START,END:END};';
fs.writeFileSync('_p1b_p2_adv_defs_tmp.js',mod,'utf8');
const d=require('./_p1b_p2_adv_defs_tmp.js');
const cssBody=d.CSS.replace(/^<style[^>]*>/,'').replace(/<\/style>$/,'');
const jsBody=d.JS.replace(/^<script[^>]*>/,'').replace(/<\/script>$/,'');
fs.writeFileSync('_p1b_p2_adv_css_check.js',cssBody,'utf8');
fs.writeFileSync('_p1b_p2_adv_js_check.js',jsBody,'utf8');
console.log('EXTRACTED jsLen=',jsBody.length,'cssLen=',cssBody.length,'blockLen=',d.BLOCK.length,'START=',d.START,'END=',d.END);
