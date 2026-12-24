import {createHash} from 'node:crypto';
import type Database from 'better-sqlite3';
const MAX_BYTES=2_000_000,TTL=30*60_000;
export function generationCacheKey(identity:unknown){return createHash('sha256').update(JSON.stringify(['validated-prototype-v1',identity])).digest('hex');}
/** Exact context keys; never cache CLI execution, errors, partial streams or credentials. */
export class GenerationArtifactCache {
 constructor(private db:Database.Database){db.exec('CREATE TABLE IF NOT EXISTS generation_artifact_cache(owner TEXT NOT NULL,cache_key TEXT NOT NULL,content TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(owner,cache_key))');}
 get(owner:string,key:string,now=Date.now()):string|null{const row=this.db.prepare('SELECT content FROM generation_artifact_cache WHERE owner=? AND cache_key=? AND created_at>?').get(owner,key,now-TTL) as {content:string}|undefined;return row?.content||null;}
 delete(owner:string,key:string){this.db.prepare('DELETE FROM generation_artifact_cache WHERE owner=? AND cache_key=?').run(owner,key);}
 put(owner:string,key:string,content:string,now=Date.now()){
  if(Buffer.byteLength(content)>MAX_BYTES)return;
  this.db.transaction(()=>{
   this.db.prepare('DELETE FROM generation_artifact_cache WHERE created_at<=?').run(now-TTL);
   this.db.prepare('INSERT OR REPLACE INTO generation_artifact_cache VALUES(?,?,?,?)').run(owner,key,content,now);
   this.db.prepare('DELETE FROM generation_artifact_cache WHERE rowid NOT IN (SELECT rowid FROM generation_artifact_cache ORDER BY created_at DESC,rowid DESC LIMIT 32)').run();
  })();
 }
}
