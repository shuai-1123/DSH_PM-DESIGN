import type {PoolScreenshot} from './requirementPoolScreenshots.js';
export const poolPriorities = ['P0','P1','P2','P3'] as const;
export const poolStatuses = ['待评估','待设计','设计中','已完成','已搁置'] as const;
export type PoolWorkLog = {date:string;hours:number;note:string};
export type PoolInput = {workLogs?:PoolWorkLog[];screenshots?:PoolScreenshot[];name:string;description:string;requester:string;requestedAt:string;priority:string;plannedAt:string;sourceUrl:string;status:string};
export type PoolItem = PoolInput & {id:string;collectionSourceId?:string|null;screenshotCount?:number;createdAt?:string;projectId:string|null;projectKind?:'project'|'mini';hasPrototype?:boolean|number;canOpenProject:boolean;revision:number};
export function validatePoolInput(raw:unknown):PoolInput {
 const r=raw as Record<string,unknown>;
 if(!r||typeof r!=='object')throw new Error('需求内容无效');
 const field=(key:string,max:number,required=false)=>{const v=r[key];if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim()))throw new Error('请填写有效的需求字段');return v.trim();};
 const value={name:field('name',200,true),description:field('description',20000,true),requester:field('requester',100,true),requestedAt:field('requestedAt',40,true),priority:field('priority',10,true),plannedAt:field('plannedAt',40),sourceUrl:field('sourceUrl',2048),status:field('status',20,true)};
 if(!poolPriorities.includes(value.priority as any)||!poolStatuses.includes(value.status as any))throw new Error('优先级或需求状态无效');
 for(const date of [value.requestedAt,value.plannedAt])if(date&&(!/^\d{4}-\d\d-\d\dT/.test(date)||!Number.isFinite(Date.parse(date))))throw new Error('请填写有效时间');
 if(value.sourceUrl){let url:URL;try{url=new URL(value.sourceUrl);}catch{throw new Error('需求地址须为 HTTP 或 HTTPS 链接');}if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('需求地址须为 HTTP 或 HTTPS 链接');}
 const workLogs=r.workLogs===undefined?undefined:validatePoolWorkLogs(r.workLogs);
 return {...value,...(workLogs===undefined?{}:{workLogs}),requestedAt:new Date(value.requestedAt).toISOString(),plannedAt:value.plannedAt?new Date(value.plannedAt).toISOString():''};
}

export function validatePoolWorkLogs(raw:unknown):PoolWorkLog[]{
 if(!Array.isArray(raw)||raw.length>200)throw new Error('工时记录最多 200 条');
 return raw.map(entry=>{
  if(!entry||typeof entry!=='object')throw new Error('工时记录无效');
  const {date,hours,note}=entry;
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error('请选择有效的工时日期');
  if(typeof hours!=='number'||!Number.isFinite(hours)||hours<=0||hours>24||Math.abs(hours*100-Math.round(hours*100))>1e-8)throw new Error('每条工时需大于 0 且不超过 24 小时，最多两位小数');
  if(typeof note!=='string'||note.trim().length>2000)throw new Error('工作说明最多 2000 字');
  return {date,hours,note:note.trim()};
 });
}
