import type {Message} from './xiaopHistory';
export function attachXiaopSavedProject(messages:Message[],index:number,target:{id:string;name:string;scopes?:string[]}):Message[]{
 const previous=messages.flatMap(m=>m.savedTargets||[]).find(t=>t.id===target.id);
 return messages.map((m,i)=>i===index?{...m,projectCard:undefined,savedTargets:[...(m.savedTargets||[]).filter(t=>t.id!==target.id),{id:target.id,name:target.name,scopes:target.scopes??previous?.scopes??[]}]}:m);
}
