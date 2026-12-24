export type ServerGenerationTask={id:string;projectId:string;owner:string;kind:'requirements'|'prd'|'prototype';baseRevision:number|null;sequence:number;status:string;label:string;updatedAt:number};
const key='pm-server-generation-tasks-v1';
export function serverGenerationTasks(owner:string):ServerGenerationTask[]{try{return (JSON.parse(localStorage.getItem(key)||'[]') as ServerGenerationTask[]).filter(t=>t.owner===owner);}catch{return [];}}
export function updateServerGenerationTask(task:ServerGenerationTask){let all:ServerGenerationTask[]=[];try{all=JSON.parse(localStorage.getItem(key)||'[]');}catch{}localStorage.setItem(key,JSON.stringify([...all.filter(t=>t.id!==task.id||t.owner!==task.owner),task]));}
export function removeServerGenerationTask(id:string,owner:string){let all:ServerGenerationTask[]=[];try{all=JSON.parse(localStorage.getItem(key)||'[]');}catch{}localStorage.setItem(key,JSON.stringify(all.filter(t=>t.id!==id||t.owner!==owner)));}
