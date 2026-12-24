import {supportsReasoningMode} from '../../shared/reasoningModes';
import type {FlowForm} from './flowTypes';
export function withReasoningMode(form:FlowForm,agent?:string):FlowForm{
 if(form.id!=='change_scope')return form;
 const questions=form.questions.filter(q=>q.id!=='reasoningMode');
 if(supportsReasoningMode(agent)){
  const field=form.questions.find(q=>q.id==='reasoningMode')||{id:'reasoningMode',label:'推理模式',type:'radio' as const,defaultValue:'light',options:[{label:'轻量',value:'light'},{label:'全量',value:'full'}]};
  const index=questions.findIndex(q=>q.id==='generationMode');
  questions.splice(index<0?questions.length:index+1,0,field);
 }
 return {...form,questions};
}

