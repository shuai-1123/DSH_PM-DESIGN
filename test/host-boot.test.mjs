import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {apply} from '../src/index.mjs';

test('registered workflow changes only prototype tasks, preserves PRD/analysis and restores at the stopping hook',{timeout:60000},async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pm-dsh-reasoning-host-')),previous=process.env.PM_DESIGN_HARNESS_DATA_DIR;process.env.PM_DESIGN_HARNESS_DATA_DIR=directory;
 const events=new Map(),tools=new Map();let selection={provider:'deepseek-official',model:'deepseek-flash',reasoningEffort:'high'},writes=0;
 const agent={id:'prototype-session',session:{id:'prototype-session'},model:{current:()=>({...selection}),select:value=>{selection={...value};writes++;}}};
 const ctx={get:name=>name==='llm'?{resolveModelInfo:async()=>({reasoning:{efforts:[{id:'low'},{id:'high'}]}})}:name==='agents'?{get:id=>id===agent.id?agent:undefined}:undefined,on:(name,fn)=>{if(!events.has(name))events.set(name,[]);events.get(name).push(fn);},effect:fn=>fn(),tools:{register:tool=>{tools.set(tool.name,tool);return()=>{};}}};
 const emit=async(name,...args)=>{for(const fn of events.get(name)||[])await fn(...args);};
 try{await apply(ctx);await emit('session/event',agent.session,{type:'turn/start',data:{turn:1}});const workflow=tools.get('pm_design_workflow');for(const purpose of ['prd','analysis'])await workflow.execute({mode:'full',purpose},{agent});assert.equal(writes,0);const result=await workflow.execute({mode:'full',purpose:'prototype'},{agent});assert.equal(JSON.parse(result.content[0].text).dshPrototypeReasoning.status,'low');assert.equal(selection.reasoningEffort,'low');await emit('agent/turn-stopping',{agent});assert.equal(selection.reasoningEffort,'high');await emit('session/event',agent.session,{type:'turn/end',data:{turn:1}});assert.equal(writes,2);}
 finally{await emit('dispose');if(previous===undefined)delete process.env.PM_DESIGN_HARNESS_DATA_DIR;else process.env.PM_DESIGN_HARNESS_DATA_DIR=previous;fs.rmSync(directory,{recursive:true,force:true});}
});

