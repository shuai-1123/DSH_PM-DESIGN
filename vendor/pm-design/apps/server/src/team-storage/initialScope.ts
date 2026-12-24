import {randomUUID} from 'node:crypto';
import type {DatabaseSync} from 'node:sqlite';

/** Same stable directory identity for local and team manual creation. */
export function buildInitialScope(name:string,surfaceId:string){
 const scopeId=`screen-${surfaceId}`;
 return {bindings:[{scopeId,title:name.trim(),manual:true,source:'manual' as const,surfaceKind:'screen' as const,surfaceId,parentScreenId:null,blocks:[],platform:'web' as const,prototypeMode:'ai' as const}],navOrder:[scopeId]};
}
export function seedStorageInitialScope(db:DatabaseSync,projectId:string,name:string,time:string){
 const value=buildInitialScope(name,'scope-'+randomUUID().replaceAll('-',''));
 db.prepare('INSERT INTO scope_bindings VALUES(?,?,1,?) ON CONFLICT(project_id) DO NOTHING').run(projectId,JSON.stringify(value),time);
 return value;
}
/** Repair only legacy blank mini projects with no binding row at all. An explicit
 * empty row means initialization was skipped or the directory was intentionally cleared. */
export function repairBlankMiniScopes(db:DatabaseSync){
 const projects=db.prepare(`SELECT id,name FROM projects p WHERE project_kind='mini' AND length(trim(name))>0
  AND NOT EXISTS(SELECT 1 FROM scope_bindings s WHERE s.project_id=p.id)
  AND NOT EXISTS(SELECT 1 FROM documents d WHERE d.project_id=p.id AND length(trim(content))>0)`).all() as Array<{id:string;name:string}>;
 if(!projects.length)return 0;
 db.exec('BEGIN IMMEDIATE');try{for(const project of projects)seedStorageInitialScope(db,project.id,project.name,new Date().toISOString());db.exec('COMMIT');}catch(error){db.exec('ROLLBACK');throw error;}
 return projects.length;
}
