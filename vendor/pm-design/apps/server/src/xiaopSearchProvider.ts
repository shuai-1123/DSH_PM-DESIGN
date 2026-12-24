/** Internal protocol shared by the authenticated gateway and search orchestration. */
export type SearchRequest={query:string;kind:'web'|'news';timelimit?:'d'|'w'|'m';count:number};
export type SearchHit={title:string;url:string;snippet:string;publishedAt?:string;publisher?:string;dateLabel?:string};
export type SearchResponse={provider:string;results:SearchHit[]};
export type SearchProvider=(request:SearchRequest,signal:AbortSignal)=>Promise<SearchResponse>;

export function searchRequest(value:any):SearchRequest{
 if(!value||typeof value.query!=='string'||!value.query.trim()||value.query.length>300||!['web','news'].includes(value.kind)||![undefined,'d','w','m'].includes(value.timelimit)||!Number.isInteger(value.count)||value.count<1||value.count>10)throw new Error('无效的搜索请求');
 return {query:value.query.trim(),kind:value.kind,timelimit:value.timelimit,count:value.count};
}

export async function searchResponse(response:Response):Promise<SearchResponse>{
 if(!response.ok){await response.body?.cancel();throw new Error(response.status===429?'搜索服务繁忙，请稍后重试':'搜索服务暂时不可用');}
 if(!response.body)throw new Error('搜索服务响应无效');
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>128000)throw new Error('搜索结果过大');chunks.push(value);}}
 finally{await reader.cancel();reader.releaseLock();}
 const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 if(!Array.isArray(value.results)||value.results.length>10)throw new Error('搜索服务响应无效');
 return {provider:typeof value.provider==='string'?value.provider.slice(0,80):'Search',results:value.results.filter((r:any)=>r&&typeof r.title==='string'&&typeof r.url==='string').map((r:any)=>({title:r.title.slice(0,300),url:r.url.slice(0,2048),snippet:typeof r.snippet==='string'?r.snippet.slice(0,2000):'',publishedAt:typeof r.publishedAt==='string'?r.publishedAt.slice(0,100):undefined,publisher:typeof r.publisher==='string'?r.publisher.slice(0,150):undefined,dateLabel:typeof r.dateLabel==='string'?r.dateLabel.slice(0,100):undefined}))};
}

// Fixed private endpoint: neither clients nor model tools can choose an upstream URL.
export const localSearch:SearchProvider=async(value,signal)=>searchResponse(await fetch('http://127.0.0.1:7463/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(searchRequest(value)),redirect:'error',signal}));
