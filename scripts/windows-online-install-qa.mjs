import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';

export async function prepareOnlineInstall(distribution,out){
 assert.equal(process.platform,'win32');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'dsh-online-install-'));
 const home=path.join(temp,'home'),tools=path.join(temp,'tools'),bootstrap=path.join(temp,'package-manager'),logs=[];
 const version=JSON.parse(fs.readFileSync(distribution+'/package.json')).version;
 const require=createRequire(path.join(distribution,'runtime/package.json'));
 const {chromium}=require('playwright-core');
 let host,browser,activePage;
 const run=(exe,args,env,timeout=300000)=>new Promise((resolve,reject)=>{
  const child=spawn(exe,args,{env,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';
  for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output+=data;process.stdout.write(data);});
  const timer=setTimeout(()=>{child.kill();reject(Error('Command timed out: '+path.basename(exe)));},timeout);
  child.once('error',error=>{clearTimeout(timer);reject(error);});child.once('exit',code=>{clearTimeout(timer);logs.push(output);code===0?resolve(output):reject(Error(path.basename(exe)+' failed '+code+'\n'+output.slice(-6000)));});
 });
 const report={passed:false,dshVersion:'0.2.2-rc.1',packageVersion:version,sourceRepositoryRequired:false,liveModelGenerationTested:false,hostModelSetup:'synthetic CI credential; no inference requests',checks:[]};
 const close=async()=>{await browser?.close();browser=null;if(host?.pid){await run('taskkill.exe',['/pid',String(host.pid),'/t','/f'],process.env,30000).catch(()=>{});host=null;}};
 try{
  const nodeVersion='24.22.3',nodeName=`node-v${nodeVersion}-win-x64.zip`,base=`https://nodejs.org/dist/v${nodeVersion}/`;
  const sums=await(await fetch(base+'SHASUMS256.txt',{signal:AbortSignal.timeout(60000)})).text();
  const expected=sums.split('\n').find(line=>line.endsWith('  '+nodeName))?.split(' ')[0];assert.match(expected||'',/^[a-f0-9]{64}$/);
  const response=await fetch(base+nodeName,{signal:AbortSignal.timeout(120000)});assert.ok(response.ok);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(createHash('sha256').update(bytes).digest('hex'),expected);
  const archive=temp+'/node.zip';fs.writeFileSync(archive,bytes);await(await require('unzipper').Open.file(archive)).extract({path:temp});
  const nodeDir=path.join(temp,`node-v${nodeVersion}-win-x64`),node=path.join(nodeDir,'node.exe');
  // Synthetic host setup credential only; this QA never sends inference requests.
  const env={...process.env,DEEPSEEK_API_KEY:'isolated-online-install-qa-no-inference',DSH_HOME:home,PATH:nodeDir+path.delimiter+path.join(bootstrap,'node_modules/.bin')+path.delimiter+process.env.PATH,CI:'true'};
  delete env.PM_DESIGN_HARNESS_DATA_DIR;
  console.log('Preparing pinned pnpm test tool');
  await run(node,[path.join(nodeDir,'node_modules/npm/bin/npm-cli.js'),'install','--prefix',bootstrap,'--no-audit','--no-fund','--ignore-scripts','pnpm@10.32.1'],env);
  fs.mkdirSync(tools,{recursive:true});fs.writeFileSync(tools+'/package.json',JSON.stringify({private:true}));
  console.log('Preparing pinned DSH host with pnpm');
  await run(node,[path.join(bootstrap,'node_modules/pnpm/bin/pnpm.cjs'),'add','--dir',tools,'--ignore-scripts','--reporter','append-only','@deepseek-ai/dsh@0.2.2-rc.1'],env,480000);
  const cli=path.join(tools,'node_modules/@deepseek-ai/dsh/lib/bin.js');
  const url=`https://github.com/shuai-1123/DSH_PM-DESIGN-releases/releases/download/v${version}/pm-design-harness-${version}-win32-x64.tgz`;
  await run(node,[cli,'plugin','--profile','web','add',url],env);
  const profile=path.join(home,'profiles/web'),manifest=JSON.parse(fs.readFileSync(profile+'/package.json'));
  assert.equal(manifest.dependencies['@pm-design/harness-app'],url);
  assert.ok(manifest.dsh.profile.bundles.includes('@pm-design/harness-app'));
  let installed=fs.realpathSync(profile+'/node_modules/@pm-design/harness-app');
  assert.equal(JSON.parse(fs.readFileSync(installed+'/package.json')).version,version);
  for(const file of ['runtime/bin/node.exe','runtime/node_modules/better-sqlite3/package.json','src/index.mjs','dist/client.js'])assert.ok(fs.existsSync(installed+'/'+file),file);
  report.checks.push('Real dsh plugin --profile web add downloads public HTTPS tgz without GitHub login, source checkout, lifecycle builds or manual path selection; bundle auto-registered');
  const config=await run(node,[cli,'--profile','web','--dump-config'],env);assert.ok(config.includes('pm-design-app'));
  report.checks.push('DSH composes the installed bundle and resolves its entry from the isolated profile');
  await run(node,[cli,'--profile','online-ui','--from-default-profile','web','--dump-config'],env);
  const uiProfile=path.join(home,'profiles/online-ui');
  assert.equal(fs.existsSync(uiProfile+'/node_modules/@pm-design/harness-app'),false);
  const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
  const logPath=out+'/online-harness.log',log=fs.openSync(logPath,'w');
  host=spawn(node,[cli,'--profile','online-ui','--port',String(port),'--no-open'],{env,windowsHide:true,stdio:['ignore',log,log]});fs.closeSync(log);
  let text='',ready=false;for(let n=0;n<120;n++){if(host.exitCode!==null)throw Error('DSH boot failed: '+fs.readFileSync(logPath,'utf8').slice(-8000));text=fs.readFileSync(logPath,'utf8');if(text.includes('dsh web: http://127.0.0.1:'+port+'/')){ready=true;break;}await new Promise(r=>setTimeout(r,500));}assert.ok(ready,'DSH did not announce its listening URL');
  const token=text.match(/\?token=([^\s]+)/)?.[1];
  browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1680,height:1000}});activePage=page;
  await page.goto('http://127.0.0.1:'+port+'/'+(token?'?token='+token:''),{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/^(继续|Continue)$/}).click({timeout:10000}).catch(()=>{});await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/^(Plugins|插件)$/}).first().click({timeout:30000});
  await page.getByRole('button',{name:/^(Add plugin|添加插件)$/}).first().click();
  await page.getByRole('textbox',{name:/^(Package name or address|包名或地址)$/}).fill(url);
  await page.getByRole('button',{name:/^(Install|安装)$/}).click();
  const confirmation=page.getByRole('dialog',{name:/^(Install plugin|安装插件)$/});
  const uiPackage=uiProfile+'/node_modules/@pm-design/harness-app';
  for(let n=0;n<180&&!fs.existsSync(uiPackage+'/package.json');n++){
   if(await confirmation.isVisible()){await confirmation.getByRole('button',{name:/^(Install|安装)$/}).click();}
   await new Promise(r=>setTimeout(r,500));
  }
  assert.ok(fs.existsSync(uiPackage+'/package.json'),'DSH UI did not finish installing the URL package');
  const enable=page.getByRole('button',{name:/^(Enable now|立即启用)$/});
  await enable.waitFor({timeout:90000});await page.screenshot({path:out+'/online-url-install-complete.png',fullPage:true});
  await enable.click();
  let state;for(let n=0;n<60;n++){await page.reload({waitUntil:'domcontentloaded'});state=await page.evaluate(()=>window.__PM_DESIGN_RUNTIME__);if(state?.state==='ready')break;await new Promise(r=>setTimeout(r,500));}
  assert.equal(state?.state,'ready',JSON.stringify(state));assert.equal(state.version,version);
  installed=fs.realpathSync(uiPackage);
  report.checks.push('Fresh DSH UI profile: Plugins → Add plugin → HTTPS tgz address → Install → Enable now; no local file selection, no prior package installed');
  await page.locator('.pm-harness-launch:visible').waitFor({timeout:30000});await page.locator('.pm-harness-launch:visible').click();
  await page.frameLocator('iframe[title="PM Design"]').locator('body').waitFor({timeout:30000});
  await page.screenshot({path:out+'/online-installed-in-dsh.png',fullPage:true});
  const update=await fetch(state.updater.url+'/check',{method:'POST',headers:{Authorization:'Bearer '+state.updater.token}});assert.equal(update.status,200);assert.equal((await update.json()).status,'current');
  report.checks.push('Actual DSH Web boots the online-installed plugin; Edge opens the right design workspace, internal MCP is ready, and anonymous update check reports current');
  await close();report.passed=true;fs.writeFileSync(out+'/online-install-report.json',JSON.stringify(report,null,2));
  return{root:installed,report,cleanup:()=>{fs.rmSync(temp,{recursive:true,force:true});}};
 }catch(error){report.error=error.stack;await activePage?.screenshot({path:out+'/online-install-failure.png',fullPage:true}).catch(()=>{});if(activePage)fs.writeFileSync(out+'/online-install-page.txt',await activePage.locator('body').innerText().catch(()=>''));await close();fs.writeFileSync(out+'/online-install-report.json',JSON.stringify(report,null,2));fs.writeFileSync(out+'/online-install-commands.log',logs.join('\n'));throw error;}
}
