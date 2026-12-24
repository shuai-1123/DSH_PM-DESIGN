import type {Request} from 'express';
import {getActiveTeamId,getTeamRole} from '../teams.js';
import {getStoredTeamKnowledgeRootRaw,isKnowledgeRootAvailable,searchKnowledgeFolderRoot} from '../knowledgeRoot.js';

// The model can supply only a query, never a filesystem path or another user ID.
export async function searchLocalKnowledge(req:Request,query:string){
 const userId=req.user?.id;if(!userId)throw new Error('请先登录');
 if(!query.trim()||query.length>1000)throw new Error('请输入 1–1000 字的检索关键词');
 const teamId=getActiveTeamId(userId);
 if(!getTeamRole(teamId,userId))throw new Error('无权访问当前团队知识库');
 const root=getStoredTeamKnowledgeRootRaw(teamId,userId);
 if(!root||!isKnowledgeRootAvailable(root))return {source:'local_folder',hits:[],message:'当前账号在本机未配置可访问的知识库文件夹，请在设置中连接。'};
 return {source:'local_folder',hits:await searchKnowledgeFolderRoot(root,query,6,2400),query};
}
