/** Resume only the upload phase of a previously built release; never repack. */
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {StringDecoder} from 'node:string_decoder';
import Database from 'better-sqlite3';
import {assertReleaseArtifacts,verifyRemoteRelease} from '../src/appReleasePublish.js';
import {ROOT} from '../src/config.js';
import {acquireReleaseLock,isReleaseLockActive} from '../../../scripts/release-lock.mjs';
import {createReleaseProgress,parseReleaseProgress,updateReleaseProgress} from '../../shared/releaseProgress.js';
const [releaseId,database]=process.argv.slice(2);
if(!releaseId||!database||!path.isAbsolute(database)||!fs.existsSync(database))throw Error('Specify an existing release ID and database');
const lease=acquireReleaseLock(ROOT);
const db=new Database(database);db.pragma('busy_timeout=8000');
let child:ReturnType<typeof spawn>|undefined;let claimed=false;
try{
 if(isReleaseLockActive(ROOT,'upload'))throw Error('Previous uploader is still running');
 const row=db.prepare('SELECT * FROM app_releases WHERE id=?').get(releaseId) as any;
 if(!row||row.status!=='failed')throw Error('Only a stopped, failed upload may be resumed');
 if(db.prepare("SELECT id FROM app_releases WHERE status='publishing'").get())throw Error('Another release is running');
 assertReleaseArtifacts(row.version);
 const backup=path.join(ROOT,'artifacts/release-logs',Date.now()+'-before-upload-resume.json');fs.writeFileSync(backup,JSON.stringify(row,null,2),{mode:0o600});
 let state=parseReleaseProgress(row.progress_json)||createReleaseProgress();
 const log=path.join(ROOT,'artifacts/release-logs',Date.now()+'-resume-release-upload.log');fs.writeFileSync(log,'',{mode:0o600});state.logFile=path.basename(log);
 const change=db.prepare("UPDATE app_releases SET status='publishing',error_message='',progress_stage='deploying',progress_message='已接管：第 1 步发布自动更新，第 2 步发布官网安装包',progress_json=? WHERE id=? AND status='failed'").run(JSON.stringify(state),releaseId);if(!change.changes)throw Error('Release state changed');claimed=true;
 const save=(event:any)=>{state=updateReleaseProgress(state,event);db.prepare('UPDATE app_releases SET progress_json=? WHERE id=?').run(JSON.stringify(state),releaseId);if(event.type==='upload-stage')db.prepare('UPDATE app_releases SET progress_message=? WHERE id=?').run(event.message,releaseId);};
 const decoder=new StringDecoder('utf8');let pending='';
 child=spawn(process.execPath,[path.join(ROOT,'scripts/release-worker.mjs'),String(process.pid),path.join(ROOT,'scripts/deploy-website.mjs')],{cwd:ROOT,env:process.env,stdio:['ignore','pipe','pipe']});if(child.pid)lease.setWorker(child.pid);
 const heartbeat=setInterval(()=>save({type:'heartbeat'}),10000);
 child.stdout!.on('data',(buf:Buffer)=>{fs.appendFileSync(log,buf);pending+=decoder.write(buf);const lines=pending.split(/[\r\n]/);pending=lines.pop()||'';for(const line of lines){const at=line.indexOf('PM_RELEASE_EVENT ');if(at>=0)try{save(JSON.parse(line.slice(at+17)))}catch{}}});
 child.stderr!.on('data',(buf:Buffer)=>fs.appendFileSync(log,buf));
 for(const sig of ['SIGINT','SIGTERM'] as const)process.once(sig,()=>child?.kill('SIGTERM'));
 let code;try{code=await new Promise((resolve,reject)=>{child!.once('error',reject);child!.once('close',resolve)});}finally{clearInterval(heartbeat);lease.setWorker(null);}
 if(code!==0)throw Error('Upload process stopped ('+code+'); see '+log);
 db.prepare("UPDATE app_releases SET progress_stage='verifying',progress_message='两步上传完成，正在验证线上版本' WHERE id=?").run(releaseId);
 await verifyRemoteRelease(row.version);
 db.prepare("UPDATE app_releases SET status='published',published_at=?,error_message='',progress_stage='published',progress_message='自动更新及官网安装包已分两步发布并验证' WHERE id=?").run(new Date().toISOString(),releaseId);
 console.log('Release upload completed and verified');
}catch(error){if(claimed)db.prepare("UPDATE app_releases SET status='failed',progress_stage='failed',error_message=?,progress_message='上传已停止；已启用的更新源保持可用，可保留断点重试' WHERE id=?").run(String(error),releaseId);console.error(error);process.exitCode=1;}finally{db.close();lease.release();}
