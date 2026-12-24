import {api,getToken,getCloudApiBase} from './api';
type Status={agents:Array<{id:string;label:string;available:boolean;authOk:boolean|null}>;settings:{defaultAgent:string}};
let cached:{scope:string;at:number;value:Status}|null=null;
let pending:{scope:string;promise:Promise<Status>}|null=null;
export function loadStylePreviewAgents():Promise<Status> {
  const scope=JSON.stringify([getCloudApiBase(),getToken()]);
  if(cached?.scope===scope && Date.now()-cached.at<30_000) return Promise.resolve(cached.value);
  if(pending?.scope===scope) return pending.promise;
  const request=new AbortController();
  const deadline=setTimeout(()=>request.abort(),20_000);
  const promise=api<Status>('/api/agents/status',{signal:request.signal}).then(value=>{cached={scope,at:Date.now(),value};return value;}).finally(()=>{clearTimeout(deadline);if(pending?.promise===promise) pending=null;});
  pending={scope,promise};return promise;
}
