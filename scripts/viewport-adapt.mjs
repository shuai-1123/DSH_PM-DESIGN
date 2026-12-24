import fs from 'node:fs';import path from 'node:path';
export function adaptHarnessViewport(root){
 const directory=path.join(root,'vendor/pm-design/apps/web/src/components'),file=path.join(directory,'ScaledPrototypeFrame.tsx');
 // A pinned, read-only source copy replaces the previous responsive-viewport experiment.
 let text=fs.readFileSync(path.join(root,'scripts/templates/ScaledPrototypeFrame.base.tsx'),'utf8');
 const replace=(before,after)=>{if(!text.includes(before))throw new Error('Overview adaptation marker missing: '+before.slice(0,70));text=text.replace(before,after);};
 replace('  fitWidth?: boolean;','  fitWidth?: boolean;\n  /** Harness: preserve design viewport, fit the complete page and dock it to the top. */\n  fitAvailable?: boolean;');
 replace('  fitWidth = false,','  fitWidth = false,\n  fitAvailable = false,');
 replace('  const stageRef = useRef<HTMLDivElement>(null);','  // HARNESS_WEB_OVERVIEW: sizing never changes the authored Web viewport.\n  const stageRef = useRef<HTMLDivElement>(null);\n  const fitContainerRef=useRef<HTMLDivElement>(null);\n  const [availableHeight,setAvailableHeight]=useState(designHeight);');
 replace('    const el = stageRef.current;','    const el = fitAvailable?fitContainerRef.current:stageRef.current;');
 replace('      const pad = 24;\n      const w = Math.max(el.clientWidth - pad, 120);\n      const h = Math.max(el.clientHeight - pad, 120);','      const w = Math.max(el.clientWidth - (fitAvailable?20:24), 120);\n      const h = Math.max(el.clientHeight - (fitAvailable?58:24), 120);\n      if(fitAvailable)setAvailableHeight(el.clientHeight);');
 replace('  }, [designWidth, designHeight, html, fitWidth]);','  }, [designWidth, designHeight, html, fitWidth, fitAvailable]);');
 replace('      className={`prototype-fit-wrap ${selectMode', '      ref={fitContainerRef}\n      className={`prototype-fit-wrap ${fitAvailable?"is-workbench-overview is-align-top":""} ${selectMode');
 replace('style={fitWidth ? { maxHeight: scaledH + 26 } : undefined}', 'style={fitAvailable?{height:Math.max(80,Math.min(availableHeight,Math.ceil(scaledH)+58)),flex:"0 0 auto"}:fitWidth ? { maxHeight: scaledH + 26 } : undefined}');
 replace('<div className="prototype-fit-zoom-bar" role="toolbar" aria-label="原型缩放">','<div className="prototype-fit-zoom-bar" role="toolbar" aria-label="原型缩放" style={fitAvailable?{top:Math.max(0,Math.min(availableHeight,Math.ceil(scaledH)+58)-44),bottom:"auto"}:undefined}>');
 replace('          {Math.round(zoom * 100)}%','          {Math.round((fitAvailable?scale:zoom) * 100)}%');
 replace('          className="btn btn-ghost prototype-fit-zoom-label"\n          onClick={resetZoom}\n          title="适应窗口"','          className="btn btn-ghost prototype-fit-zoom-label"\n          onClick={fitAvailable?()=>setZoom(clampZoom(1/fitScale)):resetZoom}\n          aria-label={fitAvailable?"原始大小 100%":undefined}\n          title={fitAvailable?"以原始大小查看":"适应窗口"}');
 replace('          适应\n        </button>','          {fitAvailable?"适应整页":"适应"}\n        </button>');
 fs.writeFileSync(file,text);
 const studio=path.join(directory,'PrototypeStudioPage.tsx');let source=fs.readFileSync(studio,'utf8');if(!source.includes('              fitAvailable\n')){source=source.replace('              designWidth={previewIsMobile ? 375 : 1280}','              fitAvailable\n              designWidth={previewIsMobile ? 375 : 1280}');}
 source=source.replace('const DEFAULT_PROTO_RATIO = 0.5;','const DEFAULT_PROTO_RATIO = 0.62;').replace('const PROTO_RATIO_KEY = "pm-design-proto-ratio";','const PROTO_RATIO_KEY = "pm-design-harness-proto-ratio-v2";');
 if(!source.includes('HARNESS_SCOPE_DIRECTORY')){
  source=source.replace('  const [addPageOpen, setAddPageOpen] = useState(false);',`  const [addPageOpen, setAddPageOpen] = useState(false);\n  useEffect(()=>{const add=()=>{if(canEdit)setAddPageOpen(true);};window.addEventListener('pm-harness-add-scope',add);return()=>window.removeEventListener('pm-harness-add-scope',add);},[canEdit]);`);
  const start=source.indexOf('  const pageNav = (');const titleEnd=source.indexOf('      <div className="prototype-scope-list">',start);if(start<0||titleEnd<0)throw new Error('Scope nav integration boundary missing');
  source=source.slice(0,start)+`  // HARNESS_SCOPE_DIRECTORY: one scope is implicit; multiple scopes stay in the left rail.\n  const showScopeSidebar=studioPages.length>1;\n  const pageNav = (\n    <nav className="prototype-scope-nav is-expanded pm-harness-scope-nav" aria-label="影响范围">\n      <div className="pm-harness-scope-heading"><strong>影响范围</strong><span>{studioPages.length}</span>{canEdit&&!viewingHistory?<button type="button" className="btn btn-ghost" aria-label="新增影响范围" title="新增影响范围" onClick={()=>setAddPageOpen(true)}>＋</button>:null}</div>\n`+source.slice(titleEnd);
  source=source.replace('${pageListCollapsed ? " is-scope-dropdown" : " is-page-list"}', '${showScopeSidebar ? " is-page-list pm-harness-multi-scope" : " is-scope-dropdown"}').replace('{pageListCollapsed ? null : pageNav}','{showScopeSidebar ? pageNav : null}');
 }
 if(!source.includes('detailActions?:'))source=source.replace('  headerActionsTarget?: HTMLElement | null;','  headerActionsTarget?: HTMLElement | null;\n  detailActions?: import("react").ReactNode;').replace('  headerActionsTarget,','  headerActionsTarget,\n  detailActions,').replace('<div className="side-preview-toolbar">','<div className="side-preview-toolbar">{detailActions?<div className="pm-harness-detail-actions">{detailActions}</div>:null}');
 fs.writeFileSync(studio,source);
 const addFile=path.join(directory,'AddScopeDialog.tsx');let add=fs.readFileSync(addFile,'utf8');add=add.replace('<h2 id="add-page-title">新增页面</h2>','<h2 id="add-page-title">新增影响范围</h2>').replace('<span>页面名称</span>','<span>影响范围名称</span>').replace(/<label className="scope-binding-field">\s*<span>页面类型<\/span>[\s\S]*?<\/label>/,'');fs.writeFileSync(addFile,add);
}
