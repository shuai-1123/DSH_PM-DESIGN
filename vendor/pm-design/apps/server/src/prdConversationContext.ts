import type Database from 'better-sqlite3';
import {cloudFetchJson, getCloudBridge} from './cloudDataBridge.js';
import {getDb} from './db.js';
import {parseBindingsJson} from './scopeBindings.js';

type Message = {role:string;content:string;createdAt?:string;scopeTitle?:string};
type Thread = {id:string;scopeId:string;projectId?:string};
type Binding = {scopeId:string;title:string;prdTitle?:string|null};

// Resolve by the current binding, never by a thread's stale display title.
export function prdContextScopeIds(titles:string[], bindings:Binding[]):string[] {
  return [...new Set(bindings.filter(b=>titles.includes(b.title)||titles.includes(b.prdTitle||'')).map(b=>b.scopeId))];
}

export function formatPrdConversationContext(messages:Message[]):string {
  const cleaned = messages.filter(m=>m.role==='user'||m.role==='assistant').map(m=>({
    ...m, content:m.content.replace(/<artifact\b[^>]*>[\s\S]*?(?:<\/artifact>|$)/gi,'[产物正文已省略]')
      .replace(/```(?:html|javascript|js)\b[\s\S]*?```/gi,'[原型代码已省略]').trim(),
  })).filter(m=>m.content && m.content!=='[产物正文已省略]');
  // Keep the latest turns intact where possible; explicitly disclose truncation.
  const selected:string[]=[];
  let remaining=24000;
  for(const m of cleaned.slice(-40).reverse()) {
    const line=`${m.scopeTitle?'影响范围「'+m.scopeTitle+'」 ':''}${m.role==='user'?'用户要求':'助手回复（未经用户确认不视为需求）'}：${m.content}`;
    if(line.length>remaining){selected.unshift(line.slice(0,remaining)+'\n[本条后续内容截断，不得推断缺失结论]');break;}
    selected.unshift(line);remaining-=line.length+2;
    if(remaining<100)break;
  }
  return selected.length ? '[关联对话，按时间从旧到新；仅保留最近且在预算内的记录]\n'+selected.join('\n\n') : '';
}

export async function loadPrdConversationContext(projectId:string,titles:string[],database?:Database.Database):Promise<string> {
  const bridge=getCloudBridge();
  const db=database||(!bridge?getDb():undefined);
  const raw=bridge?.scopeBindingsJson || (db!.prepare('SELECT bindings_json AS value FROM scope_bindings WHERE project_id = ?').get(projectId) as {value:string}|undefined)?.value || '[]';
  const ids=prdContextScopeIds(titles,parseBindingsJson(raw).bindings);
  if(!ids.length)return '';
  let threads:Thread[];
  const messages:Message[]=[];
  if(bridge){
    const prefix='/api/projects/'+encodeURIComponent(projectId)+'/chat';
    const results=await Promise.all(ids.map(async id=>{
      const result=await cloudFetchJson<{threads:Thread[];error?:string}>(bridge.base,bridge.token,prefix+'/threads?scopeId='+encodeURIComponent(id));
      if(!result.ok||!Array.isArray(result.data.threads))throw new Error('读取影响范围关联对话失败，已停止 PRD 生成');
      return result.data.threads.filter(t=>t.scopeId===id);
    }));
    threads=[...new Map(results.flat().map(t=>[t.id,t])).values()];
    // Deliberately exclude project-wide and other scopes' visible threads.
    for(const thread of threads){
      const result=await cloudFetchJson<{messages:Message[]}>(bridge.base,bridge.token,prefix+'/messages?threadId='+encodeURIComponent(thread.id));
      if(!result.ok||!Array.isArray(result.data.messages))throw new Error('读取影响范围关联消息失败，已停止 PRD 生成');
      messages.push(...result.data.messages.map(m=>({...m,scopeTitle:parseBindingsJson(raw).bindings.find(b=>b.scopeId===thread.scopeId)?.title||thread.scopeId})));
    }
  }else{
    const placeholders=ids.map(()=>'?').join(',');
    messages.push(...db!.prepare(`SELECT m.role,m.content,m.created_at AS createdAt,t.scope_title AS scopeTitle FROM chat_messages m
      JOIN chat_threads t ON t.id=m.thread_id AND t.project_id=m.project_id
      WHERE m.project_id=? AND t.scope_id IN (${placeholders})
      ORDER BY m.created_at DESC,m.rowid DESC LIMIT 40`).all(projectId,...ids).reverse() as Message[]);
  }
  messages.sort((a,b)=>(a.createdAt||'').localeCompare(b.createdAt||''));
  return formatPrdConversationContext(messages);
}
