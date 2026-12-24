import {chatDrawingDisplay} from './chatDrawingDisplay';
import type {NativeOutputEvent} from '../../shared/nativeOutput';
import {stripFormAndArtifact} from './questionFormParse';
/** Filter the combined answer so tool events cannot split an artifact past the display filter. */
export function nativeChatDisplay(events:NativeOutputEvent[],compactDrawings=false):NativeOutputEvent[]{
 const display=(text:string)=>compactDrawings?chatDrawingDisplay(stripFormAndArtifact(text)):stripFormAndArtifact(text);
 const answer=display(events.filter(e=>e.kind==='text').map(e=>e.text||'').join(''));
 let raw='',shown=0;
 return events.map(event=>{
  if(event.kind!=='text')return event;
  raw+=event.text||'';const prefix=display(raw);let end=0;
  while(end<prefix.length&&end<answer.length&&prefix[end]===answer[end])end++;
  const text=answer.slice(shown,Math.max(shown,end));shown=Math.max(shown,end);
  return {...event,text};
 });
}
