import {recordFor} from './structure-store.mjs';
import {validateStructure,samePages} from './structure-core.mjs';
const readDocs=(db,id)=>Object.fromEntries(db.prepare("SELECT type,content FROM documents WHERE project_id=? AND type IN ('prototype','prd')").all(id).map(row=>[row.type,row.content||'']));
export function registerStructureRoutes(router,{requireProjectRole,getDb,dataDir=process.env.PM_DESIGN_DATA_DIR}){
 router.get('/:projectId/harness-structure',requireProjectRole('owner','editor','viewer'),(req,res)=>{
  res.setHeader('Cache-Control','no-store');try{const record=recordFor(dataDir,req.user.id,req.params.projectId),docs=readDocs(getDb(),req.params.projectId);let structure=null;
   for(const plan of [record?.approved,record?.active].filter(Boolean)){try{validateStructure(plan,docs.prototype,docs.prd);structure=plan;break;}catch{}}
   // Existing chapter edits must not erase the mapping; the UI reports a missing marker.
   if(!structure&&record?.active){try{validateStructure(record.active,docs.prototype,'',{requirePrd:false});structure=record.active;}catch{}}
   res.json({structure});
  }catch(error){res.status(409).json({error:error.message});}
 });
 router.get('/:projectId/harness-confirmed-structure',requireProjectRole('owner','editor','viewer'),(req,res)=>{res.setHeader('Cache-Control','no-store');try{const record=recordFor(dataDir,req.user.id,req.params.projectId);res.json({structure:record?.approved||record?.active||null});}catch(error){res.status(409).json({error:error.message});}});
 router.post('/:projectId/harness-confirmed-structure',requireProjectRole('owner','editor','viewer'),(req,res)=>{res.setHeader('Cache-Control','no-store');try{const record=recordFor(dataDir,req.user.id,req.params.projectId),current=readDocs(getDb(),req.params.projectId);let structure=null;const unchanged=current.prototype?.trim()&&samePages(current.prototype,req.body?.prototype||'');for(const plan of (unchanged?[record?.active]:[record?.approved,record?.active]).filter(Boolean)){try{validateStructure(plan,req.body.prototype,req.body.prd??current.prd);structure=plan;break;}catch{}}res.json({structure});}catch(error){res.status(409).json({error:error.message});}});
 router.post('/:projectId/documents/mutation',requireProjectRole('owner','editor'),(req,res,next)=>{
  try{const writes=req.body?.writes;if(!Array.isArray(writes))return next();const prototype=writes.find(w=>w.type==='prototype');if(!prototype)return next();const current=readDocs(getDb(),req.params.projectId),prd=writes.find(w=>w.type==='prd')?.content??current.prd??'',record=recordFor(dataDir,req.user.id,req.params.projectId);
   if(current.prototype?.trim()&&samePages(current.prototype,prototype.content)){if(record?.active)validateStructure(record.active,prototype.content,prd);return next();}
   if(!current.prototype?.trim()&&!writes.some(w=>w.type==='prd'))throw Error('首次生成原型需要同时回填关联 PRD');
   let error;for(const plan of [record?.approved,record?.active].filter(Boolean)){try{validateStructure(plan,prototype.content,prd);return next();}catch(e){error=e;}}
   throw error||Error('首次生成或新增/删除页面前，请先在 Harness 对话确认影响范围与页面关系');
  }catch(error){res.status(409).json({code:'STRUCTURE_CONFIRMATION_REQUIRED',error:error.message});}
 });
}
