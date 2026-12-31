// Shared by the 3x3x3 tests, in two files so they run side by side
const fs=require('fs'),path=require('path'),vm=require('vm');
const ctx=vm.createContext({});for(const f of['core.js','cube3.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f),'utf8'),ctx,{filename:f});
const X=vm.runInContext('({TO,HOME,turn3,run3,undo3,isSolved3,coloursOf,readColours,alg,tidy,layers,cfop,quick,OLL,PLL,C3,E3,TOP,OLL_M,PLL_M,seek,onTop,sorted,homeGoal,TOP_E,TOP_C,macro,sideOf,pieces3})',ctx);
let s=7;const rnd=n=>{s=s*48271%2147483647;return s%n};
const scramble=(n=40)=>X.run3(X.HOME,Array.from({length:n},()=>rnd(18)));
const lens=a=>`${Math.min(...a)}-${Math.max(...a)}, average ${(a.reduce((x,y)=>x+y)/a.length).toFixed(1)}`;
module.exports={X,scramble,lens};
