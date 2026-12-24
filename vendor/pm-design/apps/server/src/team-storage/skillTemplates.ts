import {ensureOfficialSkillSchema,markOfficialSkill,migrateOfficialSkillRow,officialSkillUpdateInfo,latestOfficialSkill,rollbackOfficialSkill} from '../officialSkillUpdates.js';
import {editableSavedSkillPackage,splitSavedSkillFiles} from '../../../shared/legacySkillFileView.js';
import {officialSkillContentMatches,officialSkillPackageForContent} from '../officialSkillPackages.js';
import {storedSkillPackage,validateSkillPackageFiles as validateFileMap,compileSkillPackage as compileFileMap,instructionSkillFiles,recoverLegacySkillPackage} from '../../../shared/skillPackageFiles.js';
import {prototypeSkillContent} from '../prototypePromptPolicy.js';
import {completePrototypeSkill} from '../../../shared/unifiedPrototypeSkill.js';
import {PROTOTYPE_STYLES} from '../../../web/src/prototypeStyles.js';
import {normalizeStyleTokens,tokensToPrompt} from '../styleTokenSchema.js';
import {readWorkflowSkillImport} from "../workflowSkillImport.js";
import express,{type Express,type Request} from 'express';
import type {DatabaseSync} from 'node:sqlite';
import {randomUUID,createHash} from 'node:crypto';
import {officialSkills} from './officialSkills.generated.js';
import {readSkillFromGithub,readSkillFromZip} from '../skillPackage.js';

