// Reads a photo through the built page, then steps to solved: node tools/photo-e2e.js [photo]
const path=require('path'),fs=require('fs'),{open}=require('./page');
const FIX=path.join(__dirname,'../test/fixtures/cube-photo.png'),file=path.resolve(process.argv[2]||FIX),want=file===FIX?12:0; // the fixture is 12 half turns from solved
if(!fs.existsSync(file)){console.error(`No photo at ${file}\nAdd the fixture, or pass a photo: node tools/photo-e2e.js path.jpg`);process.exit(1)}
(async()=>{
  const{browser,page,errors}=await open(null,{reducedMotion:'reduce'}),title=()=>page.textContent('#title');
  try{
    await page.setInputFiles('#photo',file);
    await page.waitForFunction(()=>/^(Turn|Solved|I couldn|That photo)/.test(document.getElementById('title').textContent),null,{timeout:120000});
    const first=await title(),text=await page.textContent('#text');console.log(first+'\n'+text);
    let fail=/^(I couldn|That photo)/.test(first)?'the photo was not read':'',left=/^Solved/.test(first)?0:/last turn/.test(text)?1:+(text.match(/(\d+) half turns to go/)||[])[1],n=0;
    if(!fail){while(n<14&&!/^Solved/.test(await title())){await page.click('#next');n++}
      if(n!==left)fail=`took ${n} steps, not ${left}`;else if(want&&left!==want)fail=`expected ${want} half turns`}
    if(errors.length)fail=errors.join('; ');
    console.log(fail?'FAIL: '+fail:`PASS: solved in ${n} half turns`);if(fail)process.exitCode=1;
  }finally{await browser.close()}
})().catch(e=>{console.error('FAIL:',e.message);process.exitCode=1});
