import {pagination,pageInfo,likeValue} from './pagination.js';
import type {Express,Request} from 'express';
import type {DatabaseSync} from 'node:sqlite';
import {randomUUID,createHash} from 'node:crypto';
import {buildLibraryScopePackages} from '../prototypeLibraryScopes.js';
import {prepareLibraryInsertion} from '../prototypeLibraryApply.js';

type Helpers={projectRole:(req:Request,id:string)=>string;document:(id:string,type:string)=>any;bindings:(id:string)=>any;commit:(req:Request,writes:any[],binding:any)=>any;identity:(req:Request)=>{user:{id:string}}};
export function registerStorageLibrary(app:Express,db:DatabaseSync,h:Helpers){
 db.exec(`CREATE TABLE IF NOT EXISTS library_folders(id TEXT PRIMARY KEY,parent_id TEXT REFERENCES library_folders(id) ON DELETE CASCADE,name TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS library_items(id TEXT PRIMARY KEY,source_project_id TEXT NOT NULL,source_scope_id TEXT NOT NULL,folder_id TEXT REFERENCES library_folders(id) ON DELETE SET NULL,payload TEXT NOT NULL,created_by TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(source_project_id,source_scope_id));`);
 db.exec('CREATE INDEX IF NOT EXISTS library_items_updated_idx ON library_items(updated_at DESC,id); CREATE INDEX IF NOT EXISTS library_items_folder_idx ON library_items(folder_id,updated_at DESC); CREATE INDEX IF NOT EXISTS library_folders_parent_idx ON library_folders(parent_id);');
 const packageCache=new Map<string,{revision:string;value:any;bytes:number}>();let cacheBytes=0;
 const now=()=>new Date().toISOString(),id=()=>randomUUID().replaceAll('-','');
 const fail:(status:number,message:string)=>never=(status,message)=>{throw Object.assign(new Error(message),{status});};
 const one=(sql:string,...args:any[])=>db.prepare(sql).get(...args) as any;
 const all=(sql:string,...args:any[])=>db.prepare(sql).all(...args) as any[];
 const run=(sql:string,...args:any[])=>db.prepare(sql).run(...args);
 const transaction=<T>(operation:()=>T)=>{db.exec('BEGIN IMMEDIATE');try{const result=operation();db.exec('COMMIT');return result;}catch(error){db.exec('ROLLBACK');throw error;}};
 function project(req:Request,projectId:string,edit=false){
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(projectId))fail(400,'请选择有效需求');
  const value=one('SELECT id,name FROM projects WHERE id=?',projectId);if(!value)fail(404,'源需求不存在');
  const role=h.projectRole(req,projectId);if(!role||(edit&&!['owner','editor'].includes(role)))fail(403,'无权操作该需求');return value;
 }
 const sourceRevision=(projectId:string)=>JSON.stringify(all('SELECT type,revision FROM documents WHERE project_id=? ORDER BY type',projectId))+':'+(one('SELECT revision FROM scope_bindings WHERE project_id=?',projectId)?.revision||0);
 function packages(req:Request,projectId:string){
  const source=project(req,projectId),binding=h.bindings(projectId);
  const revision=sourceRevision(projectId)+':'+source.name;
  const cached=packageCache.get(projectId);
  if(cached?.revision===revision){packageCache.delete(projectId);packageCache.set(projectId,cached);return cached.value as {source:any;items:ReturnType<typeof buildLibraryScopePackages>};}
  if(cached){cacheBytes-=cached.bytes;packageCache.delete(projectId);}
  const result=buildLibraryScopePackages({html:h.document(projectId,'prototype')?.content||'',prd:h.document(projectId,'prd')?.content||'',requirements:h.document(projectId,'requirements')?.content||'',bindings:binding.bindings||[],navOrder:binding.navOrder||[]});
  const value={source,items:result},bytes=Buffer.byteLength(JSON.stringify(value));
  if(bytes<=16*1024*1024){while(packageCache.size>=128||cacheBytes+bytes>32*1024*1024){const oldest=packageCache.keys().next().value!;cacheBytes-=packageCache.get(oldest)!.bytes;packageCache.delete(oldest);}packageCache.set(projectId,{revision,value,bytes});cacheBytes+=bytes;}
  return value;
 }
 const folder=(folderId:unknown)=>{if(folderId==null||folderId==='')return null;if(typeof folderId!=='string'||!one('SELECT id FROM library_folders WHERE id=?',folderId))fail(400,'目录不存在');return folderId as string;};
 function mapped(row:any,full=false,updates?:Map<string,ReturnType<typeof packages>>){
  const value=JSON.parse(row.payload);let hasUpdate=false;
  if(updates){const source=updates.get(row.source_project_id)?.items.find(item=>item.scopeId===row.source_scope_id);hasUpdate=Boolean(source&&createHash('sha256').update(source.html).digest('hex')!==value.contentHash);}
  const item={...value,id:row.id,folderId:row.folder_id,createdAt:row.created_at,updatedAt:row.updated_at,hasUpdate};
  delete item.sourceRevision;
  if(!full){item.htmlPreview=String(item.html||'').slice(0,400);delete item.html;}return item;
 }
 function save(req:Request,projectId:string,picked:string[],folderId:unknown,keepFolder=false){
  const target=folder(folderId),{source,items}=packages(req,projectId);
  const selected=picked.length?items.filter(item=>picked.includes(item.scopeId)):items;
  if(!selected.length)fail(400,'没有可入库的影响范围原型，请先保存原型');
  if(picked.some(value=>!items.some(item=>item.scopeId===value)))fail(400,'所选影响范围已不存在，请刷新重试');
  return transaction(()=>selected.map(item=>{
   const previous=one('SELECT * FROM library_items WHERE source_project_id=? AND source_scope_id=?',projectId,item.scopeId),key=previous?.id||id(),time=now();
   const payload={sourceRevision:sourceRevision(projectId),title:item.title,aliases:[item.title],kind:item.kind,html:item.html,prototypeMode:item.mode,platform:item.platform,sourceScopeId:item.scopeId,surfaceIds:item.surfaceIds,sourceProjectId:projectId,sourceProjectName:source.name,sourceSurfaceId:item.surfaceId,contentHash:createHash('sha256').update(item.html).digest('hex')};
   if(previous)run('UPDATE library_items SET payload=?,folder_id=?,updated_at=? WHERE id=?',JSON.stringify(payload),keepFolder?previous.folder_id:target,time,key);
   else run('INSERT INTO library_items VALUES(?,?,?,?,?,?,?,?)',key,projectId,item.scopeId,target,JSON.stringify(payload),h.identity(req).user.id,time,time);
   return mapped(one('SELECT * FROM library_items WHERE id=?',key));
  }));
 }
 const base='/api/prototype-library';
 const folders=()=>all('SELECT id,parent_id AS parentId,name,0 AS sortOrder,created_at AS createdAt,updated_at AS updatedAt FROM library_folders ORDER BY created_at,id');
 app.get(base,(req,res)=>{
  const p=pagination(req.query),filter=p.q?" WHERE (json_extract(payload,'$.title') LIKE ? ESCAPE '\\' OR json_extract(payload,'$.aliases') LIKE ? ESCAPE '\\' OR folder_id IN (WITH RECURSIVE matched(id) AS (SELECT id FROM library_folders WHERE name LIKE ? ESCAPE '\\' UNION SELECT f.id FROM library_folders f JOIN matched m ON f.parent_id=m.id) SELECT id FROM matched))":'',args=p.q?[likeValue(p.q),likeValue(p.q),likeValue(p.q)]:[];
  let extra='';
  for(const [key,allowed] of [['kind',['screen','modal','drawer']],['platform',['web','mobile']]] as const){const value=req.query[key];if(value!==undefined){if(typeof value!=='string'||!allowed.some(option=>option===value))fail(400,'原型筛选参数无效');extra+=(filter||extra?' AND ':' WHERE ')+`json_extract(payload,'$.${key}')=?`;args.push(value);}}
  const total=one('SELECT COUNT(*) AS n FROM library_items'+filter+extra,...args).n;
  const rows=all("SELECT id,source_project_id,source_scope_id,folder_id,json_remove(payload,'$.html') AS payload,created_at,updated_at FROM library_items"+filter+extra+' ORDER BY updated_at DESC,id LIMIT ? OFFSET ?',...args,p.pageSize,p.offset),updates=new Map();
  for(const row of rows)if(JSON.parse(row.payload).sourceRevision!==sourceRevision(row.source_project_id)&&!updates.has(row.source_project_id)){try{updates.set(row.source_project_id,packages(req,row.source_project_id));}catch{updates.set(row.source_project_id,{items:[]});}}
  res.json({folders:folders(),items:rows.map(row=>mapped(row,false,updates)),pagination:pageInfo(p.page,p.pageSize,total)});
 });
 app.get(base+'/folders',(_req,res)=>res.json({folders:folders()}));
 app.post(base+'/folders',(req,res)=>{const name=String(req.body?.name||'').trim();if(!name||name.length>120)fail(400,'请输入有效目录名称');const parent=folder(req.body?.parentId),key=id(),time=now();run('INSERT INTO library_folders VALUES(?,?,?,?,?)',key,parent,name,time,time);res.status(201).json({folder:folders().find(value=>value.id===key)});});
 app.patch(base+'/folders/:folderId',(req,res)=>{const key=folder(req.params.folderId),name=String(req.body?.name||'').trim();if(!name||name.length>120)fail(400,'请输入有效目录名称');run('UPDATE library_folders SET name=?,updated_at=? WHERE id=?',name,now(),key);res.json({folder:folders().find(value=>value.id===key)});});
 app.delete(base+'/folders/:folderId',(req,res)=>{const key=folder(req.params.folderId);run('DELETE FROM library_folders WHERE id=?',key);res.json({ok:true});});
 app.get(base+'/import/candidates',(req,res)=>{const projectId=String(req.query.projectId||''),result=packages(req,projectId);res.json({project:result.source,surfaces:result.items.map(item=>({surfaceId:item.scopeId,title:item.title,kind:item.kind,aliases:[item.title]}))});});
 app.get(base+'/import/preview',(req,res)=>{const result=packages(req,String(req.query.projectId||'')),item=result.items.find(value=>value.scopeId===req.query.surfaceId);if(!item)fail(404,'找不到所选原型');res.json({html:item!.html,surfaceId:item!.surfaceId,kind:item!.kind});});
 app.post(base+'/import',(req,res)=>{if(!Array.isArray(req.body?.surfaceIds)||req.body.surfaceIds.some((value:any)=>typeof value!=='string'))fail(400,'请选择有效原型');const items=save(req,String(req.body.projectId||''),req.body.surfaceIds,req.body.folderId);res.json({items,message:`已导入 ${items.length} 个页面到原型库`});});
 app.post(base+'/sync-share',(req,res)=>{const projectId=String(req.body?.projectId||'');project(req,projectId,true);const items=save(req,projectId,[],null,true);res.json({count:items.length});});
 app.get(base+'/:itemId',(req,res)=>{const row=one('SELECT * FROM library_items WHERE id=?',req.params.itemId);if(!row)fail(404,'原型库条目不存在');res.json({item:mapped(row,true)});});
 app.patch(base+'/:itemId',(req,res)=>{const row=one('SELECT * FROM library_items WHERE id=?',req.params.itemId);if(!row)fail(404,'原型库条目不存在');if(!Object.hasOwn(req.body||{},'folderId'))fail(400,'请指定目录');run('UPDATE library_items SET folder_id=?,updated_at=? WHERE id=?',folder(req.body.folderId),now(),row.id);res.json({item:mapped(one('SELECT * FROM library_items WHERE id=?',row.id))});});
 app.delete(base+'/:itemId',(req,res)=>{if(!run('DELETE FROM library_items WHERE id=?',req.params.itemId).changes)fail(404,'原型库条目不存在');res.json({ok:true});});
 app.post(base+'/:itemId/refresh',(req,res)=>{const row=one('SELECT * FROM library_items WHERE id=?',req.params.itemId);if(!row)fail(404,'原型库条目不存在');const items=save(req,row.source_project_id,[row.source_scope_id],null,true);res.json({item:items[0],message:'已更新原型库'});});
 app.post(base+'/:itemId/apply',(req,res)=>{
  const projectId=String(req.body?.projectId||'');project(req,projectId,true);
  const row=one('SELECT * FROM library_items WHERE id=?',req.params.itemId);if(!row)fail(404,'原型库条目不存在');const item=mapped(row,true);
  const current=h.document(projectId,'prototype'),parsed=h.bindings(projectId);
  if(current?.revision!==req.body.revision||parsed.revision!==req.body.bindingRevision)fail(409,'原型或影响范围已更新，请刷新重试');
  const binding=parsed.bindings.find((value:any)=>value.scopeId===req.body.scopeId);if(!binding?.surfaceId)fail(400,'请先创建影响范围');
  if((binding.surfaceKind||'screen')!==item.kind||(binding.platform||'web')!==item.platform)fail(400,'原型类型或平台不匹配');
  const existing=buildLibraryScopePackages({html:current.content,requirements:h.document(projectId,'requirements')?.content||'',prd:h.document(projectId,'prd')?.content||'',bindings:parsed.bindings,navOrder:parsed.navOrder});
  if(existing.some(value=>value.scopeId===binding.scopeId))fail(409,'当前影响范围已有原型，已阻止覆盖');
  const content=prepareLibraryInsertion({currentHtml:current.content,libraryHtml:item.html,sourceSurfaceId:item.sourceSurfaceId,sourceSurfaceIds:item.surfaceIds,targetSurfaceId:binding.surfaceId,scopeId:binding.scopeId,title:binding.title,kind:item.kind,parentScreenId:binding.parentScreenId,prototypeMode:item.prototypeMode});
  binding.prototypeMode=item.prototypeMode;binding.blocks=[];
  const previous=req.params.projectId;req.params.projectId=projectId;
  try{const result=h.commit(req,[{type:'prototype',content,revision:current.revision}],{bindings:parsed.bindings,navOrder:parsed.navOrder,revision:parsed.revision});res.json({document:result.documents[0],bindings:parsed.bindings,bindingRevision:result.bindingRevision,prototypeMode:item.prototypeMode});}finally{if(previous===undefined)delete req.params.projectId;else req.params.projectId=previous;}
 });
}
