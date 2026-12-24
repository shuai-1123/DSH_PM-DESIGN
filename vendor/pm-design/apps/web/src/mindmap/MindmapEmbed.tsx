import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { mindmapNodeWidth, parseMindmapDoc, type MindmapTable as TableData } from "./model";
import {MindmapTable} from "./MindmapTable";
import {mindmapNodeContentWidth} from "./tableLayout";
import {mindmapDropPlacement,mindmapMoveError,type MindmapMovePlacement} from "./move";
export const MINDMAP_NODE_DRAG_TYPE="application/x-pm-mindmap-node";
export const MINDMAP_PLUGIN_DRAG_TYPE = "application/x-pm-mindmap-plugin";
type Props = {
  source: string;
  canEdit?: boolean;
  onOpen?: () => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
  editingId?: string | null;
  onBeginEdit?: (id: string) => void;
  onEndEdit?: (id: string) => void;
  onRename?: (id: string, label: string) => void;
  onAddChild?: (id: string) => void;
  onAddSibling?: (id: string) => void;
  onDelete?: (id: string) => void;
  onMove?: (id:string,targetId:string,placement:MindmapMovePlacement)=>void;
  onAddTable?: (id: string) => void;
  placeTable?: boolean;
  onChangeTable?: (id:string, table:TableData)=>void;
  onRemoveTable?: (id:string, tableId:string)=>void;
  onResize?: (id: string, width: number) => void;
};
export function MindmapEmbed({ source, canEdit = false, onOpen, selectedId, onSelect, editingId, onBeginEdit, onEndEdit, onRename, onAddChild, onAddSibling, onDelete, onResize, onAddTable, onChangeTable, onRemoveTable, onMove, placeTable=false }: Props) {
  const [resizing,setResizing] = useState<{id:string;w:number}|null>(null);
  const [dropNode,setDropNode] = useState<string|null>(null);
  const [moveDrop,setMoveDrop]=useState<{id:string;placement:MindmapMovePlacement;error:string|null}|null>(null);
  const moving=useRef<string|null>(null);
  const moveScope=useRef(`${Date.now()}-${Math.random()}`);
  useEffect(()=>{const clear=()=>{moving.current=null;setMoveDrop(null);setDropNode(null);};window.addEventListener('dragend',clear);return()=>window.removeEventListener('dragend',clear);},[]);
  const composingNode = useRef<string | null>(null);
  const doc = useMemo(()=>parseMindmapDoc(source),[source]); const byParent = new Map<string, typeof doc.nodes>();
  for (const node of doc.nodes) if (node.parentId) byParent.set(node.parentId, [...(byParent.get(node.parentId) || []), node]);
  const root = doc.nodes.find((n) => n.id === doc.rootId)!;
  const directEdit = Boolean(onSelect);
  const branch = (node: typeof root, depth: number): ReactNode => {
    const children = byParent.get(node.id) || []; const active = selectedId === node.id;
    const movable=canEdit&&directEdit&&Boolean(onMove)&&node.id!==doc.rootId&&editingId!==node.id;
    const startMove=(event:DragEvent<HTMLElement>)=>{if(!movable)return;event.stopPropagation();moving.current=node.id;event.dataTransfer.setData(MINDMAP_NODE_DRAG_TYPE,JSON.stringify({id:node.id,scope:moveScope.current}));event.dataTransfer.effectAllowed='move';onSelect?.(node.id);};
    const placement=(event:DragEvent<HTMLDivElement>)=>{const rect=event.currentTarget.getBoundingClientRect();const vertical=mindmapDropPlacement(rect.top,rect.height,event.clientY);return node.id===doc.rootId?'child':vertical==='child'&&event.clientX<rect.left+Math.min(18,rect.width/5)?'parent':vertical;};
    const width = resizing?.id===node.id ? resizing.w : mindmapNodeContentWidth(node,depth===0);
    return <li key={node.id}>
      <div
        className={`pm-mindmap-node depth-${Math.min(depth, 5)}${active ? " is-selected" : ""}${node.tables?.length ? " has-tables" : ""}${dropNode===node.id?" is-plugin-drop-target":""}${moveDrop?.id===node.id?` is-node-drop-${moveDrop.error?"invalid":moveDrop.placement}`:""}`}
        style={width===undefined ? undefined : {width,maxWidth:"none",flexShrink:0}}
        data-mindmap-node-id={node.id}
        draggable={movable}
        onDragStart={event=>{const target=event.target as HTMLElement;if(target.closest('input,textarea,button,.pm-mindmap-table,[role=separator]')){event.preventDefault();return;}startMove(event);}}
        onDragOver={canEdit?event=>{
          if(onMove&&moving.current&&event.dataTransfer.types.includes(MINDMAP_NODE_DRAG_TYPE)){
            event.preventDefault();event.stopPropagation();const where=placement(event),error=mindmapMoveError(doc,moving.current,node.id,where);
            event.dataTransfer.dropEffect=error?'none':'move';setMoveDrop(current=>current?.id===node.id&&current.placement===where&&current.error===error?current:{id:node.id,placement:where,error});return;
          }
          if(onAddTable&&event.dataTransfer.types.includes(MINDMAP_PLUGIN_DRAG_TYPE)){event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect='copy';setDropNode(node.id);}
        }:undefined}
        onDragLeave={event=>{if(!(event.relatedTarget instanceof Node)||!event.currentTarget.contains(event.relatedTarget)){setDropNode(null);setMoveDrop(null);}}}
        onDrop={canEdit?event=>{
          if(event.dataTransfer.types.includes(MINDMAP_NODE_DRAG_TYPE)){
            event.preventDefault();event.stopPropagation();setMoveDrop(null);
            try{const payload=JSON.parse(event.dataTransfer.getData(MINDMAP_NODE_DRAG_TYPE));if(payload.scope===moveScope.current&&payload.id===moving.current&&!mindmapMoveError(doc,payload.id,node.id,placement(event)))onMove?.(payload.id,node.id,placement(event));}catch{/* Ignore foreign drags. */}
            moving.current=null;return;
          }
          if(onAddTable&&event.dataTransfer.getData(MINDMAP_PLUGIN_DRAG_TYPE)==='table'){event.preventDefault();event.stopPropagation();setDropNode(null);onSelect?.(node.id);onAddTable(node.id);}
        }:undefined}
        tabIndex={directEdit ? 0 : undefined}
        onClick={(e) => { if (!directEdit) return; e.stopPropagation(); onSelect?.(node.id);if(placeTable)onAddTable?.(node.id); e.currentTarget.focus(); }}
        onDoubleClick={event=>{if(!directEdit || !onRename)return;event.stopPropagation();onSelect?.(node.id);onBeginEdit?.(node.id);}}
      >
        {moveDrop?.id===node.id?<span className="pm-mindmap-drop-hint" role="status">{moveDrop.error||({child:'移为此节点的子节点',parent:'移为此节点的父节点',before:'放到此节点前面（同级）',after:'放到此节点后面（同级）'}[moveDrop.placement])}</span>:null}
        {active && editingId===node.id && onRename ? <input
          key={node.id}
          aria-label="节点名称"
          value={node.label}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onClick={(e) => e.stopPropagation()}
          onCompositionStart={() => { composingNode.current = node.id; }}
          onCompositionEnd={() => { composingNode.current = null; }}
          onBlur={() => { composingNode.current = null; onEndEdit?.(node.id); }}
          onKeyDown={(e) => {
            // IME candidate selection is text input, never a tree command.
            if (composingNode.current === node.id || e.nativeEvent.isComposing || e.keyCode === 229) {
              e.stopPropagation();
              return;
            }
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onEndEdit?.(node.id);
              e.currentTarget.parentElement?.focus();
            }
          }}
          onChange={(e) => onRename(node.id, e.target.value)}
        /> : <span className={`pm-mindmap-node-label${movable?" is-movable":""}`} >{node.label}</span>}
        {node.tables?.map(table=><MindmapTable key={table.id} table={table} canEdit={canEdit&&directEdit&&Boolean(onChangeTable)} onSelect={()=>onSelect?.(node.id)} onChange={next=>onChangeTable?.(node.id,next)} onRemove={()=>onRemoveTable?.(node.id,table.id)}/>)}
        {canEdit && directEdit && onResize ? <div className="pm-mindmap-width-handle"
          role="separator" tabIndex={0} aria-label="调整节点宽度" aria-orientation="vertical"
          aria-valuemin={96} aria-valuemax={1200} aria-valuenow={width}
          title="拖动调整节点宽度" onClick={event=>event.stopPropagation()}
          onKeyDown={event=>{
            if(event.key!=="ArrowLeft" && event.key!=="ArrowRight")return;
            event.preventDefault();event.stopPropagation();
            const current=event.currentTarget.parentElement?.offsetWidth || 190;
            onResize(node.id,current+(event.key==="ArrowRight"?16:-16));
          }}
          onPointerDown={event=>{
            if(event.button!==0)return;
            event.preventDefault();event.stopPropagation();
            const el=event.currentTarget, parent=el.parentElement!;
            const start=event.clientX, initial=parent.offsetWidth;
            const scale=parent.getBoundingClientRect().width/initial || 1;
            const pointerId=event.pointerId;
            const next=(e:PointerEvent)=>mindmapNodeWidth(initial+(e.clientX-start)/scale)!;
            const move=(e:PointerEvent)=>setResizing({id:node.id,w:next(e)});
            const end=(e:PointerEvent)=>{
              el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",end);el.removeEventListener("pointercancel",end);
              if(el.hasPointerCapture(pointerId))el.releasePointerCapture(pointerId);
              setResizing(null);
              if(e.type!=="pointercancel")onResize(node.id,next(e));
            };
            el.setPointerCapture(pointerId);
            el.addEventListener("pointermove",move);el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);
          }}
        /> : null}
      </div>
      {children.length ? <ul>{children.map((child) => branch(child, depth + 1))}</ul> : null}
    </li>;
  };
  return <div className={`pm-mindmap-embed${canEdit ? " is-editable" : ""}`} onClick={directEdit ? (event) => { const target = event.target as HTMLElement | null; if (target?.closest(".pm-mindmap-node")) return; onSelect?.(""); } : (canEdit ? onOpen : undefined)} role={canEdit && !directEdit ? "button" : undefined} tabIndex={canEdit && !directEdit ? 0 : undefined}>{canEdit && !directEdit ? <span className="pm-mindmap-edit-badge">点击编辑思维导图</span> : null}<ul className="pm-mindmap-tree">{root ? branch(root, 0) : null}</ul></div>;
}
