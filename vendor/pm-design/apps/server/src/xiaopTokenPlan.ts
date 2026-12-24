import fs from'node:fs';
import path from'node:path';
import{randomUUID}from'node:crypto';
import{DATA_DIR}from'./config.js';
import{XiaopServiceError}from'./xiaopFailure.js';
export type TokenPlan='general'|'hy';
export type PlanModels={chat:string;intent:string;prototype:string};
export type TokenPlanSettings={revision:number;activePlan:TokenPlan;profiles:Record<TokenPlan,PlanModels>};
export type CatalogModel={id:string;name:string};
const roles=['chat','intent','prototype'] as const;
const file=()=>process.env.PM_XIAOP_PLAN_SETTINGS||path.join(DATA_DIR,'xiaop-token-plan.json');
export const tokenPlanConfigured=()=>Boolean(process.env.PM_XIAOP_CATALOG_CONFIG);
const defaults=():TokenPlanSettings=>({revision:0,activePlan:process.env.PM_XIAOP_TOKEN_PLAN==='hy'?'hy':'general',profiles:{general:{chat:'tc-code-latest',intent:'deepseek-v4.1-flash-1017',prototype:'deepseek-v4.1-flash-1017'},hy:{chat:'hy4',intent:'hy4-flash',prototype:'hy4'}}});
export function tokenPlanSettings():TokenPlanSettings{try{return validateSettings(JSON.parse(fs.readFileSync(file(),'utf8')));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return defaults();throw error;}}
function validateSettings(value:any):TokenPlanSettings{
 if(!value||!Number.isSafeInteger(value.revision)||value.revision<0||!['general','hy'].includes(value.activePlan))throw Error('套餐配置无效');
 const profiles={} as Record<TokenPlan,PlanModels>;
 for(const plan of ['general','hy'] as const){const models={} as PlanModels;for(const role of roles){const id=value.profiles?.[plan]?.[role];if(typeof id!=='string'||!/^[-a-zA-Z0-9_./]{1,100}$/.test(id))throw Error('请选择有效模型');if(plan==='hy'&&!/^hy\d(?:[-.][a-zA-Z0-9]+)*$/.test(id))throw Error('Hy 套餐仅支持接口返回的 Hy 模型');models[role]=id;}profiles[plan]=models;}
 return {revision:value.revision,activePlan:value.activePlan,profiles};
}
let cache:{models:CatalogModel[];fetchedAt:string;expires:number;source:string}|undefined;
let pending:Promise<NonNullable<typeof cache>>|undefined;
export function modelsForPlan(models:CatalogModel[],plan:TokenPlan){return models.filter(m=>plan!=='hy'||/^hy\d(?:[-.][a-zA-Z0-9]+)*$/.test(m.id));}
export async function tokenPlanCatalog(force=false){
 const source=process.env.PM_XIAOP_CATALOG_CONFIG;if(!source)throw new XiaopServiceError('CONFIG','云端尚未配置套餐模型目录');
 if(!force&&cache?.source===source&&cache.expires>Date.now())return cache;
 if(pending)return pending;
 pending=(async()=>{
  const credentials=JSON.parse(fs.readFileSync(source,'utf8'));if(typeof credentials.apiKey!=='string'||!credentials.apiKey.trim())throw new XiaopServiceError('CONFIG','套餐模型目录凭证未配置');
  // Fixed destination. Neither administrator form input nor a returned URL can redirect credentials.
  const response=await fetch('https://tokenhub.tencentmaas.com/plan/v3/models',{headers:{Authorization:'Bearer '+credentials.apiKey},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok){await response.body?.cancel();throw new XiaopServiceError(response.status===401||response.status===403?'MODEL_PERMISSION':'CONNECTION','套餐模型目录读取失败');}
  const text=await response.text();if(text.length>1_000_000)throw Error('模型目录响应过大');const result=JSON.parse(text);
  if(!Array.isArray(result.data)||result.data.length>1000)throw Error('模型目录返回格式无效');
  const seen=new Set<string>(),models:CatalogModel[]=[];for(const entry of result.data){if(typeof entry?.id!=='string'||!/^[-a-zA-Z0-9_./]{1,100}$/.test(entry.id)||seen.has(entry.id))continue;seen.add(entry.id);models.push({id:entry.id,name:typeof entry.name==='string'&&entry.name.trim()?entry.name.slice(0,100):entry.id});}
  if(!models.length)throw new XiaopServiceError('MODEL_PERMISSION','当前套餐没有返回可用模型');
  cache={models,fetchedAt:new Date().toISOString(),expires:Date.now()+60000,source};return cache;
 })();try{return await pending;}finally{pending=undefined;}
}
export async function refreshTokenPlanCatalog(){if(tokenPlanConfigured())await tokenPlanCatalog();}
export function currentTokenPlanModels(){return cache&&cache.source===process.env.PM_XIAOP_CATALOG_CONFIG?modelsForPlan(cache.models,tokenPlanSettings().activePlan):[];}
export function configuredPlanModel(role:keyof PlanModels,selected?:unknown):unknown{
 if(!tokenPlanConfigured())return selected;
 const settings=tokenPlanSettings(),preferred=settings.profiles[settings.activePlan][role];
 return role==='intent'||selected===undefined||selected===''||selected==='tc-code-latest'?preferred:selected;
}
export async function tokenPlanView(force=false){const catalog=await tokenPlanCatalog(force),settings=tokenPlanSettings();return {...settings,catalog:{models:catalog.models,fetchedAt:catalog.fetchedAt,source:'tokenhub' as const},models:modelsForPlan(catalog.models,settings.activePlan)};}
export async function saveTokenPlanSettings(input:unknown){
 const next=validateSettings(input),catalog=await tokenPlanCatalog();const allowed=new Set(modelsForPlan(catalog.models,next.activePlan).map(m=>m.id));
 for(const role of roles)if(!allowed.has(next.profiles[next.activePlan][role]))throw new XiaopServiceError('MODEL_PERMISSION','所选模型不在当前套餐返回的列表中，请刷新后重新选择');
 const target=file();fs.mkdirSync(path.dirname(target),{recursive:true});const lock=target+'.lock';let fd:number;try{fd=fs.openSync(lock,'wx',0o600);}catch{throw Object.assign(Error('配置正在保存，请稍后重试'),{status:409});}
 try{const current=tokenPlanSettings();if(current.revision!==next.revision)throw Object.assign(Error('配置已被更新，请刷新后重新修改'),{status:409});next.revision++;const tmp=target+'.'+randomUUID();try{fs.writeFileSync(tmp,JSON.stringify(next,null,2),{mode:0o600});fs.renameSync(tmp,target);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}return await tokenPlanView();}finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
