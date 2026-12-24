import {FREE_REQUIREMENTS_GENERATION_ID,FREE_REQUIREMENTS_GENERATION_NAME} from '../../shared/requirementsFreeGeneration';
import {FREE_PRD_GENERATION_ID,FREE_PRD_GENERATION_NAME} from '../../shared/prdFreeGeneration';
import {FREE_PROTOTYPE_DESIGN_ID,FREE_PROTOTYPE_DESIGN_NAME} from '../../shared/prototypeFreeDesign';
import type {SkillTemplateKind} from './skillTypes';
export type FlowNodeSkillKind=Extract<SkillTemplateKind,'requirements'|'prd'|'prototype'|'prd_review'>;
export function flowNodeSkillKind(message:string):FlowNodeSkillKind|null{
 if(message.startsWith('[next — review_prd]'))return 'prd_review';
 const next=message.match(/^\[next — generate_(requirements|prd|prototype)\]/);if(next)return next[1] as FlowNodeSkillKind;
 if(message.startsWith('[form answers — req_clarify]'))return 'requirements';
 if(message.startsWith('[form answers — discovery]'))return /clarify_pipeline/.test(message)?null:/proto_only/.test(message)?'prototype':'requirements';
 return null;
}
export type FlowSkillChoice={id:string;name:string;group:string;isDefault?:number};
export function flowNodeSkillChoices(kind:FlowNodeSkillKind,agent:string,templates:Array<{id:string;name:string;isDefault?:number}>,native:Array<{id:string;name:string;agent:string;source:string;usages?:string[]}>):FlowSkillChoice[]{
 return [...(kind==='requirements'?[{id:FREE_REQUIREMENTS_GENERATION_ID,name:FREE_REQUIREMENTS_GENERATION_NAME,group:'生成方式'}]:[]),...(kind==='prd'?[{id:FREE_PRD_GENERATION_ID,name:FREE_PRD_GENERATION_NAME,group:'生成方式'}]:[]),...(kind==='prototype'?[{id:FREE_PROTOTYPE_DESIGN_ID,name:FREE_PROTOTYPE_DESIGN_NAME,group:'设计方式'}]:[]),...templates.map(skill=>({...skill,group:'PM Design'})),...native.filter(skill=>skill.agent===agent&&skill.usages?.includes(kind)).map(skill=>({id:skill.id,name:skill.name,group:skill.source+' · 本机 Skill'}))].filter((skill,index,all)=>all.findIndex(s=>s.id===skill.id)===index);
}
