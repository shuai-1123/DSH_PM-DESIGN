import fs from 'node:fs';
import path from 'node:path';
// Adapt only the independent plugin snapshot; stored documents are never migrated.
export function adaptAiOnlyStudio(root){
 const file=path.join(root,'vendor/pm-design/apps/web/src/components/PrototypeStudioPage.tsx');let text=fs.readFileSync(file,'utf8');
 if(!text.includes('HARNESS_AI_ONLY_STUDIO')){
  for(const label of ['label={visualEditMode ? "退出文字编辑" : "直接编辑文字"}','label="编辑源码"','label={selectMode ? "退出 AI 编辑" : "编辑原型"}','label="先把光标放到插入位置，再检索知识库并插入"','label="一键删除全文中的知识库引用标签"']){
   const start=text.indexOf('<StudioActionTooltip '+label),end=text.indexOf('</StudioActionTooltip>',start);if(start<0||end<start)throw Error('Missing studio action: '+label);text=text.slice(0,start)+'null'+text.slice(end+'</StudioActionTooltip>'.length);
  }
  const start=text.indexOf('                {activeScope ? (\n                  <div\n                    className={`prototype-mode-switch'),end=text.indexOf('                {selectMode ? (',start);if(start<0||end<start)throw Error('Missing prototype mode switch');text=text.slice(0,start)+text.slice(end);
  const builder=/const builderEditEnabled =\s*canEdit &&\s*!viewingHistory &&\s*Boolean\(activeScope\) &&\s*activePrototypeMode === "manual";/;if(!builder.test(text))throw Error('Missing manual builder guard');text=text.replace(builder,'const builderEditEnabled = false; // HARNESS_AI_ONLY_STUDIO');
  text=text.replace('if (!canEdit || viewingHistory || bindingBusy) return;\n    if (docsReadyProjectIdRef.current !== projectId) return;','if (!builderEditEnabled || !canEdit || viewingHistory || bindingBusy) return;\n    if (docsReadyProjectIdRef.current !== projectId) return;');
  text=text.replace('当前为 AI 自由生成原型，可用「点选修改」调整','请在 Harness 对话中描述需求，生成或修改原型');fs.writeFileSync(file,text);
 }
 const mcp=path.join(root,'vendor/pm-design/plugins/pm-design-codex/mcp/server.mjs');const before=fs.readFileSync(mcp,'utf8');fs.writeFileSync(mcp,before.replace('prototypeMode: { type: "string", enum: ["ai", "manual"] }','prototypeMode: { type: "string", enum: ["ai"] }').replace('prototypeMode: args.prototypeMode === "manual" ? "manual" : "ai",','prototypeMode: "ai",'));
}
