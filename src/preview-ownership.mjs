// A receipt belongs to the same project, identity and Harness task that previewed it.
export function createPreviewOwnership({now=Date.now,maxEntries=64}={}){
 const owners=new Map();
 return {remember(preview,args,context){for(const [id,value]of owners)if(value.expires<=now())owners.delete(id);while(owners.size>=maxEntries)owners.delete(owners.keys().next().value);if(preview?.previewId)owners.set(preview.previewId,{projectId:String(args.projectId||'').trim(),identity:context.identity,agentId:context.agentId,expires:Date.parse(preview.expiresAt)||now()+15*60*1000});},assert(args,context){const owner=owners.get(args.previewId);if(!owner||owner.expires<=now())throw new Error('预检凭据已失效或不属于当前 Harness 会话，请在当前会话重新预检');if(owner.projectId!==String(args.projectId||'').trim()||owner.identity!==context.identity||owner.agentId!==context.agentId)throw new Error('回填项目、账号或 Harness 会话与预检不一致，请重新预检');}};
}
