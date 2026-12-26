// Watches an actual model run. Opens before backfill and never clicks refresh.
import fs from'node:fs';import path from'node:path';import assert from'node:assert/strict';import{createRequire}from'node:module';
const args=process.argv.slice(2),get=(name,fallback)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1];},out=path.resolve(get('--out')),root=path.resolve(get('--plugin-root',path.resolve(import.meta.dirname,'..'))),timeout=Number(get('--timeout-ms','1200000'));
const report={passed:false,platform:process.platform,manualRefreshes:0,startedAt:new Date().toISOString(),scopeChecks:[]};let browser,page;
const pause=ms=>{if(fs.existsSync(out+'/stop-browser'))throw Error('Model ended before complete documents');return new Promise(resolve=>setTimeout(resolve,ms));};const stopped=setInterval(()=>{if(fs.existsSync(out+'/stop-browser'))void browser?.close();},500);stopped.unref();process.on('SIGTERM',()=>{void browser?.close().finally(()=>process.exit(1));});
try{
 let timing;const end=Date.now()+timeout;while(Date.now()<end){try{timing=JSON.parse(fs.readFileSync(out+'/timings.json'));if(timing.runtimeUrl)break;}catch{}await pause(300);}assert.ok(timing?.runtimeUrl,'No active test runtime');
 const url=timing.runtimeUrl,r=await fetch(url+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'19990000031',password:'isolated-generation-qa'}),signal:AbortSignal.timeout(15000)});assert.equal(r.status,200);const {token}=await r.json();
 let project;while(Date.now()<end){const response=await fetch(url+'/api/projects',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});const data=await response.json();if(data.projects?.length===1){project=data.projects[0];break;}await pause(500);}assert.ok(project,'Model did not create its isolated project');
 const {chromium}=createRequire(root+'/runtime/package.json')('playwright-core');browser=await chromium.launch(process.platform==='win32'?{channel:'msedge',headless:true}:{executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1680,height:1000}});await context.addInitScript(({token})=>{if(location.protocol.startsWith('http')){localStorage.setItem('pm-design-token',token);localStorage.setItem('pm-design-cloud-account-session','1');}},{token});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url+'/projects/'+project.id);report.openedAtMs=Date.now()-Date.parse(timing.startedAt);report.openedBeforeFormalBackfill=timing.formalBackfillAtMs===undefined;
 const left=page.locator('.prototype-studio-left');await left.waitFor({timeout:30000});
 for(const [scope,field]of [['订单列表','订单号'],['客户列表','客户名称']]){
  const item=page.locator('.prototype-scope-item:visible').filter({hasText:scope}).first();await item.waitFor({timeout:Math.max(1000,end-Date.now())});await item.evaluate(element=>element.click());
  await page.frameLocator('iframe.prototype-fit-iframe').first().getByText(field,{exact:true}).first().waitFor({timeout:Math.max(1000,end-Date.now())});
  await page.locator('.prototype-studio-right').getByText(field,{exact:true}).first().waitFor({timeout:30000});
  report.scopeChecks.push({scope,field,visibleAtMs:Date.now()-Date.parse(timing.startedAt)});await page.screenshot({path:out+'/'+(scope==='订单列表'?'orders':'customers')+'-live-backfill.png',fullPage:true});
 }
 assert.equal(errors.length,0,errors.join('\n'));report.passed=true;report.projectId=project.id;
}catch(error){report.error=error.stack;process.exitCode=1;await page?.screenshot({path:out+'/browser-failure.png',fullPage:true}).catch(()=>{});}finally{clearInterval(stopped);await browser?.close();fs.writeFileSync(out+'/browser-qa.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}
