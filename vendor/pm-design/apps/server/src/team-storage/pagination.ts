export function pagination(query:Record<string,unknown>,defaultSize=50){
 const integer=(value:unknown,fallback:number)=>{if(value===undefined)return fallback;const text=String(value);if(!/^\d+$/.test(text)||!Number.isSafeInteger(Number(text))||Number(text)<1)throw Object.assign(new Error('分页参数无效'),{status:400});return Number(text);};
 const page=integer(query.page,1),pageSize=Math.min(integer(query.pageSize,defaultSize),100),offset=(page-1)*pageSize;
 if(!Number.isSafeInteger(offset))throw Object.assign(new Error('分页参数过大'),{status:400});
 return {page,pageSize,offset,q:String(query.q||'').trim().slice(0,200)};
}
export const pageInfo=(page:number,pageSize:number,total:number)=>({page,pageSize,total,hasMore:page*pageSize<total});
export const likeValue=(q:string)=>'%'+q.replace(/[\\%_]/g,character=>'\\'+character)+'%';
