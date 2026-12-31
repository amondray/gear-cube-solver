// ---------- 3x3x3 cube model and solvers ----------
// Uses N6, cw, cwId, add, mul and dot from core.js. No DOM: it also runs in a worker.
// Sides 0..5 = U R F D L B, nine stickers each, numbered as a net reads: rows down, then across.
// Held with yellow on top and green in front, so white is on the bottom.
// A cube is `loc`: loc[sticker] = where that sticker is now. A move m is side*3 + (0 quarter, 1 half, 2 quarter back).
const NET=[[[1,0,0],[0,0,1]],[[0,0,-1],[0,-1,0]],[[1,0,0],[0,-1,0]],[[1,0,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[-1,0,0],[0,-1,0]]]; // each side's "across" and "down"
const SPOT=[];N6.forEach((n,f)=>{for(let i=0;i<9;i++)SPOT.push(add(mul(n,3),add(mul(NET[f][0],2*(i%3-1)),mul(NET[f][1],2*((i/3|0)-1)))))}); // sticker centres, on a cube from -3 to 3
const spotAt=new Map(SPOT.map((p,i)=>[p.join(),i])),noNeg=v=>v.map(x=>x||0);
const TO=[];for(let f=0;f<6;f++)for(let q=1;q<4;q++)TO.push(SPOT.map((p,i)=>dot(p,N6[f])>1?spotAt.get(noNeg(cw(p,f,q)).join()):i));
const HOME=SPOT.map((_,i)=>i),sideOf=i=>i/9|0;
const turn3=(loc,m)=>loc.map(x=>TO[m][x]),run3=(loc,ms)=>ms.reduce(turn3,loc),undo3=ms=>ms.slice().reverse().map(m=>m-m%3+2-m%3);
const isSolved3=loc=>loc.every((x,i)=>x===i);
const coloursOf=loc=>{const o=[];loc.forEach((x,i)=>o[x]=sideOf(i));return o};
// stickers of each corner (clockwise from the top or bottom one) and edge
const C3=[[8,9,20],[6,18,38],[0,36,47],[2,45,11],[29,26,15],[27,44,24],[33,53,42],[35,17,51]];
const E3=[[5,10],[7,19],[3,37],[1,46],[32,16],[28,25],[30,43],[34,52],[23,12],[21,41],[50,39],[48,14]];
const permOdd=p=>{let n=0;for(let i=0;i<p.length;i++)for(let j=0;j<i;j++)if(p[j]>p[i])n++;return n&1};
// Which piece is in each place, and how it is twisted
function pieces3(loc){const at=[];loc.forEach((x,i)=>at[x]=i);const cp=[],co=[],ep=[],eo=[];
  C3.forEach((c,i)=>{const k=c.findIndex(x=>sideOf(at[x])%3===0);co[i]=k;cp[i]=C3.findIndex(d=>d[0]===at[c[k]])});
  E3.forEach((e,i)=>{const j=E3.findIndex(d=>d.includes(at[e[0]]));ep[i]=j;eo[i]=E3[j][0]===at[e[0]]?0:1});return{cp,co,ep,eo}}
// 54 colours (0-5, by side; -1 = blank) -> {loc} or {err}
function readColours(col){
  if(col.some(c=>c<0))return{err:'blank'};
  const n=[0,0,0,0,0,0];for(const c of col)n[c]++;const over=n.findIndex(x=>x>9);if(over>=0)return{err:'count',colour:over,n:n[over]};
  const loc=[4,13,22,31,40,49].reduce((o,x)=>(o[x]=x,o),[]),seen=new Set();
  for(const[P,s]of[[C3,3],[E3,2]])for(const c of P){let hit=null;
    for(let j=0;j<P.length&&!hit;j++)for(let k=0;k<s;k++)if(P[j].every((x,z)=>sideOf(x)===col[c[(k+z)%s]])){hit=[j,k];break}
    if(!hit||seen.has(s*20+hit[0]))return{err:'piece',at:c};seen.add(s*20+hit[0]);P[hit[0]].forEach((x,z)=>loc[x]=c[(hit[1]+z)%s])}
  const{cp,co,ep,eo}=pieces3(loc),sum=a=>a.reduce((x,y)=>x+y,0);
  if(sum(co)%3)return{err:'corner'};if(sum(eo)%2)return{err:'edge'};if(permOdd(cp)!==permOdd(ep))return{err:'swap'};
  return{loc}}
// Joins repeated turns of a side, also across a turn of the opposite side
function tidy(ms){const o=[];for(const m of ms){const f=m/3|0;let i=o.length-1;if(i>0&&(o[i]/3|0)===(f+3)%6)i--;
    if(i>=0&&(o[i]/3|0)===f){const q=(o[i]%3+m%3+2)%4;if(q)o[i]=f*3+q-1;else o.splice(i,1)}else o.push(m)}
  return o.length<ms.length?tidy(o):o}
// Standard notation -> plain side turns with the cube held still. Wide and middle turns become outer turns plus a
// change of which side each later letter means.
function alg(s){let see=[0,1,2,3,4,5];const o=[],spin=(ax,q)=>{const n=[];see.forEach((f,i)=>n[cwId(i,ax,q)]=f);see=n},put=(f,q)=>o.push(see[f]*3+((q%4)+4)%4-1);
  for(const t of s.split(' ')){const q=t.endsWith("'")?-1:t.endsWith('2')?2:1,c=t[0],i='URFDLB'.indexOf(c),w='urfdlb'.indexOf(c),r='yxz'.indexOf(c);
    if(i>=0)put(i,q);else if(w>=0){put((w+3)%6,q);spin(w,q)}else if(r>=0)spin(r,q);
    else{const[a,b]={M:[4,1],E:[3,0],S:[2,5]}[c];put(a,-q);put(b,q);spin(a,q)}}
  return tidy(o)}
const around=(ms,k)=>ms.map(m=>cwId(m/3|0,0,k)*3+m%3); // the same turns from another side of the cube
const macro=ms=>({ms,to:HOME.map(x=>ms.reduce((y,m)=>TO[m][y],x)),cost:ms.length});
const AUF=[0,1,2].map(m=>macro([m]));
// Cheapest way to bring the tracked stickers to a goal using only the given sequences
function seek(loc,track,macros,goal,key=t=>t.join()){
  const start=track.map(h=>loc[h]),best=new Map([[key(start),0]]),Q=[[{t:start,ms:[]}]];
  for(let c=0;c<Q.length;c++)for(const n of Q[c]||[]){if(best.get(key(n.t))<c)continue;if(goal(n.t))return{ms:n.ms,cost:c};
    for(const m of macros){const t=n.t.map(x=>m.to[x]),k=key(t),d=c+m.cost;if(!(best.get(k)<=d)){best.set(k,d);(Q[d]||(Q[d]=[])).push({t,ms:n.ms.concat(m.ms)})}}}
  return null}
const homeGoal=track=>t=>t.every((x,i)=>x===track[i]);
// ----- Shared by both step-by-step ways -----
// Slot k is reached by going clockwise round the cube from front right: FR, FL, BL, BR
const SLOT_C=[29,27,33,35],SLOT_E=[23,41,50,14]; // one sticker of the corner and edge that belong in each slot
const CROSS=[28,32,34,30],ALL18=TO.map((_,m)=>macro([m]));
let crossD=null;
function crossTable(){if(crossD)return crossD;const D=crossD=new Int8Array(54**4).fill(-1),k0=CROSS.reduce((a,x)=>a*54+x,0);let L=[k0];D[k0]=0;
  for(let d=1;L.length;d++){const N=[];for(const k of L){const d0=k%54,c=(k/54|0)%54,b=(k/2916|0)%54,a=k/157464|0;for(const T of TO){const j=((T[a]*54+T[b])*54+T[c])*54+T[d0];if(D[j]<0){D[j]=d;N.push(j)}}}L=N}return D}
function crossMoves(loc){const D=crossTable(),o=[],d=l=>D[CROSS.reduce((a,x)=>a*54+l[x],0)];while(d(loc)){const m=TO.findIndex((_,m)=>d(turn3(loc,m))<d(loc));o.push(m);loc=turn3(loc,m)}return o}
// Fills the four slots, always taking the cheapest one next. Only open slots may be disturbed.
function fillSlots(loc,track,macrosFor,each){let open=[0,1,2,3];const parts=[];
  while(open.length){const M=[...AUF,...open.flatMap(macrosFor)];let b=null;for(const s of open){const t=track(s),r=seek(loc,t,M,homeGoal(t));if(!b||r.cost<b.cost)b={...r,s}}
    const ms=tidy(b.ms);loc=run3(loc,ms);open=open.filter(s=>s!==b.s);parts.push(ms);each?.(ms,b.s)}
  return[loc,parts]}
const TOP_E=[7,3,1,5],TOP_C=[8,6,0,2],onTop=t=>t.every(x=>x<9),sorted=t=>t.slice().sort((a,b)=>a-b).join();
// ----- Layer by layer -----
const L_CORNER=alg("R U R' U'"),L_RIGHT=alg("U R U' R' U' F' U F"),L_LEFT=around(alg("U' L' U L U F U' F'"),3);
const L_CROSS=[...AUF,macro(alg("F R U R' U' F'"))],L_EDGES=[...AUF,macro(alg("R U R' U R U2 R'"))],L_PLACE=[0,1,2,3].map(k=>macro(around(alg("U R U' L' U R' U' L"),k)));
function layers(loc){const out=[],go=(name,why,ms)=>{ms=tidy(ms);loc=run3(loc,ms);if(ms.length)out.push({name,why,ms})};
  let ms=[],l=loc;for(let n=1;n<4;n++){const t=CROSS.slice(0,n),r=seek(l,t,ALL18,homeGoal(t)).ms;ms.push(...r);l=run3(l,r)}
  go('White cross','Put the four white edges around the white centre, each matching the side it touches.',[...ms,...crossMoves(l)]);
  go('White corners','Bring each white corner above its place, then repeat the same four turns until it drops in.',fillSlots(loc,s=>[SLOT_C[s]],s=>[macro(around(L_CORNER,s))])[1].flat());
  go('Middle layer','Line up each edge that has no yellow with its side, then send it down to the left or right.',fillSlots(loc,s=>[SLOT_E[s]],s=>[macro(around(L_RIGHT,s)),macro(around(L_LEFT,s))])[1].flat());
  go('Yellow cross','One short sequence, repeated until the yellow edges make a cross.',seek(loc,TOP_E,L_CROSS,onTop,sorted).ms);
  go('Yellow edges','Move the yellow edges round until each one matches its side.',seek(loc,TOP_E,L_EDGES,homeGoal(TOP_E)).ms);
  go('Place yellow corners','Swap three corners at a time until each is in its place. They may still be twisted.',seek(loc,TOP_C,L_PLACE,t=>t.every((x,i)=>C3[i].includes(x)),t=>t.map(x=>C3.findIndex(c=>c.includes(x))).join()).ms);
  // The bottom looks scrambled part way through. It comes right once the last corner is done.
  ms=[];l=loc;for(let i=0;i<4;i++){while(sideOf(l.indexOf(8))){const t=alg("R' D' R D R' D' R D");ms.push(...t);l=run3(l,t)}ms.push(0);l=turn3(l,0)}
  go('Twist yellow corners','Twist each corner until yellow is on top, turning only the top to reach the next. The lower layers look scrambled until the end.',ms);
  return out}
// ----- CFOP -----
const F2L=["R U R'","R U' R'","R U2 R'","F' U F","F' U' F","F' U2 F"].map(alg);
const OLL=`R U2 R2 F R F' U2 R' F R F'|F R U R' U' F' f R U R' U' f'|f R U R' U' f' U' F R U R' U' F'|f R U R' U' f' U F R U R' U' F'|r' U2 R U R' U r|r U2 R' U' R U' r'|r U R' U R U2 r'|r' U' R U' R' U2 r|R U R' U' R' F R2 U R' U' F'|R U R' U R' F R F' R U2 R'|r U R' U R' F R F' R U2 r'|M' R' U' R U' R' U2 R U' M|F U R U' R2 F' R U R U' R'|R' F R U R' F' R F U' F'|r' U' r R' U' R U r' U r|r U r' R U R' U' r U' r'|R U R' U R' F R F' U2 R' F R F'|r U R' U R U2 r2 U' R U' R' U2 r|M U R U R' U' M' R' F R F'|M U R U R' U' M2 U R U' r'|R U2 R' U' R U R' U' R U' R'|R U2 R2 U' R2 U' R2 U2 R|R2 D R' U2 R D' R' U2 R'|r U R' U' r' F R F'|F' r U R' U' r' F R|R U2 R' U' R U' R'|R U R' U R U2 R'|r U R' U' M U R U' R'|R U R' U' R U' R' F' U' F R U R'|F R' F R2 U' R' U' R U R' F2|R' U' F U R U' R' F' R|L U F' U' L' U L F L'|R U R' U' R' F R F'|R U R2 U' R' F R U R U' F'|R U2 R2 F R F' R U2 R'|L' U' L U' L' U L U L F' L' F|F R' F' R U R U' R'|R U R' U R U' R' U' R' F R F'|L F' L' U' L U F U' L'|R' F R U R' U' F' U R|R U R' U R U2 R' F R U R' U' F'|R' U' R U' R' U2 R F R U R' U' F'|F' U' L' U L F|F U R U' R' F'|F R U R' U' F'|R' U' R' F R F' U R|R' U' R' F R F' R' F R F' U R|F R U R' U' R U R' U' F'|r U' r2 U r2 U r2 U' r|r' U r2 U' r2 U' r2 U r'|f R U R' U' R U R' U' f'|R U R' U R U' B U' B' R'|r' U' R U' R' U R U' R' U2 r|r U R' U R U' R' U R U2 r'|R' F R U R U' R2 F' R2 U' R' U R U R'|r' U' r U' R' U R U' R' U R r' U r|R U R' U' M' U R U' r'`.split('|').map(alg);
const PLL=`x R' U R' D2 R U' R' D2 R2|x R2 D2 R U R' D2 R U' R|x' R U' R' D R U R' D' R U R' D R U' R' D'|R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R|R2 U R' U R' U' R U' R2 D U' R' U R D'|R' U' R U D' R2 U R' U R U' R U' R2 D|R2 U' R U' R U R' U R2 D' U R U' R' D|R U R' U' D R2 U' R U' R' U R' U R2 D'|M2 U M2 U2 M2 U M2|R' U L' U2 R U' R' U2 R L|R U R' F' R U R' U' R' F R2 U' R'|R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'|R' U R U' R' F' U' F R U R' F R' F' R U' R|R U' R' U' R U R D R' U' R D' R' U2 R'|R2 F R U R U' R' F' R U2 R' U2 R|R U R' U' R' F R2 U' R' U' R U R' F'|M2 U M U2 M' U M2|M2 U' M U2 M' U' M2|R' U R' U' y R' F' R2 U' R' U R' F R F|F R U' R' U' R U R' F' R U R' U' R' F R F'|M' U M2 U M2 U M' U2 M2`.split('|').map(alg);
// The extra cost makes one long sequence win over two short ones, as a person would do it
const oneOf=l=>[...AUF,...l.map(ms=>({...macro(ms),cost:ms.length+60}))],OLL_M=oneOf(OLL),PLL_M=oneOf(PLL),TOP=[...TOP_E,...TOP_C];
const PAIR=['front right','front left','back left','back right'];
function cfop(loc){const out=[],go=(name,why,ms)=>{ms=tidy(ms);loc=run3(loc,ms);if(ms.length)out.push({name,why,ms})};
  go('Cross','Solve the four white edges on the bottom in as few turns as possible.',crossMoves(loc));
  let l=loc;fillSlots(loc,s=>[SLOT_C[s],SLOT_E[s]],s=>F2L.map(a=>macro(around(a,s))),(ms,s)=>go(`First two layers: ${PAIR[s]}`,'Pair a white corner with its matching edge, then drop both in together.',ms));
  go('Yellow face (OLL)','One memorised sequence turns the whole top yellow. There are 57 to learn.',seek(loc,TOP,OLL_M,onTop,sorted).ms);
  go('Last layer (PLL)','One memorised sequence moves the top pieces home. There are 21 to learn.',seek(loc,TOP,PLL_M,homeGoal(TOP)).ms);
  return out}
// ----- Quick solve: Kociemba's two-phase search -----
// Phase 1 reaches a cube solvable with U, D and half turns of the other sides; phase 2 finishes it with only those.
let QT=null;
function quickTables(){if(QT)return QT;
  const F=TO.map((_,m)=>pieces3(turn3(HOME,m))),fact=[1,1,2,6,24,120,720,5040,40320],cnk=(n,k)=>n<k?0:fact4(n,k),fact4=(n,k)=>{let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return r};
  const rank=p=>{let r=0;for(let i=0;i<p.length;i++){let c=0;for(let j=i+1;j<p.length;j++)if(p[j]<p[i])c++;r=r*(p.length-i)+c}return r};
  const unrank=(r,n)=>{const d=[],l=[...Array(n).keys()];for(let i=1;i<=n;i++){d.unshift(r%i);r=r/i|0}return d.map(x=>l.splice(x,1)[0])};
  const ori=(v,b)=>{let r=0;for(let i=0;i<v.length-1;i++)r=r*b+v[i];return r},unori=(r,b,n)=>{const v=Array(n);let s=0;for(let i=n-2;i>=0;i--){v[i]=r%b;s+=v[i];r=r/b|0}v[n-1]=(b-s%b)%b;return v};
  const slice=ep=>{let r=0,k=0;for(let i=0;i<12;i++)if(ep[i]>7)r+=cnk(i,++k);return r};
  const unslice=r=>{const v=Array(12).fill(0);let k=4;for(let i=11;i>=0&&k;i--)if(cnk(i,k)<=r){r-=cnk(i,k--);v[i]=8}return v};
  const table=(n,ms,step)=>{const t=new Uint16Array(n*18);for(let i=0;i<n;i++)for(const m of ms)t[i*18+m]=step(i,F[m]);return t},A=[...Array(18).keys()],P2=[0,1,2,4,7,9,10,11,13,16];
  const move={twist:table(2187,A,(i,b)=>{const a=unori(i,3,8);return ori(b.cp.map((x,j)=>(a[x]+b.co[j])%3),3)}),flip:table(2048,A,(i,b)=>{const a=unori(i,2,12);return ori(b.ep.map((x,j)=>a[x]^b.eo[j]),2)}),
    slice:table(495,A,(i,b)=>{const a=unslice(i);return slice(b.ep.map(x=>a[x]))}),
    cp:table(40320,P2,(i,b)=>{const a=unrank(i,8);return rank(b.cp.map(x=>a[x]))}),ep:table(40320,P2,(i,b)=>{const a=unrank(i,8);return rank(b.ep.slice(0,8).map(x=>a[x]))}),sp:table(24,P2,(i,b)=>{const a=unrank(i,4);return rank(b.ep.slice(8).map(x=>a[x-8]))})};
  const s0=slice(HOME.slice(0,12)),far=(A,na,B,nb,b0,ms)=>{const D=new Int8Array(na*nb).fill(-1);let L=[b0];D[b0]=0;for(let d=1;L.length;d++){const N=[];for(const k of L){const a=k/nb|0,b=k%nb;for(const m of ms){const j=A[a*18+m]*nb+B[b*18+m];if(D[j]<0){D[j]=d;N.push(j)}}}L=N}return D};
  return QT={move,F,s0,A,P2,rank,ori,slice,d1:far(move.twist,2187,move.slice,495,s0,A),d2:far(move.flip,2048,move.slice,495,s0,A),d3:far(move.cp,40320,move.sp,24,0,P2),d4:far(move.ep,40320,move.sp,24,0,P2)}}
// Stops at `enough` turns, or with the best found once `ms` milliseconds have passed
function quick(loc,ms=1200,enough=20){if(isSolved3(loc))return[];const T=quickTables(),{move:M,A,P2,d1,d2,d3,d4}=T,end=Date.now()+ms,c=pieces3(loc);let best=null,n=0,stop=false,deep=false;const path=[];
  const skip=(f,l)=>f===l||f+3===l; // no side twice running; opposite sides in one order only
  const two=(cp,ep,sp,left,last)=>{if(!left)return!cp&&!ep&&!sp;if(Math.max(d3[cp*24+sp],d4[ep*24+sp])>left)return false;
    for(const m of P2){const f=m/3|0;if(skip(f,last))continue;path.push(m);if(two(M.cp[cp*18+m],M.ep[ep*18+m],M.sp[sp*18+m],left-1,f))return true;path.pop()}return false};
  const one=(t,f,s,left,last)=>{if(stop||(++n%2048===0&&best&&Date.now()>end)){stop=true;return}
    if(Math.max(d1[t*495+s],d2[f*495+s])>left)return;
    if(!left){if(path.length&&P2.includes(path[path.length-1]))return; // the same route is met with a shorter first phase
      let C=c.cp,E=c.ep;for(const m of path){const b=T.F[m],u=C,v=E;C=b.cp.map(x=>u[x]);E=b.ep.map(x=>v[x])}
      const cp=T.rank(C),ep=T.rank(E.slice(0,8)),sp=T.rank(E.slice(8).map(x=>x-8)),k=path.length;
      for(let l=Math.max(d3[cp*24+sp],d4[ep*24+sp]);l<=Math.min(best?10:18,best?best.length-k-1:18);l++)if(two(cp,ep,sp,l,-9)){const s=tidy(path.slice());path.length=k;if(!best||s.length<best.length)best=s;if(best.length<=enough&&deep)stop=true;break}return}
    for(const m of A){const g=m/3|0;if(skip(g,last))continue;path.push(m);one(M.twist[t*18+m],M.flip[f*18+m],M.slice[s*18+m],left-1,g);path.pop();if(stop)return}};
  const t=T.ori(c.co,3),f=T.ori(c.eo,2),s=T.slice(c.ep);
  // Every route of up to 8 turns is tried before `enough` counts, so a nearly solved cube gets its shortest solution
  for(let d=Math.max(d1[t*495+s],d2[f*495+s]);!stop&&(!best||d<best.length&&(d<9||best.length>enough));d++){deep=d>8;one(t,f,s,d,-9)}
  return best}
const WAYS=[['quick',loc=>{const ms=quick(loc);return ms.length?[{name:'Quick solve','why':'These turns are worked out by computer, so the cube looks mixed up until the last few.',ms}]:[]}],['layers',layers],['cfop',cfop]];
const solve3=loc=>Object.fromEntries(WAYS.map(([k,f])=>[k,f(loc)]));
function solveJob(){return q=>({job:q.job,ways:solve3(q.loc)})}
