// 从注入脚本提取 CSS/JS 块原文供单独语法检查（不读真源）
const fs=require('fs');
const src=fs.readFileSync('_p2_inject.js','utf8');
// 用 vm 执行脚本前半部分（常量定义）但不触发注入：替换为只导出常量
const cut=src.indexOf("let s=fs.readFileSync(FILE,'utf8')");
const defs=src.slice(0,cut);
const mod=defs+'\nmodule.exports={CSS:CSS,JS:JS,BLOCK:BLOCK};';
fs.writeFileSync('_p2_defs_tmp.js',mod,'utf8');
const d=require('./_p2_defs_tmp.js');
// 提取 style 内容和 script 内容
const cssBody=d.CSS.replace(/^<style[^>]*>/,'').replace(/<\/style>$/,'');
const jsBody=d.JS.replace(/^<script[^>]*>/,'').replace(/<\/script>$/,'');
fs.writeFileSync('_p2_css_check.js',cssBody,'utf8');
fs.writeFileSync('_p2_js_check.js',jsBody,'utf8');
console.log('EXTRACTED jsLen=',jsBody.length,'cssLen=',cssBody.length,'blockLen=',d.BLOCK.length);
