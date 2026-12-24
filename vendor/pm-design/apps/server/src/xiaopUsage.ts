import type Database from 'better-sqlite3';
import {randomUUID} from 'node:crypto';

export type TokenUsage={input:number|null;output:number|null;total:number|null;cached:number|null;reasoning:number|null};
const count=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?value:null;
export function parseTokenUsage(raw:any):TokenUsage|null{
 if(!raw||typeof raw!=='object')return null;
 const input=count(raw.prompt_tokens??raw.input_tokens),output=count(raw.completion_tokens??raw.output_tokens);
 const total=count(raw.total_tokens)??(input!==null&&output!==null?input+output:null);
 if(input===null&&output===null&&total===null)return null;
 return {input,output,total,cached:count(raw.prompt_tokens_details?.cached_tokens??raw.prompt_cache_hit_tokens??raw.input_tokens_details?.cached_tokens),reasoning:count(raw.completion_tokens_details?.reasoning_tokens??raw.output_tokens_details?.reasoning_tokens)};
}
// Fallback only: ASCII characters / 4, other code points / 1.5. Never billed as reported usage.
export function tokenWeight(text:string){let weight=0;for(const char of text)weight+=(char.codePointAt(0) ?? 0) < 128 ? 0.25 : 2 / 3;return weight;}
export type UsageIdentity={owner:string;userId:string;conversationId?:string;runId?:string;turnId?:string;purpose:'intent'|'generation'|'gateway'};
export class XiaopUsageStore{
 constructor(private db:Database.Database){db.exec(`CREATE TABLE IF NOT EXISTS xiaop_token_usage(
 id TEXT PRIMARY KEY,owner TEXT NOT NULL,user_id TEXT NOT NULL,conversation_id TEXT,run_id TEXT,turn_id TEXT,purpose TEXT NOT NULL,model TEXT,
 input_tokens INTEGER,output_tokens INTEGER,total_tokens INTEGER,cached_tokens INTEGER,reasoning_tokens INTEGER,
 estimated_input_tokens INTEGER,estimated_output_tokens INTEGER,estimate_method TEXT NOT NULL DEFAULT 'chars-v1',
 usage_source TEXT NOT NULL DEFAULT 'unavailable',status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL,finished_at INTEGER);
 CREATE INDEX IF NOT EXISTS xiaop_token_usage_owner_time ON xiaop_token_usage(owner,created_at);
 `);
 const columns=new Set((db.prepare('PRAGMA table_info(xiaop_token_usage)').all() as Array<{name:string}>).map(row=>row.name));
 for(const [name,type] of Object.entries({conversation_id:'TEXT',run_id:'TEXT',turn_id:'TEXT',cached_tokens:'INTEGER',reasoning_tokens:'INTEGER',estimate_method:"TEXT NOT NULL DEFAULT 'chars-v1'"}))if(!columns.has(name))db.exec(`ALTER TABLE xiaop_token_usage ADD COLUMN ${name} ${type}`);
 db.exec('CREATE INDEX IF NOT EXISTS xiaop_token_usage_owner_conversation ON xiaop_token_usage(owner,conversation_id)');
 }
 start(identity:UsageIdentity){const id=randomUUID();this.db.prepare(`INSERT INTO xiaop_token_usage(id,owner,user_id,conversation_id,run_id,turn_id,purpose,created_at) VALUES(?,?,?,?,?,?,?,?)`).run(id,identity.owner,identity.userId,identity.conversationId??null,identity.runId??null,identity.turnId??null,identity.purpose,Date.now());return id;}
 request(owner:string,id:string,model:string,input:number){this.db.prepare('UPDATE xiaop_token_usage SET model=?,estimated_input_tokens=? WHERE owner=? AND id=?').run(model,input,owner,id);}
 report(owner:string,id:string,usage:TokenUsage){this.db.prepare(`UPDATE xiaop_token_usage SET input_tokens=COALESCE(?,input_tokens),output_tokens=COALESCE(?,output_tokens),total_tokens=COALESCE(?,total_tokens),cached_tokens=COALESCE(?,cached_tokens),reasoning_tokens=COALESCE(?,reasoning_tokens) WHERE owner=? AND id=?`).run(usage.input,usage.output,usage.total,usage.cached,usage.reasoning,owner,id);}
 finish(owner:string,id:string,status:'success'|'error'|'aborted',output:number){this.db.prepare(`UPDATE xiaop_token_usage SET status=?,finished_at=?,estimated_output_tokens=?,total_tokens=COALESCE(total_tokens,input_tokens+output_tokens),usage_source=CASE WHEN input_tokens IS NOT NULL AND output_tokens IS NOT NULL THEN 'reported' WHEN input_tokens IS NOT NULL OR output_tokens IS NOT NULL OR total_tokens IS NOT NULL THEN 'partial' WHEN estimated_input_tokens IS NOT NULL THEN 'estimated' ELSE 'unavailable' END WHERE owner=? AND id=? AND status='pending'`).run(status,Date.now(),output,owner,id);}
 summary(owner:string){return this.db.prepare(`SELECT COUNT(*) AS requests, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending_requests,
 SUM(CASE WHEN usage_source='reported' THEN 1 ELSE 0 END) AS reported_requests,
 SUM(CASE WHEN usage_source='estimated' THEN 1 ELSE 0 END) AS estimated_requests,
 SUM(CASE WHEN usage_source='partial' THEN 1 ELSE 0 END) AS partial_requests,
 SUM(input_tokens) AS reported_input_tokens,SUM(output_tokens) AS reported_output_tokens,SUM(total_tokens) AS reported_total_tokens,
 SUM(CASE WHEN usage_source='estimated' THEN estimated_input_tokens ELSE NULL END) AS fallback_input_tokens,
 SUM(CASE WHEN usage_source='estimated' THEN estimated_output_tokens ELSE NULL END) AS fallback_output_tokens
 FROM xiaop_token_usage WHERE owner=?`).get(owner);}
}
