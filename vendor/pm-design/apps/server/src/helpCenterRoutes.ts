import {Router,type RequestHandler} from 'express';
import type Database from 'better-sqlite3';
import {nanoid} from 'nanoid';
import {helpInput} from '../../shared/helpCenter.js';
export function createHelpCenterRouters({getDatabase,adminMiddleware,backup=async()=>{}}:{getDatabase:()=>Database.Database;adminMiddleware:RequestHandler[];backup?:(reason:string)=>Promise<unknown>}){
 const nowIso=()=>new Date().toISOString();
function database(){
 const db=getDatabase();db.exec(`CREATE TABLE IF NOT EXISTS help_documents(id TEXT PRIMARY KEY,slug TEXT NOT NULL UNIQUE,title TEXT NOT NULL,section TEXT NOT NULL,content TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft',sortOrder INTEGER NOT NULL DEFAULT 0,revision INTEGER NOT NULL DEFAULT 1,updatedAt TEXT NOT NULL);CREATE TABLE IF NOT EXISTS help_meta(key TEXT PRIMARY KEY);`);
 if(!db.prepare("SELECT key FROM help_meta WHERE key='starter-v1'").get())db.transaction(()=>{
  if(db.prepare("SELECT key FROM help_meta WHERE key='starter-v1'").get())return;
  const seed=db.prepare("INSERT OR IGNORE INTO help_documents(id,slug,title,section,content,status,sortOrder,updatedAt) VALUES(?,?,?,?,?,'published',?,?)");
  for(const [slug,title,section,content,order] of [
   ['getting-started','开始使用 PM Design','快速入门','# 开始使用 PM Design\n\nPM Design 是为产品经理设计的 AI 产品设计工具。\n\n1. 登录后进入「设计」，创建新的设计。\n2. 填写名称和需求描述，进入工作台。\n3. 使用小P或工作台生成需求分析、原型和 PRD。\n4. 检查生成内容，再保存到对应设计。',10],
   ['xiaop','使用小P','功能指南','# 使用小P\n\n在左侧菜单进入「小P」，输入你要解决的问题。\n\n可以选择需求分析、原型设计、PRD 输出等 Skill。回复会逐步显示，生成文档可在右侧成果区查看。\n\n生成内容请先检查，再使用「创建设计」或「保存至」保留到设计中。',20],
   ['updates','客户端更新','常见问题','# 客户端更新\n\n发现新版本后，按客户端更新提示下载并安装。请等待更新包校验完成。\n\n若网络中断导致更新失败，可以稍后重试，或到 [官网下载页](https://pmhub.fun/download.html) 选择对应系统与芯片的安装包。\n\n重新安装时请保留原有用户数据目录。',40],
  ])seed.run(nanoid(),slug,title,section,content,order,nowIso());
  db.prepare("INSERT INTO help_meta(key) VALUES('starter-v1')").run();
 })();
 // Retire the former starter article once, retaining its content for administrators.
 if(!db.prepare("SELECT key FROM help_meta WHERE key='retire-drawings-v1'").get())db.transaction(()=>{
  if(db.prepare("SELECT key FROM help_meta WHERE key='retire-drawings-v1'").get())return;
  db.prepare("UPDATE help_documents SET status='draft',revision=revision+1,updatedAt=? WHERE slug='drawings' AND status='published'").run(nowIso());
  db.prepare("INSERT INTO help_meta(key) VALUES('retire-drawings-v1')").run();
 })();return db;
}
const helpCenterRouter=Router();
helpCenterRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
helpCenterRouter.get('/',(_req,res)=>res.json({documents:database().prepare("SELECT id,slug,title,section,sortOrder,updatedAt FROM help_documents WHERE status='published' ORDER BY sortOrder,title").all()}));
helpCenterRouter.get('/:slug',(req,res)=>{const document=database().prepare("SELECT * FROM help_documents WHERE slug=? AND status='published'").get(req.params.slug);if(!document)return res.status(404).json({error:'文档不存在或尚未发布'});res.json({document});});
const adminHelpCenterRouter=Router();
adminHelpCenterRouter.use(...adminMiddleware);
adminHelpCenterRouter.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
adminHelpCenterRouter.get('/',(_req,res)=>res.json({documents:database().prepare('SELECT * FROM help_documents ORDER BY sortOrder,title').all()}));
adminHelpCenterRouter.post('/',async(req,res)=>{try{
 const input=helpInput(req.body||{}),db=database();
 if(db.prepare('SELECT id FROM help_documents WHERE slug=?').get(input.slug))return res.status(409).json({error:'链接标识已存在'});
 const id=nanoid();db.prepare('INSERT INTO help_documents(id,slug,title,section,content,status,sortOrder,updatedAt) VALUES(?,?,?,?,?,?,?,?)').run(id,input.slug,input.title,input.section,input.content,input.status,input.sortOrder,nowIso());
 await backup('help-create');
 res.status(201).json({document:db.prepare('SELECT * FROM help_documents WHERE id=?').get(id)});
 }catch(error){res.status(400).json({error:error instanceof Error?error.message:'保存失败'});}});
adminHelpCenterRouter.put('/:id',async(req,res)=>{try{
 const input=helpInput(req.body||{}),db=database(),previous=db.prepare('SELECT * FROM help_documents WHERE id=?').get(req.params.id) as {slug:string}|undefined;
 if(!previous)return res.status(404).json({error:'文档不存在'});
 if(previous.slug!==input.slug)return res.status(400).json({error:'已创建文档的链接标识不能修改'});
 if(!Number.isInteger(req.body.revision)||req.body.revision<1)return res.status(400).json({error:'请刷新后重新保存'});
 const result=db.prepare('UPDATE help_documents SET title=?,section=?,content=?,status=?,sortOrder=?,revision=revision+1,updatedAt=? WHERE id=? AND revision=?').run(input.title,input.section,input.content,input.status,input.sortOrder,nowIso(),req.params.id,req.body.revision);
 if(!result.changes)return res.status(409).json({error:'文档已被其他管理员修改，请重新打开后编辑'});
 await backup('help-update');
 res.json({document:db.prepare('SELECT * FROM help_documents WHERE id=?').get(req.params.id)});
 }catch(error){res.status(400).json({error:error instanceof Error?error.message:'保存失败'});}});

return {helpCenterRouter,adminHelpCenterRouter};
}
