// A simulated cube replaces the camera and is turned only as the page says, until both agree it is solved.
// Runs once with the assumed gear direction and once with the opposite, which the page has to learn.
// node tools/camera-e2e.js [half turns=6] [seed=1]
const {open}=require('./page');
const [turns=6,seed=1]=process.argv.slice(2).map(Number),SIDE=['top','right side','left side'];
async function run(sign){
  const out=[sign<0?'Assumed gear direction':'Opposite gear direction'],log=(...a)=>out.push(a.join(' ')); // printed together, as both runs share the terminal
  const{browser,page,errors}=await open();
  try{
    await page.evaluate(({turns,seed,sign})=>{
      const r=Sim.rng(seed),M=buildModel(sign),ids=M.D.flatMap((d,i)=>d===turns?[i]:[]),w=480,h=640,cv=document.createElement('canvas'),c=cv.getContext('2d',{willReadFrequently:true}),bg=document.createElement('canvas');
      cv.width=bg.width=w;cv.height=bg.height=h;Sim.background(bg.getContext('2d'),w,h,r);
      const S=window.sim={id:ids[r()*ids.length|0],g:r()*24|0,move:null,t:0,get left(){return M.D[this.id]}},tone=Sim.tone(r);
      const draw=now=>{const a=now/1000,p=[w/2+Math.sin(a*1.3)*5,h/2+Math.cos(a)*5,122,.79+Math.sin(a*.7)*.04,.58+Math.cos(a*.9)*.03,Math.sin(a*.5)*.03,.14]; // a slightly unsteady hand
        if(S.move!=null){S.t=Math.min(1,(now-S.start)/900);if(S.t>=1){S.id=M.move(S.id,S.move);S.move=null}}
        c.drawImage(bg,0,0);drawCube(c,projector(p),M,S,{tone,...(S.move!=null&&{move:S.move,t:S.t})});Sim.noise(c,w,h,r,6)};
      draw(performance.now());setInterval(()=>draw(performance.now()),50);
      navigator.mediaDevices.getUserMedia=async()=>cv.captureStream(20);
    },{turns,seed,sign});
    await page.click('#cam');
    const said=()=>page.evaluate(()=>[document.getElementById('title').textContent,document.getElementById('text').textContent]);
    let last='',done=0;
    for(;;){
      await page.waitForFunction(l=>{const t=document.getElementById('title').textContent;return/^(Turn|Solved)/.test(t)&&t+document.getElementById('text').textContent!==l},last,{timeout:45000});
      const[t,p]=await said();last=t+p;const left=await page.evaluate(()=>sim.left);
      if(t==='Solved!'){if(left)throw Error(`page says solved with ${left} half turns left`);break}
      const m=t.match(/^Turn the (.+) (clockwise|anticlockwise)$/);if(!m)throw Error('unexpected: '+t);
      if(++done>turns+6)throw Error('too many turns');
      log(`  ${done}. ${t} (${left} left)`);
      await page.evaluate(m=>{sim.start=performance.now();sim.move=m},SIDE.indexOf(m[1])+(m[2]==='clockwise'?0:3));
      await page.waitForFunction(()=>sim.move==null);
    }
    const saved=+await page.evaluate(()=>localStorage.getItem('gearSign'))||-1;
    if(errors.length)throw Error(errors.join('; '));
    if(saved!==sign)throw Error(`gear direction is ${saved}, not ${sign}`);
    if(sign===-1&&done!==turns)throw Error(`took ${done} turns, not ${turns}`);
    log(`  solved in ${done} turns`);return true;
  }catch(e){log('  '+e.message.split('\n')[0],await page.evaluate(()=>[document.getElementById('title').textContent,document.getElementById('hint').textContent,'left '+sim.left].join(' | ')).catch(()=>''));return false}
  finally{console.log(out.join('\n'));await browser.close()}
}
(async()=>{const ok=(await Promise.all([-1,1].map(run))).every(Boolean);console.log(ok?'PASS':'FAIL');if(!ok)process.exitCode=1})().catch(e=>{console.error('FAIL',e);process.exitCode=1});
