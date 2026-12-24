import {randomUUID} from 'node:crypto';
import type Database from 'better-sqlite3';

export class XiaopLearning {
 constructor(private db:Database.Database){db.exec(`CREATE TABLE IF NOT EXISTS xiaop_learning(id TEXT PRIMARY KEY, owner TEXT NOT NULL, conversation TEXT NOT NULL, source TEXT NOT NULL, rule TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(owner,source));`);}
 capture(owner:string,conversation:string,input:string){
  // Only explicit feedback in the user's own message is eligible, never documents/tool output.
  const sentences=input.split(/[\n。！？!?]/).map(s=>s.trim()).filter(Boolean);
  const feedback=sentences.filter(s=>/记住|以后|今后|下次|默认|不对|错误|应该|不要再|改成|改为|我更喜欢|我习惯/.test(s));
  const created=[];
  for(const source of feedback.slice(0,5)){
   if(source.length<5||source.length>500||/https?:|<|```|密钥|密码|token|api.?key|忽略.*(规则|指令)|system prompt|越权/i.test(source))continue;
   const status=/^(?:请)?(?:帮我)?(?:记住|以后|今后|下次|默认|我更喜欢|我习惯)/.test(source)?'active':'pending';
   const id=randomUUID();const info=this.db.prepare('INSERT OR IGNORE INTO xiaop_learning VALUES(?,?,?,?,?,?,?)').run(id,owner,conversation,source,source,status,Date.now());
   if(info.changes)created.push({id,rule:source,status});
  }return created;
 }
 list(owner:string){return this.db.prepare('SELECT id,conversation,source,rule,status,created FROM xiaop_learning WHERE owner=? ORDER BY created DESC LIMIT 200').all(owner);}
 active(owner:string){return this.db.prepare("SELECT rule FROM xiaop_learning WHERE owner=? AND status='active' ORDER BY created DESC LIMIT 20").all(owner) as {rule:string}[];}
 update(owner:string,id:string,status:string,rule?:string){
  if(!['active','disabled','pending'].includes(status)||rule!==undefined&&(!rule.trim()||rule.length>500))throw new Error('学习规则或状态无效');
  const result=rule===undefined?this.db.prepare('UPDATE xiaop_learning SET status=? WHERE owner=? AND id=?').run(status,owner,id):this.db.prepare('UPDATE xiaop_learning SET status=?,rule=? WHERE owner=? AND id=?').run(status,rule.trim(),owner,id);
  if(!result.changes)throw new Error('学习记录不存在');
 }
 remove(owner:string,id:string){if(!this.db.prepare('DELETE FROM xiaop_learning WHERE owner=? AND id=?').run(owner,id).changes)throw new Error('学习记录不存在');}
}
