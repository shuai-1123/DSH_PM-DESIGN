import {AsyncLocalStorage} from 'node:async_hooks';
import type {Request,RequestHandler} from 'express';
const context=new AsyncLocalStorage<Request>();
export const xiaopAgentRequest:RequestHandler=(req,_res,next)=>context.run(req,next);
export const currentXiaopAgentRequest=()=>context.getStore();
