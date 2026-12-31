// ---------- Gear cube model ----------
// Axes x=right y=up z=toward viewer. Labels 0..5 = U R F D L B. The hidden DBL corner never moves,
// so every solution only turns the three faces the viewer can see.
const N6=[[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nid=v=>N6.findIndex(n=>dot(n,v)===1);
const cw=(v,ax,q)=>{const n=N6[ax];for(let i=0;i<((q%4)+4)%4;i++)v=add(mul(n,dot(n,v)),cross(v,n));return v}; // clockwise seen from outside
const cwId=(f,ax,q)=>nid(cw(N6[f],ax,q));
const CORNERS=[];for(const a of[0,3])for(const b of[1,4])for(const c of[2,5])CORNERS.push([a,b,c]);
// slices: 0 = x (follows R), 1 = y (follows U), 2 = z (follows F). An edge is [canonical face, other face].
const SLICES=[[[0,2],[2,3],[3,5],[5,0]],[[2,1],[1,5],[5,4],[4,2]],[[0,1],[1,3],[3,4],[4,0]]];
const FACE_SLICE=[1,0,2]; // U,R,F
function buildModel(sign){
  const intern=(start,step)=>{const ix=new Map([[start.join(),0]]),list=[start],mv=[];
    for(let i=0;i<list.length;i++){mv.push([]);for(let m=0;m<6;m++){const t=step(list[i],m),k=t.join();if(!ix.has(k)){ix.set(k,list.length);list.push(t)}mv[i][m]=ix.get(k)}}return{list,mv}};
  const dir=m=>m<3?1:-1;
  const corners=intern([0,1,2,3,4,5,6,7],(s,m)=>{const f=m%3,o=s.slice();CORNERS.forEach((c,i)=>{if(c.includes(f)){const d=c.map(x=>cwId(x,f,2));o[CORNERS.findIndex(e=>e.every(x=>d.includes(x)))]=s[i]}});return o});
  const centres=intern([0,1,2,3,4,5],(s,m)=>{const o=[];s.forEach((l,i)=>o[cwId(i,m%3,dir(m))]=l);return o});
  const slices=SLICES.map((E,k)=>intern(E.flatMap((_,i)=>[i,0,0]),(s,m)=>{ // piece, gear spin 0-5, inner-piece flip
    const f=m%3,o=s.slice(),mid=FACE_SLICE[f]===k;
    E.forEach((e,i)=>{if(!mid&&!e.includes(f))return;
      const d=e.map(x=>cwId(x,f,mid?dir(m):2)),j=E.findIndex(q=>q.includes(d[0])&&q.includes(d[1])),fl=E[j][0]===d[0]?0:1;
      o[j*3]=s[i*3];o[j*3+1]=(s[i*3+1]+3*fl+(mid?sign*dir(m)+6:0))%6;o[j*3+2]=s[i*3+2]^fl});return o}));
  const nS=slices.map(s=>s.list.length),parts=[corners,slices[0],slices[1],slices[2],centres],dims=[24,...nS,24];
  const key=t=>t.reduce((a,x,i)=>a*dims[i]+x,0);
  const T=[[0,0,0,0,0]],D=[0],ix=new Map([[0,0]]);
  for(let i=0;i<T.length;i++)for(let m=0;m<6;m++){const t=T[i].map((x,p)=>parts[p].mv[x][m]),k=key(t);if(!ix.has(k)){ix.set(k,T.length);T.push(t);D.push(D[i]+1)}}
  const move=(i,m)=>ix.get(key(T[i].map((x,p)=>parts[p].mv[x][m])));
  const byCorner=Array.from({length:24},()=>[]);T.forEach((t,i)=>byCorner[t[0]].push(i));
  const solve=i=>{const r=[];let last=-1;while(D[i]){let b=-1;for(let m=0;m<6;m++)if(D[move(i,m)]<D[i]&&(b<0||m===last))b=m;r.push(b);last=b;i=move(i,b)}return r};
  return{T,D,move,solve,corners,centres,slices,byCorner,sign};
}
// ---------- Colours ----------
// labels -> colour: U blue, R lilac, F mint, D teal, L green, B magenta
const COLS=['blue','lilac','mint','teal','green','pink'];
const HEX=['#1238b8','#c9a3dc','#bfdedd','#0f7fa8','#86b52e','#cf4fbf'];
const ROT=[];for(let a=0;a<6;a++)for(let b=0;b<6;b++)if(!dot(N6[a],N6[b])){ // 24 ways the cube can be held
  const c=nid(cross(N6[b],N6[a])),o=x=>nid(mul(N6[x],-1));ROT.push([a,b,c,o(a),o(b),o(c)])}
// ---------- Geometry ----------
const VERT=[];for(const x of[1,-1])for(const y of[1,-1])for(const z of[1,-1])VERT.push([x,y,z]);
function projector(p){const[cx,cy,s,yaw,pitch,roll,k]=p,a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll);
  return v=>{const x=a*v[0]-b*v[2],z=b*v[0]+a*v[2],y=c*v[1]-d*z,z2=d*v[1]+c*z,w=s/(1-k*z2);return[cx+(e*x-f*y)*w,cy-(f*x+e*y)*w,z2]}}
const FAX=N6.map((n,i)=>i%3===0?[[1,0,0],[0,0,1]]:i%3===1?[[0,1,0],[0,0,1]]:[[1,0,0],[0,1,0]]);
const gearFrame=(e)=>{const n1=N6[e[0]],n2=N6[e[1]],a=mul(add(n1,n2),Math.SQRT1_2),u=mul(add(n1,mul(n2,-1)),Math.SQRT1_2);return{a,u,w:cross(a,u)}};
// point on a gear. phi0 = angle in the gear's own frame (0 = middle of its canonical sticker), spin in sixths
function gearPt(fr,r,phi0,spin){const h=Math.SQRT2-r*Math.abs(Math.cos(phi0)),q=phi0+spin*Math.PI/3;
  return add(mul(fr.a,h),add(mul(fr.u,r*Math.cos(q)),mul(fr.w,r*Math.sin(q))))}
// ---------- Reading ----------
const lin=Array.from({length:256},(_,i)=>{i/=255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4});
function lab(r,g,b,G=[1,1,1]){r=lin[r|0]*G[0];g=lin[g|0]*G[1];b=lin[b|0]*G[2];
  const l=Math.cbrt(.4122*r+.5363*g+.0815*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b);
  return[.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s]}
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const refSet=G=>HEX.map(h=>lab(...hexRGB(h),G));
const BASE_REFS=[refSet([1,1,1]),refSet([1.18,1,.72]),refSet([.85,1,1.25])];
const CLAMP=1;
const cdist=(p,q)=>{const a=(p[0]-q[0])*3,b=(p[1]-q[1])*9,c=(p[2]-q[2])*9;return Math.min(CLAMP,a*a+b*b+c*c)};
const VIS=[0,1,2],cPts=[],cIdx=[],cFace=[];
CORNERS.forEach((c,ci)=>c.forEach((f,j)=>{if(f>2)return;const o=c.filter(x=>x!==f),q=(a,b)=>add(N6[f],add(mul(N6[o[0]],a),mul(N6[o[1]],b)));
  cIdx.push([ci,j]);cFace.push(f);cPts.push([q(.76,.76),q(.92,.92),q(.92,.6),q(.6,.92)])}));
const ctrPts=VIS.map(f=>{const[u,w]=FAX[f];return[[0,0],[.1,.1],[-.1,-.1],[.1,-.1],[-.1,.1]].map(([a,b])=>add(N6[f],add(mul(u,a),mul(w,b))))});
const BASE_R=.36,GEAR_T=[[.2,0,1],[.3,0,1],[.42,1,.7],[.42,-1,.7]];
// per slice, per slot, per spin: [point, side(0 canonical,1 other)]
const gearPts=SLICES.map(E=>E.map(e=>{const fr=gearFrame(e),r=[];for(let s=0;s<6;s++){const l=[];for(const side of[0,1])for(const[rr,t,w]of GEAR_T){
  const phi=(side*3+t)*Math.PI/3,q=(((side*3+t+s)%6)+6)%6,on=q<2||q>4?e[0]:e[1];if(on<=2)l.push([gearPt(fr,rr,phi,s),side,w])}r.push(l)}return r}));
const basePts=SLICES.map(E=>E.map(e=>e.map((f,i)=>f>2?null:[-.07,0,.07].map(d=>add(add(mul(N6[f],.97),mul(N6[e[1-i]],BASE_R)),mul(gearFrame(e).w,d))))));
class Reader{
  constructor(model){this.m=model;this.refs=BASE_REFS[0]}
  setImage(d,w,h){this.w=w;this.h=h;const L=this.L=new Float32Array(w*h*3);for(let i=0,j=0;i<w*h*4;i+=4){const l=lab(d[i],d[i+1],d[i+2]);L[j++]=l[0];L[j++]=l[1];L[j++]=l[2]}}
  at(P,v,sum){const[x,y]=P(v),i=x|0,j=y|0;if(i<0||j<0||i>=this.w||j>=this.h){for(let c=0;c<6;c++)sum[c]+=CLAMP;return}
    const o=(j*this.w+i)*3,L=this.L,A=L[o],B=L[o+1],C=L[o+2];for(let c=0;c<6;c++){const q=this.refs[c],a=(A-q[0])*3,b=(B-q[1])*9,e=(C-q[2])*9,t=a*a+b*b+e*e;sum[c]+=t<CLAMP?t:CLAMP}}
  cost(P,pts){const s=[0,0,0,0,0,0];for(const v of pts)this.at(P,v,s);for(let c=0;c<6;c++)s[c]/=pts.length;return s}
  corner(P){const C=cPts.map(p=>this.cost(P,p)),out=[];
    // cheap bound first: every sticker takes its best colour
    let lb=0;for(const c of C)lb+=Math.min(...c);if(lb>12*.62)return[[9,0,0]];
    this.m.corners.list.forEach((s,ci)=>{for(let g=0;g<24;g++){let t=0;for(let i=0;i<12;i++){const[slot,j]=cIdx[i];t+=C[i][ROT[g][CORNERS[s[slot]][j]]]}out.push([t/12,ci,g])}});
    return out.sort((a,b)=>a[0]-b[0])}
  // share of the three front seams that is darker than the stickers either side
  seams(pose){const P=projector(pose),L=(v)=>{const[x,y]=P(v),i=x|0,j=y|0;return i<0||j<0||i>=this.w||j>=this.h?0:this.L[(j*this.w+i)*3]};let n=0,k=0;
    for(let a=0;a<3;a++)for(const t of[-.85,-.7,.7,.85]){const b=(a+1)%3,c=(a+2)%3,mk=(p,q)=>{const v=[0,0,0];v[a]=t;v[b]=p;v[c]=q;return v};
      let d=1;for(const e of[.94,.97,1,1.03])d=Math.min(d,L(mk(e,e)));const s=Math.min(L(mk(1,.84)),L(mk(.84,1)));k++;if(d<s-.03)n++}
    return n/k}
  full(pose,K=6){const P=projector(pose),top=this.corner(P);if(top[0][0]>=9)return null;
    const ctr=ctrPts.map(p=>this.cost(P,p));
    const gc=gearPts.map(E=>E.map(S=>S.map(l=>l.map(([v,side,w])=>[this.cost(P,[v]),side,w]))));
    const bc=basePts.map(E=>E.map(b=>b.map(p=>p&&this.cost(P,p))));
    let best=null,second=1e9;
    for(const[cc,ci,g]of top.slice(0,K)){const R=ROT[g];
      const tab=this.m.slices.map((sl,k)=>sl.list.map(s=>{let t=0;for(let i=0;i<4;i++){const e=SLICES[k][s[i*3]],sp=s[i*3+1],fl=s[i*3+2];
        const L=gc[k][i][sp];let a=0,w=0;for(const[c,side,wt]of L){a+=c[R[e[side]]]*wt;w+=wt}if(w)t+=a/w*L.length/4*1.2;
        const b=bc[k][i];if(b[0])t+=b[0][R[e[fl]]]*.8;if(b[1])t+=b[1][R[e[1-fl]]]*.8}return t}));
      const ct=this.m.centres.list.map(s=>ctr[0][R[s[0]]]+ctr[1][R[s[1]]]+ctr[2][R[s[2]]]);
      for(const id of this.m.byCorner[ci]){const t=this.m.T[id],v=cc*12+tab[0][t[1]]+tab[1][t[2]]+tab[2][t[3]]+ct[t[4]];
        if(!best||v<best.v){if(best)second=best.v;best={v,id,g}}else if(v<second)second=v}}
    best.margin=second-best.v;best.mean=best.v/(12+12*2+3);best.pose=pose;return best}
  // expected colour of every sample for a known state
  expect(st){const t=this.m.T[st.id],R=ROT[st.g],o=[],c=this.m.corners.list[t[0]];
    cIdx.forEach(([slot,j],i)=>cPts[i].forEach(p=>o.push([p,R[CORNERS[c[slot]][j]],.35])));
    ctrPts.forEach((ps,f)=>ps.forEach(p=>o.push([p,R[this.m.centres.list[t[4]][f]],.2])));
    this.m.slices.forEach((sl,k)=>{const s=sl.list[t[k+1]];for(let i=0;i<4;i++){const e=SLICES[k][s[i*3]];
      for(const[p,side,w]of gearPts[k][i][s[i*3+1]])o.push([p,R[e[side]],w*.4]);
      basePts[k][i].forEach((ps,q)=>ps&&ps.forEach(p=>o.push([p,R[e[q^s[i*3+2]]],.27])))}});return o}
  poseCost(pose,ex){const P=projector(pose),s=[0,0,0,0,0,0];let t=0;for(const[v,c,w]of ex){const b=s[c];this.at(P,v,s);t+=(s[c]-b)*w}return t}
  climb(pose,f,it=4,k=1){let b=pose.slice(),v=f(b);const st=[pose[2]*.09,pose[2]*.09,pose[2]*.09,.12,.12,.08,.04].map(x=>x*k);
    for(let n=0;n<it;n++){for(let i=0;i<7;i++)for(const d of[1,-1]){const q=b.slice();q[i]+=d*st[i];if(q[6]<.03||q[6]>.3)continue;const w=f(q);if(w<v){v=w;b=q}}for(let i=0;i<7;i++)st[i]*=.62}return[b,v]}
  // Quick score: on any one side, corner stickers only ever show two opposite colours.
  quick(C){let S=[];for(let f=0;f<3;f++)S.push([0,0,0]);
    for(let i=0;i<12;i++){const f=cFace[i],c=C[i];for(let k=0;k<3;k++)S[f][k]+=Math.min(c[k],c[k+3])}
    return Math.min(S[0][0]+S[1][1]+S[2][2],S[0][0]+S[1][2]+S[2][1],S[0][1]+S[1][0]+S[2][2],S[0][1]+S[1][2]+S[2][0],S[0][2]+S[1][0]+S[2][1],S[0][2]+S[1][1]+S[2][0])/12}
  locate(wide){const w=this.w,h=this.h,m=Math.min(w,h),D=3,bw=w/D|0,bh=h/D|0,B=new Float32Array(bw*bh*3),cand=[];
    for(let y=0;y<bh;y++)for(let x=0;x<bw;x++)for(let c=0;c<3;c++){let t=0;for(let j=0;j<D;j++)for(let i=0;i<D;i++)t+=this.L[((y*D+j)*w+x*D+i)*3+c];B[(y*bw+x)*3+c]=t/9}
    const X=wide?[.1,.9,.035]:[.3,.7,.03],Y=wide?[.1,.9,.035]:[.34,.66,.03],SC=wide?[.11,.135,.165,.2,.245,.3]:[.19,.225,.265,.31];
    const O=[];for(const yaw of[.5,.79,1.07])for(const pi of[.42,.65])for(const ro of[-.07,.07]){const P=projector([0,0,1,yaw,pi,ro,.14]);O.push([yaw,pi,ro,cPts.map(q=>P(q[0])),VERT.slice(0,7).map(P)])}
    const C=Array.from({length:12},()=>new Float32Array(6));
    BASE_REFS.forEach((refs,ri)=>{
      const F=new Float32Array(bw*bh*6);for(let i=0;i<bw*bh;i++)for(let c=0;c<6;c++){const q=refs[c],a=(B[i*3]-q[0])*3,b=(B[i*3+1]-q[1])*9,e=(B[i*3+2]-q[2])*9;F[i*6+c]=Math.min(CLAMP,a*a+b*b+e*e)}
      for(const o of O)for(const s0 of SC){const s=s0*m;for(let x=X[0]*w;x<X[1]*w;x+=X[2]*m)for(let y=Y[0]*h;y<Y[1]*h;y+=Y[2]*m){
        let bad=0,lb=0;for(let i=0;i<12;i++){const px=(x+o[3][i][0]*s)/D|0,py=(y+o[3][i][1]*s)/D|0;if(px<0||py<0||px>=bw||py>=bh){bad=1;break}const k=(py*bw+px)*6;let mn=1;for(let c=0;c<6;c++){const v=C[i][c]=F[k+c];if(v<mn)mn=v}lb+=mn;if(lb>7){bad=1;break}}
        if(bad)continue;const v=this.quick(C);if(v<.62)cand.push([v,[x,y,s,o[0],o[1],o[2],.14],ri])}}});
    cand.sort((a,b)=>a[0]-b[0]);const pick=[];
    for(const q of cand){if(pick.length>=(wide?36:20))break;if(pick.every(p=>p[2]!==q[2]||Math.abs(p[1][0]-q[1][0])+Math.abs(p[1][1]-q[1][1])+Math.abs(p[1][2]-q[1][2])>m*.045||Math.abs(p[1][3]-q[1][3])>.4))pick.push(q)}
    const ref=[];for(const[,p,ri]of pick){this.refs=BASE_REFS[ri];const[q]=this.climb(p,z=>{const P=projector(z);return this.quick(cPts.map(c=>this.cost(P,c)))},4,.7);const r=this.full(q,3);if(r)ref.push([r.v,r,ri])}
    ref.sort((a,b)=>a[0]-b[0]);let best=null;
    for(const[,r0,ri]of ref.slice(0,wide?8:5)){this.refs=BASE_REFS[ri];let r=r0;for(let i=0;i<3;i++){r=this.track(r.pose)||r;this.adapt(r,.35)}r=this.full(r.pose)||r;if(!best||r.v<best.v){best=r;best.refs=this.refs}}
    if(best)this.refs=best.refs;return best}
  track(pose){let r=this.full(pose);if(!r)return null;
    for(let i=0;i<2;i++){const ex=this.expect(r),[p]=this.climb(r.pose,q=>this.poseCost(q,ex),4,.5);const n=this.full(p);if(!n)break;const same=n.id===r.id&&n.g===r.g;if(n.v<r.v||same)r=n;if(same)break}
    return r}
  adapt(r,rate=.4){const P=projector(r.pose),S=HEX.map(()=>[]);for(const[v,c]of this.expect(r)){const[x,y]=P(v),o=((y|0)*this.w+(x|0))*3,l=[this.L[o]||0,this.L[o+1]||0,this.L[o+2]||0];if(cdist(l,this.refs[c])<.7)S[c].push(l)}
    this.refs=this.refs.map((q,c)=>{const l=S[c];if(l.length<5)return q;return q.map((x,i)=>{const a=l.map(z=>z[i]).sort((m,n)=>m-n)[l.length>>1],b=x*(1-rate)+a*rate,z=BASE_REFS[0][c][i],lim=i?.035:.2;return Math.max(z-lim,Math.min(z+lim,b))})})}
}
// Answers one message at a time: {sign} starts afresh, anything else is an image to read
function readerJob(){let R;return q=>{if(q.sign){R=new Reader(buildModel(q.sign));return}
  R.setImage(q.px,q.w,q.h);let r=null;
  if(q.pose)r=R.track(q.pose);
  const ok=()=>r&&r.mean<.4&&r.margin>.25&&R.seams(r.pose)>.4;
  if(!ok()&&!q.only){const keep=R.refs;const n=R.locate(q.wide);if(n)r=n;else R.refs=keep}
  const good=!!ok();if(good)R.adapt(r,.2);
  return{token:q.token,good,r:r&&{id:r.id,g:r.g,mean:r.mean,margin:r.margin,pose:r.pose}}}}
