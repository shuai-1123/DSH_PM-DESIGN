/** Coalesce concurrent reads only; never cache permissions, credentials or mutable configuration. */
const pending=new Map<string,Promise<unknown>>();
export function coalesceConfigurationRead<T>(key:string,read:()=>Promise<T>):Promise<T>{
 const current=pending.get(key);if(current)return current as Promise<T>;
 const work=Promise.resolve().then(read);
 pending.set(key,work);
 void work.finally(()=>{if(pending.get(key)===work)pending.delete(key);}).catch(()=>{});
 return work;
}
