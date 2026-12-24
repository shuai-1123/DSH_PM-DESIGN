import Database from "better-sqlite3";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { buildLibraryScopePackages } from "../src/prototypeLibraryScopes.js";
import { parseBindingsJson } from "../src/scopeBindings.js";
const path = process.argv[2];
if (!path) throw new Error("DB path required");
const apply=process.argv.includes("--apply");
const db=new Database(path,{readonly:!apply,fileMustExist:true});
db.pragma("busy_timeout=8000");
const projects=db.prepare(`SELECT p.id,p.name,p.team_id,p.created_by FROM projects p WHERE p.id IN (SELECT project_id FROM document_library WHERE enabled=1 UNION SELECT project_id FROM project_shares WHERE enabled=1)`).all() as {id:string;name:string;team_id:string;created_by:string}[];
const plans=projects.map(project=>{
 const docs=db.prepare("SELECT type,content,revision FROM documents WHERE project_id=?").all(project.id) as {type:string;content:string;revision:number}[];
 const row=db.prepare("SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?").get(project.id) as {bindings_json:string;revision:number}|undefined;
 const parsed=parseBindingsJson(row?.bindings_json||"[]");
 const packages=buildLibraryScopePackages({html:docs.find(d=>d.type==='prototype')?.content||'',requirements:docs.find(d=>d.type==='requirements')?.content||'',prd:docs.find(d=>d.type==='prd')?.content||'',bindings:parsed.bindings,navOrder:parsed.navOrder});
 return {project,docs,row,packages};
});
console.log(JSON.stringify(plans.map(p=>({project:p.project.name,scopes:p.packages.map(s=>({title:s.title,scopeId:s.scopeId,root:s.surfaceId,parts:s.surfaceIds.length}))}))));
if(apply) {
 const dir=join(dirname(path),'backups');mkdirSync(dir,{recursive:true});
 const backup=join(dir,`pm-before-scope-library-reconcile-${Date.now()}.sqlite`);await db.backup(backup);
 let inserted=0,updated=0,removed=0;
 db.transaction(()=>{
  const columns=db.prepare('PRAGMA table_info(prototype_library)').all() as {name:string}[];
  for(const name of ['source_scope_id','surface_ids_json','scope_metadata_json']) if(!columns.some(c=>c.name===name)) db.exec(`ALTER TABLE prototype_library ADD COLUMN ${name} TEXT`);
  for(const {project,docs,row,packages} of plans) {
   if(!packages.length) continue;
   for(const d of docs) {const latest=db.prepare('SELECT content,revision FROM documents WHERE project_id=? AND type=?').get(project.id,d.type) as {content:string;revision:number};if(latest.content!==d.content||latest.revision!==d.revision)throw new Error('Document changed; retry');}
   const latest=db.prepare('SELECT bindings_json,revision FROM scope_bindings WHERE project_id=?').get(project.id) as typeof row;
   if(JSON.stringify(latest)!==JSON.stringify(row))throw new Error('Bindings changed; retry');
   const old=db.prepare('SELECT id,source_surface_id,source_scope_id,folder_id FROM prototype_library WHERE source_project_id=? AND team_id=?').all(project.id,project.team_id) as {id:string;source_surface_id:string;source_scope_id:string|null;folder_id:string|null}[];
   const keep=new Set<string>();
   for(const s of packages) {
    const existing=old.find(o=>o.source_scope_id===s.scopeId)||old.find(o=>!o.source_scope_id&&o.source_surface_id===s.surfaceId);
    const id=existing?.id||randomUUID();keep.add(id);
    const now=new Date().toISOString();const hash=createHash('sha256').update(s.html.trim()).digest('hex');
    if(existing){db.prepare('UPDATE prototype_library SET title=?,aliases_json=?,kind=?,html=?,source_surface_id=?,source_scope_id=?,surface_ids_json=?,scope_metadata_json=?,prototype_mode=?,content_hash=?,updated_at=? WHERE id=?').run(s.title,JSON.stringify([s.title]),s.kind,s.html,s.surfaceId,s.scopeId,JSON.stringify(s.surfaceIds),JSON.stringify({binding:s.binding,platform:s.platform}),s.mode,hash,now,id);updated++;}
    else{db.prepare('INSERT INTO prototype_library (id,created_by,title,aliases_json,kind,html,source_project_id,source_surface_id,source_scope_id,surface_ids_json,scope_metadata_json,prototype_mode,content_hash,team_id,folder_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,?,?)').run(id,project.created_by,s.title,JSON.stringify([s.title]),s.kind,s.html,project.id,s.surfaceId,s.scopeId,JSON.stringify(s.surfaceIds),JSON.stringify({binding:s.binding,platform:s.platform}),s.mode,hash,project.team_id,now,now);inserted++;}
   }
   for(const o of old) if(!keep.has(o.id)){db.prepare('DELETE FROM prototype_library WHERE id=?').run(o.id);removed++;}
  }
 })();
 console.log(JSON.stringify({backup,inserted,updated,removed,scopes:plans.reduce((n,p)=>n+p.packages.length,0)}));
}
db.close();
