import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(path.join(root,'apps/server/package.json'));
const {chromium}=require('playwright-core');
const browser=await chromium.launch({executablePath:process.env.PM_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1100,height:700}});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const pending=[];
 await page.route('**/api/projects/island-test/generate',async route=>{
  const body=route.request().postDataJSON();
  await new Promise(resolve=>pending.push({kind:body.kind,release:async(saved=true)=>{
   const events=[{type:'generation_started',baseRevision:1},{type:'logic',steps:[{status:'running',label:'正在生成测试文档'}]},{type:'artifact',content:'# 隔离测试文档'}];
   if(saved)events.push({type:'saved',revision:2});
   await route.fulfill({status:200,contentType:'text/event-stream',body:events.map(event=>'data: '+JSON.stringify(event)+'\n\n').join('')});resolve();
  }}));
 });
 await page.goto((process.env.PM_TEST_WEB_URL||'http://127.0.0.1:5173')+'/tests/fixtures/generation-island.html');
 const island=page.locator('.pmgi-island');
 async function waitFor(check){const until=Date.now()+8000;while(!await check()){if(Date.now()>until)throw Error('Timed out waiting for task state');await new Promise(resolve=>setTimeout(resolve,40));}}
 await page.getByRole('button',{name:'chat',exact:true}).click();assert.equal(await island.count(),0);
 for(const kind of ['requirements','prd','prototype']){
  await page.getByRole('button',{name:kind,exact:true}).click();
  await waitFor(()=>pending.length>0);
  assert.equal(await island.isVisible(),true);assert.doesNotMatch(await island.getAttribute('class'),/pmgi-success/);
  await island.hover();assert.ok((await island.innerText()).includes('正在生成中'));
  await pending.shift().release();
  await waitFor(async()=>/pmgi-success/.test(await island.getAttribute('class')));
  const mark=await page.locator('.pmgi-wave').evaluate(el=>{const s=getComputedStyle(el,'::after');return {width:s.width,height:s.height,border:s.borderRightWidth,color:s.borderRightColor};});
  assert.deepEqual({width:mark.width,height:mark.height,color:mark.color},{width:'6px',height:'10px',color:'rgb(123, 201, 163)'});
  // CSS fractional borders round to device pixels on non-retina screens.
  assert.ok(parseFloat(mark.border)>=1&&parseFloat(mark.border)<=1.5);
  await island.waitFor({state:'hidden',timeout:6000});
  await page.getByRole('button',{name:'clear',exact:true}).click();
  console.log('PASS '+kind+': real client -> running -> saved -> refined green check -> auto-hide');
 }
 await page.getByRole('button',{name:'prd',exact:true}).click();await waitFor(()=>pending.length>0);await pending.shift().release(false);
 await waitFor(async()=>/pmgi-error/.test(await island.getAttribute('class')));assert.doesNotMatch(await island.getAttribute('class'),/pmgi-success/);
 await page.getByRole('button',{name:'clear',exact:true}).click();
 console.log('PASS output without save confirmation never shows success');
 await page.getByRole('button',{name:'requirements',exact:true}).click();await page.getByRole('button',{name:'prototype',exact:true}).click();await waitFor(()=>pending.length===2);
 await pending.shift().release();await waitFor(async()=>(await island.locator('.pmgi-task').count())===2);assert.doesNotMatch(await island.getAttribute('class'),/pmgi-success/);
 await pending.shift().release();await waitFor(async()=>/pmgi-success/.test(await island.getAttribute('class')));
 console.log('PASS concurrent tasks complete independently; ordinary chat stays invisible');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
