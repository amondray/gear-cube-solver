// ---------- 3x3x3 screens: ways, colours, camera scan and steps ----------
// Runs a job in a worker made from the page's own scripts. Some previews forbid workers, either at once or a moment
// later, so messages wait until the worker says it is ready; failing that, the same job runs in the page.
function helper(ids,make,reply){let w=null,job=null,wait=[];
  const here=()=>{if(job)return;w?.terminate();w=null;job=make();const l=wait;wait=null;l.forEach(m=>run(m[0]))};
  const run=q=>setTimeout(()=>{let r;try{r=job(q)}catch(e){console.error(e);r={token:q.token,job:q.job}}if(r)reply(r)},30); // lets the page show its message first
  try{w=new Worker(URL.createObjectURL(new Blob([ids.map(i=>document.getElementById(i).textContent).join('\n')+`\nconst job=${make.name}();onmessage=({data:q})=>{const r=job(q);if(r)postMessage(r)};postMessage('ready')`],{type:'text/javascript'})));
    const late=setTimeout(here,4000);
    w.onmessage=({data:q})=>{if(q!=='ready')return reply(q);clearTimeout(late);if(!wait)return;const l=wait;wait=null;l.forEach(m=>w.postMessage(...m))};
    w.onerror=e=>{e.preventDefault?.();if(wait){clearTimeout(late);here()}else console.error(e.message)}}catch{here()}
  return{postMessage(q,moved=[]){if(job)run(q);else if(wait)wait.push([q,moved]);else w.postMessage(q,moved)}}}
