import {completedReleaseProgress,RELEASE_PACKAGE_NAMES,RELEASE_STAGES,releaseUploadSummary,type ReleaseProgress,type ReleasePackageId} from "../../../shared/releaseProgress.js";
import "./ReleaseProgressPanel.css";
const bytes=(n:number)=>n>=1024**3?(n/1024**3).toFixed(2)+" GB":n>=1024**2?(n/1024**2).toFixed(1)+" MB":Math.round(n/1024)+" KB";
const fileStatus={waiting:"等待上传",uploading:"上传中",complete:"已上传",failed:"上传失败",retrying:"连接中断，正在重试"};
export function ReleaseProgressPanel({progress,stage,status,message,startedAt,now=Date.now()}:{progress:ReleaseProgress|null;stage:string;status:string;message:string;startedAt?:string|null;now?:number}){
 if(!progress)return message||status==="publishing"?<p className="meta">发布进度：{message||"准备发布…"}{status==="publishing"?"（本次任务暂无分包数据）":""}</p>:null;
 if(status==="published")progress=completedReleaseProgress(progress);
 const effective=status==="failed"?(progress.stage||stage):stage;
 const index=RELEASE_STAGES.findIndex(([id])=>id===effective);
 const upload=releaseUploadSummary(progress);
 const finished=status==="published",running=status==="publishing";
 const stageValue=finished?RELEASE_STAGES.length:Math.max(0,index)+(effective==="deploying"?upload.percent/100:0);
 const elapsed=startedAt?Math.max(0,Math.floor((now-Date.parse(startedAt))/60000)):0;
 const stale=running&&now-Date.parse(progress.lastActivityAt)>90000;
 return <section className="release-progress" aria-label="发布进度">
  <div className="release-progress-heading"><strong>{finished?"发布完成":status==="failed"?"发布已中断":"整体发布进度"}</strong><span>{finished?"9 / 9 阶段完成":"第 "+Math.min(9,Math.max(1,index+1))+" / 9 阶段"}{running&&elapsed>0?" · 已用 "+elapsed+" 分钟":""}</span></div>
  <progress aria-label="发布阶段进度" value={stageValue} max={RELEASE_STAGES.length}/>
  <ol className="release-stage-list">{RELEASE_STAGES.map(([id,label],i)=><li key={id} className={finished||i<index?"is-done":id===effective?"is-current":""}>{finished||i<index?"✓ ":""}{label}</li>)}</ol>
  <p className="release-progress-message" role="status">{message}</p>
  {stale?<p className="release-progress-warning">暂未收到新的处理进展。任务仍受监控，请勿重复启动；上传连接超时会自动重试并显示结果。</p>:null}
  {upload.count>0?<div className="release-package-grid" aria-label="两步发布进度">{([['updates','第 1 步：发布自动更新'],['downloads','第 2 步：发布官网安装包']] as const).map(([folder,label])=>{const files=progress.files.filter(f=>f.id.startsWith(folder+'/'));const total=files.reduce((n,f)=>n+f.totalBytes,0),done=files.reduce((n,f)=>n+f.bytes,0);const live=folder==='updates'?progress.updatesPublished:finished;return <article className="release-package" key={folder}><strong>{label}</strong><span>{live?(folder==='updates'?'已启用，已安装用户可更新':'官网已发布'):progress.uploadStep===folder?'处理中':'等待处理'}</span><progress aria-label={label} max={total||1} value={done}/><small>{bytes(done)} / {bytes(total)}</small></article>})}</div>:null}
  <div className="release-package-grid">{(Object.keys(RELEASE_PACKAGE_NAMES) as ReleasePackageId[]).map(id=>{
   const build=progress.packages[id],summary=releaseUploadSummary(progress,id);
   const current=progress.files.find(f=>f.packageId===id&&["uploading","retrying","failed"].includes(f.status));
   const label=finished?"已发布":status==="failed"?(summary.completed===summary.count&&summary.count>0?"上传已完成，发布未完成":"发布已中断"):summary.count>0?(summary.completed===summary.count?"上传完成，等待发布验证":current?.status==="retrying"?"正在重试":current?"上传中":"等待上传"):build.message;
   return <article key={id} className="release-package"><strong>{RELEASE_PACKAGE_NAMES[id]}</strong><span>{label}</span>
    {summary.count>0?<><progress aria-label={RELEASE_PACKAGE_NAMES[id]+"上传进度"} value={summary.bytes} max={summary.total||1}/><div className="release-package-numbers">{summary.percent}% · {bytes(summary.bytes)} / {bytes(summary.total)}</div><small>{summary.completed} / {summary.count} 个安装及更新文件完成</small>{current?<small className="release-current-file">{current.filename}{current.attempt&&current.attempt>1?" · 第 "+current.attempt+" 次尝试":""}<br/>{running?current.speed||"等待传输数据":""}{running&&current.eta?" · 剩余约 "+current.eta:""}</small>:null}</>:<progress aria-label={RELEASE_PACKAGE_NAMES[id]+"构建状态"} {...(build.status==="ready"?{value:1}:build.status==="waiting"||!running?{value:0}:{})} max={1}/>}
   </article>;
  })}</div>
  {upload.count>0?<details className="release-file-details"><summary>全部文件：已完成 {upload.completed} / {upload.count} · {bytes(upload.bytes)} / {bytes(upload.total)}</summary><div className="release-files">{progress.files.map(f=><div key={f.id}><code>{f.id}</code><span>{status==="failed"&&f.status!=="complete"?"已中断":fileStatus[f.status]}</span><span>{bytes(f.bytes)} / {bytes(f.totalBytes)}</span></div>)}</div></details>:null}
 </section>;
}
