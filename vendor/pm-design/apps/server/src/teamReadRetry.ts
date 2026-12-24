import {setTimeout as delay} from 'node:timers/promises';
const transientCodes=new Set(['ECONNRESET','EPIPE','ETIMEDOUT','ECONNREFUSED','EAI_AGAIN']);
export function isTeamNetworkFailure(error:unknown):boolean{
 const value=error as {code?:string;cause?:{code?:string}}|null;
 return transientCodes.has(value?.code||value?.cause?.code||'');
}
/** Writes retry only when TLS failed before any application bytes could be sent. */
export async function retryTeamRead<T>(operation:()=>Promise<T>,method:string,signal?:AbortSignal):Promise<T>{
 const read=['GET','HEAD'].includes(method.toUpperCase());
 const attempts=5;
 for(let attempt=0;;attempt++){
  signal?.throwIfAborted();
  try{return await operation();}catch(error){
   if(attempt+1>=attempts||signal?.aborted||!isTeamNetworkFailure(error)||(!read&&(error as {requestNotSent?:boolean})?.requestNotSent!==true))throw error;
   await delay(Math.min(500*2**attempt,4000),undefined,{signal});
  }
 }
}
