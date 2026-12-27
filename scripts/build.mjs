import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const vendor=path.join(root,'vendor/pm-design');
const require=createRequire(path.join(vendor,'apps/server/package.json'));
const {build}=require('esbuild');
const {preferSourceTypescriptEsbuild,preferSourceTypescriptVite}=await import(path.join(vendor,'scripts/source-resolution.mjs'));
const edit=(file,change)=>{const target=path.join(vendor,file);fs.writeFileSync(target,change(fs.readFileSync(target,'utf8')));};
// Only the independent snapshot is adapted. Never write into the source checkout.
edit('apps/web/src/appNav.ts',text=>text.replace(/^.*to: "\/xiaop".*\n/gm,''));
edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>text.replace('useState(false);\n  const [scopeDropdown','useState(true);\n  const [scopeDropdown').replace('const [pageListCollapsed, setPageListCollapsed] = useState(false);','const [pageListCollapsed, setPageListCollapsed] = useState(true);').replace('                      { id: "requirements", label: "需求分析" },\n','').replace('                      { id: "review", label: "需求评审" },\n',''));
edit('apps/web/src/components/AddScopeDialog.tsx',text=>text.replace(/^  \{ id: "(?:board)",.*\n/gm,'').replace('useState<StudioAddPageKind>("background")','useState<StudioAddPageKind>("scope")').replace('const [title, setTitle] = useState("需求背景");','const [title, setTitle] = useState("");').replace('    setKind("background");','    setKind("scope");').replace('    setTitle("需求背景");','    setTitle("");'));
const {adaptLocalShare}=await import('./local-share-adapt.mjs');
adaptLocalShare(root);
const {adaptSharePublisher}=await import('./share-publisher-adapt.mjs');adaptSharePublisher(root);
const {adaptDirectShare}=await import('./share-direct-adapt.mjs');adaptDirectShare(root);
const {adaptHarnessViewport}=await import('./viewport-adapt.mjs');
adaptHarnessViewport(root);
const {adaptAiOnlyStudio}=await import('./ai-only-studio-adapt.mjs');adaptAiOnlyStudio(root);
const {adaptStructure}=await import('./structure-adapt.mjs');adaptStructure(root);
const {adaptStudioPages}=await import('./studio-pages-adapt.mjs');adaptStudioPages(root);
edit('apps/web/src/App.tsx',text=>text.replace(/^const XiaopPage = .*\n/m,'').replace(/^.*<Route path="\/xiaop".*\n/m,'').replace('<Route path="/agents"','<Route path="/agents"'));
edit('apps/web/src/components/SettingsDialog.tsx',text=>text.replace(/^  \{id:'(?:agents|usage|channels|plugins)'.*\n/gm,'').replace("initialTab==='styles'?'skills':initialTab","['styles','agents','usage','channels','plugins'].includes(initialTab)?'skills':initialTab"));
edit('apps/web/src/main.tsx',text=>text.includes('installHarnessBridge')?text:`import {installHarnessBridge} from '../../../../../src/bridge';\ninstallHarnessBridge();\n${text}`);
edit('apps/web/src/components/WorkspaceShell.tsx',text=>text.replace('const personalEdition =',"const personalEdition =").replace('export function WorkspaceShell(', 'export function WorkspaceShell('));
const serverPath=path.join(vendor,'apps/server/src/index.ts');
let server=fs.readFileSync(serverPath,'utf8');
if(!server.includes('HARNESS_ONLY_RUNTIME')){
 server=server.replace('app.use(cors());',`// HARNESS_ONLY_RUNTIME: plugin owns all model execution.\napp.use(cors());\napp.use((req,res,next)=>{\n const ai=/^\\/api\\/(xiaop(?:\\/|$)|xiaop-gateway(?:\\/|$)|message-channels(?:\\/|$))/.test(req.path)||/^\\/api\\/projects\\/[^/]+\\/(generate|image-to-prototype|chat(?:\\/|$)|advice-documents\\/generate|prd-review\\/spaces)/.test(req.path)||/\\/skill-templates\\/[^/]+\\/test$/.test(req.path)||/^\\/api\\/drawings\\/chat/.test(req.path);\n if(ai&&req.method!=='GET')return res.status(409).json({code:'HARNESS_REQUIRED',error:'请在 Harness 对话中执行此操作'});\n if(req.path.startsWith('/api/agents')){if(req.method==='GET')return res.json({agents:[{id:'harness',label:'DeepSeek Harness',available:true,authOk:true,models:[]}],settings:{defaultAgent:'harness'}});return res.status(409).json({error:'模型由 Harness 管理'});}\n next();\n});`);
 server=server.replace(/^  startCollectionScheduler\(\);/m,'  // AI collection scheduler is owned by Harness in the plugin edition.').replace(/^  restoreChannels\(\);/m,'  // No independent message-channel AI runtime.');
 fs.writeFileSync(serverPath,server);
}
edit('apps/server/src/index.ts',text=>text.replace("if(ai&&req.method!=='GET')", "if((ai||/\\/knowledge\\/ask$|\\/skill-templates\\/(?:[^/]+\\/)?test$|^\\/api\\/style-templates\\/(analyze|preview)$/.test(req.path))&&req.method!=='GET')"));
edit('apps/server/src/agents/runner.ts',text=>{if(text.includes('HARNESS_MODEL_ONLY'))return text;const start=text.indexOf('export async function* runGeneration(');const marker='): AsyncGenerator<GenerateEvent> {';const at=text.indexOf(marker,start);if(start<0||at<0)throw new Error('Cannot locate model runner guard');return text.slice(0,at+marker.length)+"\n  // HARNESS_MODEL_ONLY\n  throw new Error('此插件的 AI 任务由 DeepSeek Harness 执行，请使用 Harness 对话');\n"+text.slice(at+marker.length);});
// HARNESS_AUTO_REFRESH: adapt the isolated snapshot only.
edit('apps/server/src/routes/auth.ts',text=>text.includes('HARNESS_REFRESH_UPDATES')?text:`import {refreshJournal} from '../../../../../../src/refresh-journal.mjs';\n${text}`+`
// HARNESS_REFRESH_UPDATES
authRouter.get('/local-plugin-session/updates',authMiddleware,(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!isLoopbackRequest(req)||!localPluginSession||localPluginSession.expiresAt<=Date.now()||localPluginSession.userId!==req.user?.id)return res.status(409).json({error:'请在当前插件内重新连接工具'});
 const projectId=String(req.query.projectId||'');if(!projectId||projectId.length>200)return res.status(400).json({error:'设计标识无效'});
 const identity={user:{id:localPluginSession.userId,edition:localPluginSession.edition},workspace:localPluginSession.workspace,baseUrl:localPluginSession.dataBaseUrl||req.protocol+'://'+req.get('host')};
 res.json({update:refreshJournal.read(identity,projectId)});
});
`);
edit('apps/server/src/routes/auth.ts',text=>text.includes('HARNESS_CREATED_PROJECT')?text:`import {readCreatedProject} from '../../../../../../src/refresh-journal.mjs';\n${text}`+`
// HARNESS_CREATED_PROJECT
authRouter.get('/local-plugin-session/created',authMiddleware,(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!isLoopbackRequest(req)||!localPluginSession||localPluginSession.expiresAt<=Date.now()||localPluginSession.userId!==req.user?.id)return res.status(409).json({error:'请在当前插件内重新连接工具'});
 const sessionId=String(req.query.sessionId||'');if(!sessionId||sessionId.length>200)return res.status(400).json({error:'会话标识无效'});
 const identity={user:{id:localPluginSession.userId,edition:localPluginSession.edition},workspace:localPluginSession.workspace,baseUrl:localPluginSession.dataBaseUrl||req.protocol+'://'+req.get('host')};
 res.json({created:readCreatedProject(identity,sessionId)});
});
`);
edit('apps/server/src/routes/auth.ts',text=>text.includes('HARNESS_PREVIEW_WINDOW')?text:`import {registerPreviewWindowRoutes} from '../../../../../../src/preview-window-server.mjs';\nimport {getMemberRole as previewMemberRole,requireProjectRole as previewProjectRole} from '../auth.js';\n${text}`+`
// HARNESS_PREVIEW_WINDOW
registerPreviewWindowRoutes(authRouter,{authMiddleware,requireProjectRole:previewProjectRole,getMemberRole:previewMemberRole,isLoopbackRequest,currentSession:()=>localPluginSession});
`);
edit('apps/server/src/routes/projects.ts',text=>text.includes('HARNESS_DOCUMENT_VERSIONS')?text:`import {registerDocumentVersionsRoute} from '../../../../../../src/document-versions-server.mjs';\n${text}`+`
// HARNESS_DOCUMENT_VERSIONS
registerDocumentVersionsRoute(projectsRouter,{requireProjectRole,getDb});
`);
edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{if(text.includes('HARNESS_REFRESH_HOOK'))return text;const marker='  async function savePrdDraftBeforeLeavingEditor()';if(!text.includes(marker))throw new Error('Studio refresh integration marker missing');return `import {useHarnessDocumentRefresh} from '../../../../../../src/useDocumentRefresh';\n${text}`.replace(marker,`  // HARNESS_REFRESH_HOOK
  useHarnessDocumentRefresh({projectId,bindingRevision:bindingsRevision,identity:user?.id||'',blocked:prototypeLoading||prdLoading||viewingHistory||prdMode==='edit'||Boolean(sourceEdit)||visualEditMode||visualSaving||bindingBusy||bindingOpen||Boolean(patchDraft.trim())||Boolean(generatedPrdRef.current)||prdAutosave.dirty(),revisions:{prd:prd.revision,prototype:prototype.revision},deferred:()=>setMsg('回填已完成，当前编辑内容已保留；退出编辑后自动更新原型和 PRD。'),refreshed:()=>setMsg('回填已完成，原型和 PRD 已自动更新。'),apply:(docs,nextBindings)=>{onDocsUpdated(docs,{committed:true,prototypeReady:true});if(Number(nextBindings.revision||0)>=bindingsRevisionRef.current){setBindings(nextBindings.bindings||[]);setScopeNavOrder(nextBindings.navOrder||[]);setBindingsRevision(nextBindings.revision||0);bindingsRevisionRef.current=nextBindings.revision||0;}}});
`+marker);});
// The refresh hook owns focus updates and checks editor activity before every apply.
edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>text.replace('useHarnessDocumentRefresh({projectId,identity:','useHarnessDocumentRefresh({projectId,bindingRevision:bindingsRevision,identity:'));
edit('apps/web/src/components/PrototypeStudioPage.tsx',text=>{const start=text.indexOf('  useEffect(() => {\n    if (viewingHistory) return;\n    const refresh = () => void refreshAuthoritativePrototype();');if(start<0)return text;const end=text.indexOf('  }, [projectId, viewingHistory]);',start);if(end<0)throw new Error('Prototype focus refresh boundary missing');return text.slice(0,start)+text.slice(end+'  }, [projectId, viewingHistory]);'.length);});
// Prevent the isolated MCP process ever discovering an original desktop service.
edit('plugins/pm-design-codex/mcp/server.mjs',text=>text.replace('"http://127.0.0.1:7458",','').replace('"http://localhost:7458",','').replace('"http://127.0.0.1:5173",','').replace('"http://localhost:5173",','').replace('请先启动并登录 PM Design，然后重试。','请在 Harness 内打开 PM Design 并登录，然后重试。'));
edit('plugins/pm-design-codex/mcp/server.mjs',text=>text.replace('AbortSignal.timeout(2500)','AbortSignal.timeout(15000)').replace('"未发现已运行并登录的 PM Design。请在 Harness 内打开 PM Design 并登录，然后重试。"','"无法连接当前 DSH 插件管理的 PM Design 服务。请回到插件内确认登录和连接状态；无需启动独立 PM Design。"').replace('PM Design 尚未激活插件会话，请打开并登录正在运行的 PM Design','DSH 插件内的登录会话尚未交接给工具，请在插件内重新登录或点击重新连接').replace('缺少当前工作空间会话，请打开 PM Design','缺少当前插件工作空间会话，请在 DSH 插件内重新连接').replace('无法确认当前工作空间，已停止写入，请重新打开 PM Design','无法确认当前插件工作空间，已停止写入，请在插件内重新连接'));
edit('apps/server/src/routes/drawings.ts',text=>text.includes('// HARNESS_DRAWING_READ')?text:text.replace("drawingsRouter.patch('/:id'",`// HARNESS_DRAWING_READ\ndrawingsRouter.get('/:id',(req,res)=>{const item=getDb().prepare(\`SELECT \${fields} FROM drawings WHERE id=? AND team_id=?\`).get(req.params.id,getActiveTeamId(req.user!.id));if(!item)return res.status(404).json({error:'图稿不存在或无权访问'});res.json({item});});\ndrawingsRouter.patch('/:id'`));
edit('plugins/pm-design-codex/mcp/server.mjs',text=>{
 if(text.includes('HARNESS_APP_TOOLS'))return text;
 const definitions=[
  {name:'pm_design_search_knowledge',description:'Search authorized PM Design knowledge before generating. Optionally restrict to a project.',inputSchema:{type:'object',required:['query'],properties:{query:{type:'string'},projectId:{type:'string'}},additionalProperties:false}},
  {name:'pm_design_read_knowledge',description:'Read one authorized knowledge document returned by search.',inputSchema:{type:'object',required:['documentId'],properties:{documentId:{type:'string'},projectId:{type:'string'}},additionalProperties:false}},
  {name:'pm_design_list_drawings',description:'List the current PM Design workspace drawings.',inputSchema:{type:'object',properties:{page:{type:'integer',minimum:1},query:{type:'string'}},additionalProperties:false}},
  {name:'pm_design_read_drawing',description:'Read a saved mindmap, flowchart or board with its current revision.',inputSchema:{type:'object',required:['drawingId'],properties:{drawingId:{type:'string'}},additionalProperties:false}},
  {name:'pm_design_update_drawing',description:'Save a complete drawing source after user authorization. Use the revision read before editing. A concurrent edit causes a conflict.',inputSchema:{type:'object',required:['drawingId','source','revision'],properties:{drawingId:{type:'string'},source:{type:'string'},revision:{type:'integer',minimum:1}},additionalProperties:false}}
 ];
 text=text.replace('const tools = [','// HARNESS_APP_TOOLS\nconst tools = [\n'+definitions.map(d=>JSON.stringify(d)+',').join('\n'));
 return text.replace('  if (name === "pm_design_health") {',`  if(name==='pm_design_search_knowledge')return result(await request((args.projectId?'/api/projects/'+encodeURIComponent(args.projectId)+'/knowledge':'/api/knowledge')+'/search?q='+encodeURIComponent(args.query)));\n  if(name==='pm_design_read_knowledge')return result(await request((args.projectId?'/api/projects/'+encodeURIComponent(args.projectId)+'/knowledge':'/api/knowledge')+'/docs/'+encodeURIComponent(args.documentId)));\n  if(name==='pm_design_list_drawings')return result(await request('/api/drawings?page='+Math.max(1,args.page||1)+'&q='+encodeURIComponent(args.query||'')));\n  if(name==='pm_design_read_drawing')return result(await request('/api/drawings/'+encodeURIComponent(args.drawingId)));\n  if(name==='pm_design_update_drawing')return result(await request('/api/drawings/'+encodeURIComponent(args.drawingId),{method:'PATCH',body:JSON.stringify({source:args.source,revision:args.revision})}));\n  if (name === "pm_design_health") {`);
});

