import type {AccountEdition,User,TeamDataSession} from './api';
import type {TeamInfo} from './teamEvents';

export const WORKSPACE_MODE_KEY='pm-design-workspace-mode';
export function workspaceMode(value:string|null):AccountEdition{return 'personal';}
/** The account entitlement is independent from where this session reads and writes data. */
export function workspaceUser(user:User,mode:AccountEdition):User {
 return {...user,accountEdition:user.accountEdition||user.edition||'personal',edition:mode};
}
export type TeamWorkspaceResponse={team:TeamInfo;activeTeamId:string;workspaceEdition:'team';user:User;dataServer:TeamDataSession};
export async function requestTeamWorkspace(teamId:string,request:<T>(path:string,options?:RequestInit)=>Promise<T>):Promise<TeamWorkspaceResponse>{
 throw new Error('DSH 插件使用本地数据，不支持切换团队数据空间');
 const result=await request<TeamWorkspaceResponse>('/api/me/team-workspace',{method:'PUT',body:JSON.stringify({teamId})});
 if(result.workspaceEdition!=='team'||result.team?.kind!=='org'||result.team.id!==teamId||result.activeTeamId!==teamId||result.user?.edition!=='team'||result.dataServer?.teamId!==teamId||!result.dataServer?.baseUrl||!result.dataServer?.token)throw new Error('团队服务未完成团队账号和云端连接校验，请更新服务端后重试');
 return result;
}

/** Commit the visible mode only after all connection checks succeed. */
export async function transitionWorkspace<T>(enter:()=>Promise<T>,commit:(value:T)=>void,rollback:(error:unknown)=>void){
 try{const value=await enter();commit(value);}catch(error){rollback(error);throw error;}
}
export const WORKSPACE_ERROR_KEY='pm-design-workspace-error';
