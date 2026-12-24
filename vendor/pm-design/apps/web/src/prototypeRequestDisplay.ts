import {chatDrawingRequestDisplay} from './chatDrawingDisplay';
import {recognizedUserRequestText} from './recognizedUserRequest';
import {PAGE_PLAN_BEGIN,PAGE_PLAN_END,parseConfirmedPrototypePagePlan} from '../../shared/prototypePagePlan';
/** Presentation only. The original message remains intact for execution and recovery. */
export function prototypeRequestDisplayText(content:string):string{
 content=chatDrawingRequestDisplay(recognizedUserRequestText(content));
 const normalized=content.replace(/\\\r?\n/g,'\n'),start=normalized.indexOf(PAGE_PLAN_BEGIN),end=normalized.indexOf(PAGE_PLAN_END,start);
 if(start<0||end<0)return content;
 let plan;try{plan=parseConfirmedPrototypePagePlan(normalized);}catch{return content;}if(!plan)return content;
 const before=normalized.slice(0,start).trim();let after=normalized.slice(end+PAGE_PLAN_END.length).trim();
 if(after.startsWith('【页面交付要求】')){
  const lines=after.slice('【页面交付要求】'.length).split('\n');let index=0;
  while(index<lines.length&&(!lines[index].trim()||/^\s*\\?-\s/.test(lines[index])))index++;
  after=lines.slice(index).join('\n').trim();
 }
 const summary='已确认 '+plan.pages.length+' 个影响范围：'+plan.pages.map(page=>page.title).join('、');
 return [before,summary,after].filter(Boolean).join('\n\n');
}
