import {MAX_DOCUMENT_REQUEST_BYTES} from '../../desktop/src/contentLimits.cjs';
/** Development bridge for a new Xiaop UI alongside an older installed desktop backend. */
import express from 'express';
import {Readable} from 'node:stream';
import {initDb} from './db.js';
import {xiaopRouter} from './routes/xiaop.js';
import {PORT} from './config.js';
initDb();
const app=express();app.use(express.json({limit:MAX_DOCUMENT_REQUEST_BYTES}));
app.get('/api/health',(_req,res)=>res.json({ok:true,name:'PM Design Xiaop development bridge'}));
app.use('/api/xiaop',xiaopRouter);
// Document writes and account operations keep using the installed application's services.
app.use(async(req,res)=>{
 const abort=new AbortController();res.on('close',()=>{if(!res.writableEnded)abort.abort();});
 try{
  const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value&&!['host','connection','content-length','transfer-encoding','accept-encoding'].includes(key))headers.set(key,Array.isArray(value)?value.join(','):value);
  const response=await fetch('http://127.0.0.1:7458'+req.originalUrl,{method:req.method,headers,signal:abort.signal,redirect:'manual',...(!['GET','HEAD'].includes(req.method)&&req.body!==undefined?{body:JSON.stringify(req.body)}:{})});
  res.status(response.status);response.headers.forEach((value,key)=>{if(!['content-length','content-encoding','transfer-encoding','connection'].includes(key))res.setHeader(key,value);});
  if(response.body)Readable.fromWeb(response.body as any).on('error',()=>res.destroy()).pipe(res);else res.end();
 }catch{if(!res.headersSent)res.status(502).json({error:'本机桌面服务暂不可用'});else res.end();}
});
app.listen(PORT,'127.0.0.1',()=>console.log('Xiaop development bridge ready on '+PORT));
