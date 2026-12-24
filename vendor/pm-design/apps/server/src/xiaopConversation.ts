import{prototypeBusinessReady,prototypePreparationReply}from'./prototypeBusinessPreparation.js';
import{recognizeNaturalDocumentTask,type NaturalDocumentTask}from'./naturalDocumentTask.js';
import{XiaopIntentError}from'./xiaopIntent.js';
type Draft={id:string;type:string;name?:string;summary?:string};
const modes:Record<string,string>={requirements:'analysis',prd:'document',prototype:'prototype',prd_review:'review'};
/** Same semantic recognizer and preparation policy as project free conversation. */
export async function recognizeXiaopConversation(input:{message:string;drafts:Draft[];history:Array<{role:string;content:string}>;businessContext?:unknown;projectName?:string;projectId?:string;classify:(prompt:string)=>Promise<string>;signal?:AbortSignal}){
 let upstreamError:unknown;
 const task=await recognizeNaturalDocumentTask({agent:'xiaop',message:input.message,history:input.history,projectName:input.projectName,autonomous:true,businessContext:input.businessContext,scopeCandidates:input.drafts.map(d=>({scopeId:d.id,title:d.name||d.type,surfaceId:d.id})),classify:async prompt=>{try{const result=await input.classify(prompt+'\n小P项目路由附加字段 projectAction：默认 current。仅用户明确要求新建另一个项目，或正在确认尚未执行的新建项目方案时为 new；历史已执行的新建要求不得重复。新建页面、影响范围或在当前项目修改均为 current。请在同一个 JSON 增加 projectAction=current|new；明确新建项目且生成原型时用 generate 并判断业务准备程度。');upstreamError=undefined;return result;}catch(error){upstreamError=error;throw error;}},signal:input.signal});
 const projectAction=(task as NaturalDocumentTask&{projectAction?:unknown}).projectAction;
 if(projectAction!==undefined&&!['current','new'].includes(String(projectAction)))throw new XiaopIntentError('项目操作识别无效，请重新说明');
 const newProject=projectAction==='new'&&['generate','modify'].includes(task.action)&&task.documents.includes('prototype');
 if(task.recognitionFailed&&upstreamError)throw upstreamError;
 if(task.recognitionFailed)throw new XiaopIntentError('任务识别暂时失败，请重试；尚未生成或修改。');
 const chat={action:'chat' as const,mode:'chat',targetId:''};
 if(!newProject&&task.targetProjectName&&input.projectName&&task.targetProjectName.trim()!==input.projectName.trim())return {...chat,reply:'当前关联需求与指定目标不一致，请先切换到目标需求。'};
 if(task.action==='none')return chat;
 if(task.action==='clarify')return {...chat,reply:task.question?.trim()||'这次需要生成、修改还是评审哪类内容？'};
 if(task.action==='generate'&&task.documents.includes('prototype')&&!prototypeBusinessReady(task))return {...chat,reply:prototypePreparationReply(task)};
 if(newProject)return {action:'create' as const,mode:'prototype',targetId:'',projectAction:'new' as const,...(task.targetProjectName?.trim()?{newProjectName:task.targetProjectName.trim()}:{} )};
 if(task.action==='review')return {action:'create' as const,mode:'review',targetId:''};
 if(task.action==='modify'){
  const candidates=input.drafts.filter(d=>task.documents.includes(d.type as any));
  const exact=candidates.filter(d=>task.scopeIds?.includes(d.id));
  const target=exact.length===1?exact[0]:!task.scopeIds?.length&&candidates.length===1?candidates[0]:undefined;
  if(!target){if(input.projectId&&!candidates.length&&!task.scopeIds?.length)return {action:'modify' as const,mode:task.documents.length===1?modes[task.documents[0]]:'chat',targetId:'',formalProject:true,requestedDocuments:task.documents};return {...chat,reply:'请说明要修改哪一份原型或文档。'};}
  return {action:'modify' as const,mode:modes[target.type],targetId:target.id};
 }
 if(task.documents.length!==1)return {action:'create' as const,mode:'chat',targetId:'',formalProject:Boolean(input.projectId),requestedDocuments:task.documents};
 return {action:'create' as const,mode:modes[task.documents[0]],targetId:'',...(input.projectId&&task.documents[0]!=='prototype'?{formalProject:true,requestedDocuments:task.documents}:{})};
}

export const XIAOP_TASK_CLASSIFIER_RULES='你是只读任务识别器，不是对话回复助手。本轮只分类，不回答用户、不执行生成或修改、不调用工具。严格按用户消息中给出的任务 schema 输出一个 JSON 对象，不加解释或围栏。普通寒暄和问答应为 action=none、documents=[]、targetProjectName=null、question=空字符串；不得输出旧 action=chat/create 格式。';
