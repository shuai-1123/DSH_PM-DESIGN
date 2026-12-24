export type ReleasePackageId="mac-arm64"|"mac-x64"|"win-x64";
export type ReleaseFileProgress={id:string;filename:string;packageId:string;totalBytes:number;bytes:number;status:"waiting"|"uploading"|"complete"|"failed"|"retrying";speed?:string;eta?:string;attempt?:number};
export type ReleaseProgress={uploadStep?:"updates"|"downloads"|"complete";updatesPublished?:boolean;stage?:string;updatedAt:string;lastActivityAt:string;packages:Record<ReleasePackageId,{status:"waiting"|"building"|"verifying"|"ready";message:string}>;files:ReleaseFileProgress[];logFile?:string};
export const RELEASE_PACKAGE_NAMES:Record<ReleasePackageId,string>={"mac-arm64":"Mac Apple Silicon","mac-x64":"Mac Intel","win-x64":"Windows x64"};
export const RELEASE_STAGES=[["validating","环境检查"],["checking_deploy","连接检查"],["preparing","准备版本"],["packing_mac","构建 Mac"],["packing_windows","构建 Windows"],["validating_artifacts","产物校验"],["deploying","上传文件"],["verifying","线上验证"],["published","发布完成"]] as const;
export function createReleaseProgress(now=new Date().toISOString()):ReleaseProgress {
 return {updatedAt:now,lastActivityAt:now,files:[],packages:{"mac-arm64":{status:"waiting",message:"等待构建"},"mac-x64":{status:"waiting",message:"等待构建"},"win-x64":{status:"waiting",message:"等待构建"}}};
}
export function parseReleaseProgress(value:unknown):ReleaseProgress|null{try{const p=typeof value==="string"?JSON.parse(value):value;if(!p||!p.packages||!["mac-arm64","mac-x64","win-x64"].every(id=>p.packages[id]&&typeof p.packages[id].message==="string")||!Array.isArray(p.files)||!p.files.every((f:any)=>typeof f.id==="string"&&Number.isFinite(f.totalBytes)&&Number.isFinite(f.bytes)))return null;return p as ReleaseProgress;}catch{return null;}}
export function updateReleaseProgress(previous:ReleaseProgress,event:any,now=new Date().toISOString()):ReleaseProgress{
 const p:ReleaseProgress=structuredClone(previous);p.updatedAt=now;
 if(event.type!=="heartbeat")p.lastActivityAt=now;
 if(event.type==="build" && event.packageId in p.packages && ["waiting","building","verifying","ready"].includes(event.status))p.packages[event.packageId as ReleasePackageId]={status:event.status,message:String(event.message||"")};
 if(event.type==="upload-plan"&&Array.isArray(event.files))p.files=event.files.map(({source,...file}:any)=>({...file,bytes:0,status:"waiting"}));
 if(event.type==='upload-stage'&&['updates','downloads','complete'].includes(event.step)){p.uploadStep=event.step;if(event.updatesPublished===true)p.updatesPublished=true;if(event.step==='complete'){for(const file of p.files){file.bytes=file.totalBytes;file.status='complete';file.speed='';file.eta='';}}}
 const f=p.files.find(f=>f.id===event.id);
 if(f){
  if(event.type==="file-start"){f.status="uploading";f.attempt=event.attempt;f.bytes=0;f.speed="";f.eta="";}
  if(event.type==="file-progress"){f.bytes=Math.min(f.totalBytes,Math.max(0,Number(event.bytes)||0));f.speed=event.speed;f.eta=event.eta;}
  if(event.type==="file-complete"){f.status="complete";f.bytes=f.totalBytes;f.speed="";f.eta="";}
  if(event.type==="file-retry"){f.status="retrying";f.attempt=event.attempt;f.speed="";f.eta="";}
  if(event.type==="file-failed")f.status="failed";
 }
 return p;
}
export function releaseUploadSummary(progress:ReleaseProgress,packageId?:string){
 const files=progress.files.filter(f=>!packageId||f.packageId===packageId);
 const total=files.reduce((n,f)=>n+f.totalBytes,0),bytes=files.reduce((n,f)=>n+Math.min(f.totalBytes,f.bytes),0);
 return {total,bytes,percent:total?Math.min(100,Math.floor(bytes/total*100)):0,completed:files.filter(f=>f.status==="complete").length,count:files.length};
}

/** Call only after successful deployment verification, or when rendering a published record. */
export function completedReleaseProgress(progress:ReleaseProgress,now=new Date().toISOString()):ReleaseProgress{
 const next=updateReleaseProgress(progress,{type:'upload-stage',step:'complete',updatesPublished:true},now);
 next.stage='published';
 for(const id of Object.keys(next.packages) as ReleasePackageId[])next.packages[id]={status:'ready',message:'已发布'};
 return next;
}
