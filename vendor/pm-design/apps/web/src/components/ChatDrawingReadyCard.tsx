import type {ChatNativeDrawing} from '../../../shared/chatNativeDrawings';
export function ChatDrawingReadyCard({drawing,onOpen}:{drawing:ChatNativeDrawing;onOpen:()=>void}){
 const label=drawing.kind==='mindmap'?'思维导图':'流程图';
 return <div className="inline-form-card doc-card"><button type="button" className="doc-ready-open" onClick={onOpen}><div className="inline-form-head"><h2 className="inline-form-title">{label} 已生成</h2><p className="inline-form-desc">{drawing.title===label?'在右侧预览与编辑':drawing.title}</p></div><div className="inline-form-row"><span className="inline-form-row-icon" aria-hidden>◫</span><span className="inline-form-row-label">在右侧打开{label}</span><span className="inline-form-row-chevron">›</span></div></button></div>;
}
