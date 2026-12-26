import {SiteUpdater} from './github-updater.mjs';
import {createPreviewOwnership} from './preview-ownership.mjs';
import {createFocusedEditing} from './focused-edit.mjs';
import {createTaskMetrics,metricTool} from './task-metrics.mjs';
import {BusinessRuntime,pluginVersion} from './runtime.mjs';
import {McpConnection} from './mcp-client.mjs';
import {createToolQueue} from './tool-queue.mjs';
import fs from 'node:fs';
import path from 'node:path';
export const name='pm-design-app';
export const inject=['tools'];
export async function apply(ctx){
  const runtime=new BusinessRuntime();const updater=new SiteUpdater({root:runtime.root,dataDir:runtime.dataDir,version:pluginVersion});const mcp=new McpConnection(runtime);
  const startup={state:'starting',version:pluginVersion,logPath:path.join(runtime.dataDir,'service.log')};
  // Install before starting native services so a cold boot can also report failure.
  ctx.on('webserver/index-inject',table=>table.push({kind:'global',name:'__PM_DESIGN_RUNTIME__',value:{...startup}}));
  ctx.on('dispose',async()=>{await Promise.all([mcp.stop(),runtime.stop(),updater.stop()]);});
  try{
    const url=await runtime.start();await mcp.start();
    const workspacePath=path.join(runtime.dataDir,'agent-workspace');fs.mkdirSync(workspacePath,{recursive:true});
    // The structured boot table is shared by Web HTML and the Desktop carrier.
    // Avoid requiring a Web-profile-only HTTP service or fetching relative file:// URLs.
    Object.assign(startup,{state:'ready',url,workspacePath,updater:await updater.start()});
    const {tools}=await mcp.call('tools/list',{});
    const contextFile=path.join(runtime.dataDir,'session-contexts.json');let storedContexts=[];try{storedContexts=JSON.parse(fs.readFileSync(contextFile,'utf8'));}catch{}const contexts=new Map(Array.isArray(storedContexts)?storedContexts:[]);const queue=createToolQueue();
    const metrics=createTaskMetrics(runtime.dataDir);const previewOwners=createPreviewOwnership();
    const focused=createFocusedEditing({call:(name,args,signal)=>mcp.call('tools/call',{name,arguments:args},signal)});
    const output={schema:{type:'object'},render:(_args,value)=>value.content||[{type:'text',text:JSON.stringify(value)}]};
    ctx.effect(()=>ctx.tools.register({name:'pm_design_workflow',description:'Read this workflow before PM Design work. For small changes to EXISTING saved pages such as adding a field, use mode=local-edit to get the compact patch workflow. Use full for new generation or structural changes.',parameters:{type:'object',properties:{mode:{type:'string',enum:['local-edit','full']}},additionalProperties:false},output,async execute(args={}){if(args.mode==='local-edit')return {content:[{type:'text',text:fs.readFileSync(path.join(runtime.root,'skills/pm-design-workflow/references/local-edit.md'),'utf8')}]};const directory=path.join(runtime.root,'skills/pm-design-workflow');const files={};for(const file of ['SKILL.md','references/document-contracts.md','references/prototype-contract.md']){const absolute=path.join(directory,file);if(fs.existsSync(absolute))files[file]=fs.readFileSync(absolute,'utf8');}return {content:[{type:'text',text:JSON.stringify(files)}]};}}));
    for(const tool of [...tools,...focused.tools,metricTool])ctx.effect(()=>ctx.tools.register({name:tool.name,description:tool.description+(tool.name==='pm_design_health'?' Read pm_design_workflow before generation.':''),parameters:tool.inputSchema,output,async execute(args,exec){
      const queuedAt=performance.now();const agentId=exec?.agent?.sessionId||exec?.agent?.session?.id||exec?.agent?.id||'unscoped';
      if(tool.name===metricTool.name)return {content:[{type:'text',text:JSON.stringify(metrics.read(agentId))}]};
      const activity=metrics.begin({agentId,tool:tool.name});let began=false;
      const operation=queue.run(async()=>{
        began=true;const started=performance.now();let checked=started,executed=started,finished=started,ok=false,result;
        try{
        metrics.stage(activity,'connecting');exec?.signal?.throwIfAborted();await mcp.start();
        metrics.stage(activity,'identity-check');
        const health=await mcp.call('tools/call',{name:'pm_design_health',arguments:{}},exec?.signal);
        if(health.isError)throw new Error(health.content?.map(item=>item.text||'').join('\n'));
        const identity=JSON.parse(health.content.find(item=>item.type==='text').text);
        identity.dshPlugin={id:'@pm-design/harness-app',version:pluginVersion,managedService:true};health.content.find(item=>item.type==='text').text=JSON.stringify(identity,null,2);
        const key=JSON.stringify([identity.baseUrl,identity.user?.id,identity.user?.edition,identity.workspace?.teamId,identity.workspace?.serverId]);
        if(contexts.has(agentId)&&contexts.get(agentId)!==key)throw new Error('PM Design 当前账号或团队已切换。请从新空间打开新的 Harness 项目对话后重试。');
        if(contexts.get(agentId)!==key){contexts.set(agentId,key);const contextTemporary=contextFile+'.tmp';fs.writeFileSync(contextTemporary,JSON.stringify([...contexts]),{mode:0o600});fs.renameSync(contextTemporary,contextFile);}checked=performance.now();executed=checked;
        metrics.stage(activity,'executing');if(tool.name==='pm_design_import_documents')previewOwners.assert(args,{identity:key,agentId});
        result=tool.name==='pm_design_health'?health:tool.name===metricTool.name?{content:[{type:'text',text:JSON.stringify(metrics.read(agentId))}]}:focused.tools.some(t=>t.name===tool.name)?await focused.execute(tool.name,args,{identity:key,agentId,signal:exec?.signal}):await mcp.call('tools/call',{name:tool.name,arguments:args},exec?.signal);finished=performance.now();
        if(result.isError)throw new Error(result.content?.map(item=>item.text||'').join('\n')||'PM Design 工具执行失败');
        if(tool.name==='pm_design_preview_import'){previewOwners.remember(JSON.parse(result.content.find(item=>item.type==='text').text),args,{identity:key,agentId});}
        if(tool.name==='pm_design_create_project'&&agentId!=='unscoped'){try{const created=JSON.parse(result.content.find(item=>item.type==='text').text);if(created.id)runtime.child?.send({type:'pm-design:project-created',identity:{baseUrl:identity.baseUrl,user:identity.user,workspace:identity.workspace},sessionId:agentId,projectId:created.id},()=>{});}catch{}}
        if(tool.name==='pm_design_import_documents'||tool.name==='pm_design_commit_candidate'){try{const saved=JSON.parse(result.content.find(item=>item.type==='text').text);runtime.child?.send({type:'pm-design:documents-saved',identity:{baseUrl:identity.baseUrl,user:identity.user,workspace:identity.workspace},saved},()=>{});}catch{/* A notification failure must never turn a successful save into a retry. */}}
        ok=true;return result;
        }finally{const end=performance.now();metrics.record({at:new Date().toISOString(),agentId,tool:tool.name,ok,queueMs:Math.round((started-queuedAt)*100)/100,identityMs:Math.round(((checked===started?end:checked)-started)*100)/100,executeMs:Math.round((checked===started?0:(finished===started?end:finished)-executed)*100)/100,totalMs:Math.round((end-queuedAt)*100)/100,inputBytes:Buffer.byteLength(JSON.stringify(args||{})),outputBytes:result?Buffer.byteLength(JSON.stringify(result)):0});}
      },{signal:exec?.signal});return operation.catch(error=>{if(!began){const elapsed=performance.now()-queuedAt;metrics.record({at:new Date().toISOString(),agentId,tool:tool.name,ok:false,phase:'queued',errorCode:'QUEUE_NOT_EXECUTED',queueMs:elapsed,identityMs:0,executeMs:0,totalMs:elapsed,inputBytes:0,outputBytes:0});}throw error;}).finally(()=>metrics.finish(activity));
    }}));
  }catch(error){await Promise.all([mcp.stop(),updater.stop(),runtime.stop()]);Object.assign(startup,{state:'failed',error:error instanceof Error?error.message:String(error)});}
}