edit('apps/server/src/index.ts',text=>text.includes('HARNESS_UPDATE_RELAY')?text:`import {registerUpdateRelay} from '../../../../../src/update-relay.mjs';\n${text}`.replace('const app = express();','const app = express();\n// HARNESS_UPDATE_RELAY\nregisterUpdateRelay(app);'));
const {adaptBackfill}=await import('./backfill-adapt.mjs');adaptBackfill(root);
fs.mkdirSync(path.join(root,'runtime/server'),{recursive:true});
await build({plugins:[preferSourceTypescriptEsbuild()],entryPoints:[serverPath],outfile:path.join(root,'runtime/server/index.js'),bundle:true,platform:'node',target:'node22',format:'esm',packages:'external',logLevel:'warning'});
const webRequire=createRequire(path.join(vendor,'apps/web/package.json'));
const {build:viteBuild}=await import(webRequire.resolve('vite'));
const react=(await import(webRequire.resolve('@vitejs/plugin-react'))).default;
const overrides=new Map([
 ['App.tsx','HarnessApp.tsx'],
 ['ChatSession.tsx','HarnessChat.tsx'],['ChatPanel.tsx','HarnessChat.tsx'],['DrawingChatPanel.tsx','HarnessChat.tsx'],['HomePage.tsx','HarnessHome.tsx'],['AgentSettingsPanel.tsx','HarnessSettings.tsx']
]);
await viteBuild({configFile:false,root:path.join(vendor,'apps/web'),plugins:[{name:'pm-harness-components',enforce:'pre',resolveId(id,importer){if(!importer||!id.startsWith('.'))return;for(const [name,target] of overrides){if(id.endsWith('/'+name)||id.endsWith('/'+name.replace(/\.tsx$/,'')))return path.join(root,'src',target);}}},preferSourceTypescriptVite(),react()],resolve:{dedupe:['react','react-dom','react-router-dom'],extensions:['.ts','.tsx','.mjs','.js','.mts','.jsx','.json']},define:{__PM_DESIGN_VERSION__:JSON.stringify('Harness '+JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version)},build:{outDir:path.join(root,'runtime/web'),emptyOutDir:true,sourcemap:false,chunkSizeWarningLimit:2000},logLevel:'warn'});
fs.cpSync(path.join(root,'src/client.mjs'),path.join(root,'dist/client.js'));
fs.cpSync(path.join(vendor,'skills'),path.join(root,'runtime/skills'),{recursive:true});
fs.cpSync(path.join(vendor,'plugins/pm-design-codex/mcp'),path.join(root,'runtime/mcp'),{recursive:true});
await build({entryPoints:[path.join(vendor,'apps/shared/prototypeHtmlDocuments.ts')],outfile:path.join(root,'runtime/mcp/prototype-documents.mjs'),bundle:true,packages:'external',platform:'node',target:'node22',format:'esm',logLevel:'warning'});
fs.cpSync(path.join(vendor,'plugins/pm-design-codex/skills'),path.join(root,'skills'),{recursive:true});
const workflow=path.join(root,'skills/pm-design-workflow/SKILL.md');
if(fs.existsSync(workflow)){const text=fs.readFileSync(workflow,'utf8');fs.writeFileSync(workflow,text.split('## Connection')[0]+'## Connection\n\nUse only the tools exposed by this DSH application plugin. Its background PM Design service starts automatically; never ask the user to open a standalone PM Design app or configure another MCP connection. The embedded workspace must be signed in. Before a task, call pm_design_health and verify dshPlugin.managedService is true. If login handoff fails, ask the user to return to the plugin workspace and reconnect there. Preserve account, workspace, revision and preview checks.\n');}
fs.copyFileSync(path.join(root,'docs/LOCAL-EDIT-WORKFLOW.md'),path.join(root,'skills/pm-design-workflow/references/local-edit.md'));
const harnessWorkflow=path.join(root,'skills/pm-design-workflow/SKILL.md');fs.appendFileSync(harnessWorkflow,'\n## Small existing-page changes\n\nFor a localized field or text change, read pm_design_workflow with mode=local-edit and use read_scope, preview_patch, commit_candidate. Keep complete sources inside the plugin instead of echoing them through the model. New pages, ambiguous scopes and changes to unscoped shared scripts/styles must use the complete-document path.\n');
const workflowFile=path.join(root,'skills/pm-design-workflow/SKILL.md');fs.writeFileSync(workflowFile,fs.readFileSync(workflowFile,'utf8').replace('call `pm_design_import_documents` with the same complete documents and returned `previewId`.','call `pm_design_import_documents` with only `projectId` and the returned `previewId`. The plugin commits the exact cached candidate; do not regenerate or retransmit `documents`.')) ;
fs.appendFileSync(workflowFile,'\nFor Studio multi-document prototypes, edit the authored document, never the outer page index. A commit reporting changed:false or document unchanged:true does not prove the requested field was updated; verify the real target instead of claiming success.\n');
fs.writeFileSync(path.join(root,'runtime/package.json'),JSON.stringify({type:'module',private:true}));
const structureContract=fs.readFileSync(path.join(root,'docs/STRUCTURE-CONFIRMATION.md'),'utf8');
fs.appendFileSync(path.join(root,'skills/pm-design-workflow/SKILL.md'),'\n'+structureContract.trimEnd()+'\n');
console.log('Application built. Collecting portable runtime…');
await import('./collect-dependencies.mjs');
fs.mkdirSync(path.join(root,'runtime/bin'),{recursive:true});
const nodeName=process.platform==='win32'?'node.exe':'node';
// Replace signed Mach-O files atomically; never overwrite a previously executed inode.
const nodeTarget=path.join(root,'runtime/bin',nodeName),nodeTemporary=nodeTarget+'.'+process.pid+'.tmp';
fs.copyFileSync(fs.realpathSync(process.execPath),nodeTemporary);fs.chmodSync(nodeTemporary,0o755);fs.renameSync(nodeTemporary,nodeTarget);
const nodeLicense=path.resolve(process.execPath,'../../LICENSE');if(fs.existsSync(nodeLicense))fs.copyFileSync(nodeLicense,path.join(root,'runtime/bin/NODE-LICENSE'));
fs.writeFileSync(path.join(root,'runtime/platform.json'),JSON.stringify({platform:process.platform,arch:process.arch,node:process.version,builtAt:new Date().toISOString()},null,2));
console.log('Built @pm-design/harness-app for '+process.platform+' '+process.arch);
