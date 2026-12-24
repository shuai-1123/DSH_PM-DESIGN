import {createHash} from 'node:crypto';
export function mobileChatPath(path:string):string {
 const match=path.match(/^\/projects\/([A-Za-z0-9_%_-]+)\/chat(\/(?:cancel|runs\/(?:active|[A-Za-z0-9_-]+(?:\/events)?)))?$/);
 if(!match)throw new Error('不支持的移动端 AI 接口');
 const project=decodeURIComponent(match[1]);
 if(!/^[A-Za-z0-9_-]+$/.test(project))throw new Error('设计标识无效');
 return '/api/projects/'+encodeURIComponent(project)+'/chat'+(match[2] || '');
}
export function mobileTeamIdentity(value:any){
 if(!value?.user?.id || !value?.team?.id || !value?.server?.serverId || !['owner','admin','editor','member','viewer'].includes(value.role) || !Number.isFinite(value.expiresAt) || value.expiresAt<=Date.now())throw new Error('团队 AI 会话无效');
 const base=new URL(value.server.baseUrl);
 if(base.protocol!=='https:' || base.origin!==value.server.baseUrl || base.username || base.password)throw new Error('团队服务器地址无效');
 return {key:createHash('sha256').update(JSON.stringify([value.team.id,value.server.serverId,base.origin])).digest('hex'),teamId:String(value.team.id),serverId:String(value.server.serverId),base:base.origin,userId:String(value.user.id),expiresAt:value.expiresAt};
}
