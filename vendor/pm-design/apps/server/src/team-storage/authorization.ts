/** Only concurrent validations coalesce; settled membership decisions are never cached. */
export function coalesceAuthorization<T>(validate:(token:string,includeMembers:boolean)=>Promise<T>){
 const pending=new Map<string,Promise<T>>();
 return (token:string,includeMembers:boolean)=>{
  const key=token+':'+includeMembers;
  const previous=pending.get(key);if(previous)return previous;
  const request=Promise.resolve().then(()=>validate(token,includeMembers));
  if(pending.size<2048){pending.set(key,request);void request.finally(()=>{if(pending.get(key)===request)pending.delete(key);}).catch(()=>{});}
  return request;
 };
}
