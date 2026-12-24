export type PlannedPeriod = ''|'last-week'|'this-week'|'next-week'|'this-month'|'next-month';
/** Calendar boundaries use the browser's local timezone; weeks begin on Monday. */
export function plannedPeriodBounds(period:Exclude<PlannedPeriod,''>,now=new Date()):[number,number]{
 const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if(period==='last-week'||period==='this-week'||period==='next-week'){
  start.setDate(start.getDate()-(start.getDay()+6)%7+(period==='next-week'?7:period==='last-week'?-7:0));
  const end=new Date(start);end.setDate(end.getDate()+7);return [+start,+end];
 }
 start.setDate(1);if(period==='next-month')start.setMonth(start.getMonth()+1);
 const end=new Date(start);end.setMonth(end.getMonth()+1);return [+start,+end];
}
export function matchesPoolDates(item:{createdAt?:string;plannedAt:string},from:string,to:string,period:PlannedPeriod,now=new Date()):boolean{
 if(from||to){
  const created=Date.parse(item.createdAt||'');if(!Number.isFinite(created))return false;
  const start=from?new Date(`${from}T00:00:00`).getTime():-Infinity;
  const end=to?new Date(`${to}T00:00:00`):null;if(end)end.setDate(end.getDate()+1);
  if(created<start||created>=(end?+end:Infinity))return false;
 }
 if(period){const [start,end]=plannedPeriodBounds(period,now),planned=Date.parse(item.plannedAt);if(!Number.isFinite(planned)||planned<start||planned>=end)return false;}
 return true;
}

export type PoolBoardPeriod = 'last-week'|'this-week'|'next-week'|'backlog';
export function matchesPoolBoardPeriod(item:{plannedAt:string},period:PoolBoardPeriod,now=new Date()):boolean{
 return period==='backlog'?!item.plannedAt:matchesPoolDates(item,'','',period,now);
}

/** Moving between weeks keeps the existing weekday and local time. */
export function plannedAtForBoardPeriod(plannedAt:string,period:PoolBoardPeriod,now=new Date()):string{
 if(period==='backlog')return '';
 const target=new Date(plannedPeriodBounds(period,now)[0]);
 const previous=new Date(plannedAt);
 if(Number.isFinite(+previous)){
  target.setDate(target.getDate()+(previous.getDay()+6)%7);
  target.setHours(previous.getHours(),previous.getMinutes(),previous.getSeconds(),previous.getMilliseconds());
 }
 return target.toISOString();
}
