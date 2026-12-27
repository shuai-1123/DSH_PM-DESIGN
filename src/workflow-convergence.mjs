import {createHash} from 'node:crypto';

const familyOf=name=>name==='pm_design_preview_patch'?'patch':name==='pm_design_preview_import'?'preview':/^pm_design_(import_documents|commit_candidate)$/.test(name)?'commit':null;
const categoryOf=error=>{
 const text=String(error?.message||error);
 if(/超时|尚未确认|连接已关闭|工具已停止/.test(text))return 'uncertain';
 if(/版本|revision|conflict/i.test(text))return 'revision';
 if(/匹配|重叠|补丁|范围外/.test(text))return 'patch-match';
 if(/确认|页面|关联|scope|surface|section/i.test(text))return 'structure';
 return 'validation';
};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

// A task-local brake, not an automatic retry loop. Reads and fresh human turns
// remain available. No document source or credentials are written to diagnostics.
export function createWorkflowConvergence({maxSessions=128,maxFailures=2}={}){
 const sessions=new Map();
 const state=id=>{if(!sessions.has(id)){while(sessions.size>=maxSessions)sessions.delete(sessions.keys().next().value);sessions.set(id,{failures:new Map(),receipts:new Map(),targets:new Map()});}return sessions.get(id);};
 return {
  event(session,event){if(!session?.id)return;if(event.type==='turn/start'||event.type==='turn/end'||event.type==='user/message'&&event.data?.source?.kind==='user')sessions.delete(session.id);},
  begin({agentId,identity,tool,args={}}){
   const family=familyOf(tool);if(!family||agentId==='unscoped')return null;
   const current=state(agentId),target=args.projectId||current.targets.get(args.snapshotId||args.candidateId)||'current-target',key=JSON.stringify([identity,target,family]);
   const failures=[...current.failures].find(([failureKey,value])=>{const [owner,project]=JSON.parse(failureKey);return owner===identity&&project===target&&value.blocked;})?.[1];
   if(failures?.blocked){const error=Error(`已停止重复尝试：${family} 已达到重复失败上限（${failures.category}）。不要重复分析需求、改写整份文件或绕过预检。请向用户说明失败原因和尚未保存的状态，等待明确的新指令；本次拦截未执行新写入；如果上次超时，必须读回核对实际保存结果。`);error.code='WORKFLOW_REPEATED_FAILURE';throw error;}
   const receiptKey=family==='commit'?hash([identity,tool,args]):null;
   return {current,key,family,target,identity,receiptKey,...(receiptKey&&current.receipts.has(receiptKey)?{cached:structuredClone(current.receipts.get(receiptKey))}:{})};
  },
  success(ticket,result){
   if(!ticket)return;
   ticket.current.failures.delete(ticket.key);
   if(ticket.receiptKey){while(ticket.current.receipts.size>=16)ticket.current.receipts.delete(ticket.current.receipts.keys().next().value);ticket.current.receipts.set(ticket.receiptKey,structuredClone(result));}
  },
  remember({agentId,identity,tool,args={},result}){
   if(!['pm_design_read_scope','pm_design_preview_patch'].includes(tool))return;
   let value;try{value=JSON.parse(result.content.find(x=>x.type==='text').text);}catch{return;}
   const current=state(agentId),target=args.projectId||current.targets.get(args.snapshotId);
   for(const id of [value.snapshotId,value.candidateId])if(id&&target){while(current.targets.size>=32)current.targets.delete(current.targets.keys().next().value);current.targets.set(id,target);}
  },
  failure(ticket,error){
   if(!ticket||error?.code==='WORKFLOW_REPEATED_FAILURE'||error?.name==='AbortError')return;
   const category=categoryOf(error),previous=ticket.current.failures.get(ticket.key),count=previous?.category===category?previous.count+1:1,total=(previous?.total||0)+1;
   ticket.current.failures.set(ticket.key,{category,count,total,blocked:count>=maxFailures||total>=3||category==='uncertain'});
   if(count>=maxFailures||total>=3||category==='uncertain')error.message+='；本任务已停止此路径的重复尝试。请报告具体阻塞和保存状态，等待用户处理，不要改用整份重写或其他写入工具绕过。';
  },
  dispose(){sessions.clear();}
 };
}