test('DSH plugin boots without a Web-profile HTTP service and publishes desktop boot data',{timeout:60000},async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pm-dsh-host-'));const previous=process.env.DSH_HOME;process.env.DSH_HOME=directory;
 const events=new Map(),tools=new Map();
 const ctx={on:(name,listener)=>events.set(name,listener),effect:callback=>callback(),tools:{register:definition=>{tools.set(definition.name,definition);return()=>tools.delete(definition.name);}}};
 try{
  await apply(ctx);const injections=[];events.get('webserver/index-inject')(injections);
  const row=injections.find(item=>item.name==='__PM_DESIGN_RUNTIME__');assert.ok(row);assert.equal(row.kind,'global');assert.ok(row.value.workspacePath.startsWith(directory));
  const relay=row.value.url+'/api/harness-updates/status';assert.equal((await fetch(relay,{method:'POST'})).status,401);const relayStatus=await fetch(relay,{method:'POST',headers:{Authorization:'Bearer '+row.value.updater.token}});assert.equal(relayStatus.status,200);assert.equal(await relayStatus.json(),null);
  const health=await(await fetch(row.value.url+'/api/health')).json();assert.equal(health.ok,true);assert.ok(tools.has('pm_design_import_documents'));assert.ok(tools.has('pm_design_workflow'));
  const account=await(await fetch(row.value.url+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'19990000003',password:'fixture-password',displayName:'原生工具验证'})})).json();assert.ok(account.token);
  await fetch(row.value.url+'/api/auth/local-plugin-session/activate',{method:'POST',headers:{Authorization:'Bearer '+account.token,'Content-Type':'application/json'},body:'{}'});
  const exposed=await tools.get('pm_design_health').execute({}, {agent:{sessionId:'fixture-session'}});const identity=JSON.parse(exposed.content[0].text);assert.equal(identity.dshPlugin.managedService,true);assert.equal(identity.dshPlugin.version,'0.1.23');assert.equal(identity.baseUrl,row.value.url);
  const remote=await fetch(row.value.url+'/api/auth/local-plugin-session/activate',{method:'POST',headers:{Authorization:'Bearer '+account.token,'Content-Type':'application/json'},body:JSON.stringify({dataBaseUrl:'https://work.pmhub.fun'})});assert.equal(remote.status,409);assert.equal((await remote.json()).code,'HARNESS_LOCAL_STORAGE_ONLY');
  const bridged=await fetch(row.value.url+'/api/projects',{headers:{Authorization:'Bearer '+account.token,'X-PM-Cloud-Data-Base':'https://work.pmhub.fun'}});assert.equal(bridged.status,409);

  const call=async(name,args)=>{const result=await tools.get(name).execute(args,{agent:{sessionId:'fixture-session'}});return JSON.parse(result.content[0].text);};
  const created=await call('pm_design_create_project',{name:'自动刷新验证',description:'临时测试'});const projectId=created.id||created.project?.id;assert.ok(projectId);
  const creation=async(sessionId,token=account.token)=>fetch(row.value.url+'/api/auth/local-plugin-session/created?sessionId='+sessionId,{headers:token?{Authorization:'Bearer '+token}:{}});
  let event;for(let i=0;i<20;i++){event=await(await creation('fixture-session')).json();if(event.created)break;await new Promise(resolve=>setTimeout(resolve,10));}assert.equal(event.created.projectId,projectId);assert.equal((await(await creation('another-session')).json()).created,null);assert.equal((await creation('fixture-session','')).status,401);
  const previewWindow=await fetch(row.value.url+'/api/auth/local-plugin-session/preview/'+projectId,{method:'POST',headers:{Authorization:'Bearer '+account.token,'Content-Type':'application/json'},body:'{}'});assert.equal(previewWindow.status,200);const ticket=await previewWindow.json();assert.match(ticket.ticket,/^[A-Za-z0-9_-]{43}$/);assert.equal(ticket.token,undefined);
  const redeem=()=>fetch(row.value.url+'/api/auth/local-plugin-session/preview-redeem',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket:ticket.ticket})});const redeemed=await redeem();assert.equal(redeemed.status,200);assert.equal((await redeemed.json()).projectId,projectId);assert.equal((await redeem()).status,401,'preview handoff must be one-use');assert.equal((await fetch(row.value.url+'/api/auth/local-plugin-session/preview/'+projectId,{method:'POST'})).status,401);
  const updates=async(id=projectId)=>{const response=await fetch(row.value.url+'/api/auth/local-plugin-session/updates?projectId='+id,{headers:{Authorization:'Bearer '+account.token}});assert.equal(response.status,200);return response.json();};
  assert.equal((await updates()).update,null);
  const read=await call('pm_design_read_project',{projectId});const documents={prd:'# 自动刷新\n\n## 订单列表\n回填完成后自动显示。'};
  const preview=await call('pm_design_preview_import',{projectId,documents,baseRevisions:{prd:read.documents.prd.revision}});assert.equal((await updates()).update,null,'preview must not trigger refresh');
  await call('pm_design_import_documents',{projectId,documents,previewId:preview.previewId});let update;for(let tries=0;tries<20;tries++){update=(await updates()).update;if(update)break;await new Promise(resolve=>setTimeout(resolve,10));}assert.equal(update.revisions.prd,2);assert.equal((await updates('different-project')).update,null);
  assert.equal((await fetch(row.value.url+'/api/auth/local-plugin-session/updates?projectId='+projectId)).status,401);
  const versionUrl=row.value.url+'/api/projects/'+projectId+'/harness-document-versions';const versions=await fetch(versionUrl,{headers:{Authorization:'Bearer '+account.token}});assert.equal(versions.status,200);assert.equal(versions.headers.get('cache-control'),'no-store');const metadata=await versions.json();assert.equal(metadata.revisions.prd,2);assert.equal(typeof metadata.bindingRevision,'number');assert.equal(metadata.documents,undefined);assert.equal((await fetch(versionUrl)).status,401);const stranger=await(await fetch(row.value.url+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'19990000013',password:'fixture-password',displayName:'无项目权限'})})).json();assert.equal((await fetch(versionUrl,{headers:{Authorization:'Bearer '+stranger.token}})).status,403);



 }finally{await events.get('dispose')?.();if(previous===undefined)delete process.env.DSH_HOME;else process.env.DSH_HOME=previous;fs.rmSync(directory,{recursive:true,force:true});}
});
test('native startup failure remains visible to the DSH client instead of losing boot metadata',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pm-dsh-failed-start-'));const previous=process.env.PM_DESIGN_HARNESS_DATA_DIR;process.env.PM_DESIGN_HARNESS_DATA_DIR=directory;
 fs.writeFileSync(path.join(directory,'runtime.lock'),JSON.stringify({pid:process.pid}));const events=new Map();
 try{await apply({on:(name,listener)=>events.set(name,listener),effect:callback=>callback(),tools:{register(){throw new Error('Tools must not register after native startup failure');}}});const rows=[];events.get('webserver/index-inject')(rows);assert.equal(rows[0].value.state,'failed');assert.match(rows[0].value.error,/另一个 Harness/);assert.equal(rows[0].value.version,'0.1.23');}
 finally{await events.get('dispose')?.();if(previous===undefined)delete process.env.PM_DESIGN_HARNESS_DATA_DIR;else process.env.PM_DESIGN_HARNESS_DATA_DIR=previous;fs.rmSync(directory,{recursive:true,force:true});}
});
