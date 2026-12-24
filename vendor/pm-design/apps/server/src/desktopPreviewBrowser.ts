import {randomUUID} from 'node:crypto';
import type {Browser} from 'playwright-core';
import {PreviewBrowserUnavailableError} from './prototypePreviewAvailability.js';
export function desktopPreviewResponseError(message:string){
 return /预览验收已结束|不支持的预览操作|(?:Object|WebContents|Render frame).*destroyed|Target closed|Session closed|debugger is not attached|ERR_IPC_CHANNEL_CLOSED|EPIPE/i.test(message)
  ? new PreviewBrowserUnavailableError('桌面预览连接不可用：'+message) : new Error(message);
}
/** Minimal Playwright-compatible transport over the desktop's private process IPC.
 * Prototype evaluation happens only in the desktop's sandboxed renderer. */
export async function desktopPreviewBrowser(signal?:AbortSignal){
 const pending=new Map<string,{resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
 const receive=(message:any)=>{if(message?.type!=='pm-preview-response')return;const task=pending.get(message.id);if(!task)return;pending.delete(message.id);clearTimeout(task.timer);message.error?task.reject(desktopPreviewResponseError(message.error)):task.resolve(message.value);};
 process.on('message',receive);
 const windowId=randomUUID();let closed=false;
 const request=(op:string,...args:any[]):Promise<any>=>new Promise((resolve,reject)=>{
  const id=randomUUID();
  const timer=setTimeout(()=>{pending.delete(id);const error=new PreviewBrowserUnavailableError('桌面预览连接响应超时');reject(error);},6000);
  pending.set(id,{resolve,reject,timer});
  if(!process.connected||!process.send){clearTimeout(timer);pending.delete(id);reject(new PreviewBrowserUnavailableError('桌面预览连接已断开'));return;}
  process.send({type:'pm-preview-request',id,windowId,op,args},error=>{if(error){clearTimeout(timer);pending.delete(id);reject(new PreviewBrowserUnavailableError('桌面预览连接发送失败：'+error.message));}});
 });
 const close=async()=>{if(closed)return;closed=true;try{if(windowId&&process.connected)await request('close');}finally{process.removeListener('message',receive);process.removeListener('disconnect',disconnected);signal?.removeEventListener('abort',aborted);for(const task of pending.values()){clearTimeout(task.timer);task.reject(new PreviewBrowserUnavailableError('桌面预览连接已结束'));}pending.clear();}};
 const aborted=()=>{void close();};const disconnected=()=>{void close();};
 process.once('disconnect',disconnected);signal?.addEventListener('abort',aborted,{once:true});
 try{signal?.throwIfAborted();await request('open');signal?.throwIfAborted();}catch(error){await close();throw error;}
 const page=createDesktopPreviewPage(request);
 // Only the private probe's existing page/locator subset is exposed by this adapter.
 return {close,newContext:async()=>({route:async()=>{},on:()=>{},newPage:async()=>page})} as unknown as Pick<Browser,'close'|'newContext'>;
}

/** Shared probe contract, injectable transport for regression tests. */
export function createDesktopPreviewPage(request:(op:string,...args:any[])=>Promise<any>){
 const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
 const evaluate=(fn:Function,arg?:any)=>request('evaluate',`(${fn.toString()})(${JSON.stringify(arg)??'undefined'})`);
 const errors:Array<(error:Error)=>void>=[];
 const checkErrors=async()=>{for(const message of await request('errors'))for(const callback of errors)callback(new Error(message));};
 const roleSelector=(role:string)=>role==='link'?'a[href],[role="link"]':'button,[role="button"],input[type="button"],input[type="submit"]';
 const roleFilter=(find:string,options:{name:RegExp})=>`(${find}).filter(e=>new RegExp(${JSON.stringify(options.name.source)},${JSON.stringify(options.name.flags)}).test((e.getAttribute('aria-label')||e.textContent||'').trim()))`;
 const expressions=new WeakMap<object,string>();
 const makeLocator=(find:string):any=>{
  const one=`(${find})[0]`;
  const evalCode=(code:string)=>request('evaluate',code);
  const result:any={
   count:()=>evalCode(`(${find}).length`),
   evaluateAll:(fn:Function,arg?:unknown)=>evalCode(`(${fn.toString()})(${find},${JSON.stringify(arg)??'undefined'})`),
   nth:(n:number)=>makeLocator(`(${find}).slice(${n},${n+1})`),first:()=>makeLocator(`(${find}).slice(0,1)`),
   locator:(selector:string)=>makeLocator(`Array.from(new Set((${find}).flatMap(e=>Array.from(e.querySelectorAll(${JSON.stringify(selector)})))))`),
   getByRole:(role:string,options:{name:RegExp})=>makeLocator(roleFilter(`Array.from(new Set((${find}).flatMap(e=>Array.from(e.querySelectorAll(${JSON.stringify(roleSelector(role))})))))`,options)),
   or:(other:object)=>makeLocator(`Array.from(new Set([...(${find}),...(${expressions.get(other)||'[]'})])).sort((a,b)=>a===b?0:(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1))`),
   innerText:()=>evalCode(`(()=>{const e=${one};if(!e)throw new Error('原型检查目标不存在');return e.innerText||''})()`),
   innerHTML:()=>evalCode(`(()=>{const e=${one};if(!e)throw new Error('原型检查目标不存在');return e.innerHTML||''})()`),
   allTextContents:()=>evalCode(`(${find}).map(e=>e.textContent||'')`),
   getAttribute:(name:string)=>evalCode(`(${one})?.getAttribute(${JSON.stringify(name)})??null`),
   isEnabled:()=>evalCode(`!!(${one})&&!(${one}).matches(':disabled,[aria-disabled="true"]')`),
   isVisible:()=>evalCode(`(()=>{const e=${one};return !!e&&e.getClientRects().length>0&&!['hidden','collapse'].includes(getComputedStyle(e).visibility)})()`),
   fill:async(value:string)=>{await evalCode(`(()=>{const e=${one};if(!e||e.matches(':disabled,[readonly]')||e.type==='file')throw new Error('控件不能填写');e.focus();if(e.isContentEditable)e.textContent=${JSON.stringify(value)};else {const p=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,${JSON.stringify(value)});}e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);},
   selectOption:async(value:string)=>{await evalCode(`(()=>{const e=${one};if(!(e instanceof HTMLSelectElement)||!Array.from(e.options).some(o=>o.value===${JSON.stringify(value)}))throw new Error('选项不存在');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);},
   press:async(value:string)=>{await evalCode(`(${one})?.focus()`);await request('press',{key:value});},
   hover:async()=>{const rect=await evalCode(`(()=>{const e=${one};if(!e)return null;e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);if(!rect)throw new Error('悬浮交互验收失败：目标元素不存在');await request('hover',rect);},
   click:async()=>{
    const end=Date.now()+5000;let previous:any;let stable=0;
    while(Date.now()<end){
     const rect=await evalCode(`(()=>{const e=${one};if(!e)return null;e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const hit=document.elementFromPoint(x,y);return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&!e.matches(':disabled,[aria-disabled="true"]')&&hit&&(hit===e||e.contains(hit))?{x,y,w:r.width,h:r.height}:null})()`);
     if(rect&&previous&&Object.keys(rect).every(key=>Math.abs(rect[key]-previous[key])<0.01)){if(++stable>=2){await request('click',rect);return;}}else stable=0;
     previous=rect;await wait(50);
    }
    const error=new Error('预览控件不可点击或动画未稳定');error.name='TimeoutError';throw error;
   },
  };
  const guarded=new Proxy(result,{get(target,key){if(typeof key==='string'&&!(key in target)&&key!=='then'&&key!=='toJSON')throw new PreviewBrowserUnavailableError('桌面验收适配器不支持方法：'+key);return Reflect.get(target,key);}});expressions.set(guarded,find);return guarded;
 };
 const locator=(selector:string)=>makeLocator(`Array.from(document.querySelectorAll(${JSON.stringify(selector)}))`);
 const page={screenshot:async()=>Buffer.from(await request('screenshot'),'base64'),mouse:{move:(x:number,y:number)=>request('hover',{x,y})},getByRole:(role:string,options:{name:RegExp})=>makeLocator(roleFilter(`Array.from(document.querySelectorAll(${JSON.stringify(roleSelector(role))}))`,options)),setDefaultTimeout:()=>{},on:(event:string,callback:(error:Error)=>void)=>{if(event==='pageerror')errors.push(callback);},
  goto:async()=>{await request('reset','');},setContent:async(html:string)=>{await request('reset',html);},evaluate,
  waitForTimeout:async(ms:number)=>{await wait(ms);await checkErrors();},setViewportSize:(viewport:any)=>request('viewport',viewport),locator};
 return page;
}
