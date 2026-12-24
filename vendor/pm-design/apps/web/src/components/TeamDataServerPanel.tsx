import {TeamOssPanel,type TeamOssHandle} from "./TeamOssPanel";
import {TeamServerUpdates} from './TeamServerUpdates';
import {TeamStorageOperations} from './TeamStorageOperations';
import {TeamDeploymentGuide} from './TeamsDeploymentGuide';
import {useEffect,useState,useId,useRef} from 'react';
import {teamCloudApi} from '../api';
type Status={configured:boolean;baseUrl?:string;serverId?:string;ready?:boolean};
export function TeamDataServerPanel({teamId,isOwner}:{teamId:string;isOwner:boolean}){
 const [status,setStatus]=useState<Status|null>(null),[url,setUrl]=useState(''),[pairingKey,setPairingKey]=useState('');
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [guideOpen,setGuideOpen]=useState(false);
 const [configRevision,setConfigRevision]=useState(0);
 const formId=useId();
 const storageRef=useRef<TeamOssHandle>(null);
 const serverChanged=!status?.configured||url.trim().replace(/\/+$/,'')!==status.baseUrl;
 const endpoint=`/api/teams/${encodeURIComponent(teamId)}/data-server`;
 async function load(){setLoading(true);setError('');try{const value=await teamCloudApi<Status>(endpoint);setStatus(value);setUrl(value.configured?value.baseUrl||'':'');setConfigRevision(value=>value+1);}catch(e){setError(e instanceof Error?e.message:'读取服务器配置失败');}finally{setLoading(false);}}
 useEffect(()=>{let live=true;setLoading(true);setStatus(null);setUrl('');setPairingKey('');setError('');setMessage('');
  teamCloudApi<Status>(endpoint).then(value=>{if(live){setStatus(value);setUrl(value.configured?value.baseUrl||'':'');}}).catch(e=>{if(live)setError(e instanceof Error?e.message:'读取失败');}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};
 },[endpoint]);
 async function run(action:()=>Promise<void>){setBusy(true);setError('');setMessage('');try{await action();}catch(e){setError(e instanceof Error?e.message:'操作失败');}finally{setBusy(false);}}
 return <section className="teams-cloud-config"><div className="team-server-heading"><h3>团队数据服务器</h3><span className={`team-server-badge ${status?.configured?'is-connected':''}`}>{loading?'读取中':status?.configured?'已绑定':status?'待配置':'读取失败'}</span></div>
  <p className="meta">团队成员共享使用已绑定服务器，团长可选择服务器本地存储、阿里云 OSS 或腾讯云 COS。</p>
  {loading?<p role="status">正在读取服务器配置…</p>:status?<p className="meta">{status.configured?`已绑定：${status.baseUrl}`:'尚未绑定团队服务器'}</p>:null}
  {error?<p className="form-error" role="alert">{error}</p>:null}
  {message?<p className="team-server-success" role="status">{message}</p>:null}

  {isOwner?<form id={formId} autoComplete="off" onSubmit={event=>{event.preventDefault();void run(async()=>{
   if(!storageRef.current?.ready())throw new Error('存储配置正在加载或检测，请稍后保存');
   if(!storageRef.current.confirmChange())return;
   const current=await teamCloudApi<Status>(endpoint);
   if(current.configured&&url.trim().replace(/\/+$/,'')!==current.baseUrl&&!window.confirm('更换服务器不会迁移已有数据。请先完成数据迁移，再确认绑定新服务器。是否继续？'))return;
   const changed=!current.configured||url.trim().replace(/\/+$/,'')!==current.baseUrl;
   const saveConnection=()=>teamCloudApi<Status>(endpoint,{method:'PUT',body:JSON.stringify({baseUrl:url.trim(),pairingKey})});
   const targetChanged=changed||current.serverId!==status?.serverId||current.baseUrl!==status?.baseUrl;
   let value:Status;
   if(changed){
    value=await saveConnection();
    try{await storageRef.current!.save(targetChanged);}catch(error){throw new Error(`服务器连接已保存，部署模式保存失败：${error instanceof Error?error.message:'请重试'}`);}
   }else{
    // Save the storage fix before probing; a broken OSS connection must not block switching back to local.
    await storageRef.current!.save(targetChanged);
    try{value=await saveConnection();}catch(error){throw new Error(`部署配置已处理，服务器连接检测未通过：${error instanceof Error?error.message:'请重试'}`);}
   }
   setStatus(value);setConfigRevision(value=>value+1);setPairingKey('');setMessage('服务器连接已保存并通过检测。');
  });}}>
   <h4 className="team-server-form-title">服务器连接配置</h4>
   <TeamOssPanel ref={storageRef} teamId={teamId} serverId={status?.serverId} serverBase={status?.baseUrl} refreshKey={configRevision} configured={Boolean(status?.configured)} targetChanged={serverChanged} disabled={busy||loading}/>
   <div className="team-server-fields"><label className="field">服务器地址（HTTPS）<input type="url" name={`${formId}-server-address`} autoComplete="off" value={url} required disabled={busy||loading} placeholder="https://team.example.com" onChange={e=>setUrl(e.target.value)}/></label>
   <label className="field">部署配对密钥<input type="password" name={`${formId}-pairing-key`} autoComplete="new-password" value={pairingKey} required={!status?.configured||url.trim().replace(/\/+$/,'')!==status.baseUrl} disabled={busy||loading} placeholder={status?.configured?'当前服务器已配对，留空检测连接':'填写部署时生成的配对密钥'} onChange={e=>setPairingKey(e.target.value)}/></label></div>
  </form>:!isOwner&&status?<p className="meta">仅团长可以配置服务器，成员直接使用已绑定的地址。</p>:null}
  <div className="toolbar" style={{flexWrap:"nowrap",overflowX:"auto"}}>{isOwner?<button className="btn btn-primary" style={{flexShrink:0,whiteSpace:"nowrap"}} disabled={busy||loading} type="submit" form={formId}>{busy?'正在保存并检测…':'保存并检测服务器'}</button>:null}{status?.configured?<button className="btn" disabled={busy||loading} onClick={()=>void run(async()=>{const value=await teamCloudApi<Status>(endpoint+'/test',{method:'POST'});setStatus(value);setConfigRevision(value=>value+1);setMessage('服务器身份、数据库与文件目录检测通过');})}>检测连接</button>:null}<button className="btn" disabled={busy||loading} style={{flexShrink:0,whiteSpace:"nowrap"}} onClick={()=>void load()}>重新加载配置</button></div>
  {isOwner?<div className="team-deployment-help">
   <div className="team-deployment-help-head"><div><h3>部署团队服务器</h3><p className="meta">团长部署一次，所有成员共享使用。</p></div><div className="toolbar">
    <a className="btn" href={`${import.meta.env.BASE_URL}downloads/pm-design-team-server.zip`} download="pm-design-team-server.zip">下载部署包</a>
    <button type="button" className="btn" aria-expanded={guideOpen} aria-controls="team-deployment-guide" onClick={()=>setGuideOpen(value=>!value)}>{guideOpen?'收起部署教程':'查看部署教程'}</button>
   </div></div>
   {guideOpen?<div id="team-deployment-guide" className="team-deployment-guide">
    <TeamDeploymentGuide/>
   </div>:null}
  </div>:null}
  {isOwner&&status?.configured?<TeamServerUpdates teamId={teamId}/>:null}
  {isOwner&&status?.configured?<TeamStorageOperations teamId={teamId} refreshKey={configRevision}/>:null}
 </section>;
}
