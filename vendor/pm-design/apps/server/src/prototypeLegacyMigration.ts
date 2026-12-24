import fs from'node:fs';import path from'node:path';import {parse}from'parse5';
import {repairLegacyPrototypeNavigation}from'../../shared/prototypeLegacyNavigation';
import {readHtmlDocuments,writeHtmlDocuments}from'../../shared/prototypeHtmlDocuments';
import {DATA_DIR}from'./config';import{getDb}from'./db';import{getDocument}from'./documents';
import{sealPrototypeSource,prototypeContentDigest}from'./prototypeAcceptedContent';import{commitLocalDocumentMutation}from'./documentMutation';
import type {ScopeBinding}from'./scopeBindings';
export const LEGACY_NAVIGATION_MIGRATION='primary-navigation-v3';
export function prepareLegacyPrototypeMigration(source:string,directory:{bindings:ScopeBinding[];navOrder:string[]}){
 if(/<!--pm-preview-accepted:v2:[a-f0-9]{64}-->/.test(source))return {html:source,directory,bindingChanged:false,issues:[]};
 const physical=new Map<string,Record<string,string>>();const walk=(n:any)=>{const attrs=Object.fromEntries((n.attrs||[]).map((a:any)=>[a.name,a.value]));if(attrs.id)physical.set(attrs.id,{...attrs,tag:n.tagName});if(!['script','style'].includes(n.tagName))for(const child of n.childNodes||n.content?.childNodes||[])walk(child);};walk(parse(source));
 const docs=readHtmlDocuments(source),issues:Array<{kind:string;scopeId?:string;surfaceId?:string;reason?:string}>=[];
 const bindings=directory.bindings.flatMap(original=>{const b={...original};if(!b.surfaceId||b.pageKind)return[b];const surfaceId=b.surfaceId;const attrs=physical.get(surfaceId);
  if(!attrs&&!docs?.some(d=>d.surfaceId===surfaceId||d.aliases?.includes(surfaceId))){issues.push({kind:'missing-target-pending',scopeId:b.scopeId,surfaceId:b.surfaceId});b.surfaceId=null;return[b];}
  if(attrs&&(attrs.tag==='dialog'||/(?:^|\s)(?:modal|drawer)(?:\s|$)/.test(attrs.class||''))){issues.push({kind:'internal-directory-removed',scopeId:b.scopeId,surfaceId:b.surfaceId});return[];}
  return[b];
 });
 const ids=bindings.filter(b=>b.surfaceId&&!b.pageKind).map(b=>b.surfaceId!);let html=source;
 const repair=(content:string)=>{const clean=content.replace(/<script data-pm-authored-navigation-compat="1">[\s\S]*?<\/script>\n?/g,'');const r=repairLegacyPrototypeNavigation(clean,ids,{repairVisibilityState:true});if(!r.changed)return {html:content,changed:false,reason:r.reason};if(r.changed)issues.push({kind:'navigation-added',reason:r.reason});return r;};
 if(docs){let changed=false;const next=docs.map(d=>{const r=repair(d.html);changed||=r.changed;return {...d,html:r.html};});if(changed)html=writeHtmlDocuments(next);}else html=repair(source).html;
 const removed=new Set(issues.filter(i=>i.kind==='internal-directory-removed').map(i=>i.scopeId));
 return {html,directory:{...directory,bindings,navOrder:directory.navOrder.filter(id=>!removed.has(id))},bindingChanged:issues.some(i=>i.kind!=='navigation-added'),issues};
}
/** Versioned, CAS-protected migration. Snapshots and unrelated documents remain immutable. */
export function migrateLegacyPrototypeProjects(){
 const db=getDb();db.exec('CREATE TABLE IF NOT EXISTS prototype_navigation_migrations(project_id TEXT PRIMARY KEY, migration TEXT NOT NULL, prototype_revision INTEGER, binding_revision INTEGER, diagnostics_json TEXT, updated_at TEXT NOT NULL)');
 const rows=db.prepare("SELECT p.id,p.name,p.updated_at as projectUpdatedAt,d.revision,d.updated_by,b.bindings_json,b.revision as binding_revision FROM projects p JOIN documents d ON d.project_id=p.id AND d.type='prototype' JOIN scope_bindings b ON b.project_id=p.id WHERE length(d.content)>100").all() as any[];
 const report:any[]=[];for(const row of rows){try{
  if(db.prepare("SELECT 1 FROM chat_runs WHERE project_id=? AND status IN ('running','queued') LIMIT 1").get(row.id)){report.push({id:row.id,name:row.name,status:'active-skipped'});continue;}
  const done=db.prepare('SELECT * FROM prototype_navigation_migrations WHERE project_id=?').get(row.id) as any;
  if(done?.migration===LEGACY_NAVIGATION_MIGRATION&&done.prototype_revision===row.revision&&done.binding_revision===row.binding_revision)continue;
  const doc=getDocument(row.id,'prototype');if(!doc)continue;const directory=JSON.parse(row.bindings_json);if(!Array.isArray(directory.bindings)||!Array.isArray(directory.navOrder))continue;
  const result=prepareLegacyPrototypeMigration(doc.content,directory);const changed=result.html!==doc.content||result.bindingChanged;
  let revision=row.revision,bindingRevision=row.binding_revision;
  if(changed){
   const folder=path.join(DATA_DIR,'migrations',LEGACY_NAVIGATION_MIGRATION,row.id);fs.mkdirSync(folder,{recursive:true});
   const backup=path.join(folder,`before-${row.revision}-${row.binding_revision}.json`);if(!fs.existsSync(backup))fs.writeFileSync(backup,JSON.stringify({projectId:row.id,projectUpdatedAt:row.projectUpdatedAt,prototype:doc,bindings:directory,bindingRevision:row.binding_revision}));
   const content=sealPrototypeSource(result.html,{navigationVersion:1});const saved=commitLocalDocumentMutation({preserveUserUpdatedAt:true,projectId:row.id,userId:row.updated_by,writes:result.html!==doc.content?[{type:'prototype',content,expectedRevision:row.revision,acceptedPrototypeDigest:prototypeContentDigest(content)}]:[],binding:result.bindingChanged?{bindingsJson:JSON.stringify(result.directory),expectedRevision:row.binding_revision}:undefined});
   revision=saved.documents.find(d=>d.type==='prototype')?.revision||revision;bindingRevision=saved.bindingRevision||bindingRevision;
  }
  const item={id:row.id,name:row.name,status:changed?'repaired':'compatible',revision,bindingRevision,issues:result.issues};report.push(item);
  db.prepare('INSERT OR REPLACE INTO prototype_navigation_migrations VALUES(?,?,?,?,?,?)').run(row.id,LEGACY_NAVIGATION_MIGRATION,revision,bindingRevision,JSON.stringify(item),new Date().toISOString());
 }catch(error){report.push({id:row.id,name:row.name,status:'failed',error:error instanceof Error?error.message:String(error)});}}
 const folder=path.join(DATA_DIR,'migrations',LEGACY_NAVIGATION_MIGRATION);fs.mkdirSync(folder,{recursive:true});if(report.length)fs.writeFileSync(path.join(folder,'latest-report.json'),JSON.stringify(report,null,2));return report;
}
