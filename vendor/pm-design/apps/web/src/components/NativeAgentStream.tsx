import {stripHermesToolChromeForDisplay} from '../chatDisplay';
import {chatDrawingDisplay} from '../chatDrawingDisplay';
import {nativeChatDisplay} from '../nativeChatDisplay';
import {stripFormAndArtifact} from '../questionFormParse';
import {MarkdownView} from './MarkdownView';
import type {NativeOutputEvent} from '../../../shared/nativeOutput';
export function NativeAgentStream({events,waiting=false,fallback='',compactDrawings=false}:{events:NativeOutputEvent[];waiting?:boolean;fallback?:string;compactDrawings?:boolean}){
 events=nativeChatDisplay(events,compactDrawings);
 const fallbackText=compactDrawings?chatDrawingDisplay(stripHermesToolChromeForDisplay(stripFormAndArtifact(fallback))):stripHermesToolChromeForDisplay(stripFormAndArtifact(fallback));
 if(!events.length)return fallbackText.trim()?<MarkdownView>{fallbackText}</MarkdownView>:waiting?<div className="meta" role="status">等待智能体输出…</div>:null;
 const tools=new Map(events.filter(e=>e.kind==='tool'&&e.tool).map(e=>[e.tool!.id,e.tool!]));
 const shown=new Set<string>();
 return <div className="native-agent-stream" aria-label="原生智能体输出">
  {events.map((event,index)=>{
    if(event.kind==='text'&&!event.text?.trim())return null;
    if(event.kind==='tool'){
      const id=event.tool?.id||'';if(shown.has(id))return null;shown.add(id);const tool=tools.get(id);
      return <div key={index} className="meta" style={{padding:'6px 0'}}><span>{tool?.title}</span><span style={{marginLeft:8}}>{tool?.status==='completed'?'已完成':tool?.status==='failed'?'失败':!waiting?'未返回结束状态':tool?.status==='pending'?'等待执行':'执行中'}</span></div>;
    }
    return event.kind==='text'?<MarkdownView key={index}>{stripHermesToolChromeForDisplay(event.text||'')}</MarkdownView>
      :<div key={index} className="meta" style={{padding:'4px 0',whiteSpace:'pre-wrap'}}>{event.text}</div>;
  })}
 </div>;
}
