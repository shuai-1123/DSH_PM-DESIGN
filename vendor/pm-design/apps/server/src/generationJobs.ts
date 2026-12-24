import type Database from 'better-sqlite3';
import type {Router} from 'express';
import {getDb} from './db.js';
import {requireProjectRole} from './auth.js';
export type JobScope={owner:string;project:string;workspace:string};
const controllers=new Map<string,AbortController>();
export class GenerationJobs {
 constructor(private db:Database.Database){db.exec(`CREATE TABLE IF NOT EXISTS generation_jobs(id TEXT PRIMARY KEY,owner TEXT NOT NULL,project TEXT NOT NULL,workspace TEXT NOT NULL,kind TEXT NOT NULL,status TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,sequence INTEGER NOT NULL DEFAULT 0);CREATE TABLE IF NOT EXISTS generation_job_events(job_id TEXT NOT NULL,sequence INTEGER NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(job_id,sequence));`);}
 create(id:string,scope:JobScope,kind:string,controller:AbortController){this.db.prepare('INSERT INTO generation_jobs VALUES(?,?,?,?,?,?,?,?,0)').run(id,scope.owner,scope.project,scope.workspace,kind,'running',Date.now(),Date.now());controllers.set(id,controller);}
 get(id:string,scope:JobScope){return this.db.prepare('SELECT id,kind,status,sequence,created_at AS createdAt,updated_at AS updatedAt FROM generation_jobs WHERE id=? AND owner=? AND project=? AND workspace=?').get(id,scope.owner,scope.project,scope.workspace) as {id:string;kind:string;status:string;sequence:number;createdAt:number;updatedAt:number}|undefined;}
 append(id:string,event:Record<string,unknown>){
  if(event.type==='delta')return event;
  return this.db.transaction(()=>{const row=this.db.prepare('SELECT sequence,status FROM generation_jobs WHERE id=?').get(id) as {sequence:number;status:string}|undefined;if(!row)return event;
   const sequence=row.sequence+1,payload={...event,jobId:id,sequence};
   if(event.type==='artifact')this.db.prepare("DELETE FROM generation_job_events WHERE job_id=? AND json_extract(payload,'$.type')='artifact'").run(id);
   this.db.prepare('INSERT INTO generation_job_events VALUES(?,?,?)').run(id,sequence,JSON.stringify(payload));
   const status=event.type==='saved'?'succeeded':event.type==='error'?(controllers.get(id)?.signal.aborted?'cancelled':'failed'):row.status;
   this.db.prepare('UPDATE generation_jobs SET sequence=?,status=?,updated_at=? WHERE id=?').run(sequence,status,Date.now(),id);
   return payload;
  })();
 }
 events(id:string,after=0){return (this.db.prepare('SELECT payload FROM generation_job_events WHERE job_id=? AND sequence>? ORDER BY sequence LIMIT 100').all(id,after) as {payload:string}[]).map(r=>JSON.parse(r.payload));}
 finish(id:string){const row=this.db.prepare('SELECT status FROM generation_jobs WHERE id=?').get(id) as {status:string}|undefined;if(row?.status==='running')this.append(id,{type:'error',message:'任务结束但未收到保存确认，请检查草稿后重试'});controllers.delete(id);}
 recover(id:string){const row=this.db.prepare('SELECT status FROM generation_jobs WHERE id=?').get(id) as {status:string}|undefined;if(row?.status==='running'&&!controllers.has(id))this.append(id,{type:'error',code:'GENERATION_INTERRUPTED',message:'服务已重启，任务中断；已生成的草稿和页面检查点仍保留，请核对后重试'});}
 cancel(id:string){const row=this.db.prepare('SELECT status FROM generation_jobs WHERE id=?').get(id) as {status:string}|undefined;if(row?.status!=='running')return false;const controller=controllers.get(id);if(!controller){this.recover(id);return false;}controller.abort(new DOMException('用户取消生成','AbortError'));return true;}
}
export function generationJobScope(req:any):JobScope{return {owner:req.user.id,project:req.params.projectId,workspace:req.cloudDataBase||'local'};}
export function registerGenerationJobRoutes(router:Router){
 router.get('/jobs/:jobId',requireProjectRole('owner','editor'),(req,res)=>{const jobs=new GenerationJobs(getDb()),scope=generationJobScope(req);if(!jobs.get(req.params.jobId,scope))return res.status(404).json({error:'任务不存在'});jobs.recover(req.params.jobId);const after=Math.max(0,Number(req.query.after)||0);res.setHeader('Cache-Control','no-store');return res.json({job:jobs.get(req.params.jobId,scope),events:jobs.events(req.params.jobId,after)});});
 router.post('/jobs/:jobId/cancel',requireProjectRole('owner','editor'),(req,res)=>{const jobs=new GenerationJobs(getDb());if(!jobs.get(req.params.jobId,generationJobScope(req)))return res.status(404).json({error:'任务不存在'});return res.json({cancelled:jobs.cancel(req.params.jobId)});});
}
