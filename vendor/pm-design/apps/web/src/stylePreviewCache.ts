export type CachedStylePreview = {html:string;signature:string;agentLabel?:string;frameWidth:number};
const prefix='pm-style-preview-v1:';
const entries=new Map<string,CachedStylePreview|null>();
const listeners=new Set<()=>void>();
export function subscribeStylePreviews(listener:()=>void) {listeners.add(listener);return ()=>{listeners.delete(listener);};}
export function readStylePreview(key:string):CachedStylePreview|null {
  if(entries.has(key)) return entries.get(key)!;
  let result:CachedStylePreview|null=null;
  try {
    const value=JSON.parse(sessionStorage.getItem(prefix+key) || 'null');
    if(value && typeof value.html==='string' && typeof value.signature==='string' && [390,1280].includes(value.frameWidth)) result=value;
  } catch { /* Storage may be unavailable; memory caching still works. */ }
  entries.set(key,result);return result;
}
export function writeStylePreview(key:string,result:CachedStylePreview) {
  entries.set(key,result);
  try {sessionStorage.setItem(prefix+key,JSON.stringify(result));} catch { /* Keep the current page cache if storage is full. */ }
  for(const listener of listeners) listener();
}
export function copyStylePreviews(from:string,to:string,components:readonly string[]) {
  for(const component of components) {
    const value=readStylePreview(`${from}:${component}`);
    if(value) writeStylePreview(`${to}:${component}`,value);
  }
}
