import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {packageIdentity,validateLocations,snapshotData,verifyData,permissionFailure,diagnose,repairWindowsProcesses,assertNoLinks} from './install-safety.mjs';

export function replacePlugin(job,{rename=fs.renameSync,allowMissing=false}={}){
 validateLocations(job);packageIdentity(job.staged,job.version);
 const exists=fs.existsSync(job.root);if(exists)packageIdentity(job.root);else if(!allowMissing)throw Error('原插件目录已移除，已停止更新');
 if(fs.existsSync(job.backup))throw Error('代码备份位置已存在，已停止覆盖');
 if(exists)rename(job.root,job.backup);
 try{rename(job.staged,job.root);}catch(error){
  if(exists){try{rename(job.backup,job.root);}catch(rollback){const failure=Error('替换失败且旧代码恢复受阻。旧代码保留在 '+job.backup+'：'+rollback.message);failure.code='ROLLBACK_BLOCKED';failure.cause=error;throw failure;}}
  throw error;
 }
 try{fs.rmdirSync(job.parent);}catch{}
 return {...job,status:'applied',finishedAt:new Date().toISOString()};
}
export async function applyWithRepair(job,{rename=fs.renameSync,repair=repairWindowsProcesses,platform=process.platform,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)),allowMissing=false,onProgress=()=>{},helperDirectory}={}){
 validateLocations(job);const before=snapshotData(job.dataDir);let last;const diagnostics=[];let repairUsed=false;
 for(let attempt=0;attempt<5;attempt++){
  try{verifyData(job.dataDir,before);const result=replacePlugin(job,{rename,allowMissing});
   try{verifyData(job.dataDir,before);}catch(changed){
    const retained=job.root+'.backup-incomplete-'+Date.now();
    try{rename(job.root,retained);if(fs.existsSync(job.backup))rename(job.backup,job.root);}catch(rollback){changed.message+='；代码回退受阻，备份保留于 '+job.backup+'：'+rollback.message;}
    throw changed;
   }
   return {...result,repairUsed,diagnostics,protectedFiles:Object.keys(before).length};}
  catch(error){last=error;if(!permissionFailure(error)||attempt===4)break;
   const record=diagnose(job,error);diagnostics.push(record);onProgress({status:'repairing',attempt:attempt+1,diagnostics});
   if(!record.parentWritable||record.safetyError)break;
   if(!repairUsed){repairUsed=true;try{record.repair=await repair(job,{platform,helperDirectory});}catch(blocked){record.repairError=blocked.message;last=blocked;break;}}
   await delay(400*(attempt+1));
  }
 }
 last.diagnostics=diagnostics;last.repairUsed=repairUsed;throw last;
}
export async function run(file,{platform=process.platform,repair=repairWindowsProcesses}={}){
 assertNoLinks(file);let job=JSON.parse(fs.readFileSync(file,'utf8'));const lock=file+'.running';let fd;
 try{fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,JSON.stringify({pid:process.pid}));}catch(error){if(error.code==='EEXIST')return;throw error;}
 const write=()=>fs.writeFileSync(file,JSON.stringify(job),{mode:0o600});
 try{
  const deadline=Date.now()+24*60*60*1000;
  while(true){let alive=true;try{process.kill(job.pid,0);}catch(error){if(error.code==='ESRCH')alive=false;else throw error;}if(!alive)break;if(Date.now()>deadline)throw Error('等待 DSH 退出超时，更新包已保留');await new Promise(resolve=>setTimeout(resolve,500));}
  job={...job,status:'applying',progress:{phase:'applying',version:job.version,percent:null,updatedAt:new Date().toISOString()},dataDir:job.dataDir||path.dirname(path.dirname(file)),stateFile:file,reportFile:file};write();
  job=await applyWithRepair(job,{platform,repair,helperDirectory:path.dirname(fileURLToPath(import.meta.url)),onProgress:progress=>{job={...job,...progress,progress:{phase:progress.status,version:job.version,percent:null,updatedAt:new Date().toISOString()}};write();}});job={...job,progress:{phase:'applied',version:job.version,percent:100,updatedAt:new Date().toISOString()}};write();
 }catch(error){job={...job,status:'failed',progress:{phase:'failed',version:job.version,percent:null,error:error.message,updatedAt:new Date().toISOString()},error:error.message,errorCode:error.code||'SAFE_STOP',repairUsed:error.repairUsed||job.repairUsed||false,diagnostics:error.diagnostics||job.diagnostics||[],finishedAt:new Date().toISOString()};write();}
 finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
if(process.argv[1]&&fs.existsSync(process.argv[1])&&import.meta.url===pathToFileURL(fs.realpathSync(process.argv[1])).href)await run(process.argv[2]);
