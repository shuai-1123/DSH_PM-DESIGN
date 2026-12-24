import {AsyncLocalStorage} from 'node:async_hooks';
const context=new AsyncLocalStorage<{agent:string;model?:string}>();
export function parseRequestModel(value:unknown):string|undefined{
 if(value===undefined||value===null||value==='')return undefined;
 if(typeof value!=='string'||! /^[a-zA-Z0-9][a-zA-Z0-9_./:+-]{0,199}$/.test(value.trim()))throw new Error('模型 ID 无效');
 return value.trim();
}
export function withRequestModel<T>(agent:string,model:string|undefined,fn:()=>T):T{return context.run({agent,model},fn);}
export function requestModelFor(agent:string):string|undefined{const current=context.getStore();return current?.agent===agent?current.model:undefined;}
