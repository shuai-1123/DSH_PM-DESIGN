import {apiToken,apiUrl} from './api';
export type DrawingChatEntry={role:'user'|'assistant';text:string};
export type DrawingChatEvent={type:string;text?:string;message?:string;source?:string};
export function drawingStreamSummary(text:string){return text.split(/<artifact\b|```|\{\s*"v"\s*:/i)[0].trim().slice(0,2000);}
export async function streamDrawingChat(body:{kind:'mindmap'|'flowchart';source:string;message:string;agent:string;history:DrawingChatEntry[]},onEvent:(event:DrawingChatEvent)=>void,signal:AbortSignal){
 const path='/api/agents/drawings/chat',token=apiToken(path);
 const response=await fetch(apiUrl(path),{method:'POST',signal,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)});
 if(!response.ok||!response.body){const data=await response.json().catch(()=>({}));throw new Error(data.error||`绘图请求失败（${response.status}）`);}
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',result=false;
 const dispatch=(frame:string)=>{const data=frame.split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');if(!data)return;const event=JSON.parse(data) as DrawingChatEvent;if(event.type==='error')throw new Error(event.message||'图稿生成失败');if(event.type==='result')result=true;onEvent(event);};
 try{while(true){const {value,done}=await reader.read();buffer+=done?decoder.decode():decoder.decode(value,{stream:true});let boundary:number;while((boundary=buffer.indexOf('\n\n'))>=0){dispatch(buffer.slice(0,boundary));buffer=buffer.slice(boundary+2);}if(done){if(buffer.trim())dispatch(buffer);break;}}if(!result)throw new Error('连接已结束，未收到完整图稿，原有内容已保留');}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
