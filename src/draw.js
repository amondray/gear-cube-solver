// ---------- Drawing the cube ----------
const rotAbout=(v,ax,t)=>{const n=N6[ax],d=mul(n,dot(n,v)),p=add(v,mul(d,-1));return add(d,add(mul(p,Math.cos(t)),mul(cross(p,n),Math.sin(t))))}; // clockwise from outside
const GEAR_OUT=[];for(let i=-18;i<=18;i++){const a=i/18*Math.PI/2,k=Math.cos(6*a);GEAR_OUT.push([k>-.1?.46:.33,a])}
const CORNER_SHAPE=[[.97,.97],[.97,.5],[.8,.5],[.8,.36],[.64,.36],[.64,.5],[.5,.5],[.5,.64],[.36,.64],[.36,.8],[.5,.8],[.5,.97]];
function drawCube(c,P,model,st,o={}){
  const f=o.move==null?0:o.move%3,dir=o.move==null||o.move<3?1:-1,th=(o.t||0)*Math.PI*dir,t=model.T[st.id],R=ROT[st.g],cs=model.corners.list[t[0]];
  const cam=v=>P(v)[2],tone=o.tone||((h)=>h);
  const slabs=[[1/3,1,th],[-1/3,1/3,th/2],[-1,-1/3,0]];if(cam(N6[f])>cam(mul(N6[f],-1)))slabs.reverse();
  for(const[lo,hi,an]of slabs){const X=v=>rotAbout(v,f,an),n=N6[f],[u,w]=FAX[f],polys=[];
    const facing=(ps)=>{const a=P(ps[0]),b=P(ps[1]),d=P(ps[2]);return(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])};
    const poly=(pts,nrm,fill,z=0)=>{const q=pts.map(X),nn=X(nrm),mid=q.reduce((a,b)=>add(a,b)),m=mul(mid,1/q.length);
      const A=P(m),B=P(add(m,mul(nn,.01)));if(B[2]*1<=A[2]+.0012)return;polys.push([z,A[2],q.map(P),fill,nn])};
    const B=.965,at=(h,a,b)=>add(mul(n,h),add(mul(u,a),mul(w,b))),h0=Math.max(lo,-B),h1=Math.min(hi,B);
    poly([at(h1,-B,-B),at(h1,B,-B),at(h1,B,B),at(h1,-B,B)],n,'#15161b',-2);poly([at(h0,-B,-B),at(h0,B,-B),at(h0,B,B),at(h0,-B,B)],mul(n,-1),'#15161b',-2);
    for(const s of[1,-1]){poly([at(h0,s*B,-B),at(h1,s*B,-B),at(h1,s*B,B),at(h0,s*B,B)],mul(u,s),'#15161b',-2);poly([at(h0,-B,s*B),at(h1,-B,s*B),at(h1,B,s*B),at(h0,B,s*B)],mul(w,s),'#15161b',-2)}
    const inS=v=>{const d=dot(v,n);return d>lo-.01&&d<=hi+.01};
    CORNERS.forEach((q,i)=>{const pos=add(add(N6[q[0]],N6[q[1]]),N6[q[2]]);if(!inS(mul(pos,.66)))return;
      q.forEach((fc,j)=>{const e=q.filter(x=>x!==fc);poly(CORNER_SHAPE.map(([a,b])=>add(N6[fc],add(mul(N6[e[0]],a),mul(N6[e[1]],b)))),N6[fc],HEX[R[CORNERS[cs[i]][j]]],1)})});
    N6.forEach((q,i)=>{if(!inS(mul(q,.66)))return;const[a,b]=FAX[i],k=.17;poly([[k,k],[-k,k],[-k,-k],[k,-k]].map(([x,y])=>add(q,add(mul(a,x),mul(b,y)))),q,HEX[R[model.centres.list[t[4]][i]]],0)});
    model.slices.forEach((sl,k)=>{const s=sl.list[t[k+1]];SLICES[k].forEach((e,i)=>{const mid=add(N6[e[0]],N6[e[1]]);if(!inS(mul(mid,.66)))return;
      const pc=SLICES[k][s[i*3]],fr=gearFrame(e),sp=s[i*3+1]+(FACE_SLICE[f]===k?5*(o.t||0)*dir:0);
      e.forEach((fc,z)=>{const oth=N6[e[1-z]];poly([[.21,.13],[.27,.07],[.27,-.07],[.21,-.13],[.45,-.17],[.4,-.07],[.4,.07],[.45,.17]].map(([d,x])=>add(mul(N6[fc],.975),add(mul(oth,d),mul(fr.w,x)))),N6[fc],HEX[R[pc[z^s[i*3+2]]]],-1)});
      for(const side of[0,1]){const pts=GEAR_OUT.map(([r,a])=>gearPt(fr,r,a+side*Math.PI,sp)),ps=side*Math.PI+sp*Math.PI/3;
        const nr=mul(add(fr.a,add(mul(fr.u,Math.cos(ps)),mul(fr.w,Math.sin(ps)))),Math.SQRT1_2);poly(pts,nr,HEX[R[pc[side]]],2)}})});
    polys.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    for(const[,,q,fill,nn]of polys){c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=tone(fill,nn);c.fill();c.strokeStyle='#15161b';c.lineWidth=o.line||1;c.lineJoin='round';c.stroke()}
  }
}
function drawArrow(c,P,m,size,time=0){const f=m%3,dir=m<3?1:-1,n=N6[f],[u,w]=FAX[f];
  const p0=mul(add(u,w),Math.SQRT1_2*.72),q0=cross(p0,n),pt=(a,k=1)=>{a*=dir;return P(add(mul(n,1.04),mul(add(mul(p0,Math.cos(a)),mul(q0,Math.sin(a))),k)))};
  c.save();c.lineJoin='round';c.lineCap='butt';
  c.beginPath();[[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b],i)=>{const p=P(add(mul(n,1.02),add(mul(u,a),mul(w,b))));i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.closePath();c.lineWidth=size*.045;c.strokeStyle='#fff';c.stroke();
  // band with a head, swept half a turn; the start angle drifts to show the direction
  const s=(time%1600)/1600*.7-.35-.2,len=Math.PI-.55,b=.17,L=[];
  for(let i=0;i<=30;i++)L.push(pt(s+len*i/30,1+b));L.push(pt(s+len,1+b*2.3),pt(s+len+.62,1),pt(s+len,1-b*2.3));for(let i=30;i>=0;i--)L.push(pt(s+len*i/30,1-b));
  c.beginPath();L.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.lineWidth=size*.09;c.strokeStyle='#111';c.stroke();c.fillStyle='#fff';c.fill();c.restore()}
function fitPose(p,pts){const cl=Reader.prototype.climb,err=q=>{const P=projector(q);let t=0;for(let i=0;i<7;i++){const a=P(VERT[i]);t+=(a[0]-pts[i][0])**2+(a[1]-pts[i][1])**2}return t};
  let b=p.slice();b[0]=pts.slice(0,7).reduce((a,x)=>a+x[0],0)/7;b[1]=pts.slice(0,7).reduce((a,x)=>a+x[1],0)/7;for(let i=0;i<40;i++)[b]=cl(b,err,7,1/(1+i%5));return b}
