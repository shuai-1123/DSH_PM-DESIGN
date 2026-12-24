import {useLayoutEffect,useRef} from 'react';
import type {BoardText,BoardBoldRange} from '../../../shared/board';
import {boardTextRuns} from '../../../shared/boardText';

type Value={text:string;bold:false;boldRanges:BoardBoldRange[]};
function readText(root:Node):Value{
 let text='';const boldRanges:BoardBoldRange[]=[];
 function walk(node:Node,bold=false){
  if(node.nodeType===Node.TEXT_NODE){const value=node.textContent||'',start=text.length;text+=value;if(bold&&value)boldRanges.push({start,end:text.length});return;}
  const element=node instanceof HTMLElement?node:null;
  if(element?.tagName==='BR'){if(node.parentNode?.childNodes.length!==1)text+='\n';return;}
  const block=element&&/^(DIV|P)$/.test(element.tagName)&&node!==root;
  if(block&&text&&!text.endsWith('\n'))text+='\n';
  if(element){if(element.style.fontWeight)bold=element.style.fontWeight==='bold'||Number(element.style.fontWeight)>=600;else if(/^(B|STRONG)$/.test(element.tagName))bold=true;}
  node.childNodes.forEach(child=>walk(child,bold));
 }
 walk(root);text=text.slice(0,20000);
 return {text,bold:false,boldRanges:boldRanges.filter(r=>r.start<text.length).map(r=>({...r,end:Math.min(r.end,text.length)}))};
}
function offsets(root:HTMLElement):{start:number;end:number}|null{
 const selection=window.getSelection();if(!selection?.rangeCount)return null;const range=selection.getRangeAt(0);
 if(!root.contains(range.startContainer)||!root.contains(range.endContainer))return null;
 const prefix=document.createRange();prefix.selectNodeContents(root);prefix.setEnd(range.startContainer,range.startOffset);const start=readText(prefix.cloneContents()).text.length;
 prefix.setEnd(range.endContainer,range.endOffset);return {start,end:readText(prefix.cloneContents()).text.length};
}
function restore(root:HTMLElement,start:number,end:number){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node:Node|null;let offset=0;const range=document.createRange();let begun=false;
 while((node=walker.nextNode())){const length=node.textContent?.length||0;if(!begun&&start<=offset+length){range.setStart(node,Math.max(0,start-offset));begun=true;}if(begun&&end<=offset+length){range.setEnd(node,Math.max(0,end-offset));const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);return;}offset+=length;}
}
export function BoardRichText({item,editing,onChange,onSelection,onBlur}:{item:BoardText;editing:boolean;onChange:(value:Value)=>void;onSelection:(range:{start:number;end:number})=>void;onBlur:()=>void}){
 const element=useRef<HTMLDivElement>(null),wasEditing=useRef(false);
 const signature=JSON.stringify([item.text,item.bold,item.boldRanges]);
 useLayoutEffect(()=>{
  const root=element.current;if(!root)return;const selection=offsets(root);
  const actual=readText(root);const expected=boardTextRuns(item).filter(run=>run.text);
  const actualRuns=boardTextRuns({...item,...actual});
  if(root.dataset.initialized!=='true'||JSON.stringify(actualRuns)!==JSON.stringify(expected)){
   const fragment=document.createDocumentFragment();for(const run of expected){const span=document.createElement('span');span.style.fontWeight=run.bold?'600':'400';span.textContent=run.text;fragment.append(span);}root.replaceChildren(fragment);root.dataset.initialized='true';
   if(selection&&editing)restore(root,selection.start,selection.end);
  }
  if(editing&&!wasEditing.current)root.focus();wasEditing.current=editing;
 },[signature,editing]);
 const select=()=>{if(element.current){const range=offsets(element.current);if(range)onSelection(range);}};
 return <div ref={element} className={`board-text${editing?' is-editing':''}`} style={{fontSize:item.fontSize}} contentEditable={editing} suppressContentEditableWarning role={editing?'textbox':undefined} aria-label={editing?'画板文字':undefined} aria-multiline={editing?true:undefined} spellCheck={false} onInput={()=>{if(element.current){onChange(readText(element.current));select();}}} onMouseUp={select} onKeyUp={select} onSelect={select} onBlur={onBlur} onPaste={event=>{if(!editing)return;event.preventDefault();document.execCommand('insertText',false,event.clipboardData.getData('text/plain'));}} onDrop={event=>{if(!editing)return;event.preventDefault();document.execCommand('insertText',false,event.dataTransfer.getData('text/plain'));}} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();onBlur();element.current?.closest<HTMLElement>('.board-editor')?.focus();}}}/>;
}
