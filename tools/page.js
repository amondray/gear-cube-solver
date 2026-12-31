// Opens the built page. Every request to the network is blocked, so images cannot leave the machine.
const path=require('path'),fs=require('fs'),{pathToFileURL}=require('url');
exports.open=async(init,opts={},hash='#gear')=>{
  const {chromium}=require('playwright'),browser=await chromium.launch(),ctx=await browser.newContext({viewport:{width:390,height:800},...opts}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  if(init)await page.addInitScript(init);
  await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href+hash);
  await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'sim.js'),'utf8')});
  return{browser,page,errors}};
