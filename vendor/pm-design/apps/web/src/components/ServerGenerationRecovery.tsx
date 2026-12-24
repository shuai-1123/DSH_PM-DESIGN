import {useEffect,useState} from 'react';
import {api,generationDraftOwner} from '../api';
import {serverGenerationTasks,updateServerGenerationTask,removeServerGenerationTask,type ServerGenerationTask} from '../serverGenerationTasks';
import {isGenerationDraftActive,writeGenerationDraft,readGenerationDrafts,type GenerationDraft} from '../generationDrafts';
export function ServerGenerationRecovery(){
 const owner=generationDraftOwner(),[tasks,setTasks]=useState<ServerGenerationTask[]>([]),[error,setError]=useState('');
 useEffect(()=>{let stopped=false,running=false;const refresh=async()=>{
  if(running||!owner)return;running=true;
  try{const failures:string[]=[];const list=serverGenerationTasks(owner);for(const task of list){
   if(stopped)break;if(isGenerationDraftActive(task.id)||task.status!=='running')continue;
   try{const result=await api<{job:{status:string;sequence:number};events:Array<Record<string,any>>}>(`/api/projects/${encodeURIComponent(task.projectId)}/generate/jobs/${encodeURIComponent(task.id)}?after=${task.sequence}`);
    if(stopped)break;let draft:GenerationDraft|null=null;
    for(const event of result.events){
     if(event.type==='generation_started')task.baseRevision=Number.isInteger(event.baseRevision)?event.baseRevision:null;
     if(event.type==='logic')task.label=event.steps?.find((s:any)=>s.status==='running')?.label||task.label;
     if(event.type==='artifact'){draft={id:task.id,owner,projectId:task.projectId,kind:task.kind,content:String(event.content||''),baseRevision:task.baseRevision,updatedAt:Date.now(),status:'saving',...(event.binding?{binding:event.binding}:{})};await writeGenerationDraft(draft,task.id);}
     if(event.type==='error'){task.label=String(event.message||'生成失败');if(!draft)draft=(await readGenerationDrafts(owner)).find(d=>d.id===task.id)||null;if(draft)await writeGenerationDraft({...draft,status:'failed',error:task.label},task.id);}
     if(event.type==='saved'){await writeGenerationDraft(null,task.id);task.label=`已保存 revision ${event.revision}，刷新项目即可查看`;}
     task.sequence=Math.max(task.sequence,Number(event.sequence)||0);
    }
    // A response may contain only the first page of replay events. Finish only after consuming all.
    if(task.sequence>=result.job.sequence)task.status=result.job.status;
    task.updatedAt=Date.now();updateServerGenerationTask(task);
   }catch(e){if(!stopped){const status=(e as {status?:number}).status;if((status===404||status===403)&&Date.now()-task.updatedAt>15000){task.status='unavailable';task.label='任务不存在或已无权访问，请回到原项目核对';updateServerGenerationTask(task);}failures.push(e instanceof Error?e.message:'任务状态读取失败，将继续重试');}}
  }if(!stopped){setTasks(serverGenerationTasks(owner));setError(failures[0]||'');}}finally{running=false;}
 };void refresh();const timer=setInterval(()=>void refresh(),2000);return ()=>{stopped=true;clearInterval(timer);};},[owner]);
 if(!tasks.length)return null;
 return <aside className="panel" style={{position:'fixed',right:16,bottom:70,zIndex:11999,maxWidth:380,maxHeight:'55vh',overflow:'auto'}}><details><summary>后台生成任务（{tasks.length}）</summary>{tasks.map(t=><div key={t.id}><p>{t.kind} · {t.label}</p>{t.status==='running'?<button className="btn btn-ghost" onClick={()=>void api(`/api/projects/${encodeURIComponent(t.projectId)}/generate/jobs/${encodeURIComponent(t.id)}/cancel`,{method:'POST'}).then(()=>setError('停止请求已发送，正在等待任务结束')).catch(e=>setError(e.message))}>停止生成</button>:<button className="btn btn-ghost" onClick={()=>{removeServerGenerationTask(t.id,owner);setTasks(serverGenerationTasks(owner));}}>关闭记录</button>}</div>)}{error?<p role="status">{error}</p>:null}</details></aside>;
}
