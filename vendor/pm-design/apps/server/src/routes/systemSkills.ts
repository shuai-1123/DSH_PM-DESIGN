import {Router} from 'express';
import {authMiddleware} from '../auth.js';
import {runSystemSkill} from '../systemSkillExecution.js';
export const systemSkillsRouter=Router();systemSkillsRouter.use(authMiddleware);
systemSkillsRouter.post('/run',async(req,res)=>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1200000);res.on('close',()=>{if(!res.writableEnded)controller.abort();});
 res.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache','X-Accel-Buffering':'no'});res.flushHeaders();
 const send=(event:unknown)=>{if(!res.destroyed)res.write(`data: ${JSON.stringify(event)}\n\n`);};const heartbeat=setInterval(()=>{if(!res.destroyed)res.write(': heartbeat\n\n');},15000);
 try{send({type:'done',...await runSystemSkill(req,req.body,controller.signal,send)});}catch(e){send({type:'error',message:e instanceof Error?e.message:'系统 Skill 执行失败'});}finally{clearTimeout(timer);clearInterval(heartbeat);res.end();}
});
