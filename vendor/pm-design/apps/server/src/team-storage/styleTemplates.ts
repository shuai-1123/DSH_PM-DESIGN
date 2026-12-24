import {STYLE_MAPPING_VERSION,STYLE_MODULES} from '../../../shared/styleModules.js';
import type {Express} from 'express';
import type {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {normalizeStyleTokens,tokensToPrompt,STYLE_SECTIONS} from '../styleTokenSchema.js';

/** One independently paired database belongs to one team. All validated members share styles. */
export function registerStorageStyles(app:Express,db:DatabaseSync){
 db.exec(`CREATE TABLE IF NOT EXISTS style_templates(id TEXT PRIMARY KEY,name TEXT NOT NULL,summary TEXT NOT NULL,suited_for TEXT NOT NULL,tokens_json TEXT NOT NULL,extra_code TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1);`);
 const base='/api/style-templates';
 const fail=(status:number,message:string):never=>{throw Object.assign(new Error(message),{status});};
 const get=(id:string)=>db.prepare('SELECT * FROM style_templates WHERE id=?').get(id) as any;
 function mapped(row:any){const tokens=normalizeStyleTokens(JSON.parse(row.tokens_json));return {id:row.id,name:row.name,summary:row.summary,suitedFor:row.suited_for,tokens,extraCode:row.extra_code,prompt:tokensToPrompt(row.name,tokens,row.extra_code),createdAt:row.created_at,updatedAt:row.updated_at,revision:row.revision};}
 function text(value:unknown,max:number){if(typeof value!=='string'||value.length>max)fail(400,'样式字段格式或长度无效');return (value as string).trim();}
 function payload(input:any,previous?:any){
  if(!input||typeof input!=='object'||Array.isArray(input))fail(400,'样式数据无效');
  const name=text(input.name??previous?.name??'',200);if(!name)fail(400,'请填写样式名称');
  const tokens=normalizeStyleTokens(input.tokens??(previous?JSON.parse(previous.tokens_json):{}));
  if(Buffer.byteLength(JSON.stringify(tokens))>1024*1024)fail(400,'样式规则过大');
  return [name,text(input.summary??previous?.summary??'',20000),text(input.suitedFor??previous?.suited_for??'',20000),JSON.stringify(tokens),text(input.extraCode??previous?.extra_code??'',1024*1024)];
 }
 app.get(base+'/schema',(_req,res)=>res.json({sections:STYLE_SECTIONS,mappingVersion:STYLE_MAPPING_VERSION,modules:STYLE_MODULES}));
 app.get(base,(_req,res)=>res.json({templates:(db.prepare('SELECT * FROM style_templates ORDER BY updated_at DESC,id').all() as any[]).map(mapped)}));
 app.get(base+'/:templateId',(req,res)=>{const row=get(req.params.templateId);if(!row)fail(404,'样式模版不存在');res.json({template:mapped(row)});});
 app.post(base,(req,res)=>{const values=payload(req.body),id=randomUUID().replaceAll('-',''),time=new Date().toISOString();db.prepare('INSERT INTO style_templates VALUES(?,?,?,?,?,?,?,?,1)').run(id,...values,time,time);res.status(201).json({template:mapped(get(id))});});
 app.put(base+'/:templateId',(req,res)=>{
  const row=get(req.params.templateId);if(!row)fail(404,'样式模版不存在');const values=payload(req.body,row);
  if(!Number.isSafeInteger(req.body.revision)||req.body.revision!==row.revision)fail(409,'样式已更新，请刷新后重试');
  const result=db.prepare('UPDATE style_templates SET name=?,summary=?,suited_for=?,tokens_json=?,extra_code=?,updated_at=?,revision=revision+1 WHERE id=? AND revision=?').run(...values,new Date().toISOString(),row.id,row.revision);
  if(!result.changes)fail(409,'样式已更新，请刷新后重试');res.json({template:mapped(get(row.id))});
 });
 app.delete(base+'/:templateId',(req,res)=>{if(!db.prepare('DELETE FROM style_templates WHERE id=?').run(req.params.templateId).changes)fail(404,'样式模版不存在');res.json({ok:true});});
}
