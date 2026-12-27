import {SiteUpdater} from './github-updater.mjs';
import {createPreviewOwnership} from './preview-ownership.mjs';
import {createFocusedEditing} from './focused-edit.mjs';
import {createTaskMetrics,metricTool} from './task-metrics.mjs';
import {BusinessRuntime,pluginVersion} from './runtime.mjs';
import {McpConnection} from './mcp-client.mjs';
import {createToolQueue} from './tool-queue.mjs';
import {createPrototypeReasoning} from './prototype-reasoning.mjs';
import {recordFor} from './structure-store.mjs';
import {createStructureConfirmation,structureTool} from './structure-confirmation.mjs';
import {configureUpdateRelay} from './update-relay.mjs';
import fs from 'node:fs';
import path from 'node:path';
export const name='pm-design-app';
export const inject=['tools'];
export async function apply(ctx){
  const prototypeReasoning=createPrototypeReasoning({onDiagnostic:event=>{try{const file=path.join(runtime.dataDir,'prototype-reasoning.jsonl');if(fs.existsSync(file)&&fs.statSync(file).size>262144)fs.renameSync(file,file+'.previous');fs.appendFileSync(file,JSON.stringify({at:new Date().toISOString(),...event})+'\n',{mode:0o600});}catch{}},resolveAgent:id=>ctx.get?.('agents')?.get(id),resolveModelInfo:(agent,selection,signal)=>{const llm=agent.ctx?.get?.('llm')||ctx.get?.('llm');if(typeof llm?.resolveModelInfo!=='function')throw Error('Model capabilities unavailable');return llm.resolveModelInfo(selection.provider,selection.model,signal);}});
  ctx.on('session/event',(session,event)=>prototypeReasoning.event(session,event));
  ctx.on('agent/turn-stopping',({agent})=>prototypeReasoning.stopping(agent));
  ctx.on('dispose',()=>prototypeReasoning.dispose());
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
    const updateInfo=await updater.start();await configureUpdateRelay(runtime,updateInfo);
    Object.assign(startup,{state:'ready',url,workspacePath,updater:updateInfo});
    const {tools}=await mcp.call('tools/list',{});
    const contextFile=path.join(runtime.dataDir,'session-contexts.json');let storedContexts=[];try{storedContexts=JSON.parse(fs.readFileSync(contextFile,'utf8'));}catch{}const contexts=new Map(Array.isArray(storedContexts)?storedContexts:[]);const queue=createToolQueue();
    const metrics=createTaskMetrics(runtime.dataDir);const previewOwners=createPreviewOwnership();
    const focused=createFocusedEditing({resolveStructure:(projectId,context)=>recordFor(runtime.dataDir,JSON.parse(context.identity)[1],projectId)?.active,call:(name,args,signal)=>mcp.call('tools/call',{name,arguments:args},signal)});
    const structures=createStructureConfirmation({dataDir:runtime.dataDir,call:(name,args,signal)=>mcp.call('tools/call',{name,arguments:args},signal),resolveContext:async exec=>{const health=await mcp.call('tools/call',{name:'pm_design_health',arguments:{}},exec?.signal);if(health.isError)throw Error(health.content?.map(x=>x.text).join('\n'));const identity=JSON.parse(health.content[0].text),agentId=exec?.agent?.sessionId||exec?.agent?.session?.id||exec?.agent?.id||'unscoped',key=JSON.stringify([identity.baseUrl,identity.user?.id,identity.user?.edition,identity.workspace?.teamId,identity.workspace?.serverId]);if(contexts.has(agentId)&&contexts.get(agentId)!==key)throw Error('确认期间账号或空间已切换，请重新打开对应项目对话');return identity;},ask:async({questions,exec})=>{let service;try{service=ctx.get?.('userQuestions')||ctx.userQuestions;}catch{return undefined;}if(typeof service?.ask!=='function')return undefined;const agent=ctx.get?.('agents')?.get(exec?.agent?.id)||exec?.agent;return service.ask({questions,agent,signal:exec?.signal,...(exec?.callId?{wait:{callId:exec.callId}}:{})});}});
    ctx.on('session/event',(session,event)=>structures.event(session,event));
    const output={schema:{type:'object'},render:(_args,value)=>value.content||[{type:'text',text:JSON.stringify(value)}]};
    ctx.effect(()=>ctx.tools.register({name:structureTool.name,description:structureTool.description,parameters:structureTool.inputSchema,output,execute:(args,exec)=>structures.execute(args,exec)}));
    ctx.effect(()=>ctx.tools.register({name:'pm_design_workflow',description:'Read before PM Design work. For prototype creation or modification set purpose=prototype: this task defaults to low reasoning without changing Harness global defaults. For small existing-page edits use mode=local-edit. Use full for new generation or structural changes.',parameters:{type:'object',properties:{mode:{type:'string',enum:['local-edit','full']},purpose:{type:'string',enum:['prototype','prd','analysis']},projectId:{type:'string'}},additionalProperties:false},output,async execute(args={},exec){const reasoning=args.purpose==='prototype'||(args.mode==='local-edit'&&!args.purpose)?await prototypeReasoning.apply(exec?.agent,exec?.signal):undefined;if(args.mode==='local-edit')return {content:[{type:'text',text:fs.readFileSync(path.join(runtime.root,'skills/pm-design-workflow/references/local-edit.md'),'utf8')+(reasoning?'\n\nDSH prototype reasoning: '+JSON.stringify(reasoning):'')}]};const directory=path.join(runtime.root,'skills/pm-design-workflow');const files={};for(const file of ['SKILL.md','references/document-contracts.md','references/prototype-contract.md']){const absolute=path.join(directory,file);if(fs.existsSync(absolute))files[file]=fs.readFileSync(absolute,'utf8');}if(reasoning)files.dshPrototypeReasoning=reasoning;return {content:[{type:'text',text:JSON.stringify(files)}]};}}));
    for(const tool of [...tools,...focused.tools,metricTool])ctx.effect(()=>ctx.tools.register({name:tool.name,description:tool.description+(tool.name==='pm_design_health'?' Read pm_design_workflow before generation.':''),parameters:tool.name==='pm_design_select_skill'?{...tool.inputSchema,properties:{...tool.inputSchema.properties,projectId:{type:'string',description:'Required for prototype generation; initial creation needs confirmed structure first.'}}}:tool.inputSchema,output,async execute(args,exec){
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
        if(tool.name==='pm_design_select_skill'&&args.kind==='prototype')await structures.requireBeforeGeneration(args.projectId,identity);
        const structurePlan=tool.name==='pm_design_preview_import'?await structures.guard(args,identity):null;
        metrics.stage(activity,'executing');if(tool.name==='pm_design_import_documents')previewOwners.assert(args,{identity:key,agentId});
        result=tool.name==='pm_design_health'?health:tool.name===metricTool.name?{content:[{type:'text',text:JSON.stringify(metrics.read(agentId))}]}:focused.tools.some(t=>t.name===tool.name)?await focused.execute(tool.name,args,{identity:key,agentId,signal:exec?.signal}):await mcp.call('tools/call',{name:tool.name,arguments:args},exec?.signal);finished=performance.now();
        if(result.isError)throw new Error(result.content?.map(item=>item.text||'').join('\n')||'PM Design 工具执行失败');
        if(tool.name==='pm_design_select_skill'&&args.kind==='prototype'){const text=result.content.find(item=>item.type==='text');if(text){const selected=JSON.parse(text.text);selected.dshPrototypeReasoning=await prototypeReasoning.apply(exec?.agent,exec?.signal);text.text=JSON.stringify(selected);}}
        if(tool.name==='pm_design_read_project'){const text=result.content.find(x=>x.type==='text');if(text){const source=JSON.parse(text.text);const record=recordFor(runtime.dataDir,identity.user.id,args.projectId);source.structure={approved:record?.approved||null,active:record?.active||null};text.text=JSON.stringify(source);}}
        if(tool.name==='pm_design_preview_import'){structures.remember(JSON.parse(result.content[0].text),structurePlan);previewOwners.remember(JSON.parse(result.content.find(item=>item.type==='text').text),args,{identity:key,agentId});}
        if(tool.name==='pm_design_create_project'&&agentId!=='unscoped'){try{const created=JSON.parse(result.content.find(item=>item.type==='text').text);if(created.id)runtime.child?.send({type:'pm-design:project-created',identity:{baseUrl:identity.baseUrl,user:identity.user,workspace:identity.workspace},sessionId:agentId,projectId:created.id},()=>{});}catch{}}
        if(tool.name==='pm_design_import_documents'){try{structures.committed(args,identity);}catch{/* Documents are already saved; never turn link metadata repair into an import retry. */}}
        if(tool.name==='pm_design_import_documents'||tool.name==='pm_design_commit_candidate'){try{const saved=JSON.parse(result.content.find(item=>item.type==='text').text);runtime.child?.send({type:'pm-design:documents-saved',identity:{baseUrl:identity.baseUrl,user:identity.user,workspace:identity.workspace},saved},()=>{});}catch{/* A notification failure must never turn a successful save into a retry. */}}
        ok=true;return result;
        }finally{const end=performance.now();metrics.record({at:new Date().toISOString(),agentId,tool:tool.name,ok,queueMs:Math.round((started-queuedAt)*100)/100,identityMs:Math.round(((checked===started?end:checked)-started)*100)/100,executeMs:Math.round((checked===started?0:(finished===started?end:finished)-executed)*100)/100,totalMs:Math.round((end-queuedAt)*100)/100,inputBytes:Buffer.byteLength(JSON.stringify(args||{})),outputBytes:result?Buffer.byteLength(JSON.stringify(result)):0});}
      },{signal:exec?.signal});return operation.catch(error=>{if(!began){const elapsed=performance.now()-queuedAt;metrics.record({at:new Date().toISOString(),agentId,tool:tool.name,ok:false,phase:'queued',errorCode:'QUEUE_NOT_EXECUTED',queueMs:elapsed,identityMs:0,executeMs:0,totalMs:elapsed,inputBytes:0,outputBytes:0});}throw error;}).finally(()=>metrics.finish(activity));
    }}));
  }catch(error){await Promise.all([mcp.stop(),updater.stop(),runtime.stop()]);Object.assign(startup,{state:'failed',error:error instanceof Error?error.message:String(error)});}
}
