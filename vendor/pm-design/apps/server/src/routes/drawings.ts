import {Router} from 'express';
import {nanoid} from 'nanoid';
import {authMiddleware} from '../auth.js';
import {getDb,nowIso} from '../db.js';
import {getActiveTeamId} from '../teams.js';
import {drawingName,drawingKind,initialDrawing,validateDrawingSource} from '../../../shared/drawings.js';
export const drawingsRouter=Router();
drawingsRouter.use(authMiddleware);
drawingsRouter.use((_req,_res,next)=>{getDb().exec(`CREATE TABLE IF NOT EXISTS drawings(id TEXT PRIMARY KEY,team_id TEXT NOT NULL,created_by TEXT NOT NULL,name TEXT NOT NULL,kind TEXT NOT NULL,source TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);CREATE INDEX IF NOT EXISTS drawings_team_updated ON drawings(team_id,updated_at);`);next();});
const fields='id,name,kind,source,revision,created_at AS createdAt,updated_at AS updatedAt';
drawingsRouter.get('/',(req,res)=>{
 const db=getDb(),team=getActiveTeamId(req.user!.id),q=String(req.query.q||'').trim().slice(0,100),kind=String(req.query.kind||'');
 const page=Math.max(1,Math.floor(Number(req.query.page)||1)),size=12;const where="team_id=? AND (?='' OR instr(lower(name),lower(?))>0) AND (?='' OR kind=?)",args=[team,q,q,kind,kind];
 const total=(db.prepare(`SELECT count(*) AS n FROM drawings WHERE ${where}`).get(...args) as {n:number}).n;
 const stats=db.prepare('SELECT kind,count(*) AS count FROM drawings WHERE team_id=? GROUP BY kind').all(team);
 res.json({items:db.prepare(`SELECT ${fields} FROM drawings WHERE ${where} ORDER BY updated_at DESC,id DESC LIMIT ? OFFSET ?`).all(...args,size,(page-1)*size),total,stats});
});
drawingsRouter.post('/',(req,res)=>{
 try{const name=drawingName(req.body?.name),kind=drawingKind(req.body?.kind),source=validateDrawingSource(kind,req.body?.source??initialDrawing(kind,name)),id=nanoid(),at=nowIso();getDb().prepare('INSERT INTO drawings(id,team_id,created_by,name,kind,source,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,getActiveTeamId(req.user!.id),req.user!.id,name,kind,source,at,at);res.status(201).json({item:getDb().prepare(`SELECT ${fields} FROM drawings WHERE id=?`).get(id)});}catch(e){res.status(400).json({error:(e as Error).message});}
});
// HARNESS_DRAWING_READ
drawingsRouter.get('/:id',(req,res)=>{const item=getDb().prepare(`SELECT ${fields} FROM drawings WHERE id=? AND team_id=?`).get(req.params.id,getActiveTeamId(req.user!.id));if(!item)return res.status(404).json({error:'图稿不存在或无权访问'});res.json({item});});
drawingsRouter.patch('/:id',(req,res)=>{
 const db=getDb(),team=getActiveTeamId(req.user!.id);const item=db.prepare('SELECT kind FROM drawings WHERE id=? AND team_id=?').get(req.params.id,team) as {kind:import('../../../shared/drawings.js').DrawingKind}|undefined;
 if(!item)return res.status(404).json({error:'图稿不存在或无权访问'});
 try{const revision=req.body?.revision;if(!Number.isInteger(revision)||revision<1)throw new Error('图稿版本无效');
 const name=req.body.name===undefined?null:drawingName(req.body.name),source=req.body.source===undefined?null:validateDrawingSource(item.kind,req.body.source);
 if(name===null&&source===null)throw new Error('没有需要保存的修改');
 const result=db.prepare('UPDATE drawings SET name=COALESCE(?,name),source=COALESCE(?,source),revision=revision+1,updated_at=? WHERE id=? AND team_id=? AND revision=?').run(name,source,nowIso(),req.params.id,team,revision);
 if(!result.changes)return res.status(409).json({error:'图稿已被更新，请重新打开后再修改'});
 res.json({item:db.prepare(`SELECT ${fields} FROM drawings WHERE id=? AND team_id=?`).get(req.params.id,team)});
 }catch(e){res.status(400).json({error:(e as Error).message});}
});
drawingsRouter.delete('/:id',(req,res)=>{
 const db=getDb(),team=getActiveTeamId(req.user!.id);if(!db.prepare('SELECT id FROM drawings WHERE id=? AND team_id=?').get(req.params.id,team))return res.status(404).json({error:'图稿不存在或无权访问'});
 const result=db.prepare('DELETE FROM drawings WHERE id=? AND team_id=? AND revision=?').run(req.params.id,team,Number(req.body?.revision)||0);
 if(!result.changes)return res.status(409).json({error:'图稿已被更新，请刷新后再删除'});res.json({ok:true});
});
