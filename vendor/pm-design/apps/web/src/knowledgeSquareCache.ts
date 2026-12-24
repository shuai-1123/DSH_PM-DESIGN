/** Bounded, account-scoped cache. Always revalidate on entry; never persist credentials. */
export function createKnowledgeSquareCache(now=()=>Date.now()){
 const entries=new Map<string,{value:unknown;expires:number}>();
 let identity='';
 return {
  scope(value:string){if(identity!==value){entries.clear();identity=value;}},
  get<T>(key:string):T|undefined{
   const entry=entries.get(key);
   if(!entry)return;
   if(entry.expires<=now()){entries.delete(key);return;}
   return structuredClone(entry.value) as T;
  },
  set(key:string,value:unknown){
   entries.delete(key);
   entries.set(key,{value:structuredClone(value),expires:now()+300000});
   while(entries.size>40)entries.delete(entries.keys().next().value!);
  },
  remove(key:string){entries.delete(key);},
 };
}
export const knowledgeSquareCache=createKnowledgeSquareCache();