const Cube3=(()=>{
const $=i=>document.getElementById(i),SIDES=['top','right side','front','bottom','left side','back'],NAMES=['yellow','orange','green','white','red','blue'],calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const HOLD='Hold the cube with the yellow centre on top and the green centre facing you.';
const mixed=n=>{let l=HOME;for(let i=0,f=-1;i<n;i++){let g;do g=Math.random()*6|0;while(g===f);f=g;l=turn3(l,g*3+(Math.random()*3|0))}return l};
const blank=()=>HOME.map(i=>i%9===4?sideOf(i):-1);
let screen='',col=blank(),ink=3,way=null,found=null,loc=null,steps=[],i=0,anim=null,job=0,wk=null,stream=null,shots=[],W=1,H=1;
const cv=$('cv3'),c=cv.getContext('2d'),vid=document.createElement('video'),eye=document.createElement('canvas').getContext('2d',{willReadFrequently:true});vid.muted=true;vid.playsInline=true;
function go(s){if(stream&&s!=='scan'){stream.getTracks().forEach(t=>t.stop());stream=null}screen=s;for(const x of['ways','enter'])$(x).hidden=s!==x;$('run').hidden=s!=='walk'&&s!=='scan';
  for(const x of['next3','back3','other3'])$(x).hidden=s!=='walk';for(const x of['snap','redo'])$(x).hidden=s!=='scan';$('hint3').hidden=true;if(s==='ways')ways();if(s==='enter')paint()}
// ----- Ways -----
// Pictures: each way part way through, with the pieces it has not reached yet in grey
const sample=coloursOf(run3(HOME,alg("R U2 F' L D2 B R2 U' F")));
const done=keep=>HOME.map(x=>keep(x)?sideOf(x):-1),low=x=>dot(SPOT[x],[0,1,0])<1;
const PIC={quick:coloursOf(run3(HOME,alg("R U"))),layers:done(x=>low(x)||x===4),cfop:done(x=>x%9===4||[28,30,32,34,25,16,43,52,29,26,15,23,12].includes(x))};
const total=k=>found[k].reduce((a,s)=>a+s.ms.length,0);
function ways(){$('waysText').textContent=found?'Your cube is ready. Pick a way to see every turn.':'Pick a way, then show the app your colours.';$('recolour').hidden=!found;
  for(const k in PIC){const b=$('w-'+k);still(b.querySelector('canvas'),k==='layers'?'#c9a3dc':'#bfdedd',(x,P)=>draw3(x,P,PIC[k]));b.querySelector('i').textContent=found?`Your cube: ${total(k)} turns`:''}}
for(const k in PIC)$('w-'+k).onclick=()=>{way=k;if(found)walk();else{ask();go('enter')}};
$('recolour').onclick=()=>{ask();go('enter')};
// ----- Colours -----
const ask=(t='Enter your colours',p=HOLD+' Pick a colour, then tap the stickers that match. The centres are done.')=>{$('enterTitle').textContent=t;$('enterText').textContent=p};
const net=[],AT=[[1,5],[5,9],[5,5],[9,5],[5,1],[5,13]];
HOME.forEach(x=>{const f=sideOf(x),r=x%9/3|0,k=x%3,b=document.createElement('button');b.style.gridArea=`${AT[f][0]+r}/${AT[f][1]+k}`;b.disabled=x%9===4;b.onclick=()=>{col[x]=col[x]===ink?-1:ink;changed();paint()};net[x]=b;$('net').append(b)});
const inks=NAMES.map((n,k)=>{const b=document.createElement('button');b.style.background=INK[k];b.onclick=()=>{ink=k;paint()};$('inks').append(b);return b});
function changed(){found=loc=null;job++;busy(false)}
function paint(bad=[]){net.forEach((b,x)=>{b.style.background=col[x]<0?'':INK[col[x]];b.classList.toggle('bad',bad.includes(x));b.setAttribute('aria-label',`${SIDES[sideOf(x)]}, row ${(x%9/3|0)+1}, column ${x%3+1}: ${NAMES[col[x]]||'blank'}`)});
  inks.forEach((b,k)=>{const n=9-col.filter(x=>x===k).length;b.textContent=n;b.setAttribute('aria-pressed',k===ink);b.setAttribute('aria-label',`${NAMES[k]}, ${n<0?-n+' too many':n+' left'}`)})}
const busy=b=>{$('solve3').disabled=b;$('solve3').textContent=b?'Working it out…':'Solve it'};
const WRONG={blank:()=>['Some stickers are still blank','Paint every sticker, then solve it.'],count:r=>[`There are ${r.n} ${NAMES[r.colour]} stickers`,'Each colour should appear nine times. Find the extra one and change it.'],
  piece:()=>["One piece can't be right",'The outlined stickers belong to one piece, but no piece has those colours, or it appears twice. Check them, and any piece that looks the same.'],
  corner:()=>["This cube can't be solved yet",'Check the colours on each corner. If they all match, a corner has been twisted in place: twist any one corner by hand and enter it again.'],
  edge:()=>["This cube can't be solved yet",'Check the colours on each edge. If they all match, an edge has been flipped: it needs to be taken out and turned over.'],
  swap:()=>["This cube can't be solved yet",'Check for two pieces entered in each other\'s places. If everything matches, the cube was put back together wrongly.']};
$('solve3').onclick=()=>{const r=readColours(col);if(r.err){ask(...WRONG[r.err](r));paint(r.at||(r.err==='blank'?HOME.filter(x=>col[x]<0):[]));$('enter').scrollTop=0;return}
  paint();if(isSolved3(r.loc)){ask('This cube is already solved','Scramble it, then enter the new colours.');return}
  loc=r.loc;busy(true);const mine=++job;
  // Solving runs in a worker where allowed, because the quick solve searches for a second or two
  wk=wk||helper(['core','core3'],solveJob,q=>{if(q.job!==job)return;busy(false);if(!q.ways){ask('Something went wrong','Try solving it again.');return}found=q.ways;if(screen==='enter')walk();else if(screen==='ways')ways()});
  wk.postMessage({job:mine,loc})};
$('mix').onclick=()=>{changed();col=coloursOf(mixed(25));ask('Here is a mixed-up example','Choose Solve it to see how it is done, or clear it and enter your own.');paint()};
$('clear').onclick=()=>{changed();col=blank();ask();paint()};
// ----- Steps -----
function walk(){let l=loc;steps=[];found[way].forEach((s,k)=>s.ms.forEach((m,j)=>{steps.push({m,s,k,j,col:coloursOf(l)});l=turn3(l,m)}));steps.push({col:coloursOf(l)});i=0;anim=null;go('walk');tell()}
function tell(){const q=steps[i],n=steps.length-1,T=$('title3'),X=$('text3');$('bar3').firstElementChild.style.width=100*i/n+'%';$('back3').disabled=!i;$('next3').hidden=!q.s;
  if(!q.s){T.textContent='Solved!';X.textContent=`That took ${n} turns. If your cube doesn't match, go back to check a turn, or enter its colours again.`;$('hint3').hidden=true;return}
  const f=q.m/3|0,t=q.m%3;T.textContent=t===1?`Turn the ${SIDES[f]} half way round`:`Turn the ${SIDES[f]} ${t?'anticlockwise':'clockwise'}`;
  X.textContent=`${t===1?'Half a turn':'A quarter turn, as if looking straight at that side'}. It has the ${NAMES[f]} centre. Turn ${i+1} of ${n}.${q.j?'':' '+q.s.why}`;
  $('hint3').hidden=false;$('hint3').textContent=i&&found[way].length>1?`Stage ${q.k+1} of ${found[way].length}: ${q.s.name}`:'Yellow on top, green facing you'}
$('next3').onclick=()=>{if(!steps[i].s)return;if(anim||calm){anim=null;i++;tell()}else anim={t:0}};
$('back3').onclick=()=>{if(anim)anim=null;else if(i)i--;tell()};
$('other3').onclick=()=>go('ways');
// ----- Camera scan: one side at a time, then checked by eye -----
const ORDER=[[2,0],[1,0],[5,0],[4,0],[0,5],[3,2]]; // side, and the side to keep uppermost
const box=(w,h)=>{const s=Math.min(w,h)*.72;return[(w-s)/2,(h-s)/2+8,s/3]};
function scanText(){const[f,u]=ORDER[shots.length];$('title3').textContent=`Show the side with the ${NAMES[f]} centre`;$('text3').textContent=`Keep the ${NAMES[u]} centre facing up. Fill the grid with the side, then capture it. Side ${shots.length+1} of 6.`;$('bar3').firstElementChild.style.width=shots.length/6*100+'%';$('redo').disabled=!shots.length}
$('scan').onclick=async()=>{const b=$('scan');b.disabled=true;try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}},audio:false});
    if(screen!=='enter'){s.getTracks().forEach(t=>t.stop());return}
    stream=s;vid.srcObject=s;await vid.play();shots=[];go('scan');scanText()}
  catch{stream?.getTracks().forEach(t=>t.stop());stream=null;ask("The camera isn't available here","Allow the camera if you were asked, or enter the colours by hand. If you're in the Claude app, open this page in Safari or Chrome instead.")}
  finally{b.disabled=false}};
