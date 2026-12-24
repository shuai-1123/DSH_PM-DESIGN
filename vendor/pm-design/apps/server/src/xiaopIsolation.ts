import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import type {Request,RequestHandler} from 'express';
import {AGENT_GENERATION_TIMEOUT_MS} from './generationTimeout.js';
import {DATA_DIR} from './config.js';

export class XiaopIsolationStore {
 readonly db:Database.Database;
 constructor(file:string){
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  this.db=new Database(file);fs.chmodSync(file,0o600);
  this.db.pragma('journal_mode = WAL');this.db.pragma('busy_timeout = 5000');
  this.db.exec(`CREATE TABLE IF NOT EXISTS conversations(id TEXT PRIMARY KEY,owner TEXT NOT NULL,client_id TEXT NOT NULL,deleted INTEGER NOT NULL DEFAULT 0,UNIQUE(owner,client_id));
   CREATE TABLE IF NOT EXISTS runs(owner TEXT NOT NULL,id TEXT NOT NULL,conversation TEXT NOT NULL,fingerprint TEXT NOT NULL,state TEXT NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(owner,id));
   CREATE TABLE IF NOT EXISTS stream_runs(owner TEXT NOT NULL,run TEXT NOT NULL,conversation TEXT NOT NULL,metadata TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(owner,run));
   CREATE TABLE IF NOT EXISTS stream_events(sequence INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT NOT NULL,run TEXT NOT NULL,event TEXT NOT NULL);
   CREATE INDEX IF NOT EXISTS stream_events_run ON stream_events(owner,run,sequence);
   CREATE TABLE IF NOT EXISTS writes(owner TEXT NOT NULL,run TEXT NOT NULL,key TEXT NOT NULL,state TEXT NOT NULL,result TEXT,PRIMARY KEY(owner,run,key));`);
  if(!(this.db.pragma('table_info(runs)') as {name:string}[]).some(c=>c.name==='worker_pid'))this.db.exec('ALTER TABLE runs ADD COLUMN worker_pid INTEGER');
  this.db.transaction(()=>{const cutoff=Date.now()-7*86400000;this.db.prepare('DELETE FROM stream_events WHERE (owner,run) IN (SELECT owner,id FROM runs WHERE expires<?)').run(cutoff);this.db.prepare('DELETE FROM stream_runs WHERE (owner,run) IN (SELECT owner,id FROM runs WHERE expires<?)').run(cutoff);this.db.prepare('DELETE FROM writes WHERE (owner,run) IN (SELECT owner,id FROM runs WHERE expires<?)').run(cutoff);this.db.prepare('DELETE FROM runs WHERE expires<?').run(cutoff);})();
 }
 register(owner:string,clientId:string){
  this.db.prepare('INSERT OR IGNORE INTO conversations(id,owner,client_id) VALUES(?,?,?)').run(randomUUID(),owner,identifier(clientId));
  const row=this.db.prepare('SELECT id,deleted FROM conversations WHERE owner=? AND client_id=?').get(owner,clientId) as any;
  if(row.deleted)throw new Error('会话已删除，请新建对话');return row.id as string;
 }
 assertOwner(owner:string,id:string){if(!this.db.prepare('SELECT id FROM conversations WHERE id=? AND owner=? AND deleted=0').get(identifier(id),owner))throw new Error('会话不存在或不属于当前账号');}
 remove(owner:string,id:string){this.db.transaction(()=>{this.assertOwner(owner,id);if(this.db.prepare("SELECT id FROM runs WHERE owner=? AND conversation=? AND state='running' AND expires>?").get(owner,id,Date.now()))throw new Error('会话正在执行，请停止并等待结束后删除');this.db.prepare('UPDATE conversations SET deleted=1 WHERE id=? AND owner=?').run(id,owner);this.db.prepare('DELETE FROM stream_events WHERE owner=? AND run IN (SELECT id FROM runs WHERE owner=? AND conversation=?)').run(owner,owner,id);this.db.prepare('DELETE FROM stream_runs WHERE owner=? AND conversation=?').run(owner,id);this.db.prepare('DELETE FROM writes WHERE owner=? AND run IN (SELECT id FROM runs WHERE owner=? AND conversation=?)').run(owner,owner,id);this.db.prepare('DELETE FROM runs WHERE owner=? AND conversation=?').run(owner,id);}).immediate();}
 recoverDeadWorkers(){
  const workers=this.db.prepare("SELECT DISTINCT worker_pid FROM runs WHERE state='running' AND worker_pid IS NOT NULL").all() as {worker_pid:number}[];
  for(const {worker_pid:pid} of workers){try{process.kill(pid,0);}catch(e){if((e as NodeJS.ErrnoException).code==='ESRCH')this.db.prepare("UPDATE runs SET state='finished' WHERE state='running' AND worker_pid=?").run(pid);}}
 }
 begin(owner:string,conversation:string,id:string,fingerprint:string){
  this.recoverDeadWorkers();
  identifier(id);
  this.db.transaction(()=>{
   this.assertOwner(owner,conversation);
   if(this.db.prepare('SELECT id FROM runs WHERE owner=? AND id=?').get(owner,id))throw new Error('此运行已执行或中断，请检查已有结果后发起新运行；不会自动重复写入');
   if(this.db.prepare("SELECT id FROM runs WHERE owner=? AND conversation=? AND state='running' AND expires>?").get(owner,conversation,Date.now()))throw new Error('当前会话正在执行，请稍后再试');
   this.db.prepare("INSERT INTO runs(owner,id,conversation,fingerprint,state,expires,worker_pid) VALUES(?,?,?,?,'running',?,?)").run(owner,id,conversation,fingerprint,Date.now()+AGENT_GENERATION_TIMEOUT_MS+30000,process.pid);
  }).immediate();
 }
 finish(owner:string,id:string){this.db.prepare("UPDATE runs SET state='finished' WHERE owner=? AND id=?").run(owner,id);}
 startStream(owner:string,conversation:string,run:string,metadata:unknown){
  this.assertOwner(owner,conversation);
  this.db.prepare('INSERT INTO stream_runs VALUES(?,?,?,?,?)').run(owner,run,conversation,JSON.stringify(metadata),Date.now());
 }
 streamEvent(owner:string,run:string,event:unknown){this.db.prepare('INSERT INTO stream_events(owner,run,event) VALUES(?,?,?)').run(owner,run,JSON.stringify(event));}
 latestStream(owner:string,conversation:string){
  this.assertOwner(owner,conversation);this.recoverDeadWorkers();
  const row=this.db.prepare(`SELECT s.run,s.metadata,r.state,r.expires FROM stream_runs s JOIN runs r ON r.owner=s.owner AND r.id=s.run WHERE s.owner=? AND s.conversation=? ORDER BY s.created DESC,s.rowid DESC LIMIT 1`).get(owner,conversation) as any;
  return row?{...row,metadata:JSON.parse(row.metadata)}:null;
 }
 streamEvents(owner:string,conversation:string,run:string,after=0){
  this.assertOwner(owner,conversation);
  const state=this.db.prepare('SELECT state,expires FROM runs WHERE owner=? AND conversation=? AND id=?').get(owner,conversation,identifier(run)) as any;
  if(!state)throw new Error('任务不存在或不属于当前账号');
  const events=this.db.prepare('SELECT sequence,event FROM stream_events WHERE owner=? AND run=? AND sequence>? ORDER BY sequence').all(owner,run,after) as {sequence:number;event:string}[];
  return {state:state.state==='running'&&state.expires>Date.now()?'running':'finished',events};
 }
 async write(owner:string,run:string,key:string,execute:()=>Promise<any>){
  const prior=this.db.prepare('SELECT state,result FROM writes WHERE owner=? AND run=? AND key=?').get(owner,run,key) as any;
  if(prior){if(prior.state==='done')return JSON.parse(prior.result);throw new Error('上次写入结果未确认，已阻止重复执行，请检查需求实际状态');}
  this.db.prepare("INSERT INTO writes VALUES(?,?,?,'pending',NULL)").run(owner,run,key);
  const result=await execute();
  this.db.prepare("UPDATE writes SET state='done',result=? WHERE owner=? AND run=? AND key=?").run(JSON.stringify(result),owner,run,key);return result;
 }
}
export function identifier(value:unknown):string {if(typeof value!=='string'||!value||value.length>128||!/^[A-Za-z0-9_-]+$/.test(value))throw new Error('缺少有效的会话或运行标识，请刷新后重试');return value;}
export const fingerprint=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
let store:XiaopIsolationStore|undefined;
export const isolationStore=()=>store ||= new XiaopIsolationStore(path.join(DATA_DIR,'xiaop-isolation.sqlite'));
export function isolationOwner(req:Request){if(!req.user?.id)throw new Error('请先登录');return fingerprint([req.cloudDataBase||'local',req.user.id]);}
export type XiaopContext={owner:string;conversationId:string;runId:string;finish?:()=>void};
declare global {namespace Express {interface Request {xiaopContext?:XiaopContext}}}
export const requireXiaopContext:RequestHandler=(req,res,next)=>{
 try{
  const owner=isolationOwner(req),conversationId=identifier(req.body?.conversationId),runId=identifier(req.body?.runId);
  isolationStore().begin(owner,conversationId,runId,fingerprint(req.body));req.xiaopContext={owner,conversationId,runId};
  let ended=false;const finish=()=>{if(!ended){ended=true;isolationStore().finish(owner,runId);}};
  req.xiaopContext.finish=finish;res.on('finish',finish);next();
 }catch(e){res.status(409).json({error:(e as Error).message});}
};

/** A disconnected response may never emit finish. Release only after the async work settles. */
export function completeXiaopRequest(handler:RequestHandler):RequestHandler{
 return async(req,res,next)=>{try{await handler(req,res,next);}catch(error){next(error);}finally{req.xiaopContext?.finish?.();}};
}
