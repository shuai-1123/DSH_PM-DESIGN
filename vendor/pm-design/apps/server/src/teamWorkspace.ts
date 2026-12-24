import {getDb} from './db.js';
import {getTeam,getTeamRole,setActiveTeamId} from './teams.js';
import {checkTeamDataServerConnection} from './teamDataServer.js';

export class TeamWorkspaceError extends Error {
 constructor(message:string,public status:number=403){super(message);}
}
function assertAccess(userId:string,teamId:string){
 const team=getTeam(teamId);
 if(!team||team.kind!=='org'||!getTeamRole(teamId,userId))throw new TeamWorkspaceError('你不是该团队的成员，无法进入');
 const user=getDb().prepare('SELECT edition FROM users WHERE id=?').get(userId) as {edition:string}|undefined;
 if(user?.edition!=='team')throw new TeamWorkspaceError('当前账号不是团队账号，请开通团队资格或通过有效邀请加入团队');
 return team;
}
export async function enterTeamWorkspace(userId:string,teamId:string,checkConnection=checkTeamDataServerConnection){
 assertAccess(userId,teamId);
 try {await checkConnection(teamId);}catch(e){throw new TeamWorkspaceError(e instanceof Error?e.message:'团队云端未联通',409);}
 // Entitlement and membership may change while the network probe is in progress.
 assertAccess(userId,teamId);
 return setActiveTeamId(userId,teamId);
}
