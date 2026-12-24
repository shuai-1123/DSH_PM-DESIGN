/** Scope identity formatting from a save is not a user-visible edit. */
export function editorVisibleMarkdown(value:string):string{
 return value.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g).map((part,index)=>index%2?part:part.replace(/(?:\r?\n[ \t]*)*<!--[ \t]*scope-id[ \t]*:[^\n>]+-->[ \t]*(?:\r?\n[ \t]*)*/gi,'\n\n')).join('');
}
/** Restore a DOM selection by visible block/text offsets after a controlled update. */
export function captureEditorSelection(root:HTMLElement|null):(()=>void)|null{
 if(!root)return null;
 const selection=root.ownerDocument.getSelection();
 if(!selection?.anchorNode||!selection.focusNode||!root.contains(selection.anchorNode)||!root.contains(selection.focusNode))return null;
 const blocks=()=>Array.from(root.children).filter(el=>!el.matches('.pm-hidden-scope-id-marker,[data-pm-system-meta]'));
 const point=(node:Node,offset:number)=>{
  let block:Node=node;
  while(block.parentNode&&block.parentNode!==root&&block!==root)block=block.parentNode;
  const list=blocks();
  if(block===root){const child=root.childNodes[Math.min(offset,root.childNodes.length-1)];const index=list.indexOf(child as Element);return {index:Math.max(0,index),offset:0};}
  const index=list.indexOf(block as Element);if(index<0)return null;
  const range=root.ownerDocument.createRange();range.selectNodeContents(block);range.setEnd(node,offset);
  return {index,offset:range.toString().length};
 };
 const anchor=point(selection.anchorNode,selection.anchorOffset),focus=point(selection.focusNode,selection.focusOffset);
 if(!anchor||!focus)return null;
 const scrollParents:HTMLElement[]=[];for(let el:HTMLElement|null=root;el;el=el.parentElement)scrollParents.push(el);
 const scroll=scrollParents.map(el=>({el,top:el.scrollTop,left:el.scrollLeft}));
 return ()=>{
  const locate=(saved:{index:number;offset:number}):[Node,number]=>{
   const list=blocks(),block=list[Math.min(saved.index,list.length-1)]||root;
   const walker=root.ownerDocument.createTreeWalker(block,4);let remaining=saved.offset,last:Node|null=null;
   for(let node=walker.nextNode();node;node=walker.nextNode()){last=node;const length=node.textContent?.length||0;if(remaining<=length)return [node,remaining];remaining-=length;}
   return last?[last,last.textContent?.length||0]:[block,0];
  };
  const [a,ao]=locate(anchor),[f,fo]=locate(focus);
  try{root.focus({preventScroll:true});root.ownerDocument.getSelection()?.setBaseAndExtent(a,ao,f,fo);}catch{/* A removed range must not interrupt input. */}
  for(const {el,top,left}of scroll){el.scrollTop=top;el.scrollLeft=left;}
 };
}
