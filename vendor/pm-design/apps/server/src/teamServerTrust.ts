import {createHash} from 'node:crypto';
const sessions=new Map<string,number>();
const identities=new Map<string,{teamId:string;serverId:string;teamName?:string;userId?:string}>();
const latest=new Map<string,{token:string;expiresAt:number}>();
const scopeKey=(base:string,identity:{teamId:string;serverId:string;userId?:string})=>JSON.stringify([base,identity.teamId,identity.serverId,identity.userId]);
const key=(base:string,token:string)=>base+'|'+createHash('sha256').update(token).digest('hex');
export function rememberTeamServerSession(base:string,token:string,expiresAt:number,identity?:{teamId:string;serverId:string;teamName?:string;userId?:string}){
 if(!Number.isFinite(expiresAt)||expiresAt<=Date.now())throw new Error('团队会话已过期');
 for(const [id,expires] of sessions)if(expires<=Date.now()){sessions.delete(id);identities.delete(id);}
 if(sessions.size>=256){const oldest=sessions.keys().next().value!;sessions.delete(oldest);identities.delete(oldest); }
 for(const [id,value] of latest)if(value.expiresAt<=Date.now())latest.delete(id);
 if(identity?.userId){const id=scopeKey(base,identity);if(latest.size>=256&&!latest.has(id))latest.delete(latest.keys().next().value!);const cappedExpiry=Math.min(expiresAt,Date.now()+15*60*1000);const current=latest.get(id);if(!current||cappedExpiry>=current.expiresAt)latest.set(id,{token,expiresAt:cappedExpiry});}
 if(identity)identities.set(key(base,token),identity);
 sessions.set(key(base,token),Math.min(expiresAt,Date.now()+15*60*1000));
}
export function trustedTeamServerSession(base:string,token:string){return (sessions.get(key(base,token))||0)>Date.now();}

export function trustedTeamIdentity(base:string,token:string){return trustedTeamServerSession(base,token)?identities.get(key(base,token)):undefined;}

/** Capture authority while valid; replacement tokens must be independently platform-verified for the exact same identity. */
export function createTeamSessionTokenResolver(base:string,token:string,userId:string):()=>string {
 const identity=trustedTeamIdentity(base,token);
 if(!identity?.userId||identity.userId!==userId)return()=>token;
 const id=scopeKey(base,identity);
 return()=>{const next=latest.get(id);if(next&&next.expiresAt>Date.now()&&trustedTeamServerSession(base,next.token))return next.token;if(trustedTeamServerSession(base,token))return token;throw new Error('团队会话已过期或续期未完成，生成结果尚未保存；请刷新团队会话后恢复保存，无需重新生成');};
}
