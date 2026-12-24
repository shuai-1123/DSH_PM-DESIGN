// Read committed database metadata, independent of transient tool notifications.
export function registerDocumentVersionsRoute(router,{requireProjectRole,getDb}){
 router.get('/:projectId/harness-document-versions',requireProjectRole('owner','editor','viewer'),(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  try{
   const rows=getDb().prepare("SELECT type, revision FROM documents WHERE project_id = ? AND type IN ('prototype','prd')").all(req.params.projectId);
   const revisions={prototype:0,prd:0};for(const row of rows)if(row.type in revisions&&Number.isSafeInteger(row.revision)&&row.revision>=0)revisions[row.type]=row.revision;
   const binding=getDb().prepare('SELECT revision FROM scope_bindings WHERE project_id = ?').get(req.params.projectId);
   res.json({revisions,bindingRevision:Number(binding?.revision||0)});
  }catch{res.status(500).json({error:'无法读取最新文档版本，请稍后重试'});}
 });
}
