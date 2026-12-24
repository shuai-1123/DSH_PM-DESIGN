import {getDataServerBinding} from '../teamDataServer.js';
import {signStorageCommand,type StorageAction} from '../team-storage/managementAuth.js';
import {Router,type Request,type Response,type NextFunction} from 'express';
import {authMiddleware} from '../auth.js';
import {requireTeamRole} from '../teams.js';
import {authorizeTeamDataToken,dataServerStatus,deploymentStatus,isTeamDataServer,pairDeployment,pairTeamDataServer,checkTeamDataServerConnection,type TeamServerTransport,teamServerJson} from '../teamDataServer.js';

export const teamServerRouter=Router();
teamServerRouter.post('/pair',(req,res)=>{
 try{const b=pairDeployment(req.body);res.json({teamId:b.teamId,serverId:b.serverId,platformBase:b.platformBase,secret:b.secret});}
 catch(e){res.status(403).json({error:e instanceof Error?e.message:'配对失败'});}
});
teamServerRouter.post('/status',(req,res)=>{
 try{res.json(deploymentStatus(req.body));}catch(e){res.status(403).json({error:e instanceof Error?e.message:'服务器未就绪'});}
});
teamServerRouter.post('/authorize',(req,res)=>{
 if(isTeamDataServer())return res.status(404).json({error:'该接口仅由平台账号服务提供'});
 try{if(typeof req.body?.token!=='string'||req.body.token.length>8192)throw new Error('无效的团队会话');res.json(authorizeTeamDataToken(req.body.token,req.body.includeMembers!==false));}
 catch{res.status(401).json({error:'团队会话或成员资格已失效'});}
});
export function createTeamServerSettingsRouter(transport:TeamServerTransport=teamServerJson){
 const router=Router({mergeParams:true});router.use(authMiddleware);
 router.get('/',requireTeamRole('owner','admin','member'),(req,res)=>res.json(dataServerStatus(req.params.teamId)));
 router.put('/',requireTeamRole('owner'),async(req,res)=>{
  try{res.json(await pairTeamDataServer(req.params.teamId,req.user!.id,req.body?.baseUrl,req.body?.pairingKey,transport));}
  catch(e){res.status(400).json({error:e instanceof Error?e.message:'配对失败'});}
 });
 router.post('/test',requireTeamRole('owner','admin','member'),async(req,res)=>{
  try{await checkTeamDataServerConnection(req.params.teamId,transport);res.json({...dataServerStatus(req.params.teamId),ready:true});}
  catch(e){res.status(409).json({error:e instanceof Error?e.message:'连接失败'});}
 });
 const storageHandler=(action:StorageAction)=>async(req:Request,res:Response)=>{
  try {
   const teamId=req.params.teamId,binding=getDataServerBinding(teamId);
   if(!binding)return res.status(409).json({error:'请先保存并绑定团队服务器，再配置部署模式'});
   const command=signStorageCommand({...binding,ownerId:req.user!.id},action,req.body||{});
   res.json(await transport(binding.baseUrl,'/api/team-server/storage-config',command));
  }catch(e){res.status(502).json({error:e instanceof Error?e.message:'团队存储配置失败'});}
 };
 router.get('/storage',requireTeamRole('owner'),storageHandler('status'));
 router.put('/storage',requireTeamRole('owner'),storageHandler('configure'));
 router.post('/storage/test',requireTeamRole('owner'),storageHandler('test'));
 router.post('/storage/sync',requireTeamRole('owner'),storageHandler('sync'));
 return router;
}

export function teamDataServerGuard(req:Request,res:Response,next:NextFunction){
 if(isTeamDataServer()&&(/^\/api\/(?:admin|teams|team-invites|team-applications)(?:\/|$)/.test(req.path)||/^\/api\/auth\/(?:login|register|adopt-cloud-session|local-plugin-session)(?:\/|$)/.test(req.path)||/^\/api\/me\/(?:active-team|team-workspace)/.test(req.path)))return res.status(403).json({error:'账号和团队管理请通过平台进行，团队服务器仅提供业务数据服务'});
 next();
}
