import {createHash} from 'node:crypto';
import {officialSkills} from './team-storage/officialSkills.generated.js';
import {officialSkillPackageForContent,currentOfficialPackage,knownOfficialName} from './officialSkillPackages.js';
import {compileSkillPackage,recoverLegacySkillPackage,validateSkillPackageFiles,type SkillPackageFiles} from '../../shared/skillPackageFiles.js';
export type OfficialRow={id:string;kind:string;name:string;content:string;package_files_json:string;official_state_json?:string};
type Snapshot={content:string;files:string;version:string;at:string};
type State={origin:'official'|'imported';version:string;baseline?:Snapshot;backups?:Snapshot[];pausedVersion?:string;autoVersion?:string};
export function ensureOfficialSkillSchema(db:any){const columns=db.prepare('PRAGMA table_info(skill_templates)').all();if(!columns.some((c:any)=>c.name==='official_state_json'))db.exec("ALTER TABLE skill_templates ADD COLUMN official_state_json TEXT NOT NULL DEFAULT '{}'");}
function state(row:OfficialRow):State|undefined{const value=JSON.parse(row.official_state_json||'{}');return value.origin?value:undefined;}
function files(raw:string){return raw&&raw!=='{}'?validateSkillPackageFiles(JSON.parse(raw)):undefined;}
export function officialSkillDigest(content:string,raw:string){const f=files(raw);return createHash('sha256').update(JSON.stringify([content.trim(),f?Object.entries(f).sort(([a],[b])=>a.localeCompare(b)):null])).digest('hex').slice(0,16);}
export function latestOfficialSkill(kind:string){const seed=officialSkills.find(s=>s.kind===kind);if(!seed)throw new Error('Skill 类型无效');return {kind:seed.kind,name:seed.name,content:seed.content,packageFiles:seed.packageFiles as SkillPackageFiles,version:officialSkillDigest(seed.content,JSON.stringify(seed.packageFiles))};}
function snapshot(row:OfficialRow):Snapshot{return {content:row.content,files:row.package_files_json,version:officialSkillDigest(row.content,row.package_files_json),at:new Date().toISOString()};}
export function markOfficialSkill(db:any,id:string,origin:State['origin']){ensureOfficialSkillSchema(db);const row=db.prepare('SELECT * FROM skill_templates WHERE id=?').get(id) as OfficialRow;if(!row)throw new Error('Skill 不存在');const original=snapshot(row);const target=currentOfficialPackage(row.kind,row.name);const currentVersion=target?officialSkillDigest(compileSkillPackage(target),JSON.stringify(target)):'';db.prepare('UPDATE skill_templates SET official_state_json=? WHERE id=?').run(JSON.stringify({origin,version:original.version,...(origin==='official'?{baseline:original,...(original.version===currentVersion?{autoVersion:currentVersion}:{})}:{} )}),id);}
function untouchedKnownPackage(row:OfficialRow){
 const target=officialSkillPackageForContent(row.kind,row.content);if(!target)return undefined;
 const current=files(row.package_files_json);
 if(current){const expected=recoverLegacySkillPackage(row.content)||{'SKILL.md':{encoding:'utf8' as const,content:row.content}};
  if(officialSkillDigest(row.content,JSON.stringify(current))!==officialSkillDigest(row.content,JSON.stringify(expected)))return undefined;
 }
 return target;
}
/** Caller wraps this in its row-scope transaction; full files and origin protect user edits. */
export function migrateOfficialSkillRow(db:any,row:OfficialRow,revisioned=false){
 const old=state(row);if(old?.origin==='imported')return;
 const matched=untouchedKnownPackage(row);
 const target=matched||(old?.origin==='official'?currentOfficialPackage(row.kind,row.name):undefined);if(!target)return;
 // An old import cannot be distinguished by content alone. Preserve unknown names/sources.
 if(!old&&row.id!=='official-'+row.kind&&!(knownOfficialName(row.kind,row.name)&&(Number((row as any).is_default)===1||/官方|系统种子/.test(String((row as any).description||'')))))return;
 const content=compileSkillPackage(target),raw=JSON.stringify(target),version=officialSkillDigest(content,raw);
 if(old?.pausedVersion===latestOfficialSkill(row.kind).version)return;
 if(old?.autoVersion===version&&(!matched||(content===row.content&&officialSkillDigest(row.content,row.package_files_json)===version)))return;
 if(content===row.content&&officialSkillDigest(row.content,row.package_files_json)===version){if(!old)markOfficialSkill(db,row.id,'official');return;}
 const original=db.prepare('SELECT * FROM skill_templates WHERE id=?').get(row.id) as Record<string,unknown>;
 const before=snapshot(row),next:State={origin:'official',version,autoVersion:version,baseline:{content,files:raw,version,at:new Date().toISOString()},backups:[...(old?.backups||[]),before].slice(-5)};
 const changed=db.prepare(`UPDATE skill_templates SET content=?,package_files_json=?,official_state_json=?,updated_at=?${revisioned?',revision=revision+1':''} WHERE id=? AND content=? AND package_files_json=?`).run(content,raw,JSON.stringify(next),new Date().toISOString(),row.id,row.content,row.package_files_json);
 if(Number(changed.changes)&&old?.origin==='official'&&(!matched||old.baseline&&officialSkillDigest(row.content,row.package_files_json)!==old.baseline.version)){
  const id='preserved-'+createHash('sha256').update(row.id+before.version).digest('hex').slice(0,24);
  if(!db.prepare('SELECT id FROM skill_templates WHERE id=?').get(id)){
   const copy:Record<string,unknown>={...original,id,name:row.name+'（更新前自定义保留）',is_default:0,official_state_json:JSON.stringify({origin:'imported',version:before.version})};
   if('revision' in copy)copy.revision=1;
   const keys=Object.keys(copy);db.prepare(`INSERT INTO skill_templates (${keys.map(k=>'"'+k+'"').join(',')}) VALUES (${keys.map(()=>'?').join(',')})`).run(...keys.map(k=>copy[k]));
  }
 }
 return Number(changed.changes)>0;
}
export function officialSkillUpdateInfo(row:OfficialRow){const s=state(row),latest=latestOfficialSkill(row.kind);const digest=officialSkillDigest(row.content,row.package_files_json);return {origin:s?.origin||'unknown',version:s?.version||'',latestVersion:latest.version,customized:!!s?.baseline&&digest!==s.baseline.version,updateAvailable:digest!==latest.version,canRollback:!!s?.backups?.length,digest};}
export function rollbackOfficialSkill(db:any,row:OfficialRow,expectedDigest:string,revisioned=false){
 const info=officialSkillUpdateInfo(row);if(!expectedDigest||expectedDigest!==info.digest)throw Object.assign(new Error('Skill 已变化，请刷新后重试'),{status:409});
 if(info.customized)throw Object.assign(new Error('升级后已有自定义修改，已保留原稿；请先另存后再恢复'),{status:409});
 const s=state(row),backup=s?.backups?.at(-1);if(s?.origin!=='official'||!backup)throw new Error('没有可恢复的官方升级备份');
 // Restoring never changes its name, default choice or any other Skill.
 const next:State={...s,version:backup.version,baseline:backup,backups:s.backups!.slice(0,-1),pausedVersion:info.latestVersion};
 const changed=db.prepare(`UPDATE skill_templates SET content=?,package_files_json=?,official_state_json=?,updated_at=?${revisioned?',revision=revision+1':''} WHERE id=? AND content=? AND package_files_json=?`).run(backup.content,backup.files,JSON.stringify(next),new Date().toISOString(),row.id,row.content,row.package_files_json);
 if(!Number(changed.changes))throw Object.assign(new Error('Skill 已变化，请刷新后重试'),{status:409});
}

/** Startup migration covers every local workspace, retaining IDs/default choices. */
export function migrateOfficialSkillCatalog(db:any){
 ensureOfficialSkillSchema(db);let changed=0;
 for(const row of db.prepare('SELECT * FROM skill_templates WHERE is_builtin=0').all() as OfficialRow[])if(migrateOfficialSkillRow(db,row))changed++;
 return changed;
}
