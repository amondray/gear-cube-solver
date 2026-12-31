// Reader accuracy on simulated images, one look each: node tools/stress.js [scrambles=150] [backgrounds=60] [seed=1]
const os=require('os'),{open}=require('./page');
const [n=150,neg=60,seed=1]=process.argv.slice(2).map(Number);
(async()=>{
  // Keep the address of the page's own worker, so its real thresholds are tested.
  const{browser,page,errors}=await open(()=>{const W=Worker;window.Worker=class extends W{constructor(u){super(u);window.wkURL=u}}});
  try{
    const out=await page.evaluate(async({n,neg,seed,lanes})=>{
      const M=buildModel(-1),w=270,h=360,jobs=Array.from({length:n+neg},(_,i)=>i),res={n,right:0,none:0,wrong:0,misreads:[],neg:{n:neg,fp:0}};
      const look=(wk,px)=>new Promise((ok,no)=>{wk.onmessage=e=>e.data!=='ready'&&ok(e.data);wk.onerror=e=>no(Error(e.message));wk.postMessage({sign:-1});wk.postMessage({px,w,h,token:0},[px.buffer])}); // sending sign first gives a fresh reader
      await Promise.all(Array.from({length:lanes},async()=>{const wk=new Worker(window.wkURL);
        while(jobs.length){const i=jobs.shift(),cube=i<n,r=Sim.rng(seed*100003+i),st=cube?{id:r()*M.T.length|0,g:r()*24|0}:null;
          const q=await look(wk,Sim.still(w,h,r,M,st).getImageData(0,0,w,h).data);
          if(!cube){if(q.good)res.neg.fp++;continue}
          if(!q.good)res.none++;else if(q.r.id===st.id&&q.r.g===st.g)res.right++;
          else{res.wrong++;const a=M.T[st.id],b=M.T[q.r.id];res.misreads.push({image:i,differs:st.g!==q.r.g?['hold']:['corners','x edges','y edges','z edges','centres'].filter((_,p)=>a[p]!==b[p])})}}
        wk.terminate()}));
      return res},{n,neg,seed,lanes:Math.max(1,Math.min(8,os.cpus().length))});
    const pc=x=>Math.round(100*x/n)+'%';
    console.log(JSON.stringify(out,null,1));console.log(`${pc(out.right)} right, ${pc(out.none)} no clear reading, ${pc(out.wrong)} wrong. False readings: ${out.neg.fp} of ${neg}.`);
    if(errors.length)console.error(errors.join('\n'));
    if(out.neg.fp||errors.length)process.exitCode=1;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
