/** Enter confirms an IME candidate before it can submit a requirement. */
export function shouldSubmitHomeBrief(event:{key:string;shiftKey:boolean;keyCode:number;nativeEvent:{isComposing:boolean}}){return event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing&&event.keyCode!==229;}
export function recentHomeProjects<T extends {updatedAt:string}>(projects:T[],limit=6):T[]{return [...projects].sort((a,b)=>(Date.parse(b.updatedAt)||0)-(Date.parse(a.updatedAt)||0)).slice(0,limit);}
