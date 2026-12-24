import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {randomUUID} from 'node:crypto';
import type {DatabaseSync} from 'node:sqlite';
const runFile=promisify(execFile);
export type StoragePolicy={quotaBytes:number;minFreeBytes:number;snapshotRetention:number;versionRetention:number;backupIntervalHours:number;backupRetention:number};
const defaults:StoragePolicy={quotaBytes:20*1024**3,minFreeBytes:256*1024**2,snapshotRetention:100,versionRetention:0,backupIntervalHours:24,backupRetention:7};
export class StorageOperations{
 policy:StoragePolicy;private policyPath:string;private usage={dataBytes:0,freeBytes:0,totalBytes:0,sampledAt:0};private sampling:Promise<void>|null=null;
 private backupPromise:Promise<unknown>|null=null;private lastBackup:{at:string;name:string}|null=null;private lastError='';private closed=false;private timer:ReturnType<typeof setInterval>;private samples:number[]=[];private requestCount=0;
 constructor(private dataDir:string,private db:DatabaseSync,private options:{includeRuntimeConfig?:boolean}={}){
  this.policyPath=path.join(dataDir,'storage-policy.json');
  const saved=fs.existsSync(this.policyPath)?JSON.parse(fs.readFileSync(this.policyPath,'utf8')):{};this.policy=this.validate({...defaults,...saved});
  const state=path.join(dataDir,'backup-state.json');if(fs.existsSync(state)){try{const saved=JSON.parse(fs.readFileSync(state,'utf8'));const candidate=Object.hasOwn(saved,'lastSuccess')?saved.lastSuccess:saved;this.lastBackup=candidate&&typeof candidate.at==='string'&&Number.isFinite(Date.parse(candidate.at))&&typeof candidate.name==='string'?candidate:null;this.lastError=typeof saved.lastError==='string'?saved.lastError:'';}catch{}}
  this.timer=setInterval(()=>{void this.maintain().catch(()=>{});},60000);this.timer.unref();
 }
 private validate(raw:any):StoragePolicy{
  const limits:Record<keyof StoragePolicy,[number,number]>={quotaBytes:[0,1024**5],minFreeBytes:[0,1024**5],snapshotRetention:[1,5000],versionRetention:[0,5000],backupIntervalHours:[0,8760],backupRetention:[1,365]};
  for(const key of Object.keys(raw))if(!Object.hasOwn(limits,key))throw Object.assign(new Error('未知存储策略字段'),{status:400});
  for(const [key,[min,max]] of Object.entries(limits)){const value=raw[key];if(!Number.isSafeInteger(value)||value<min||value>max)throw Object.assign(new Error('存储策略参数无效：'+key),{status:400});}
  return raw;
 }
 updatePolicy(input:unknown){if(!input||typeof input!=='object'||Array.isArray(input))throw Object.assign(new Error('存储策略无效'),{status:400});const value=this.validate({...this.policy,...input});const temp=this.policyPath+'.tmp';fs.writeFileSync(temp,JSON.stringify(value,null,2),{mode:0o600});fs.renameSync(temp,this.policyPath);this.policy=value;return value;}
 record(ms:number){this.requestCount++;this.samples.push(ms);if(this.samples.length>1024)this.samples.shift();}
 invalidate(){this.usage.sampledAt=0;}
 private async bytes(directory:string):Promise<number>{let total=0;for(const entry of await fsp.readdir(directory,{withFileTypes:true})){if(directory===this.dataDir&&['backups','.updates','team-tenants'].includes(entry.name))continue;const file=path.join(directory,entry.name);try{if(entry.isDirectory())total+=await this.bytes(file);else if(entry.isFile())total+=(await fsp.stat(file)).size;}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}}return total;}
 async sample(force=false){if(this.sampling)return this.sampling;if(!force&&Date.now()-this.usage.sampledAt<30000)return;
  this.sampling=(async()=>{const [dataBytes,disk]=await Promise.all([this.bytes(this.dataDir),fsp.statfs(this.dataDir)]);this.usage={dataBytes,freeBytes:disk.bavail*disk.bsize,totalBytes:disk.blocks*disk.bsize,sampledAt:Date.now()};})().finally(()=>{this.sampling=null;});return this.sampling;
 }
 async checkWrite(incomingBytes=0){await this.sample();const reserve=Math.max(incomingBytes*2,65536);
  if(this.policy.quotaBytes&&this.usage.dataBytes+reserve>this.policy.quotaBytes)throw Object.assign(new Error('团队存储空间已达配额，请联系团长清理数据或调整配额；未保存内容请保留在编辑器'),{status:507});
  if(this.usage.freeBytes-reserve<this.policy.minFreeBytes)throw Object.assign(new Error('服务器磁盘剩余空间不足，已暂停新增写入，请联系团长处理'),{status:507});
  this.usage.dataBytes+=reserve;this.usage.freeBytes-=reserve;
 }
 async status(){await this.sample();const alerts:string[]=[];
  if(this.policy.quotaBytes&&this.usage.dataBytes>=this.policy.quotaBytes*.8)alerts.push('团队存储空间已使用超过配额的 80%');
  if(this.usage.freeBytes<this.policy.minFreeBytes||this.usage.totalBytes&&this.usage.freeBytes/this.usage.totalBytes<.1)alerts.push('服务器磁盘剩余空间不足');
  if(this.lastError)alerts.push('最近一次自动备份失败，请检查服务器日志或重新备份');
  const sorted=[...this.samples].sort((a,b)=>a-b);
  return {policy:this.policy,usage:this.usage,alerts,backup:{running:Boolean(this.backupPromise),lastSuccess:this.lastBackup,lastError:this.lastError},metrics:{requests:this.requestCount,recentRequests:sorted.length,p95Ms:sorted.length?Math.round(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))]):0,rssBytes:process.memoryUsage().rss,uptimeSeconds:Math.floor(process.uptime())}};
 }
 async maintain(){if(this.closed||process.env.PM_DESIGN_UPDATE_TRIAL==='1')return;const status=await this.status();if(status.alerts.length)console.warn('[team-storage] storage-alert',JSON.stringify({alerts:status.alerts,dataBytes:status.usage.dataBytes,freeBytes:status.usage.freeBytes}));
  const last=this.lastBackup?Date.parse(this.lastBackup.at):0;
  if(this.policy.backupIntervalHours&&Date.now()-last>=this.policy.backupIntervalHours*3600000)await this.backup();
 }
 backup():Promise<unknown>{if(this.backupPromise)return this.backupPromise;this.backupPromise=this.createBackup().finally(()=>{this.backupPromise=null;});return this.backupPromise;}
 private async createBackup(){
  const parent=path.join(this.dataDir,'backups'),name='backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8),temporary=path.join(parent,'.'+name+'.tmp'),destination=path.join(parent,name);
  try{
   await this.sample(true);if(this.usage.freeBytes<this.usage.dataBytes+this.policy.minFreeBytes)throw new Error('磁盘空间不足，无法创建完整备份');
   await fsp.mkdir(temporary,{recursive:true,mode:0o700});
   // Separate process keeps SQLite's consistent VACUUM INTO copy off the request event loop.
   const script="const{DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(process.argv[1]);db.exec('PRAGMA busy_timeout=10000');db.exec(\"VACUUM INTO '\"+process.argv[2].replaceAll(\"'\",\"''\")+\"'\");db.close();";
   await runFile(process.execPath,['--no-warnings','-e',script,path.join(this.dataDir,'pm-design.sqlite'),path.join(temporary,'pm-design.sqlite')],{timeout:300000,maxBuffer:65536});
   for(const entry of await fsp.readdir(this.dataDir,{withFileTypes:true})){if(['backups','.updates','team-tenants'].includes(entry.name)||entry.name==='backup-state.json'||entry.name.startsWith('pm-design.sqlite')||entry.isSymbolicLink())continue;await fsp.cp(path.join(this.dataDir,entry.name),path.join(temporary,entry.name),{recursive:true,filter:async source=>!(await fsp.lstat(source)).isSymbolicLink()});}
   const config=path.join(path.dirname(this.dataDir),'.runtime-config.json');if(this.options.includeRuntimeConfig!==false&&fs.existsSync(config))await fsp.copyFile(config,path.join(temporary,'runtime-config.backup.json'));
   const verify=new (this.db.constructor as typeof DatabaseSync)(path.join(temporary,'pm-design.sqlite'),{readOnly:true});
   try{if((verify.prepare('PRAGMA integrity_check').get() as any)?.integrity_check!=='ok')throw new Error('备份数据库校验失败');for(const row of verify.prepare('SELECT project_id,storage_path FROM attachments').all() as any[]){await fsp.access(path.join(temporary,'projects',row.project_id,'attachments',path.basename(row.storage_path)));}}finally{verify.close();}
   const manifest={version:1,complete:true,createdAt:new Date().toISOString()};await fsp.writeFile(path.join(temporary,'manifest.json'),JSON.stringify(manifest),{mode:0o600});await fsp.rename(temporary,destination);
   this.lastBackup={at:manifest.createdAt,name};this.lastError='';await fsp.writeFile(path.join(this.dataDir,'backup-state.json'),JSON.stringify({lastSuccess:this.lastBackup,lastError:''}),{mode:0o600});
   const completed=[] as {name:string;createdAt:string}[];
   for(const entry of await fsp.readdir(parent,{withFileTypes:true})){if(!entry.isDirectory()||!/^backup-[\w-]+$/.test(entry.name))continue;try{const value=JSON.parse(await fsp.readFile(path.join(parent,entry.name,'manifest.json'),'utf8'));if(value.complete===true&&typeof value.createdAt==='string')completed.push({name:entry.name,createdAt:value.createdAt});}catch{}}
   completed.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));for(const old of completed.slice(this.policy.backupRetention))await fsp.rm(path.join(parent,old.name),{recursive:true,force:true});
   return this.lastBackup;
  }catch(error){this.lastError=error instanceof Error?error.message:'备份失败';console.error('[team-storage] backup-failed',this.lastError);await fsp.writeFile(path.join(this.dataDir,'backup-state.json'),JSON.stringify({lastSuccess:this.lastBackup,lastError:this.lastError}),{mode:0o600}).catch(()=>{});await fsp.rm(temporary,{recursive:true,force:true});throw error;}
 }
 close(){this.closed=true;clearInterval(this.timer);}
}
