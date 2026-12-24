import {writeGenerationDraft,setGenerationDraftActive,type GenerationDraft} from './generationDrafts';
/** Retain a validated candidate until the server confirms its revision-checked save. */
export async function saveGeneratedPrototypeWithDraft<T>(draft:GenerationDraft,save:()=>Promise<T>,warning:(message:string)=>void,persist=writeGenerationDraft):Promise<T>{
 setGenerationDraftActive(draft.id,true);
 try{
 let durable=false;
 try{await persist(draft,draft.id);durable=true;}catch{warning('生成结果暂存失败，请勿关闭页面');}
 try{const result=await save();try{await persist(null,draft.id);}catch{warning('正式原型已保存，恢复记录暂未清理');}return result;}
 catch(error){if(durable){try{await persist({...draft,status:'failed',error:error instanceof Error?error.message:'保存失败'},draft.id);}catch{warning('草稿状态更新失败，原始草稿仍可查看');}}throw error;}
 }finally{setGenerationDraftActive(draft.id,false);}
}
