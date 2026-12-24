import type Database from 'better-sqlite3';
const TTL=90_000;
export function claimCanvasExecution(db:Database.Database,runId:string,owner:string,now=Date.now()){
 db.exec('CREATE TABLE IF NOT EXISTS prototype_canvas_execution_owners(run_id TEXT PRIMARY KEY,owner TEXT NOT NULL,heartbeat INTEGER NOT NULL)');
 db.transaction(()=>{const current=db.prepare('SELECT owner,heartbeat FROM prototype_canvas_execution_owners WHERE run_id=?').get(runId) as {owner:string;heartbeat:number}|undefined;
  if(current&&current.owner!==owner&&now-current.heartbeat<TTL)throw Error('此任务已有生成进程，请勿重复启动');
  db.prepare('INSERT INTO prototype_canvas_execution_owners VALUES(?,?,?) ON CONFLICT(run_id) DO UPDATE SET owner=excluded.owner,heartbeat=excluded.heartbeat').run(runId,owner,now);
 })();
}
export function ownsCanvasExecution(db:Database.Database,runId:string,owner:string){return Boolean(db.prepare('SELECT 1 FROM prototype_canvas_execution_owners WHERE run_id=? AND owner=?').get(runId,owner));}
export function heartbeatCanvasExecution(db:Database.Database,runId:string,owner:string){return db.prepare('UPDATE prototype_canvas_execution_owners SET heartbeat=? WHERE run_id=? AND owner=?').run(Date.now(),runId,owner).changes===1;}
export function releaseCanvasExecution(db:Database.Database,runId:string,owner:string){db.prepare('DELETE FROM prototype_canvas_execution_owners WHERE run_id=? AND owner=?').run(runId,owner);}
