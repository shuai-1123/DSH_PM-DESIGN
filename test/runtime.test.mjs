import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {BusinessRuntime,childEnvironment,dataDirectory,pluginRoot} from '../src/runtime.mjs';
import {McpConnection} from '../src/mcp-client.mjs';

test('business runtime has isolated paths and does not inherit model credentials',()=>{
 const previous={...process.env};process.env.PM_DESIGN_DATA_DIR='/production/data';process.env.OPENAI_API_KEY='fixture-secret';
 try{const env=childEnvironment({dataDir:'/private/tmp/plugin-data',port:19001});assert.equal(env.PM_DESIGN_DATA_DIR,'/private/tmp/plugin-data');assert.equal(env.OPENAI_API_KEY,undefined);assert.equal(env.HOST,'127.0.0.1');assert.equal(env.PORT,'19001');assert.notEqual(dataDirectory({DSH_HOME:'/private/tmp/harness'}),'/production/data');}finally{process.env=previous;}
});

test('release runtime dependency links stay inside the plugin',()=>{
 const directory=path.join(pluginRoot,'runtime/node_modules');let links=0;
 function walk(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const name=path.join(dir,item.name);if(item.isSymbolicLink()){const real=fs.realpathSync(name);assert.ok(real.startsWith(directory+path.sep),name+' escapes runtime');links++;}else if(item.isDirectory())walk(name);}}
 walk(directory);assert.ok(links>100);
});

test('independent service supports projects, MCP imports, conflicts and disabled local AI',{timeout:60000},async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'pm-harness-integration-'));const runtime=new BusinessRuntime({dataDir:directory});const mcp=new McpConnection(runtime);
 t.after(async()=>{mcp.stop();await runtime.stop();fs.rmSync(directory,{recursive:true,force:true});});
 const url=await runtime.start();let token='';
 async function api(route,body,method=body===undefined?'GET':'POST'){
  const response=await fetch(url+route,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:response.status,body:await response.json()};
 }
 const registered=await api('/api/auth/register',{username:'19990000001',password:'fixture-password',displayName:'隔离验证账号'});assert.equal(registered.status,200,JSON.stringify(registered.body));token=registered.body.token;
 assert.equal((await api('/api/auth/local-plugin-session/activate',{})).status,200);
 assert.equal((await api('/api/xiaop/chat',{message:'never call a model'})).status,409);
 assert.equal((await api('/api/agents/settings',{defaultAgent:'deepseek'},'PUT')).status,409);
 assert.equal((await api('/api/skill-templates/test',{kind:'prd'})).status,409);
 assert.equal((await api('/api/style-templates/analyze',{})).status,409);
 await mcp.start();
 const call=async(name,args={})=>{const result=await mcp.call('tools/call',{name,arguments:args});assert.equal(result.isError,false,JSON.stringify(result));return JSON.parse(result.content[0].text);};
 assert.equal((await call('pm_design_health')).baseUrl,url);
 const created=await call('pm_design_create_project',{name:'插件独立保存验证',description:'只在临时数据库中验证，不修改正式数据。'});const project=created.project||created;const projectId=project.id;assert.ok(projectId,JSON.stringify(created));
 const read=await call('pm_design_read_project',{projectId});assert.ok(read.documents.prd);
 const documents={prd:'# 插件验证\n\n这是隔离环境中的正式 PRD 保存验证。'};const baseRevisions={prd:read.documents.prd.revision};
 const preview=await call('pm_design_preview_import',{projectId,documents,baseRevisions});assert.ok(preview.previewId,JSON.stringify(preview));
 await call('pm_design_import_documents',{projectId,documents,previewId:preview.previewId});
 const after=await call('pm_design_read_project',{projectId});assert.equal(after.documents.prd.content,documents.prd);assert.ok(after.documents.prd.revision>baseRevisions.prd);
 await assert.rejects(mcp.call('tools/call',{name:'pm_design_preview_import',arguments:{projectId,documents:{prd:'# stale'},baseRevisions}}),/版本/);
 const drawing=await api('/api/drawings',{name:'图稿版本验证',kind:'mindmap'});assert.equal(drawing.status,201);const item=drawing.body.item;
 const readDrawing=await call('pm_design_read_drawing',{drawingId:item.id});assert.equal(readDrawing.item.revision,1);
 const saved=await call('pm_design_update_drawing',{drawingId:item.id,source:item.source,revision:1});assert.equal(saved.item.revision,2);
 await assert.rejects(mcp.call('tools/call',{name:'pm_design_update_drawing',arguments:{drawingId:item.id,source:item.source,revision:1}}),/已被更新/);
 await runtime.stop();assert.equal(runtime.child,null);await assert.rejects(fetch(url+'/api/health',{signal:AbortSignal.timeout(500)}));
 const reopened=await runtime.start();assert.equal(reopened,url,'stable origin preserves browser login');
 const restored=await api(`/api/projects/${projectId}/documents/prd`);assert.equal(restored.body.document.content,documents.prd);
});
