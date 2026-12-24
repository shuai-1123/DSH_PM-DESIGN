import type {ChatNativeDrawing} from '../../shared/chatNativeDrawings';
import {useCallback,useEffect,useRef,useState,type SetStateAction} from 'react';
import type {PreviewDocType} from './components/SideDocPreview';
import type {WorkspacePreviewTab} from './components/WorkspacePreviewTabs';
export const PREVIEW_DOCUMENT_TABS:WorkspacePreviewTab[]=[{id:'ai_questions',label:'AI 问题清单',kind:'questions'},{id:'requirements',label:'需求分析',kind:'document'},{id:'prd',label:'PRD',kind:'document'},{id:'prototype',label:'原型',kind:'prototype'}];
export function previewLinkLabel(url:string){try{const value=new URL(url);return value.hostname+(value.pathname==='/'?'':decodeURIComponent(value.pathname));}catch{return url;}}
export function useChatPreviewTabs(identity:string,drawings:ChatNativeDrawing[]=[]){
 const [drawingId,setDrawingId]=useState<string|null>(null),[closedDrawings,setClosedDrawings]=useState<string[]>([]);
 const opened=useRef(new Set<string>());
 const activeDrawing=drawings.find(d=>d.id===drawingId)||null;
 const [activeDoc,setDoc]=useState<PreviewDocType|null>(null),docRef=useRef(activeDoc);docRef.current=activeDoc;
 const [webPreviewUrl,setUrl]=useState<string|null>(null),[previewLinks,setLinks]=useState<string[]>([]),[closedDocs,setClosedDocs]=useState<string[]>([]);
 const setActiveDoc=useCallback((value:SetStateAction<PreviewDocType|null>)=>{const next=typeof value==='function'?value(docRef.current):value;docRef.current=next;setDoc(next);if(next){setDrawingId(null);setClosedDocs(all=>all.filter(id=>id!==next));setUrl(null);}},[]);
 const setWebPreviewUrl=useCallback((url:string|null)=>{setUrl(url);if(url)setDrawingId(null);if(url)setLinks(all=>all.includes(url)?all:[...all,url]);},[]);
 useEffect(()=>{setUrl(null);setLinks([]);setClosedDocs([]);setDrawingId(null);setClosedDrawings([]);opened.current.clear();},[identity]);
 const setActiveDrawing=useCallback((id:string|null)=>{setDrawingId(id);if(id){setClosedDrawings(all=>all.filter(x=>x!==id));setUrl(null);}},[]);
 useEffect(()=>{const latest=drawings.at(-1);if(!latest)return;const key=identity+'::'+latest.id;if(!opened.current.has(key)){opened.current.add(key);setActiveDrawing(latest.id);}},[identity,drawings,setActiveDrawing]);
 const tabs:WorkspacePreviewTab[]=[...PREVIEW_DOCUMENT_TABS.filter(tab=>!closedDocs.includes(tab.id)),...drawings.filter(d=>!closedDrawings.includes(d.id)).map(d=>({id:'drawing:'+d.id,label:d.title,kind:'document' as const})),...previewLinks.map(url=>({id:'link:'+url,label:previewLinkLabel(url),kind:'link' as const,url}))];
 const activeTabId=activeDrawing?'drawing:'+activeDrawing.id:webPreviewUrl?'link:'+webPreviewUrl:activeDoc||'';
 const selectTab=(id:string)=>{if(id.startsWith('drawing:')){setActiveDrawing(id.slice(8));return;}setDrawingId(null);if(id.startsWith('link:'))setWebPreviewUrl(id.slice(5));else setActiveDoc(id as PreviewDocType);};
 const closeTab=(id:string)=>{
  const remaining=tabs.filter(tab=>tab.id!==id),index=tabs.findIndex(tab=>tab.id===id);
  if(id.startsWith('drawing:')){setClosedDrawings(all=>[...all,id.slice(8)]);if(drawingId===id.slice(8))setDrawingId(null);}else if(id.startsWith('link:'))setLinks(all=>all.filter(url=>'link:'+url!==id));else setClosedDocs(all=>[...all,id]);
  if(activeTabId===id){const next=remaining[Math.min(index,remaining.length-1)];if(next)selectTab(next.id);else{setUrl(null);docRef.current=null;setDoc(null);}}
  else if(id===activeDoc){const next=remaining.find(tab=>PREVIEW_DOCUMENT_TABS.some(doc=>doc.id===tab.id));docRef.current=next?.id as PreviewDocType||null;setDoc(docRef.current);}
 };
 return {activeDrawing,setActiveDrawing,activeDoc,setActiveDoc,webPreviewUrl,setWebPreviewUrl,previewLinks,tabs,activeTabId,selectTab,closeTab};
}
