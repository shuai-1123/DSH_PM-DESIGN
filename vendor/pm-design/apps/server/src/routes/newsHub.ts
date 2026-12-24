import {Router} from 'express';
import {authMiddleware,requireAccountAdmin} from '../auth.js';
import {newsConfig,saveNewsConfig,newsBrief,validateNewsConfig} from '../newsHub.js';
export const adminNewsRouter=Router();
adminNewsRouter.use(authMiddleware,requireAccountAdmin);
adminNewsRouter.get('/',(_req,res)=>res.json(newsConfig()));
adminNewsRouter.put('/',(req,res)=>{try{res.json(saveNewsConfig(req.body));}catch(e){res.status(400).json({error:(e as Error).message});}});
adminNewsRouter.post('/preview',async(req,res)=>{try{res.json(await newsBrief(validateNewsConfig(req.body),{},AbortSignal.timeout(60000)));}catch(e){res.status(400).json({error:(e as Error).message});}});
export const newsRouter=Router();newsRouter.use(authMiddleware);
newsRouter.post('/brief',async(req,res)=>{
 const controller=new AbortController();res.on('close',()=>{if(!res.writableEnded)controller.abort();});
 try{res.json(await newsBrief(newsConfig(),req.body||{},AbortSignal.any([controller.signal,AbortSignal.timeout(60000)])));}catch(e){if(!res.destroyed)res.status(400).json({error:(e as Error).message});}
});
