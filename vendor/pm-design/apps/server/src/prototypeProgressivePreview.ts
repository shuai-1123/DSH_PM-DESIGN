import fs from 'node:fs';
import {extractStreamArtifactFromText} from '../../web/src/artifactStreamParse.js';
import {buildProgressivePrototypeDocument,MAX_PROGRESSIVE_PREVIEW_BYTES} from '../../shared/prototypeProgressivePreview.js';
/** Observe a disposable source file; never validate, write formal data, or stop an agent. */
export function createPrototypePreviewPublisher(options:{emit:(event:Record<string,unknown>)=>void;sourcePath?:string;baseSource?:string;allowStandalone?:boolean;intervalMs?:number;enabled?:boolean;completeRegions?:boolean;onSource?:(source:string)=>void}){
 if(options.enabled===false)return {pushText(_text:string){},flush(){},close(_flush=true){}};
 let closed=false,lastHtml='',pendingText='',lastText='',stamp='';
 let initialSource=options.baseSource;
 if(options.sourcePath){try{const stat=fs.lstatSync(options.sourcePath);if(stat.isFile()&&stat.size<=MAX_PROGRESSIVE_PREVIEW_BYTES)initialSource=fs.readFileSync(options.sourcePath,'utf8');}catch{/* A new workspace may not have produced its first file yet. */}}
 const publish=(source:string)=>{if(closed||source===options.baseSource||source===initialSource||source.length>MAX_PROGRESSIVE_PREVIEW_BYTES)return;try{options.onSource?.(source);const html=buildProgressivePrototypeDocument(source,{completeRegions:options.completeRegions});if(!html||html===lastHtml)return;lastHtml=html;options.emit({type:'prototype_preview',html});}catch{/* A partial source must never interrupt generation. */}};
 const poll=()=>{if(closed)return;if(options.sourcePath){try{const s=fs.lstatSync(options.sourcePath);if(!s.isFile()||s.size>MAX_PROGRESSIVE_PREVIEW_BYTES)return;const next=`${s.ino}:${s.mtimeMs}:${s.size}`;if(next!==stamp){stamp=next;publish(fs.readFileSync(options.sourcePath,'utf8'));}}catch{/* Atomic replacement/truncation may leave a short gap. */}}else if(pendingText!==lastText){lastText=pendingText;const hit=extractStreamArtifactFromText(pendingText,'prototype');if(hit?.type==='prototype'&&(options.allowStandalone||hit.source.startsWith('artifact-')))publish(hit.content);}};
 const timer=setInterval(poll,options.intervalMs??800);timer.unref();
 return {pushText(text:string){if(!closed)pendingText=text.length<=MAX_PROGRESSIVE_PREVIEW_BYTES?text:'';},flush:poll,close(flush=true){if(flush)poll();closed=true;clearInterval(timer);}};
}
