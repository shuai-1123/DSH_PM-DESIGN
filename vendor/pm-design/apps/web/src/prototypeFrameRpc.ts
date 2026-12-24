/** Only data responses from this exact frame are accepted; never execute returned code. */
export function requestPrototypeFrame(frame:HTMLIFrameElement,action:string):Promise<unknown>{
 const id=crypto.randomUUID();
 return new Promise((resolve,reject)=>{
  const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',receive);};
  const receive=(event:MessageEvent)=>{if(event.source!==frame.contentWindow||event.data?.type!=='pm-runtime-result'||event.data?.id!==id)return;cleanup();event.data.error?reject(new Error(String(event.data.error))):resolve(event.data.result);};
  const timer=setTimeout(()=>{cleanup();reject(new Error('原型操作超时，请重试'));},90000);
  window.addEventListener('message',receive);frame.contentWindow?.postMessage({type:'pm-runtime-request',id,action},'*');
 });
}
