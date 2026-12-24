import fs from 'node:fs';import path from 'node:path';
export function adaptBackfill(root){
 const file=path.join(root,'vendor/pm-design/plugins/pm-design-codex/mcp/server.mjs');let text=fs.readFileSync(file,'utf8');if(text.includes('HARNESS_VERIFIED_RECEIPT_COMMIT'))return;
 text=text.replace('import readline from "node:readline";','import readline from "node:readline";\nimport {prototypeHtmlDocuments} from "./prototype-documents.mjs";');
 text=text.replace('if(!attr(tag,\'class\').split(/\\s+/).includes(\'screen\')||',"if((!attr(tag,'class').split(/\\s+/).includes('screen')&&attr(tag,'data-pm-surface-kind')!=='screen')||");
 text=text.replace('Atomically save selected generated documents into a PM Design project after preview and explicit user authorization.','Commit the EXACT verified candidate after user authorization. Preferred arguments: projectId and previewId ONLY. The full document is already cached from preview_import; do not generate or retransmit it. Optional documents must be byte-identical and are never silently accepted if changed.');
 text=text.replace('required: ["projectId", "documents", "previewId"]','required: ["projectId", "previewId"]');
 text=text.replace('scopePlan,expires:Date.parse(validation.expiresAt)',"scopePlan,operation:args.operation||'',expires:Date.parse(validation.expiresAt)");
 text=text.replace('readyToImport:true});',"readyToImport:true,commit:{tool:'pm_design_import_documents',arguments:{projectId,previewId:validation.previewId}},instruction:'候选原文已在插件内保存。正式回填仅提交 projectId 与 previewId；不要再次生成或发送 documents。若有意修改内容，必须重新预检。'});");
 const old=`    const projectId=String(args.projectId||'').trim(),incoming=normalizeDocuments(args.documents);\n    const preview=previews.get(String(args.previewId||''));`;
 if(!text.includes(old))throw new Error('MCP commit boundary missing');
 text=text.replace(old,`    // HARNESS_VERIFIED_RECEIPT_COMMIT: materialize only the exact cached preflight body.\n    const projectId=String(args.projectId||'').trim();\n    const preview=previews.get(String(args.previewId||''));`);
 const check="    if(preview.projectId!==projectId||preview.key!==candidateKey(projectId,incoming,args.operation))throw new Error('候选内容或目标与预检不一致，请重新预检');";
 if(!text.includes(check))throw new Error('MCP candidate check boundary missing');
 text=text.replace(check,`    if(preview.projectId!==projectId)throw new Error('候选目标与预检不一致，请确认 projectId 并重新预检');\n    if(args.operation!==undefined&&args.operation!==(preview.operation||''))throw new Error('回填操作与预检不一致，请重新预检');\n    if(args.documents!==undefined){const incoming=normalizeDocuments(args.documents);if(preview.key!==candidateKey(projectId,incoming,preview.operation))throw new Error('候选内容或目标与预检不一致：重复提交的正文发生变化。若要保存已预检原文，请仅提交 projectId 和 previewId；若有意修改正文，请重新预检。');}`);
 text=text.replace('return result({ok:true,changed:true,projectId,createdImpactScopes:',"return result({ok:true,changed:(saved.documents||[]).some(doc=>doc.unchanged!==true)||Boolean(preview.scopePlan.created?.length||preview.scopePlan.repaired?.length),projectId,createdImpactScopes:");
 text=text.replace('revision:doc.revision,updatedAt:doc.updatedAt','revision:doc.revision,updatedAt:doc.updatedAt,unchanged:doc.unchanged===true');
 text=text.replace('    if (args.includeStudioPages === false) return result({ project, documents });',`    const authored=documents.prototype?.content?prototypeHtmlDocuments(documents.prototype.content):null;\n    const prototypeStorage=authored?{format:'studio-documents',documents:authored.map(doc=>({documentId:doc.id,surfaceId:doc.surfaceId,scopeId:doc.scopeId,title:doc.title,platform:doc.platform,characters:doc.html.length})),instruction:'工作室原型的真实正文在独立文档中，外层 section 只是索引，不是可见页面。局部修改优先使用 pm_design_read_scope 定位真实文档。'}:undefined;\n    if (args.includeStudioPages === false) return result({ project, documents, ...(prototypeStorage?{prototypeStorage}:{}) });`);
 text=text.replace('return result({ project, documents, studio: {','return result({ project, documents, ...(prototypeStorage?{prototypeStorage}:{}), studio: {');
 fs.writeFileSync(file,text);
}
