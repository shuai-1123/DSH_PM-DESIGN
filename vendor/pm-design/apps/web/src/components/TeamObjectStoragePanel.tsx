import {useEffect,useState} from 'react';
import {teamCloudApi} from '../api';

type Config={provider:'oss'|'cos'|'s3';endpoint:string;bucket:string;region:string;prefix:string;accessKeyId:string;accessKeySecret:string;pathStyle:boolean};
type Status=Partial<Omit<Config,'accessKeySecret'>>&{configured:boolean;hasSecret?:boolean;revision?:number;syncedRevision?:number;lastSyncedAt?:string;lastError?:string};
const initial:Config={provider:'oss',endpoint:'https://oss-cn-hangzhou.aliyuncs.com',bucket:'',region:'cn-hangzhou',prefix:'pm-design',accessKeyId:'',accessKeySecret:'',pathStyle:false};
export function TeamObjectStoragePanel({teamId,isOwner}:{teamId:string;isOwner:boolean}){
 const [config,setConfig]=useState<Config>(initial),[status,setStatus]=useState<Status|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const endpoint=`/api/teams/${encodeURIComponent(teamId)}/object-storage`;
 useEffect(()=>{let live=true;setStatus(null);setConfig(initial);setError('');
  teamCloudApi<Status>(endpoint).then(s=>{if(live){setStatus(s);if(s.configured)setConfig(c=>({...c,...s,accessKeySecret:''}));}}).catch(e=>{if(live)setError(e.message);});
  return()=>{live=false;};
 },[endpoint]);
 async function run(action:()=>Promise<void>){setBusy(true);setError('');setMessage('');try{await action();}catch(e){setError(e instanceof Error?e.message:'操作失败');}finally{setBusy(false);}}
 function field(key:keyof Config,value:string|boolean){setConfig(c=>({...c,[key]:value}));}
 const synced=status?.configured&&status.revision===status.syncedRevision&&!status.lastError;
 return <section className="teams-cloud-config"><h3>团队对象存储 {isOwner?<small> · 你是团长</small>:null}</h3>
  <p className="meta">由团长配置 OSS、COS 或 S3，全体成员共用。需求、PRD、原型及项目数据自动同步到团队专属目录；团队服务保留数据库供检索与协作。个人工作区的数据仍保存在本机。</p>
  {error?<p className="form-error" role="alert">{error}</p>:null}
  {status?<p className="meta" role="status">{!status.configured?'尚未配置对象存储':synced?`已同步${status.lastSyncedAt?' · '+new Date(status.lastSyncedAt).toLocaleString():''}`:status.lastError?`同步失败：${status.lastError}`:'有待同步的数据'}{status.configured?` · ${status.provider?.toUpperCase()} / ${status.bucket}`:''}</p>:<p className="meta">正在读取存储配置…</p>}
  {message?<p role="status">{message}</p>:null}
  {isOwner?<form onSubmit={e=>{e.preventDefault();void run(async()=>{const next=await teamCloudApi<Status>(endpoint,{method:'PUT',body:JSON.stringify(config)});setStatus(next);setConfig(c=>({...c,accessKeySecret:''}));setMessage(next.lastError?'配置已保存，数据同步失败，请检查后重试。':next.revision===next.syncedRevision?'配置已保存，团队数据已同步。':'配置已保存，团队数据正在同步。');});}}>
   <div className="team-storage-fields">
    <label className="field">存储服务<select disabled={busy} value={config.provider} onChange={e=>{const provider=e.target.value as Config['provider'];setConfig(c=>({...c,provider,endpoint:provider==='oss'?'https://oss-cn-hangzhou.aliyuncs.com':provider==='cos'?'https://cos.ap-guangzhou.myqcloud.com':'https://s3.us-east-1.amazonaws.com',region:provider==='oss'?'cn-hangzhou':provider==='cos'?'ap-guangzhou':'us-east-1',accessKeySecret:'',pathStyle:false}));}}><option value="oss">阿里云 OSS</option><option value="cos">腾讯云 COS</option><option value="s3">Amazon S3 / S3 兼容</option></select></label>
    {(['endpoint','bucket','region','prefix','accessKeyId','accessKeySecret'] as const).map(key=><label className="field" key={key}>{({endpoint:'Endpoint（HTTPS）',bucket:config.provider==='cos'?'Bucket（含 APPID）':'Bucket',region:'Region',prefix:'目录前缀',accessKeyId:config.provider==='cos'?'SecretId':'AccessKey ID',accessKeySecret:config.provider==='cos'?'SecretKey':'AccessKey Secret'})[key]}<input disabled={busy} required={key!=='accessKeySecret'||!status?.hasSecret} type={key==='accessKeySecret'?'password':key==='endpoint'?'url':'text'} autoComplete="off" value={config[key]} placeholder={key==='accessKeySecret'&&status?.hasSecret?'已保存，留空保持原密钥':''} onChange={e=>field(key,e.target.value)}/></label>)}
   </div>
   {config.provider==='s3'?<label><input type="checkbox" checked={config.pathStyle} disabled={busy} onChange={e=>field('pathStyle',e.target.checked)}/> 使用 Path Style（适用于部分 S3 兼容服务）</label>:null}
   <p className="meta">密钥加密保存在团队服务端，不向成员下发。保存时会先写入并读回测试文件；首次保存会同步本团队现有数据。</p>
   <div className="toolbar"><button type="button" className="btn" disabled={busy||!status} onClick={()=>void run(async()=>{await teamCloudApi(endpoint+'/test',{method:'POST',body:JSON.stringify(config)});setMessage('读写检测通过');})}>检测读写</button><button type="submit" className="btn btn-primary" disabled={busy||!status}>{busy?'处理中…':'保存并同步'}</button>{status?.configured?<button type="button" className="btn" disabled={busy} onClick={()=>void run(async()=>{setStatus(await teamCloudApi<Status>(endpoint+'/sync',{method:'POST'}));setMessage('团队数据已同步');})}>立即同步</button>:null}<button className="btn" type="button" disabled={busy} onClick={()=>void run(async()=>setStatus(await teamCloudApi<Status>(endpoint)))}>刷新状态</button></div>
  </form>:<p className="meta">仅团长可以修改存储配置。如需调整，请联系团长。</p>}
 </section>;
}
