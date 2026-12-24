import type {PrototypeDelivery,PrototypeDeliveryResult} from '../../shared/xiaopDelivery';
import type {NewsReport} from '../../shared/newsReport';
import {prepareTeamDataRequest,apiToken,apiUrl,hybridCloudDataHeaders,xiaopCloudHeaders} from './api';
export type XiaopEvent={documentId?:string;delivery?:Omit<PrototypeDelivery,'content'>;savedProject?:PrototypeDeliveryResult;layout?:import('./xiaopPrototypeLayout').XiaopPrototypeLayout;characters?:number;callId?:string;description?:string;newsReport?:NewsReport;type:string;stage?:string;query?:string;provider?:string;sources?:{url:string;title:string;sourceId?:number;publishedAt?:string;verification?:string;note?:string}[];text?:string;message?:string;name?:string;status?:string;projectId?:string;documentType?:string;content?:string};
async function streamXiaopRequest(body:unknown,signal:AbortSignal,onEvent:(event:XiaopEvent)=>void,path='/api/xiaop/chat') {
 await prepareTeamDataRequest();
 const token=apiToken(path);
 const response=await fetch(apiUrl(path),{method:'POST',signal,headers:{'Content-Type':'application/json',Accept:'text/event-stream',...(token?{Authorization:`Bearer ${token}`} : {}),...hybridCloudDataHeaders(),...xiaopCloudHeaders()},body:JSON.stringify(body)});
 if(!response.ok) {const data=await response.json().catch(()=>({}));throw new Error(data.error || `小P暂不可用（${response.status}）`);}
 if(!response.body)throw new Error('服务未返回流式内容');
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',completed=false;
 try{while(true){const {done,value}=await reader.read();buffer+=done?decoder.decode():decoder.decode(value,{stream:true});let match:RegExpExecArray|null;
  while((match=/\r?\n\r?\n/.exec(buffer))){const block=buffer.slice(0,match.index);buffer=buffer.slice(match.index+match[0].length);const data=block.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n');if(!data)continue;const event=JSON.parse(data) as XiaopEvent;if(event.type==='done'||event.type==='error')completed=true;onEvent(event);}
  if(done)break;
 }if(!completed)throw new Error('连接已中断，回复可能不完整，请重试');}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}

export async function streamXiaop(body:unknown,signal:AbortSignal,onEvent:(event:XiaopEvent)=>void){
 return streamXiaopRequest(body,signal,onEvent);
}

export async function resumeXiaop(body:unknown,signal:AbortSignal,onEvent:(event:XiaopEvent)=>void){return streamXiaopRequest(body,signal,onEvent,'/api/xiaop/chat/resume');}
