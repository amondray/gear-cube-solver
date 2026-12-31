// The 3x3x3 screens in the built page: colours by hand and by simulated camera, then all three ways.
// A separate cube is turned only as the page's words say, and has to end up solved. node tools/cube3-e2e.js [seed=1]
const {open}=require('./page');
const seed=+process.argv[2]||1,SIDES=['top','right side','front','bottom','left side','back'],check=(x,m)=>{if(!x)throw Error(m)};
const title=(p,id)=>p.textContent('#'+id);
// Follows every step of the way that is open and returns the number of turns
async function follow(page){const said=[];
  for(;;){const t=await title(page,'title3');if(t==='Solved!')break;
    const m=t.match(/^Turn the (.+) (clockwise|anticlockwise|half way round)$/);check(m&&SIDES.includes(m[1]),'unexpected: '+t);
    said.push(SIDES.indexOf(m[1])*3+['clockwise','half way round','anticlockwise'].indexOf(m[2]));check(said.length<250,'too many turns');await page.click('#next3')}
  check(await page.evaluate(ms=>isSolved3(run3(sim3,ms)),said),'the turns do not solve the cube');return said.length}
// Previews that forbid workers: refused at once, or failing a moment later
const BLOCK={refused:()=>{window.Worker=class{constructor(){throw new DOMException('Failed to construct Worker','SecurityError')}}},failed:()=>{window.Worker=class{constructor(){setTimeout(()=>this.onerror({message:'blocked'}),50)}postMessage(){}terminate(){}}}};
const start=async(s,block)=>{const o=await open(BLOCK[block]||null,{reducedMotion:'reduce'},'');o.page.setDefaultTimeout(15000);
  await o.page.evaluate(s=>{const r=Sim.rng(s);window.sim3=run3(HOME,Array.from({length:30},()=>r()*18|0))},s);return o};
async function byHand(block){const{browser,page,errors}=await start(seed,block);
  try{
    await page.click('#go3');await page.click('#w-quick');
    await page.click('#solve3');check(/blank/.test(await title(page,'enterTitle')),'blank stickers were accepted');
    const col=await page.evaluate(()=>coloursOf(sim3));
    for(let k=0;k<6;k++){await page.click(`#inks button:nth-child(${k+1})`);for(let x=0;x<54;x++)if(x%9!==4&&col[x]===k)await page.click(`#net button:nth-child(${x+1})`)}
    // Two stickers of one corner exchanged: no such piece
    const paint=async(x,k)=>{await page.click(`#inks button:nth-child(${k+1})`);await page.click(`#net button:nth-child(${x+1})`)};
    await paint(8,col[9]);await paint(9,col[8]);await page.click('#solve3');check(/^One piece/.test(await title(page,'enterTitle')),'an impossible piece was accepted');
    await paint(8,col[8]);await paint(9,col[9]);await page.click('#solve3');await page.waitForSelector('#run:not([hidden])');
    const n={quick:await follow(page)};
    for(const k of['layers','cfop']){await page.click('#other3');const says=+(await page.textContent(`#w-${k} i`)).match(/\d+/)[0];await page.click('#w-'+k);n[k]=await follow(page);check(n[k]===says,`${k} took ${n[k]} turns, not ${says}`)}
    // Back goes one screen at a time, and the browser's own back button returns to the menu
    const back=async id=>{await page.click('#goBack');await page.waitForSelector(`#${id}:not([hidden])`)};
    await back('ways');await page.click('#recolour');await back('ways');await back('pick');check(!await page.isVisible('#goBack'),'the menu has a Back button');
    await page.click('#go3');await page.goBack();await page.waitForSelector('#pick:not([hidden])');
    await page.click('#goGear');await page.waitForSelector('#gear:not([hidden]) #cam');
    // The Gear Cube reader too, from a simulated photo that is known to read
    const url=await page.evaluate(()=>{const M=buildModel(-1),r=Sim.rng(501),st={id:r()*M.T.length|0,g:r()*24|0};return Sim.still(540,720,r,M,st).canvas.toDataURL()});
    await page.setInputFiles('#photo',{name:'p.png',mimeType:'image/png',buffer:Buffer.from(url.split(',')[1],'base64')});
    await page.waitForFunction(()=>/^(Turn|I couldn)/.test(document.getElementById('title').textContent),null,{timeout:30000});check(/^Turn/.test(await title(page,'title')),'the Gear Cube photo was not read');
    await page.click('#next');await back('gear');check(await page.isVisible('#cam'),'Back from the steps does not reach the Gear Cube start');await back('pick');
    check(!errors.length,errors.join('; '));return`By hand${block?`, workers ${block}`:''}: ${JSON.stringify(n)}`;
  }finally{await browser.close()}}
async function byCamera(s,warm){const{browser,page,errors}=await start(s);
  try{
    // Shows whichever side the page asks for, unevenly lit and under a warm or cool light
    await page.evaluate(({s,warm})=>{const cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true}),r=Sim.rng(s+99),col=coloursOf(sim3),N=['yellow','orange','green','white','red','blue'];cv.width=480;cv.height=640;
      setInterval(()=>{const f=N.findIndex(n=>document.getElementById('title3').textContent.includes(n));x.fillStyle='#665';x.fillRect(0,0,480,640);if(f<0)return;const g=96,X=240-1.5*g,Y=325-1.5*g;x.fillStyle='#15161b';x.fillRect(X,Y,3*g,3*g);
        for(let k=0;k<9;k++){const l=.95-.12*(k%3)/2-.1*(k/3|0)/2-f*.03;x.fillStyle=`rgb(${hexRGB(INK[col[f*9+k]]).map((v,i)=>Math.min(255,v*l*(1+warm*(1-i)))|0)})`;x.fillRect(X+g*(k%3)+7,Y+g*(k/3|0)+7,g-14,g-14)}
        Sim.noise(x,480,640,r,10)},60);
      navigator.mediaDevices.getUserMedia=async()=>cv.captureStream(20)},{s,warm});
    await page.click('#go3');await page.click('#w-cfop');await page.click('#scan');await page.waitForSelector('#snap:not([hidden])');
    await page.click('#goBack');await page.waitForSelector('#enter:not([hidden])');await page.click('#scan');await page.waitForSelector('#snap:not([hidden])');
    for(let k=0;k<6;k++){await page.waitForTimeout(500);await page.click('#snap');if(k===2){await page.click('#redo');await page.waitForTimeout(500);await page.click('#snap')}}
    await page.waitForSelector('#enter:not([hidden])');
    const wrong=await page.evaluate(()=>{const N=['yellow','orange','green','white','red','blue'];return coloursOf(sim3).filter((c,i)=>!document.querySelectorAll('#net button')[i].getAttribute('aria-label').endsWith(N[c])).length});
    check(!wrong,`${wrong} stickers misread`);await page.click('#solve3');await page.waitForSelector('#run:not([hidden])');const n=await follow(page);
    check(!errors.length,errors.join('; '));return`By camera (${warm<0?'cool':'warm'} light): solved in ${n} turns`;
  }finally{await browser.close()}}
Promise.allSettled([byHand(),byHand('refused'),byHand('failed'),byCamera(seed+1,.18),byCamera(seed+2,-.18)]).then(R=>{for(const r of R)console.log(r.status==='fulfilled'?r.value:'FAIL: '+r.reason.message.split('\n')[0]);const ok=R.every(r=>r.status==='fulfilled');console.log(ok?'PASS':'FAIL');if(!ok)process.exitCode=1});
