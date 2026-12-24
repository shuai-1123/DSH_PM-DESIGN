import builtin from '../../../web/share-builtin.json' with {type:'json'};
export type PrototypeShareConfig={baseUrl:string;publishKey:string};
export function channelShareConfig():PrototypeShareConfig {
 return {baseUrl:String(process.env.PM_DESIGN_SHARE_SERVER||builtin.serverBaseUrl||'').trim().replace(/\/$/,''),publishKey:String(process.env.PM_DESIGN_SHARE_PUBLISH_KEY||builtin.publishKey||'').trim()};
}
/** Called only after a prototype Skill confirms saving. Read through the user's
 * authenticated project API, never directly query another user's project rows. */
export async function publishChannelPrototype(ownerUserId:string,projectId:string,read:(path:string)=>Promise<any>,signal:AbortSignal,config=channelShareConfig(),authorization="",teamBase=""){
 if(!ownerUserId||!projectId)throw new Error('缺少分享身份或项目');
 const project=await read(`/api/projects/${projectId}`);
 const doc=await read(`/api/projects/${projectId}/documents/prototype`);
 if(!doc.document?.content?.trim())throw new Error('已保存的原型为空');
 if(teamBase){
  const team=new URL(teamBase);
  if(team.protocol!=='https:'||team.username||team.password||team.origin!==teamBase.replace(/\/$/,''))throw new Error('团队预览地址无效');
  // Data has already been committed to this authenticated team server. Never
  // copy team content to the personal publishing service or expose its token.
  team.searchParams.set('project',projectId);
  return team.toString();
 }
 const base=new URL(config.baseUrl);
 if(!['https:','http:'].includes(base.protocol)||base.username||base.password||!config.publishKey)throw new Error('未配置有效的原型分享服务');
 const scopes=await read(`/api/projects/${projectId}/scope-bindings`);
 const response=await fetch(`${config.baseUrl}/api/share/publish`,{method:'POST',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(30000)]),headers:{'Content-Type':'application/json','X-Share-Publish-Key':config.publishKey,Authorization:authorization},body:JSON.stringify({ownerUserId,projectId,prototypeOnly:true,projectName:project.project?.name||'原型预览',projectDescription:project.project?.description||'',documents:{prototype:{content:doc.document.content,revision:doc.document.revision},requirements:{content:'',revision:0},prd:{content:'',revision:0}},bindings:scopes.bindings||[],navOrder:scopes.navOrder||[]})});
 const data=await response.json();
 if(!response.ok||typeof data.share?.token!=='string'||! /^[\w-]+$/.test(data.share.token))throw new Error('分享服务发布失败');
 // Build the URL from trusted configuration, not an arbitrary response URL.
 return `${config.baseUrl}/share/${encodeURIComponent(data.share.token)}`;
}
