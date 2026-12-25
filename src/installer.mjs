import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomBytes} from 'node:crypto';
import {applyWithRepair} from './update-worker.mjs';
import {assertNoLinks,packageIdentity,inside,snapshotData,verifyData,repairWindowsProcesses} from './install-safety.mjs';

export async function installPlugin({source=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),home=process.env.DSH_HOME||path.join(os.homedir(),'.dsh'),profile='desktop',platform=process.platform,repair=repairWindowsProcesses,rename=fs.renameSync}={}){
 if(!/^[a-zA-Z0-9_-]+$/.test(profile))throw Error('DSH 配置名称无效');
 const pkg=packageIdentity(source),profileDir=path.join(home,'profiles',profile),manifestFile=path.join(profileDir,'package.json'),root=path.join(profileDir,'node_modules/@pm-design/harness-app'),dataDir=process.env.PM_DESIGN_HARNESS_DATA_DIR||path.join(home,'storages/pm-design-app');
 assertNoLinks(source);assertNoLinks(profileDir);assertNoLinks(root);assertNoLinks(dataDir);assertNoLinks(manifestFile);assertNoLinks(path.join(dataDir,'updates'));
 if(!fs.existsSync(manifestFile))throw Error('请先启动一次 DSH 完成初始化，然后完全退出 DSH 再运行本安装包');
 if(inside(root,source)||inside(source,root)||inside(root,dataDir))throw Error('安装来源、目标和项目数据目录重叠，已停止安装');
 const original=fs.readFileSync(manifestFile),profilePkg=JSON.parse(original),name='@pm-design/harness-app';
 if(profilePkg.dependencies!==undefined&&(typeof profilePkg.dependencies!=='object'||Array.isArray(profilePkg.dependencies)||profilePkg.dependencies===null))throw Error('DSH 依赖配置格式不受支持');
 profilePkg.dsh??={};profilePkg.dsh.profile??={};profilePkg.dsh.profile.bundles??=[];
 if(!Array.isArray(profilePkg.dsh.profile.bundles)||profilePkg.dsh.profile.bundles.some(item=>typeof item!=='string'))throw Error('DSH 插件注册格式不受支持，未修改配置');
 profilePkg.dependencies??={};profilePkg.dependencies[name]=`https://pmhub.fun/dsh/install/${pkg.version}/pm-design-harness-${pkg.version}-win32-x64.tgz`;
 let seen=false;profilePkg.dsh.profile.bundles=profilePkg.dsh.profile.bundles.filter(item=>item!==name||(!seen&&(seen=true)));if(!seen)profilePkg.dsh.profile.bundles.push(name);
 fs.mkdirSync(path.dirname(root),{recursive:true});fs.mkdirSync(path.join(dataDir,'updates'),{recursive:true});
 const stamp=Date.now()+'-'+randomBytes(5).toString('hex'),reportFile=path.join(dataDir,'updates','install-'+stamp+'.json');
 const job={root,staged:source,version:pkg.version,dataDir,reportFile,kind:'install',status:'checking',permissionChanges:false,projectDataWritten:false};
 let fd,stage,result,registered=false;const rendered=Buffer.from(JSON.stringify(profilePkg,null,2)+'\n'),lock=manifestFile+'.lock',registrationBackup=manifestFile+'.pm-design-backup-'+stamp;
 try{
  fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,process.pid+'\n');
  await repair(job,{platform,helperDirectory:path.join(source,'src')});
  const before=snapshotData(dataDir);
  stage=fs.mkdtempSync(path.join(path.dirname(root),'.pm-design-install-'));const staged=path.join(stage,'package');
  const walk=dir=>{for(const item of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isSymbolicLink())throw Error('安装包包含目录链接');if(item.isDirectory())walk(file);}};walk(source);
  fs.cpSync(source,staged,{recursive:true,dereference:false});
  Object.assign(job,{staged,parent:stage,backup:root+'.backup-install-'+stamp,status:'installing'});
  result=await applyWithRepair(job,{allowMissing:true,platform,repair,rename,helperDirectory:path.join(source,'src')});verifyData(dataDir,before);
  if(!fs.readFileSync(manifestFile).equals(original))throw Error('DSH 注册配置被其他进程修改，已停止提交');
  fs.copyFileSync(manifestFile,registrationBackup,fs.constants.COPYFILE_EXCL);
  const pending=manifestFile+'.pm-design-'+stamp+'.tmp';fs.writeFileSync(pending,rendered,{flag:'wx'});
  fs.renameSync(pending,manifestFile);registered=true;verifyData(dataDir,before);
  Object.assign(job,result,{status:'installed',registrationBackup,reportFile});fs.writeFileSync(reportFile,JSON.stringify(job,null,2));return job;
 }catch(error){
  if(registered&&fs.readFileSync(manifestFile).equals(rendered)){const recovery=manifestFile+'.pm-design-recovery-'+stamp;fs.writeFileSync(recovery,original,{flag:'wx'});fs.renameSync(recovery,manifestFile);}
  if(result?.status==='applied'){try{fs.renameSync(root,root+'.backup-incomplete-'+stamp);if(fs.existsSync(job.backup))fs.renameSync(job.backup,root);}catch(rollback){error.message+='；回退受阻，旧代码保留于 '+job.backup+'：'+rollback.message;}}
  fs.writeFileSync(reportFile,JSON.stringify({...job,status:'failed',error:error.message,diagnostics:error.diagnostics||[],registrationBackup:fs.existsSync(registrationBackup)?registrationBackup:null},null,2));error.reportFile=reportFile;throw error;
 }finally{if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(lock);}}
}
if(process.argv[1]&&fs.existsSync(process.argv[1])&&import.meta.url===pathToFileURL(fs.realpathSync(process.argv[1])).href){
 try{if(process.platform!=='win32')throw Error('此安装入口适用于 Windows');const result=await installPlugin();console.log('安装完成。请重新打开 DSH；本地项目和旧代码备份已保留。\n报告：'+result.reportFile);}
 catch(error){console.error('安装已安全停止：'+error.message+(error.reportFile?'\n报告：'+error.reportFile:''));process.exitCode=1;}
}
