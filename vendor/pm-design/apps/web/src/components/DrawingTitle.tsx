import {useEffect, useRef, useState} from "react";

/** Rename metadata only; the canvas draft is owned by DrawingsPage. */
export function DrawingTitle({value, disabled, onSave}: {
  value: string; disabled?: boolean; onSave: (name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null), finished = useRef(false);
  useEffect(() => {if (editing) {input.current?.focus();input.current?.select();}}, [editing]);
  const begin = () => {if (!disabled) {finished.current=false;setDraft(value);setEditing(true);}};
  const finish = (save: boolean) => {
    if (finished.current) return;
    finished.current=true;setEditing(false);
    const name=draft.trim();
    if (save && name && name!==value && !disabled) onSave(name);
  };
  return editing ? <input ref={input} className="drawing-title-input" aria-label="图稿标题"
    maxLength={100} value={draft} onChange={event=>setDraft(event.target.value)}
    onBlur={()=>finish(true)} onKeyDown={event=>{
      if (event.nativeEvent.isComposing || event.keyCode===229) return;
      if(event.key==="Enter" || event.key==="Escape") {
        event.preventDefault();event.stopPropagation();finish(event.key==="Enter");
      }
    }}/>:<button type="button" className="drawing-title-button" disabled={disabled}
      title="双击修改标题" onDoubleClick={begin} onKeyDown={event=>{
        if(event.key==="Enter" || event.key==="F2") {event.preventDefault();begin();}
      }}>{value}</button>;
}
