import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const permissionFailure=error=>['EPERM','EACCES','EBUSY','ENOTEMPTY'].includes(error?.code);
export function assertNoLinks(file){
 for(let current=path.resolve(file);;current=path.dirname(current)){
  try{if(fs.lstatSync(current).isSymbolicLink())throw Error('目录包含链接，已停止自动修复：'+current);}catch(error){if(error.code!=='ENOENT')throw error;}
  if(path.dirname(current)===current)break;
 }
}
export function inside(parent,child){const relative=path.relative(path.resolve(parent),path.resolve(child));return relative===''||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative));}
export function packageIdentity(root,version){
 assertNoLinks(root);const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 if(pkg.name!=='@pm-design/harness-app'||(version&&pkg.version!==version))throw Error('插件身份或版本不匹配，已停止替换');return pkg;
}
export function validateLocations({root,staged,parent,backup,dataDir}){
 for(const file of [root,staged,parent,backup,...(dataDir?[dataDir]:[])])assertNoLinks(file);
 if(path.resolve(path.dirname(staged))!==path.resolve(parent)||path.resolve(path.dirname(parent))!==path.dirname(path.resolve(root))||!path.basename(parent).startsWith('.pm-design-'))throw Error('暂存目录不属于独立插件安装位置');
 if(!path.resolve(backup).startsWith(path.resolve(root)+'.backup-'))throw Error('备份位置不属于当前插件');
 if(dataDir&&(inside(root,dataDir)||inside(staged,dataDir)))throw Error('项目数据位于代码目录内，已停止替换');
 for(const name of ['data','runtime/data','storages','attachments','uploads'])if(fs.existsSync(path.join(root,name)))throw Error('代码目录中发现数据目录，已停止自动替换：'+name);
}
export function digest(file){const hash=createHash('sha256'),fd=fs.openSync(file,'r');try{const buffer=Buffer.alloc(1024*1024);let bytes;while((bytes=fs.readSync(fd,buffer,0,buffer.length,null))>0)hash.update(buffer.subarray(0,bytes));return hash.digest('hex');}finally{fs.closeSync(fd);}}
export function snapshotData(dataDir){
 const snapshot={};if(!dataDir||!fs.existsSync(dataDir))return snapshot;assertNoLinks(dataDir);
 const walk=dir=>{for(const item of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  // These exact directories contain only plugin-managed code/jobs, never projects.
  const file=path.join(dir,item.name);if(item.isSymbolicLink())throw Error('数据目录包含链接，已停止自动替换');
  if(dir===dataDir&&['updates','managed-runtime'].includes(item.name))continue;
  if(item.isDirectory())walk(file);else if(item.isFile())snapshot[path.relative(dataDir,file)]=digest(file);
 }};walk(dataDir);return snapshot;
}
export function verifyData(dataDir,before){if(JSON.stringify(snapshotData(dataDir))!==JSON.stringify(before))throw Error('修复期间项目文件发生变化，已保留旧代码备份，请检查本地报告');}
export function diagnose(job,error){
 const result={at:new Date().toISOString(),code:error?.code||'UNKNOWN',message:error?.message||String(error),root:job.root,permissionChanges:false,projectDataWritten:false};
 try{assertNoLinks(job.root);fs.accessSync(path.dirname(job.root),fs.constants.W_OK);result.parentWritable=true;}catch(check){result.parentWritable=false;result.safetyError=check.message;}
 return result;
}
export async function repairWindowsProcesses(job,{helperDirectory,platform=process.platform}={}){
 if(platform!=='win32')return {skipped:true,reason:'not-windows'};
 const helper=path.join(helperDirectory||path.dirname(fileURLToPath(import.meta.url)),'repair/PMDesign-DSH-Maintenance.exe');
 if(!fs.existsSync(helper))throw Error('安装包缺少内置修复组件，请使用完整 Windows 安装包');
 const input=path.join(path.dirname(job.reportFile||job.stateFile),'repair-input-'+randomBytes(6).toString('hex')+'.json');
 fs.writeFileSync(input,JSON.stringify({root:job.root,staged:job.staged,version:job.version,dataDir:job.dataDir}),{flag:'wx',mode:0o600});
 try{return await new Promise((resolve,reject)=>{
  const child=spawn(helper,['--update-job',input],{windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{if(output.length<24000)output+=chunk.toString();});
  const timer=setTimeout(()=>{child.kill();reject(Error('内置进程诊断超时，未更改权限或项目数据'));},45000);
  child.once('error',error=>{clearTimeout(timer);reject(error);});child.once('exit',code=>{clearTimeout(timer);if(code!==0)return reject(Error('内置安全诊断停止：'+output.trim()));try{resolve(JSON.parse(output.trim()));}catch{reject(Error('内置诊断未返回有效结果'));}});
 });}finally{fs.rmSync(input,{force:true});}
}
