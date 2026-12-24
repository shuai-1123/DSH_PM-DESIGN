import {DrawingToolstrip} from '../components/DrawingToolstrip';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import {moveMindmapNode,type MindmapMovePlacement} from "./move";
import { createPortal } from "react-dom";
import {MindmapViewport} from "./MindmapViewport";
import { MindmapEmbed, MINDMAP_PLUGIN_DRAG_TYPE } from "./MindmapEmbed";
import { addMindmapTable, createMindmapTable, removeMindmapTable, updateMindmapTable, parseMindmapDoc, resizeMindmapNode, serializeMindmapDoc, type MindmapDoc } from "./model";

type Props = {
  open: boolean;
  source?: string;
  canEdit?: boolean;
  /** 嵌在页面右侧时不使用弹窗遮罩 */
  embedded?: boolean;
  autoSave?: boolean;
  onChange?: (source: string) => void;
  title?: string;
  onClose: () => void;
  onSave: (source: string) => void;
};

const uid = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export function MindmapEditorDialog({ open, source, canEdit = true, embedded = false, autoSave = true, onChange, title, onClose, onSave }: Props) {
  const [tool,setTool]=useState<'select'|'table'>('select');
  const [doc, setDoc] = useState<MindmapDoc>(() => parseMindmapDoc(source || "")); const [selected, setSelected] = useState(() => parseMindmapDoc(source || "").rootId);
  const [editingId,setEditingId] = useState<string|null>(null);
  const sectionRef = useRef<HTMLElement>(null),pendingTableFocus=useRef<string|null>(null);
  useLayoutEffect(()=>{const id=pendingTableFocus.current;if(!id)return;const table=Array.from(sectionRef.current?.querySelectorAll<HTMLElement>('[data-mindmap-table-id]')||[]).find(el=>el.dataset.mindmapTableId===id);if(table){pendingTableFocus.current=null;table.focus({preventScroll:true});}},[doc]);
  useEffect(()=>{
    if(!open || !canEdit || editingId || !selected)return;
    const node=Array.from(sectionRef.current?.querySelectorAll<HTMLElement>("[data-mindmap-node-id]") || []).find(el=>el.dataset.mindmapNodeId===selected);
    if(!node?.contains(document.activeElement))node?.focus({preventScroll:true});
  },[open,canEdit,selected,editingId]);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const savedRef = useRef("");
  const localSavesRef = useRef(new Set<string>());
  const docRef = useRef(doc);
  docRef.current = doc;
  const sourcePropRef = useRef(source);
  sourcePropRef.current = source;
  useEffect(() => {
    if (!open) return;
    const next = parseMindmapDoc(source || "");
    const incoming = serializeMindmapDoc(next);
    // A delayed acknowledgement must not replace edits made after that save.
    if (localSavesRef.current.delete(incoming) || incoming === serializeMindmapDoc(docRef.current)) return;
    setDoc(next);
    setSelected(next.rootId);
    setEditingId(null);
  }, [open, source]);
  const sourceNow = serializeMindmapDoc(doc);
  const latestRef = useRef(sourceNow);
  latestRef.current = sourceNow;
  useEffect(() => {
    if (!autoSave || !embedded || !open || !canEdit) return;
    const loaded = serializeMindmapDoc(parseMindmapDoc(source || ""));
    if (!savedRef.current && sourceNow !== loaded) return;
    if (sourceNow === savedRef.current) return;
    if (!savedRef.current) {
      savedRef.current = sourceNow;
      return;
    }
    const timer = window.setTimeout(() => {
      savedRef.current = sourceNow;
      localSavesRef.current.add(sourceNow);
      if(localSavesRef.current.size>20)localSavesRef.current.delete(localSavesRef.current.values().next().value!);
      onSaveRef.current(sourceNow);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [autoSave, embedded, open, canEdit, source, sourceNow]);
  useEffect(() => {
    if (!autoSave || !embedded) return;
    return () => {
      const next = latestRef.current;
      const loaded = serializeMindmapDoc(parseMindmapDoc(sourcePropRef.current || ""));
      if (!next || next === savedRef.current || next === loaded) return;
      savedRef.current = next;
      onSaveRef.current(next);
    };
  }, [autoSave, embedded]);
  useEffect(() => { if(open) onChange?.(sourceNow); }, [open,sourceNow,onChange]);
  const update = (fn: (value: MindmapDoc) => MindmapDoc) => canEdit && setDoc((value) => fn(value));
  const add = (parentId: string) => { setTool('select');const id = uid(); update((d) => ({ ...d, nodes: [...d.nodes, { id, label: "新主题", parentId }] })); setSelected(id); setEditingId(id); };
  const move=(id:string,targetId:string,where:MindmapMovePlacement)=>{update(doc=>moveMindmapNode(doc,id,targetId,where));setSelected(id);setEditingId(null);};
  const addTable = (nodeId: string) => { if(!canEdit)return;const table=createMindmapTable(uid());pendingTableFocus.current=table.id; update(doc=>addMindmapTable(doc,nodeId,table));setEditingId(null);setSelected(nodeId);setTool('select'); };
  const remove = (targetId = selected) => { if (!targetId || targetId === doc.rootId) return; setTool('select');const target = doc.nodes.find((n) => n.id === targetId); const removed = new Set([targetId]); let changed = true; while (changed) { changed = false; for (const n of doc.nodes) if (n.parentId && removed.has(n.parentId) && !removed.has(n.id)) { removed.add(n.id); changed = true; } } const parent = target?.parentId || doc.rootId; update((d) => ({ ...d, nodes: d.nodes.filter((n) => !removed.has(n.id)) })); setSelected(parent); setEditingId(null); };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!canEdit || event.repeat || event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229 || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement;
    if(!target.closest('input,textarea,[contenteditable=true]')&&['v','t','Escape'].includes(event.key)){event.preventDefault();event.stopPropagation();setEditingId(null);setTool(event.key==='t'&&doc.nodes.length?'table':'select');return;}
    // Only handle events from this diagram's focused node, never from another
    // editor, toolbar button or a previously selected node.
    const nodeElement = target.closest<HTMLElement>("[data-mindmap-node-id]");
    if (!nodeElement || !event.currentTarget.contains(nodeElement)) return;
    const node = doc.nodes.find((n) => n.id === nodeElement.dataset.mindmapNodeId);
    if (!node) return;
    const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable;
    if (target.closest(".pm-mindmap-table,button,select,[role=separator]")) return;
    if (!typing && event.key === "F2") {
      event.preventDefault();event.stopPropagation();setSelected(node.id);setEditingId(node.id);
    } else if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      add(node.parentId || doc.rootId);
    } else if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      add(node.id);
    } else if (!typing && (event.key === "Backspace" || event.key === "Delete" || event.key.toLowerCase() === "x")) {
      event.preventDefault();
      event.stopPropagation();
      remove(node.id);
    }
  };
  if (!open) return null;
  const dialog = (
      <section ref={sectionRef} className={`pm-mindmap-dialog${embedded ? " is-embedded" : ""}`} role={embedded ? "region" : "dialog"} aria-modal={embedded ? undefined : true} aria-label={title || "设计思维导图"} onKeyDown={onKeyDown} onMouseDown={(e) => e.stopPropagation()}>
        {canEdit?<DrawingToolstrip placement="inline" label="思维导图组件库" active={tool} hint={tool==='table'?'点击目标主题放置表格 · Esc 取消':undefined} tools={[
         {id:'select',label:'选择',icon:'select',shortcut:'V',onClick:()=>setTool('select')},
         {id:'child',label:'添加子主题',icon:'child',shortcut:'⇥',disabled:!selected,onClick:()=>{if(selected)add(selected);}},
         {id:'sibling',label:'添加同级主题',icon:'sibling',shortcut:'↵',disabled:!selected,onClick:()=>{if(selected)add(doc.nodes.find(n=>n.id===selected)?.parentId||doc.rootId);}},
         {id:'table',label:'表格',icon:'table',shortcut:'T',disabled:!doc.nodes.length,draggable:true,onDragStart:event=>{event.dataTransfer.setData(MINDMAP_PLUGIN_DRAG_TYPE,'table');event.dataTransfer.effectAllowed='copy';},onClick:()=>{setEditingId(null);setTool('table');}}
        ]}/>:null}
        <div className="pm-mindmap-workspace" onMouseDown={canEdit ? (event) => { const target = event.target as HTMLElement | null; if (target?.closest(".pm-mindmap-node, button, a, input, textarea")) return; setSelected(""); } : undefined}>
          <MindmapViewport>{canEdit && !doc.nodes.length ? <div className="pm-mindmap-empty"><button type="button" className="btn" onClick={() => { const id=uid(); update(d=>({...d,rootId:id,nodes:[{id,label:"中心主题"}]})); setSelected(id); setEditingId(id); }}>＋ 添加中心主题</button></div> : null}<MindmapEmbed placeTable={tool==='table'} onMove={canEdit?move:undefined} onAddTable={canEdit?addTable:undefined} onChangeTable={canEdit?(id,table)=>update(doc=>updateMindmapTable(doc,id,table.id,()=>table)):undefined} onRemoveTable={canEdit?(id,tableId)=>update(doc=>removeMindmapTable(doc,id,tableId)):undefined} editingId={editingId} onBeginEdit={setEditingId} onEndEdit={id=>setEditingId(current=>current===id?null:current)} onResize={canEdit ? (id,width)=>update(doc=>resizeMindmapNode(doc,id,width)) : undefined} source={sourceNow} canEdit={canEdit} selectedId={canEdit ? selected : undefined} onSelect={canEdit ? setSelected : undefined} onRename={canEdit ? (id, label) => update((d) => ({ ...d, nodes: d.nodes.map((n) => n.id === id ? { ...n, label } : n) })) : undefined} onAddChild={canEdit ? add : undefined} onAddSibling={canEdit ? (id) => add(doc.nodes.find((n) => n.id === id)?.parentId || doc.rootId) : undefined} onDelete={canEdit ? remove : undefined} /></MindmapViewport>
        </div>
        {embedded ? null : <footer><button type="button" className="btn" onClick={onClose}>{canEdit ? "取消" : "关闭"}</button>{canEdit ? <button type="button" className="btn primary" onClick={() => onSave(sourceNow)}>保存</button> : null}</footer>}
      </section>
  );
  if (embedded) return <div className="pm-mindmap-embedded">{dialog}</div>;
  const modal = (
    <div className="pm-mindmap-backdrop" role="presentation" onMouseDown={onClose}>
      {dialog}
    </div>
  );
  return typeof document === "undefined" ? modal : createPortal(modal, document.body);
}
