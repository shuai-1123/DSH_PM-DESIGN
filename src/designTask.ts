export type DesignBrief={id:string;name:string;description:string};
export function designTask(design:DesignBrief,action:'send'|'open'='send'){
 const message=design.description.trim();
 if(!design.id||!design.name.trim())throw new Error('设计信息不完整');
 if(action==='send'&&!message)throw new Error('请填写设计需求');
 return {projectId:design.id,projectName:design.name.trim(),action,message:action==='send'?message:'',kind:'prototype'};
}
