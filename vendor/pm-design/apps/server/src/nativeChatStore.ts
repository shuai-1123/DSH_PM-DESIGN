import {createHash,randomUUID} from 'node:crypto';
import type Database from 'better-sqlite3';
import type {NativeAgent} from './agents/nativeSessionArgs.js';
import {validNativeSessionId} from './agents/nativeSessionArgs.js';
const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
export type NativeBinding={binding_key:string;conversation_key:string;agent:NativeAgent;fingerprint:string;session_id:string;workspace_id:string;state:string;reference_digest:string;handoff_json:string;lease:string;owner_pid:number;updated_at:number};
export function ensureNativeChatStore(db:Database.Database){db.exec(`CREATE TABLE IF NOT EXISTS native_chat_bindings(binding_key TEXT PRIMARY KEY,conversation_key TEXT NOT NULL,agent TEXT NOT NULL,fingerprint TEXT NOT NULL,session_id TEXT NOT NULL DEFAULT '',workspace_id TEXT NOT NULL,state TEXT NOT NULL,reference_digest TEXT NOT NULL DEFAULT '',handoff_json TEXT NOT NULL DEFAULT '',lease TEXT NOT NULL DEFAULT '',owner_pid INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS idx_native_chat_conversation ON native_chat_bindings(conversation_key,updated_at);CREATE UNIQUE INDEX IF NOT EXISTS idx_native_chat_session ON native_chat_bindings(agent,session_id) WHERE session_id!='' AND state='ready';CREATE TABLE IF NOT EXISTS native_chat_disabled(fingerprint TEXT PRIMARY KEY,reason TEXT NOT NULL,updated_at INTEGER NOT NULL);`);}
export function nativeBindingKey(conversation:string,agent:NativeAgent,fingerprint:string){return hash(JSON.stringify([conversation,agent,fingerprint]));}
export function readNativeBinding(db:Database.Database,key:string):NativeBinding|undefined{ensureNativeChatStore(db);return db.prepare('SELECT * FROM native_chat_bindings WHERE binding_key=?').get(key) as NativeBinding|undefined;}
export function nativeDisabledReason(db:Database.Database,fingerprint:string):string{ensureNativeChatStore(db);const row=db.prepare('SELECT reason,updated_at FROM native_chat_disabled WHERE fingerprint=?').get(fingerprint) as {reason:string;updated_at:number}|undefined;return row&&Date.now()-row.updated_at<600000?row.reason:'';}
export function disableNativeFingerprint(db:Database.Database,fingerprint:string,reason:string){ensureNativeChatStore(db);db.prepare('INSERT OR REPLACE INTO native_chat_disabled VALUES(?,?,?)').run(fingerprint,reason,Date.now());}
export function claimNativeBinding(db:Database.Database,conversation:string,agent:NativeAgent,fingerprint:string,onlyExisting=false):{binding:NativeBinding;resumed:boolean}|null{
 ensureNativeChatStore(db);const key=nativeBindingKey(conversation,agent,fingerprint);
 return db.transaction(()=>{
  const old=readNativeBinding(db,key);const resumed=old?.state==='ready'&&validNativeSessionId(old.session_id);
  if(onlyExisting&&!resumed)return null;
  if(old?.state==='busy'){
   let alive=false;try{process.kill(old.owner_pid,0);alive=true;}catch{}
   if(alive)throw new Error('当前原生会话仍在处理上一条消息，请稍后再试');
  }
  const lease=randomUUID(),workspace=resumed?old!.workspace_id:randomUUID();
  db.prepare('INSERT INTO native_chat_bindings VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(binding_key) DO UPDATE SET session_id=excluded.session_id,workspace_id=excluded.workspace_id,state=excluded.state,reference_digest=excluded.reference_digest,handoff_json=excluded.handoff_json,lease=excluded.lease,owner_pid=excluded.owner_pid,updated_at=excluded.updated_at')
   .run(key,hash(conversation),agent,fingerprint,resumed?old!.session_id:'',workspace,'busy',resumed?old!.reference_digest:'',resumed?old!.handoff_json:'',lease,process.pid,Date.now());
  return {binding:readNativeBinding(db,key)!,resumed:Boolean(resumed)};
 })();
}
export function finishNativeBinding(db:Database.Database,binding:NativeBinding,sessionId:string,referenceDigest:string,handoff=''){
 if(!validNativeSessionId(sessionId))throw new Error('智能体未返回可恢复的会话标识');
 const other=db.prepare("SELECT binding_key FROM native_chat_bindings WHERE agent=? AND session_id=? AND binding_key!=? AND state='ready'").get(binding.agent,sessionId,binding.binding_key);
 if(other)throw new Error('智能体返回了其他对话的会话标识，未建立共享会话');
 const result=db.prepare("UPDATE native_chat_bindings SET session_id=?,state='ready',reference_digest=?,handoff_json=?,lease='',owner_pid=0,updated_at=? WHERE binding_key=? AND lease=? AND state='busy'")
  .run(sessionId,referenceDigest,handoff,Date.now(),binding.binding_key,binding.lease);
 if(result.changes!==1)throw new Error('原生会话已切换，迟到结果不会提交');
}
export function invalidateNativeBinding(db:Database.Database,binding:NativeBinding){db.prepare("UPDATE native_chat_bindings SET state='invalid',lease='',owner_pid=0,updated_at=? WHERE binding_key=? AND lease=?").run(Date.now(),binding.binding_key,binding.lease);}
