import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
export type StorageAction='status'|'configure'|'test'|'sync';
type Binding={teamId:string;serverId:string;ownerId:string;secret:string};
const signature=(secret:string,value:unknown)=>createHmac('sha256',secret).update(JSON.stringify(value)).digest('hex');
export function signStorageCommand(binding:Binding,action:StorageAction,body:unknown={}) {
 const payload={teamId:binding.teamId,serverId:binding.serverId,ownerId:binding.ownerId,action,body,issuedAt:Date.now(),nonce:randomBytes(24).toString('hex')};
 return {...payload,proof:signature(binding.secret,payload)};
}
/** Commands authorize only storage configuration; they never grant project access. */
export function createStorageCommandVerifier(){
 const seen=new Map<string,number>();
 return(binding:Binding,input:any)=>{
  const {teamId,serverId,ownerId,action,body,issuedAt,nonce,proof}=input||{};
  if(teamId!==binding.teamId||serverId!==binding.serverId||ownerId!==binding.ownerId||!['status','configure','test','sync'].includes(action)||!Number.isFinite(issuedAt)||Math.abs(Date.now()-issuedAt)>60000||typeof nonce!=='string'||!/^[a-f0-9]{48}$/.test(nonce)||typeof proof!=='string'||!/^[a-f0-9]{64}$/.test(proof))throw new Error('存储配置授权无效或已过期');
  const expected=signature(binding.secret,{teamId,serverId,ownerId,action,body,issuedAt,nonce});
  if(!timingSafeEqual(Buffer.from(proof),Buffer.from(expected)))throw new Error('存储配置签名无效');
  for(const [key,time] of seen)if(time<Date.now()-60000)seen.delete(key);
  if(seen.has(nonce))throw new Error('存储配置请求已处理，请重新提交');
  if(seen.size>=10000)throw new Error('存储配置请求过多，请稍后重试');
  seen.set(nonce,Date.now());
  return {action:action as StorageAction,body};
 };
}
