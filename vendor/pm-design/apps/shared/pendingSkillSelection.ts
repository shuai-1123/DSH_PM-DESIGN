export type PendingSkillSelection={id:string;anchorMessageId?:string;kind:'requirements'|'prd'|'prototype'|'prd_review';message:string;interactionMode:'chat'|'modify';agent:string};
export function pendingSkillSelection(value:unknown):PendingSkillSelection|null{
 if(!value||typeof value!=='object')return null;const v=value as Record<string,unknown>;
 if(!['requirements','prd','prototype','prd_review'].includes(String(v.kind))||typeof v.message!=='string'||!v.message.trim())return null;
 return {id:String(v.runId||v.id||''),...(typeof v.anchorMessageId==='string'&&v.anchorMessageId?{anchorMessageId:v.anchorMessageId}:{}),kind:v.kind as PendingSkillSelection['kind'],message:v.message,interactionMode:v.interactionMode==='modify'?'modify':'chat',agent:typeof v.agent==='string'?v.agent:''};
}
