const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
// An empty context has no DOM, so this also shows that core.js can run in a worker.
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/core.js'),'utf8'),ctx,{filename:'core.js'});
const {buildModel,cwId,CORNERS,SLICES,ROT,gearPts}=vm.runInContext('({buildModel,cwId,CORNERS,SLICES,ROT,gearPts})',ctx);

test('clockwise is as seen looking straight at the side',()=>{
  assert.equal(cwId(2,0,1),4); // turning the top takes front to left
  assert.equal(cwId(0,1,1),5); // turning the right takes top to back
  assert.equal(cwId(0,2,1),1); // turning the front takes top to right
});

for(const sign of[-1,1])test(`gear direction ${sign}`,async t=>{
  const M=buildModel(sign),n=M.T.length;
  await t.test('165,888 positions, 13 half turns at most',()=>{
    assert.equal(n,165888);assert.equal(M.D.reduce((a,b)=>Math.max(a,b)),13);assert.equal(M.D.filter(d=>!d).length,1)});
  await t.test('every turn is undone by its opposite',()=>{
    for(let i=0;i<n;i++)for(let m=0;m<6;m++)if(M.move(M.move(i,m),(m+3)%6)!==i)assert.fail(`position ${i}, move ${m}`)});
  // No turn changes the distance by more than one, so no route can be shorter than D.
  await t.test('distances are true minimums',()=>{
    for(let i=0;i<n;i++)for(let m=0;m<6;m++)if(Math.abs(M.D[M.move(i,m)]-M.D[i])>1)assert.fail(`position ${i}, move ${m}`)});
  await t.test('every position gets a shortest solution',()=>{
    for(let i=0;i<n;i++){const s=M.solve(i);let j=i;for(const m of s)j=M.move(j,m);if(j||s.length!==M.D[i])assert.fail(`position ${i}: ${s}`)}});
  await t.test('three sides identify every position in all 24 holds',()=>{
    // Number each distinct visible pattern per group of pieces, then combine the numbers into one key.
    const group=(list,see)=>{const ix=new Map(),v=list.map(s=>ROT.map(R=>{const k=see(s,R);if(!ix.has(k))ix.set(k,ix.size);return ix.get(k)}));return{v,n:ix.size}};
    const G=[group(M.corners.list,(s,R)=>CORNERS.map((c,i)=>c.map((f,j)=>f>2?'':R[CORNERS[s[i]][j]])).join()),
      ...M.slices.map((sl,k)=>group(sl.list,(s,R)=>SLICES[k].map((slot,i)=>{const e=SLICES[k][s[i*3]],fl=s[i*3+2];
        const gear=gearPts[k][i][s[i*3+1]].map(([p,side])=>p.map(x=>Math.round(x*50))+':'+R[e[side]]).sort();
        return[...gear,...slot.map((f,q)=>f>2?'':R[e[q^fl]])]}).join('|'))),
      group(M.centres.list,(s,R)=>[0,1,2].map(f=>R[s[f]]).join())];
    assert.ok(G.reduce((a,g)=>a*g.n,1)<Number.MAX_SAFE_INTEGER);
    const keys=new Float64Array(n*24);let o=0;
    for(const t of M.T)for(let g=0;g<24;g++)keys[o++]=G.reduce((a,x,p)=>a*x.n+x.v[t[p]][g],0);
    keys.sort();for(let i=1;i<o;i++)if(keys[i]===keys[i-1])assert.fail('two positions look the same')});
});
