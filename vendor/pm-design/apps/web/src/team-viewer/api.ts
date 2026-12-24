/** Read-only, same-origin API facade for the deployed viewer. No platform credentials. */
export const getToken=()=>null;
export const apiToken=(_path?:string)=>null;
export function apiUrl(value:string){const url=new URL(value,window.location.origin);if(url.origin!==window.location.origin)throw new Error('查看页仅使用当前服务器的数据接口');return url.pathname+url.search;}
export async function api<T>(value:string,options:RequestInit={}):Promise<T>{if(options.method&&options.method!=='GET')throw new Error('此查看页为只读');const response=await fetch(apiUrl(value),{...options,credentials:'omit'});const data=await response.json();if(!response.ok)throw new Error(data.error||'读取失败');return data as T;}
export const streamKnowledgeAsk:typeof import('../api').streamKnowledgeAsk=async()=>{throw new Error('此查看页不执行 AI 任务');};
