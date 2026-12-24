import {spawn,type ChildProcessWithoutNullStreams} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
export type McpResult={content?:Array<{type:string;text?:string;data?:string;mimeType?:string}>;isError?:boolean};
/** Each requirement conversation owns one stdio MCP process and one extension client. */
export class PlaywrightMcpClient {
 private child?:ChildProcessWithoutNullStreams;private sequence=0;private buffer='';private pending=new Map<number,{resolve:(x:any)=>void;reject:(e:Error)=>void}>();private closed=false;
 readonly directory=fs.mkdtempSync(path.join(os.tmpdir(),'pm-playwright-'));
 constructor(private name:string,private cli=process.env.PM_DESIGN_PLAYWRIGHT_MCP_CLI||''){}
 async initialize(){
  if(!this.cli||!fs.existsSync(this.cli))throw Error('Playwright MCP 尚未安装，请配置本机测试运行环境');
  const env={...process.env};delete env.PLAYWRIGHT_MCP_EXTENSION_TOKEN;
  this.child=spawn(process.execPath,[this.cli,'--extension','--browser','msedge','--background','--session-name',this.name,'--session-color','blue','--no-webmcp','--codegen','none','--image-responses','allow','--output-dir',this.directory,'--timeout-action','10000','--timeout-navigation','30000'],{cwd:this.directory,env,stdio:'pipe'});
  this.child.stderr.on('data',()=>{});
  this.child.stdout.on('data',data=>{this.buffer+=data;if(this.buffer.length>16_000_000){this.close();return;}let end:number;while((end=this.buffer.indexOf('\n'))>=0){const line=this.buffer.slice(0,end);this.buffer=this.buffer.slice(end+1);let event:any;try{event=JSON.parse(line);}catch{continue;}if(event.method&&event.id!==undefined){this.child?.stdin.write(JSON.stringify({jsonrpc:'2.0',id:event.id,error:{code:-32601,message:'Client method not available'}})+'\n');continue;}const request=this.pending.get(event.id);if(!request)continue;this.pending.delete(event.id);if(event.error)request.reject(Error(String(event.error.message||'MCP 请求失败')));else request.resolve(event.result);}});
  this.child.once('error',()=>this.close());this.child.once('exit',()=>this.close());
  await this.request('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'PM Design Web',version:'1.0'}},undefined,15000);
  this.child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  const list=await this.request('tools/list',{},undefined,15000);
  const names=new Set(list.tools?.map((t:any)=>t.name));for(const name of ['browser_evaluate','browser_click','browser_type','browser_select_option','browser_take_screenshot'])if(!names.has(name))throw Error('Playwright MCP 版本与网页工具不兼容');
 }
 async request(method:string,params:unknown,signal?:AbortSignal,timeout=45000):Promise<any>{
  signal?.throwIfAborted();if(this.closed||!this.child)throw Error('Playwright 连接已断开，请重新连接');
  const id=++this.sequence;
  return new Promise((resolve,reject)=>{
   const abort=()=>{const current=this.pending.get(id);this.pending.delete(id);current?.reject(Error('网页操作已停止，连接已断开，请重新连接'));this.close();};
   const timer=setTimeout(()=>{const current=this.pending.get(id);this.pending.delete(id);current?.reject(Error('网页操作超时，执行结果未知，请重新连接并核对页面'));this.close();},timeout);
   const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);};
   this.pending.set(id,{resolve:x=>{cleanup();resolve(x);},reject:e=>{cleanup();reject(e);}});
   signal?.addEventListener('abort',abort,{once:true});
   this.child!.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n',error=>{if(error){const p=this.pending.get(id);this.pending.delete(id);p?.reject(Error('MCP 通道已断开'));}});
  });
 }
 async call(name:string,args:Record<string,unknown>,signal?:AbortSignal,timeout?:number):Promise<McpResult>{
  const result=await this.request('tools/call',{name,arguments:args},signal,timeout);
  if(result.isError)throw Error(result.content?.filter((c:any)=>c.type==='text').map((c:any)=>c.text).join('\n').slice(0,800)||'Playwright 网页操作失败');return result;
 }
 close(){if(this.closed)return;this.closed=true;this.child?.kill('SIGTERM');for(const pending of this.pending.values())pending.reject(Error('Playwright 连接已断开，请重新连接'));this.pending.clear();fs.rmSync(this.directory,{recursive:true,force:true});}
}
export function mcpJson(result:McpResult){
 const text=(result.content||[]).filter(c=>c.type==='text').map(c=>c.text||'').join('\n');
 const content=text.includes('### Result\n')?text.split('### Result\n')[1].split(/\n### /)[0].trim():text.trim();
 try{return JSON.parse(content.replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,''));}catch{throw Error('Playwright 未返回有效的页面数据');}
}
