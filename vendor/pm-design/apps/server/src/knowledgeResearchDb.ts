import {getDb} from './db.js';
import {resolveKnowledgeTeamId,searchKnowledge} from './knowledge.js';
import type {ResearchTools,ResearchFile} from './knowledgeResearch.js';
/** Full-text literal search and exact document reads, always constrained to the authorized team. */
export function databaseResearchTools(projectId:string,userId:string,source='all'):ResearchTools{
 const team=resolveKnowledgeTeamId(projectId,userId);searchKnowledge(projectId,'',1,userId);
 const db=getDb();
 const hasSource=(db.prepare('PRAGMA table_info(knowledge_docs)').all() as Array<{name:string}>).some(c=>c.name==='knowledge_source');
 const scope=hasSource?"team_id=? AND (?='all' OR knowledge_source=?)":'team_id=?';
 const urlColumn=hasSource?'source_url':'NULL';
 const params=hasSource?[team,source,source]:[team];
 const convert=(row:any):ResearchFile=>({id:row.id,title:row.title,url:row.sourceUrl||undefined,path:row.title.replace(/^代码\s*·\s*/,''),content:row.content});
 return {
  async search(terms){
   const filters=terms.map(()=>"instr(lower(title || ' ' || content),lower(?)) > 0").join(' AND ');
   if(!filters)return [];
   return (db.prepare(`SELECT id,title,${urlColumn} AS sourceUrl,substr(content,1,300) AS content FROM knowledge_docs WHERE ${scope} AND ${filters} ORDER BY length(title),id LIMIT 20`).all(...params,...terms) as any[]).map(row=>{const f=convert(row);return {id:f.id,title:f.title,path:f.path,excerpt:f.content};});
  },
  async read(id,path){
   const normalized=String(path||'').replace(/^\.\//,'').replace(/\|.*$/,'').split('#')[0];
   const row=id?db.prepare(`SELECT id,title,${urlColumn} AS sourceUrl,content FROM knowledge_docs WHERE ${scope} AND id=?`).get(...params,id):normalized?db.prepare(`SELECT id,title,${urlColumn} AS sourceUrl,content FROM knowledge_docs WHERE ${scope} AND (title=? OR title=? OR source_path=? OR substr(source_path,-length(?))=?) LIMIT 1`).get(...params,normalized,'代码 · '+normalized,normalized,'/'+normalized,'/'+normalized):null;
   return row?convert(row):null;
  },
 };
}
