import {PlaywrightMcpClient,mcpJson} from './playwrightMcpClient.js';
import {browserPageProbeSource} from './browserPageProbe.js';
export class PlaywrightBrowser {
 readonly client:PlaywrightMcpClient;private elements=new Map<string,any>();
 constructor(name:string,cli?:string){this.client=new PlaywrightMcpClient(name,cli);}
 async connect(){await this.client.initialize();return this.collect('read',undefined,undefined,120000);}
 close(){this.client.close();}
 private async collect(action:string,element?:string,signal?:AbortSignal,timeout?:number){
  const job=JSON.stringify({action,...(element?{element}:{})});
  const functionText=`() => { const pageAction = ${browserPageProbeSource}; if(!/^https?:$/.test(location.protocol)) return {error:'请选择普通 HTTP/HTTPS 网页'}; const result=pageAction(${job}); if(${JSON.stringify(action)}==='read'){ for(const item of result.elements){ const node=globalThis.__pmBrowserNodes.get(item.id); const parts=[]; for(let e=node;e&&e.nodeType===1;e=e.parentElement){const siblings=e.parentElement?[...e.parentElement.children].filter(x=>x.tagName===e.tagName):[e]; parts.unshift(e.tagName.toLowerCase()+':nth-of-type('+(siblings.indexOf(e)+1)+')');} item.selector=parts.join(' > '); } } return result; }`;
  const result=mcpJson(await this.client.call('browser_evaluate',{function:functionText},signal,timeout));
  if(result?.error)throw Error(result.error);
  if(action==='read'){this.elements.clear();for(const item of result.elements||[])this.elements.set(item.id,item);}
  // CSS selectors are execution details; expose only stable per-read ids to the model.
  return {...result,elements:result.elements?.map(({selector,...e}:any)=>e),provider:'playwright-mcp'};
 }
 async execute(args:any,signal?:AbortSignal){
  signal?.throwIfAborted();
  if(args.action==='read'||args.action==='styles')return this.collect(args.action,args.element,signal);
  if(args.action==='capture'){
   const meta=await this.collect('snapshot',undefined,signal);
   const result=await this.client.call('browser_take_screenshot',{type:'jpeg',scale:'css',fullPage:false},signal);
   const image=result.content?.find(c=>c.type==='image'&&c.data&&['image/jpeg','image/png'].includes(c.mimeType||''));
   if(!image)throw Error('Playwright 未返回截图图片，请检查扩展连接');
   return {...meta,image:`data:${image.mimeType};base64,${image.data}`,notice:'Playwright MCP 返回的当前视口真实截图，图片使用 CSS 像素尺寸。'};
  }
  if(args.action==='scroll'){
   if(!['up','down'].includes(args.value))throw Error('滚动方向无效');
   await this.client.call('browser_evaluate',{function:`() => { window.scrollBy({top:${args.value==='up'?'-':''}innerHeight,behavior:'instant'}); return {ok:true}; }`},signal);return {ok:true};
  }
  if(!['click','input','select'].includes(args.action))throw Error('不支持的网页操作');
  const target=this.elements.get(args.element);if(!target?.selector)throw Error('目标元素已失效，请重新读取页面');
  const check=mcpJson(await this.client.call('browser_evaluate',{function:`() => { const e=globalThis.__pmBrowserNodes?.get(${JSON.stringify(args.element)}); return !!e&&e.isConnected&&e===document.querySelector(${JSON.stringify(target.selector)})&&!!e.getClientRects().length&&!e.disabled&&!e.readOnly&&!e.matches('input[type=password],input[type=hidden],input[type=file],[autocomplete="one-time-code"],[autocomplete^="cc-"]'); }`},signal));
  if(!check)throw Error('目标元素已变化或属于敏感字段，请重新读取页面');
  if(args.action==='click')await this.client.call('browser_click',{target:target.selector,element:target.label||target.tag},signal);
  else if(args.action==='input')await this.client.call('browser_type',{target:target.selector,element:target.label||target.tag,text:args.value,submit:false},signal);
  else await this.client.call('browser_select_option',{target:target.selector,element:target.label||target.tag,values:[args.value]},signal);
  this.elements.clear();return {ok:true};
 }
}
