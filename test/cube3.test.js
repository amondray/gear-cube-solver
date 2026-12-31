const test=require('node:test'),assert=require('node:assert/strict'),{X,scramble,lens}=require('./cube3');
const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
const lower=X.HOME.filter(i=>![...X.C3.slice(0,4),...X.E3.slice(0,4)].flat().includes(i));

test('turns are clockwise as seen looking straight at the side',()=>{
  assert.equal(X.TO[0][19],37); // turning the top takes the front's top row to the left
  assert.equal(X.TO[3][23],5);  // turning the right takes the front up to the top
  assert.equal(X.TO[6][7],12);  // turning the front takes the top to the right
  for(let m=0;m<18;m++){assert.equal(new Set(X.TO[m]).size,54);assert.ok(X.isSolved3(X.run3(X.HOME,[m,...X.undo3([m])])))}
  assert.ok(X.isSolved3(X.run3(X.HOME,Array(6).fill(X.alg("R U R' U'")).flat())));
  assert.ok(!X.isSolved3(X.run3(X.HOME,Array(3).fill(X.alg("R U R' U'")).flat())))});
test('wide, middle and whole-cube turns become side turns',()=>{
  same(X.alg('r'),X.alg('L'));same(X.alg("M2 U M2 U2 M2 U M2"),X.alg('L2 R2 D L2 R2 U2 L2 R2 D L2 R2'));same(X.alg("x U x'"),X.alg('F'))});
test('colours are read back to the same cube, and impossible cubes are refused',()=>{
  for(let i=0;i<300;i++){const l=scramble();same(X.readColours(X.coloursOf(l)).loc,l)}
  const c=()=>X.coloursOf(scramble()),err=f=>{const a=c();f(a);return X.readColours(a).err},swap=(a,i,j)=>{[a[i],a[j]]=[a[j],a[i]]};
  assert.equal(err(a=>a[0]=-1),'blank');assert.equal(err(a=>a[0]=(a[0]+1)%6),'count');
  assert.equal(err(a=>{const[p,q,r]=X.C3[0],t=a[p];a[p]=a[q];a[q]=a[r];a[r]=t}),'corner');
  assert.equal(err(a=>swap(a,...X.E3[0])),'edge');
  assert.equal(err(a=>X.E3[0].forEach((x,k)=>swap(a,x,X.E3[1][k]))),'swap');
  assert.equal(err(a=>swap(a,X.C3[0][0],X.C3[0][1])),'piece')});
test('all 57 yellow-face patterns need one sequence at most',()=>{
  for(const a of X.OLL)assert.ok(lower.every(i=>X.macro(a).to[i]===i));
  // Every way the eight top pieces can be twisted: 27 x 8
  const seen=new Set();for(let c=0;c<27;c++)for(let e=0;e<8;e++){const co=[c%3,(c/3|0)%3,c/9|0],eo=[e&1,e>>1&1,e>>2];co.push((6-co[0]-co[1]-co[2])%3);eo.push(eo[0]^eo[1]^eo[2]);
    const loc=X.HOME.slice();for(let i=0;i<4;i++){X.C3[i].forEach((x,k)=>loc[x]=X.C3[i][(k+co[i])%3]);X.E3[i].forEach((x,k)=>loc[x]=X.E3[i][(k+eo[i])%2])}
    const r=X.seek(loc,X.TOP,X.OLL_M,X.onTop,X.sorted);assert.ok(r.cost<120,`twist ${c}, flip ${e}`);assert.ok(X.TOP.every(i=>X.run3(loc,r.ms)[i]<9));seen.add(r.cost)}});
test('all 21 last-layer patterns need one sequence at most',()=>{
  for(const a of X.PLL){const t=X.macro(a).to;assert.ok(lower.every(i=>t[i]===i)&&X.TOP.every(i=>t[i]<9))}
  const perms=n=>n?perms(n-1).flatMap(p=>Array.from({length:n},(_,i)=>[...p.slice(0,i),n-1,...p.slice(i)])):[[]],odd=p=>p.reduce((a,x,i)=>a+p.slice(0,i).filter(y=>y>x).length,0)%2;let n=0;
  for(const c of perms(4))for(const e of perms(4)){if(odd(c)!==odd(e))continue;n++;const loc=X.HOME.slice();for(let i=0;i<4;i++){X.C3[c[i]].forEach((x,k)=>loc[x]=X.C3[i][k]);X.E3[e[i]].forEach((x,k)=>loc[x]=X.E3[i][k])}
    const r=X.seek(loc,X.TOP,X.PLL_M,X.homeGoal(X.TOP));assert.ok(r&&r.cost<120,`${c} ${e}`);assert.ok(X.isSolved3(X.run3(loc,r.ms)))}
  assert.equal(n,288)});
for(const[k,n]of[['layers',500],['cfop',500]])test(`${k}: ${n} mixed cubes`,t=>{const L=[];
  for(let i=0;i<n;i++){const l=scramble(),st=X[k](l),ms=st.flatMap(x=>x.ms);assert.ok(X.isSolved3(X.run3(l,ms)));L.push(ms.length);assert.ok(st.every(x=>x.ms.length&&x.name&&x.why))}
  t.diagnostic('turns: '+lens(L));assert.equal(X[k](X.HOME).length,0);for(let m=0;m<18;m++)assert.ok(X.isSolved3(X.run3(X.HOME,[m,...X[k](X.turn3(X.HOME,m)).flatMap(x=>x.ms)])))});
