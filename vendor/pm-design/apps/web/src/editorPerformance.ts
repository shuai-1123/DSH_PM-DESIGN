/** A cached export remains valid only while the actual editable DOM is unchanged.
 * takeRecords() also catches a last keystroke before MutationObserver delivery. */
export function createEditorMarkdownReader(root:()=>HTMLElement|null, exportMarkdown:()=>string){
 let observed:HTMLElement|null=null, cached:string|null=null, cachedHtml:string|null=null, changed=false;
 const observer=new MutationObserver(()=>{changed=true;});
 const consume=()=>{
  const current=root();
  if(current!==observed){observer.disconnect();observed=current;cached=null;cachedHtml=null;changed=false;
   if(current)observer.observe(current,{subtree:true,childList:true,characterData:true,attributes:true});
  }
  if(observer.takeRecords().length)changed=true;
  if(changed){
   // Undo checkpoints temporarily insert/remove caret spans and split text nodes.
   // An identical final DOM does not require exporting the whole document again.
   if(cached!==null&&observed?.innerHTML!==cachedHtml){cached=null;cachedHtml=null;}
   changed=false;
  }
 };
 const accept=(markdown:string)=>{consume();cached=markdown;cachedHtml=observed?.innerHTML??null;};
 return {
  read(){consume();if(cached===null)accept(exportMarkdown());return cached!;},
  accept,
  dispose(){observer.disconnect();observed=null;cached=null;cachedHtml=null;changed=false;},
 };
}

/** Vditor 3.x rebuilds its hidden outline on every input, even with outline disabled.
 * Preserve native outline/inline TOC behavior whenever either is actually in use. */
type EditorState={currentMode:string;outline?:{element:HTMLElement;render:(...args:any[])=>string};wysiwyg?:{element:HTMLElement};ir?:{element:HTMLElement};preview?:{element:HTMLElement}};
export function skipUnusedEditorOutline(editor:unknown){
 // Vditor exposes this runtime state but omits it from its published declaration.
 // Keep the version-sensitive access in this guarded adapter.
 const state=(editor as {vditor?:EditorState}|null)?.vditor,outline=state?.outline;
 if(!state||typeof state.currentMode!=='string'||!(outline?.element instanceof HTMLElement)||typeof outline.render!=='function')return ()=>{};
 const original=outline.render;
 const optimized:typeof original=function(...args){
  const content=state.currentMode==='wysiwyg'?state.wysiwyg?.element:state.currentMode==='ir'?state.ir?.element:null;
  if(content instanceof HTMLElement&&outline.element.style.display==='none'&&state.preview?.element?.style.display!=='block'&&!content.querySelector('[data-type="toc-block"]'))return '';
  return original.apply(outline,args);
 };
 outline.render=optimized;
 return ()=>{if(outline.render===optimized)outline.render=original;};
}
