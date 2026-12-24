import {advanceDrawing,enqueueDrawing,type DrawTask,type DrawUnit} from '../../shared/prototypeCanvas';
/** Playback-only pacing: source HTML and saving remain independent of this queue. */
export function enqueuePreviewDrawing(tasks:DrawTask[],pageId:string,version:number,units:DrawUnit[]):DrawTask[]{
 const previous=new Map(tasks.filter(task=>task.pageId===pageId&&task.status!=='superseded').map(task=>[task.id,task]));
 const next=enqueueDrawing(tasks,pageId,version,units);
 if(next===tasks)return tasks;
 return next.map(task=>{
  if(task.pageId!==pageId||task.version!==version||task.status==='done')return task;
  const old=previous.get(task.id);
  // Playback reveals a region once per run. Later token snapshots may update
  // its HTML, but must not start another mouse stroke for that same region.
  if(old?.status==='done')return {...task,status:'done',startedAt:old.startedAt,worker:old.worker,duration:old.duration};
  // Stream snapshots must not restart an active stroke or postpone a waiting region.
  if(old&&(old.signature===task.signature||old.status==='drawing')&&['queued','drawing'].includes(old.status))return {...task,status:old.status,startedAt:old.startedAt,worker:old.worker,duration:old.duration};
  return task;
 });
}
export function advancePreviewDrawing(tasks:DrawTask[],now:number,workers=3,skip=false,finishingPages:ReadonlySet<string>=new Set()):DrawTask[]{
 const backlog=new Map<string,number>();for(const task of tasks)if(task.status==='queued')backlog.set(task.pageId,(backlog.get(task.pageId)||0)+1);
 const paced=tasks.map(task=>task.status==='queued'?{...task,
  duration:task.id==='root'?100:finishingPages.has(task.pageId)?80:(backlog.get(task.pageId)||0)>6?160:(backlog.get(task.pageId)||0)>2?360:600,
 }:task);
 return advanceDrawing(paced,now,workers,skip);
}