export function registerStorageSkills(app:Express,db:DatabaseSync,identity:(req:Request)=>{user:{id:string}},projectRole:(req:Request,id:string)=>string){
 db.exec(`CREATE TABLE IF NOT EXISTS skill_templates(id TEXT PRIMARY KEY,kind TEXT NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,content TEXT NOT NULL,is_default INTEGER NOT NULL,created_by TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1);
 CREATE UNIQUE INDEX IF NOT EXISTS skill_one_default ON skill_templates(kind) WHERE is_default=1;
 CREATE TABLE IF NOT EXISTS external_skills(id TEXT PRIMARY KEY,payload TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1);`);
 if(!(db.prepare('PRAGMA table_info(skill_templates)').all() as any[]).some(c=>c.name==='package_files_json'))db.exec("ALTER TABLE skill_templates ADD COLUMN package_files_json TEXT NOT NULL DEFAULT '{}'");
 ensureOfficialSkillSchema(db);
 const kinds=['requirements','prd','prototype','prd_review'];
 const now=()=>new Date().toISOString(),id=()=>randomUUID().replaceAll('-','');
 const fail=(status:number,message:string):never=>{throw Object.assign(new Error(message),{status});};
 const validateSkillPackageFiles=(input:unknown)=>{try{return validateFileMap(input);}catch(e){return fail(400,e instanceof Error?e.message:'文件包无效');}};
 const compileSkillPackage=(input:Parameters<typeof compileFileMap>[0])=>{try{return compileFileMap(input);}catch(e){return fail(400,e instanceof Error?e.message:'Skill 正文无效');}};
 const transaction=<T>(fn:()=>T)=>{db.exec('BEGIN IMMEDIATE');try{const value=fn();db.exec('COMMIT');return value;}catch(e){db.exec('ROLLBACK');throw e;}};
 // Per-kind markers prevent restarts/upgrades from replacing team edits or resurrecting deleted content.
 transaction(()=>{for(const seed of officialSkills){const marker='official-skill-seeded:'+seed.kind;
  if(db.prepare('SELECT 1 FROM storage_meta WHERE key=?').get(marker))continue;
  if(!db.prepare('SELECT 1 FROM skill_templates WHERE kind=?').get(seed.kind)){const time=now();db.prepare('INSERT INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,?,?,?,?,1,?)').run('official-'+seed.kind,seed.kind,seed.name,'官方初始版本，可按团队需要维护',seed.content,1,null,time,time,JSON.stringify(seed.packageFiles));markOfficialSkill(db,'official-'+seed.kind,'official');}
  db.prepare('INSERT INTO storage_meta(key,value) VALUES(?,?)').run(marker,'1');
 }});
 const one=(key:string)=>db.prepare('SELECT * FROM skill_templates WHERE id=?').get(key) as any;
 const map=(v:any)=>({officialUpdate:officialSkillUpdateInfo(v),id:v.id,projectId:null,kind:v.kind,name:v.name,description:v.description,content:v.content,...editableSavedSkillPackage(v.kind,v.package_files_json,v.content),isBuiltin:0,isDefault:v.is_default,createdBy:v.created_by,createdAt:v.created_at,updatedAt:v.updated_at,revision:v.revision});
 const kind=(v:unknown)=>{if(typeof v!=='string'||!kinds.includes(v))fail(400,'kind 无效');return v as string;};
 const text=(v:unknown,max:number)=>{if(typeof v!=='string'||v.length>max)fail(400,'Skill 字段格式或长度无效');return (v as string).trim();};
 const revision=(input:any,current:number)=>{if(!Number.isSafeInteger(input.revision)||input.revision!==current)fail(409,'Skill 已更新，请刷新后重试');};
 const router=express.Router({mergeParams:true});
 router.use((req,_res,next)=>{
  const baseRule=(db.prepare("SELECT content FROM skill_templates WHERE kind='prototype' ORDER BY is_default DESC,updated_at DESC LIMIT 1").get() as any)?.content||officialSkills.find(s=>s.kind==='prototype')!.content;
  const custom=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='style_templates'").get()?db.prepare('SELECT * FROM style_templates').all() as any[]:[];
  const styles=[...PROTOTYPE_STYLES.map(s=>({key:s.id,name:s.name,description:s.summary,prompt:s.prompt})),...custom.map(s=>{let tokens={};try{tokens=JSON.parse(s.tokens_json||'{}');}catch{}return {key:'user:'+s.id,name:s.name,description:s.summary,prompt:tokensToPrompt(s.name,normalizeStyleTokens(tokens),s.extra_code||'')};})];
  transaction(()=>{for(const style of styles){const marker='unified-prototype-style:'+style.key;if(db.prepare('SELECT 1 FROM storage_meta WHERE key=?').get(marker))continue;
   const key='unified-style-'+createHash('sha256').update(style.key).digest('hex').slice(0,24),time=now();
   const legacy=completePrototypeSkill(style.name,prototypeSkillContent(baseRule),style.prompt);const files=officialSkillPackageForContent('prototype',legacy);
   db.prepare('INSERT OR IGNORE INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,?,?,?,?,1,?)').run(key,'prototype',style.name,style.description||'由旧样式整合的完整原型 Skill',files?compileSkillPackage(files):legacy,0,identity(req).user.id,time,time,JSON.stringify(files||{}));
   db.prepare('INSERT INTO storage_meta(key,value) VALUES(?,?)').run(marker,key);
  }
   if(!db.prepare('SELECT 1 FROM storage_meta WHERE key=?').get('unified-prototype-default-v1')){
    const official=officialSkills.find(s=>s.kind==='prototype')!.content;
    const admin='unified-style-'+createHash('sha256').update('oms_admin').digest('hex').slice(0,24);
    // Adding compatibility variants never changes the chosen default.
    db.prepare('INSERT INTO storage_meta(key,value) VALUES(?,?)').run('unified-prototype-default-v1','1');
   }
  });
  transaction(()=>{for(const row of db.prepare("SELECT * FROM skill_templates").all() as any[])migrateOfficialSkillRow(db,row,true);});
  next();
 });
 router.get('/official',(req,res)=>{res.set('Cache-Control','no-store');res.json({skill:latestOfficialSkill(kind(req.query.kind))});});
 router.post('/official/:kind/copy',(req,res)=>{if((identity(req) as any).role!=='owner')fail(403,'仅团长可另存官方 Skill');const seed=latestOfficialSkill(kind(req.params.kind));if(req.body?.version!==seed.version)fail(409,'官方 Skill 已更新，请重新打开对比');const time=now(),key=id();transaction(()=>{db.prepare('INSERT INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,0,?,?,?,1,?)').run(key,seed.kind,seed.name+'（官方新版）','由用户另存的官方版本',seed.content,identity(req).user.id,time,time,JSON.stringify(seed.packageFiles));markOfficialSkill(db,key,'official');});res.status(201).json({template:map(one(key))});});
 router.post('/:templateId/official-rollback',(req,res)=>{if((identity(req) as any).role!=='owner')fail(403,'仅团长可恢复官方 Skill');const row=one(req.params.templateId);if(!row)fail(404,'Skill 不存在');transaction(()=>rollbackOfficialSkill(db,row,String(req.body?.digest||''),true));res.json({template:map(one(row.id))});});
 router.get('/selection',(req,res)=>{const list=db.prepare('SELECT * FROM skill_templates WHERE kind=? ORDER BY is_default DESC,updated_at DESC').all(kind(req.query.kind)) as any[];res.json({templateId:list[0]?.id||''});});
 router.get('/options',(req,res)=>{const list=db.prepare('SELECT * FROM skill_templates WHERE kind=? ORDER BY is_default DESC,updated_at DESC').all(kind(req.query.kind)) as any[];res.json({templates:list.map(v=>{const {content,packageFiles,packageFilesDerived,...rest}=map(v);return rest;})});});
 const ext=(key:string)=>{const row=db.prepare('SELECT * FROM external_skills WHERE id=?').get(key) as any;return row?{...JSON.parse(row.payload),revision:row.revision}:null;};
 function externalInput(input:any,old?:any){
  const name=text(input.name??old?.name??'',200);const packageFiles=validateSkillPackageFiles(input.packageFiles||{...(old?.packageFiles||Object.fromEntries(Object.entries(old?.files||input.files||{}).map(([p,content])=>[p,{encoding:'utf8',content}]))),'SKILL.md':{encoding:'utf8',content:input.entryContent??old?.entryContent??''}});const entryContent=packageFiles['SKILL.md'].content;if(!name)fail(400,'请填写 Skill 名称');const files=instructionSkillFiles(packageFiles);
  return {name,description:text(input.description??old?.description??'',20000),entryContent,files,packageFiles,entryFile:'SKILL.md',sourceType:input.sourceType||old?.sourceType||'manual',sourceUrl:input.sourceUrl||old?.sourceUrl||'',sourceRef:input.sourceRef||old?.sourceRef||'',contentHash:createHash('sha256').update(JSON.stringify(Object.entries(packageFiles).sort())).digest('hex')};
 }
 function createExternal(input:any){const value={...externalInput(input),id:id(),createdAt:now(),updatedAt:now()};db.prepare('INSERT INTO external_skills VALUES(?,?,1)').run(value.id,JSON.stringify(value));return ext(value.id);}
 router.get('/external',(_req,res)=>res.json({skills:(db.prepare('SELECT id FROM external_skills ORDER BY id').all() as any[]).map(v=>ext(v.id))}));
 router.post('/external',(req,res)=>res.status(201).json({skill:createExternal(req.body)}));
 const imports=new Set<string>();
 function importing(fn:(req:Request)=>Promise<any>){return async(req:Request,res:express.Response,next:express.NextFunction)=>{const user=identity(req).user.id;if(imports.has(user)||imports.size>=4)return next(Object.assign(new Error('正在导入 Skill，请稍后重试'),{status:429}));imports.add(user);try{res.status(201).json({skill:createExternal(await fn(req))});}catch(e){next(Object.assign(e instanceof Error?e:new Error('导入失败'),{status:400}));}finally{imports.delete(user);}};}
 router.post('/external/import',importing(req=>readSkillFromGithub(text(req.body?.repository,2000))));
 router.post('/external/import-zip',express.raw({type:'application/zip',limit:'12mb'}),importing(req=>readSkillFromZip(Buffer.isBuffer(req.body)?req.body:Buffer.alloc(0),decodeURIComponent(String(req.header('x-skill-file-name')||'skill.zip')))));
 router.get('/external/:skillId',(req,res)=>{const value=ext(req.params.skillId);if(!value)fail(404,'外部 Skill 不存在');res.json({skill:value});});
 router.put('/external/:skillId',(req,res)=>{const old=ext(req.params.skillId);if(!old)fail(404,'外部 Skill 不存在');revision(req.body,old.revision);const value={...old,...externalInput(req.body,old),updatedAt:now()};delete value.revision;db.prepare('UPDATE external_skills SET payload=?,revision=revision+1 WHERE id=?').run(JSON.stringify(value),old.id);res.json({skill:ext(old.id)});});
 router.delete('/external/:skillId',(req,res)=>{if(!db.prepare('DELETE FROM external_skills WHERE id=?').run(req.params.skillId).changes)fail(404,'外部 Skill 不存在');res.json({ok:true});});
 router.get('/',(req,res)=>{const filter=req.query.kind?' WHERE kind=?':'',args=req.query.kind?[kind(req.query.kind)]:[];res.json({templates:(db.prepare('SELECT * FROM skill_templates'+filter+' ORDER BY kind,is_default DESC,updated_at DESC').all(...args) as any[]).map(map)});});
 function saveImported(req:Request,input:Awaited<ReturnType<typeof readWorkflowSkillImport>>){const key=id(),time=now();db.prepare('INSERT INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,?,?,?,?,1,?)').run(key,input.kind,input.name,input.description,input.content,0,identity(req).user.id,time,time,JSON.stringify(input.packageFiles));markOfficialSkill(db,key,'imported');return map(one(key));}
 const workflowImports=new Set<string>();
 function importWorkflow(zip:boolean){return async(req:Request,res:express.Response,next:express.NextFunction)=>{const user=identity(req).user.id;if(workflowImports.has(user)||workflowImports.size>=4)return next(Object.assign(new Error('正在导入 Skill，请稍后重试'),{status:429}));workflowImports.add(user);try{const input=await readWorkflowSkillImport(zip?req.query.kind:req.body?.kind,zip?{fileName:decodeURIComponent(String(req.header('x-skill-file-name')||'skill.zip'))}:req.body||{},zip?(Buffer.isBuffer(req.body)?req.body:Buffer.alloc(0)):undefined);res.status(201).json({template:saveImported(req,input)});}catch(e){next(Object.assign(e instanceof Error?e:new Error('导入失败'),{status:400}));}finally{workflowImports.delete(user);}};}
 router.post('/import',importWorkflow(false));
 router.post('/import-zip',express.raw({type:'application/zip',limit:'12mb'}),importWorkflow(true));
 router.get('/execution',(req,res)=>{const row=one(String(req.query.templateId||''));if(!row||row.kind!==req.query.kind)fail(404,'所选 Skill 不存在或用途不匹配，请重新选择');const value=map(row);res.set('Cache-Control','no-store');res.json({skill:{id:value.id,name:value.name,kind:value.kind,content:value.content,packageFiles:value.packageFiles}});});
 router.get('/:templateId',(req,res)=>{const row=one(req.params.templateId);if(!row)fail(404,'模版不存在');res.json({template:map(row)});});
 router.post('/',(_req,res)=>res.status(403).json({error:'四类系统 Skill 不允许新增，请在外部扩展 Skill 中新增或导入'}));
 router.put('/:templateId',(req,res)=>{const row=one(req.params.templateId);if(!row)fail(404,'模版不存在');revision(req.body,row.revision);
  const contentInput=req.body.content===undefined?undefined:text(req.body.content,2*1024*1024);
  const currentPackage=editableSavedSkillPackage(row.kind,row.package_files_json,row.content);let packageFiles=req.body.packageFiles?validateSkillPackageFiles(req.body.packageFiles):currentPackage.packageFilesDerived?undefined:currentPackage.packageFiles;if(!req.body.packageFiles&&packageFiles&&contentInput!==undefined)packageFiles=validateSkillPackageFiles({...packageFiles,...(recoverLegacySkillPackage(contentInput)||{'SKILL.md':{encoding:'utf8',content:contentInput}})});
  const name=text(req.body.name??row.name,200),description=text(req.body.description??row.description,20000),content=text(packageFiles?compileSkillPackage(packageFiles):(req.body.content??row.content),2*1024*1024);if(!name||!content)fail(400,'Skill 名称和内容不能为空');if(req.body.kind!==undefined&&req.body.kind!==row.kind)fail(400,'不能修改系统 Skill 类型');
  transaction(()=>{if(req.body.setDefault===false&&row.is_default)fail(400,'请将其他同类 Skill 设为默认');if(req.body.setDefault===true)db.prepare('UPDATE skill_templates SET is_default=0 WHERE kind=? AND id<>?').run(row.kind,row.id);db.prepare('UPDATE skill_templates SET name=?,description=?,content=?,package_files_json=?,updated_at=?,revision=revision+1,is_default=? WHERE id=?').run(name,description,content,JSON.stringify(packageFiles||{}),now(),req.body.setDefault===true?1:row.is_default,row.id);});res.json({template:map(one(row.id))});
 });
 router.delete('/:templateId',(_req,res)=>res.status(403).json({error:'系统 Skill 不允许删除'}));
 app.use('/api/skill-templates',router);
 app.use('/api/projects/:projectId/skill-templates',(req,_res,next)=>{projectRole(req,req.params.projectId);next();},router);
}
