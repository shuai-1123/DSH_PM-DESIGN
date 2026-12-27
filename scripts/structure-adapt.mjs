import fs from 'node:fs';import path from 'node:path';
export function adaptStructure(root){
 const edit=(name,fn)=>{const p=path.join(root,'vendor/pm-design',name);fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));};
 edit('apps/server/src/routes/projects.ts',text=>text.includes('HARNESS_STRUCTURE_CONFIRMATION')?text:`// HARNESS_STRUCTURE_CONFIRMATION\nimport {registerStructureRoutes} from '../../../../../../src/structure-server.mjs';\n`+text.replace('projectsRouter.use(authMiddleware);','projectsRouter.use(authMiddleware);\nregisterStructureRoutes(projectsRouter,{requireProjectRole,getDb});'));
 edit('plugins/pm-design-codex/mcp/server.mjs',text=>{
  if(text.includes('HARNESS_CONFIRMED_SCOPE_PLAN'))return text;
  text=text.replace('      pages,\n      requirementsSource: requirements,','      pages,\n      impactScopes: (bindings.bindings||[]).filter(binding=>!kinds.has(binding.pageKind)),\n      requirementsSource: requirements,');
  return text.replace('async function buildImpactScopePlan(projectId, documents) {',`async function buildImpactScopePlan(projectId, documents) {\n  // HARNESS_CONFIRMED_SCOPE_PLAN: preserve one scope owning many pages.\n  const linked=documents.prototype!==undefined?await request('/api/projects/'+encodeURIComponent(projectId)+'/harness-confirmed-structure',{method:'POST',body:JSON.stringify(documents)}):{structure:null};\n  if(documents.prototype!==undefined&&linked.structure){\n    const current=await request('/api/projects/'+encodeURIComponent(projectId)+'/scope-bindings');\n    const plan=linked.structure,existing=current.bindings||[],created=[],next=[...existing];\n    for(const scope of plan.scopes){const own=plan.pages.find(p=>p.scopeId===scope.id);const page=plan.pages.find(p=>p.scopeId===scope.id&&p.kind==='page')||plan.pages.find(p=>p.surfaceId===own.parentSurfaceId);const index=next.findIndex(b=>b.scopeId===scope.id);const binding={...(index>=0?next[index]:{}),scopeId:scope.id,title:scope.title,prdTitle:scope.title,surfaceKind:'screen',surfaceId:page.surfaceId,manual:true,source:'manual',parentScreenId:null,platform:page.platform,prototypeMode:'ai',directoryConfirmed:true};if(index<0){created.push(binding);next.push(binding);}else next[index]=binding;}\n    const changed=JSON.stringify(next)!==JSON.stringify(existing);return{created,repaired:[],binding:changed?{revision:current.revision||0,bindings:next,navOrder:[...(current.navOrder||existing.map(b=>b.scopeId)),...created.map(b=>b.scopeId)]}:null};\n  }`);
 });
 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{
  if(text.includes('HARNESS_STRUCTURE_PAGE_LINKS'))return text;
  text="// HARNESS_STRUCTURE_PAGE_LINKS\nimport {useHarnessStructure,StructurePages,sectionForPage,type StructurePage} from '../../../../../../src/StructurePages';\n"+text;
  text=text.replace('  const [previewScreenId, setPreviewScreenId] = useState("");','  const [previewScreenId, setPreviewScreenId] = useState("");\n  const harnessStructure=useHarnessStructure(projectId,prototype.revision,prd.revision);\n  const [harnessSurface,setHarnessSurface]=useState("");');
  text=text.replace('  const scopeHostScreenId = activeScopePreviewTargets.screenId;',`  const harnessPage=harnessStructure?.pages.find(p=>p.surfaceId===harnessSurface&&p.scopeId===activeScopeId)||harnessStructure?.pages.find(p=>p.scopeId===activeScopeId);
  const scopeHostScreenId = harnessPage&&harnessPage.kind!=='page'?harnessPage.parentSurfaceId||activeScopePreviewTargets.screenId:activeScopePreviewTargets.screenId;`);
  text=text.replace('  const scopeOverlayId = activeScopePreviewTargets.overlayId;',"  const scopeOverlayId = harnessPage&&harnessPage.kind!=='page'?harnessPage.surfaceId:activeScopePreviewTargets.overlayId;");
  text=text.replace('const showScopeSidebar=studioPages.length>1;','const showScopeSidebar=studioPages.length>1||Boolean(harnessStructure&&harnessStructure.pages.length>1);');
  const marker='              ) : null}\n            </div>\n          );\n        })}\n      </div>\n    </nav>';
  if(!text.includes(marker))throw Error('Missing scope row boundary');text=text.replace(marker,`              ) : null}
              <StructurePages structure={harnessStructure} scopeId={page.id} surfaceId={harnessPage?.surfaceId||''} onChoose={target=>{setActiveScopeId(target.scopeId);setHarnessSurface(target.surfaceId);updatePreviewScreenId(target.kind==='page'?target.surfaceId:target.parentSurfaceId||'');setPrdShowFull(false);setPrdMode('preview');setRightPanelTab('prd');}}/>
            </div>
          );
        })}
      </div>
    </nav>`);
  text=text.replace('    const sectionRaw = String(activeScope?.prdMarkdown || "").trim();',`    if(harnessPage&&!viewingHistory){const linked=sectionForPage(fullPrdText,harnessPage);return linked||'当前页面的 PRD 关联标记缺失或重复，请在完整 PRD 中核对章节；不会按同名标题猜测关联。';}
    const sectionRaw = String(activeScope?.prdMarkdown || "").trim();`);
  text=text.replace('[prdMode, prdShowFull, fullPrdText, activeScope?.prdMarkdown, autoSendMessage]','[prdMode, prdShowFull, fullPrdText, activeScope?.prdMarkdown, autoSendMessage,harnessPage,viewingHistory]');
  text=text.replace('              onScreenChange={(sid) => {','              onScreenChange={(sid) => {\n                const linked=harnessStructure?.pages.find(p=>p.surfaceId===sid);if(linked){setHarnessSurface(sid);if(linked.scopeId!==activeScopeId)setActiveScopeId(linked.scopeId);}');
  text=text.replace('[preparedPreviewPrototype, scopeHostScreenId, activeScopeId]','[preparedPreviewPrototype, scopeHostScreenId, activeScopeId,previewScreenId]');
  return text;
 });

 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{
  if(!text.includes('HARNESS_ADD_AT_MODE_POSITION'))text=text.replace('<div className="prototype-pane-head-left">',`<div className="prototype-pane-head-left">
                {/* HARNESS_ADD_AT_MODE_POSITION */}
                {canEdit&&!viewingHistory?<button type="button" className="btn btn-ghost" aria-label="新增影响范围" onClick={()=>setAddPageOpen(true)}>＋ 新增影响范围</button>:null}`);
  text=text.replace("...scopes.map(scope=>scope.screenId||'')].filter(Boolean)","...scopes.map(scope=>scope.screenId||''),...(harnessStructure?.pages.filter(page=>page.kind==='page').map(page=>page.surfaceId)||[])].filter(Boolean)");
  text=text.replace('{canEdit&&!viewingHistory?<button type="button" className="btn btn-ghost" aria-label="新增影响范围" title="新增影响范围" onClick={()=>setAddPageOpen(true)}>＋</button>:null}','');
  return text;
 });

 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{
  const flag='harnessStructure?.pages.some(page=>page.surfaceId===rememberedScreenId)||';
  while(text.includes(flag+flag))text=text.replace(flag+flag,flag);
  if(!text.includes(flag))text=text.replace('extractScreenSectionHtml(preparedPreviewPrototype, rememberedScreenId).trim(),',flag+'extractScreenSectionHtml(preparedPreviewPrototype, rememberedScreenId).trim(),');
  text=text.replace('[preparedPreviewPrototype, scopeHostScreenId, activeScopeId,previewScreenId]','[preparedPreviewPrototype, scopeHostScreenId, activeScopeId,previewScreenId,harnessStructure]');
  text=text.replace("onNavigatePage={id=>{const scope=scopes.find(scope=>scope.screenId===id||scope.overlayId===id);if(scope)setActiveScopeId(scope.id);}}", "onNavigatePage={id=>{const page=harnessStructure?.pages.find(page=>page.surfaceId===id);if(page){setActiveScopeId(page.scopeId);setHarnessSurface(page.surfaceId);updatePreviewScreenId(page.kind==='page'?page.surfaceId:page.parentSurfaceId||'');setPrdShowFull(false);setPrdMode('preview');setRightPanelTab('prd');return;}const scope=scopes.find(scope=>scope.screenId===id||scope.overlayId===id);if(scope)setActiveScopeId(scope.id);}}");
  return text;
 });


 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>text.replace('if(linked){setHarnessSurface(sid);if(linked.scopeId','if(linked){setHarnessSurface(sid);setPreviewScreenId(sid);if(linked.scopeId').replace("const configured=bindings.find", "const configured=harnessPage?.platform||bindings.find").replace('    previewScreenId,\n    activeScope,','    previewScreenId,\n    harnessPage?.platform,\n    activeScope,'));


 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>text.replace('<strong>影响范围</strong><span>{studioPages.length}</span>',"<strong>{studioPages.some(page=>page.kind!=='scope')?'资料与影响范围':'影响范围'}</strong><span>{studioPages.length}</span>"));

 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>text.replace('onChoose={target=>{setActiveScopeId(target.scopeId);','onChoose={async target=>{if(prdMode==="edit"&&!(await savePrdDraftBeforeLeavingEditor()))return;setActiveScopeId(target.scopeId);').replace('onNavigatePage={id=>{const page=harnessStructure','onNavigatePage={async id=>{if(prdMode==="edit"&&!(await savePrdDraftBeforeLeavingEditor()))return;const page=harnessStructure').replace('onClick={()=>setAddPageOpen(true)}>＋ 新增影响范围</button>','onClick={async()=>{if(prdMode==="edit"&&!(await savePrdDraftBeforeLeavingEditor()))return;setAddPageOpen(true);}}>＋ 新增影响范围</button>'));

 // HARNESS_ADD_IN_SCOPE_HEADING: one visible add icon, including document pages.
 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{
  text=text.replace(/const showScopeSidebar=[^;]+;/, 'const showScopeSidebar=studioPages.length>1||canEdit||Boolean(harnessStructure&&harnessStructure.pages.length>1);');
  for(const click of ['()=>setAddPageOpen(true)','async()=>{if(prdMode==="edit"&&!(await savePrdDraftBeforeLeavingEditor()))return;setAddPageOpen(true);}'])text=text.replaceAll('{canEdit&&!viewingHistory?<button type="button" className="btn btn-ghost" aria-label="新增影响范围" onClick={'+click+'}>＋ 新增影响范围</button>:null}','');
  text=text.replace(/<div className="pm-harness-document-add">\{\/\* HARNESS_DOCUMENT_ADD_ENTRY \*\/\}<\/div>/g,'');
  if(!text.includes('pm-harness-add-icon'))text=text.replace('<span>{studioPages.length}</span>', `<span>{studioPages.length}</span>{canEdit&&!viewingHistory?<button type="button" className="btn btn-ghost pm-harness-add-icon" aria-label="新增影响范围" title="新增影响范围" onClick={async()=>{if(prdMode==="edit"&&!(await savePrdDraftBeforeLeavingEditor()))return;setAddPageOpen(true);}}>＋</button>:null}`);
  return text.replace('                {/* HARNESS_ADD_AT_MODE_POSITION */}\n                \n','                {/* HARNESS_ADD_AT_MODE_POSITION */}\n');
 });

 // HARNESS_FLAT_PAGE_DIRECTORY: render legacy multi-page scopes as sibling page rows without rewriting saved documents.
 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{
  if(!text.includes('HARNESS_FLAT_PAGE_DIRECTORY')){
   const choose=`<StructurePages key={page.id} structure={harnessStructure} scopeId={page.id} surfaceId={harnessPage?.surfaceId||''} onChoose={async target=>{if(prdMode==="edit"&&!(await savePrdDraftBeforeLeavingEditor()))return;setActiveScopeId(target.scopeId);setHarnessSurface(target.surfaceId);updatePreviewScreenId(target.kind==='page'?target.surfaceId:target.parentSurfaceId||'');setPrdShowFull(false);setPrdMode('preview');setRightPanelTab('prd');}}/>`;
   text=text.replace('  const pageNav = (', `  // HARNESS_FLAT_PAGE_DIRECTORY
  const harnessNavCount=studioPages.reduce((count,page)=>count+(!viewingHistory&&harnessStructure?.pages.filter(target=>target.scopeId===page.id).length||1),0);
  const pageNav = (`);
   text=text.replace('<span>{studioPages.length}</span>','<span>{harnessNavCount}</span>');
   text=text.replace('        {studioPages.map((page, index) => {', `        {studioPages.map((page, index) => {
          if(!viewingHistory&&harnessStructure&&harnessStructure.pages.filter(target=>target.scopeId===page.id).length>1)return ${choose};`);
   const portStart=text.indexOf('                  ) : s?.platform === "mobile" ? (');
   if(portStart<0)throw Error('Missing prototype platform badge boundary');
   const portEnd=text.indexOf('                  ) : null}',portStart);
   if(portEnd<0)throw Error('Missing prototype platform badge end');
   text=text.slice(0,portStart)+'                  ) : null}'+text.slice(portEnd+'                  ) : null}'.length);
  }
  return text;
 });
 edit('apps/web/src/components/AddScopeDialog.tsx',text=>text.replace(/\s*<label className="scope-binding-field">\s*<span>端口<\/span>[\s\S]*?<\/label>/g,''));

 edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{
  text=text.replace('useHarnessStructure,StructurePages,sectionForPage,type StructurePage','useHarnessStructure,StructurePages,flatPageTitle,sectionForPage,type StructurePage');
  if(!text.includes('HARNESS_DIRECT_PAGE_LABEL')){
   text=text.replace('          const s = page.scope;',`          // HARNESS_DIRECT_PAGE_LABEL
          const linkedNavPage=!viewingHistory?harnessStructure?.pages.find(target=>target.scopeId===page.id):null;
          const storedScope=harnessStructure?.scopes.find(target=>target.id===page.id);
          const directPageTitle=linkedNavPage&&storedScope?.title===page.title?flatPageTitle(harnessStructure,linkedNavPage.id):page.title;
          const s = page.scope;`);
   text=text.replace(`                  {page.title}
                  {page.kind`, `                  {directPageTitle}
                  {page.kind`);
  }
  return text;
 });

}
