import {isLegacyLocalStorage,OSS_UPGRADE_REQUIRED,storageManagementUnavailable,readBoundDeploymentMode} from '../teamStorageCompatibility';
import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react';
import {api,getTeamDataSession,isPersonalEdition,teamCloudApi} from '../api';
type Config={bucket:string;region:string;endpoint:string;prefix:string;accessKeyId:string;accessKeySecret:string};
type Status=Partial<Omit<Config,'accessKeySecret'>>&{provider?:'local'|'oss'|'cos';modeOnly?:boolean;storedProvider?:'oss'|'cos';supportedProviders?:string[];configured:boolean;hasSecret?:boolean;pending:number;syncing?:boolean;initialSync?:boolean;lastSyncedAt?:string;lastError?:string;objectPrefix?:string};
const empty=():Config=>({bucket:'',region:'',endpoint:'',prefix:'pm-design',accessKeyId:'',accessKeySecret:''});
export type TeamOssHandle={confirmChange:()=>boolean;save:(serverChanged:boolean)=>Promise<void>;ready:()=>boolean};
export const TeamOssPanel=forwardRef<TeamOssHandle,{teamId:string;configured?:boolean;serverId?:string;serverBase?:string;targetChanged?:boolean;disabled?:boolean;refreshKey?:number}>(function TeamOssPanel({teamId,configured=true,serverId,serverBase,targetChanged=false,disabled=false,refreshKey=0},ref){
 const available=configured;
 const endpoint=`/api/teams/${encodeURIComponent(teamId)}/data-server/storage`;
 const directStorage=!isPersonalEdition()&&getTeamDataSession()?.teamId===teamId&&getTeamDataSession()?.serverId===serverId;
 const request=<T,>(suffix='',options:RequestInit={},forceCloud=false)=>!forceCloud&&directStorage?api<T>('/api/storage/oss'+suffix,options):teamCloudApi<T>(endpoint+suffix,options);
 const [status,setStatus]=useState<Status|null>(null),[draft,setDraft]=useState<Config>(empty),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [mode,setMode]=useState<'local'|'oss'|'cos'|''>('');
 const [ossUnsupported,setOssUnsupported]=useState(false);
 const [managementUnavailable,setManagementUnavailable]=useState('');
 const isCos=mode==='cos';
 const cloudMode=mode==='oss'||mode==='cos';
 const cosUpgrade=mode==='cos'&&Boolean(status)&&!status?.supportedProviders?.includes('cos');
 const matchingSecret=Boolean(status?.hasSecret&&(status.storedProvider||status.provider)===mode&&!targetChanged&&status.bucket===draft.bucket&&status.region===draft.region&&status.accessKeyId===draft.accessKeyId);
 const generation=useRef(0);
 const dirty=useRef(false);
 const loadedIdentity=useRef('');
 useEffect(()=>{const controller=new AbortController();const id=++generation.current,identity=`${teamId}:${serverId||''}`;const sameServer=loadedIdentity.current===identity;loadedIdentity.current=identity;if(!sameServer){setStatus(null);setOssUnsupported(false);setManagementUnavailable('');setMode('');setDraft(empty());dirty.current=false;}setError('');setMessage('');setBusy(false);setLoading(available&&!sameServer);
  if(available)void request<Status>('',{signal:controller.signal}).then(value=>{if(id!==generation.current)return;setStatus(value);setOssUnsupported(false);setManagementUnavailable('');if(!dirty.current)setMode(value.provider==='cos'?'cos':value.provider==='oss'?'oss':'local');if(!dirty.current&&value.bucket)setDraft({...empty(),bucket:value.bucket||'',region:value.region||'',endpoint:value.endpoint||'',prefix:value.prefix||'pm-design',accessKeyId:value.accessKeyId||''});}).catch(async e=>{if(id!==generation.current)return;const unavailable=storageManagementUnavailable(e,directStorage);if(unavailable){setManagementUnavailable(unavailable);
   const actual=serverBase?await readBoundDeploymentMode(serverBase,controller.signal).catch(()=>null):null;
   if(id!==generation.current)return;
   if(actual){setStatus({provider:actual,modeOnly:true,configured:actual!=='local',pending:0,supportedProviders:actual==='cos'?['local','oss','cos']:actual==='oss'?['local','oss']:['local']});if(!dirty.current)setMode(actual);}
   else if(!dirty.current&&(!sameServer||!status))setMode('');
  }else if(isLegacyLocalStorage(e,directStorage)){setManagementUnavailable('');setOssUnsupported(true);setStatus({provider:'local',configured:false,pending:0});if(!dirty.current)setMode('local');}else{setManagementUnavailable('');setError(e.message);}}).finally(()=>{if(id===generation.current)setLoading(false);});
  return()=>{generation.current++;controller.abort();};
 },[teamId,available,serverId,serverBase,refreshKey,directStorage]);
 useEffect(()=>{
  if(!available||!status?.configured||!(status.pending||status.syncing||status.initialSync))return;
  const id=generation.current,controller=new AbortController();let pending=false;
  const timer=setInterval(()=>{if(pending||document.hidden)return;pending=true;void request<Status>('',{signal:controller.signal}).then(value=>{if(id===generation.current&&!controller.signal.aborted)setStatus(value);}).catch(e=>{if(id===generation.current&&!controller.signal.aborted)setError(e.message);}).finally(()=>{pending=false;});},3000);
  return()=>{clearInterval(timer);controller.abort();};
 },[teamId,available,serverId,refreshKey,directStorage,status?.configured,status?.pending,status?.syncing,status?.initialSync]);
 const update=(key:keyof Config,value:string)=>{dirty.current=true;setDraft(previous=>({...previous,[key]:value,...(['region','bucket'].includes(key)?{endpoint:''}:{})}));};
 async function run(action:()=>Promise<void>){const id=generation.current;setBusy(true);setError('');setMessage('');try{await action();}catch(e){if(id===generation.current)setError(e instanceof Error?e.message:'操作失败');}finally{if(id===generation.current)setBusy(false);}}
 useImperativeHandle(ref,()=>({
  ready:()=>!loading&&!busy,
  confirmChange:()=>{if(!available&&!mode)throw new Error('请先选择部署模式');return !dirty.current||!status?.configured||window.confirm(mode==='local'?'切回服务器本地存储后将停止对象存储同步，旧桶数据保留。确认切换？':'保存配置后会重新同步当前团队数据到指定存储桶。旧桶数据不会删除，首次同步完成前暂停新增写入。是否继续？');},
  save:async(serverChanged:boolean)=>{
   if(!mode)return;
   if(!dirty.current&&!serverChanged)return;
   if(managementUnavailable&&(cloudMode||dirty.current)){if(mode==='local'&&status?.provider==='local'){dirty.current=false;return;}throw new Error(managementUnavailable+'当前部署模式未修改。');}
   if(ossUnsupported&&!serverChanged){if(mode!=='local')throw new Error(mode==='cos'?'腾讯云 COS 需要更新团队服务器部署包至 1.5.0 或更新版本':OSS_UPGRADE_REQUIRED);dirty.current=false;return;}
   if(cosUpgrade&&!serverChanged)throw new Error('腾讯云 COS 需要更新团队服务器部署包至 1.5.0 或更新版本');
   // A newly paired server already defaults to local storage. Do not force an OSS API call.
   if(!dirty.current&&serverChanged&&!status&&mode==='local')return;
   const id=++generation.current;
   const value=await request<Status>('',{method:'PUT',body:JSON.stringify(mode==='local'?{provider:'local'}:{...draft,provider:mode})},serverChanged);
   if(id!==generation.current)throw new Error('配置目标已变更，请重试');
   setStatus(value);dirty.current=false;setDraft(previous=>({...previous,accessKeySecret:''}));
  },
 }));
 return <section className="team-oss-panel" style={{marginTop:20,marginBottom:24}}>
  <div className="team-server-heading"><span className={`team-server-badge ${status?.configured&&!status.pending&&!status.lastError?'is-connected':''}`}>{!available?'未绑定':loading?'读取中':managementUnavailable&&!status?'存储模式待确认':status?.configured?status.initialSync?'首次同步中':status.pending?'待同步':status.lastError?'同步异常':'已启用':'服务器存储'}</span></div>
  {ossUnsupported&&mode==='oss'&&!targetChanged&&<p className="form-error" role="alert">{OSS_UPGRADE_REQUIRED}</p>}
  {cosUpgrade&&!managementUnavailable&&!targetChanged&&<p className="form-error" role="alert">腾讯云 COS 需要更新团队服务器部署包至 1.5.0 或更新版本</p>}
  {managementUnavailable&&<p className={cloudMode?"form-error":"meta"} role={cloudMode?"alert":"status"}>{status?.modeOnly?'服务器已绑定，已读取当前部署模式；修改云存储配置需更新账号平台。':`${available?'服务器已绑定。':''}${managementUnavailable}`}</p>}
  {error&&<p className="form-error" role="alert">{error}</p>}{message&&<p className="team-server-success" role="status">{message}</p>}
  {status?.configured&&!status.modeOnly&&<div role="status"><p className="meta">待同步 {status.pending} 条{status.lastSyncedAt?' · 最近同步 '+new Date(status.lastSyncedAt).toLocaleString():''}</p>{status.objectPrefix&&<p className="meta" style={{overflowWrap:'anywhere'}}>存储目录：{status.objectPrefix}</p>}{status.lastError&&<p className="form-error">{status.lastError}</p>}</div>}
   <label className="field" style={{marginTop:16}}>部署模式<select className="team-deployment-mode-select" value={mode} disabled={disabled||loading||busy} onChange={e=>{const next=e.target.value as 'local'|'oss'|'cos';dirty.current=true;setMode(next);if(next!=='local'&&next!==mode){const saved=(status?.storedProvider||status?.provider)===next;setDraft(saved?{...empty(),bucket:status?.bucket||'',region:status?.region||'',endpoint:status?.endpoint||'',prefix:status?.prefix||'pm-design',accessKeyId:status?.accessKeyId||''}:empty());}}}>{!mode&&<option value="" disabled>{!available?'未绑定，请选择部署模式':loading?'正在读取部署模式…':'部署模式读取失败，请重试'}</option>}<option value="local">团队服务器本地存储</option><option value="oss">阿里云 OSS 存储</option><option value="cos">腾讯云 COS 存储</option></select></label>
   {cloudMode&&<div className="team-server-fields" style={{marginTop:16}}>
    <label className="field">Bucket<input value={draft.bucket} onChange={e=>update('bucket',e.target.value)} placeholder={isCos?"examplebucket-1250000000":"my-team-bucket"} disabled={disabled||loading||busy} required/></label>
    <label className="field">Region<input value={draft.region} onChange={e=>update('region',e.target.value)} placeholder={isCos?"ap-guangzhou":"cn-hangzhou"} disabled={disabled||loading||busy} required/></label>
    <label className="field">Endpoint（HTTPS）<input type="url" value={draft.endpoint} onChange={e=>update('endpoint',e.target.value)} placeholder={isCos?(draft.bucket&&draft.region?`https://${draft.bucket}.cos.${draft.region}.myqcloud.com`:'填写 Bucket 和 Region 后可留空自动生成'):(draft.region?`https://oss-${draft.region}.aliyuncs.com`:'填写 Region 后可留空自动生成')} disabled={disabled||loading||busy}/></label>
    <p className="meta">多个团队可以填写相同的 Bucket 和目录前缀，系统会按团队 ID 和服务器 ID 自动分目录，分别保存数据。</p>
    <label className="field">目录前缀<input value={draft.prefix} onChange={e=>update('prefix',e.target.value)} disabled={disabled||loading||busy} required/></label>
    <label className="field">{isCos?'SecretId':'AccessKey ID'}<input autoComplete="off" value={draft.accessKeyId} onChange={e=>update('accessKeyId',e.target.value)} disabled={disabled||loading||busy} required/></label>
    <label className="field">{isCos?'SecretKey':'AccessKey Secret'}<input type="password" autoComplete="new-password" value={draft.accessKeySecret} onChange={e=>update('accessKeySecret',e.target.value)} placeholder={matchingSecret?'已保存，保持原密钥可留空':isCos?'填写 CAM SecretKey':'填写 RAM 访问密钥'} disabled={disabled||loading||busy} required={!matchingSecret}/></label>
   </div>}
   <div className="toolbar" style={{marginTop:16,flexWrap:'wrap'}}>
    {cloudMode&&<button className="btn" type="button" disabled={Boolean(managementUnavailable)||ossUnsupported||cosUpgrade||!available||targetChanged||disabled||loading||busy} onClick={()=>void run(async()=>{const id=generation.current;await request('/test',{method:'POST',body:JSON.stringify({...draft,provider:mode})});if(id!==generation.current)return;setMessage(`${isCos?'COS':'OSS'} 写入、读回和删除检测通过。`);})}>检测读写</button>}

    {status?.configured&&!status.modeOnly&&<button className="btn" type="button" disabled={disabled||busy||targetChanged||status.syncing} onClick={()=>void run(async()=>{const id=generation.current;const value=await request<Status>('/sync',{method:'POST'});if(id!==generation.current)return;setStatus(value);setMessage('已重新开始 对象存储同步。');})}>重试同步</button>}
   </div>
 </section>;
});
