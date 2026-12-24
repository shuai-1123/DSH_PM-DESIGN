import fs from "node:fs";
import path from "node:path";
import {spawn} from "node:child_process";
import {parseRsyncProgress,releasePackageId,emitReleaseProgress} from "./release-progress.mjs";
export function planReleaseUploads({downloadsDir,updatesDir,version,retainedVersions=[]}){
 if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error("Invalid release version");
 const result=[];
 const add=(dir,name,folder,required=true)=>{
  const source=path.join(dir,name);
  if(!fs.existsSync(source)){if(required)throw new Error("发布文件缺失："+name);return;}
  const stat=fs.statSync(source);if(!stat.isFile()||stat.size<=0)throw new Error("发布文件为空："+name);
  result.push({id:folder+"/"+name,filename:name,source,folder,totalBytes:stat.size,packageId:releasePackageId(name)});
 };
 const names=["PM-Design-"+version+"-mac-arm64.dmg","PM-Design-"+version+"-mac-x64.dmg","PM-Design-"+version+"-win-x64-setup.exe"];
 for(const name of names){add(downloadsDir,name,"downloads");add(downloadsDir,name+".sha256","downloads");}
 // Exact current manifest artifacts only; no wildcard iCloud copies or historical installers.
 const updates=new Set();
 for(const manifest of ["latest-mac.yml","latest.yml"]){
  const text=fs.readFileSync(path.join(updatesDir,manifest),"utf8");
  if(!text.split(/\r?\n/).some(line=>line.replace(/["']/g,"").trim()==="version: "+version))throw new Error(manifest+" 版本不一致");
  for(const match of text.matchAll(/^\s*-\s*url:\s*["']?([^"'\s]+)["']?\s*$/gm)){
   const name=match[1];
   if(!name.startsWith("PM-Design-"+version+"-")||!/^PM-Design-[\d.]+-(?:mac-(?:arm64|x64)\.(?:zip|dmg)|win-x64-setup\.exe)$/.test(name))throw new Error("更新清单包含非法文件名："+name);
   if(!name.endsWith(".dmg"))updates.add(name);
  }
 }
 if(!updates.size)throw new Error("更新清单没有安装包");
 for(const name of updates){add(updatesDir,name,"updates");add(updatesDir,name+".blockmap","updates",/\.zip$|\.exe$/.test(name));}
 for(const old of retainedVersions.filter(v=>v!==version).slice(0,1)){
  if(!/^\d+\.\d+\.\d+$/.test(old))throw new Error("历史版本号不正确");
  for(const suffix of ["mac-arm64.zip.blockmap","mac-x64.zip.blockmap","win-x64-setup.exe.blockmap"])add(updatesDir,"PM-Design-"+old+"-"+suffix,"updates");
 }
 return [...result.filter(f=>f.folder==="updates"),...result.filter(f=>f.folder==="downloads")];
}
export function uploadRsyncArgs(file,target,ssh){
 const kbps=Number(process.env.PM_RELEASE_UPLOAD_KBPS||0);
 return ["-at","--progress",...(Number.isInteger(kbps)&&kbps>0?["--bwlimit="+kbps]:[]),"--partial-dir=.pm-upload-partial","--timeout=120","--chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r","-e",ssh,file.source,target+"/"+file.folder+"/"+file.filename];
}
export async function transferReleaseFile(file,{target,ssh,emit=emitReleaseProgress,spawnProcess=spawn,retries=2,dryRun=false}){
 for(let attempt=1;attempt<=retries+1;attempt++){
  emit({type:"file-start",...file,source:undefined,attempt});
  const result=await new Promise((resolve,reject)=>{
   const child=spawnProcess("rsync",[...(dryRun?["--dry-run"]:[]),...uploadRsyncArgs(file,target,ssh)],{stdio:["ignore","pipe","pipe"],env:{...process.env,LC_ALL:"C"}});
   let pending="",tail="",lastEmit=0;
   const consume=line=>{const progress=parseRsyncProgress(line);if(progress&&(Date.now()-lastEmit>500||progress.percent===100)){lastEmit=Date.now();emit({type:"file-progress",id:file.id,...progress});}};
   child.stdout.on("data",chunk=>{
    process.stdout.write(chunk);pending+=chunk.toString();const lines=pending.split(/[\r\n]/);pending=lines.pop()||"";for(const line of lines)consume(line);if(pending.length>8192)pending=pending.slice(-8192);
   });
   child.stderr.on("data",chunk=>{process.stderr.write(chunk);tail=(tail+chunk.toString()).slice(-1800);});
   child.on("error",reject);
   child.on("close",code=>{consume(pending);resolve({code,tail});});
  });
  if(result.code===0){emit({type:"file-complete",id:file.id,totalBytes:file.totalBytes,dryRun});return;}
  if(/No space left on device|disk quota exceeded/i.test(result.tail)||![10,12,30,35,255].includes(result.code)||attempt>retries){
   emit({type:"file-failed",id:file.id});throw new Error("上传失败："+file.filename+"（退出码 "+result.code+"）"+result.tail);
  }
  emit({type:"file-retry",id:file.id,attempt:attempt+1,message:"连接中断，保留部分文件后重试"});
  await new Promise(resolve=>setTimeout(resolve,1000*attempt));
 }
}

/** The feed is committed only after every update file was verified. */
export async function runReleaseUploadPhases(plan,{transfer,verifyUpdates,publishUpdates,publishWebsite,emit=emitReleaseProgress}){
 emit({type:'upload-stage',step:'updates',message:'第 1 步：上传并校验自动更新包'});
 for(const file of plan.filter(f=>f.folder==='updates'))await transfer(file);
 await verifyUpdates(plan.filter(f=>f.folder==='updates'));
 await publishUpdates();
 emit({type:'upload-stage',step:'downloads',updatesPublished:true,message:'第 1 步已完成，已安装用户可更新；第 2 步：发布官网安装包'});
 for(const file of plan.filter(f=>f.folder==='downloads'))await transfer(file);
 await publishWebsite();
 emit({type:'upload-stage',step:'complete',updatesPublished:true,message:'自动更新和官网安装包均已上传，正在进行线上验证'});
}
