const test=require('node:test'),assert=require('node:assert/strict'),{X,scramble,lens}=require('./cube3');

test('quick: 30 mixed cubes',t=>{const L=[];for(let i=0;i<30;i++){const l=scramble(),ms=X.quick(l,8000,22);assert.ok(X.isSolved3(X.run3(l,ms)));assert.ok(ms.length<=22,`${ms.length} turns`);L.push(ms.length)}
  t.diagnostic('turns: '+lens(L));for(let m=0;m<18;m++)assert.equal(X.quick(X.turn3(X.HOME,m)).length,1);
  for(let i=0;i<40;i++){const n=2+i%5;assert.ok(X.quick(scramble(n),8000).length<=n,`${n} turns from solved`)}});
