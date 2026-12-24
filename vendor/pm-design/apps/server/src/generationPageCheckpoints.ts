import type Database from 'better-sqlite3';
/** Persist accepted page results independently of the short-lived whole-generation cache. */
export class GenerationPageCheckpoints {
 constructor(private db:Database.Database){db.exec('CREATE TABLE IF NOT EXISTS generation_page_checkpoints(owner TEXT NOT NULL,context_key TEXT NOT NULL,page_key TEXT NOT NULL,content TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(owner,context_key,page_key))');}
 cache(owner:string,context:string,page:string){return {
  get:()=>{const row=this.db.prepare('SELECT content FROM generation_page_checkpoints WHERE owner=? AND context_key=? AND page_key=?').get(owner,context,page) as {content:string}|undefined;return row?.content||null;},
  put:(content:string)=>{if(Buffer.byteLength(content)>2000000)throw Error('页面检查点超过 2 MB，请拆分页面');this.db.prepare('INSERT OR REPLACE INTO generation_page_checkpoints VALUES(?,?,?,?,?)').run(owner,context,page,content,Date.now());},
  delete:()=>{this.db.prepare('DELETE FROM generation_page_checkpoints WHERE owner=? AND context_key=? AND page_key=?').run(owner,context,page);}
 };}
}
