import type {Message} from './xiaopHistory';
import type {XiaopEvent} from './xiaopStream';
export function applyXiaopDeliveryEvent(message:Message,event:XiaopEvent):Message{
 if(event.type==='prototype_saved'&&event.savedProject){
  const saved=event.savedProject;
  const saveRecovered=message.drafts?.some(d=>d.documentId===saved.documentId&&Boolean(d.saveError));
  return {...message,...(saveRecovered?{processState:'done' as const,processLabel:'原型已保存',interrupted:false}:{}),savedTargets:[...(message.savedTargets||[]).filter(t=>t.id!==saved.project.id),{...saved.project,scopes:saved.scopes.map(s=>s.title)}],drafts:message.drafts?.map(d=>d.type==='prototype'&&d.documentId===saved.documentId?{...d,savedProject:saved,saveError:undefined}:d)};
 }
 if(event.type==='prototype_save_failed')return {...message,drafts:message.drafts?.map(d=>d.documentId===event.documentId?{...d,saveError:event.message||'自动保存未完成'}:d)};
 return message;
}

export function hasXiaopSaveFailure(message:Message):boolean{return Boolean(message.drafts?.some(d=>d.type==='prototype'&&d.delivery&&d.saveError&&!d.savedProject));}
