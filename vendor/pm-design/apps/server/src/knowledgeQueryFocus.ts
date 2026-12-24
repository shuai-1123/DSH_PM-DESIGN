/** Separate the business entity from the wording of a Chinese question. */
export function knowledgeQueryFocus(query:string){
 const domain=query.match(/\b(?:scm|oms|wms|crm|tms|fba|erp)\b/i)?.[0]||query.match(/(?:scm|oms|wms|crm|tms|fba|erp)(?=[\u4e00-\u9fff])/i)?.[0]||'';
 const sourceIntent=/来源|来自|哪.*生成|如何生成/.test(query);
 const cleaned=query.replace(/^(?:请|帮我|请问|查询|查下|查一下|介绍|分析|看看|一下|搜索|检索)+/g,'').replace(/(?:数据来源|来源|来自哪里|是什么|有哪些|怎么样|怎么|如何|为什么|的数据|数据|相关|情况|信息|规则|流程|说明|介绍|查询)/g,' ').replace(/[的与和及呢吗呀？?]/g,' ');
 const entities=[...cleaned.matchAll(/[\u4e00-\u9fff]{2,12}/g)].map(m=>m[0]).filter(t=>t.length>=2);
 return {domain:domain.toLowerCase(),entities,sourceIntent};
}
export function knowledgeFocusScore(focus:ReturnType<typeof knowledgeQueryFocus>,title:string,heading:string,content:string){
 let score=0;const label=(title+' '+heading).toLowerCase(),blob=(label+' '+content).toLowerCase();
 if(focus.domain)score+=label.includes(focus.domain)?80:blob.includes(focus.domain)?15:-80;
 for(const entity of focus.entities)score+=title.includes(entity)?100:heading.includes(entity)?60:content.includes(entity)?20:0;
 if(focus.sourceIntent){for(const term of ['source_type','来源类型','采购分配单','直接创建'])if(content.includes(term))score+=25;}
 return score;
}
