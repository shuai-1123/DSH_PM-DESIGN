import type Database from 'better-sqlite3';
export interface TimingSamples {read(profile:string,phase:string):number[];record(profile:string,phase:string,duration:number):void;}
/** Only bounded aggregate timing samples; no prompts, document text or credentials. */
export class GenerationTimingStore implements TimingSamples {
 constructor(private db:Database.Database){db.exec('CREATE TABLE IF NOT EXISTS generation_timing_samples(id INTEGER PRIMARY KEY,profile TEXT NOT NULL,phase TEXT NOT NULL,duration INTEGER NOT NULL,created_at INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS generation_timing_profile ON generation_timing_samples(profile,phase,id)');}
 read(profile:string,phase:string){return (this.db.prepare('SELECT duration FROM generation_timing_samples WHERE profile=? AND phase=? ORDER BY id DESC LIMIT 20').all(profile,phase) as {duration:number}[]).map(row=>row.duration);}
 record(profile:string,phase:string,duration:number){if(!Number.isFinite(duration)||duration<0)return;this.db.transaction(()=>{
 this.db.prepare('INSERT INTO generation_timing_samples(profile,phase,duration,created_at) VALUES(?,?,?,?)').run(profile,phase,Math.round(duration),Date.now());
 this.db.prepare('DELETE FROM generation_timing_samples WHERE profile=? AND phase=? AND id NOT IN (SELECT id FROM generation_timing_samples WHERE profile=? AND phase=? ORDER BY id DESC LIMIT 20)').run(profile,phase,profile,phase);
 this.db.prepare('DELETE FROM generation_timing_samples WHERE id NOT IN (SELECT id FROM generation_timing_samples ORDER BY id DESC LIMIT 10000)').run();})();}
}