function film(x,w,h){const k=Math.max(w/vid.videoWidth,h/vid.videoHeight);x.drawImage(vid,(w-vid.videoWidth*k)/2,(h-vid.videoHeight*k)/2,vid.videoWidth*k,vid.videoHeight*k)}
// Middle value of each channel over the centre of each sticker, so glare and logos count for less
function sample9(){const w=eye.canvas.width=Math.round(W/2),h=eye.canvas.height=Math.round(H/2);film(eye,w,h);const[x,y,s]=box(W,H).map(v=>v/2);
  return[0,1,2,3,4,5,6,7,8].map(k=>{const n=Math.max(2,s*.4|0),d=eye.getImageData(x+s*(k%3+.3),y+s*((k/3|0)+.3),n,n).data,ch=[[],[],[]];for(let j=0;j<d.length;j++)if(j%4<3)ch[j%4].push(d[j]);return ch.map(a=>a.sort((p,q)=>p-q)[a.length>>1])})}
// Compares each sticker with the six centres in the same light, giving every colour exactly nine.
// Brightness counts for little, or shaded orange passes for red in warm light.
function sort54(rgb){const L=rgb.map(v=>lab(...v)),q=[],out=blank(),left=[8,8,8,8,8,8];L.forEach((p,x)=>{if(x%9!==4)for(let f=0;f<6;f++){const r=L[f*9+4];q.push([(p[0]-r[0])**2*.05+(p[1]-r[1])**2+(p[2]-r[2])**2,x,f])}});
  q.sort((a,b)=>a[0]-b[0]);for(const[,x,f]of q)if(out[x]<0&&left[f]){out[x]=f;left[f]--}return out}
$('snap').onclick=()=>{if(vid.readyState<2)return;shots.push(sample9());navigator.vibrate?.(30);if(shots.length<6)return scanText();
  const rgb=[];shots.forEach((s,k)=>s.forEach((v,j)=>rgb[ORDER[k][0]*9+j]=v));changed();col=sort54(rgb);ask('Check the colours',HOLD+' Fix any sticker that looks wrong: pick its colour, then tap it.');go('enter')};
$('redo').onclick=()=>{shots.pop();scanText()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='scan')go('enter')});
// ----- Drawing -----
function size(){const r=$('stage3').getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=Math.max(1,r.width);H=Math.max(1,r.height);cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)}
new ResizeObserver(size).observe($('stage3'));new ResizeObserver(()=>{if(screen==='ways')ways()}).observe($('ways'));
const ease=t=>t<.5?2*t*t:1-2*(1-t)**2;
return{sample,back(){const to={enter:'ways',walk:'ways',scan:'enter'}[screen];if(to)go(to);return!!to},show(on){go(on?'ways':'')},
  frame(now,dt){if(screen==='walk'){const s=Math.min(W*.29,H*.245),P=projector([W/2,H*.53,s,.6,.55,0,.14]);c.fillStyle='#bfdedd';c.fillRect(0,0,W,H);c.fillStyle='#c9a3dc';c.beginPath();c.moveTo(0,H*.66);c.lineTo(W,H*.52);c.lineTo(W,H);c.lineTo(0,H);c.fill();
      if(anim){anim.t+=dt/(steps[i].m%3===1?650:450);if(anim.t>=1){anim=null;i++;tell()}}
      const q=steps[i];draw3(c,P,q.col,anim?{move:q.m,t:ease(anim.t)}:{});if(!anim&&q.s)arrow3(c,P,q.m,s,calm?0:now)}
    else if(screen==='scan'){c.fillStyle='#101426';c.fillRect(0,0,W,H);if(vid.videoWidth)film(c,W,H);const[x,y,s]=box(W,H);
      for(const[w,k]of[[6,'#101426'],[2.5,'#fff']]){c.lineWidth=w;c.strokeStyle=k;c.beginPath();for(let j=0;j<4;j++){c.moveTo(x+j*s,y);c.lineTo(x+j*s,y+3*s);c.moveTo(x,y+j*s);c.lineTo(x+3*s,y+j*s)}c.stroke()}
      const f=ORDER[Math.min(5,shots.length)];for(const[k,px,py]of[[f[0],x+1.5*s,y+1.5*s],[f[1],x+1.5*s,y-14]]){c.beginPath();c.arc(px,py,9,0,7);c.fillStyle=INK[k];c.fill();c.lineWidth=3;c.strokeStyle='#101426';c.stroke()}}
    return!!screen}}
})();
