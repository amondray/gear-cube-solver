// Runs inside the built page and uses its drawCube, projector and HEX.
// The images share their geometry with the reader, so results are optimistic compared with a real camera.
const Sim={
  rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},
  // Plain room colours plus clutter; about a third of it uses the cube's own colours, to tempt the reader.
  background(c,w,h,r){const u=(a,b)=>a+(b-a)*r(),any=()=>r()<.33?HEX[r()*6|0]:`hsl(${u(0,360)|0} ${u(5,60)|0}% ${u(15,85)|0}%)`;
    c.fillStyle=any();c.fillRect(0,0,w,h);c.fillStyle=any();c.fillRect(0,u(.4,.8)*h,w,h);
    for(let i=u(3,14)|0;i>0;i--){c.save();c.translate(u(0,w),u(0,h));c.rotate(u(0,3));c.fillStyle=any();const a=u(.05,.4)*w,b=u(.05,.4)*w;
      if(r()<.6)c.fillRect(-a/2,-b/2,a,b);else{c.beginPath();c.ellipse(0,0,a/2,b/2,0,0,7);c.fill()}c.restore()}},
  // Each side gets its own brightness, and the whole scene a warm or cool cast.
  tone(r){const u=(a,b)=>a+(b-a)*r(),warm=u(-.1,.1),gain=u(.85,1.1),L=[u(.05,.2),u(-.12,.12),u(-.12,.12)];
    return(hex,n)=>{const k=gain*(.9+n[1]*L[0]+n[0]*L[1]+n[2]*L[2]);return`rgb(${hexRGB(hex).map((x,i)=>Math.min(255,x*k*(1+warm*(1-i)))|0)})`}},
  noise(c,w,h,r,amp){const d=c.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i++)if(i%4<3)p[i]+=(r()+r()+r()-1.5)*amp;c.putImageData(d,0,0)},
  // One still image; without a state it is background only
  still(w,h,r,model,st){const u=(a,b)=>a+(b-a)*r(),m=Math.min(w,h),mk=()=>{const x=document.createElement('canvas');x.width=w;x.height=h;return x.getContext('2d',{willReadFrequently:true})},a=mk(),b=mk();
    this.background(a,w,h,r);
    if(st)drawCube(a,projector([w*.5+u(-.08,.08)*m,h*.5+u(-.08,.08)*m,m*u(.21,.3),u(.55,1.03),u(.42,.7),u(-.1,.1),u(.09,.2)]),model,st,{tone:this.tone(r)});
    b.filter=`blur(${u(.3,1)}px)`;b.drawImage(a.canvas,0,0);b.filter='none';this.noise(b,w,h,r,u(4,14));return b}
};
