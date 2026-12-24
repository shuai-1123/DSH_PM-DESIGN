import {AGENT_GENERATION_TIMEOUT_MS} from './generationTimeout.js';
/** Additive deployment for an existing Xiaop gateway. No model credentials or shared memory. */
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {reviewAgent,reviewAgentCatalog,reviewAgentHistory} from './reviewAgents.js';
const port=Number(process.env.PM_REVIEW_AGENT_PORT||7473);
const upstream='http://127.0.0.1:7462/api/xiaop-gateway';
const json=(res:any,status:number,value:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
createServer(async(req,res)=>{
 const route=(req.url||'').split('?')[0];
 if(!['/api/xiaop-gateway/review-agents','/api/xiaop-gateway/review-turn'].includes(route))return json(res,404,{error:'不存在的接口'});
 const authorization=req.headers.authorization;
 if(!authorization?.startsWith('Bearer '))return json(res,401,{error:'请先登录云端账号'});
 if(req.headers['x-pm-cloud-data-base'])return json(res,400,{error:'无效的网关请求'});
 const headers={Authorization:authorization,'Content-Type':'application/json'};
 const controller=new AbortController();
 res.on('close',()=>{if(!res.writableEnded)controller.abort();});
 try{
  if(req.method==='GET'&&route.endsWith('/review-agents')){
   const status=await fetch(`${upstream}/status`,{headers,redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});
   await status.body?.cancel();if(!status.ok)return json(res,status.status,{error:'无法验证云端账号'});
   return json(res,200,{parent:'xiaop',agents:reviewAgentCatalog()});
  }
  if(req.method!=='POST'||!route.endsWith('/review-turn'))return json(res,405,{error:'不支持的操作'});
  let size=0;const chunks:Buffer[]=[];
  for await(const chunk of req){size+=chunk.length;if(size>4_000_000)return json(res,413,{error:'评审材料过大'});chunks.push(chunk);}
  let value:any;try{
   value=JSON.parse(Buffer.concat(chunks).toString('utf8'));reviewAgent(value.reviewAgent);
   if(value.reviewTools!==undefined&&typeof value.reviewTools!=='boolean')throw new Error('invalid');
   if(!Array.isArray(value.messages)||!value.messages.length||value.messages.length>8||value.messages.some((m:any)=>m?.role!=='user'||typeof m.content!=='string')||!Array.isArray(value.tools)||value.tools.length)throw new Error('invalid');
  }catch{return json(res,400,{error:'无效的评审子Agent请求'});}
  const {reviewAgent:id,...body}=value;
  if((!body.model||body.model==='tc-code-latest')&&process.env.PM_REVIEW_MODEL)body.model=process.env.PM_REVIEW_MODEL;
  const response=await fetch(`${upstream}/turn`,{method:'POST',headers,redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(AGENT_GENERATION_TIMEOUT_MS)]),body:JSON.stringify({...body,purpose:'generation',tools:[],messages:reviewAgentHistory(id,value.messages,value.reviewTools===true)})});
  if(!response.body)return json(res,502,{error:'云端小P没有返回响应'});
  res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'application/json','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});
  Readable.fromWeb(response.body as any).on('error',()=>res.destroy()).pipe(res);
 }catch{if(!res.headersSent)json(res,502,{error:'云端评审连接失败，请稍后重试'});else res.destroy();}
}).listen(port,'127.0.0.1',()=>console.log('Xiaop review agents ready: product, technical, qa'));
