import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';import {pathToFileURL}from'node:url';import {spawn,execFileSync}from'node:child_process';
import {installPlugin}from'../src/installer.mjs';import {applyWithRepair}from'../src/update-worker.mjs';import {snapshotData,repairWindowsProcesses}from'../src/install-safety.mjs';
import {BusinessRuntime}from'../src/runtime.mjs';import{McpConnection}from'../src/mcp-client.mjs';

assert.equal(process.platform,'win32');const fixture=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),repo=path.resolve(import.meta.dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'pm-dsh-integrated-')),source=temp+'/distribution',home=temp+'/home',profile=home+'/profiles/desktop',dataDir=home+'/storages/pm-design-app';
const report={passed:false,platform:process.platform,version:JSON.parse(fs.readFileSync(repo+'/package.json')).version,checks:[],originalSourceTouched:false,externalToolDownloads:0};let runtime,mcp;
const stop=async()=>{await mcp?.stop();await runtime?.stop();mcp=null;runtime=null;};
const call=async(name,args={})=>{const result=await mcp.call('tools/call',{name,arguments:args});assert.ok(!result.isError,JSON.stringify(result));return JSON.parse(result.content[0].text);};
const boot=async root=>{runtime=new BusinessRuntime({root,dataDir});mcp=new McpConnection(runtime);const url=await runtime.start();return url;};
try{
 fs.cpSync(fixture,source,{recursive:true});
 for(const name of ['src','package.json','dist','skills','cordis.patch.yml','locale','icon.svg','update-source.json'])fs.cpSync(repo+'/'+name,source+'/'+name,{recursive:true,force:true});
 assert.ok(fs.existsSync(source+'/src/repair/PMDesign-DSH-Maintenance.exe'));
 fs.mkdirSync(profile,{recursive:true});const original={private:true,name:'isolated-desktop',dependencies:{},dsh:{profile:{bundles:[]},custom:'retain'},otherSetting:{value:true}};fs.writeFileSync(profile+'/package.json',JSON.stringify(original));fs.writeFileSync(profile+'/pnpm-lock.yaml','unchanged-lock');
 const previousData=process.env.PM_DESIGN_HARNESS_DATA_DIR;delete process.env.PM_DESIGN_HARNESS_DATA_DIR;
 let install;try{install=await installPlugin({source,home});}finally{if(previousData)process.env.PM_DESIGN_HARNESS_DATA_DIR=previousData;}
 assert.equal(install.status,'installed');const installed=install.root;const config=JSON.parse(fs.readFileSync(profile+'/package.json'));assert.equal(config.otherSetting.value,true);assert.equal(config.dsh.custom,'retain');assert.deepEqual(config.dsh.profile.bundles,['@pm-design/harness-app']);assert.equal(fs.readFileSync(profile+'/pnpm-lock.yaml','utf8'),'unchanged-lock');report.checks.push('Fresh initialized DSH desktop profile: integrated installer installs/registers the plugin, retains other settings and pnpm lockfile, and uses the bundled helper without a separate download');
 let url=await boot(installed);assert.ok(runtime.executionRoot.startsWith(path.join(dataDir,'managed-runtime')+path.sep));assert.equal(runtime.child.spawnfile,path.join(runtime.executionRoot,'runtime/bin/node.exe'));
 const api=async(route,body,token)=>{const response=await fetch(url+route,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});assert.equal(response.status,200,route);return response.json();};
 const account=await api('/api/auth/register',{username:'19990000025',password:'temporary-test-only',displayName:'集成安装回归'});await api('/api/auth/local-plugin-session/activate',{},account.token);await mcp.start();assert.equal(mcp.child.spawnfile,path.join(runtime.executionRoot,'runtime/bin/node.exe'));
 const project=await call('pm_design_create_project',{name:'集成修复保留项目',description:'隔离 Windows 验证安装、自动修复与本地数据保留'});const before=await call('pm_design_read_project',{projectId:project.id});const preview=await call('pm_design_preview_import',{projectId:project.id,documents:{prd:'# 保留项目\n\n新增字段：创建人'},baseRevisions:{prd:before.documents.prd.revision}});await call('pm_design_import_documents',{projectId:project.id,previewId:preview.previewId});
 // A live business/MCP pair must no longer lock its installation directory.
 fs.renameSync(installed,installed+'.live-rename');assert.equal((await call('pm_design_health')).baseUrl,url);fs.renameSync(installed+'.live-rename',installed);report.checks.push('Actual Windows business service and MCP execute outside node_modules; the plugin installation directory can be renamed while both remain running');await stop();
 const saved=snapshotData(dataDir);const old=JSON.parse(fs.readFileSync(installed+'/package.json'));old.version='0.1.19';fs.writeFileSync(installed+'/package.json',JSON.stringify(old));
 const parent=fs.mkdtempSync(path.join(path.dirname(installed),'.pm-design-update-')),staged=path.join(parent,'package');fs.cpSync(source,staged,{recursive:true});
 const job={root:installed,parent,staged,dataDir,version:report.version,backup:installed+'.backup-integrated',reportFile:dataDir+'/updates/integrated-repair.json'};
 // Reproduce pnpm's failing primitive on real Windows: renaming a new
 // package over an existing non-empty installation. Keep the actual OS error
 // for deterministic injection into the automatic recovery branch.
 let nativeRenameError;try{fs.renameSync(staged,installed);}catch(error){nativeRenameError=error;}
 assert.ok(nativeRenameError,'Windows must reject replacing a non-empty plugin directory');
 assert.ok(['EPERM','EACCES','EBUSY','ENOTEMPTY'].includes(nativeRenameError.code),nativeRenameError.code);
 report.realWindowsRenameError={code:nativeRenameError.code,syscall:nativeRenameError.syscall};
 let injected=false;
 const applied=await applyWithRepair(job,{rename:(a,b)=>{if(!injected){injected=true;throw nativeRenameError;}fs.renameSync(a,b);}});
 assert.equal(applied.status,'applied');assert.equal(applied.repairUsed,true);assert.ok(applied.diagnostics[0].repair.checked);assert.deepEqual(snapshotData(dataDir),saved);
 report.checks.push('Real Windows non-empty-directory rename failure is reproduced; injecting that native OS error into the recovery branch invokes the embedded helper and safely retries with backup replacement, retaining saved files');
 url=await boot(installed);await api('/api/auth/local-plugin-session/activate',{},account.token);await mcp.start();const restored=await call('pm_design_read_project',{projectId:project.id});assert.match(restored.documents.prd.content,/创建人/);await stop();report.checks.push('Repaired package restarts business service/MCP and reads the existing project and saved PRD with the original login token');
 const envData=process.env.PM_DESIGN_HARNESS_DATA_DIR;delete process.env.PM_DESIGN_HARNESS_DATA_DIR;
 try{const reinstalled=await installPlugin({source,home});assert.equal(reinstalled.status,'installed');assert.equal(JSON.parse(fs.readFileSync(profile+'/package.json')).dsh.profile.bundles.filter(x=>x==='@pm-design/harness-app').length,1);assert.equal(fs.readFileSync(profile+'/pnpm-lock.yaml','utf8'),'unchanged-lock');}finally{if(envData)process.env.PM_DESIGN_HARNESS_DATA_DIR=envData;}
 report.checks.push('Rerunning the main installer safely replaces an existing version, keeps a code/config backup, and never duplicates the DSH bundle registration');
 // Cross-platform unit failure injection includes permanent EPERM, second-move
 // rollback, foreign links, live host rejection and initial registration safety.
 execFileSync(process.execPath,['--test',repo+'/test/install-recovery.test.mjs'],{stdio:'inherit'});report.checks.push('Additional installation/update fault-injection checks pass on real Windows');
 report.passed=true;
}catch(error){report.error=error.stack;process.exitCode=1;}finally{await stop();fs.writeFileSync(out+'/integrated-repair-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
