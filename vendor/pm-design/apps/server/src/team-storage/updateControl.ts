import {randomUUID} from 'node:crypto';
const pending=new Map<string,{resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
process.on('message',(message:any)=>{if(message?.channel!=='team-updates')return;if(message.action==='activate'){process.env.PM_DESIGN_UPDATE_TRIAL='0';return;}const call=pending.get(message.id);if(!call)return;pending.delete(message.id);clearTimeout(call.timer);if(message.error)call.reject(Object.assign(new Error(message.error),{status:400}));else call.resolve(message.result);});
// A killed supervisor must never leave a second process writing the same database.
if(process.env.PM_DESIGN_UPDATE_SUPERVISED==='1')process.on('disconnect',()=>process.kill(process.pid,'SIGTERM'));
export async function updateControl(action:'status'|'policy'|'check',body?:unknown):Promise<any>{
 if(!process.send||process.env.PM_DESIGN_UPDATE_SUPERVISED!=='1'){
  if(action==='status')return {supported:false,reason:'请先升级一次团队部署包，并通过 start.cjs 启动，启用自动更新'};
  throw Object.assign(new Error('当前服务尚未启用自动更新器'),{status:409});
 }
 const id=randomUUID();return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(Object.assign(new Error('更新管理暂不可用'),{status:503}));},10000);pending.set(id,{resolve,reject,timer});process.send!({channel:'team-updates',id,action,body},error=>{if(error){pending.delete(id);clearTimeout(timer);reject(error);}});});
}
