/** Web-only test bridge; existing desktop/backend processes stay untouched. */
import express from 'express';
import cors from 'cors';
import {Readable} from 'node:stream';
import {initDb} from './db.js';
import {browserBridgeRouter} from './browserBridge.js';
import {chatRouter} from './routes/chat.js';
import {xiaopRouter} from './routes/xiaop.js';
initDb();
const app=express();app.use(cors());app.use(express.json({limit:'16mb'}));
app.get('/api/browser-chat-health',(_req,res)=>res.json({ok:true,mode:'web-browser-chat'}));
app.use('/api/browser-bridge',browserBridgeRouter);
app.use('/api/projects/:projectId/chat',chatRouter);
app.use('/api/xiaop',xiaopRouter);
app.use(async(req,res)=>{const abort=new AbortController();res.on('close',()=>{if(!res.writableEnded)abort.abort();});try{
 const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value&&!['host','connection','content-length','transfer-encoding','accept-encoding'].includes(key))headers.set(key,Array.isArray(value)?value.join(','):value);
 const response=await fetch('http://127.0.0.1:7459'+req.originalUrl,{method:req.method,headers,signal:abort.signal,redirect:'manual',...(!['GET','HEAD'].includes(req.method)&&req.body!==undefined?{body:JSON.stringify(req.body)}:{})});res.status(response.status);response.headers.forEach((value,key)=>{if(!['content-length','content-encoding','transfer-encoding','connection'].includes(key))res.setHeader(key,value);});if(response.body)Readable.fromWeb(response.body as any).on('error',()=>res.destroy()).pipe(res);else res.end();
 }catch{if(!res.headersSent)res.status(502).json({error:'本机服务暂不可用'});else res.end();}});
app.listen(7470,'127.0.0.1',()=>console.log('Web browser chat bridge ready on 7470'));
